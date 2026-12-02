/**
 * Demo content, for development only.
 *
 *   pnpm --filter @newsodaya/cms seed:demo
 *
 * Enough real-shaped Hindi copy to exercise the whole chain: breaking box,
 * lead story, city feed, section feed, short news, horoscope, public reports.
 * Deliberately NOT wired into the production seed -- ADSENSE §3.4 is explicit
 * that placeholder content on a live site is a rejection risk.
 */
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import sharp from 'sharp'
import config from '../payload.config'
import { istDateKey } from '../fields/publicationTime'
import {
  MORE_ARTICLES,
  PUBLIC_REPORTS,
  QUIZZES,
  RATES,
  WEB_STORY,
  type DemoArticle,
} from './demo-extra'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

const richText = (paras: string[]) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: paras.map((text) => ({
      type: 'paragraph',
      format: '' as const,
      indent: 0,
      version: 1,
      direction: 'ltr' as const,
      children: [
        { type: 'text', text, format: 0, style: '', detail: 0, mode: 'normal', version: 1 },
      ],
    })),
  },
})

const ARTICLES = [
  {
    title: 'सरयू का जलस्तर बढ़ा, गोंडा के 14 गाँवों में बाढ़ का पानी घुसा',
    slug: 'saryu-jalstar-gonda-badh',
    standfirst:
      'प्रशासन ने नौ राहत शिविर बनाए, NDRF की दो टीमें तैनात। 600 से ज़्यादा लोग सुरक्षित स्थानों पर पहुँचाए गए।',
    section: 'news',
    city: 'gonda',
    isBreaking: true,
    isEditorPick: true,
    hours: 0.3,
    body: [
      'गोंडा। सरयू नदी का जलस्तर खतरे के निशान से 40 सेंटीमीटर ऊपर पहुँच गया है, जिससे जिले के 14 गाँवों में बाढ़ का पानी घुस गया है।',
      'जिलाधिकारी ने बताया कि नौ राहत शिविर बनाए गए हैं और NDRF की दो टीमें तैनात की गई हैं। अब तक 600 से अधिक लोगों को सुरक्षित स्थानों पर पहुँचाया जा चुका है।',
      'तरबगंज और करनैलगंज तहसील के गाँव सबसे ज़्यादा प्रभावित हैं। ग्रामीणों का कहना है कि पिछले तीन दिन से लगातार पानी बढ़ रहा है।',
    ],
  },
  {
    title: 'यूपी पुलिस भर्ती: 4,300 पदों पर आवेदन 20 अगस्त तक',
    slug: 'up-police-bharti-4300-pad',
    standfirst: 'ऑनलाइन आवेदन की अंतिम तिथि 20 अगस्त। शारीरिक परीक्षा सितंबर में प्रस्तावित।',
    section: 'jobs',
    city: 'lucknow',
    isBreaking: true,
    hours: 2,
    body: [
      'लखनऊ। उत्तर प्रदेश पुलिस भर्ती एवं प्रोन्नति बोर्ड ने 4,300 पदों पर भर्ती के लिए अधिसूचना जारी की है।',
      'अभ्यर्थी 20 अगस्त तक ऑनलाइन आवेदन कर सकते हैं। शारीरिक दक्षता परीक्षा सितंबर में प्रस्तावित है।',
    ],
  },
  {
    title: 'नगर पालिका ने 42 वार्डों में विशेष सफाई अभियान शुरू किया',
    slug: 'nagar-palika-safai-abhiyan-42-ward',
    standfirst: 'मानसून को देखते हुए नालों की सफाई और फॉगिंग पर ज़ोर।',
    section: 'news',
    city: 'gonda',
    hours: 1,
    body: [
      'गोंडा। नगर पालिका परिषद ने शहर के सभी 42 वार्डों में विशेष सफाई अभियान शुरू किया है।',
      'अधिशासी अधिकारी ने बताया कि मानसून को देखते हुए नालों की सफाई और नियमित फॉगिंग पर विशेष ज़ोर दिया जा रहा है।',
    ],
  },
  {
    title: 'देवीपाटन मंदिर में सावन का पहला सोमवार, भारी भीड़',
    slug: 'devipatan-mandir-sawan-somwar',
    standfirst: 'सुबह चार बजे से ही श्रद्धालुओं की कतार, सुरक्षा के कड़े इंतज़ाम।',
    section: 'adhyatm',
    city: 'balrampur',
    hours: 3,
    body: [
      'बलरामपुर। देवीपाटन शक्तिपीठ में सावन के पहले सोमवार को श्रद्धालुओं की भारी भीड़ उमड़ी।',
      'सुबह चार बजे से ही मंदिर के बाहर श्रद्धालुओं की लंबी कतार लगी रही। प्रशासन ने सुरक्षा के कड़े इंतज़ाम किए हैं।',
    ],
  },
  {
    title: 'बहराइच हाइवे पर छह घंटे जाम, सैकड़ों वाहन फँसे',
    slug: 'bahraich-highway-jam-chah-ghante',
    standfirst: 'ट्रक पलटने से लगा जाम, देर रात यातायात बहाल।',
    section: 'crime',
    city: 'bahraich',
    isBreaking: true,
    hours: 5,
    body: [
      'बहराइच। नेशनल हाइवे पर एक ट्रक पलटने से करीब छह घंटे तक जाम लगा रहा।',
      'देर रात क्रेन की मदद से ट्रक हटाया गया, जिसके बाद यातायात सामान्य हुआ।',
    ],
  },
  {
    title: 'गेहूँ ख़रीद का भुगतान शुरू, किसानों के खाते में सीधे पैसा',
    slug: 'gehun-kharid-bhugtan-shuru',
    standfirst: 'जिले के 12 हज़ार किसानों को मिलेगा लाभ।',
    section: 'news',
    city: 'gonda',
    isBreaking: true,
    hours: 7,
    body: [
      'गोंडा। गेहूँ ख़रीद का भुगतान शुरू हो गया है। किसानों के खाते में सीधे पैसा भेजा जा रहा है।',
      'जिला विपणन अधिकारी के अनुसार जिले के करीब 12 हज़ार किसानों को इसका लाभ मिलेगा।',
    ],
  },
  {
    title: 'यूपी बोर्ड रिज़ल्ट आज दोपहर 12 बजे घोषित होगा',
    slug: 'up-board-result-aaj-12-baje',
    standfirst: 'हाईस्कूल और इंटरमीडिएट दोनों के नतीजे एक साथ।',
    section: 'news',
    city: 'lucknow',
    isBreaking: true,
    hours: 9,
    body: [
      'लखनऊ। उत्तर प्रदेश माध्यमिक शिक्षा परिषद हाईस्कूल और इंटरमीडिएट के नतीजे आज दोपहर 12 बजे घोषित करेगा।',
    ],
  },
  {
    title: 'जिला अस्पताल में डेंगू वार्ड तैयार, 30 बेड आरक्षित',
    slug: 'jila-aspatal-dengue-ward-taiyar',
    standfirst: 'मच्छरजनित बीमारियों को लेकर स्वास्थ्य विभाग सतर्क।',
    section: 'health',
    city: 'gonda',
    isBreaking: true,
    hours: 11,
    body: [
      'गोंडा। जिला अस्पताल में डेंगू वार्ड तैयार कर लिया गया है, जिसमें 30 बेड आरक्षित किए गए हैं।',
    ],
  },
]

const SHORT_NEWS = [
  { text: 'गोंडा के 14 गाँवों में सरयू का पानी घुसा, नौ राहत शिविर बनाए गए।', city: 'gonda', h: 0.5 },
  { text: 'यूपी बोर्ड रिज़ल्ट आज दोपहर 12 बजे घोषित किया जाएगा।', city: 'lucknow', h: 1.5 },
  { text: 'बहराइच हाइवे पर छह घंटे जाम के बाद यातायात बहाल।', city: 'bahraich', h: 2.5 },
  { text: 'गेहूँ ख़रीद का भुगतान शुरू, किसानों के खाते में सीधे पैसा भेजा जा रहा है।', city: 'gonda', h: 3.5 },
  {
    text: 'संपादकीय: बाढ़ राहत में देरी हर साल दोहराई जाने वाली चूक है। तैयारी जून में होनी चाहिए, अगस्त में नहीं।',
    city: 'gonda',
    h: 4.5,
    editorial: true,
  },
  { text: 'देवीपाटन मंदिर में सावन के पहले सोमवार पर भारी भीड़ उमड़ी।', city: 'balrampur', h: 5.5 },
]

const SIGNS = [
  ['aries', 'रुका काम गति पकड़ेगा। दोपहर बाद कोई शुभ समाचार मिल सकता है।', 'लाल', '9'],
  ['taurus', 'खर्च पर नियंत्रण रखें। परिवार के साथ समय बिताने का योग है।', 'सफ़ेद', '6'],
  ['gemini', 'यात्रा का योग है। नए संपर्क लाभदायक सिद्ध होंगे।', 'हरा', '5'],
  ['cancer', 'स्वास्थ्य का ध्यान रखें। कार्यक्षेत्र में सराहना मिलेगी।', 'चाँदी', '2'],
  ['leo', 'आत्मविश्वास बढ़ेगा। रुके धन की प्राप्ति के योग हैं।', 'सुनहरा', '1'],
  ['virgo', 'व्यवस्थित रहें। किसी पुराने मित्र से भेंट संभव है।', 'नीला', '5'],
  ['libra', 'संतुलन बनाए रखें। साझेदारी में लाभ के संकेत।', 'गुलाबी', '6'],
  ['scorpio', 'धैर्य रखें। कोई गुप्त बात सामने आ सकती है।', 'मैरून', '9'],
  ['sagittarius', 'शिक्षा के क्षेत्र में सफलता। लंबी यात्रा का योग।', 'पीला', '3'],
  ['capricorn', 'मेहनत रंग लाएगी। वरिष्ठों का सहयोग मिलेगा।', 'काला', '8'],
  ['aquarius', 'नए विचार फलदायी होंगे। मित्रों से सहयोग मिलेगा।', 'आसमानी', '4'],
  ['pisces', 'भावनाओं पर नियंत्रण रखें। आध्यात्मिक रुचि बढ़ेगी।', 'समुद्री हरा', '7'],
] as const

async function main() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[demo] ${m}`)

  const findId = async (collection: string, slug: string) => {
    const r = await payload.find({
      collection: collection as never,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    return (r.docs[0] as { id?: number } | undefined)?.id ?? null
  }

  // --- author ----------------------------------------------------------
  let authorId = await findId('authors', 'ramesh-kumar-verma')
  if (!authorId) {
    const gondaId = await findId('cities', 'gonda')
    const doc = await payload.create({
      collection: 'authors',
      data: {
        displayName: 'रमेश कुमार वर्मा',
        slug: 'ramesh-kumar-verma',
        designation: 'जिला संवाददाता, गोंडा',
        bio_hi:
          'रमेश कुमार वर्मा पिछले बारह वर्षों से गोंडा और आसपास के जिलों से रिपोर्टिंग कर रहे हैं। ग्रामीण विकास, कृषि और स्थानीय प्रशासन उनके प्रमुख विषय हैं।',
        bio_en:
          'Ramesh Kumar Verma has reported from Gonda and neighbouring districts for twelve years, covering rural development, agriculture and local administration.',
        ...(gondaId ? { city: gondaId } : {}),
      } as never,
    })
    authorId = doc.id
    log('created author')
  }

  // --- tags ------------------------------------------------------------
  const TAGS = [
    { slug: 'monsoon-satra', name_hi: 'मानसून सत्र', name_en: 'Monsoon Session' },
    { slug: 'chunav', name_hi: 'चुनाव', name_en: 'Elections' },
    { slug: 'saryu-badh', name_hi: 'सरयू बाढ़', name_en: 'Saryu Floods' },
    { slug: 'up-police', name_hi: 'यूपी पुलिस', name_en: 'UP Police' },
  ]
  for (const [i, t] of TAGS.entries()) {
    if (!(await findId('tags', t.slug))) {
      await payload.create({
        collection: 'tags',
        data: { ...t, isTrending: true, trendingRank: i + 1 } as never,
      })
    }
  }
  log(`tags: ${TAGS.length} ensured`)

  // --- photos ----------------------------------------------------------
  // Real photographs, fetched at seed time from Lorem Picsum (Unsplash
  // licence) and never committed. They are not OF the stories -- a demo
  // front page needs pictures to be judged as a front page, and a grid of
  // placeholders hides every layout problem a real photo would show.
  // Offline, the fetch fails and the stories are simply created without one.
  const photo = async (seed: string, w = 1600, h = 900): Promise<number | null> => {
    const name = `demo-${seed}`
    const existing = await payload.find({
      collection: 'media',
      where: { filename: { like: name } },
      limit: 1,
      depth: 0,
    })
    if (existing.docs[0]) return existing.docs[0].id as number
    try {
      const res = await fetch(`https://picsum.photos/seed/${seed}/${w}/${h}`, {
        signal: AbortSignal.timeout(20_000),
      })
      if (!res.ok) return null
      const data = Buffer.from(await res.arrayBuffer())
      const doc = await payload.create({
        collection: 'media',
        data: { alt_hi: 'डेमो फोटो', credit: 'डेमो फोटो: Lorem Picsum' } as never,
        file: { data, mimetype: 'image/jpeg', name: `${name}.jpg`, size: data.length },
      })
      return doc.id as number
    } catch {
      return null
    }
  }

  // --- articles --------------------------------------------------------
  let created = 0
  const ALL: DemoArticle[] = [...(ARTICLES as DemoArticle[]), ...MORE_ARTICLES]
  for (const a of ALL) {
    if (await findId('articles', a.slug)) continue
    const sectionId = await findId('sections', a.section)
    const cityId = await findId('cities', a.city)
    let stateId: number | string | null = null
    let districtId: number | string | null = null
    if (cityId) {
      const c = await payload.findByID({ collection: 'cities', id: cityId, depth: 0 })
      stateId = (c as { state?: number }).state ?? null
      districtId = (c as { district?: number }).district ?? null
    }

    const heroId = await photo(a.slug)
    const gallery: { image: number; caption: string }[] = []
    for (const [i, caption] of (a.galleryCaptions ?? []).entries()) {
      const image = await photo(`${a.slug}-g${i}`)
      if (image) gallery.push({ image, caption })
    }

    await payload.create({
      collection: 'articles',
      data: {
        title: a.title,
        slug: a.slug,
        standfirst: a.standfirst,
        body: richText(a.body),
        language: 'hi',
        ...(sectionId ? { section: sectionId } : {}),
        ...(authorId ? { author: authorId } : {}),
        ...(cityId ? { city: cityId } : {}),
        ...(stateId ? { state: stateId } : {}),
        ...(districtId ? { district: districtId } : {}),
        isBreaking: a.isBreaking ?? false,
        isEditorPick: a.isEditorPick ?? false,
        publishedAt: hoursAgo(a.hours),
        format: a.format ?? 'standard',
        ...(heroId ? { heroImage: heroId } : {}),
        ...(a.highlights ? { highlights: a.highlights.join('\n'), highlightsApproved: true } : {}),
        ...(a.videoUrl ? { videoUrl: a.videoUrl, videoDuration: a.videoDuration } : {}),
        ...(a.live
          ? {
              liveUpdates: a.live.map((u) => ({
                at: new Date(Date.now() - u.minutesAgo * 60_000).toISOString(),
                title: u.title,
                text: u.text,
              })),
            }
          : {}),
        ...(gallery.length ? { gallery } : {}),
        _status: 'published',
      } as never,
    })
    created++
  }
  log(`articles: ${created} created, ${ALL.length - created} already present`)

  // Stories seeded before photos existed get one now.
  let pictured = 0
  for (const a of ALL) {
    const r = await payload.find({
      collection: 'articles',
      where: { and: [{ slug: { equals: a.slug } }, { heroImage: { exists: false } }] },
      limit: 1,
      depth: 0,
    })
    const doc = r.docs[0]
    if (!doc) continue
    const heroId = await photo(a.slug)
    if (!heroId) continue
    await payload.update({
      collection: 'articles',
      id: doc.id,
      data: { heroImage: heroId } as never,
    })
    pictured++
  }
  if (pictured) log(`articles: ${pictured} given a photo`)

  // --- web story -------------------------------------------------------
  if (!(await findId('web-stories', WEB_STORY.slug))) {
    const cover = await photo(`${WEB_STORY.slug}-cover`, 1080, 1620)
    const slides = []
    for (const [i, sl] of WEB_STORY.slides.entries()) {
      const image = await photo(`${WEB_STORY.slug}-${i}`, 1080, 1620)
      if (image) slides.push({ image, heading: sl.heading, caption: sl.caption })
    }
    if (cover && slides.length >= 4) {
      await payload.create({
        collection: 'web-stories',
        data: {
          title: WEB_STORY.title,
          slug: WEB_STORY.slug,
          cover,
          slides,
          language: 'hi',
          publishedAt: hoursAgo(5),
        } as never,
      })
      log('web story created')
    } else {
      log('web story skipped (no photos -- offline?)')
    }
  }

  // --- quiz ------------------------------------------------------------
  created = 0
  for (const q of QUIZZES) {
    const existing = await payload.find({
      collection: 'quizzes',
      where: { question: { equals: q.question } },
      limit: 1,
    })
    if (existing.totalDocs) continue
    await payload.create({
      collection: 'quizzes',
      data: {
        question: q.question,
        options: q.options.map((text) => ({ text })),
        answerIndex: q.answerIndex,
        explanation: q.explanation,
        date: new Date(Date.now() - q.daysAgo * 86_400_000 - 3600_000).toISOString(),
        language: 'hi',
      } as never,
    })
    created++
  }
  log(`quizzes: ${created} created`)

  // --- cartoon ---------------------------------------------------------
  // Drawn for the demo and committed as SVG; rasterised here because Media
  // takes raster images only.
  const CARTOON_TITLE = 'नई सड़क का उद्घाटन — तीसरी बार'
  const cartoonExists = await payload.find({
    collection: 'cartoons',
    where: { title: { equals: CARTOON_TITLE } },
    limit: 1,
  })
  if (!cartoonExists.totalDocs) {
    const svg = await readFile(new URL('./assets/cartoon-sadak.svg', import.meta.url))
    const data = await sharp(svg).png().toBuffer()
    const image = await payload.create({
      collection: 'media',
      data: {
        alt_hi: 'कार्टून: नेता नई सड़क का फीता काट रहे हैं, सड़क पर गड्ढे और उनमें फँसी कार',
        credit: 'न्यूज़ोदय',
      } as never,
      file: { data, mimetype: 'image/png', name: 'demo-cartoon-sadak.png', size: data.length },
    })
    await payload.create({
      collection: 'cartoons',
      data: {
        title: CARTOON_TITLE,
        image: image.id,
        caption: 'ठेकेदार बोले: इस बार गड्ढे भी नए डाले हैं',
        date: hoursAgo(1),
        language: 'hi',
      } as never,
    })
    log('cartoon created')
  }

  // --- public reports ----------------------------------------------------
  // Created already approved; the beforeChange hook sets the 7-day expiry
  // from publishedAt being new, so it is set explicitly to stay in step.
  created = 0
  for (const r of PUBLIC_REPORTS) {
    const existing = await payload.find({
      collection: 'public-reports',
      where: { title: { equals: r.title } },
      limit: 1,
    })
    if (existing.totalDocs) continue
    const cityId = await findId('cities', r.city)
    let stateId: number | null = null
    if (cityId) {
      const c = await payload.findByID({ collection: 'cities', id: cityId, depth: 0 })
      stateId = (c as { state?: number }).state ?? null
    }
    const photos: number[] = []
    for (let i = 0; i < r.photos; i++) {
      const id = await photo(`report-${r.city}-${r.category}-${i}`, 1200, 900)
      if (id) photos.push(id)
    }
    const publishedAt = hoursAgo(r.hours)
    await payload.create({
      collection: 'public-reports',
      data: {
        title: r.title,
        description: r.description,
        category: r.category,
        photos,
        status: 'approved',
        ...(cityId ? { city: cityId } : {}),
        ...(stateId ? { state: stateId } : {}),
        authorName: r.reporter,
        metooCount: r.metoo,
        publishedAt,
        expiresAt: new Date(Date.parse(publishedAt) + 7 * 86_400_000).toISOString(),
      } as never,
    })
    created++
  }
  log(`public reports: ${created} created`)

  // --- rates, election board, follow links -------------------------------
  // Refreshed on every run: the rates strip hides itself after two days.
  await payload.updateGlobal({
    slug: 'site-config',
    data: {
      rates: { ...RATES, mandi: undefined, asOf: new Date().toISOString() },
      mandi: RATES.mandi,
      election: {
        enabled: true,
        title: 'डेमो: विधानसभा चुनाव नतीजे',
        totalSeats: 243,
        majority: 122,
        note: 'डेमो आँकड़े — असली नतीजे नहीं',
      },
      electionParties: [
        { name: 'दल क', won: 68, leading: 41, color: '#f97316' },
        { name: 'दल ख', won: 52, leading: 37, color: '#16a34a' },
        { name: 'दल ग', won: 14, leading: 9, color: '#2563eb' },
        { name: 'अन्य', won: 8, leading: 14, color: '#737373' },
      ],
      social: {
        whatsappChannelUrl: 'https://whatsapp.com/channel/newsodaya-demo',
        googleNewsUrl: 'https://news.google.com/publications/newsodaya-demo',
        facebookUrl: 'https://facebook.com/newsodaya.demo',
        xUrl: 'https://x.com/newsodaya_demo',
        youtubeUrl: 'https://youtube.com/@newsodaya-demo',
      },
    } as never,
  })
  log('site config: rates, election board and follow links set')

  // --- short news ------------------------------------------------------
  created = 0
  for (const [i, s] of SHORT_NEWS.entries()) {
    const existing = await payload.find({
      collection: 'short-news',
      where: { text: { equals: s.text } },
      limit: 1,
    })
    if (existing.totalDocs) continue
    const image = await photo(`short-news-${i}`, 800, 450)
    if (!image) {
      log(`skipped short news ${i + 1}: demo photo unavailable`)
      continue
    }
    const cityId = await findId('cities', s.city)
    await payload.create({
      collection: 'short-news',
      data: {
        text: s.text,
        image,
        language: 'hi',
        ...(cityId ? { city: cityId } : {}),
        ...(authorId ? { author: authorId } : {}),
        isEditorial: s.editorial ?? false,
        publishedAt: hoursAgo(s.h),
      } as never,
    })
    created++
  }
  log(`short news: ${created} created`)

  // --- horoscope -------------------------------------------------------
  const today = istDateKey()
  created = 0
  for (const [sign, text, colour, num] of SIGNS) {
    const existing = await payload.find({
      collection: 'horoscope',
      where: {
        date: {
          greater_than_equal: `${today}T00:00:00.000Z`,
          less_than_equal: `${today}T23:59:59.999Z`,
        },
        sign: { equals: sign },
        language: { equals: 'hi' },
      },
      limit: 1,
    })
    if (existing.totalDocs) continue
    await payload.create({
      collection: 'horoscope',
      data: {
        sign,
        date: `${today}T00:00:00.000Z`,
        language: 'hi',
        text,
        love: 'साथी के साथ तालमेल अच्छा रहेगा।',
        career: 'कार्यक्षेत्र में प्रगति के संकेत।',
        health: 'खानपान का ध्यान रखें।',
        luckyColor: colour,
        luckyNumber: num,
        direction: 'उत्तर',
        publishNow: true,
        // The collection hook assigns the required edition ID from the date.
      } as RequiredDataFromCollectionSlug<'horoscope'>,
    })
    created++
  }
  log(`horoscope: ${created} created for ${today}`)

  log('done')
  process.exit(0)
}

main().catch((err) => {
  console.error('[demo] failed:', err)
  process.exit(1)
})
