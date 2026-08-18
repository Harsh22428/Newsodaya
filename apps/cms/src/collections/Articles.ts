import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { isAdmin, isStaff, publishedOrStaff, canUpdateArticle } from '../access'
import {
  createdByField,
  geoFields,
  languageField,
  seoFields,
  slugField,
} from '../fields/shared'
import { revalidateArticle } from '../hooks/revalidate'
import { enforceTranslationLink } from '../hooks/translation'
import { publishGate } from '../hooks/publishGate'

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'लेख' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'section', 'city', 'isBreaking', '_status', 'publishedAt'],
    group: 'Content',
    livePreview: {
      url: ({ data }) =>
        `${process.env.NEXT_PUBLIC_SITE_URL}/api/preview?slug=${data?.slug}&id=${data?.id}`,
    },
  },
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canUpdateArticle,
    delete: isAdmin,
  },
  // Drafts give scheduled publish, revision history and live preview.
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 20 },
  defaultSort: '-publishedAt',
  hooks: {
    beforeValidate: [enforceTranslationLink],
    beforeChange: [publishGate],
    afterChange: [revalidateArticle],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      maxLength: 140,
      admin: {
        description: 'शीर्षक — aim for ≤70 characters. Discover truncates long headlines.',
      },
    },
    slugField({
      unique: false,
      description:
        'URL is /<section>/<slug>-<id>. The numeric id keeps links alive when a headline is edited.',
    }),
    {
      name: 'standfirst',
      type: 'textarea',
      maxLength: 300,
      admin: { description: 'The two-line summary under the headline (PRD §6.2).' },
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Uploaded once; 16:9, 4:3 and 1:1 crops are generated automatically.',
      },
    },
    {
      name: 'body',
      type: 'richText',
      editor: lexicalEditor({}),
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'section',
          type: 'relationship',
          relationTo: 'sections',
          required: true,
          index: true,
          admin: { width: '50%' },
        },
        {
          name: 'author',
          type: 'relationship',
          relationTo: 'authors',
          required: true,
          index: true,
          admin: { width: '50%', description: 'Real bylines are a Discover ranking signal.' },
        },
      ],
    },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, index: true },
    geoFields(),
    languageField,
    {
      name: 'translationOf',
      type: 'relationship',
      relationTo: 'articles',
      admin: {
        position: 'sidebar',
        description: 'The same story in the other language. Powers the 🌐 toggle and hreflang.',
      },
      filterOptions: ({ data }) => ({
        language: { not_equals: data?.language ?? 'hi' },
      }),
    },
    {
      name: 'isBreaking',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Puts the headline in the red breaking box (6 lines max) and the ticker.',
      },
    },
    {
      name: 'isEditorPick',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Set a future date to schedule.',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) =>
            value ?? (siblingData?._status === 'published' ? new Date().toISOString() : value),
        ],
      },
    },
    {
      name: 'viewCount',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar' },
    },
    createdByField,
    seoFields,
  ],
}
