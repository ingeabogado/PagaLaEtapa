"use client"
// Demo Paga la Etapa (Hackatón México 2026): expediente ficticio, QR CoDi
// real de $1.00 y conciliación en vivo por webhook firmado. Sin secretos.
import { useCallback, useEffect, useRef, useState } from "react"

const EXPEDIENTE = "EXP-2026-014"
const ATENDIDA = "Ana Torres"
const PAGA = "María Torres"
const ETAPA = "Asesoría inicial"
const MONTO = "$1.00"
const STORAGE_KEY = "demo-codi-pago"

interface DemoEstado {
  paymentId: string
  status: string
  qr_string: string | null
  qr_image: string | null
  paid_at: string | null
  expires_at: string | null
}

function qrSrc(qrImage: string | null): string | null {
  if (!qrImage) return null
  if (qrImage.startsWith("data:") || qrImage.startsWith("http")) return qrImage
  return `data:image/png;base64,${qrImage}`
}

function fechaCorta(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function CodiDespachoDemo() {
  const [pago, setPago] = useState<DemoEstado | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [liberado, setLiberado] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const leer = useCallback(async (paymentId: string): Promise<DemoEstado | null> => {
    const res = await fetch(`/api/demo/codi-despacho?paymentId=${paymentId}`)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Estado ${res.status}`)
    return (await res.json()) as DemoEstado
  }, [])

  useEffect(() => {
    const id = sessionStorage.getItem(STORAGE_KEY)
    if (!id) return
    leer(id)
      .then((p) => {
        if (p) setPago(p)
        else sessionStorage.removeItem(STORAGE_KEY)
      })
      .catch(() => sessionStorage.removeItem(STORAGE_KEY))
  }, [leer])

  useEffect(() => {
    if (timer.current) {
      clearInterval(timer.current)
      timer.current = null
    }
    if (pago && pago.status !== "paid") {
      timer.current = setInterval(async () => {
        if (document.hidden) return
        try {
          const p = await leer(pago.paymentId)
          if (p) setPago(p)
        } catch {
          /* reintenta en el siguiente ciclo */
        }
      }, 5000)
    }
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [pago?.paymentId, pago?.status, leer])

  const generar = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/demo/codi-despacho", { method: "POST" })
      const data = (await res.json().catch(() => null)) as (DemoEstado & { error?: string }) | null
      if (!res.ok || !data?.paymentId) throw new Error(data?.error ?? `Generar ${res.status}`)
      sessionStorage.setItem(STORAGE_KEY, data.paymentId)
      setPago(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el QR.")
    } finally {
      setBusy(false)
    }
  }

  const nuevo = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setPago(null)
    setLiberado(false)
    setError(null)
  }

  const pagado = pago?.status === "paid"
  const vencido = !!pago && !pagado && !!pago.expires_at && new Date(pago.expires_at) < new Date()
  const src = qrSrc(pago?.qr_image ?? null)

  return (
    <div className="flex flex-col gap-5">
      <div className="glass rounded-2xl p-4 md:p-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-display text-lg md:text-xl font-black text-foreground">
            Expediente {EXPEDIENTE}
          </h2>
          <span
            className="text-xs font-bold px-3 py-1.5 rounded-full shrink-0"
            style={{
              background: pagado ? "var(--module-dev-glow)" : "var(--glass-bg)",
              color: pagado ? "var(--module-dev)" : "var(--module-ingeniero)",
              border: "1px solid var(--glass-border)",
            }}
          >
            {pagado ? "Pagado" : "Pendiente de pago"}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Atendida</dt>
            <dd className="font-bold text-foreground">{ATENDIDA}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Quien paga</dt>
            <dd className="font-bold text-foreground">{PAGA} <span className="font-normal text-muted-foreground">(mamá)</span></dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Etapa</dt>
            <dd className="font-bold text-foreground">{ETAPA}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Monto</dt>
            <dd className="font-bold text-foreground">{MONTO} <span className="font-normal text-muted-foreground">MXN</span></dd>
          </div>
        </dl>
      </div>

      {!pago && (
        <div>
          <button
            type="button"
            onClick={() => void generar()}
            disabled={busy}
            className="rounded-xl min-h-[48px] px-6 text-sm font-bold touch-manipulation disabled:opacity-40 btn-bright"
            style={{ background: "var(--module-dev)", color: "#fff" }}
          >
            {busy ? "Generando…" : "Generar QR"}
          </button>
          <p className="text-xs text-muted-foreground mt-2">
            Cobro real de {MONTO} por CoDi. Paga con tu app bancaria; el estado
            cambia solo al conciliar el webhook.
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="glass rounded-2xl p-4">
          <p className="text-sm text-foreground">{error}</p>
        </div>
      )}

      {pago && !pagado && !vencido && (
        <div className="glass rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row gap-4 items-center">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={`QR CoDi por ${MONTO} del expediente ${EXPEDIENTE}`}
              width={200}
              height={200}
              className="w-44 h-44 shrink-0 rounded-xl bg-white"
            />
          ) : (
            <div className="w-44 shrink-0 rounded-xl p-2 text-[10px] break-all text-muted-foreground overflow-auto max-h-44 glass">
              {pago.qr_string ?? "Sin QR"}
            </div>
          )}
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <p className="text-sm font-bold" style={{ color: "var(--module-ingeniero)" }}>
              Pendiente de pago <span className="font-normal text-muted-foreground">· se actualiza solo</span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {EXPEDIENTE} · {ETAPA} · vence {fechaCorta(pago.expires_at)}
            </p>
            {pago.qr_string && (
              <details className="mt-2">
                <summary className="text-xs text-muted-foreground cursor-pointer min-h-[44px] touch-manipulation">
                  Ver cadena CoDi
                </summary>
                <p className="text-[10px] break-all text-muted-foreground mt-1">{pago.qr_string}</p>
              </details>
            )}
          </div>
        </div>
      )}

      {pago && vencido && (
        <div className="glass rounded-2xl p-4 md:p-5">
          <p className="text-sm text-foreground mb-3">El QR venció sin pagarse.</p>
          <button
            type="button"
            onClick={nuevo}
            className="rounded-xl min-h-[48px] px-6 text-sm font-bold touch-manipulation btn-bright"
            style={{ background: "var(--module-dev)", color: "#fff" }}
          >
            Generar nuevo QR
          </button>
        </div>
      )}

      {pago && pagado && (
        <div className="glass rounded-2xl p-4 md:p-5">
          <p className="text-sm font-bold mb-2" style={{ color: "var(--module-dev)" }}>
            Conciliado ✓
          </p>
          <dl className="grid grid-cols-2 gap-2 text-sm mb-4">
            <div>
              <dt className="text-xs text-muted-foreground">Pagó</dt>
              <dd className="font-bold text-foreground">{PAGA}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Monto</dt>
              <dd className="font-bold text-foreground">{MONTO} MXN</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Expediente</dt>
              <dd className="font-bold text-foreground">{EXPEDIENTE}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Hora</dt>
              <dd className="font-bold text-foreground">{fechaCorta(pago.paid_at)}</dd>
            </div>
          </dl>
          {!liberado ? (
            <button
              type="button"
              onClick={() => setLiberado(true)}
              className="rounded-xl min-h-[48px] px-6 text-sm font-bold touch-manipulation btn-bright"
              style={{ background: "var(--module-dev)", color: "#fff" }}
            >
              Liberar documento
            </button>
          ) : (
            <p className="text-sm font-bold" style={{ color: "var(--module-dev)" }}>
              Documento liberado (demostración visual)
            </p>
          )}
          <div className="mt-3">
            <button
              type="button"
              onClick={nuevo}
              className="rounded-xl min-h-[48px] px-6 text-sm font-bold glass touch-manipulation btn-bright"
            >
              Nuevo ejemplo
            </button>
            <p className="text-xs text-muted-foreground mt-2">
              Limpia esta ronda y genera otro QR para seguir probando.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
