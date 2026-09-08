import Link from 'next/link'
import type { Horoscope } from '@newsodaya/types'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * राशिफल (PRD §6.6). Zodiac grid on top, prediction below, अध्यात्म after.
 *
 * The daily-ritual reader (persona P4) is the most reliable returning audience
 * a Hindi news site has, which is why this gets its own bottom-nav tab rather
 * than living inside a section list.
 */

export const ZODIAC = [
  { key: 'aries', hi: 'मेष', glyph: '♈', dates: '21 मार्च – 19 अप्रैल' },
  { key: 'taurus', hi: 'वृषभ', glyph: '♉', dates: '20 अप्रैल – 20 मई' },
  { key: 'gemini', hi: 'मिथुन', glyph: '♊', dates: '21 मई – 20 जून' },
  { key: 'cancer', hi: 'कर्क', glyph: '♋', dates: '21 जून – 22 जुलाई' },
  { key: 'leo', hi: 'सिंह', glyph: '♌', dates: '23 जुलाई – 22 अगस्त' },
  { key: 'virgo', hi: 'कन्या', glyph: '♍', dates: '23 अगस्त – 22 सितंबर' },
  { key: 'libra', hi: 'तुला', glyph: '♎', dates: '23 सितंबर – 22 अक्टूबर' },
  { key: 'scorpio', hi: 'वृश्चिक', glyph: '♏', dates: '23 अक्टूबर – 21 नवंबर' },
  { key: 'sagittarius', hi: 'धनु', glyph: '♐', dates: '22 नवंबर – 21 दिसंबर' },
  { key: 'capricorn', hi: 'मकर', glyph: '♑', dates: '22 दिसंबर – 19 जनवरी' },
  { key: 'aquarius', hi: 'कुम्भ', glyph: '♒', dates: '20 जनवरी – 18 फ़रवरी' },
  { key: 'pisces', hi: 'मीन', glyph: '♓', dates: '19 फ़रवरी – 20 मार्च' },
] as const

export function ZodiacGrid({ selected, lang }: { selected?: string; lang: Lang }) {
  return (
    // 12 signs, so only 3, 4 or 6 columns leave a full last row.
    <div className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:gap-2.5 md:grid-cols-6">
      {ZODIAC.map((z) => (
        <Link
          key={z.key}
          href={localePath(`/rashifal/${z.key}`, lang)}
          className="sign"
          aria-current={selected === z.key ? 'true' : undefined}
        >
          <span aria-hidden className="text-2xl leading-none text-[var(--dawn3)]">
            {z.glyph}
          </span>
          <span className="text-sm font-semibold">{z.hi}</span>
        </Link>
      ))}
    </div>
  )
}

export function PredictionCard({ horoscope }: { horoscope: Horoscope }) {
  const z = ZODIAC.find((x) => x.key === horoscope.sign)

  const attrs = [
    ['शुभ रंग', horoscope.luckyColor],
    ['शुभ अंक', horoscope.luckyNumber],
    ['दिशा', horoscope.direction],
  ].filter(([, v]) => Boolean(v)) as [string, string][]

  const detail = [
    ['लव', horoscope.love],
    ['करियर', horoscope.career],
    ['स्वास्थ्य', horoscope.health],
  ].filter(([, v]) => Boolean(v)) as [string, string][]

  return (
    <article className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-3 flex items-center gap-3">
        <span aria-hidden className="text-3xl leading-none text-[var(--dawn3)]">
          {z?.glyph}
        </span>
        <div>
          <h2 className="font-display text-xl font-bold">{z?.hi ?? horoscope.sign}</h2>
          {z && <p className="text-xs text-[var(--fg-soft)]">{z.dates}</p>}
        </div>
      </div>

      <p className="leading-body">{horoscope.text}</p>

      {detail.length > 0 && (
        <dl className="mt-4 space-y-2 text-sm">
          {detail.map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-16 shrink-0 font-semibold text-[var(--dawn3)] sm:w-20">{k}</dt>
              <dd className="text-[var(--fg-soft)]">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {attrs.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-2.5 xs:grid-cols-3">
          {attrs.map(([k, v]) => (
            <div
              key={k}
              className="rounded-md border border-[var(--border)] px-3 py-2.5 text-center"
            >
              <div className="text-[11px] tracking-[0.08em] text-[var(--fg-faint)] uppercase">
                {k}
              </div>
              <div className="mt-0.5 font-display font-bold">{v}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

/** Home-page teaser strip. */
export function RashifalStrip({ items, lang }: { items: Horoscope[]; lang: Lang }) {
  if (!items.length) return null
  return (
    <ul className="space-y-2.5 text-sm">
      {items.slice(0, 4).map((h) => {
        const z = ZODIAC.find((x) => x.key === h.sign)
        return (
          <li key={h.sign}>
            <Link href={localePath(`/rashifal/${h.sign}`, lang)} className="flex gap-2 hover:underline">
              <b className="w-14 shrink-0 text-[var(--dawn3)]">{z?.hi}</b>
              <span className="line-clamp-1 text-[var(--fg-soft)]">{h.text}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
