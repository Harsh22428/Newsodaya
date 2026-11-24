import { APIError, type CollectionConfig } from 'payload'
import { z } from 'zod'
import { isAdmin, isEditorOrAbove, isStaff } from '../access'
import { istDateKey } from '../fields/publicationTime'

const editionDate = z.iso.date()

export const HoroscopeEditions: CollectionConfig = {
  slug: 'horoscope-editions',
  labels: { singular: 'दैनिक राशिफल', plural: 'राशिफल शेड्यूल' },
  admin: {
    group: 'Verticals',
    useAsTitle: 'date',
    defaultColumns: ['date', 'publishAt'],
    description: 'तारीख सहेजें, राशियाँ जोड़ें और सभी के लिए एक प्रकाशन समय तय करें।',
  },
  access: { read: isStaff, create: isEditorOrAbove, update: isEditorOrAbove, delete: isAdmin },
  defaultSort: '-date',
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        const date = originalDoc?.date ?? data?.date
        const release = data?.publishAt ? new Date(data.publishAt) : null
        if (release && (!Number.isFinite(release.getTime()) || istDateKey(release) !== date)) {
          throw new APIError('प्रकाशन का समय राशिफल की तारीख पर ही चुनें (IST)।', 400)
        }
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const { totalDocs } = await req.payload.count({
          collection: 'horoscope',
          where: { edition: { equals: id } },
          req,
        })
        if (totalDocs) throw new APIError('पहले इस तारीख की राशियाँ हटाएँ।', 400)
      },
    ],
  },
  fields: [
    {
      name: 'date',
      label: 'राशिफल की तारीख',
      type: 'text',
      required: true,
      unique: true,
      access: { update: () => false },
      admin: { components: { Field: '/components/admin/PublicationTime#EditionDateField' } },
      validate: (value: unknown) =>
        editionDate.safeParse(value).success || 'राशिफल की तारीख चुनें।',
    },
    {
      name: 'publishAt',
      label: 'प्रकाशन की तारीख और समय (IST)',
      type: 'date',
      index: true,
      admin: {
        components: {
          Field: '/components/admin/PublicationTime#EditionPublicationTime',
          Cell: '/components/admin/EditionPublicationStatus#EditionPublicationStatus',
        },
      },
    },
    {
      name: 'predictions',
      label: 'इस तारीख की राशियाँ',
      type: 'join',
      collection: 'horoscope',
      on: 'edition',
      defaultLimit: 24,
      admin: { allowCreate: true, defaultColumns: ['sign', 'language'] },
    },
  ],
}
