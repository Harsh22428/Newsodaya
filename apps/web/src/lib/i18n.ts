/**
 * Pure language helpers. NO server-only imports.
 *
 * These are needed by client components (the bottom tab bar, the theme
 * toggle), so they cannot live in routing.ts alongside the cached server
 * lookups -- importing that module from the client pulls `server-only` in and
 * the build fails.
 */
export const LANGS = ['hi', 'en'] as const
export type Lang = (typeof LANGS)[number]

export const isLang = (v: string): v is Lang => (LANGS as readonly string[]).includes(v)

/**
 * Canonical paths carry no /hi prefix -- Hindi is the default and the shorter
 * URL is the one that gets shared. English mirrors live under /en.
 */
export function localePath(path: string, lang: Lang): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return lang === 'en' ? `/en${clean}` : clean
}

/** Article URLs are /<section>/<slug>-<id>; the id is what actually resolves. */
export function parseArticleSlug(slugWithId: string): { slug: string; id: number | null } {
  const m = /^(.*)-(\d+)$/.exec(slugWithId)
  if (!m) return { slug: slugWithId, id: null }
  return { slug: m[1] ?? '', id: Number(m[2]) }
}
