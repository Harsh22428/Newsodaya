/**
 * Role predicates for Payload access control.
 *
 * Payload has no role primitive -- this is it. Roles live on CmsUsers.roles.
 *
 * NOTE: `reader` is deliberately NOT a CMS role. Readers are rows in
 * app.app_user, authenticated by the NestJS API, and never touch Payload.
 * Adding 'reader' here would give every signed-up member of the public a
 * login to the newsroom.
 */
import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'editor' | 'reporter' | 'moderator'

export const ROLES: Role[] = ['admin', 'editor', 'reporter', 'moderator']

type MaybeUser = { roles?: Role[] | null; id?: string | number } | null | undefined

const has = (user: MaybeUser, ...roles: Role[]) =>
  Boolean(user?.roles?.some((r) => roles.includes(r)))

export const isAdmin: Access = ({ req: { user } }) => has(user as MaybeUser, 'admin')
export const isEditorOrAbove: Access = ({ req: { user } }) =>
  has(user as MaybeUser, 'admin', 'editor')
export const isModeratorOrAbove: Access = ({ req: { user } }) =>
  has(user as MaybeUser, 'admin', 'moderator')
export const isStaff: Access = ({ req: { user } }) => Boolean(user)
export const anyone: Access = () => true

/** Field-level twins. Payload types these separately. */
export const isAdminField: FieldAccess = ({ req: { user } }) => has(user as MaybeUser, 'admin')
export const isEditorOrAboveField: FieldAccess = ({ req: { user } }) =>
  has(user as MaybeUser, 'admin', 'editor')

/**
 * Published-only for the public; everything for staff.
 * Returning a `Where` rather than false is what lets anonymous REST reads work
 * without exposing drafts.
 */
export const publishedOrStaff: Access = ({ req: { user } }) => {
  if (user) return true
  return { _status: { equals: 'published' } }
}

/**
 * Editors and admins may edit anything. A reporter may edit only their own
 * work, and only while it is still a draft -- once published it is the
 * newsroom's, not theirs.
 *
 * The publish gate itself is enforced separately, field-level on `_status`
 * (see collections/Articles.ts). Document-level access alone would let a
 * reporter flip their own draft to published.
 */
export const canUpdateArticle: Access = (({ req: { user } }) => {
  const u = user as MaybeUser
  if (has(u, 'admin', 'editor')) return true
  if (has(u, 'reporter') && u?.id) {
    return {
      and: [{ createdBy: { equals: u.id } }, { _status: { not_equals: 'published' } }],
    }
  }
  return false
}) as Access

/** Own-document filter, for collections where ownership is the whole rule. */
export const isOwnDoc =
  (field = 'createdBy'): Access =>
  ({ req: { user } }) => {
    const u = user as MaybeUser
    if (has(u, 'admin')) return true
    if (!u?.id) return false
    return { [field]: { equals: u.id } }
  }

/** CmsUsers: admins manage everyone, everyone else sees only themselves. */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  const u = user as MaybeUser
  if (has(u, 'admin')) return true
  if (!u?.id) return false
  return { id: { equals: u.id } }
}
