import type { Access, CollectionConfig } from 'payload'
import { isAdmin, isStaff } from '../access'

const isAdminOrOwner: Access = (args) => {
  const { user } = args.req
  if (!user) return false
  return isAdmin(args) ? true : { owner: { equals: user.id } }
}

export const StaffProfilePhotos: CollectionConfig = {
  slug: 'staff-profile-photos',
  labels: { singular: 'Profile Photo', plural: 'Profile Photos' },
  admin: { group: 'Admin', hidden: true },
  access: { read: isAdminOrOwner, create: isStaff, update: isAdminOrOwner, delete: isAdminOrOwner },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (data && operation === 'create' && req.user) data.owner = req.user.id
        return data
      },
    ],
  },
  upload: {
    staticDir: 'staff-profile-photos',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    resizeOptions: { width: 320, height: 320, fit: 'inside', withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 82 } },
    withMetadata: false,
    bulkUpload: false,
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
  fields: [
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'cms-users',
      index: true,
      admin: { hidden: true },
      access: { update: () => false },
    },
    {
      name: 'prefix',
      type: 'text',
      defaultValue: 'staff-profile-photos',
      admin: { hidden: true, readOnly: true },
      access: { create: () => false, update: () => false },
    },
  ],
}
