/**
 * Builds the vendored geo CSVs from states.json + the raw district dataset.
 *
 *   node infra/seed/geo/build-geo.mjs
 *
 * Run this only when the source data changes. The CSVs it produces are
 * committed, because a seed that depends on a live download is a seed that
 * breaks on the day you need it.
 *
 * KNOWN LIMITATION -- read before trusting this data:
 * The raw district list predates the 2019 J&K/Ladakh reorganisation and the
 * 2020 Dadra & Nagar Haveli / Daman & Diu merger, both of which are corrected
 * below. It also predates the districts created since (Madhya Pradesh,
 * Rajasthan, Assam and others have all reorganised). District names are
 * therefore "good enough to ship a city picker", not authoritative.
 *
 * The fix is an LGD (lgdirectory.gov.in) import that also populates lgd_code,
 * which is the real identity for a district -- boundaries and names change,
 * the code does not. Until then lgd_code is null. See docs/adr.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

const states = JSON.parse(readFileSync(resolve(here, 'states.json'), 'utf8'))
const raw = JSON.parse(readFileSync(resolve(here, 'states-and-districts.raw.json'), 'utf8'))

/** Raw dataset state name -> our slug. Handles its "(UT)" suffixes. */
const STATE_ALIASES = {
  'Chandigarh (UT)': 'chandigarh',
  'Dadra and Nagar Haveli (UT)': 'dadra-and-nagar-haveli-and-daman-and-diu',
  'Daman and Diu (UT)': 'dadra-and-nagar-haveli-and-daman-and-diu',
  'Delhi (NCT)': 'delhi',
  'Lakshadweep (UT)': 'lakshadweep',
  'Puducherry (UT)': 'puducherry',
  'Jammu and Kashmir': 'jammu-and-kashmir',
  Odisha: 'odisha',
}

/** Districts the raw dataset is missing or misfiles. */
const CORRECTIONS = {
  // Carved out of J&K in 2019.
  ladakh: ['Leh', 'Kargil'],
  // Absent from the raw dataset entirely.
  'andaman-and-nicobar-islands': ['Nicobar', 'North and Middle Andaman', 'South Andaman'],
}

/** Moved out of J&K when Ladakh became a UT. */
const REMOVE_FROM = { 'jammu-and-kashmir': new Set(['Leh', 'Kargil', 'Leh(Ladakh)', 'Kargil ']) }

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[().,'’]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

const bySlug = new Map(states.map((s) => [s.slug, s]))
const districts = new Map() // stateSlug -> Set(districtName)

for (const s of states) districts.set(s.slug, new Set())

for (const entry of raw.states) {
  const slug = STATE_ALIASES[entry.state] ?? slugify(entry.state)
  if (!bySlug.has(slug)) {
    console.warn(`[geo] unmapped state in raw data: "${entry.state}" -> ${slug}`)
    continue
  }
  const remove = REMOVE_FROM[slug]
  for (const d of entry.districts) {
    const name = d.trim()
    if (remove?.has(name)) continue
    districts.get(slug).add(name)
  }
}

for (const [slug, names] of Object.entries(CORRECTIONS)) {
  for (const n of names) districts.get(slug)?.add(n)
}

// --- write states.csv ------------------------------------------------------
const csvEscape = (v) => {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const toCsv = (header, rows) =>
  [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n') + '\n'

writeFileSync(
  resolve(here, 'states.csv'),
  toCsv(
    ['slug', 'name_en', 'name_hi', 'is_union_territory'],
    states.map((s) => [s.slug, s.name_en, s.name_hi, s.ut ? 'true' : 'false']),
  ),
  'utf8',
)

// --- write districts.csv ---------------------------------------------------
// District slugs are NOT globally unique (e.g. Bilaspur exists in both HP and
// Chhattisgarh), so they are unique per state only. City slugs, which sit at
// the URL root, are disambiguated separately below.
const districtRows = []
for (const s of states) {
  for (const name of [...districts.get(s.slug)].sort()) {
    districtRows.push([s.slug, slugify(name), name])
  }
}
writeFileSync(
  resolve(here, 'districts.csv'),
  toCsv(['state_slug', 'slug', 'name_en'], districtRows),
  'utf8',
)

// --- write cities.csv ------------------------------------------------------
// Seeded from district headquarters -- one city per district. That gives full
// national coverage for the city picker on day one; a finer-grained town list
// only matters where we actually have reporters.
const seenCitySlug = new Map()
const cityRows = []
for (const [stateSlug, slug, name] of districtRows) {
  let citySlug = slug
  if (seenCitySlug.has(citySlug)) {
    // Collision across states: /bilaspur/ can only be one place. Suffix the
    // state so the URL stays unambiguous and permanent.
    citySlug = `${slug}-${stateSlug.split('-')[0]}`
  }
  seenCitySlug.set(citySlug, true)
  cityRows.push([stateSlug, slug, citySlug, name])
}
writeFileSync(
  resolve(here, 'cities.csv'),
  toCsv(['state_slug', 'district_slug', 'slug', 'name_en'], cityRows),
  'utf8',
)

console.log(`[geo] states:    ${states.length}`)
console.log(`[geo] districts: ${districtRows.length}`)
console.log(`[geo] cities:    ${cityRows.length}`)
