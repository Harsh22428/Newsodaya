import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminOrSelf, isAdminField, ROLES } from '../access'

/**
 * Newsroom staff only. Readers live in app.app_user and authenticate against
 * the NestJS API -- they must never appear here.
 */
export const CmsUsers: CollectionConfig = {
  slug: 'cms-users',
  labels: { singular: 'Staff User', plural: 'उपयोगकर्ता व भूमिकाएँ' },
  auth: {
    tokenExpiration: 4 * 24 * 60 * 60,
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'roles'],
    group: 'Admin',
  },
  access: {
    read: isAdminOrSelf,
    create: isAdmin,
    update: isAdminOrSelf,
    delete: isAdmin,
    admin: () => true,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'profilePicture',
      type: 'upload',
      relationTo: 'staff-profile-photos',
      access: {
        create: () => false,
        // The admin checks field permissions before it has a document ID.
        // Payload supplies the ID on writes, where only the owner may edit it.
        update: ({ id, req: { user } }) => Boolean(user && (id == null || String(user.id) === String(id))),
      },
      filterOptions: ({ user }) => (user ? { owner: { equals: user.id } } : false),
      admin: {
        components: { Field: '/components/admin/ProfilePictureField#ProfilePictureField' },
        description: 'Optional. Shown with your greeting on the CMS dashboard.',
      },
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['reporter'],
      options: ROLES.map((r) => ({ label: r, value: r })),
      // Self-service role escalation is the obvious hole here. Field-level
      // admin-only closes it even though the document is self-editable.
      access: { create: isAdminField, update: isAdminField },
    },
    {
      name: 'city',
      type: 'relationship',
      relationTo: 'cities',
      admin: { description: 'District correspondents: their beat.' },
    },
  ],
}
