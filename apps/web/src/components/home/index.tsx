import Image from 'next/image'
import Link from 'next/link'
import type { ArticleCard as Card, BreakingLine, Cartoon } from '@newsodaya/types'
import { ShareRow } from '@/components/article/ShareRow'
import { ArticleImage, BlockTitle, ChevronBullet, Kicker } from '@/components/ui'
import { localePath, type Lang } from '@/lib/i18n'
import { timeAgo } from '@/lib/format'
import { orderStates, PRIORITY_STATE_COUNT, type StateRef } from '@/lib/geo'

/**
 * Home-screen blocks, in the order the sketch specifies (PRD §6.2):
 * breaking box → ad → lead → card grid → city strip → short news → राशिफल.
 */

/**
 * The red bordered box, as the body of the /breaking page that the ticker
 * opens. Every row links to its published story. With nothing live it is not
 * rendered.
 */
export function BreakingBox({
  items,
  lang,
  className = '',
}: {
  items: BreakingLine[]
  lang: Lang
  className?: string
}) {
  if (items.length === 0) return null

  return (
    <section className={`breakingbox ${className}`} aria-labelledby="breaking-heading">
      <header>
        <h2 id="breaking-heading" className="flex items-center gap-2" lang="en">
          <span className="livedot" aria-hidden />
          Breaking News
        </h2>
        {/* Count, not a bare bullet. It tells the reader whether the box is
            worth scanning before they scan it. */}
        <span className="tabular text-xs opacity-90" lang="en">
          {items.length} live
        </span>
      </header>
      <ol>
        {items.map((item) => (
          <li key={item.id} className="flex gap-1.5 px-3 py-3 text-base leading-snug">
            <ChevronBullet className="text-[var(--breaking)]" />
            <Link
              href={localePath(item.href, lang)}
              className="line-clamp-2 flex-1 hover:text-[var(--breaking)]"
            >
              {item.title}
            </Link>
            <time
              dateTime={item.publishedAt}
              className="shrink-0 text-xs text-[var(--fg-faint)] tabular"
            >
              {timeAgo(item.publishedAt)}
            </time>
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * Full-width hero. `priority` on the image because this is the LCP element.
 *
 * The section label sits ON the photo rather than above the headline. It is
 * the only place on the page where an overlay is worth the contrast risk: the
 * lead is the one story whose "which desk is this from" the reader wants
 * before they have read a word, and putting it inline would add a fourth
 * horizontal band between the image and the headline.
 */
export function LeadStory({ article, lang }: { article: Card; lang: Lang }) {
  const section = article.section?.name_hi

  return (
    <article>
      {/* flex-col so the headline can go first on a phone. Photo-then-
          headline put the words a reader came for below a 215px picture; with
          the chrome above it they started at the bottom edge of the first
          screen. Four of the eight reference sites lead with the headline on
          mobile for the same reason. From md the picture leads again. */}
      <Link href={localePath(article.href, lang)} className="group flex flex-col">
        <div className="leadmedia">
          <ArticleImage
            image={article.heroImage}
            ratio="16/9"
            priority
            sizes="(max-width: 767px) 100vw, (max-width: 1023px) 60vw, 560px"
            label={article.section?.name_hi}
          />
          {/* Section, city and time ON the photo. The lead is the one story
              whose desk and dateline the reader wants before they have read a
              word, and stacking three separate bands between the picture and
              the headline is what made the old hero feel like a card rather
              than a front page. */}
          <div className="leadmeta">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold tracking-[var(--tracking-label)] uppercase">
              {article.format === 'live' && (
                <span className="inline-flex items-center gap-1.5 rounded-xs bg-[var(--breaking)] px-2 py-1 text-white">
                  <span className="livedot" aria-hidden />
                  LIVE
                </span>
              )}
              {section && (
                <span className="rounded-xs bg-[var(--dawn3)] px-2 py-1 text-white">{section}</span>
              )}
              {article.city && (
                <span className="text-white/85">
                  {article.city.name_hi ?? article.city.name_en}
                </span>
              )}
              {article.publishedAt && (
                <time dateTime={article.publishedAt} className="font-medium text-white/70 normal-case tracking-normal">
                  {timeAgo(article.publishedAt, lang)}
                </time>
              )}
            </div>
          </div>
        </div>
        <h2 className="mb-3 font-display text-[1.6rem] leading-[1.18] font-bold tracking-[-0.02em] text-balance group-hover:text-[var(--dawn3)] max-md:order-first sm:text-[2rem] md:mt-3.5 md:mb-0 md:text-[2.4rem] lg:text-[2.1rem] xl:text-[2.6rem]">
          {article.title}
        </h2>
      </Link>
      {article.standfirst && (
        <p className="mt-2.5 line-clamp-3 text-base leading-normal text-[var(--fg-soft)] sm:text-lg">
          {article.standfirst}
        </p>
      )}
      {article.author?.displayName && (
        <p className="mt-2.5 text-xs text-[var(--fg-faint)]">
          <span className="font-semibold text-[var(--fg-soft)]">
            {article.author.displayName}
          </span>
        </p>
      )}
    </article>
  )
}

/**
 * Feed card.
 *
 * 16:9, not 4:3. A grid of squat 4:3 crops reads as a photo gallery; the wider
 * crop is what makes a row of cards scan as news. The headline is clamped to
 * two lines rather than three so every card in a row bottoms out at the same
 * place -- with three, one long Devanagari headline dropped its neighbours'
 * baselines and the row looked broken.
 */
export function ArticleCard({
  article,
  lang,
  ratio = '16/9',
}: {
  article: Card
  lang: Lang
  ratio?: '16/9' | '4/3' | '1/1'
}) {
  return (
    <article className="group">
      <Link href={localePath(article.href, lang)} className="block">
        <ArticleImage
          image={article.heroImage}
          ratio={ratio}
          sizes="(max-width: 767px) 46vw, (max-width: 1023px) 31vw, 250px"
          format={article.format}
          duration={article.videoDuration}
          label={article.section?.name_hi}
        />
        <h3 className="mt-2.5 line-clamp-2 font-display text-[1.0625rem] leading-[1.32] font-bold tracking-[-0.01em] group-hover:text-[var(--dawn3)]">
          {article.title}
        </h3>
      </Link>
      <div className="mt-1.5">
        <Kicker
          section={article.section?.name_hi}
          publishedAt={article.publishedAt}
          lang={lang}
        />
      </div>
    </article>
  )
}

/** A horizontal row card, for list contexts where an image column reads better. */
export function ArticleRow({ article, lang }: { article: Card; lang: Lang }) {
  return (
    <article className="flex gap-3 border-b border-[var(--border)] py-4 last:border-0">
      <div className="w-24 shrink-0 xs:w-28 sm:w-36">
        <Link href={localePath(article.href, lang)}>
          <ArticleImage
            image={article.heroImage}
            ratio="4/3"
            sizes="(max-width: 480px) 112px, 144px"
            format={article.format}
            duration={article.videoDuration}
          />
        </Link>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={localePath(article.href, lang)} className="group">
          <h3 className="line-clamp-2 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn3)] sm:text-lg">
            {article.title}
          </h3>
        </Link>
        {article.standfirst && (
          <p className="mt-1 line-clamp-2 text-sm text-[var(--fg-soft)]">{article.standfirst}</p>
        )}
        <div className="mt-1.5">
          <Kicker
            section={article.section?.name_hi}
            city={article.city?.name_hi ?? article.city?.name_en}
            publishedAt={article.publishedAt}
            lang={lang}
          />
        </div>
      </div>
    </article>
  )
}

/**
 * The headline stack that sits beside the lead story on desktop.
 *
 * This is the oldest layout in newspapers and it is missing here: a hero
 * carries one story, and the four next-most-important ones need somewhere to
 * be that is not "a card the same size as story #11". Thumbnails are 1:1 and
 * small on purpose -- these rows are read as text, and a 16:9 crop each would
 * make the stack taller than the hero it is meant to sit next to.
 */
export function TopStories({
  articles,
  lang,
  title = 'मुख्य खबरें',
}: {
  articles: Card[]
  lang: Lang
  title?: string
}) {
  if (articles.length === 0) return null

  return (
    <section aria-labelledby="topstories-heading">
      <div className="blocktitle mb-1">
        <h2 id="topstories-heading" className="font-display text-lg font-bold">
          {title}
        </h2>
      </div>
      <ul className="storylist">
        {articles.map((a) => (
          <li key={a.id}>
            <Link href={localePath(a.href, lang)} className="group flex items-start gap-3">
              <div className="w-[76px] shrink-0">
                <ArticleImage
                  image={a.heroImage}
                  ratio="1/1"
                  sizes="76px"
                  format={a.format}
                  duration={a.videoDuration}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-3 font-display text-[1.0625rem] leading-[1.34] font-bold group-hover:text-[var(--dawn3)]">
                  {a.title}
                </h3>
                <div className="mt-1.5">
                  <Kicker
                    section={a.section?.name_hi}
                    publishedAt={a.publishedAt}
                    lang={lang}
                  />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * A per-section block: one story with a picture, then three as text.
 *
 * A Hindi news home page that is nothing but uniform card grids gives the
 * reader no way to answer "is there anything from क्राइम today?" without
 * leaving the page. These strips are how every competitor answers it, and the
 * mixed weight inside each block (one lead, three headlines) is what stops
 * the page reading as one undifferentiated wall.
 */
export function SectionStrip({
  title,
  href,
  articles,
  lang,
  variant = 'lead',
}: {
  title: string
  href: string
  articles: Card[]
  lang: Lang
  /**
   * `lead` is one picture story beside a headline list; `cards` is a row of
   * equal picture cards. The home page alternates them, because ten strips in
   * one shape read as the same block ten times and the eye stops separating
   * the sections.
   */
  variant?: 'lead' | 'cards'
}) {
  const [lead, ...rest] = articles
  if (!lead) return null

  // Cards need a full row to look intended; with fewer the lead layout
  // degrades more gracefully.
  if (variant === 'cards' && articles.length >= 3) {
    return (
      <section>
        <BlockTitle title={title} href={href} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3">
          {articles.slice(0, 3).map((a, i) => (
            // The third card would sit alone on a two-column phone row.
            <div key={a.id} className={i === 2 ? 'max-md:hidden' : ''}>
              <ArticleCard article={a} lang={lang} />
            </div>
          ))}
        </div>
      </section>
    )
  }

  const secondary = rest.slice(0, 4)

  // A section with a single story used to render that story's photo at the
  // full width of the main column -- a 700px hero for item #11 on the page,
  // which read as a second lead and threw the whole hierarchy. Alone, it gets
  // the horizontal row treatment instead.
  if (secondary.length === 0) {
    return (
      <section>
        <BlockTitle title={title} href={href} />
        <ArticleRow article={lead} lang={lang} />
      </section>
    )
  }

  return (
    <section>
      <BlockTitle title={title} href={href} />
      <div className="grid gap-x-7 gap-y-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <article className="group">
          <Link href={localePath(lead.href, lang)} className="block">
            <ArticleImage
              image={lead.heroImage}
              ratio="16/9"
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 46vw, 360px"
              format={lead.format}
              duration={lead.videoDuration}
              label={title}
            />
            <h3 className="mt-2.5 line-clamp-3 font-display text-xl leading-[1.3] font-bold tracking-[-0.012em] group-hover:text-[var(--dawn3)]">
              {lead.title}
            </h3>
          </Link>
          {lead.standfirst && (
            <p className="mt-1.5 line-clamp-2 text-sm text-[var(--fg-soft)]">{lead.standfirst}</p>
          )}
          <div className="mt-1.5">
            <Kicker
              city={lead.city?.name_hi ?? lead.city?.name_en}
              publishedAt={lead.publishedAt}
              lang={lang}
            />
          </div>
        </article>

        <ul className="storylist self-start">
          {secondary.map((a) => (
            <li key={a.id}>
              <Link href={localePath(a.href, lang)} className="group">
                <h3 className="line-clamp-2 font-display text-base leading-[1.36] font-bold group-hover:text-[var(--dawn3)]">
                  {a.title}
                </h3>
                <div className="mt-1.5">
                  <Kicker
                    city={a.city?.name_hi ?? a.city?.name_en}
                    publishedAt={a.publishedAt}
                    lang={lang}
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/**
 * संपादक की पसंद, as a ranked list.
 *
 * Deliberately built from `isEditorPick` on the home feed rather than from a
 * "most read" endpoint -- there isn't one, and inventing a popularity ranking
 * out of nothing would be a lie in the shape of a number. The numerals are
 * editorial ordering, and the block is titled so it says exactly that.
 */
export function EditorPicks({ articles, lang }: { articles: Card[]; lang: Lang }) {
  if (articles.length === 0) return null

  return (
    <section className="railbox">
      <BlockTitle title="संपादक की पसंद" />
      <ol className="ranklist">
        {articles.slice(0, 5).map((a, i) => (
          <li key={a.id}>
            <span className="rank" aria-hidden>
              {i + 1}
            </span>
            <Link href={localePath(a.href, lang)} className="group min-w-0 flex-1">
              <h3 className="line-clamp-3 font-display text-base leading-snug font-bold group-hover:text-[var(--dawn3)]">
                {a.title}
              </h3>
              <div className="mt-1">
                <Kicker section={a.section?.name_hi} publishedAt={a.publishedAt} lang={lang} />
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * आपके शहर की खबरें — the block the CityPrompt turns into once a city is set.
 *
 * PRD §6.2 block 5 has always specified both halves of this; only the prompt
 * was ever built, so a reader who chose a city got the local-first promise
 * taken away rather than fulfilled.
 */
export function CityStrip({
  articles,
  cityName,
  href,
  lang,
}: {
  articles: Card[]
  cityName: string
  href: string
  lang: Lang
}) {
  if (articles.length === 0) return null

  return (
    <section>
      <BlockTitle eyebrow="आपके शहर से" title={cityName} href={href} more="सभी खबरें" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {articles.slice(0, 4).map((a) => (
          <ArticleCard key={a.id} article={a} lang={lang} />
        ))}
      </div>
    </section>
  )
}

/**
 * 2 columns on a phone, 3 from tablet up — the sketch's 3×2 grid.
 *
 * It stays at 3 past lg on purpose. This grid lives in the main column, which
 * stops growing once the rail appears, so a fourth column there would only
 * shrink each card; the extra width goes to the rail instead.
 */
export function CardGrid({ articles, lang }: { articles: Card[]; lang: Lang }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3">
      {articles.map((a) => (
        <ArticleCard key={a.id} article={a} lang={lang} />
      ))}
    </div>
  )
}

/**
 * Inline prompt when no city is chosen — the local-first hook (PRD §6.2).
 *
 * It used to be a full-bleed orange gradient panel with a blurred sun behind
 * it, and in a column of news cards that is exactly what a house ad looks
 * like -- readers' eyes skip it. Now it is an editorial invitation: paper
 * surface, a dawn rule down the left edge, the ask in display type.
 */
export function CityPrompt({ lang }: { lang: Lang }) {
  return (
    <Link
      href={localePath('/city', lang)}
      className="group flex items-center gap-4 rounded-md border border-[var(--border)] border-l-[3px] border-l-[var(--dawn3)] bg-[var(--surface)] px-4 py-4 transition-colors hover:border-[var(--dawn2)] hover:border-l-[var(--dawn3)] sm:px-5"
    >
      <span
        aria-hidden
        className="hidden shrink-0 text-[var(--dawn3)] sm:block"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold tracking-[-0.012em]">
          अपना शहर चुनें
        </span>
        <span className="mt-0.5 block text-sm text-[var(--fg-soft)]">
          अपने शहर और ज़िले की खबरें सबसे ऊपर देखें।
        </span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-[var(--dawn3)] group-hover:underline">
        चुनें <span aria-hidden>▸</span>
      </span>
    </Link>
  )
}

/**
 * राज्यवार खबरें — every state, the most-read ones first.
 *
 * The site holds 36 states and 725 districts and showed none of them on the
 * front page; a reader from Bihar had no visible way in. The twelve priority
 * states are chips, the rest sit behind one link, and each chip opens that
 * state's district list.
 */
export function StateBlock({ states, lang }: { states: StateRef[]; lang: Lang }) {
  if (states.length === 0) return null
  const ordered = orderStates(states)
  const top = ordered.slice(0, PRIORITY_STATE_COUNT)
  const restCount = ordered.length - top.length

  return (
    <section>
      <BlockTitle
        eyebrow="अपने राज्य की खबरें"
        title="राज्यवार खबरें"
        href={localePath('/city', lang)}
        more="सभी राज्य"
      />
      <ul className="grid grid-cols-2 gap-2 xs:grid-cols-3 md:grid-cols-4">
        {top.map((s) => (
          <li key={s.slug}>
            <Link
              href={`${localePath('/city', lang)}?state=${s.slug}`}
              className="block rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base font-medium transition-colors hover:border-[var(--dawn2)] hover:text-[var(--dawn3)]"
            >
              {lang === 'en' ? (s.name_en ?? s.name_hi) : (s.name_hi ?? s.name_en)}
            </Link>
          </li>
        ))}
      </ul>
      {restCount > 0 && (
        <p className="mt-3 text-sm text-[var(--fg-soft)]">
          <Link href={localePath('/city', lang)} className="hover:text-[var(--dawn3)] hover:underline">
            और {restCount} राज्य व केंद्र शासित प्रदेश <span aria-hidden>▸</span>
          </Link>
        </p>
      )}
    </section>
  )
}

/**
 * आज का कार्टून, for the rail.
 *
 * The cartoon is shown whole at its own aspect ratio -- cropping one to fit a
 * card slot cuts off the speech bubble, which is the joke. Width and height
 * come from the upload, so the box reserves its height before the image loads.
 */
export function CartoonBox({ cartoon, siteUrl }: { cartoon: Cartoon; siteUrl: string }) {
  const { image } = cartoon
  return (
    <section className="cartoonbox" aria-labelledby="cartoon-heading">
      <header>
        <h2 id="cartoon-heading">
          आज का <span lang="en">AI</span> कार्टून
        </h2>
        <span className="text-xs opacity-80">{timeAgo(cartoon.date)}</span>
      </header>
      <figure className="p-3">
        <Image
          src={image.url}
          alt={image.alt || cartoon.title}
          width={image.width ?? 1080}
          height={image.height ?? 1200}
          sizes="(min-width: 1280px) 336px, (min-width: 1024px) 300px, 100vw"
          className="h-auto w-full rounded-sm border border-[var(--border)]"
          unoptimized={image.url.startsWith('/api/media/')}
        />
        <figcaption className="mt-2.5">
          <b className="block font-display text-base leading-snug">{cartoon.title}</b>
          {cartoon.caption && (
            <span className="mt-0.5 block text-sm text-[var(--fg-soft)]">{cartoon.caption}</span>
          )}
          {image.credit && (
            <span className="mt-1 block text-[11px] text-[var(--fg-faint)]">
              कार्टून: {image.credit}
            </span>
          )}
        </figcaption>
      </figure>
      <div className="border-t border-[var(--border)] px-3 py-2.5">
        <span className="mb-2 block text-sm font-semibold">शेयर करें</span>
        <ShareRow url={`${siteUrl}${image.url}`} title={cartoon.title} compact />
      </div>
    </section>
  )
}
