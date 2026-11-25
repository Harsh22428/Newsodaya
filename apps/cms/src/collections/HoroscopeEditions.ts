import type { CollectionConfig } from 'payload'
import { isStaff } from '../access'

/** One date key shared by all signs and languages. Release times live on the predictions. */
export const HoroscopeEditions: CollectionConfig = {
  slug: 'horoscope-editions',
  admin: { hidden: true, useAsTitle: 'date' },
  access: { read: isStaff, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'date', type: 'text', required: true, unique: true },
    { name: 'publishAt', type: 'date', index: true },
  ],
}
