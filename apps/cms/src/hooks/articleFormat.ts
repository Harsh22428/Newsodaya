import type { CollectionBeforeChangeHook } from 'payload'
import { APIError } from 'payload'

interface LexicalNode {
  type?: string
  text?: string
  children?: LexicalNode[]
}

const textOf = (node: LexicalNode): string =>
  node.text ?? (node.children ?? []).map(textOf).join('')

/**
 * Drafts "मुख्य बातें" from the body: the first full sentence of each of the
 * first three paragraphs that has one.
 *
 * Extractive on purpose. Nothing here can say something the reporter did not
 * write, which is the property a draft the desk will skim needs most. It is a
 * starting point for the editor, not a summary to publish as-is -- which is
 * why `highlightsApproved` stays false until a person ticks it.
 */
export function draftHighlights(body: unknown): string {
  const root = (body as { root?: LexicalNode })?.root
  const paragraphs = (root?.children ?? [])
    .filter((n) => n.type === 'paragraph')
    .map((n) => textOf(n).trim())
    .filter(Boolean)

  const points: string[] = []
  for (const para of paragraphs) {
    // Split on the danda and on Latin sentence ends.
    const sentences = para
      .split(/(?<=[।.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    // "गोंडा।" at the head of a paragraph is a dateline, not a point.
    const first = sentences.find((s) => s.replace(/[।.!?]$/, '').length > 24)
    if (!first) continue
    points.push(first.length > 160 ? `${first.slice(0, 157).trimEnd()}…` : first)
    if (points.length === 3) break
  }
  return points.join('\n')
}

/**
 * Fills the highlights draft when the field is empty, and withdraws approval
 * whenever the text is machine-written. An editor who clears the field and
 * saves gets a fresh draft; one who edits it keeps their words.
 */
export const highlightsDraft: CollectionBeforeChangeHook = ({ data }) => {
  if (!data) return data
  const current = typeof data.highlights === 'string' ? data.highlights.trim() : ''
  if (current) return data

  const drafted = draftHighlights(data.body)
  if (!drafted) return data
  return { ...data, highlights: drafted, highlightsApproved: false }
}

/**
 * A story cannot be published without a photograph.
 *
 * A front page of picture-less cards reads as a mockup, and every share of a
 * photo-less story goes out with the generic site card. Seeds and scheduled
 * jobs (no `req.user`) are exempt, the same way they are for publishGate.
 *
 * The format-specific checks live here too, so an editor gets one clear
 * message at publish time rather than a broken page afterwards.
 */
export const formatGate: CollectionBeforeChangeHook = ({ data, req, originalDoc, operation }) => {
  if (!req.user || !data) return data

  const prevStatus = operation === 'update' ? originalDoc?._status : 'draft'
  const publishing = data._status === 'published' && prevStatus !== 'published'
  if (!publishing) return data

  if (!data.heroImage) {
    throw new APIError(
      'प्रकाशित करने से पहले मुख्य फोटो जोड़ें। (A hero image is required to publish.)',
      400,
    )
  }
  if (data.format === 'video' && !data.videoUrl) {
    throw new APIError('वीडियो खबर के लिए वीडियो लिंक ज़रूरी है। (Add the video URL.)', 400)
  }
  if (data.format === 'photo' && !(Array.isArray(data.gallery) && data.gallery.length >= 2)) {
    throw new APIError(
      'फोटो गैलरी में कम से कम दो फोटो होनी चाहिए। (A photo gallery needs at least two images.)',
      400,
    )
  }
  return data
}
