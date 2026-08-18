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
 */
const TABS = [
  { href: '/', icon: '⌂', label: 'होम' },
  { href: '/rashifal', icon: '☼', label: 'राशिफल' },
  { href: '/short-news', icon: '≡', label: 'शॉर्ट खबरें' },
  { href: '/public-report', icon: '◈', label: 'पब्लिक रिपोर्ट' },
  { href: '/profile', icon: '◎', label: 'प्रोफाइल' },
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
            <span aria-hidden className="text-lg leading-none">
              {t.icon}
            </span>
            <span className="line-clamp-1">{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
