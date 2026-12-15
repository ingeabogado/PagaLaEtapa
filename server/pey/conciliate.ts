// Conciliación de pagos CoDi (misma lógica del webhook, reusable en DLQ).
import { randomUUID } from "node:crypto"
import { db } from "../db/client"
async function maybeFinalizePayment(_pid: string): Promise<void> {
  // Hook: en la demo standalone no hay nada que finalizar.
}

export interface PeyPaymentFields {
  transactionId: string
  codiQrId: string
  amount?: number
  concept?: string
  datePaid?: number
  numRef?: string
  raw: unknown
}

export async function conciliatePeyPayment(p: PeyPaymentFields): Promise<{ pid: string; duplicate: boolean }> {
  const dup = await db.query("SELECT id FROM payments WHERE pey_transaction_id = $1", [p.transactionId])
  if (dup.rows[0]) {
    console.log(`[webhook/pey] duplicado ${p.transactionId}`)
    await maybeFinalizePayment(dup.rows[0].id as string)
    return { pid: dup.rows[0].id as string, duplicate: true }
  }

  const paidAt = typeof p.datePaid === "number" ? new Date(p.datePaid * 1000) : new Date()
  const existing = await db.query("SELECT id FROM payments WHERE codi_qr_id = $1", [p.codiQrId])
  let pid: string
  if (existing.rows[0]) {
    pid = existing.rows[0].id as string
    await db.query(
      "UPDATE payments SET status = 'paid', paid_at = $1, pey_transaction_id = $2, raw_notify = $3, updated_at = now() WHERE id = $4",
      [paidAt.toISOString(), p.transactionId, p.raw, pid],
    )
  } else {
    pid = randomUUID()
    await db.query(
      "INSERT INTO payments (id, status, amount, concept, num_ref, codi_qr_id, pey_transaction_id, paid_at, raw_notify) VALUES ($1, 'paid', $2, $3, $4, $5, $6, $7, $8)",
      [
        pid,
        typeof p.amount === "number" ? p.amount : 0,
        typeof p.concept === "string" ? p.concept : null,
        typeof p.numRef === "string" ? p.numRef : null,
        p.codiQrId,
        p.transactionId,
        paidAt.toISOString(),
        p.raw,
      ],
    )
  }
  await db.query(
    "INSERT INTO bitacora (actor_user_id, action, entity, entity_id, meta) VALUES (NULL, 'payment.paid', 'payments', $1, $2)",
    [pid, { transactionId: p.transactionId, amount: p.amount ?? null }],
  )
  await maybeFinalizePayment(pid)
  console.log(`[webhook/pey] conciliado ${p.codiQrId} tx=${p.transactionId}`)
  return { pid, duplicate: false }
}
