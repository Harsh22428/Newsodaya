import type { CollectionConfig } from 'payload'
import { anyone, isEditorOrAbove, isStaff, isAdmin } from '../access'

/**
 * Image derivatives.
 *
 * Google Discover wants >=1200px wide at 16:9, 4:3 and 1:1 (ARCHITECTURE.md §6,
 * PRD §4.3), so all three are generated at upload -- editors cannot be relied
 * on to crop three ways.
 *
 * withMetadata:false strips EXIF. That is a PRD §8 security requirement and
 * also how we avoid publishing a reporter's GPS coordinates along with their
 * photo of a crime scene.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media', plural: 'मीडिया' },
  admin: { group: 'Content' },
  access: { read: anyone, create: isStaff, update: isEditorOrAbove, delete: isAdmin },
  upload: {
    mimeTypes: ['image/*'],
    formatOptions: { format: 'webp', options: { quality: 78 } },
    withMetadata: false,
    focalPoint: true,
    crop: true,
    imageSizes: [
      { name: 'og', width: 1200, height: 630, fit: 'cover' },
      { name: 'w16x9', width: 1600, height: 900, fit: 'cover' },
      { name: 'w4x3', width: 1600, height: 1200, fit: 'cover' },
      { name: 'w1x1', width: 1200, height: 1200, fit: 'cover' },
      { name: 'card', width: 800, height: 450, fit: 'cover' },
      { name: 'thumb', width: 240, height: 240, fit: 'cover' },
    ],
  },
  fields: [
    {
      name: 'prefix',
      type: 'text',
      defaultValue: 'media',
      admin: { hidden: true, readOnly: true },
    },
    {
      name: 'alt_hi',
      type: 'text',
      required: true,
      label: 'वैकल्पिक पाठ (Alt, Hindi)',
      admin: { description: 'Describe the image for screen readers and for Google.' },
    },
    { name: 'alt_en', type: 'text', label: 'Alt text (English)' },
    {
      name: 'credit',
      type: 'text',
      required: true,
      label: 'फोटो क्रेडिट',
      admin: {
        description:
          'Photographer or agency. Required — no scraped images (PRD §11.5). Use "Newsodaya" for own work.',
      },
    },
  ],
}
