'use client'

import { useEffect, useState } from 'react'
import { formatDateLine, IST } from '@/lib/format'
import type { Lang } from '@/lib/i18n'

const TITHIS = {
  hi: ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'],
  en: ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'],
}

function lunarDate(tithi: number, lang: Lang) {
  if (tithi === 14) return lang === 'hi' ? 'शुक्ल पक्ष पूर्णिमा' : 'Shukla Paksha Purnima'
  if (tithi === 29) return lang === 'hi' ? 'कृष्ण पक्ष अमावस्या' : 'Krishna Paksha Amavasya'
  const paksha = lang === 'hi'
    ? (tithi < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष')
    : (tithi < 15 ? 'Shukla Paksha' : 'Krishna Paksha')
  return `${paksha} ${TITHIS[lang][tithi % 15]}`
}

export function HeaderCalendar({ lang }: { lang: Lang }) {
  const [now, setNow] = useState<Date | null>(null)
  const [tithi, setTithi] = useState<number | null>(null)

  useEffect(() => {
    let offset = 0
    let disposed = false
    let request: AbortController | null = null
    const tick = () => setNow(new Date(Date.now() + offset))
    const sync = async () => {
      request?.abort()
      request = new AbortController()
      const started = Date.now()
      try {
        const response = await fetch('/api/calendar', { cache: 'no-store', signal: request.signal })
        if (!response.ok) throw new Error('Calendar unavailable')
        const data = await response.json()
        const serverTime = Date.parse(data.now)
        if (disposed || !Number.isFinite(serverTime) || !Number.isInteger(data.tithi) || data.tithi < 0 || data.tithi > 29) return
        offset = serverTime + (Date.now() - started) / 2 - Date.now()
        setTithi(data.tithi)
        tick()
      } catch {
        // Hide stale lunar data if a refresh fails; retry at the next interval.
        if (!disposed) setTithi(null)
      }
    }
    tick()
    void sync()
    const clock = window.setInterval(tick, 1000)
    const calendar = window.setInterval(() => void sync(), 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') { tick(); void sync() }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      disposed = true
      request?.abort()
      window.clearInterval(clock)
      window.clearInterval(calendar)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <time dateTime={now?.toISOString()} className="tabular-nums">
        {now ? `${formatDateLine(now, lang)} · ${new Intl.DateTimeFormat('en-IN', {
          timeZone: IST, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
        }).format(now)} IST` : (lang === 'hi' ? 'भारतीय मानक समय' : 'Indian Standard Time')}
      </time>
      {tithi !== null && (
        <span className="text-[var(--fg-soft)]">
          {lang === 'hi' ? 'तिथि' : 'Tithi'} · {lunarDate(tithi, lang)}
        </span>
      )}
    </div>
  )
}
