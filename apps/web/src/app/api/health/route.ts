export const dynamic = 'force-dynamic'

/** Process liveness only; dependency failures belong in readiness checks. */
export function GET() {
  return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
}
