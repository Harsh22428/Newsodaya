import Link from 'next/link'
import { HOROSCOPE_DAYS_AHEAD, horoscopeDateAfter, type Horoscope } from '@newsodaya/types'
import { z } from 'zod'
import { localePath, type Lang } from '@/lib/i18n'

/**
 * राशिफल (PRD §6.6). Zodiac grid on top, prediction below, अध्यात्म after.
 *
 * The daily-ritual reader (persona P4) is the most reliable returning audience
 * a Hindi news site has, which is why this gets its own bottom-nav tab rather
 * than living inside a section list.
 */

export const ZODIAC = [
  { key: 'aries', hi: 'मेष', glyph: '♈' },
  { key: 'taurus', hi: 'वृषभ', glyph: '♉' },
  { key: 'gemini', hi: 'मिथुन', glyph: '♊' },
  { key: 'cancer', hi: 'कर्क', glyph: '♋' },
  { key: 'leo', hi: 'सिंह', glyph: '♌' },
  { key: 'virgo', hi: 'कन्या', glyph: '♍' },
  { key: 'libra', hi: 'तुला', glyph: '♎' },
  { key: 'scorpio', hi: 'वृश्चिक', glyph: '♏' },
  { key: 'sagittarius', hi: 'धनु', glyph: '♐' },
  { key: 'capricorn', hi: 'मकर', glyph: '♑' },
  { key: 'aquarius', hi: 'कुम्भ', glyph: '♒' },
  { key: 'pisces', hi: 'मीन', glyph: '♓' },
] as const

export function rashifalDay(value: string | string[] | undefined, today: string): string | null {
  if (value === undefined) return today
  const parsed = z.iso.date().safeParse(value)
  return parsed.success && parsed.data <= horoscopeDateAfter(today, HOROSCOPE_DAYS_AHEAD)
    ? parsed.data
    : null
}

export function RashifalDatePicker({
  date,
  today,
  action,
  lang,
}: {
  date: string
  today: string
  action: string
  lang: Lang
}) {
  return (
    <form method="get" action={action} className="mb-5 flex flex-wrap items-end gap-2.5">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {lang === 'en' ? 'Prediction date' : 'राशिफल की तारीख'}
        <input
          name="date"
          type="date"
          key={date}
          defaultValue={date}
          max={horoscopeDateAfter(today, HOROSCOPE_DAYS_AHEAD)}
          required
          className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2"
        />
      </label>
      <button
        type="submit"
        className="rounded-md border border-[var(--border)] px-3 py-2 text-sm font-semibold hover:underline"
      >
        {lang === 'en' ? 'Show' : 'देखें'}
      </button>
      {date !== today && (
        <Link href={action} className="px-2 py-2 text-sm font-semibold hover:underline">
          {lang === 'en' ? 'Today' : 'आज'}
        </Link>
      )}
    </form>
  )
}

export function ZodiacGrid({
  selected,
  lang,
  date,
}: {
  selected?: string
  lang: Lang
  date?: string
}) {
  return (
    // 12 signs, so only 3, 4 or 6 columns leave a full last row.
    <div className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:gap-2.5 md:grid-cols-6">
      {ZODIAC.map((z) => (
        <Link
          key={z.key}
          href={localePath(`/rashifal/${z.key}`, lang) + (date ? `?date=${date}` : '')}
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
        <h2 className="font-display text-xl font-bold">{z?.hi ?? horoscope.sign}</h2>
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
            <Link
              href={localePath(`/rashifal/${h.sign}`, lang)}
              className="flex gap-2 hover:underline"
            >
              <b className="w-14 shrink-0 text-[var(--dawn3)]">{z?.hi}</b>
              <span className="line-clamp-1 text-[var(--fg-soft)]">{h.text}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
