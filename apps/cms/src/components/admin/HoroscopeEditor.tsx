'use client'

import { HOROSCOPE_DAYS_AHEAD, horoscopeDateAfter, type ZodiacSign } from '@newsodaya/types'
import { useEffect, useState, type FormEvent } from 'react'
import { HOROSCOPE_DETAILS, HOROSCOPE_SIGNS } from '../../fields/horoscope'
import { fromIstDateTime, istDateKey, istDateTime } from '../../fields/publicationTime'
import type { Horoscope } from '../../payload-types'

const dayFormatter = new Intl.DateTimeFormat('hi-IN', { weekday: 'short', timeZone: 'UTC' })
const dateFormatter = new Intl.DateTimeFormat('hi-IN', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const releaseFormatter = new Intl.DateTimeFormat('hi-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

type Amendment = Partial<Record<'text' | (typeof HOROSCOPE_DETAILS)[number]['name'], string>>
type Week = Record<string, Horoscope>
type Action = 'save' | 'publish' | 'schedule' | 'withdraw'
type Release = { date: string; time: string }

function publicationStatus(entry: Horoscope | undefined, now: number) {
  if (!entry) return { type: 'empty', label: 'खाली' }
  if (!entry.publishAt) return { type: 'draft', label: 'ड्राफ्ट' }
  return Date.parse(entry.publishAt) > now
    ? { type: 'scheduled', label: 'शेड्यूल्ड' }
    : { type: 'live', label: 'प्रकाशित' }
}

async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.errors?.[0]?.message ?? fallback)
  }
  return response.json()
}

export function HoroscopeEditor({
  apiURL,
  canEdit,
  initialTime,
}: {
  apiURL: string
  canEdit: boolean
  initialTime: number
}) {
  const today = istDateKey(new Date(initialTime))
  const lastDay = horoscopeDateAfter(today, HOROSCOPE_DAYS_AHEAD)
  const [sign, setSign] = useState<ZodiacSign | ''>('')
  const [language, setLanguage] = useState<Horoscope['language']>('hi')
  const [day, setDay] = useState(today)
  const [week, setWeek] = useState<Week | null>(null)
  const [now, setNow] = useState(initialTime)
  const [amendments, setAmendments] = useState<Amendment>({})
  const [release, setRelease] = useState<Release | null>(null)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)

  const entry = week?.[day]
  const status = publicationStatus(entry, now)
  const text = amendments.text ?? entry?.text ?? ''
  const defaultRelease =
    status.type === 'scheduled' && entry?.publishAt ? istDateTime(new Date(entry.publishAt)) : ''
  const defaultReleaseDate = defaultRelease.slice(0, 10) || day
  const defaultReleaseTime = defaultRelease.slice(11) || '05:00'
  const releaseDate = release?.date ?? defaultReleaseDate
  const releaseTime = release?.time ?? defaultReleaseTime
  const releaseDateTime = releaseDate && releaseTime ? `${releaseDate}T${releaseTime}` : ''
  const releaseHasPassed = releaseDateTime !== '' && releaseDateTime <= istDateTime(new Date(now))
  const scheduleTimeChanged =
    releaseDate !== defaultReleaseDate || releaseTime !== defaultReleaseTime
  const hasEdits = Object.entries(amendments).some(
    ([field, value]) => value !== (entry?.[field as keyof Amendment] ?? ''),
  )

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!sign) return

    const abort = new AbortController()
    const query = new URLSearchParams({
      'where[sign][equals]': sign,
      'where[language][equals]': language,
      'where[date][greater_than_equal]': `${today}T00:00:00.000Z`,
      'where[date][less_than]': `${horoscopeDateAfter(lastDay, 1)}T00:00:00.000Z`,
      sort: '-updatedAt,-id',
      depth: '0',
      limit: '0',
    })

    void fetch(`${apiURL}?${query}`, { signal: abort.signal, cache: 'no-store' })
      .then((response) =>
        readResponse<{ docs: Horoscope[] }>(response, 'राशिफल खुल नहीं सका। दोबारा कोशिश करें।'),
      )
      .then(({ docs }) => {
        if (abort.signal.aborted) return
        const dates: Week = {}
        for (const doc of docs) {
          const key = doc.date.slice(0, 10)
          dates[key] ??= doc
        }
        setWeek(dates)
        setLoadError('')
      })
      .catch((error) => {
        if (!abort.signal.aborted) setLoadError(error.message)
      })

    return () => abort.abort()
  }, [apiURL, language, lastDay, reload, sign, today])

  function changeSelection(change: () => void) {
    if (
      (hasEdits || scheduleTimeChanged) &&
      !window.confirm('कुछ बदलाव सहेजे नहीं गए हैं। दूसरी प्रविष्टि खोलें?')
    )
      return
    setAmendments({})
    setRelease(null)
    setSaveError('')
    setNotice('')
    change()
  }

  function openWeek(change: () => void) {
    changeSelection(() => {
      setWeek(null)
      setLoadError('')
      change()
    })
  }

  async function save(action: Action) {
    if (saving || !sign || !canEdit || !week) return
    setSaveError('')
    setNotice('')

    let publication: { publishAt?: string | null; publishNow?: true } = {}
    if (action === 'schedule') {
      const publishAt = releaseDateTime ? fromIstDateTime(releaseDateTime) : null
      if (!publishAt || Date.parse(publishAt) <= Date.now()) {
        setSaveError('शेड्यूल के लिए आगे की तारीख और समय चुनें (IST)।')
        return
      }
      if (
        status.type === 'live' &&
        !window.confirm('यह राशिफल अभी प्रकाशित है। नए समय तक इसे अप्रकाशित करें?')
      )
        return
      publication = { publishAt }
    } else if (action === 'publish') {
      publication = { publishNow: true }
    } else if (action === 'withdraw') {
      if (status.type === 'live' && !window.confirm('यह राशिफल वेबसाइट से हटाएँ?')) return
      publication = { publishAt: null }
    }

    if (action !== 'withdraw' && !text.trim()) {
      setSaveError('पहले राशिफल लिखें।')
      document.getElementById('rashifal-text')?.focus()
      return
    }

    setSaving(true)
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' }
      if (entry) headers['If-Match'] = `"${entry.updatedAt}"`
      const prediction = action === 'withdraw' ? {} : amendments
      const response = await fetch(entry ? `${apiURL}/${entry.id}?depth=0` : `${apiURL}?depth=0`, {
        method: entry ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify({
          ...(!entry && { sign, language, date: `${day}T00:00:00.000Z` }),
          ...prediction,
          ...publication,
        }),
      })
      const { doc } = await readResponse<{ doc: Horoscope }>(response, 'राशिफल सहेजा नहीं जा सका।')
      setWeek({ ...week, [day]: doc })
      setNow(Date.now())
      if (action !== 'withdraw') setAmendments({})
      if (action !== 'save') setRelease(null)
      setNotice(
        action === 'publish'
          ? 'राशिफल प्रकाशित हो गया।'
          : action === 'schedule'
            ? 'प्रकाशन का समय सहेजा गया।'
            : action === 'withdraw'
              ? 'राशिफल ड्राफ्ट में वापस आ गया।'
              : 'बदलाव सहेजे गए।',
      )
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'राशिफल सहेजा नहीं जा सका।')
    } finally {
      setSaving(false)
    }
  }

  const days = Array.from({ length: HOROSCOPE_DAYS_AHEAD + 1 }, (_, index) =>
    horoscopeDateAfter(today, index),
  )

  return (
    <>
      <div className="nd-rashifal__pick">
        <div className="nd-rashifal__field">
          <label htmlFor="rashifal-sign">राशि</label>
          <select
            id="rashifal-sign"
            value={sign}
            disabled={saving}
            onChange={(event) => {
              const next = event.target.value as ZodiacSign | ''
              openWeek(() => setSign(next))
            }}
          >
            <option value="">राशि चुनें</option>
            {HOROSCOPE_SIGNS.map(({ label, value }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="nd-rashifal__field">
          <label htmlFor="rashifal-language">भाषा</label>
          <select
            id="rashifal-language"
            value={language}
            disabled={saving}
            onChange={(event) => {
              const next = event.target.value as Horoscope['language']
              openWeek(() => setLanguage(next))
            }}
          >
            <option value="hi">हिन्दी</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>

      {sign &&
        !week &&
        (loadError ? (
          <div className="nd-rashifal__feedback" role="alert">
            <p>{loadError}</p>
            <button
              className="nd-action"
              type="button"
              onClick={() => {
                setLoadError('')
                setReload(reload + 1)
              }}
            >
              फिर कोशिश करें
            </button>
          </div>
        ) : (
          <p role="status">राशिफल खुल रहा है…</p>
        ))}

      {week && (
        <>
          <h2 className="nd-rashifal__section-title" id="rashifal-days">
            राशिफल की तारीख (IST)
          </h2>
          <div className="nd-rashifal__days" role="group" aria-labelledby="rashifal-days">
            {days.map((date) => {
              const calendarDay = new Date(`${date}T00:00:00Z`)
              const state = publicationStatus(week[date], now)
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={day === date}
                  disabled={saving}
                  onClick={() => {
                    if (day !== date) changeSelection(() => setDay(date))
                  }}
                >
                  <span>{date === today ? 'आज' : dayFormatter.format(calendarDay)}</span>
                  <strong>
                    <time dateTime={date}>{dateFormatter.format(calendarDay)}</time>
                  </strong>
                  <span className="nd-rashifal__state" data-state={state.type}>
                    {state.label}
                  </span>
                </button>
              )
            })}
          </div>

          <form
            className="nd-rashifal__editor"
            aria-busy={saving}
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault()
              void save('save')
            }}
          >
            <fieldset disabled={saving}>
              <label htmlFor="rashifal-text">राशिफल लिखें</label>
              <textarea
                id="rashifal-text"
                value={text}
                readOnly={!canEdit}
                rows={6}
                onChange={(event) => setAmendments({ ...amendments, text: event.target.value })}
              />
              <details>
                <summary>प्रेम, करियर, स्वास्थ्य और शुभ संकेत (वैकल्पिक)</summary>
                <div className="nd-rashifal__details">
                  {HOROSCOPE_DETAILS.map(({ name, label }) => (
                    <label key={name}>
                      {label}
                      <input
                        value={amendments[name] ?? entry?.[name] ?? ''}
                        readOnly={!canEdit}
                        onChange={(event) =>
                          setAmendments({ ...amendments, [name]: event.target.value })
                        }
                      />
                    </label>
                  ))}
                </div>
              </details>

              {entry?.publishAt && (
                <p className="nd-rashifal__release">
                  {status.type === 'scheduled' ? 'प्रकाशित होगा' : 'प्रकाशित हुआ'}{' '}
                  <time dateTime={entry.publishAt}>
                    {releaseFormatter.format(new Date(entry.publishAt))} IST
                  </time>
                </p>
              )}
              {canEdit && (
                <div className="nd-rashifal__publish">
                  <div className="nd-rashifal__actions">
                    {status.type !== 'live' && (
                      <button
                        className="nd-action nd-action--primary"
                        type="button"
                        onClick={() => void save('publish')}
                      >
                        अभी प्रकाशित करें
                      </button>
                    )}
                    <button
                      className={`nd-action${status.type === 'live' ? ' nd-action--primary' : ''}`}
                      type="submit"
                    >
                      {entry?.publishAt ? 'बदलाव सहेजें' : 'ड्राफ्ट सहेजें'}
                    </button>
                    {entry?.publishAt && (
                      <button
                        className="nd-action"
                        type="button"
                        onClick={() => void save('withdraw')}
                      >
                        {status.type === 'scheduled' ? 'शेड्यूल रद्द करें' : 'अप्रकाशित करें'}
                      </button>
                    )}
                  </div>
                  <details key={`${day}-${sign}-${language}`}>
                    <summary>
                      {status.type === 'scheduled'
                        ? 'शेड्यूल का समय बदलें'
                        : 'बाद में प्रकाशित करें'}
                    </summary>
                    <div className="nd-rashifal__schedule">
                      <label>
                        प्रकाशन की तारीख
                        <input
                          type="date"
                          min={today}
                          value={releaseDate}
                          onChange={(event) =>
                            setRelease({ date: event.target.value, time: releaseTime })
                          }
                        />
                      </label>
                      <label>
                        समय (IST)
                        <input
                          type="time"
                          value={releaseTime}
                          aria-describedby={releaseHasPassed ? 'rashifal-release-past' : undefined}
                          onChange={(event) =>
                            setRelease({ date: releaseDate, time: event.target.value })
                          }
                        />
                      </label>
                      <button
                        className="nd-action"
                        type="button"
                        disabled={!releaseDateTime || releaseHasPassed}
                        onClick={() => void save('schedule')}
                      >
                        शेड्यूल सहेजें
                      </button>
                    </div>
                    {releaseHasPassed && (
                      <p className="nd-rashifal__release" id="rashifal-release-past">
                        यह समय बीत चुका है। शेड्यूल करने के लिए आगे का समय चुनें।
                      </p>
                    )}
                  </details>
                </div>
              )}
            </fieldset>
            {saveError && (
              <div className="nd-rashifal__feedback" role="alert">
                <p>{saveError}</p>
                <button
                  className="nd-action"
                  type="button"
                  onClick={() => openWeek(() => setReload(reload + 1))}
                >
                  प्रविष्टि फिर खोलें
                </button>
              </div>
            )}
            {notice && (
              <p className="nd-rashifal__feedback" role="status">
                {notice}
              </p>
            )}
          </form>
        </>
      )}
    </>
  )
}
