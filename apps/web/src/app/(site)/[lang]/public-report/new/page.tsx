import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'
import { getCurrentUser, getSelectedCity } from '@/lib/session'
import { getCitiesByState, getStates, searchCities } from '@/lib/api'
import { ReportComposer } from '@/components/publicreport/ReportComposer'

export const metadata: Metadata = {
  title: 'समस्या पोस्ट करें',
  robots: { index: false, follow: false },
}

export default async function NewReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ state?: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const { state } = await searchParams

  // Only registered users may post (PRD §6.5); reading stays open to everyone.
  const user = await getCurrentUser()
  if (!user) redirect(localePath('/login?next=/public-report/new', lang))

  const selectedCity = await getSelectedCity()

  // 725 cities is far too many for a <select>. Offer the reader's own city
  // first, then their state's list, rather than the whole country.
  const [states, cityList] = await Promise.all([
    getStates(),
    state
      ? getCitiesByState(state)
      : selectedCity
        ? searchCities(selectedCity)
        : getCitiesByState('uttar-pradesh'),
  ])

  return (
    <div className="wrap max-w-[560px] py-8">
      <h1 className="mb-1 font-display text-3xl font-bold tracking-[-0.015em]">समस्या पोस्ट करें</h1>
      <p className="mb-6 text-sm text-[var(--fg-soft)]">
        सड़क, पानी, बिजली या सफाई की समस्या फोटो के साथ भेजें।
      </p>

      <form className="field mb-5">
        <label className="mb-1.5 block text-sm font-medium">राज्य चुनें (शहरों की सूची के लिए)</label>
        <select name="state" defaultValue={state ?? 'uttar-pradesh'}>
          {states.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name_hi ?? s.name_en}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-ghost mt-2 px-4 py-2 text-sm">
          शहर दिखाएँ
        </button>
      </form>

      <ReportComposer cities={cityList as never} />
    </div>
  )
}
