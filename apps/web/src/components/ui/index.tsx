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
  lang = 'hi',
}: {
  section?: string | null
  city?: string | null
  publishedAt?: string
  author?: string | null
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

  return (
    <div className="kicker">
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
}: {
  image?: ImageVariants | null
  ratio?: keyof typeof RATIO_CLASS
  sizes?: string
  priority?: boolean
  className?: string
}) {
  // `card-media` carries the hover lift and the hairline inset -- see the
  // cards section of globals.css. It applies to the placeholder too, so an
  // image-less card still reads as the same object.
  const box = `${RATIO_CLASS[ratio]} card-media relative overflow-hidden rounded-md ${className}`

  const src =
    ratio === '4/3'
      ? (image?.w4x3 ?? image?.card ?? image?.url)
      : ratio === '1/1'
        ? (image?.w1x1 ?? image?.thumb ?? image?.url)
        : (image?.w16x9 ?? image?.card ?? image?.url)

  // No image: hold the box open anyway. A card that resizes when an image
  // arrives is the same CLS problem as an ad slot without a height.
  if (!src) return <div className={`${box} imgph`} aria-hidden />

  return (
    <div className={box}>
      <Image
        src={src}
        alt={image?.alt ?? ''}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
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

// ----------------------------------------------------------------- skeleton

/**
 * Loading placeholder.
 *
 * Sized in the same units as the thing it stands in for, so the block does not
 * resize when content lands -- the same reserved-height rule that governs ad
 * slots and the breaking box.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />
}

/** Card-shaped skeleton, matching ArticleCard's 4:3 + three title lines. */
export function ArticleCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-4/3 w-full" />
      <Skeleton className="mt-2.5 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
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
    <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-2)]/40 px-6 py-12 text-center">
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
