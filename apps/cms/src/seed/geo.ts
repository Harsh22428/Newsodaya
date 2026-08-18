/**
 * Geo seed: all of India.
 *
 *   pnpm --filter @newsodaya/cms seed:geo
 *
 * Idempotent -- keyed on slug, so re-running changes nothing. Slugs are frozen
 * at first insert because they are URLs (/lucknow/) and PRD §5.2 is explicit
 * that an article or city URL must never change.
 *
 * Data comes from the committed CSVs in infra/seed/geo/. See build-geo.mjs for
 * how they are produced and what is known to be stale about them.
 *
 * Hindi names exist for states only. District and city name_hi are left null
 * rather than machine-transliterated: transliteration produces text that is
 * visibly wrong to a Hindi reader, and an editor filling in their own district
 * correctly is cheaper than an editor correcting 725 bad guesses.
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'
import { getPayload } from 'payload'
import config from '../payload.config'

const geoDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../infra/seed/geo')

const readCsv = <T>(file: string): T[] =>
  parse(readFileSync(resolve(geoDir, file), 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as T[]

type StateRow = { slug: string; name_en: string; name_hi: string; is_union_territory: string }
type DistrictRow = { state_slug: string; slug: string; name_en: string }
type CityRow = { state_slug: string; district_slug: string; slug: string; name_en: string }

async function main() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[geo] ${m}`)
  const t0 = Date.now()

  // --- states ----------------------------------------------------------
  const stateRows = readCsv<StateRow>('states.csv')
  const stateIdBySlug = new Map<string, number>()
  let created = 0

  const existingStates = await payload.find({ collection: 'states', limit: 200, depth: 0 })
  for (const s of existingStates.docs) stateIdBySlug.set(s.slug, s.id as number)

  for (const row of stateRows) {
    if (stateIdBySlug.has(row.slug)) continue
    const doc = await payload.create({
      collection: 'states',
      data: {
        slug: row.slug,
        name_en: row.name_en,
        name_hi: row.name_hi,
        isUnionTerritory: row.is_union_territory === 'true',
      },
    })
    stateIdBySlug.set(row.slug, doc.id as number)
    created++
  }
  log(`states: ${created} created, ${stateRows.length - created} already present`)

  // --- districts -------------------------------------------------------
  const districtRows = readCsv<DistrictRow>('districts.csv')
  // District slugs are unique per state, not globally (Bilaspur is in both
  // Himachal Pradesh and Chhattisgarh), so the key has to include the state.
  const districtIdByKey = new Map<string, number>()
  created = 0

  for (let page = 1; ; page++) {
    const batch = await payload.find({ collection: 'districts', limit: 500, page, depth: 0 })
    for (const d of batch.docs) {
      const stateSlug = stateRows.find((s) => stateIdBySlug.get(s.slug) === d.state)?.slug
      if (stateSlug) districtIdByKey.set(`${stateSlug}/${d.slug}`, d.id as number)
    }
    if (!batch.hasNextPage) break
  }

  for (const row of districtRows) {
    const key = `${row.state_slug}/${row.slug}`
    if (districtIdByKey.has(key)) continue
    const stateId = stateIdBySlug.get(row.state_slug)
    if (!stateId) {
      payload.logger.warn(`[geo] no state for district ${key}`)
      continue
    }
    const doc = await payload.create({
      collection: 'districts',
      data: { slug: row.slug, name_en: row.name_en, state: stateId },
    })
    districtIdByKey.set(key, doc.id as number)
    created++
  }
  log(`districts: ${created} created, ${districtRows.length - created} already present`)

  // --- cities ----------------------------------------------------------
  const cityRows = readCsv<CityRow>('cities.csv')
  const existingCitySlugs = new Set<string>()
  for (let page = 1; ; page++) {
    const batch = await payload.find({ collection: 'cities', limit: 500, page, depth: 0 })
    for (const c of batch.docs) existingCitySlugs.add(c.slug)
    if (!batch.hasNextPage) break
  }

  created = 0
  for (const row of cityRows) {
    if (existingCitySlugs.has(row.slug)) continue
    const stateId = stateIdBySlug.get(row.state_slug)
    const districtId = districtIdByKey.get(`${row.state_slug}/${row.district_slug}`)
    if (!stateId || !districtId) {
      payload.logger.warn(`[geo] missing parent for city ${row.slug}`)
      continue
    }
    await payload.create({
      collection: 'cities',
      data: { slug: row.slug, name_en: row.name_en, state: stateId, district: districtId },
    })
    existingCitySlugs.add(row.slug)
    created++
  }
  log(`cities: ${created} created, ${cityRows.length - created} already present`)

  log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  process.exit(0)
}

main().catch((err) => {
  console.error('[geo] failed:', err)
  process.exit(1)
})
