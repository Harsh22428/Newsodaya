export const dynamic = 'force-dynamic'

/** Does not initialize Payload or query PostgreSQL. */
export function GET() {
  return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
}
