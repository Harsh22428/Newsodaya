import type { CollectionBeforeValidateHook } from 'payload'
import { APIError } from 'payload'

/**
 * Keeps hi <-> en article links sane.
 *
 * Articles are translated at the document level (ARCHITECTURE.md §8): editors
 * write two articles and link them, rather than one bilingual blob. That makes
 * the 🌐 toggle a lookup and the fallback trivial -- but only if the link is
 * well-formed, which is what this enforces:
 *
 *   1. An article cannot be its own translation.
 *   2. The target must be in a different language.
 *   3. Two articles cannot both claim the same translation target.
 */
export const enforceTranslationLink: CollectionBeforeValidateHook = async ({
  data,
  req,
  originalDoc,
  operation,
}) => {
  const targetId = data?.translationOf
  if (!targetId) return data

  const selfId = originalDoc?.id ?? data?.id
  if (selfId && String(targetId) === String(selfId)) {
    throw new APIError('An article cannot be its own translation.', 400)
  }

  const target = await req.payload.findByID({
    collection: 'articles',
    id: targetId,
    depth: 0,
    req,
  })

  if (target?.language === data?.language) {
    throw new APIError(
      `Translation target is also "${data?.language}". Link a Hindi article to its English version, not to another article in the same language.`,
      400,
    )
  }

  const claimed = await req.payload.find({
    collection: 'articles',
    depth: 0,
    limit: 1,
    where: {
      and: [
        { translationOf: { equals: targetId } },
        ...(selfId ? [{ id: { not_equals: selfId } }] : []),
      ],
    },
    req,
  })

  if (claimed.totalDocs > 0) {
    throw new APIError(
      `That article is already linked as the translation of #${claimed.docs[0]?.id}.`,
      400,
    )
  }

  // Mirror the link so navigation works in both directions. Only on update --
  // on create the id does not exist yet, and afterChange would be needed.
  if (operation === 'update' && selfId && !target?.translationOf) {
    await req.payload.update({
      collection: 'articles',
      id: targetId,
      data: { translationOf: selfId },
      depth: 0,
      req,
      context: { skipTranslationMirror: true },
    })
  }

  return data
}
