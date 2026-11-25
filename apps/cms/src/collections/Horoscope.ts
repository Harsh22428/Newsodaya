import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import {
  HOROSCOPE_DAYS_AHEAD,
  horoscopeDateAfter,
  LanguageSchema,
  ZodiacSignSchema,
} from '@newsodaya/types'
import { APIError, type CollectionBeforeValidateHook, type CollectionConfig } from 'payload'
import { z } from 'zod'
import { isAdmin, isEditorOrAbove } from '../access'
import { HOROSCOPE_DETAILS, HOROSCOPE_SIGNS } from '../fields/horoscope'
import { istDateKey } from '../fields/publicationTime'
import { languageField } from '../fields/shared'
import type { Horoscope as HoroscopeDocument } from '../payload-types'

const dateKey = z.iso.date()
const immutable = { update: () => false }

const prepareHoroscope: CollectionBeforeValidateHook<HoroscopeDocument> = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (!data) return data

  const now = new Date()
  const existing = operation === 'update' ? originalDoc : undefined
  const sign = existing?.sign ?? data.sign
  const language = existing?.language ?? data.language
  const date = existing?.date ?? data.date
  const day = dateKey.safeParse(typeof date === 'string' ? date.slice(0, 10) : date)

  if (!ZodiacSignSchema.safeParse(sign).success || !LanguageSchema.safeParse(language).success) {
    throw new APIError('राशि और भाषा चुनें।', 400)
  }
  const today = istDateKey(now)
  if (
    !day.success ||
    (!existing && (day.data < today || day.data > horoscopeDateAfter(today, HOROSCOPE_DAYS_AHEAD)))
  ) {
    throw new APIError('राशिफल की तारीख आज से अगले 7 दिनों के बीच चुनें (IST)।', 400)
  }

  // Serialize writes for a date so two editors cannot create the same sign and language.
  const transactionID = await req.transactionID
  const adapter = req.payload.db as unknown as PostgresAdapter
  const db = transactionID
    ? (adapter.sessions[transactionID]?.db as
        Pick<PostgresAdapter['drizzle'], 'execute'> | undefined)
    : undefined
  if (!db) throw new APIError('अभी राशिफल सहेजा नहीं जा सका। दोबारा कोशिश करें।', 503)

  let editionId = typeof existing?.edition === 'object' ? existing.edition.id : existing?.edition
  if (editionId) {
    await db.execute(
      sql`SELECT id FROM payload.horoscope_editions WHERE id = ${editionId} FOR UPDATE`,
    )
  } else {
    const { rows } = await db.execute<{ id: number }>(sql`
      INSERT INTO payload.horoscope_editions (date) VALUES (${day.data})
      ON CONFLICT (date) DO UPDATE SET date = EXCLUDED.date
      RETURNING id
    `)
    editionId = rows[0]!.id
  }

  const { rows } = await db.execute<{ id: number; updated_at: Date | string }>(sql`
    SELECT id, updated_at FROM payload.horoscope
    WHERE edition_id = ${editionId} AND sign = ${sign} AND language = ${language}
    ORDER BY updated_at DESC, id DESC
    LIMIT 1
  `)
  const current = rows[0]
  const revision = req.headers.get('if-match')
  if (
    current?.id !== existing?.id ||
    (current && revision && revision !== `"${new Date(current.updated_at).toISOString()}"`)
  ) {
    throw new APIError('इस राशि का राशिफल बदल गया है। ताज़ा प्रविष्टि खोलकर फिर सहेजें।', 409)
  }

  if (data.publishNow) {
    data.publishAt = new Date().toISOString()
  } else if (data.publishAt && data.publishAt !== existing?.publishAt) {
    const release = Date.parse(data.publishAt)
    if (!Number.isFinite(release) || release <= Date.now()) {
      throw new APIError('शेड्यूल के लिए आगे की तारीख और समय चुनें (IST)।', 400)
    }
  }

  return {
    ...data,
    sign,
    language,
    edition: editionId,
    date: existing?.date ?? `${day.data}T00:00:00.000Z`,
  }
}

export const Horoscope: CollectionConfig<'horoscope'> = {
  slug: 'horoscope',
  labels: { singular: 'राशि का राशिफल', plural: 'राशिफल' },
  admin: {
    useAsTitle: 'sign',
    defaultColumns: ['sign', 'date', 'language', 'publishAt'],
    group: 'Verticals',
    components: {
      views: { list: { Component: '/components/admin/HoroscopeDesk#HoroscopeDesk' } },
    },
  },
  access: {
    read: ({ req }) =>
      req.user ? true : { publishAt: { less_than_equal: new Date().toISOString() } },
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isAdmin,
  },
  defaultSort: '-date',
  hooks: { beforeValidate: [prepareHoroscope] },
  fields: [
    {
      name: 'sign',
      type: 'select',
      label: 'राशि',
      required: true,
      index: true,
      options: HOROSCOPE_SIGNS,
      access: immutable,
    },
    {
      name: 'date',
      type: 'date',
      label: 'राशिफल की तारीख',
      required: true,
      index: true,
      access: immutable,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    { ...languageField, access: immutable },
    { name: 'text', type: 'textarea', label: 'राशिफल', required: true, admin: { rows: 5 } },
    ...HOROSCOPE_DETAILS.map(({ name, label }) => ({ name, label, type: 'text' as const })),
    {
      name: 'publishAt',
      label: 'प्रकाशन का समय',
      type: 'date',
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime', timeIntervals: 5 } },
    },
    { name: 'publishNow', type: 'checkbox', virtual: true, admin: { hidden: true } },
    {
      name: 'edition',
      type: 'relationship',
      relationTo: 'horoscope-editions',
      required: true,
      index: true,
      access: immutable,
      admin: { hidden: true },
    },
  ],
}
