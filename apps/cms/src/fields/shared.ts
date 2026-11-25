/**
 * Field builders reused across collections.
 *
 * Bilingual naming uses explicit name_hi / name_en sibling fields rather than
 * Payload's field-level localization (ARCHITECTURE.md §8). That keeps every
 * read to a single row with no locale join, which is what the feed queries need.
 */
import type { Field, SelectField } from 'payload'

export const bilingualName = (opts?: { required?: boolean }): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'name_hi',
        type: 'text',
        label: 'नाम (Hindi)',
        required: opts?.required ?? true,
        admin: { width: '50%' },
      },
      {
        name: 'name_en',
        type: 'text',
        label: 'Name (English)',
        admin: { width: '50%' },
      },
    ],
  },
]

/**
 * Slugs are permanent. They appear in URLs (PRD §5.2) and an article URL must
 * never change -- a headline edit keeps the numeric id suffix stable, and a
 * city slug is a route. Editable by admins only, once set.
 */
export const slugField = (opts?: { unique?: boolean; description?: string }): Field => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: opts?.unique ?? true,
  index: true,
  admin: {
    position: 'sidebar',
    description:
      opts?.description ??
      'Lowercase, hyphenated, Latin. Permanent once published — changing it breaks every existing link.',
  },
  hooks: {
    beforeValidate: [
      ({ value }) =>
        typeof value === 'string'
          ? value
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9\s-]/g, '')
              .replace(/\s+/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          : value,
    ],
  },
})

/** hi/en article-level language. Not Payload localization -- see above. */
export const languageField: SelectField = {
  name: 'language',
  type: 'select',
  required: true,
  defaultValue: 'hi',
  index: true,
  options: [
    { label: 'हिन्दी', value: 'hi' },
    { label: 'English', value: 'en' },
  ],
  admin: { position: 'sidebar' },
}

/** Geo triple, used by articles, short news, public reports and jobs. */
export const geoFields = (opts?: { required?: boolean }): Field => ({
  type: 'collapsible',
  label: 'स्थान / Location',
  admin: { initCollapsed: false },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'state',
          type: 'relationship',
          relationTo: 'states',
          required: opts?.required ?? false,
          index: true,
          admin: { width: '33%' },
        },
        {
          name: 'district',
          type: 'relationship',
          relationTo: 'districts',
          index: true,
          admin: { width: '33%' },
        },
        {
          name: 'city',
          type: 'relationship',
          relationTo: 'cities',
          index: true,
          admin: {
            width: '33%',
            description: 'Drives the local-first feed — set it whenever the story is local.',
          },
        },
      ],
    },
  ],
})

/** SEO block. Discover needs these on every article (ARCHITECTURE.md §6). */
export const seoFields: Field = {
  type: 'collapsible',
  label: 'SEO',
  admin: { initCollapsed: true },
  fields: [
    {
      name: 'seoTitle',
      type: 'text',
      maxLength: 110,
      admin: { description: 'Falls back to the headline. Discover truncates past ~110 characters.' },
    },
    {
      name: 'seoDescription',
      type: 'textarea',
      maxLength: 200,
      admin: { description: 'Falls back to the standfirst.' },
    },
    {
      name: 'canonicalUrl',
      type: 'text',
      admin: { description: 'Only set this when republishing content that lives elsewhere.' },
    },
  ],
}

/** Stamps the creating user, which `canUpdateArticle` relies on. */
export const createdByField: Field = {
  name: 'createdBy',
  type: 'relationship',
  relationTo: 'cms-users',
  index: true,
  admin: { readOnly: true, position: 'sidebar' },
  hooks: {
    beforeChange: [
      ({ req, operation, value }) => (operation === 'create' ? (req.user?.id ?? value) : value),
    ],
  },
}
