import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { CodiDespachoDemo } from "@/components/demo/CodiDespachoDemo"

export const metadata: Metadata = {
  title: "Paga la Etapa — Demo CoDi para despachos",
  description:
    "Demo del Hackatón México 2026: cobra cada etapa de un expediente por CoDi con QR de Pey y conciliación automática por webhook.",
}

export default function CodiDespachoPage() {
  return (
    <main className="flex-1 px-4 md:px-8 lg:px-16 py-10 md:py-16 max-w-3xl mx-auto w-full">
      <div className="mb-8 md:mb-10">
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Inicio
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-3 mt-4">
          Hackatón México 2026 · Demo en vivo
        </p>
        <h1 className="font-display text-3xl md:text-5xl text-foreground">
          Paga la Etapa
        </h1>
        <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-xl">
          Quien recibe el servicio no siempre es quien paga. Esta demo cobra por
          CoDi la etapa de un expediente y concilia sola al recibir el webhook
          firmado. Caso ficticio con cobro real de $1.00.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando demo…</p>}>
        <CodiDespachoDemo />
      </Suspense>
    </main>
  )
}
