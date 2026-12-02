import type { GlobalConfig, RelationshipField } from 'payload'
import { relationship } from 'payload/shared'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { revalidateTaxonomy } from '../hooks/revalidate'

const homepageLeadField = (language: 'hi' | 'en'): RelationshipField => ({
  name: language === 'hi' ? 'leadStory' : 'leadStoryEn',
  type: 'relationship',
  label: language === 'hi' ? 'मुखपृष्ठ की मुख्य खबर (हिन्दी)' : 'Homepage Lead (English)',
  relationTo: 'articles',
  filterOptions: () => ({
    language: { equals: language },
    _status: { equals: 'published' },
    publishedAt: { less_than_equal: new Date().toISOString() },
  }),
  validate: (value, options) =>
    relationship(value, {
      ...options,
      // A withdrawn story can remain selected until an editor clears it.
      filterOptions: String(value) === String(options.previousValue) ? undefined : options.filterOptions,
    }),
  admin: {
    description:
      language === 'hi'
        ? 'सबसे ऊपर दिखाने के लिए प्रकाशित खबर चुनें। अपने आप खबर चुनने के लिए इसे खाली छोड़ें।'
        : 'Select a live article for the large headline. Clear the selection to use automatic ranking.',
  },
})

/**
 * Editorially-controlled site chrome: nav order, the six breaking lines, the
 * trending chip row, and ads.txt.
 *
 * ads.txt is here rather than as a static file in the repo because AdSense
 * requires publishers to update it whenever an ad partner changes, and that
 * cannot wait on a deploy (ADSENSE §3.3). The web app serves /ads.txt from
 * this field.
 */
export const SiteConfig: GlobalConfig = {
  slug: 'site-config',
  label: 'साइट सेटिंग्स',
  admin: { group: 'Site' },
  access: { read: anyone, update: isEditorOrAbove },
  hooks: { afterChange: [revalidateTaxonomy as never] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'होम लेआउट',
          fields: [
            homepageLeadField('hi'),
            homepageLeadField('en'),
            {
              name: 'breakingLines',
              type: 'relationship',
              relationTo: 'articles',
              hasMany: true,
              maxRows: 6,
              admin: {
                description:
                  'The breaking box shows exactly 6 lines (PRD §6.2). Drag to reorder. Leave empty to auto-fill with the newest isBreaking articles.',
              },
            },
            {
              name: 'trendingChips',
              type: 'relationship',
              relationTo: 'tags',
              hasMany: true,
              maxRows: 12,
              admin: { description: 'Curated chips. Merged with auto-trending tags.' },
            },
          ],
        },
        {
          label: 'विज्ञापन',
          fields: [
            {
              name: 'adsTxt',
              type: 'textarea',
              admin: {
                rows: 12,
                description:
                  'Served verbatim at /ads.txt. One record per line, e.g. google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
              },
            },
            {
              name: 'adsEnabled',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Master switch. Slots still reserve their height when off — that is what keeps CLS at zero.',
              },
            },
            {
              name: 'adsensePublisherId',
              type: 'text',
              admin: { description: 'ca-pub-XXXXXXXXXXXXXXXX' },
            },
          ],
        },
        {
          label: 'सोशल',
          fields: [
            {
              name: 'social',
              type: 'group',
              admin: {
                description:
                  'Full URLs. A button or icon appears on the site only for the ones filled in.',
              },
              fields: [
                { name: 'whatsappChannelUrl', type: 'text', label: 'WhatsApp चैनल' },
                { name: 'googleNewsUrl', type: 'text', label: 'Google News / preferred source' },
                { name: 'facebookUrl', type: 'text' },
                { name: 'xUrl', type: 'text', label: 'X (Twitter)' },
                { name: 'instagramUrl', type: 'text' },
                { name: 'youtubeUrl', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'आज के भाव',
          fields: [
            {
              name: 'rates',
              type: 'group',
              admin: {
                description:
                  'The daily rates strip. Entered by the desk each morning; the strip hides any figure left empty and hides itself when the date is more than two days old.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'asOf',
                      type: 'date',
                      admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
                    },
                    {
                      name: 'city',
                      type: 'text',
                      admin: { width: '50%', description: 'Which market, e.g. लखनऊ' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'gold', type: 'number', label: 'सोना ₹/10 ग्राम', admin: { width: '25%' } },
                    { name: 'silver', type: 'number', label: 'चाँदी ₹/किलो', admin: { width: '25%' } },
                    { name: 'petrol', type: 'number', label: 'पेट्रोल ₹/लीटर', admin: { width: '25%' } },
                    { name: 'diesel', type: 'number', label: 'डीज़ल ₹/लीटर', admin: { width: '25%' } },
                  ],
                },
              ],
            },
            {
              name: 'mandi',
              type: 'array',
              labels: { singular: 'भाव', plural: 'मंडी भाव' },
              maxRows: 8,
              admin: { description: 'Up to eight crops. Price per quintal.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'crop', type: 'text', required: true, admin: { width: '40%' } },
                    { name: 'market', type: 'text', admin: { width: '30%' } },
                    { name: 'price', type: 'number', required: true, admin: { width: '30%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'चुनाव',
          fields: [
            {
              name: 'election',
              type: 'group',
              admin: {
                description:
                  'The results board. Switch it on for counting day; it appears at the top of the home page.',
              },
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: false },
                { name: 'title', type: 'text', admin: { description: 'e.g. बिहार विधानसभा चुनाव 2026' } },
                {
                  type: 'row',
                  fields: [
                    { name: 'totalSeats', type: 'number', admin: { width: '33%' } },
                    { name: 'majority', type: 'number', admin: { width: '33%' } },
                    {
                      name: 'note',
                      type: 'text',
                      admin: { width: '34%', description: 'e.g. स्रोत: चुनाव आयोग' },
                    },
                  ],
                },
                {
                  name: 'link',
                  type: 'text',
                  admin: { description: 'Path of the live blog or results story, e.g. /politics/…' },
                },
              ],
            },
            {
              name: 'electionParties',
              type: 'array',
              labels: { singular: 'दल', plural: 'दल' },
              maxRows: 10,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, admin: { width: '34%' } },
                    { name: 'won', type: 'number', defaultValue: 0, admin: { width: '22%' } },
                    { name: 'leading', type: 'number', defaultValue: 0, admin: { width: '22%' } },
                    {
                      name: 'color',
                      type: 'text',
                      admin: { width: '22%', description: 'Hex, e.g. #f97316' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'ऐप',
          fields: [
            {
              name: 'minAppVersion',
              type: 'text',
              admin: {
                description:
                  'Below this the app shows a forced-update screen. Served in /v1/config.',
              },
            },
            { name: 'appStoreUrl', type: 'text' },
            { name: 'playStoreUrl', type: 'text' },
          ],
        },
        {
          label: 'कानूनी',
          fields: [
            {
              name: 'grievanceOfficer',
              type: 'group',
              admin: {
                description:
                  'Must be publicly listed under IT Rules 2021: acknowledge complaints in 24h, resolve in 15 days.',
              },
              fields: [
                { name: 'name', type: 'text' },
                { name: 'email', type: 'email' },
                { name: 'phone', type: 'text' },
                { name: 'address', type: 'textarea' },
              ],
            },
            {
              name: 'ugcDisclaimer',
              type: 'textarea',
              defaultValue:
                'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
              admin: { description: 'Rendered on every Public Report post. Required (PRD §11.4).' },
            },
          ],
        },
      ],
    },
  ],
}

export const globals = [SiteConfig]
export { isAdmin }
