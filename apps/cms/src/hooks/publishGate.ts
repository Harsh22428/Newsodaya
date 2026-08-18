import type { CollectionBeforeChangeHook } from 'payload'
import { APIError } from 'payload'

type Role = 'admin' | 'editor' | 'reporter' | 'moderator'

/**
 * Only editors and admins may publish.
 *
 * This is a hook rather than field-level access on `_status` because Payload
 * generates `_status` itself when versions.drafts is enabled, and overriding
 * its access is brittle across upgrades. Document-level access alone is not
 * enough: a reporter updating their own draft to `_status: 'published'` is,
 * to Payload, just an update to a document they own.
 *
 * Unpublishing is gated the same way -- a reporter must not be able to pull a
 * live story down on their own either.
 */
export const publishGate: CollectionBeforeChangeHook = async ({
  data,
  req,
  originalDoc,
  operation,
}) => {
  // No user means this is trusted server code -- a seed, a migration, or a
  // scheduled job going through Payload's Local API. It cannot be an
  // unauthenticated HTTP request: `access.create: isStaff` rejects those
  // before any hook runs, so there is nothing to gate here.
  if (!req.user) return data

  const roles = ((req.user as { roles?: Role[] }).roles ?? []) as Role[]
  const privileged = roles.includes('admin') || roles.includes('editor')
  if (privileged) return data

  const nextStatus = data?._status
  const prevStatus = operation === 'update' ? originalDoc?._status : 'draft'

  if (nextStatus === 'published' && prevStatus !== 'published') {
    throw new APIError(
      'आपके पास प्रकाशित करने की अनुमति नहीं है। कृपया समीक्षा के लिए भेजें। ' +
        '(Only editors and admins can publish. Save as draft and submit for review.)',
      403,
    )
  }

  if (prevStatus === 'published' && nextStatus === 'draft') {
    throw new APIError(
      'प्रकाशित लेख को केवल संपादक हटा सकते हैं। (Only editors can unpublish.)',
      403,
    )
  }

  return data
}
