import type { GlobalConfig } from 'payload'
import { anyone, isAdmin, isEditorOrAbove } from '../access'
import { revalidateTaxonomy } from '../hooks/revalidate'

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
              name: 'leadStory',
              type: 'relationship',
              relationTo: 'articles',
              admin: { description: 'Overrides the algorithmic lead. Clear it to go back to auto.' },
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
