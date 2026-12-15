# Paga la Etapa

Demo del **Hackatón México 2026**: cobro CoDi por etapas para servicios
profesionales donde quien paga no siempre es la persona atendida.

El recorrido: el despacho genera un QR CoDi de **$1.00** para el
expediente ficticio `EXP-2026-014` (atiende a Ana Torres, paga su mamá
María Torres) → se paga desde cualquier app bancaria → el webhook
firmado de Pey concilia solo → la página cambia a «pagado» y libera el
documento. Concepto bancario neutro: solo folio y etapa, sin nombres ni
materia del asunto.

## Arranque

```bash
cp .env.example .env.local   # Rellena PEY_API_KEY y PEY_WEBHOOK_SECRET
docker compose up -d         # PostgreSQL 16 en localhost:5433
psql "$DATABASE_URL" -f db/schema.sql
bun install                  # o npm install
bun run dev                  # http://localhost:3000
```

Abre http://localhost:3000/demo/codi-despacho, genera el QR y págalo
con tu app bancaria. Para recibir el webhook en local expón el puerto
con tu túnel favorito y apunta ahí el webhook de Pey (`/webhook/pey`).

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| `GET/POST` | `/demo/codi-despacho` + `/api/demo/codi-despacho` | Página demo; POST crea o reutiliza el QR pendiente, GET lee estado por `paymentId` |
| `POST` | `/webhook/pey` | Valida firma Standard Webhooks y concilia idempotente (`codi_qr_id`, `pey_transaction_id` únicos) |

## Estructura

```text
src/app/demo/codi-despacho/  # página demo (español, móvil primero)
src/app/api/demo/            # endpoint QR + estado
src/app/webhook/pey/         # webhook firmado + conciliación
src/components/demo/         # UI de la demo (polling + confeti al pagar)
server/pey/                  # cliente CoDi, verificación, conciliación
server/db/                   # Pool pg
db/schema.sql                # payments + bitácora
```

## Notas

- Montos reales de $1.00 MXN (cuenta Pey productiva).
- Sin auth: es una demo pública con caso ficticio.
- Stack: Next.js 16 + React 19 + Tailwind v4 + PostgreSQL 16.
- Por José Andrés Dávila Lozano ([ingeabogado.com](https://www.ingeabogado.com)).
