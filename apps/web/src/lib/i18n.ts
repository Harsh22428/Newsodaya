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
export const PUBLIC_LANG = 'hi'

export const isLang = (v: string): v is Lang => (LANGS as readonly string[]).includes(v)

/**
 * Canonical paths carry no /hi prefix -- Hindi is the default and the shorter
 * URL is the one that gets shared. The English prefix identifies legacy URLs.
 */
export function localePath(path: string, lang: Lang): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return lang === 'en' ? `/en${clean}` : clean
}

export function stripLanguagePrefix(pathname: string): string {
  return pathname.replace(/^\/(?:hi|en)(?=\/|$)/, '') || '/'
}

export function sectionLabel(
  section: { slug: string; name_hi: string; name_en?: string | null },
  lang: Lang,
): string {
  if (lang === 'en') return section.name_en ?? section.name_hi
  return section.slug === 'news' ? 'ताज़ा ख़बरें' : section.name_hi
}

export const POLICY_LINKS = [
  { slug: 'about', label: 'हमारे बारे में' },
  { slug: 'contact', label: 'संपर्क करें' },
  { slug: 'privacy-policy', label: 'गोपनीयता नीति' },
  { slug: 'terms', label: 'नियम व शर्तें' },
  { slug: 'editorial-policy', label: 'संपादकीय नीति' },
  { slug: 'corrections-policy', label: 'सुधार नीति' },
  { slug: 'grievance-officer', label: 'शिकायत अधिकारी' },
  { slug: 'disclaimer', label: 'अस्वीकरण' },
] as const

/** Article URLs are /<section>/<slug>-<id>; the id is what actually resolves. */
export function parseArticleSlug(slugWithId: string): { slug: string; id: number | null } {
  const m = /^(.*)-(\d+)$/.exec(slugWithId)
  if (!m) return { slug: slugWithId, id: null }
  return { slug: m[1] ?? '', id: Number(m[2]) }
}
