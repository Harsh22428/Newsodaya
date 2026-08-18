import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, isModeratorOrAbove } from '../access'
import { revalidatePublicReport } from '../hooks/revalidate'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/**
 * पब्लिक रिपोर्ट — citizen journalism, and the product's moat (PRD §6.5).
 *
 * It is also the reason Newsodaya is an intermediary under India's IT Rules
 * 2021, which is why several things here are non-negotiable rather than
 * design choices:
 *
 *   - Pre-moderation. Nothing is publicly readable until a moderator approves
 *     it. `create: () => false` here is deliberate: rows are inserted by the
 *     NestJS API with status='pending'. Nobody creates one through the admin.
 *   - Every post carries a UGC disclaimer and a report-abuse route (rendered
 *     by the web app; the abuse-reports collection is the sink).
 *   - Full audit trail: creator, IP, device, moderator, timestamps.
 *   - 7-day lifetime, admin-only override.
 *
 * NOTE: the API writes directly to this table via Drizzle, which bypasses
 * these hooks. That is fine for create -- a pending report is not public, so
 * there is nothing to revalidate. Approve/reject happen here in the admin, so
 * the revalidation hook does fire on the transition that matters.
 */
export const PublicReports: CollectionConfig = {
  slug: 'public-reports',
  labels: { singular: 'Public Report', plural: 'पब्लिक रिपोर्ट क्यू' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'city', 'status', 'createdAt'],
    group: 'Moderation',
    description: 'Pre-moderation queue. Nothing here is public until approved.',
    listSearchableFields: ['title', 'description'],
  },
  access: {
    // Anonymous readers see approved posts only. Staff see the queue.
    read: ({ req: { user } }) => (user ? true : { status: { equals: 'approved' } }),
    create: () => false,
    update: isModeratorOrAbove,
    delete: isAdmin,
  },
  defaultSort: 'createdAt',
  hooks: {
    afterChange: [revalidatePublicReport],
    beforeChange: [
      ({ data, req, originalDoc, operation }) => {
        const becomingApproved =
          data?.status === 'approved' && originalDoc?.status !== 'approved'

        if (becomingApproved) {
          data.publishedAt ??= new Date().toISOString()
          // Lifetime starts when it goes live, not when it was submitted --
          // a post stuck in the queue for two days should still get 7 days.
          data.expiresAt ??= new Date(Date.now() + SEVEN_DAYS_MS).toISOString()
        }
        if (operation === 'update' && req.user) {
          data.moderatedBy = req.user.id
          data.moderatedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      maxLength: 500,
      admin: { rows: 5 },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'सड़क', value: 'road' },
        { label: 'पानी', value: 'water' },
        { label: 'बिजली', value: 'electricity' },
        { label: 'सफाई', value: 'sanitation' },
        { label: 'अन्य', value: 'other' },
      ],
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 4,
      admin: { description: '1–4 photos. EXIF is stripped on upload.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'समीक्षा में (pending)', value: 'pending' },
        { label: 'स्वीकृत (approved)', value: 'approved' },
        { label: 'अस्वीकृत (rejected)', value: 'rejected' },
        { label: 'संग्रहित (archived)', value: 'archived' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'rejectReason',
      type: 'select',
      options: [
        { label: 'व्यक्तिगत हमला / मानहानि', value: 'defamatory' },
        { label: 'सांप्रदायिक / भड़काऊ', value: 'communal' },
        { label: 'फ़र्ज़ी या असत्यापित', value: 'unverified' },
        { label: 'अश्लील सामग्री', value: 'obscene' },
        { label: 'डुप्लिकेट', value: 'duplicate' },
        { label: 'समाचार से असंबंधित', value: 'irrelevant' },
        { label: 'अन्य', value: 'other' },
      ],
      admin: { position: 'sidebar', condition: (data) => data?.status === 'rejected' },
    },
    { name: 'rejectNote', type: 'textarea', admin: { condition: (d) => d?.status === 'rejected' } },
    {
      type: 'row',
      fields: [
        { name: 'city', type: 'relationship', relationTo: 'cities', index: true, admin: { width: '50%' } },
        { name: 'state', type: 'relationship', relationTo: 'states', index: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'lat', type: 'number', admin: { width: '50%', readOnly: true } },
        { name: 'lng', type: 'number', admin: { width: '50%', readOnly: true } },
      ],
    },
    {
      name: 'expiresAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Auto-archives 7 days after approval. Admin only (PRD §6.5).',
      },
      // The sketch is explicit: "timing केवल Admin बदल सकता है".
      access: { create: isAdminField, update: isAdminField },
    },
    {
      name: 'pinnedByAdmin',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Exempt from the 7-day archive.' },
      access: { create: isAdminField, update: isAdminField },
    },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },

    // ---- Audit trail. A legal necessity for UGC, not a nice-to-have. -------
    {
      type: 'collapsible',
      label: 'ऑडिट / Audit trail',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'authorUserId',
          type: 'text',
          index: true,
          admin: { readOnly: true, description: 'app.app_user id — the reader who submitted it.' },
        },
        { name: 'authorName', type: 'text', admin: { readOnly: true } },
        { name: 'authorPhone', type: 'text', admin: { readOnly: true } },
        { name: 'createdIp', type: 'text', admin: { readOnly: true } },
        { name: 'createdDevice', type: 'text', admin: { readOnly: true } },
        {
          name: 'moderatedBy',
          type: 'relationship',
          relationTo: 'cms-users',
          admin: { readOnly: true },
        },
        { name: 'moderatedAt', type: 'date', admin: { readOnly: true } },
      ],
    },
    { name: 'viewCount', type: 'number', defaultValue: 0, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'metooCount',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true, position: 'sidebar', description: 'मैं भी प्रभावित हूँ' },
    },
  ],
}
