import { MoonPhase } from 'astronomy-engine'

export const dynamic = 'force-dynamic'

export function GET() {
  const now = new Date()
  // Each tithi spans 12 degrees of the Moon's elongation from the Sun.
  const tithi = Math.floor(MoonPhase(now) / 12)
  return Response.json({ now: now.toISOString(), tithi }, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
