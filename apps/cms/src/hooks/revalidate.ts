import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

/**
 * Targeted cache purge on publish/edit.
 *
 * This is the mechanism behind "static speed, live news" (ARCHITECTURE.md §2):
 * the web app serves CDN-cached HTML, and the CMS tells it exactly which tags
 * to drop when a story changes. Without this an edit would sit behind a 5
 * minute TTL, which is unacceptable on a breaking story.
 *
 * Failures are logged, never thrown -- a revalidation that does not land must
 * not stop an editor from publishing. The TTL is the backstop.
 */
const purge = async (tags: string[], payloadLogger: { error: (msg: string) => void }) => {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  const secret = process.env.REVALIDATE_SECRET
  if (!siteUrl || !secret) return

  try {
    const res = await fetch(`${siteUrl}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) {
      payloadLogger.error(`[revalidate] ${res.status} for tags ${tags.join(', ')}`)
    }
  } catch (err) {
    payloadLogger.error(`[revalidate] failed for ${tags.join(', ')}: ${String(err)}`)
  }
}

export const revalidateArticle: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const tags = new Set<string>(['feed:home', 'breaking'])
  tags.add(`article:${doc.id}`)
  if (doc.slug) tags.add(`article:slug:${doc.slug}`)

  // Purge both the old and the new section/city, so moving a story out of a
  // section clears it from the section it left.
  for (const d of [doc, previousDoc]) {
    if (!d) continue
    const sectionId = typeof d.section === 'object' ? d.section?.id : d.section
    const cityId = typeof d.city === 'object' ? d.city?.id : d.city
    if (sectionId) tags.add(`feed:section:${sectionId}`)
    if (cityId) tags.add(`feed:city:${cityId}`)
  }

  await purge([...tags], req.payload.logger)
  return doc
}

export const revalidateShortNews: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purge(['short-news', 'feed:home'], req.payload.logger)
  return doc
}

export const revalidatePublicReport: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purge(['public-reports', `public-report:${doc.id}`], req.payload.logger)
  return doc
}

export const revalidateCartoon: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purge(['cartoon'], req.payload.logger)
  return doc
}

export const revalidateOnDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await purge(['feed:home', 'breaking', `article:${doc?.id}`], req.payload.logger)
  return doc
}

export const revalidateTaxonomy: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purge(['config', 'feed:home'], req.payload.logger)
  return doc
}
