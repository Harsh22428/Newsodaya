import { apiFetch } from '@/lib/session'

/** Thin proxy so the browser never handles a token. */
async function toggle(id: string, method: 'POST' | 'DELETE') {
  const res = await apiFetch<{ ok: boolean }>(`/me/bookmarks/${id}`, { method })
  if (!res.ok) {
    return Response.json({ error: res.detail }, { status: res.status })
  }
  return Response.json({ ok: true })
}

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  return toggle(id, 'POST')
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  return toggle(id, 'DELETE')
}
