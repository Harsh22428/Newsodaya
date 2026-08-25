import type { Payload } from 'payload'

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

/** IST is the newsroom's clock; the server's timezone is not. */
function istDateKey(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

function istLongDate(now = new Date()): string {
  return new Intl.DateTimeFormat('hi-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)
}

type Tone = 'neutral' | 'attention' | 'urgent' | 'clear'

type Tile = {
  label: string
  hint: string
  href: string
  count: number | null
  /** Applied only when count > 0, so a clear desk never looks alarming. */
  tone?: Tone
  /** Tone to use at zero. Defaults to neutral. */
  zeroTone?: Tone
}

async function safeCount(
  payload: Payload,
  collection: Parameters<Payload['count']>[0]['collection'],
  where: Record<string, unknown>,
): Promise<number | null> {
  try {
    const { totalDocs } = await payload.count({
      collection,
      where: where as never,
      overrideAccess: false,
      // Counting under the caller's access rules means a moderator's tile
      // shows the moderator's queue, not the admin's.
    })
    return totalDocs
  } catch {
    return null
  }
}

export async function BeforeDashboard({ payload, user }: { payload: Payload; user?: unknown }) {
  const today = istDateKey()
  const nowIso = new Date().toISOString()
  const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

  const [pendingReports, staleAbuse, openAbuse, drafts, scheduled, breakingLive, horoscopeToday] =
    await Promise.all([
      safeCount(payload, 'public-reports', { status: { equals: 'pending' } }),
      // Filed over 24h ago and still unacknowledged -- the IT Rules clock.
      safeCount(payload, 'abuse-reports', {
        and: [{ status: { equals: 'open' } }, { createdAt: { less_than: dayAgoIso } }],
      }),
      safeCount(payload, 'abuse-reports', { status: { equals: 'open' } }),
      safeCount(payload, 'articles', { _status: { equals: 'draft' } }),
      safeCount(payload, 'articles', {
        and: [{ _status: { equals: 'published' } }, { publishedAt: { greater_than: nowIso } }],
      }),
      safeCount(payload, 'articles', {
        and: [
          { isBreaking: { equals: true } },
          { _status: { equals: 'published' } },
          { publishedAt: { less_than_equal: nowIso } },
        ],
      }),
      safeCount(payload, 'horoscope', { date: { equals: today } }),
    ])

  // 12 signs × 2 languages. Anything short of that and the राशिफल page has
  // holes in it, which is the one vertical readers notice missing daily.
  const horoscopeMissing = horoscopeToday === null ? null : Math.max(0, 24 - horoscopeToday)

  const tiles: Tile[] = [
    {
      label: 'पब्लिक रिपोर्ट',
      hint: 'मॉडरेशन के इंतज़ार में',
      href: '/admin/collections/public-reports?where[or][0][and][0][status][equals]=pending',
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
      count: openAbuse,
      tone: staleAbuse && staleAbuse > 0 ? 'urgent' : 'attention',
    },
    {
      label: 'ड्राफ्ट',
      hint: 'अप्रकाशित लेख',
      href: '/admin/collections/articles?where[or][0][and][0][_status][equals]=draft',
      count: drafts,
    },
    {
      label: 'शेड्यूल्ड',
      hint: 'भविष्य में प्रकाशित होंगे',
      href: '/admin/collections/articles?sort=-publishedAt',
      count: scheduled,
    },
    {
      label: 'ब्रेकिंग लाइव',
      hint: 'लाल बॉक्स में — 6 लाइन तक',
      href: '/admin/collections/articles?where[or][0][and][0][isBreaking][equals]=true',
      count: breakingLive,
      // Six is the box's capacity (PRD §6.2). More than that and headlines
      // silently fall off the home page.
      tone: (breakingLive ?? 0) > 6 ? 'attention' : 'neutral',
    },
    {
      label: 'आज का राशिफल',
      hint: horoscopeMissing === 0 ? 'सभी 24 प्रविष्टियाँ तैयार' : '12 राशि × 2 भाषा बाकी',
      href: '/admin/collections/horoscope?sort=-date',
      count: horoscopeMissing,
      tone: 'attention',
      zeroTone: 'clear',
    },
  ]

  return (
    <section className="nd-desk" aria-labelledby="nd-desk-title">
      <div className="nd-desk__head">
        <div>
          <h2 className="nd-desk__title" id="nd-desk-title">
            आज का डेस्क
          </h2>
          <p className="nd-desk__sub">जिन पर अभी कार्रवाई चाहिए — क्लिक करते ही वही सूची खुलेगी।</p>
        </div>
        <span className="nd-desk__date">{istLongDate()} · IST</span>
      </div>

      <div className="nd-desk__grid">
        {tiles.map((t) => {
          const tone: Tone =
            t.count === null || t.count === 0 ? (t.zeroTone ?? 'neutral') : (t.tone ?? 'neutral')

          return (
            <a
              key={t.label}
              href={t.href}
              className={tone === 'neutral' ? 'nd-tile' : `nd-tile nd-tile--${tone}`}
            >
              <span className="nd-tile__label">
                {tone !== 'neutral' && <span className="nd-dot" aria-hidden />}
                {t.label}
              </span>
              {/* A failed count reads as a dash, never as a confident zero --
                  "0 pending reports" would be a lie worth acting on. */}
              <span className="nd-tile__value">{t.count === null ? '—' : t.count}</span>
              <span className="nd-tile__hint">{t.count === null ? 'गणना उपलब्ध नहीं' : t.hint}</span>
            </a>
          )
        })}
      </div>

      {!user && (
        <p className="nd-desk__note">
          कुछ गणनाएँ आपकी भूमिका के अनुसार सीमित हो सकती हैं।
        </p>
      )}
    </section>
  )
}

export default BeforeDashboard
