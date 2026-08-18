'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { REPORT_CATEGORIES, REPORT_CATEGORY_LABELS, type ReportCategory } from '@newsodaya/types'
import { createReportAction, type ReportFormState } from '@/app/actions/reports'
import { Field } from '@/components/ui'

const initial: ReportFormState = { ok: false }

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 disabled:opacity-60">
      {pending ? 'भेजा जा रहा है…' : 'समीक्षा के लिए भेजें'}
    </button>
  )
}

/**
 * "समस्या पोस्ट करें" composer (PRD §6.5).
 *
 * A few choices worth stating:
 *
 * - Location is optional and opt-in. Auto-requesting GPS on page load is a
 *   permission prompt before the reader knows why, and most decline it.
 * - The description counter is live because the 500-character cap is a hard
 *   server-side limit -- finding out on submit that the text was truncated is
 *   the worst version of this.
 * - Nothing here can publish. The copy says so up front, so nobody expects
 *   their post to appear instantly and reports a bug when it does not.
 */
export function ReportComposer({
  cities,
  defaultCityId,
}: {
  cities: { id: number; slug: string; name_hi: string | null; name_en: string | null }[]
  defaultCityId?: number
}) {
  const [state, action] = useActionState(createReportAction, initial)
  const [desc, setDesc] = useState('')
  const [photoCount, setPhotoCount] = useState(0)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)

  const useLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('इस ब्राउज़र में लोकेशन उपलब्ध नहीं है।')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGeoError(null)
      },
      () => setGeoError('लोकेशन नहीं मिल सकी। आप शहर हाथ से चुन सकते हैं।'),
      { timeout: 8000, maximumAge: 60_000 },
    )
  }

  return (
    <form action={action} noValidate>
      {state.message && (
        <p role="alert" className="mb-4 rounded-md border border-[var(--breaking)] px-3 py-2 text-sm text-[var(--breaking)]">
          {state.message}
        </p>
      )}

      <Field label="समस्या का शीर्षक" error={state.errors?.title?.[0]}>
        <input
          name="title"
          required
          maxLength={160}
          defaultValue={state.values?.title}
          placeholder="जैसे: वार्ड 12 में सड़क तीन महीने से खुदी है"
        />
      </Field>

      <Field
        label="विवरण"
        hint={`${desc.length}/500 अक्षर`}
        error={state.errors?.description?.[0]}
      >
        <textarea
          name="description"
          required
          rows={5}
          maxLength={500}
          defaultValue={state.values?.description}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="समस्या कब से है, किसे प्रभावित कर रही है, और अब तक क्या हुआ — संक्षेप में लिखें।"
        />
      </Field>

      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-medium">श्रेणी</legend>
        <div className="chiprow flex-wrap">
          {REPORT_CATEGORIES.map((c, i) => (
            <label key={c} className="chip cursor-pointer has-checked:border-[var(--dawn3)] has-checked:text-[var(--dawn3)]">
              <input
                type="radio"
                name="category"
                value={c}
                required
                defaultChecked={state.values?.category ? state.values.category === c : i === 0}
                className="sr-only"
              />
              {REPORT_CATEGORY_LABELS[c as ReportCategory]}
            </label>
          ))}
        </div>
        {state.errors?.category?.[0] && (
          <p className="mt-1 text-xs text-[var(--breaking)]">{state.errors.category[0]}</p>
        )}
      </fieldset>

      <Field
        label="फोटो (1–4)"
        hint={photoCount ? `${photoCount} फोटो चुनी गईं` : 'फोटो के बिना रिपोर्ट स्वीकार नहीं होती'}
        error={state.errors?.photoIds?.[0]}
      >
        <input
          name="photos"
          type="file"
          accept="image/*"
          multiple
          // capture hints the camera on mobile, which is how most of these
          // photos are actually taken -- standing in front of the problem.
          capture="environment"
          required
          onChange={(e) => setPhotoCount(e.target.files?.length ?? 0)}
        />
      </Field>

      <Field label="शहर" error={state.errors?.cityId?.[0]}>
        <select name="cityId" required defaultValue={state.values?.cityId ?? defaultCityId ?? ''}>
          <option value="" disabled>
            शहर चुनें…
          </option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_hi ?? c.name_en}
            </option>
          ))}
        </select>
      </Field>

      <div className="mb-5">
        <button type="button" onClick={useLocation} className="btn btn-ghost px-4 py-2 text-sm">
          ◎ मेरी लोकेशन इस्तेमाल करें
        </button>
        {coords && (
          <span className="ml-3 text-xs text-[var(--ok)]">
            लोकेशन जोड़ी गई ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
          </span>
        )}
        {geoError && <span className="ml-3 text-xs text-[var(--warn)]">{geoError}</span>}
        <input type="hidden" name="lat" value={coords?.lat ?? ''} />
        <input type="hidden" name="lng" value={coords?.lng ?? ''} />
      </div>

      <p className="disclaimer mb-5">
        आपकी रिपोर्ट मॉडरेशन के बाद ही सार्वजनिक होगी और स्वीकृत होने के सात दिन बाद अपने आप
        हट जाएगी। कृपया किसी व्यक्ति पर व्यक्तिगत आरोप या असत्यापित दावे न लिखें।
      </p>

      <Submit />
    </form>
  )
}
