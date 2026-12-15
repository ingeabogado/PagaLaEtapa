import type { Metadata } from "next"
import { Archivo_Black, Outfit } from "next/font/google"
import "./globals.css"

const display = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-display" })
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "Paga la Etapa — Demo CoDi para despachos",
  description:
    "Demo del Hackatón México 2026: cobra cada etapa de un expediente por CoDi con QR de Pey y conciliación automática por webhook.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${sans.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
