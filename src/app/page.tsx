import Link from "next/link"

export default function Home() {
  return (
    <main className="flex-1 px-4 py-16 max-w-3xl mx-auto w-full text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-3">
        Hackatón México 2026
      </p>
      <h1 className="font-display text-4xl md:text-6xl text-foreground mb-4">
        Paga la Etapa
      </h1>
      <p className="text-muted-foreground mb-8">
        Quien recibe el servicio no siempre es quien paga. Demo viva: cobra
        por CoDi la etapa de un expediente y concilia sola al recibir el
        webhook firmado.
      </p>
      <Link
        href="/demo/codi-despacho"
        className="inline-flex items-center justify-center min-h-[44px] px-8 rounded-xl font-medium text-white"
        style={{ background: "var(--primary)" }}
      >
        Abrir la demo
      </Link>
    </main>
  )
}
