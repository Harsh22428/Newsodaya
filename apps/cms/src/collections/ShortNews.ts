import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'
import { anyone, isAdmin, isEditorOrAbove, isStaff } from '../access'
import { createdByField, geoFields, languageField } from '../fields/shared'
import { revalidateShortNews } from '../hooks/revalidate'

/**
 * शॉर्ट खबरें — 60-word timestamped flashes (PRD §6.4).
 *
 * Deliberately has NO slug and NO per-item page. A 60-word flash on its own
 * URL is the textbook definition of thin content and is one of the four things
 * flagged as likely to get AdSense rejected (ADSENSE §2.2). These live only in
 * the /short-news/ and /short-news/<date>/ feeds, which are pages with thirty
 * items on them.
 *
 * The composer is intentionally minimal -- the target is publish in under ten
 * seconds (PRD §7), because throughput is what keeps the app alive.
 */
export const ShortNews: CollectionConfig = {
  slug: 'short-news',
  labels: { singular: 'Short News', plural: 'शॉर्ट खबरें' },
  admin: {
    useAsTitle: 'text',
    defaultColumns: ['text', 'city', 'isEditorial', 'publishedAt'],
    group: 'Content',
    description: 'खबर लिखें और प्रकाशित करने के लिए एक फोटो या MP4 वीडियो जोड़ें।',
  },
  access: { read: anyone, create: isStaff, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: '-publishedAt',
  hooks: {
    beforeChange: [
      ({ data, originalDoc, operation, req }) => {
        const previouslyHadMedia = Boolean(originalDoc?.image || originalDoc?.video)
        if (!data.image && !data.video && (operation === 'create' || previouslyHadMedia)) {
          throw new ValidationError({
            collection: 'short-news',
            errors: [{ path: 'image', message: 'प्रकाशित करने के लिए एक फोटो या MP4 वीडियो जोड़ें।' }],
            req,
          })
        }
        return data
      },
    ],
    afterChange: [revalidateShortNews],
  },
  fields: [
    {
      name: 'text',
      type: 'textarea',
      required: true,
      maxLength: 500,
      admin: {
        description: 'एक पैराग्राफ़, ≤60 शब्द। Keep it to one idea.',
        rows: 3,
      },
    },
    {
      name: 'image',
      type: 'upload',
      label: 'फोटो',
      relationTo: 'media',
      admin: { description: 'एक फोटो या वीडियो ज़रूरी है।' },
    },
    {
      name: 'video',
      type: 'upload',
      label: 'वीडियो',
      relationTo: 'short-news-videos',
      admin: { description: 'MP4 फ़ाइल, अधिकतम 12 MB।' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'section',
          type: 'relationship',
          relationTo: 'sections',
          index: true,
          admin: { width: '50%' },
        },
        {
          name: 'author',
          type: 'relationship',
          relationTo: 'authors',
          admin: { width: '50%' },
        },
      ],
    },
    geoFields(),
    languageField,
    {
      name: 'isEditorial',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        // The sketch labelled this tab both "शॉर्ट खबरें" and
        // "सत्यापन/संपादकीय". One tab, one badge -- five bottom-nav items is
        // the ceiling before the bar breaks in Devanagari.
        description: 'Shows the संपादकीय badge. Editorial takes share this feed.',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    createdByField,
  ],
}
