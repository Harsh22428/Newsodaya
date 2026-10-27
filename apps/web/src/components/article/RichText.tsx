import Link from 'next/link'
import { AdSlot } from '@/components/ads/AdSlot'

/**
 * Renders Payload's Lexical JSON to HTML, on the server.
 *
 * Server-side is the whole point: the article body has to be in the HTML the
 * crawler receives, not assembled by client JS afterwards. Shipping a Lexical
 * renderer to the browser would also blow the 120KB article JS budget in
 * PRD §8 on its own.
 *
 * Ads are injected by paragraph position (after ¶2 and ¶6, per PRD §6.3)
 * rather than by pixel offset, so they land between paragraphs and never
 * mid-sentence.
 */

interface LexicalNode {
  type: string
  version?: number
  children?: LexicalNode[]
  text?: string
  format?: number | string
  tag?: string
  listType?: string
  url?: string
  fields?: { url?: string; newTab?: boolean; linkType?: string }
  [key: string]: unknown
}

// Lexical encodes inline styles as a bitmask on `format`.
const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_STRIKETHROUGH = 1 << 2
const FORMAT_UNDERLINE = 1 << 3
const FORMAT_CODE = 1 << 4
const FORMAT_SUBSCRIPT = 1 << 5
const FORMAT_SUPERSCRIPT = 1 << 6

function renderText(node: LexicalNode, key: React.Key): React.ReactNode {
  let out: React.ReactNode = node.text ?? ''
  const f = typeof node.format === 'number' ? node.format : 0

  if (f & FORMAT_CODE) out = <code className="rounded bg-[var(--surface2)] px-1 py-0.5">{out}</code>
  if (f & FORMAT_BOLD) out = <strong>{out}</strong>
  if (f & FORMAT_ITALIC) out = <em>{out}</em>
  if (f & FORMAT_UNDERLINE) out = <u>{out}</u>
  if (f & FORMAT_STRIKETHROUGH) out = <s>{out}</s>
  if (f & FORMAT_SUBSCRIPT) out = <sub>{out}</sub>
  if (f & FORMAT_SUPERSCRIPT) out = <sup>{out}</sup>

  return <span key={key}>{out}</span>
}

function renderChildren(nodes: LexicalNode[] | undefined): React.ReactNode {
  if (!nodes?.length) return null
  return nodes.map((n, i) => renderNode(n, i))
}

function renderNode(node: LexicalNode, key: React.Key): React.ReactNode {
  switch (node.type) {
    case 'text':
      return renderText(node, key)

    case 'linebreak':
      return <br key={key} />

    case 'paragraph': {
      const kids = renderChildren(node.children)
      // Lexical emits an empty paragraph for a blank line; rendering it would
      // add stray vertical space.
      if (!kids || (Array.isArray(kids) && kids.length === 0)) return null
      return <p key={key}>{kids}</p>
    }

    case 'heading': {
      const Tag = (node.tag ?? 'h2') as 'h2' | 'h3' | 'h4'
      return <Tag key={key}>{renderChildren(node.children)}</Tag>
    }

    case 'quote':
      return <blockquote key={key}>{renderChildren(node.children)}</blockquote>

    case 'list': {
      const Tag = node.listType === 'number' ? 'ol' : 'ul'
      return (
        <Tag key={key} className={Tag === 'ol' ? 'list-decimal pl-6' : 'list-disc pl-6'}>
          {renderChildren(node.children)}
        </Tag>
      )
    }

    case 'listitem':
      return (
        <li key={key} className="mb-1">
          {renderChildren(node.children)}
        </li>
      )

    case 'link':
    case 'autolink': {
      const href = node.fields?.url ?? (node.url as string) ?? '#'
      const external = /^https?:\/\//.test(href) && !href.includes('newsodaya')
      if (external) {
        // rel="noopener" on every external link: a news site links out a lot,
        // and target=_blank without it hands the opener to the destination.
        return (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">
            {renderChildren(node.children)}
          </a>
        )
      }
      return (
        <Link key={key} href={href}>
          {renderChildren(node.children)}
        </Link>
      )
    }

    case 'horizontalrule':
      return <hr key={key} className="my-8 border-[var(--border)]" />

    case 'upload': {
      const v = node.value as { url?: string; alt_hi?: string; credit?: string } | undefined
      if (!v?.url) return null
      return (
        <figure key={key} className="my-6">
          {/* Plain img, not next/image: inline uploads carry no intrinsic
              dimensions here, and next/image needs width/height or fill. */}
          <img src={v.url} alt={v.alt_hi ?? ''} className="w-full rounded-md" loading="lazy" />
          {v.credit && (
            <figcaption className="mt-1.5 text-xs text-[var(--fg-faint)]">{v.credit}</figcaption>
          )}
        </figure>
      )
    }

    default:
      // Unknown node types render their children rather than vanishing, so a
      // new Lexical feature degrades to plain text instead of losing content.
      return node.children ? <div key={key}>{renderChildren(node.children)}</div> : null
  }
}

/** Ad positions, counted in paragraphs (PRD §6.3). */
const AD_AFTER_PARAGRAPHS = [2, 6]

/**
 * Below this many paragraphs the body carries no in-article ad at all. A
 * three-paragraph brief with a 280px unit inside it is more ad than story,
 * which is both a poor read and a documented AdSense rejection cause.
 */
const MIN_PARAGRAPHS_FOR_INLINE_AD = 5

/** The one in-body onward link sits after this paragraph. */
const ALSO_READ_AFTER = 3

export function RichText({
  content,
  withAds = true,
  alsoRead,
}: {
  content: unknown
  withAds?: boolean
  /** One related story, linked from inside the body. */
  alsoRead?: { href: string; title: string } | null
}) {
  const root = (content as { root?: LexicalNode })?.root
  if (!root?.children?.length) return null

  const isParagraph = (n: LexicalNode) => n.type === 'paragraph' && Boolean(n.children?.length)
  const total = root.children.filter(isParagraph).length
  const inlineAds = withAds && total >= MIN_PARAGRAPHS_FOR_INLINE_AD

  const out: React.ReactNode[] = []
  let paragraphCount = 0

  root.children.forEach((node, i) => {
    out.push(renderNode(node, i))

    if (!isParagraph(node)) return
    paragraphCount++

    // Only when there is body left after it -- a link that is the last thing
    // in the article is just the related block arriving early.
    if (alsoRead && paragraphCount === ALSO_READ_AFTER && total > ALSO_READ_AFTER) {
      out.push(
        <p key="also-read" className="alsoread">
          <b>ये भी पढ़ें</b>
          <Link href={alsoRead.href}>{alsoRead.title}</Link>
        </p>,
      )
    }

    const slotIndex = inlineAds ? AD_AFTER_PARAGRAPHS.indexOf(paragraphCount) : -1
    if (slotIndex >= 0) {
      out.push(
        <AdSlot
          key={`ad-${paragraphCount}`}
          placement={`article-inline-${slotIndex + 1}`}
          size="in-article"
          className="my-7"
        />,
      )
    }
  })

  return <div className="prose-hi">{out}</div>
}
