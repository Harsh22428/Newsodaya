// Competitive UI crawl: home / section / article, desktop + mobile, per site.
// usage: node crawl.mjs [siteKey ...]
import { chromium, devices } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const SITES = {
  aajtak: 'https://www.aajtak.in/',
  abplive: 'https://www.abplive.com/',
  zeenews: 'https://zeenews.india.com/',
  bhaskar: 'https://www.bhaskar.com/',
  amarujala: 'https://www.amarujala.com/',
  jagran: 'https://www.jagran.com/',
  ndtv: 'https://www.ndtv.com/',
  timesnow: 'https://www.timesnownews.com/',
  ...(process.env.EXTRA ? JSON.parse(process.env.EXTRA) : {}),
}

const OUT = path.resolve('out')
fs.mkdirSync(OUT, { recursive: true })

const DESKTOP = {
  viewport: { width: 1440, height: 900 },
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  locale: 'hi-IN',
  timezoneId: 'Asia/Kolkata',
}
const MOBILE = {
  ...devices['Pixel 7'],
  locale: 'hi-IN',
  timezoneId: 'Asia/Kolkata',
}

// Runs before any page script: collects LCP + CLS.
const INIT = () => {
  window.__m = { lcp: 0, cls: 0, lcpEl: '' }
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__m.lcp = e.startTime
        window.__m.lcpEl = e.element ? e.element.tagName + '.' + String(e.element.className).slice(0, 40) : ''
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  } catch {}
}

/** Everything measurable about the chrome and the home/section layout. */
const EXTRACT = () => {
  const cs = (el) => getComputedStyle(el)
  const vis = (el) => {
    const r = el.getBoundingClientRect()
    const s = cs(el)
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05
  }
  const txt = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
  const font = (el) =>
    el
      ? {
          family: cs(el).fontFamily.slice(0, 70),
          size: cs(el).fontSize,
          weight: cs(el).fontWeight,
          lh: cs(el).lineHeight,
          color: cs(el).color,
        }
      : null
  const docTop = (el) => el.getBoundingClientRect().top + scrollY

  const links = [...document.querySelectorAll('a[href]')]
  // Top chrome = every visible link in the first 240px of the document.
  const chrome = []
  const seen = new Set()
  for (const a of links) {
    const t = txt(a)
    if (!t || t.length > 28 || seen.has(t)) continue
    const top = docTop(a)
    if (top < 240 && vis(a)) {
      seen.add(t)
      chrome.push({ t, y: Math.round(top), fs: cs(a).fontSize })
    }
  }

  // Headings in document order = module order of the page.
  const heads = []
  for (const h of document.querySelectorAll('h1,h2,h3')) {
    const t = txt(h)
    if (!t || !vis(h)) continue
    heads.push({ tag: h.tagName, t: t.slice(0, 60), y: Math.round(docTop(h)), fs: cs(h).fontSize, fw: cs(h).fontWeight })
  }

  // Likely section labels: short, bold, large-ish text that is not a headline.
  const labels = []
  const lseen = new Set()
  for (const el of document.querySelectorAll('h2,h3,h4,[class*=title i],[class*=heading i],[class*=head i]')) {
    const t = txt(el)
    if (!t || t.length > 26 || lseen.has(t) || !vis(el)) continue
    const f = parseFloat(cs(el).fontSize)
    if (f < 17) continue
    lseen.add(t)
    labels.push({ t, y: Math.round(docTop(el)), fs: f })
  }
  labels.sort((a, b) => a.y - b.y)

  // Biggest headline in the first two screens.
  let big = null
  for (const el of document.querySelectorAll('h1,h2,h3,a')) {
    const t = txt(el)
    if (t.length < 22 || t.length > 200 || !vis(el)) continue
    const top = docTop(el)
    if (top > 1800) continue
    const f = parseFloat(cs(el).fontSize)
    if (!big || f > big.fs) big = { fs: f, t: t.slice(0, 70), y: Math.round(top), ...font(el) }
  }

  // Typical card headline: the modal font size among headline-length links.
  const sizes = {}
  for (const a of links) {
    const t = txt(a)
    if (t.length < 30 || t.length > 160 || !vis(a)) continue
    const leaf = a.querySelector('h1,h2,h3,h4,p,span') || a
    const k = `${cs(leaf).fontSize}/${cs(leaf).fontWeight}/${cs(leaf).lineHeight}`
    sizes[k] = (sizes[k] || 0) + 1
  }
  const headlineSizes = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 6)

  // Image shapes.
  const ratios = {}
  let imgCount = 0
  let rounded = 0
  for (const im of document.images) {
    const r = im.getBoundingClientRect()
    if (r.width < 80 || r.height < 50) continue
    imgCount++
    const k = (r.width / r.height).toFixed(1)
    ratios[k] = (ratios[k] || 0) + 1
    if (parseFloat(cs(im).borderRadius) > 2 || parseFloat(cs(im.parentElement).borderRadius) > 2) rounded++
  }

  // Ads.
  const adSel =
    'iframe[id*=google_ads],[id*=div-gpt],ins.adsbygoogle,[id*=taboola i],[class*=taboola i],[id*=outbrain i],[class*=colombia i],[data-google-query-id]'
  const ads = [...document.querySelectorAll(adSel)].filter(vis)
  const adsATF = ads.filter((a) => docTop(a) < innerHeight).length
  const adArea = ads.reduce((s, a) => {
    const r = a.getBoundingClientRect()
    return s + r.width * r.height
  }, 0)

  // Background colours of the chrome, weighted by area.
  const cols = {}
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.top + scrollY > 320 || r.width < 40 || r.height < 8) continue
    const bg = cs(el).backgroundColor
    if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue
    cols[bg] = (cols[bg] || 0) + Math.min(r.width * r.height, 200000)
  }
  const chromeColors = Object.entries(cols).sort((a, b) => b[1] - a[1]).slice(0, 7).map((c) => c[0])

  // Feature probes over every link on the page.
  const hay = links.map((a) => (txt(a) + ' ' + a.getAttribute('href')).toLowerCase())
  const has = (re) => hay.filter((h) => re.test(h)).length
  const features = {
    liveTv: has(/live[-\s]?tv|livetv|लाइव टीवी/),
    video: has(/\/videos?\b|वीडियो/),
    shorts: has(/short[-\s]?video|shorts|reels|शॉर्ट/),
    photos: has(/photo|gallery|फोटो|तस्वीर/),
    webStories: has(/web[-\s]?stor|visual[-\s]?stor|वेब स्टोरी/),
    epaper: has(/e-?paper|ई-?पेपर/),
    podcast: has(/podcast|पॉडकास्ट|audio/),
    cricket: has(/cricket|क्रिकेट|ipl|score/),
    rashifal: has(/rashifal|horoscope|राशिफल|astro/),
    election: has(/election|चुनाव/),
    factCheck: has(/fact[-\s]?check|फैक्ट/),
    weather: has(/weather|मौसम/),
    utility: has(/gold|petrol|सोना|पेट्रोल|mandi|ifsc|pincode|calculator/),
    games: has(/games?\b|quiz|crossword|sudoku|क्विज/),
    app: has(/play\.google|apps\.apple|itunes|download app|ऐप/),
    login: has(/login|sign[-\s]?in|लॉग/),
    languages: has(/english|हिंदी|हिन्दी|বাংলা|मराठी|ગુજરાતી|தமிழ்|తెలుగు|ਪੰਜਾਬੀ/),
    cityState: has(/\/(city|cities|state|states|uttar-pradesh|bihar|delhi|madhya-pradesh|rajasthan)\b|शहर|राज्य/),
    whatsappChannel: has(/whatsapp\.com\/channel/),
    googleNews: has(/news\.google\.com/),
    premium: has(/premium|subscribe|plus\b|प्रीमियम/),
    liveBlog: has(/live[-\s]?updates?|live[-\s]?blog|लाइव अपडेट/),
    trending: has(/trending|ट्रेंडिंग/),
    tags: has(/\/(topic|topics|tag|tags)\//),
  }

  const footerLinks = []
  const foot = document.querySelector('footer') || document.querySelector('[class*=footer i]')
  if (foot) for (const a of foot.querySelectorAll('a')) if (txt(a) && footerLinks.length < 70) footerLinks.push(txt(a).slice(0, 30))

  const nav = performance.getEntriesByType('navigation')[0]
  return {
    title: document.title.slice(0, 120),
    lang: document.documentElement.lang,
    pageHeight: document.documentElement.scrollHeight,
    viewport: [innerWidth, innerHeight],
    counts: {
      links: links.length,
      images: imgCount,
      roundedImages: rounded,
      iframes: document.querySelectorAll('iframe').length,
      videos: document.querySelectorAll('video').length,
      ads: ads.length,
      adsATF,
      adAreaScreens: +(adArea / (innerWidth * innerHeight)).toFixed(2),
      dom: document.querySelectorAll('*').length,
    },
    body: { ...font(document.body), bg: cs(document.body).backgroundColor },
    chromeColors,
    chrome,
    biggestHeadline: big,
    headlineSizes,
    imageRatios: Object.entries(ratios).sort((a, b) => b[1] - a[1]).slice(0, 6),
    labels: labels.slice(0, 70),
    heads: heads.slice(0, 90),
    features,
    footerLinks,
    footerHeight: foot ? Math.round(foot.getBoundingClientRect().height) : 0,
    perf: {
      dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
      load: nav ? Math.round(nav.loadEventEnd) : 0,
      lcp: Math.round(window.__m?.lcp || 0),
      lcpEl: window.__m?.lcpEl,
      cls: +(window.__m?.cls || 0).toFixed(3),
    },
  }
}

/** What stays pinned to the screen after scrolling. */
const STICKY = () => {
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el)
    if (s.position !== 'fixed' && s.position !== 'sticky') continue
    const r = el.getBoundingClientRect()
    if (r.width < 40 || r.height < 20 || s.display === 'none' || s.visibility === 'hidden') continue
    if (r.bottom < 0 || r.top > innerHeight) continue
    out.push({
      pos: s.position,
      tag: el.tagName.toLowerCase(),
      cls: String(el.className).slice(0, 50),
      id: el.id.slice(0, 30),
      rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      bg: s.backgroundColor,
      text: (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90),
    })
  }
  return out.sort((a, b) => b.rect[2] * b.rect[3] - a.rect[2] * a.rect[3]).slice(0, 12)
}

/** Article-page anatomy. */
const ARTICLE = () => {
  const cs = (el) => getComputedStyle(el)
  const txt = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
  const docTop = (el) => el.getBoundingClientRect().top + scrollY
  const h1 = document.querySelector('h1')
  // Body = the parent holding the most long paragraphs.
  const groups = new Map()
  for (const p of document.querySelectorAll('p')) {
    if (txt(p).length < 90) continue
    const k = p.parentElement
    groups.set(k, (groups.get(k) || []).concat(p))
  }
  let paras = []
  for (const v of groups.values()) if (v.length > paras.length) paras = v
  const p0 = paras[0]
  const words = paras.reduce((s, p) => s + txt(p).split(' ').length, 0)
  const bodyTop = p0 ? docTop(p0) : 0
  const bodyBottom = paras.length ? docTop(paras[paras.length - 1]) + paras[paras.length - 1].offsetHeight : 0
  const page = document.body.innerText
  const links = [...document.querySelectorAll('a[href]')]
  const hrefs = links.map((a) => a.href.toLowerCase())
  const share = (re) => hrefs.filter((h) => re.test(h)).length
  const interrupters = bodyBottom
    ? [...document.querySelectorAll('iframe,ins,[id*=div-gpt],[class*=also i],[class*=related i],[class*=read-more i],video')].filter((e) => {
        const t = docTop(e)
        const r = e.getBoundingClientRect()
        return t > bodyTop && t < bodyBottom && r.height > 40
      }).length
    : 0
  const firstImg = [...document.images].find((i) => i.getBoundingClientRect().width > innerWidth * 0.5 && docTop(i) < 1600)
  return {
    h1: h1
      ? {
          t: txt(h1).slice(0, 110),
          chars: txt(h1).length,
          size: cs(h1).fontSize,
          weight: cs(h1).fontWeight,
          lh: cs(h1).lineHeight,
          family: cs(h1).fontFamily.slice(0, 60),
          y: Math.round(docTop(h1)),
          width: Math.round(h1.getBoundingClientRect().width),
        }
      : null,
    body: p0
      ? {
          size: cs(p0).fontSize,
          lh: cs(p0).lineHeight,
          family: cs(p0).fontFamily.slice(0, 60),
          color: cs(p0).color,
          measurePx: Math.round(p0.getBoundingClientRect().width),
          paragraphs: paras.length,
          words,
          top: Math.round(bodyTop),
          bodyHeight: Math.round(bodyBottom - bodyTop),
          marginBottom: cs(p0).marginBottom,
        }
      : null,
    heroImage: firstImg
      ? { y: Math.round(docTop(firstImg)), w: Math.round(firstImg.width), h: Math.round(firstImg.height) }
      : null,
    pageHeight: document.documentElement.scrollHeight,
    bodyShareOfPage: bodyBottom ? +((bodyBottom - bodyTop) / document.documentElement.scrollHeight).toFixed(2) : 0,
    interruptersInBody: interrupters,
    subheadsInBody: document.querySelectorAll('article h2, [class*=story i] h2, [class*=content i] h2').length,
    signals: {
      breadcrumb: !!document.querySelector('[class*=breadcrumb i],[aria-label*=breadcrumb i],[itemtype*=BreadcrumbList]'),
      byline: /(^|\s)(by|written by|edited by|reported by|curated by|लेखक|एडिटेड|रिपोर्ट|संपादन)\b/i.test(page.slice(0, 4000)),
      updated: /updated|अपडेटेड|अपडेट|last modified|published/i.test(page.slice(0, 4000)),
      readTime: /min(ute)?s? read|मिनट/i.test(page.slice(0, 4000)),
      summary: /highlights|key points|हाइलाइट्स|सार\b|संक्षेप|quick read|in short|summary|story in/i.test(page.slice(0, 6000)),
      alsoRead: (page.match(/also read|ये भी पढ़ें|यह भी पढ़ें|यह भी पढ़ें|read more|और पढ़ें/gi) || []).length,
      listen: /listen|सुनें|audio/i.test(page.slice(0, 5000)),
      comments: /comment|टिप्पणी|कमेंट/i.test(page),
      followUs: /follow us|फॉलो करें|google news|whatsapp channel|व्हाट्सएप चैनल/i.test(page),
      tags: !!document.querySelector('[class*=tag i] a,[class*=topic i] a,[class*=keyword i] a'),
      authorLink: hrefs.some((h) => /\/(author|authors|reporter|profile|journalist)s?\//.test(h)),
      nextStory: /next (story|article)|अगली खबर|अगला लेख/i.test(page),
      newsArticleLd: [...document.querySelectorAll('script[type="application/ld+json"]')].some((s) => /NewsArticle/.test(s.textContent)),
      amp: !!document.querySelector('link[rel=amphtml]'),
    },
    share: {
      whatsapp: share(/whatsapp|wa\.me/),
      facebook: share(/facebook\.com\/shar/),
      x: share(/twitter\.com\/(intent|share)|x\.com\/(intent|share)/),
      telegram: share(/t\.me|telegram/),
    },
  }
}

async function settle(page) {
  await page.waitForTimeout(3500)
  await page.keyboard.press('Escape').catch(() => {})
  // Consent / notification prompts that sit over the page.
  for (const label of ['Not Now', 'No Thanks', 'NO THANKS', 'Later', 'बाद में', 'नहीं', 'Accept', 'I Agree', 'Got it', 'Skip', 'Close', '×']) {
    const b = page.getByRole('button', { name: label, exact: true }).first()
    if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1500 }).catch(() => {})
  }
}

async function scrollThrough(page, screens = 14) {
  for (let i = 0; i < screens; i++) {
    await page.mouse.wheel(0, 850)
    await page.waitForTimeout(280)
  }
}

async function shot(page, file, height) {
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForTimeout(700)
  const vp = page.viewportSize()
  const full = await page.evaluate(() => document.documentElement.scrollHeight)
  await page
    .screenshot({
      path: path.join(OUT, file),
      type: 'jpeg',
      quality: 62,
      fullPage: true,
      clip: { x: 0, y: 0, width: vp.width, height: Math.min(height, full) },
      timeout: 25000,
    })
    .catch(async () => {
      await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 62 }).catch(() => {})
    })
}

async function visit(ctx, url, key, tag, { article = false, clip = 2300 } = {}) {
  const page = await ctx.newPage()
  const net = { requests: 0, bytes: 0, byType: {}, thirdParty: 0 }
  const host = new URL(url).hostname.replace(/^www\./, '')
  page.on('response', async (r) => {
    net.requests++
    const type = r.request().resourceType()
    net.byType[type] = (net.byType[type] || 0) + 1
    if (!new URL(r.url()).hostname.includes(host.split('.').slice(-2).join('.'))) net.thirdParty++
    const len = +(r.headers()['content-length'] || 0)
    net.bytes += len
  })
  const res = { url, tag }
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    res.status = resp?.status()
    res.finalUrl = page.url()
    await settle(page)
    // Above the fold exactly as a first-time visitor gets it, before scrolling.
    await page.screenshot({ path: path.join(OUT, `${key}-${tag}-fold.jpg`), type: 'jpeg', quality: 62 }).catch(() => {})
    await scrollThrough(page, article ? 10 : 16)
    res.sticky = await page.evaluate(STICKY).catch((e) => String(e))
    await shot(page, `${key}-${tag}.jpg`, clip)
    res.data = await page.evaluate(EXTRACT).catch((e) => ({ error: String(e) }))
    if (article) res.article = await page.evaluate(ARTICLE).catch((e) => ({ error: String(e) }))
    res.net = { ...net, mb: +(net.bytes / 1e6).toFixed(2) }
  } catch (e) {
    res.error = String(e).slice(0, 300)
  }
  return { page, res }
}

/** Pick a section URL and an article URL off the home page. */
async function pickRoutes(page, home) {
  return page.evaluate((home) => {
    const origin = new URL(home).origin
    const txt = (el) => (el.innerText || '').replace(/\s+/g, ' ').trim()
    const as = [...document.querySelectorAll('a[href]')].filter((a) => a.href.startsWith(origin))
    const top = (a) => a.getBoundingClientRect().top + scrollY
    // Section: a short-label link in the top chrome with a one-segment path.
    const sec = as.find((a) => {
      const p = new URL(a.href).pathname.replace(/\/$/, '')
      const t = txt(a)
      return (
        top(a) < 260 && t.length > 1 && t.length < 16 && /^\/[a-z-]+$/i.test(p) &&
        /india|national|desh|देश|भारत|sports|खेल|entertainment|मनोरंजन|business|बिजनेस|world|दुनिया/i.test(t + p) &&
        !/live|tv|video|photo|web-stor|epaper/i.test(p)
      )
    })
    // Article: headline-length anchor text, deep path with digits or .html.
    const arts = as.filter((a) => {
      const u = new URL(a.href)
      const t = txt(a)
      return (
        t.length > 38 && t.length < 180 && u.pathname.length > 40 && /\d{4,}|\.html|-\d+$/.test(u.pathname) &&
        !/video|photo|gallery|web-stor|visual|live-tv|livetv|short|podcast|live-update|liveblog|live-blog/i.test(u.pathname)
      )
    })
    const special = {}
    for (const [k, re] of Object.entries({
      video: /\/videos?\/?$/i,
      webstories: /web-?stor|visual-?stor/i,
      livetv: /live-?tv/i,
      photos: /\/photos?\/?$|photo-gallery\/?$/i,
    })) {
      const a = as.find((x) => re.test(new URL(x.href).pathname))
      if (a) special[k] = a.href
    }
    return { section: sec?.href || null, article: arts[2]?.href || arts[0]?.href || null, special, articleCandidates: arts.length }
  }, home)
}

async function crawlSite(browser, key, home) {
  const result = { key, home, pages: {} }
  const d = await browser.newContext(DESKTOP)
  await d.addInitScript(INIT)
  const m = await browser.newContext(MOBILE)
  await m.addInitScript(INIT)
  try {
    const h = await visit(d, home, key, 'd-home', { clip: 2600 })
    result.pages.dHome = h.res
    let routes = { section: null, article: null, special: {} }
    if (process.env.ROUTES) routes = JSON.parse(process.env.ROUTES)
    else if (!h.res.error) routes = await pickRoutes(h.page, home).catch(() => routes)
    result.routes = routes
    await h.page.close()

    const jobs = [
      visit(m, home, key, 'm-home', { clip: 2400 }).then(async (r) => { result.pages.mHome = r.res; await r.page.close() }),
    ]
    if (routes.section)
      jobs.push(visit(d, routes.section, key, 'd-section', { clip: 2000 }).then(async (r) => { result.pages.dSection = r.res; await r.page.close() }))
    await Promise.all(jobs)

    if (routes.article) {
      const a = await visit(d, routes.article, key, 'd-article', { article: true, clip: 2600 })
      result.pages.dArticle = a.res
      await a.page.close()
      const b = await visit(m, routes.article, key, 'm-article', { article: true, clip: 2600 })
      result.pages.mArticle = b.res
      await b.page.close()
    }
    for (const [k, u] of Object.entries(routes.special || {}).slice(0, +(process.env.SPECIALS || 2))) {
      const s = await visit(m, u, key, `m-${k}`, { clip: +(process.env.SCLIP || 1700) })
      result.pages[`m_${k}`] = s.res
      await s.page.close()
    }
  } catch (e) {
    result.error = String(e).slice(0, 300)
  }
  await d.close()
  await m.close()
  fs.writeFileSync(path.join(OUT, `${key}.json`), JSON.stringify(result, null, 1))
  console.log('done', key, Object.keys(result.pages).join(','), result.error || '')
  return result
}

const want = process.argv.slice(2)
const todo = Object.entries(SITES).filter(([k]) => !want.length || want.includes(k))
const browser = await chromium.launch({ headless: !process.env.HEADED, channel: process.env.CHANNEL || undefined, args: ['--disable-blink-features=AutomationControlled'] })
const queue = [...todo]
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const [k, u] = queue.shift()
      await crawlSite(browser, k, u)
    }
  }),
)
await browser.close()
