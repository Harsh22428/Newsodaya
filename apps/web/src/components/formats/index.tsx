import Link from 'next/link'
import type {
  AppConfig,
  ArticleCard as Card,
  GalleryItem,
  LiveUpdate,
  Weather,
  WebStoryCard,
} from '@newsodaya/types'
import { ArticleImage, BlockTitle } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'
import { formatDate, formatTime } from '@/lib/format'

/**
 * Blocks for the story formats and the home-page modules that came out of
 * docs/ui-review: highlights, live timeline, gallery, video and web-story
 * rows, the rates strip, the election board, follow buttons.
 *
 * All server components. The handful that need the browser (video player,
 * listen, quiz, search box, push prompt) live beside this file.
 */

// ------------------------------------------------------------- मुख्य बातें

/**
 * Editor-approved points above the story. Five of the eight reference sites
 * have a version of this; it is what a reader on a 2G connection gets if they
 * read nothing else.
 */
export function Highlights({ points }: { points: string[] }) {
  if (points.length === 0) return null
  return (
    <aside className="highlights" aria-labelledby="highlights-heading">
      <h2 id="highlights-heading">मुख्य बातें</h2>
      <ul>
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    </aside>
  )
}

// ------------------------------------------------------------ live timeline

export function LiveTimeline({ updates, lang }: { updates: LiveUpdate[]; lang: Lang }) {
  const latest = updates[0]
  if (!latest) return null
  return (
    <section className="mt-8" aria-labelledby="live-heading">
      <div className="mb-4 flex items-center justify-between gap-3 border-b-2 border-[var(--breaking)] pb-2">
        <h2
          id="live-heading"
          className="flex items-center gap-2 font-display text-xl font-bold text-[var(--breaking)]"
        >
          <span className="livedot" aria-hidden />
          लाइव अपडेट
        </h2>
        <span className="text-sm text-[var(--fg-soft)]">
          {lang === 'en' ? 'Last updated' : 'आख़िरी अपडेट'}{' '}
          <time dateTime={latest.at}>
            {formatDate(latest.at, lang)} · {formatTime(latest.at, lang)}
          </time>
        </span>
      </div>
      <ol className="timeline">
        {updates.map((u) => (
          <li key={u.id} id={`u-${u.id}`}>
            <time dateTime={u.at}>
              {formatTime(u.at, lang)}
              <span>{formatDate(u.at, lang).replace(/ \d{4}$/, '')}</span>
            </time>
            <div className="min-w-0">
              {u.title && <h3 className="font-display text-lg leading-snug font-bold">{u.title}</h3>}
              <p className="mt-1 text-base leading-body whitespace-pre-line">{u.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

// ------------------------------------------------------------------ gallery

/**
 * A photo story, as a column of full-width pictures with captions.
 *
 * Not a carousel. On a phone a vertical run of pictures is the gesture the
 * reader is already making, every picture is in the HTML for image search,
 * and nothing depends on JavaScript.
 */
export function Gallery({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="mt-8 space-y-7" aria-label="फोटो गैलरी">
      {items.map((g, i) => (
        <figure key={i}>
          <ArticleImage image={g.image} ratio="16/9" sizes="(max-width: 800px) 100vw, 760px" />
          <figcaption className="mt-2 flex gap-3 text-base leading-normal">
            <span className="shrink-0 font-display font-bold text-[var(--dawn3)] tabular-nums">
              {i + 1}/{items.length}
            </span>
            <span>
              {g.caption}
              {g.image.credit && (
                <span className="block text-xs text-[var(--fg-faint)]">{g.image.credit}</span>
              )}
            </span>
          </figcaption>
        </figure>
      ))}
    </section>
  )
}

// ------------------------------------------------------------ follow buttons

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  whatsapp: (
    <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Zm-3 4.8c.2 0 .4 0 .6.4l.8 1.9c.1.2 0 .4-.1.6l-.6.8c.6 1.2 1.6 2.200 2.900 2.800l.7-.9c.2-.2.4-.2.6-.1l1.800.900c.3.1.4.3.3.6-.2 1-1 1.700-2 1.700-3.300 0-6.700-3.400-6.700-6.700 0-1 .7-1.800 1.700-2Z" />
  ),
  google: (
    <path d="M12 4a8 8 0 1 0 7.800 9.700H12v-3h10.800A11 11 0 1 1 12 1c3 0 5.600 1.100 7.600 3l-2.200 2.100A7.800 7.800 0 0 0 12 4Z" />
  ),
  facebook: (
    <path d="M13.500 21v-7.500H16l.4-3h-2.900V8.600c0-.9.300-1.500 1.600-1.500h1.500V4.400C16.300 4.300 15.400 4.200 14.400 4.200c-2.200 0-3.700 1.300-3.700 3.800v2.500H8.200v3h2.500V21h2.800Z" />
  ),
  x: <path d="M4 4h4.300l4 5.600L17 4h2.600l-6.100 7.200L20 20h-4.300l-4.300-6-5 6H3.800l6.400-7.600L4 4Z" />,
  instagram: (
    <path d="M12 7.300a4.700 4.700 0 1 0 0 9.400 4.700 4.700 0 0 0 0-9.400Zm0 7.700a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.900a1.100 1.100 0 1 1-2.200 0 1.100 1.100 0 0 1 2.200 0ZM16.200 3H7.800A4.800 4.800 0 0 0 3 7.800v8.400A4.800 4.800 0 0 0 7.800 21h8.400a4.800 4.800 0 0 0 4.800-4.800V7.800A4.800 4.800 0 0 0 16.200 3Zm3.100 13.200a3.100 3.100 0 0 1-3.100 3.100H7.800a3.100 3.100 0 0 1-3.100-3.100V7.800a3.100 3.100 0 0 1 3.100-3.100h8.400a3.100 3.100 0 0 1 3.100 3.100v8.400Z" />
  ),
  youtube: (
    <path d="M21.600 7.700a2.600 2.600 0 0 0-1.800-1.900C18.200 5.400 12 5.400 12 5.400s-6.200 0-7.800.4A2.600 2.600 0 0 0 2.400 7.700C2 9.300 2 12 2 12s0 2.700.4 4.300c.200.900.900 1.600 1.800 1.900 1.600.400 7.800.400 7.800.400s6.200 0 7.800-.400a2.600 2.600 0 0 0 1.800-1.900c.4-1.600.4-4.300.4-4.300s0-2.700-.4-4.300ZM10 15.200V8.800l5.400 3.200-5.400 3.200Z" />
  ),
}

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      {SOCIAL_ICONS[name]}
    </svg>
  )
}

/**
 * "Follow us" under a story. WhatsApp first: a channel follow is the one
 * subscription that survives a reader never opening a browser again. Renders
 * nothing until the desk has entered the links in the CMS.
 */
export function FollowRow({ social }: { social: AppConfig['social'] }) {
  const wa = social?.whatsappChannelUrl
  const gn = social?.googleNewsUrl
  if (!wa && !gn) return null
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 rounded-md bg-[var(--surface2)] px-4 py-3">
      <span className="mr-1 text-sm font-semibold">खबरें सबसे पहले पाएँ</span>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa px-3 py-2 text-sm">
          <Icon name="whatsapp" size={16} />
          WhatsApp चैनल से जुड़ें
        </a>
      )}
      {gn && (
        <a href={gn} target="_blank" rel="noopener noreferrer" className="btn btn-ghost bg-[var(--surface)] px-3 py-2 text-sm">
          <Icon name="google" size={15} />
          Google पर फ़ॉलो करें
        </a>
      )}
    </div>
  )
}

/** Footer links with defaults for Newsodaya's official profiles. */
export function SocialLinks({ social }: { social: AppConfig['social'] }) {
  const links = [
    ['whatsapp', social?.whatsappChannelUrl, 'WhatsApp चैनल'],
    [
      'facebook',
      social?.facebookUrl?.trim() || 'https://www.facebook.com/share/1FP556hrtB/',
      'Facebook',
    ],
    ['x', social?.xUrl?.trim() || 'https://x.com/Newsodaya', 'X'],
    [
      'instagram',
      social?.instagramUrl?.trim() ||
        'https://www.instagram.com/newsodaya?utm_source=qr&lqvp=MXh3d2tubnp0dDQxaQ==',
      'Instagram',
    ],
    ['youtube', social?.youtubeUrl, 'YouTube'],
    ['google', social?.googleNewsUrl, 'Google News'],
  ].filter((l): l is [string, string, string] => Boolean(l[1]))
  return (
    <ul className="flex flex-wrap gap-1">
      {links.map(([name, href, label]) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="iconbtn border border-[var(--border)] bg-[var(--surface)]"
          >
            <Icon name={name} />
          </a>
        </li>
      ))}
    </ul>
  )
}

// --------------------------------------------------------------- next story

export function NextStory({ article, lang }: { article: Card; lang: Lang }) {
  return (
    <Link
      href={localePath(article.href, lang)}
      className="group mt-10 flex items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:border-[var(--dawn2)] sm:p-4"
    >
      <div className="w-28 shrink-0 sm:w-40">
        <ArticleImage
          image={article.heroImage}
          ratio="16/9"
          sizes="160px"
          format={article.format}
          duration={article.videoDuration}
        />
      </div>
      <span className="min-w-0 flex-1">
        <span className="text-xs font-bold text-[var(--dawn3)]">
          अगली खबर <span aria-hidden>▸</span>
        </span>
        <span className="mt-1 line-clamp-3 block font-display text-lg leading-snug font-bold group-hover:text-[var(--dawn3)]">
          {article.title}
        </span>
      </span>
    </Link>
  )
}

// ------------------------------------------------------------ election board

/**
 * The counting-day board. A stacked bar against the majority mark, then the
 * numbers. Only exists while the desk has it switched on.
 */
export function ElectionBoard({
  election,
  lang,
}: {
  election: NonNullable<AppConfig['election']>
  lang: Lang
}) {
  const parties = election.parties.map((p) => ({ ...p, total: p.won + p.leading }))
  const counted = parties.reduce((n, p) => n + p.total, 0)
  const scale = Math.max(election.totalSeats ?? 0, counted, 1)
  const majorityPct = election.majority ? (election.majority / scale) * 100 : null

  const body = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-xl font-bold tracking-[-0.012em]">{election.title}</h2>
        <span className="text-sm text-[var(--fg-soft)]">
          {election.totalSeats ? `${counted}/${election.totalSeats} सीटों के रुझान` : `${counted} सीटें`}
          {election.majority ? ` · बहुमत ${election.majority}` : ''}
        </span>
      </div>

      <div className="relative mt-3 pt-3">
        <div className="flex h-4 overflow-hidden rounded-xs bg-[var(--surface2)]" role="img" aria-label="दलवार सीटें">
          {parties.map((p) => (
            <span
              key={p.name}
              style={{ width: `${(p.total / scale) * 100}%`, background: p.color ?? 'var(--fg-faint)' }}
            />
          ))}
        </div>
        {majorityPct !== null && majorityPct <= 100 && (
          <span
            aria-hidden
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--fg)]"
            style={{ left: `${majorityPct}%` }}
          />
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
        {parties.map((p) => (
          <div key={p.name} className="min-w-0">
            <dt className="flex items-center gap-1.5 text-sm text-[var(--fg-soft)]">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ background: p.color ?? 'var(--fg-faint)' }}
              />
              <span className="truncate">{p.name}</span>
            </dt>
            <dd className="font-display text-2xl leading-tight font-bold tabular-nums">
              {p.total}
              <span className="ml-1.5 font-body text-xs font-normal text-[var(--fg-faint)]">
                जीते {p.won} · आगे {p.leading}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {election.note && <p className="mt-3 text-xs text-[var(--fg-faint)]">{election.note}</p>}
    </>
  )

  const cls = 'railbox block border-t-[3px] border-t-[var(--breaking)]'
  return election.link ? (
    <Link href={localePath(election.link, lang)} className={`${cls} transition-colors hover:border-[var(--dawn2)]`}>
      {body}
    </Link>
  ) : (
    <section className={cls}>{body}</section>
  )
}

// --------------------------------------------------------------- rates strip

/** WMO weather codes, folded down to what fits beside a temperature. */
const weatherLabel = (code: number): string =>
  code === 0
    ? 'साफ़'
    : code <= 2
      ? 'आंशिक बादल'
      : code === 3
        ? 'बादल'
        : code <= 48
          ? 'कोहरा'
          : code <= 67
            ? 'बारिश'
            : code <= 77
              ? 'बर्फ़बारी'
              : code <= 82
                ? 'बौछारें'
                : 'आँधी-बारिश'

const rupee = (n: number) =>
  `₹${n.toLocaleString('en-IN', { maximumFractionDigits: n < 1000 ? 2 : 0 })}`

/**
 * आज के भाव — weather for the reader's city, then the desk's daily rates.
 *
 * Local utility, not a finance terminal: the four figures a household checks,
 * and what the nearest mandi paid. One scrolling row so it costs 44px.
 */
export function RatesStrip({
  rates,
  weather,
}: {
  rates: AppConfig['rates']
  weather: Weather | null
}) {
  const cells: { k: string; v: string; sub?: string }[] = []
  if (weather) {
    cells.push({
      k: weather.city,
      v: `${weather.tempC}°C`,
      sub:
        weatherLabel(weather.code) +
        (weather.minC != null && weather.maxC != null ? ` · ${weather.minC}°/${weather.maxC}°` : ''),
    })
  }
  if (rates?.gold) cells.push({ k: 'सोना', v: rupee(rates.gold), sub: '10 ग्राम' })
  if (rates?.silver) cells.push({ k: 'चाँदी', v: rupee(rates.silver), sub: 'किलो' })
  if (rates?.petrol) cells.push({ k: 'पेट्रोल', v: rupee(rates.petrol), sub: 'लीटर' })
  if (rates?.diesel) cells.push({ k: 'डीज़ल', v: rupee(rates.diesel), sub: 'लीटर' })
  if (cells.length === 0) return null

  return (
    <section aria-label="आज के भाव और मौसम" className="ratesstrip">
      <h2>
        आज के भाव
        {rates?.city && <span>{rates.city}</span>}
      </h2>
      <ul className="hscroll">
        {cells.map((c) => (
          <li key={c.k}>
            <span className="k">{c.k}</span>
            <b>{c.v}</b>
            {c.sub && <span className="sub">{c.sub}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------------------------------------------------------------- video row

/**
 * वीडियो on the home page: a dark band, one large player-shaped card and a
 * column of smaller ones. Dark because it has to read as a different kind of
 * thing from the text strips above and below it.
 */
export function VideoBlock({ videos, lang }: { videos: Card[]; lang: Lang }) {
  const [lead, ...rest] = videos
  if (!lead) return null
  return (
    <section className="videoband">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">वीडियो</h2>
        <Link href={localePath('/video', lang)} className="text-sm font-medium text-[var(--dawn1)] hover:underline">
          सभी वीडियो <span aria-hidden>▸</span>
        </Link>
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Link href={localePath(lead.href, lang)} className="group block">
          <ArticleImage
            image={lead.heroImage}
            ratio="16/9"
            sizes="(max-width: 767px) 100vw, 480px"
            format="video"
            duration={lead.videoDuration}
          />
          <h3 className="mt-2.5 line-clamp-2 font-display text-xl leading-snug font-bold group-hover:text-[var(--dawn1)]">
            {lead.title}
          </h3>
        </Link>
        <ul className="space-y-4">
          {rest.slice(0, 3).map((v) => (
            <li key={v.id}>
              <Link href={localePath(v.href, lang)} className="group flex gap-3">
                <div className="w-32 shrink-0">
                  <ArticleImage
                    image={v.heroImage}
                    ratio="16/9"
                    sizes="128px"
                    format="video"
                    duration={v.videoDuration}
                  />
                </div>
                <h3 className="line-clamp-3 min-w-0 flex-1 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn1)]">
                  {v.title}
                </h3>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ------------------------------------------------------------ web-story row

export function WebStoryCardLink({ story, lang }: { story: WebStoryCard; lang: Lang }) {
  return (
    <Link href={localePath(`/web-stories/${story.slug}`, lang)} className="storycard group">
      <ArticleImage image={story.cover} ratio="4/3" sizes="(max-width: 767px) 44vw, 200px" className="storycard-media !aspect-[9/14] !rounded-none" />
      <span className="storycard-text">
        <span className="line-clamp-3 font-display text-base leading-snug font-bold">{story.title}</span>
        <span className="mt-1 block text-xs opacity-80">{story.slideCount} स्लाइड</span>
      </span>
    </Link>
  )
}

export function WebStoriesRow({ stories, lang }: { stories: WebStoryCard[]; lang: Lang }) {
  if (stories.length === 0) return null
  return (
    <section>
      <BlockTitle title="वेब स्टोरीज़" href={localePath('/web-stories', lang)} />
      <ul className="hscroll wrap-bleed">
        {stories.map((s) => (
          <li key={s.id} className="w-[44%] max-w-[200px]">
            <WebStoryCardLink story={s} lang={lang} />
          </li>
        ))}
      </ul>
    </section>
  )
}
