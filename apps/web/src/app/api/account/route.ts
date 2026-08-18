import { API, clearSession, getAccessToken } from '@/lib/session'

/**
 * Account deletion.
 *
 * A route handler rather than a Server Action because the confirmation flow is
 * client-driven and needs a status back before redirecting -- and because
 * deletion must clear the session cookies even if the API call fails, so the
 * browser is never left holding a token for an account that is gone.
 *
 * Mandatory in-app since the 2024 Play Store policy; an erasure right under
 * the DPDP Act.
 */
export async function DELETE() {
  const token = await getAccessToken()
  if (!token) return Response.json({ error: 'unauthorized' }, { status: 401 })

  const res = await fetch(`${API}/me`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })

  await clearSession()

  if (!res.ok) {
    return Response.json({ error: 'delete failed' }, { status: res.status })
  }
  return Response.json({ ok: true })
}
