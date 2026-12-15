// Webhook de Pey (CoDi): valida firma Standard Webhooks y concilia payments.
// Callback pública: https://bot.ingeabogado.com/webhook/pey (Cloudflared → :3030)
// Pey envía todos los tipos de evento a esta única URL (un webhook por API key).
// Fallos de conciliación → DLQ (500 para que Pey reintente).
import { verifyPeySignature } from "../../../../server/pey/webhooks"
import { conciliatePeyPayment } from "../../../../server/pey/conciliate"

const WEBHOOK_SECRET = process.env.PEY_WEBHOOK_SECRET

interface CodiPayment {
  type: string
  transactionId: string
  codiQrId: string
  amount?: number
  concept?: string
  datePaid?: number
  numRef?: string
}

export async function POST(request: Request) {
  if (!WEBHOOK_SECRET) {
    console.error("[webhook/pey] falta PEY_WEBHOOK_SECRET en el entorno")
    return Response.json({ error: "Verification not configured" }, { status: 500 })
  }

  const rawBody = await request.text()
  const valid = verifyPeySignature(
    rawBody,
    {
      id: request.headers.get("webhook-id"),
      timestamp: request.headers.get("webhook-timestamp"),
      signature: request.headers.get("webhook-signature"),
    },
    WEBHOOK_SECRET,
  )
  if (!valid) {
    return Response.json({ error: "Invalid signature" }, { status: 403 })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 })
  }

  if (
    typeof body !== "object" ||
    body === null ||
    (body as { type?: unknown }).type !== "codi.qr.payment_received"
  ) {
    console.log("[webhook/pey] evento ignorado (no es pago CoDi)")
    return Response.json({ received: true }, { status: 200 })
  }

  const p = body as Partial<CodiPayment>
  if (typeof p.transactionId !== "string" || typeof p.codiQrId !== "string") {
    return Response.json({ error: "Payload incompleto" }, { status: 400 })
  }

  try {
    await conciliatePeyPayment({
      transactionId: p.transactionId,
      codiQrId: p.codiQrId,
      amount: p.amount,
      concept: p.concept,
      datePaid: p.datePaid,
      numRef: p.numRef,
      raw: body,
    })
    return Response.json({ received: true }, { status: 200 })
  } catch (e) {
    const error = e instanceof Error ? e.message : "Error conciliando."
    console.error("[webhook/pey] conciliación falló", p.transactionId, error)
    return Response.json({ error: "Error conciliando." }, { status: 500 })
  }
}
