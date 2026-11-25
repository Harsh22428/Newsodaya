import Link from 'next/link'
import Image from 'next/image'
import type { ImageVariants } from '@newsodaya/types'
import { timeAgo } from '@/lib/format'

/**
 * UI primitives, ported from design/newsodaya-ui.html.
 *
 * Sizes here are PRODUCTION scale, not the deck's. The mock draws a 340px
 * phone standing in for a 390px device and uses 11-13px type throughout;
 * shipping that would put Devanagari body text below the 16px floor in PRD §8.
 */

// ------------------------------------------------------------------- button

type ButtonVariant = 'primary' | 'ghost' | 'whatsapp'

const BTN_VARIANT: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  ghost: 'btn-ghost',
  whatsapp: 'btn-wa',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
}) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-sm' : size === 'lg' ? 'px-6 py-3.5' : 'px-4 py-2.5'
  return <button className={`btn ${BTN_VARIANT[variant]} ${pad} ${className}`} {...props} />
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg' }) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-sm' : size === 'lg' ? 'px-6 py-3.5' : 'px-4 py-2.5'
  return <Link className={`btn ${BTN_VARIANT[variant]} ${pad} ${className}`} {...props} />
}

// -------------------------------------------------------------------- chips

export function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="chip">
      {children}
    </Link>
  )
}

// ------------------------------------------------------------------- kicker

export function Kicker({
  section,
  city,
  publishedAt,
  author,
  className = '',
  lang = 'hi',
}: {
  section?: string | null
  city?: string | null
  publishedAt?: string
  author?: string | null
  className?: string
  lang?: 'hi' | 'en'
}) {
  const parts: React.ReactNode[] = []
  if (section) parts.push(<b key="s">{section}</b>)
  if (city) parts.push(<span key="c">{city}</span>)
  if (author) parts.push(<span key="a">{author}</span>)
  if (publishedAt)
    parts.push(
      <time key="t" dateTime={publishedAt}>
        {timeAgo(publishedAt, lang)}
      </time>,
    )

  if (parts.length === 0) return null

  return (
    <div className={`kicker ${className}`}>
      {parts.map((p, i) => (
        <span key={i} className="contents">
          {i > 0 && <span aria-hidden>·</span>}
          {p}
        </span>
      ))}
    </div>
  )
}

// -------------------------------------------------------------- block title

export function BlockTitle({
  title,
  href,
  more = 'और भी',
  eyebrow,
}: {
  title: string
  href?: string
  more?: string
  /** Optional uppercase label above the title, e.g. "आपके शहर से". */
  eyebrow?: string
}) {
  return (
    <div className="mb-4">
      {eyebrow && (
        <p className="mb-1 text-xs font-bold tracking-[var(--tracking-label)] text-[var(--dawn3)] uppercase">
          {eyebrow}
        </p>
      )}
      <div className="blocktitle">
        <h2 className="font-display text-xl font-bold tracking-[-0.015em]">{title}</h2>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-sm font-medium text-[var(--dawn3)] hover:underline"
          >
            {more} <span aria-hidden>▸</span>
          </Link>
        )}
      </div>
    </div>
  )
}

// -------------------------------------------------------------------- media

const RATIO_CLASS = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-4/3',
  '1/1': 'aspect-square',
} as const

/**
 * What a card says about how its story is told, set on the picture.
 *
 * A reader decides whether to tap a video differently from a text story --
 * data, sound, time -- and "LIVE" is the one label that says a story is still
 * moving. All eight reference sites mark these on the thumbnail.
 */
export function FormatBadge({
  format,
  duration,
  size = 'md',
}: {
  format?: string | null
  duration?: string | null
  size?: 'sm' | 'md'
}) {
  if (!format || format === 'standard') return null
  const base =
    size === 'sm'
      ? 'left-1 bottom-1 gap-1 px-1.5 py-0.5 text-[10px]'
      : 'left-2 bottom-2 gap-1.5 px-2 py-1 text-xs'
  const cls = `pointer-events-none absolute z-[1] inline-flex items-center rounded-xs font-bold text-white ${base}`

  if (format === 'live') {
    return (
      <span className={`${cls} bg-[var(--breaking)]`}>
        <span className="livedot" aria-hidden />
        LIVE
      </span>
    )
  }
  if (format === 'video') {
    return (
      <span className={`${cls} bg-black/75`}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden focusable="false">
          <path d="M1.5 0.8v8.4L9 5 1.5 0.8Z" fill="currentColor" />
        </svg>
        {duration ?? 'वीडियो'}
      </span>
    )
  }
  if (format === 'photo') {
    return (
      <span className={`${cls} bg-black/75`}>
        <svg width="12" height="11" viewBox="0 0 12 11" fill="none" aria-hidden focusable="false">
          <rect x="0.7" y="2.2" width="10.6" height="8.1" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="6" cy="6.3" r="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M4 2.2 4.8.7h2.4L8 2.2" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        फोटो
      </span>
    )
  }
  return null
}

/**
 * Article image with the right derivative per aspect ratio.
 *
 * The CMS generates 16:9, 4:3 and 1:1 crops at upload precisely so the layout
 * can ask for the shape it needs instead of letting the browser letterbox one
 * source (ARCHITECTURE.md §8).
 */
export function ArticleImage({
  image,
  ratio = '16/9',
  sizes = '(max-width: 720px) 100vw, 640px',
  priority = false,
  className = '',
  format,
  duration,
  label,
}: {
  image?: ImageVariants | null
  ratio?: keyof typeof RATIO_CLASS
  sizes?: string
  priority?: boolean
  className?: string
  /** Article format, for the badge on the picture. */
  format?: string | null
  duration?: string | null
  /** Section name, shown on the branded card when there is no photograph. */
  label?: string | null
}) {
  // `card-media` carries the hover lift and the hairline inset -- see the
  // cards section of globals.css. It applies to the placeholder too, so an
  // image-less card still reads as the same object.
  const box = `${RATIO_CLASS[ratio]} card-media relative overflow-hidden rounded-md ${className}`
  const small = ratio === '1/1'

  const src =
    ratio === '4/3'
      ? (image?.w4x3 ?? image?.card ?? image?.url)
      : ratio === '1/1'
        ? (image?.w1x1 ?? image?.thumb ?? image?.url)
        : (image?.w16x9 ?? image?.card ?? image?.url)

  // No image: hold the box open anyway, and make it a branded card rather
  // than an empty gradient. A story without a photograph should look like a
  // decision -- the masthead mark and the desk it came from -- not like an
  // image that failed to load.
  if (!src) {
    return (
      <div className={`${box} imgph grid place-items-center`} aria-hidden>
        <span className="flex flex-col items-center gap-1.5 text-[var(--dawn3)] opacity-80">
          <svg width={small ? 22 : 34} height={small ? 22 : 34} viewBox="0 0 32 32" fill="none">
            <path d="M6 23a10 10 0 0 1 20 0Z" fill="currentColor" />
            <path
              d="M16 4v5M5.4 9.4l3.5 3.5M26.6 9.4l-3.5 3.5M2 27h28"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          {label && !small && (
            <span className="font-display text-sm font-bold text-[var(--fg-soft)]">{label}</span>
          )}
        </span>
        <FormatBadge format={format} duration={duration} size={small ? 'sm' : 'md'} />
      </div>
    )
  }

  return (
    <div className={box}>
      <Image
        src={src}
        alt={image?.alt ?? ''}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        // Local-disk media is proxied from the CMS, which has already cut
        // every crop to size as webp. Sending it through the optimiser again
        // would fetch from a private address, which next/image refuses.
        unoptimized={src.startsWith('/api/media/')}
      />
      <FormatBadge format={format} duration={duration} size={small ? 'sm' : 'md'} />
    </div>
  )
}

// ------------------------------------------------------------------ statuses

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    approved: ['status-live', 'प्रकाशित'],
    pending: ['status-queue', 'समीक्षा में'],
    rejected: ['status-rejected', 'अस्वीकृत'],
    archived: ['status-queue', 'संग्रहित'],
  }
  const [cls, label] = map[status] ?? ['status-queue', status]
  return <span className={`status ${cls}`}>{label}</span>
}

export function EditorialBadge() {
  return <span className="badge-ed">संपादकीय</span>
}

// ------------------------------------------------------------------ divider

export function DividerOr({ label = 'या' }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-sm text-[var(--fg-faint)]">
      <span className="h-px flex-1 bg-[var(--border)]" />
      {label}
      <span className="h-px flex-1 bg-[var(--border)]" />
    </div>
  )
}

// -------------------------------------------------------------------- field

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="field mb-4 block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-[var(--fg-faint)]">{hint}</span>}
      {error && (
        <span className="mt-1 block text-xs text-[var(--breaking)]" role="alert">
          {error}
        </span>
      )}
    </label>
  )
}

// ------------------------------------------------------------------- avatar

export function Avatar({ src, name, size = 32 }: { src?: string | null; name: string; size?: number }) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
      />
    )
  }
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-linear-[140deg,#6a5c8a,#c98a4a] font-display text-white"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {name.trim().charAt(0)}
    </span>
  )
}

// ---------------------------------------------------------- chevron bullet

/**
 * The arrow in front of headline lists (breaking box, short news), as ABP
 * Live's lists use. Drawn, not a ▸ glyph, so it looks the same on every
 * Android font. 1lh tall, so it centres on the first line of the parent's
 * text however the item wraps; colour comes from `className`.
 */
export function ChevronBullet({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 14 20"
      className={`h-[1lh] w-[0.85em] shrink-0 ${className}`}
    >
      <path
        d="m5 6 4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// --------------------------------------------------------------- empty state

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string
  hint?: string
  /** A way forward. An empty state with no exit is a dead end. */
  action?: { href: string; label: string }
}) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface2)]/40 px-6 py-12 text-center">
      <p className="font-display text-lg">{title}</p>
      {hint && <p className="mt-2 text-sm text-[var(--fg-soft)]">{hint}</p>}
      {action && (
        <LinkButton href={action.href} size="sm" className="mt-4">
          {action.label}
        </LinkButton>
      )}
    </div>
  )
}
