'use client'

import { useState } from 'react'

/**
 * Share row.
 *
 * WhatsApp is first and widest, deliberately. It is the single most important
 * sharing surface in this market (PRD §6.3, design non-negotiable #2) -- more
 * traffic reaches an Indian Hindi news site through a forwarded WhatsApp
 * message than through Facebook and X combined.
 *
 * These are plain links, not the Web Share API. Share sheets on low-end
 * Android are inconsistent, and a direct wa.me link always works.
 */
export function ShareRow({
  url,
  title,
  compact = false,
}: {
  url: string
  title: string
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)

  const enc = encodeURIComponent
  const targets = [
    {
      key: 'wa',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${enc(`${title}\n${url}`)}`,
      className: 'btn-wa w-full xs:w-auto xs:flex-1',
    },
    {
      key: 'fb',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
      className: 'btn-ghost',
    },
    {
      key: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`,
      className: 'btn-ghost',
    },
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard is unavailable over plain http on some Android browsers.
      // Failing quietly is fine -- the other three buttons still work.
    }
  }

  const pad = compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-2 text-sm'

  return (
    // flex-wrap, not a horizontal scroll: four buttons whose labels are
    // Devanagari plus two brand names do not fit across a 320px screen, and a
    // share button the reader has to scroll to find is a share that does not
    // happen. WhatsApp keeps the whole first line to itself there.
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'my-4'}`}>
      {targets.map((t) => (
        <a
          key={t.key}
          href={t.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`btn ${t.className} ${pad}`}
        >
          {t.key === 'wa' ? (compact ? 'WhatsApp' : 'WhatsApp पर भेजें') : t.label}
        </a>
      ))}
      <button type="button" onClick={copy} className={`btn btn-ghost ${pad}`}>
        {copied ? 'कॉपी हुआ ✓' : 'कॉपी'}
      </button>
    </div>
  )
}
