// Demo pública Paga la Etapa (Hackatón México 2026): QR CoDi de $1.00 para
// el expediente ficticio EXP-2026-014. Reutiliza createQr de Pey y la
// conciliación del webhook firmado existente (/webhook/pey). Sin secretos.
import { randomUUID } from "node:crypto"
import { db } from "../../../../../server/db/client"
import { PeyError, createQr } from "../../../../../server/pey/client"

const DEMO_EXPEDIENTE = "EXP-2026-014"
const DEMO_MONTO = 1
const DEMO_CONCEPTO = `${DEMO_EXPEDIENTE} · Asesoría inicial`
const DEMO_EXPIRACION = 3600

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface DemoPayment {
  id: string
  status: string
  amount: string
  qr_string: string | null
  qr_image: string | null
  paid_at: string | null
  expires_at: string | null
}

function publica(p: DemoPayment) {
  return {
    paymentId: p.id,
    status: p.status,
    amount: Number(p.amount),
    qr_string: p.qr_string,
    qr_image: p.qr_image,
    paid_at: p.paid_at,
    expires_at: p.expires_at,
  }
}

export async function GET(request: Request) {
  const paymentId = new URL(request.url).searchParams.get("paymentId")
  if (!paymentId || !UUID_RE.test(paymentId)) {
    return Response.json({ error: "paymentId inválido." }, { status: 400 })
  }
  const { rows } = await db.query(
    "SELECT id, status, amount, qr_string, qr_image, paid_at, expires_at FROM payments WHERE id = $1 AND concept = $2",
    [paymentId, DEMO_CONCEPTO],
  )
  const row = rows[0] as DemoPayment | undefined
  if (!row) return Response.json({ error: "Pago no encontrado." }, { status: 404 })
  return Response.json(publica(row), { status: 200 })
}

export async function POST() {
  try {
    const { rows: vivos } = await db.query(
      "SELECT id, status, amount, qr_string, qr_image, paid_at, expires_at FROM payments WHERE concept = $1 AND status = 'pending' AND expires_at > now() ORDER BY created_at DESC LIMIT 1",
      [DEMO_CONCEPTO],
    )
    if (vivos[0]) return Response.json(publica(vivos[0] as DemoPayment), { status: 200 })
    const qr = await createQr({
      amount: DEMO_MONTO,
      concept: DEMO_CONCEPTO,
      expiration: DEMO_EXPIRACION,
      generateImage: true,
      metadata: { demo: "codi-despacho", expediente: DEMO_EXPEDIENTE },
    })
    const id = randomUUID()
    const expira = new Date(Date.now() + DEMO_EXPIRACION * 1000).toISOString()
    const { rows } = await db.query(
      "INSERT INTO payments (id, provider, amount, concept, codi_qr_id, qr_string, qr_image, expires_at, raw_create) VALUES ($1, 'pey', $2, $3, $4, $5, $6, $7, $8) RETURNING id, status, amount, qr_string, qr_image, paid_at, expires_at",
      [id, DEMO_MONTO.toFixed(2), DEMO_CONCEPTO, qr.id, qr.qrString, qr.qrImage, expira, qr],
    )
    await db.query(
      "INSERT INTO bitacora (actor_user_id, action, entity, entity_id, meta) VALUES (NULL, 'payment.create', 'payments', $1, $2)",
      [id, { demo: "codi-despacho", expediente: DEMO_EXPEDIENTE, codiQrId: qr.id }],
    )
    return Response.json(publica(rows[0] as DemoPayment), { status: 201 })
  } catch (e) {
    if (e instanceof PeyError) {
      return Response.json({ error: e.message }, { status: 502 })
    }
    console.error("[demo:codi-despacho]", e instanceof Error ? e.message : e)
    return Response.json({ error: "No se pudo generar el QR." }, { status: 502 })
  }
}
