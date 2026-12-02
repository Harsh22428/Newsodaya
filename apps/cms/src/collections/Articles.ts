import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { isAdmin, isEditorOrAboveField, isStaff, publishedOrStaff, canUpdateArticle } from '../access'
import {
  createdByField,
  geoFields,
  languageField,
  seoFields,
  slugField,
} from '../fields/shared'
import { revalidateArticle, revalidateOnDelete } from '../hooks/revalidate'
import { enforceTranslationLink } from '../hooks/translation'
import { publishGate } from '../hooks/publishGate'
import { formatGate, highlightsDraft } from '../hooks/articleFormat'
import { applyHomepageLead, prepareHomepageLead } from '../hooks/homepageLead'

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'लेख' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'section', 'city', 'isBreaking', '_status', 'publishedAt'],
    group: 'Content',
    components: { edit: { PublishButton: '/components/admin/PublicationTime#ArticlePublishButton' } },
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
    beforeChange: [publishGate, formatGate, highlightsDraft, prepareHomepageLead],
    afterChange: [applyHomepageLead, revalidateArticle],
    afterDelete: [revalidateOnDelete],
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
      type: 'collapsible',
      label: 'मुख्य बातें',
      fields: [
        {
          name: 'highlights',
          type: 'textarea',
          maxLength: 600,
          admin: {
            rows: 4,
            description:
              'Three points, one per line, shown in a box above the story. Leave empty and save: a draft is written from the body. Edit it, then tick the box below.',
          },
        },
        {
          name: 'highlightsApproved',
          type: 'checkbox',
          defaultValue: false,
          label: 'मुख्य बातें जाँच ली हैं — दिखाएँ',
          admin: {
            description:
              'Nothing is shown to readers until an editor has read the points and ticked this.',
          },
        },
      ],
    },
    {
      name: 'format',
      type: 'select',
      required: true,
      defaultValue: 'standard',
      index: true,
      options: [
        { label: 'खबर (Standard)', value: 'standard' },
        { label: 'लाइव ब्लॉग (Live)', value: 'live' },
        { label: 'फोटो गैलरी (Photo)', value: 'photo' },
        { label: 'वीडियो (Video)', value: 'video' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Live adds a timeline of updates and a LIVE tag. Photo adds a gallery. Video adds a player and lists the story on /video.',
      },
    },
    {
      name: 'liveUpdates',
      type: 'array',
      labels: { singular: 'अपडेट', plural: 'लाइव अपडेट' },
      admin: {
        condition: (data) => data?.format === 'live',
        description: 'Newest first on the page, whatever order they are entered in.',
        initCollapsed: true,
      },
      fields: [
        {
          name: 'at',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'title', type: 'text', maxLength: 140 },
        { name: 'text', type: 'textarea', required: true, maxLength: 1200 },
      ],
    },
    {
      name: 'gallery',
      type: 'array',
      labels: { singular: 'फोटो', plural: 'गैलरी' },
      admin: { condition: (data) => data?.format === 'photo', initCollapsed: true },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', type: 'text', maxLength: 200 },
      ],
    },
    {
      type: 'row',
      admin: { condition: (data) => data?.format === 'video' },
      fields: [
        {
          name: 'videoUrl',
          type: 'text',
          admin: {
            width: '70%',
            description: 'A YouTube link, or a direct .mp4 URL from our own storage.',
          },
        },
        {
          name: 'videoDuration',
          type: 'text',
          maxLength: 8,
          admin: { width: '30%', description: 'As shown on the thumbnail, e.g. 2:14' },
        },
      ],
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
      label: 'प्रकाशन की तारीख और समय (IST)',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/PublicationTime#ArticlePublicationTime' },
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) =>
            value ?? (siblingData?._status === 'published' ? new Date().toISOString() : value),
        ],
      },
    },
    {
      name: 'setAsHomepageLead',
      type: 'checkbox',
      label: 'मुखपृष्ठ की मुख्य खबर बनाएँ',
      defaultValue: false,
      access: {
        read: isEditorOrAboveField,
        create: isEditorOrAboveField,
        update: isEditorOrAboveField,
      },
      admin: {
        position: 'sidebar',
        description:
          'अभी प्रकाशित करने पर यह लेख अपनी भाषा के मुखपृष्ठ की सबसे ऊपर वाली खबर बनेगा। शेड्यूल किए गए लेख को लाइव होने के बाद होम लेआउट से चुनें।',
      },
      hooks: { beforeDuplicate: [() => false] },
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
