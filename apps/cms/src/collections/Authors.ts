import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { slugField } from '../fields/shared'

/**
 * Powers /author/* and the Person schema.
 *
 * Not in the original sketches, but 2026 Discover leans hard on local
 * authority signals -- an India-based author bio with a real byline is one of
 * the strongest ranking signals available to a new brand (ARCHITECTURE.md §6).
 */
export const Authors: CollectionConfig = {
  slug: 'authors',
  labels: { singular: 'Author', plural: 'लेखक' },
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'designation', 'city'],
    group: 'Content',
  },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  fields: [
    { name: 'displayName', type: 'text', required: true },
    slugField(),
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'designation', type: 'text', admin: { description: 'e.g. जिला संवाददाता, गोंडा' } },
    { name: 'bio_hi', type: 'textarea', label: 'परिचय (Hindi)', required: true },
    { name: 'bio_en', type: 'textarea', label: 'Bio (English)' },
    { name: 'city', type: 'relationship', relationTo: 'cities' },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'cms-users',
      admin: {
        description: 'Links the byline to a login, so a reporter can file their own stories.',
      },
    },
    {
      name: 'socialLinks',
      type: 'array',
      fields: [
        {
          name: 'platform',
          type: 'select',
          options: ['x', 'facebook', 'instagram', 'linkedin', 'youtube'],
        },
        { name: 'url', type: 'text' },
      ],
    },
  ],
}
