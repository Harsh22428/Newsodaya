import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { bilingualName, slugField } from '../fields/shared'

/** The taxonomy from PRD §5.1. Drives top nav, drawer and URL first segment. */
export const Sections: CollectionConfig = {
  slug: 'sections',
  labels: { singular: 'Section', plural: 'सेक्शन' },
  admin: { useAsTitle: 'name_hi', defaultColumns: ['name_hi', 'slug', 'sortOrder'], group: 'Taxonomy' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: 'sortOrder',
  fields: [
    ...bilingualName(),
    slugField({ description: 'First URL segment, e.g. /crime/. Permanent.' }),
    { name: 'parent', type: 'relationship', relationTo: 'sections' },
    { name: 'sortOrder', type: 'number', defaultValue: 100, admin: { position: 'sidebar' } },
    {
      name: 'isInBottomNav',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Max 5 — the bottom bar becomes unusable in Devanagari beyond that.',
      },
    },
    { name: 'isInTopNav', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'description', type: 'textarea' },
  ],
}
