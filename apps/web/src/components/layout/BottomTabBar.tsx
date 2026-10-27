'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * The five-item bottom bar from the sketch (PRD §6.1).
 *
 * Five is the ceiling, not a target: Devanagari labels are wider than Latin
 * and a sixth item makes them collapse into ellipses on a 360px screen. That
 * is why शॉर्ट खबरें and सत्यापन/संपादकीय were merged into one tab with a
 * badge rather than given a tab each.
 *
 * Profile is anchored bottom-right AND top-right, per the sketch note
 * "Profile नीचे-ऊपर सेम ही रहेगा".
 *
 * The icons are drawn, not typed. They were Unicode symbols (⌂ ☼ ≡ ◈ ◎),
 * which come from whatever fallback font the phone has -- so they changed
 * size, weight and even shape between Android skins, and two of them fell
 * back to emoji on some. Inline paths look the same everywhere and arrive
 * with the HTML.
 */
const ICONS = {
  home: <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-8.5Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
    </>
  ),
  flash: <path d="M13 3 5 13.5h6L10 21l9-11h-6.2L13 3Z" />,
  report: (
    <>
      <path d="M4 10v4h3l8 4.5v-13L7 10H4Z" />
      <path d="M18.5 9.5a4 4 0 0 1 0 5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" />
    </>
  ),
} as const

const TABS = [
  { href: '/', icon: 'home', label: 'होम' },
  { href: '/rashifal', icon: 'sun', label: 'राशिफल' },
  { href: '/short-news', icon: 'flash', label: 'शॉर्ट खबरें' },
  { href: '/public-report', icon: 'report', label: 'पब्लिक रिपोर्ट' },
  { href: '/profile', icon: 'user', label: 'प्रोफाइल' },
] as const

export function BottomTabBar({ lang }: { lang: Lang }) {
  const pathname = usePathname()
  const strip = (p: string) => (p.startsWith('/en') ? p.slice(3) || '/' : p)
  const current = strip(pathname)

  return (
    <nav
      className="tabbar sticky bottom-0 z-40 md:hidden"
      aria-label="मुख्य नेविगेशन"
      // Keeps the bar clear of the iOS home indicator.
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {TABS.map((t) => {
        const active = t.href === '/' ? current === '/' : current.startsWith(t.href)
        return (
          <Link
            key={t.href}
            href={localePath(t.href, lang)}
            aria-current={active ? 'page' : undefined}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={active ? 2.1 : 1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              focusable="false"
            >
              {ICONS[t.icon]}
            </svg>
            <span className="line-clamp-1">{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
