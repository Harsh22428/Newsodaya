import Image from 'next/image'
import Link from 'next/link'
import type { Payload, TypedUser, Where } from 'payload'
import { ZODIAC_SIGNS } from '@newsodaya/types'
import { istDateKey } from '../../fields/publicationTime'

/**
 * "आज का डेस्क" — the work queue, rendered above the stock collection cards.
 *
 * The default Payload dashboard answers "what collections exist?". Nobody who
 * works here needs that answer twice a day. The question a desk editor
 * actually opens the CMS with is "what needs me right now?", and until this
 * panel existed the only way to find out was to open five list views and read
 * their counts.
 *
 * Design rules this follows:
 *
 *   - Every tile is a LINK into the pre-filtered list, not a statistic. A
 *     number that cannot be acted on is decoration.
 *   - Colour is earned, never decorative. A tile stays neutral at zero; it
 *     turns amber when a human is needed and red when a legal clock is
 *     running (IT Rules 2021 gives 24h to acknowledge an abuse report).
 *   - Counts only. No document titles, no bodies -- this renders for every
 *     staff role, and the cheapest way to never leak a row someone should not
 *     see is to never render one.
 *
 * Read failures degrade to a dash rather than throwing. A dashboard that
 * 500s because one count query failed would lock staff out of the whole CMS.
 */

function istLongDate(now = new Date()): string {
  return new Intl.DateTimeFormat('hi-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)
}

function istGreeting(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(now),
  )
  if (hour >= 4 && hour < 12) return 'सुप्रभात'
  if (hour >= 12 && hour < 17) return 'नमस्कार'
  return 'शुभ संध्या'
}

type Tone = 'neutral' | 'attention' | 'urgent' | 'clear'

/**
 * Stroke icons, 24px grid. Inline rather than an icon package: seven glyphs
 * do not justify a dependency in the admin bundle.
 */
const ICONS = {
  report: ['m3 11 18-5v12L3 14v-3z', 'M11.6 16.8a3 3 0 1 1-5.8-1.6'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M12 8v4', 'M12 16h.01'],
  draft: [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
    'M14 2v6h6',
    'M16 13H8',
    'M16 17H8',
  ],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  zap: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  sun: [
    'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M12 2v2',
    'M12 20v2',
    'm4.93 4.93 1.41 1.41',
    'm17.66 17.66 1.41 1.41',
    'M2 12h2',
    'M20 12h2',
    'm6.34 17.66-1.41 1.41',
    'm19.07 4.93-1.41 1.41',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  flash: ['M4 6h16', 'M4 12h16', 'M4 18h10'],
  image: [
    'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z',
    'M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    'm21 15-5-5L5 21',
  ],
  arrow: ['M5 12h14', 'm12 5 7 7-7 7'],
} as const

type IconName = keyof typeof ICONS

function Glyph({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

type Tile = {
  label: string
  hint: string
  href: string
  icon: IconName
  count: number | null
  /** Applied only when count > 0, so a clear desk never looks alarming. */
  tone?: Tone
  /** Tone to use at zero. Defaults to neutral. */
  zeroTone?: Tone
}

/** One-click starts for the things the desk creates most often. */
const ACTIONS: { label: string; href: string; icon: IconName }[] = [
  { label: 'शॉर्ट खबर', href: '/admin/collections/short-news/create', icon: 'flash' },
  { label: 'राशिफल', href: '/admin/collections/horoscope', icon: 'sun' },
  { label: 'मीडिया', href: '/admin/collections/media/create', icon: 'image' },
]

async function safeCount(
  payload: Payload,
  user: TypedUser | null | undefined,
  collection: Parameters<Payload['count']>[0]['collection'],
  where: Where,
): Promise<number | null> {
  try {
    const { totalDocs } = await payload.count({
      collection,
      where,
      user: user ?? undefined,
      overrideAccess: false,
      // Counting under the caller's access rules means a moderator's tile
      // shows the moderator's queue, not the admin's.
    })
    return totalDocs
  } catch {
    return null
  }
}

async function missingHoroscopes(payload: Payload, user: TypedUser | null | undefined, now: Date) {
  const today = istDateKey(now)
  try {
    const { docs } = await payload.find({
      collection: 'horoscope',
      depth: 0,
      pagination: false,
      select: { sign: true, language: true },
      overrideAccess: false,
      user: user ?? undefined,
      where: {
        date: {
          greater_than_equal: `${today}T00:00:00.000Z`,
          less_than_equal: `${today}T23:59:59.999Z`,
        },
        publishAt: { less_than_equal: now.toISOString() },
      },
    })
    return (
      ZODIAC_SIGNS.length * 2 -
      new Set(docs.map(({ sign, language }) => `${sign}:${language}`)).size
    )
  } catch {
    return null
  }
}

async function getProfilePhoto(payload: Payload, user: TypedUser | null | undefined) {
  if (!user) return null
  try {
    const account = await payload.findByID({
      collection: 'cms-users',
      id: user.id,
      select: { profilePicture: true },
      depth: 1,
      user,
      overrideAccess: false,
    })
    const photo = account?.profilePicture
    if (!photo || typeof photo !== 'object' || !photo.url) return null

    // Keep authenticated image requests on the same origin as the dashboard.
    const url = new URL(photo.url, 'http://localhost')
    return `${url.pathname}${url.search}`
  } catch {
    return null
  }
}

export async function BeforeDashboard({
  payload,
  user,
}: {
  payload: Payload
  user?: TypedUser | null
}) {
  const now = new Date()
  const nowIso = now.toISOString()
  const dayAgoIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()

  const [pendingReports, staleAbuse, openAbuse, drafts, scheduled, breakingLive, horoscopeMissing, profilePhoto] =
    await Promise.all([
      safeCount(payload, user, 'public-reports', { status: { equals: 'pending' } }),
      // Filed over 24h ago and still unacknowledged -- the IT Rules clock.
      safeCount(payload, user, 'abuse-reports', {
        and: [{ status: { equals: 'open' } }, { createdAt: { less_than: dayAgoIso } }],
      }),
      safeCount(payload, user, 'abuse-reports', { status: { equals: 'open' } }),
      safeCount(payload, user, 'articles', { _status: { equals: 'draft' } }),
      safeCount(payload, user, 'articles', {
        and: [{ _status: { equals: 'published' } }, { publishedAt: { greater_than: nowIso } }],
      }),
      safeCount(payload, user, 'articles', {
        and: [
          { isBreaking: { equals: true } },
          { _status: { equals: 'published' } },
          { publishedAt: { less_than_equal: nowIso } },
        ],
      }),
      missingHoroscopes(payload, user, now),
      getProfilePhoto(payload, user),
    ])

  const tiles: Tile[] = [
    {
      label: 'पब्लिक रिपोर्ट',
      hint: 'मॉडरेशन के इंतज़ार में',
      href: '/admin/collections/public-reports?where[or][0][and][0][status][equals]=pending',
      icon: 'report',
      count: pendingReports,
      tone: 'attention',
    },
    {
      label: 'शिकायतें',
      hint:
        staleAbuse && staleAbuse > 0
          ? `${staleAbuse} 24 घंटे से लंबित — IT Rules`
          : 'खुली शिकायतें',
      href: '/admin/collections/abuse-reports?where[or][0][and][0][status][equals]=open',
      icon: 'shield',
      count: openAbuse,
      tone: staleAbuse && staleAbuse > 0 ? 'urgent' : 'attention',
    },
    {
      label: 'ड्राफ्ट',
      hint: 'अप्रकाशित लेख',
      href: '/admin/collections/articles?where[or][0][and][0][_status][equals]=draft',
      icon: 'draft',
      count: drafts,
    },
    {
      label: 'शेड्यूल्ड',
      hint: 'भविष्य में प्रकाशित होंगे',
      href: `/admin/collections/articles?sort=publishedAt&where[or][0][and][0][_status][equals]=published&where[or][0][and][1][publishedAt][greater_than]=${encodeURIComponent(nowIso)}`,
      icon: 'clock',
      count: scheduled,
    },
    {
      label: 'ब्रेकिंग लाइव',
      hint: (breakingLive ?? 0) > 6 ? 'बॉक्स भरा — 6 से ज़्यादा' : 'लाल बॉक्स में — 6 लाइन तक',
      href: '/admin/collections/articles?where[or][0][and][0][isBreaking][equals]=true',
      icon: 'zap',
      count: breakingLive,
      // Six is the box's capacity (PRD §6.2). More than that and headlines
      // silently fall off the home page.
      tone: (breakingLive ?? 0) > 6 ? 'attention' : 'neutral',
    },
    {
      label: 'आज का राशिफल',
      hint:
        horoscopeMissing === 0
          ? 'सभी 24 प्रविष्टियाँ प्रकाशित'
          : 'प्रकाशित होना बाकी (12 राशियाँ × 2 भाषाएँ)',
      href: '/admin/collections/horoscope',
      icon: 'sun',
      count: horoscopeMissing,
      tone: 'attention',
      zeroTone: 'clear',
    },
  ]

  const name = user?.name?.trim().split(/\s+/)[0]
  const needsYou = tiles.filter(
    (t) => t.count !== null && t.count > 0 && (t.tone === 'attention' || t.tone === 'urgent'),
  ).length

  return (
    <section className="nd-desk" aria-labelledby="nd-desk-title">
      <header className="nd-desk__head">
        <div className="nd-desk__intro">
          <div className="nd-desk__greeting">
            {user && (
              <Link className="nd-desk__profile" href="/admin/account" aria-label="अपनी प्रोफ़ाइल संपादित करें">
                <span aria-hidden="true">{Array.from(name ?? 'N')[0]?.toLocaleUpperCase()}</span>
                {profilePhoto && <Image src={profilePhoto} alt="" width={56} height={56} unoptimized />}
              </Link>
            )}
            <div>
              <p className="nd-desk__eyebrow">{istLongDate()} · IST</p>
              <h1 className="nd-desk__title" id="nd-desk-title">
                {istGreeting()}
                {name ? `, ${name}` : ''}
              </h1>
            </div>
          </div>
          <p className="nd-desk__sub">
            {needsYou > 0
              ? `आज के डेस्क पर ${needsYou} कतारों को आपकी ज़रूरत है।`
              : tiles.some((t) => t.count === null)
                ? 'कुछ कतारों की गणना उपलब्ध नहीं है। संग्रह खोलकर स्थिति देखें।'
                : 'डेस्क साफ़ है। कोई कतार आपका इंतज़ार नहीं कर रही।'}
          </p>
        </div>

        <div className="nd-desk__actions">
          <Link
            className="nd-action nd-action--primary"
            href="/admin/collections/articles/create"
            prefetch={false}
          >
            <Glyph name="plus" size={16} />
            नया लेख
          </Link>
          {ACTIONS.map((a) => (
            <Link key={a.href} className="nd-action" href={a.href} prefetch={false}>
              <Glyph name={a.icon} size={16} />
              {a.label}
            </Link>
          ))}
        </div>
      </header>

      <div className="nd-desk__queue-heading">
        <h2>आज का कार्य</h2>
        <span>कतार खोलने के लिए चुनें</span>
      </div>
      <div className="nd-desk__grid">
        {tiles.map((t) => {
          const tone: Tone =
            (t.count === null ? undefined : t.count === 0 ? t.zeroTone : t.tone) ?? 'neutral'

          return (
            <Link
              key={t.label}
              href={t.href}
              prefetch={false}
              className={`nd-tile nd-tile--${tone}`}
            >
              <span className="nd-tile__icon">
                <Glyph name={t.icon} />
              </span>
              <span className="nd-tile__copy">
                <span className="nd-tile__label">{t.label}</span>
                <span className="nd-tile__hint">
                  {tone !== 'neutral' && <span className="nd-dot" aria-hidden />}
                  {t.count === null ? 'गणना उपलब्ध नहीं' : t.hint}
                </span>
              </span>
              {/* A failed count reads as a dash, never as a confident zero --
                  "0 pending reports" would be a lie worth acting on. */}
              <span className="nd-tile__value">{t.count === null ? '—' : t.count}</span>
              <span className="nd-tile__go" aria-hidden>
                <Glyph name="arrow" size={16} />
              </span>
            </Link>
          )
        })}
      </div>

      {!user && (
        <p className="nd-desk__note">कुछ गणनाएँ आपकी भूमिका के अनुसार सीमित हो सकती हैं।</p>
      )}

      <h2 className="nd-desk__section">सभी संग्रह</h2>
    </section>
  )
}

export default BeforeDashboard
