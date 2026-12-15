import { createHmac, timingSafeEqual } from "node:crypto"

// Verificación Standard Webhooks (https://www.standardwebhooks.com):
// firma = base64(HMAC-SHA256(clave, `${id}.${timestamp}.${cuerpoCrudo}`)),
// cabecera `webhook-signature` con formato `v1,<firma>` (puede traer varias,
// separadas por espacio, por rotación de claves). Tolerancia anti-replay: 5 min.
const SECRET_PREFIX = "whsec_"
const TOLERANCE_SECONDS = 5 * 60

export interface PeyWebhookHeaders {
  id: string | null
  timestamp: string | null
  signature: string | null
}

export function verifyPeySignature(
  rawBody: string,
  headers: PeyWebhookHeaders,
  secret: string,
): boolean {
  const { id, timestamp, signature } = headers
  if (!id || !timestamp || !signature || !secret) return false

  const ts = Number(timestamp)
  if (!Number.isFinite(ts)) return false
  const now = Math.floor(Date.now() / 1000)
  if (Math.abs(now - ts) > TOLERANCE_SECONDS) return false

  const key = Buffer.from(
    secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret,
    "base64",
  )
  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${rawBody}`, "utf8")
    .digest("base64")

  return signature.split(" ").some((entry) => {
    const [version, value] = entry.split(",", 2)
    if (version !== "v1" || !value) return false
    const a = Buffer.from(value)
    const b = Buffer.from(expected)
    return a.length === b.length && timingSafeEqual(a, b)
  })
}
