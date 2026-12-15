// Cliente mínimo de la API Pey (CoDi). Base override con PEY_API_BASE.
const BASE = process.env.PEY_API_BASE ?? "https://api.pey.mx"

export class PeyError extends Error {
  status: number
  type?: string
  requestId?: string | null
  constructor(message: string, status: number, extra?: { type?: string; requestId?: string | null }) {
    super(message)
    this.name = "PeyError"
    this.status = status
    this.type = extra?.type
    this.requestId = extra?.requestId
  }
}

export interface CreateQrInput {
  amount: number
  concept?: string
  expiration?: number
  numRef?: string
  generateImage?: boolean
  bankAccountId?: string
  metadata?: Record<string, string | number | boolean | null>
}

export interface CreateQrResult {
  id: string
  qrString: string
  qrImage: string | null
}

export async function createQr(
  input: CreateQrInput,
  apiKey = process.env.PEY_API_KEY,
): Promise<CreateQrResult> {
  if (!apiKey) throw new Error("Falta PEY_API_KEY en el entorno")
  if (!Number.isFinite(input.amount) || input.amount < 0) {
    throw new PeyError("Monto inválido (número ≥ 0)", 400, { type: "INVALID_AMOUNT" })
  }
  if (
    input.expiration !== undefined &&
    input.expiration !== 0 &&
    (!Number.isInteger(input.expiration) || input.expiration < 360)
  ) {
    throw new PeyError("expiration 0 o ≥ 360", 400, { type: "INVALID_PARAMETER" })
  }
  if (input.numRef !== undefined && !/^[0-9]{1,7}$/.test(input.numRef)) {
    throw new PeyError("numRef 1–7 dígitos", 400, { type: "INVALID_PARAMETER" })
  }
  const res = await fetch(`${BASE}/codi/qr`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amount,
      ...(input.concept !== undefined ? { concept: input.concept } : {}),
      ...(input.expiration !== undefined ? { expiration: input.expiration } : {}),
      ...(input.numRef !== undefined ? { numRef: input.numRef } : {}),
      ...(input.generateImage !== undefined ? { generateImage: input.generateImage } : {}),
      ...(input.bankAccountId !== undefined ? { bankAccountId: input.bankAccountId } : {}),
      ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    }),
    signal: AbortSignal.timeout(25000),
  })
  const data = (await res.json().catch(() => null)) as {
    id?: string
    qrString?: string
    qrImage?: string | null
    error?: { message?: string; type?: string; requestId?: string | null }
  } | null
  if (res.status === 201 && data?.id && data?.qrString) {
    return { id: data.id, qrString: data.qrString, qrImage: data.qrImage ?? null }
  }
  throw new PeyError(data?.error?.message ?? `Pey respondió ${res.status}`, res.status, {
    type: data?.error?.type,
    requestId: data?.error?.requestId,
  })
}
