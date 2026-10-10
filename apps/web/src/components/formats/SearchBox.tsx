'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

interface Suggestion {
  id: number | string
  title: string
  href: string
}

/**
 * The search field, with headline suggestions as the reader types.
 *
 * Still a plain GET form underneath: with no JavaScript it submits to
 * /search?q= exactly as before. The suggestions are an addition on top, not a
 * replacement for the results page.
 */
export function SearchBox({
  action,
  initial,
  lang,
  autoFocus,
}: {
  action: string
  initial: string
  lang: 'hi' | 'en'
  autoFocus?: boolean
}) {
  const [q, setQ] = useState(initial)
  const [items, setItems] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const latest = useRef(0)

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2 || term === initial.trim()) {
      setItems([])
      return
    }
    // Debounced, and tagged so a slow early response cannot overwrite a
    // faster later one.
    const id = ++latest.current
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(term)}&lang=${lang}`)
        const json = (await res.json()) as { data?: Suggestion[] }
        if (id === latest.current) {
          setItems(json.data ?? [])
          setOpen(true)
        }
      } catch {
        // Suggestions are a convenience; the form still works.
      }
    }, 220)
    return () => clearTimeout(t)
  }, [q, initial, lang])

  return (
    <div className="relative mb-7">
      <form action={action} className="field flex gap-2" role="search">
        <input
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          // Delayed so a tap on a suggestion registers before the list goes.
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          minLength={2}
          required
          autoFocus={autoFocus}
          autoComplete="off"
          aria-label="खबरें खोजें"
          placeholder="खबर, विषय या जगह खोजें…"
        />
        <button type="submit" className="btn btn-primary shrink-0 px-5">
          खोजें
        </button>
      </form>

      {open && items.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
          {items.map((s) => (
            <li key={s.id} className="border-b border-[var(--border)] last:border-0">
              <Link
                href={lang === 'en' ? `/en${s.href}` : s.href}
                className="block px-3 py-2.5 text-base leading-snug hover:bg-[var(--surface2)]"
              >
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
