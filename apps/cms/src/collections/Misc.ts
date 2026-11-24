import { APIError, type CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { anyone, isAdmin, isEditorOrAbove, isModeratorOrAbove } from '../access'
import { slugField, languageField } from '../fields/shared'
import { istDateKey } from '../fields/publicationTime'

/**
 * Report-abuse sink. Required on every UGC post under IT Rules 2021 §3(1)(d)
 * -- a visible complaint mechanism is not optional for an intermediary.
 */
export const AbuseReports: CollectionConfig = {
  slug: 'abuse-reports',
  labels: { singular: 'Abuse Report', plural: 'शिकायतें' },
  admin: {
    useAsTitle: 'reason',
    defaultColumns: ['entityType', 'entityId', 'reason', 'status', 'createdAt'],
    group: 'Moderation',
  },
  access: {
    read: isModeratorOrAbove,
    create: anyone, // anyone must be able to complain, logged in or not
    update: isModeratorOrAbove,
    delete: isAdmin,
  },
  defaultSort: 'createdAt',
  fields: [
    {
      name: 'entityType',
      type: 'select',
      required: true,
      options: ['public-report', 'article', 'short-news', 'comment'],
      index: true,
    },
    { name: 'entityId', type: 'text', required: true, index: true },
    {
      name: 'reason',
      type: 'select',
      required: true,
      options: [
        { label: 'मानहानि', value: 'defamation' },
        { label: 'सांप्रदायिक / भड़काऊ', value: 'communal' },
        { label: 'अश्लील', value: 'obscene' },
        { label: 'फ़र्ज़ी सूचना', value: 'misinformation' },
        { label: 'निजता का उल्लंघन', value: 'privacy' },
        { label: 'कॉपीराइट', value: 'copyright' },
        { label: 'अन्य', value: 'other' },
      ],
    },
    { name: 'note', type: 'textarea', maxLength: 1000 },
    { name: 'reporterUserId', type: 'text', admin: { readOnly: true } },
    { name: 'reporterContact', type: 'text' },
    { name: 'reporterIp', type: 'text', admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'खुली', value: 'open' },
        { label: 'जाँच में', value: 'reviewing' },
        { label: 'कार्रवाई हुई', value: 'actioned' },
        { label: 'खारिज', value: 'dismissed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'acknowledgedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        description: 'IT Rules 2021: acknowledge within 24h, resolve within 15 days.',
      },
    },
    { name: 'resolutionNote', type: 'textarea' },
  ],
}

/**
 * Policy pages: Privacy, Terms, Grievance Officer, Editorial Policy and the
 * rest. Required by IT Rules 2021, the DPDP Act, Play Store, and AdSense
 * (ADSENSE §3.1) -- four separate reasons, so these are P0, not filler.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'पेज' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', '_status'], group: 'Site' },
  access: {
    read: ({ req: { user } }) => (user ? true : { _status: { equals: 'published' } }),
    create: isAdmin,
    update: isEditorOrAbove,
    delete: isAdmin,
  },
  versions: { drafts: true },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ unique: false }),
    languageField,
    { name: 'body', type: 'richText', editor: lexicalEditor({}), required: true },
    {
      name: 'showInFooter',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
}

/** 301s. Article URLs must never break (ARCHITECTURE.md §6). */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirect', plural: 'रीडायरेक्ट' },
  admin: { useAsTitle: 'from', defaultColumns: ['from', 'to', 'permanent'], group: 'Site' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  fields: [
    { name: 'from', type: 'text', required: true, unique: true, index: true },
    { name: 'to', type: 'text', required: true },
    { name: 'permanent', type: 'checkbox', defaultValue: true, admin: { description: '301 vs 302' } },
  ],
}

export const Horoscope: CollectionConfig = {
  slug: 'horoscope',
  labels: { singular: 'राशि का राशिफल', plural: 'राशिफल प्रविष्टियाँ' },
  admin: { useAsTitle: 'sign', defaultColumns: ['sign', 'edition', 'language'], group: 'Verticals' },
  access: {
    read: ({ req }) => {
      if (req.user) return true
      const now = new Date()
      return {
        'edition.date': { less_than_equal: istDateKey(now) },
        'edition.publishAt': { less_than_equal: now.toISOString() },
      }
    },
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isAdmin,
  },
  defaultSort: '-date',
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        const relation = data?.edition ?? originalDoc?.edition
        const id = typeof relation === 'object' ? relation?.id : relation
        if (!data || !id) return data
        const edition = await req.payload.findByID({
          collection: 'horoscope-editions',
          id,
          select: { date: true },
          req,
        })
        if (!edition.date) throw new APIError('राशिफल की तारीख चुनें।', 400)
        return { ...data, date: `${edition.date}T00:00:00.000Z` }
      },
    ],
  },
  fields: [
    {
      name: 'edition',
      type: 'relationship',
      relationTo: 'horoscope-editions',
      label: 'राशिफल की तारीख',
      required: true,
      index: true,
    },
    {
      name: 'sign',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'मेष (Aries)', value: 'aries' },
        { label: 'वृषभ (Taurus)', value: 'taurus' },
        { label: 'मिथुन (Gemini)', value: 'gemini' },
        { label: 'कर्क (Cancer)', value: 'cancer' },
        { label: 'सिंह (Leo)', value: 'leo' },
        { label: 'कन्या (Virgo)', value: 'virgo' },
        { label: 'तुला (Libra)', value: 'libra' },
        { label: 'वृश्चिक (Scorpio)', value: 'scorpio' },
        { label: 'धनु (Sagittarius)', value: 'sagittarius' },
        { label: 'मकर (Capricorn)', value: 'capricorn' },
        { label: 'कुम्भ (Aquarius)', value: 'aquarius' },
        { label: 'मीन (Pisces)', value: 'pisces' },
      ],
    },
    { name: 'date', type: 'date', required: true, index: true, admin: { hidden: true } },
    languageField,
    { name: 'text', type: 'textarea', required: true, admin: { rows: 4 } },
    {
      type: 'row',
      fields: [
        { name: 'love', type: 'text', label: 'लव', admin: { width: '33%' } },
        { name: 'career', type: 'text', label: 'करियर', admin: { width: '33%' } },
        { name: 'health', type: 'text', label: 'स्वास्थ्य', admin: { width: '33%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'luckyColor', type: 'text', label: 'शुभ रंग', admin: { width: '33%' } },
        { name: 'luckyNumber', type: 'text', label: 'शुभ अंक', admin: { width: '33%' } },
        { name: 'direction', type: 'text', label: 'दिशा', admin: { width: '33%' } },
      ],
    },
  ],
}

/** अध्यात्म — पूजा विधि, व्रत/त्योहार, मंदिर, आरती (PRD §6.6). */
export const AdhyatmPosts: CollectionConfig = {
  slug: 'adhyatm-posts',
  labels: { singular: 'Adhyatm Post', plural: 'अध्यात्म' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'type', 'publishedAt'], group: 'Verticals' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  versions: { drafts: true },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ unique: false }),
    {
      name: 'type',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'पूजा विधि', value: 'pooja' },
        { label: 'व्रत / त्योहार', value: 'vrat' },
        { label: 'धार्मिक स्थल', value: 'temple' },
        { label: 'आरती / चालीसा', value: 'aarti' },
      ],
    },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'body', type: 'richText', editor: lexicalEditor({}), required: true },
    languageField,
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
  ],
}

/** Jobs — structured so it can carry JobPosting schema later (PRD §6.8). */
export const JobPosts: CollectionConfig = {
  slug: 'job-posts',
  labels: { singular: 'Job', plural: 'जॉब्स' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'department', 'lastDate'], group: 'Verticals' },
  access: { read: anyone, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  versions: { drafts: true },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ unique: false }),
    { name: 'department', type: 'text' },
    { name: 'qualification', type: 'textarea' },
    { name: 'vacancies', type: 'number' },
    { name: 'lastDate', type: 'date', index: true },
    { name: 'applyUrl', type: 'text' },
    { name: 'state', type: 'relationship', relationTo: 'states', index: true },
    { name: 'body', type: 'richText', editor: lexicalEditor({}) },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
  ],
}

/**
 * Direct local ad inventory (PRD §10) -- the sugar-mill-style creative sold
 * per city/section. Google Ad Manager handles programmatic; this is the
 * admin-uploaded half.
 */
export const AdSlots: CollectionConfig = {
  slug: 'ad-slots',
  labels: { singular: 'Ad Slot', plural: 'विज्ञापन स्लॉट' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'placement', 'isActive'], group: 'Site' },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'placement',
      type: 'select',
      required: true,
      index: true,
      options: ['home-atf', 'home-feed', 'article-inline-1', 'article-inline-2', 'article-end', 'rail'],
    },
    { name: 'platform', type: 'select', defaultValue: 'all', options: ['all', 'web', 'app'] },
    { name: 'creative', type: 'upload', relationTo: 'media' },
    { name: 'targetUrl', type: 'text' },
    { name: 'city', type: 'relationship', relationTo: 'cities' },
    { name: 'section', type: 'relationship', relationTo: 'sections' },
    {
      type: 'row',
      fields: [
        { name: 'startsAt', type: 'date', admin: { width: '50%' } },
        { name: 'endsAt', type: 'date', admin: { width: '50%' } },
      ],
    },
    { name: 'isActive', type: 'checkbox', defaultValue: false, index: true, admin: { position: 'sidebar' } },
  ],
}
