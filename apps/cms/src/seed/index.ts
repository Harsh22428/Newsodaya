/**
 * Bootstrap seed: admin user, section taxonomy, policy pages, site config.
 *
 * Idempotent -- safe to re-run. Uses Payload's Local API, which runs with
 * overrideAccess by default, so it can create the first admin even though
 * CmsUsers.create is admin-only (that strictness is deliberate: it means there
 * is no open first-register endpoint sitting on a production deployment).
 *
 *   pnpm --filter @newsodaya/cms seed
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

/** PRD §5.1. isInBottomNav maps to the 5-item tab bar from the sketch. */
const SECTIONS = [
  { slug: 'news', name_hi: 'न्यूज़', name_en: 'News', sortOrder: 10 },
  { slug: 'desh', name_hi: 'देश', name_en: 'National', sortOrder: 20 },
  { slug: 'rajya', name_hi: 'राज्य', name_en: 'State', sortOrder: 30 },
  { slug: 'politics', name_hi: 'पॉलिटिक्स', name_en: 'Politics', sortOrder: 40 },
  { slug: 'crime', name_hi: 'क्राइम', name_en: 'Crime', sortOrder: 50 },
  { slug: 'manoranjan', name_hi: 'मनोरंजन', name_en: 'Entertainment', sortOrder: 60 },
  { slug: 'khel', name_hi: 'खेल', name_en: 'Sports', sortOrder: 70 },
  { slug: 'rashifal', name_hi: 'राशिफल', name_en: 'Horoscope', sortOrder: 80, isInBottomNav: true },
  { slug: 'adhyatm', name_hi: 'अध्यात्म', name_en: 'Spirituality', sortOrder: 90 },
  { slug: 'trending', name_hi: 'ट्रेंडिंग', name_en: 'Trending', sortOrder: 100 },
  { slug: 'health', name_hi: 'हेल्थ न्यूज़', name_en: 'Health', sortOrder: 110 },
  { slug: 'jobs', name_hi: 'जॉब्स', name_en: 'Jobs', sortOrder: 120 },
  {
    slug: 'public-report',
    name_hi: 'पब्लिक रिपोर्ट',
    name_en: 'Public Report',
    sortOrder: 130,
    isInBottomNav: true,
  },
  {
    slug: 'short-news',
    name_hi: 'शॉर्ट खबरें',
    name_en: 'Short News',
    sortOrder: 140,
    isInBottomNav: true,
  },
  { slug: 'sampadkiya', name_hi: 'संपादकीय', name_en: 'Editorial', sortOrder: 150 },
  { slug: 'legal', name_hi: 'लीगल इनफार्मेशन', name_en: 'Legal Information', sortOrder: 160, isInTopNav: false },
]

/**
 * Required by IT Rules 2021, the DPDP Act, Play Store AND AdSense (ADSENSE
 * §3.1) -- four separate reasons, which is why they exist from day one rather
 * than being filler. Seeded as drafts; the copy is a Phase-1 task.
 */
const POLICY_PAGES = [
  { slug: 'privacy-policy', title: 'गोपनीयता नीति / Privacy Policy' },
  { slug: 'terms', title: 'नियम व शर्तें / Terms & Conditions' },
  { slug: 'about', title: 'हमारे बारे में / About Us' },
  { slug: 'contact', title: 'संपर्क करें / Contact Us' },
  { slug: 'editorial-policy', title: 'संपादकीय नीति / Editorial Policy' },
  { slug: 'corrections-policy', title: 'सुधार नीति / Corrections Policy' },
  { slug: 'grievance-officer', title: 'शिकायत अधिकारी / Grievance Officer' },
  { slug: 'disclaimer', title: 'अस्वीकरण / Disclaimer' },
]

const richText = (text: string) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: [
      {
        type: 'paragraph',
        format: '' as const,
        indent: 0,
        version: 1,
        direction: 'ltr' as const,
        children: [{ type: 'text', text, format: 0, style: '', detail: 0, mode: 'normal', version: 1 }],
      },
    ],
  },
})

async function main() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[seed] ${m}`)

  // --- admin -----------------------------------------------------------
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@newsodaya.com'
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe#2026'
  const existingAdmin = await payload.find({
    collection: 'cms-users',
    where: { email: { equals: email } },
    limit: 1,
  })
  if (existingAdmin.totalDocs === 0) {
    await payload.create({
      collection: 'cms-users',
      data: { name: 'Administrator', email, password, roles: ['admin'] },
    })
    log(`created admin ${email}`)
  } else {
    log(`admin ${email} already exists`)
  }

  // --- sections --------------------------------------------------------
  let created = 0
  for (const s of SECTIONS) {
    const found = await payload.find({
      collection: 'sections',
      where: { slug: { equals: s.slug } },
      limit: 1,
    })
    if (found.totalDocs === 0) {
      await payload.create({ collection: 'sections', data: s as never })
      created++
    }
  }
  log(`sections: ${created} created, ${SECTIONS.length - created} already present`)

  // --- policy pages ----------------------------------------------------
  created = 0
  for (const p of POLICY_PAGES) {
    const found = await payload.find({
      collection: 'pages',
      where: { slug: { equals: p.slug } },
      limit: 1,
    })
    if (found.totalDocs === 0) {
      await payload.create({
        collection: 'pages',
        draft: true,
        data: {
          ...p,
          language: 'hi',
          _status: 'draft',
          body: richText('यह पेज अभी तैयार किया जा रहा है। / This page is being drafted.'),
        } as never,
      })
      created++
    }
  }
  log(`policy pages: ${created} created, ${POLICY_PAGES.length - created} already present`)

  // --- site config -----------------------------------------------------
  await payload.updateGlobal({
    slug: 'site-config',
    data: {
      adsEnabled: false,
      ugcDisclaimer:
        'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
    } as never,
  })
  log('site config initialised')

  log('done')
  process.exit(0)
}

main().catch((err) => {
  console.error('[seed] failed:', err)
  process.exit(1)
})
