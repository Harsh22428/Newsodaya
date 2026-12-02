import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove, isStaff } from '../access'

export const ShortNewsVideos: CollectionConfig = {
  slug: 'short-news-videos',
  labels: { singular: 'शॉर्ट खबर का वीडियो', plural: 'शॉर्ट खबरों के वीडियो' },
  admin: { group: 'Content', useAsTitle: 'filename' },
  access: { read: anyone, create: isStaff, update: isEditorOrAbove, delete: isAdmin },
  upload: {
    mimeTypes: ['video/mp4'],
    staticDir: 'media/short-news-videos',
    focalPoint: false,
    crop: false,
  },
  fields: [
    {
      name: 'prefix',
      type: 'text',
      defaultValue: 'short-news-videos',
      admin: { hidden: true, readOnly: true },
    },
  ],
}
