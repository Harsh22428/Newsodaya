'use server'

import { redirect } from 'next/navigation'
import { revalidateTag } from 'next/cache'
import { CreatePublicReportBodySchema, CreateAbuseReportBodySchema } from '@newsodaya/types'
import { API, apiFetch, getAccessToken } from '@/lib/session'

/**
 * Public Report submission and abuse reporting.
 *
 * Nothing here publishes. A submission lands as `pending` and stays invisible
 * until a moderator approves it in the CMS -- pre-moderation is the risk
 * control that makes UGC survivable under IT Rules 2021 (PRD §6.5, §11.4).
 */

export interface ReportFormState {
  ok: boolean
  message?: string
  errors?: Record<string, string[]>
  values?: Record<string, string>
}

// zod v4 types issue.path as PropertyKey[], which includes symbol.
const collectErrors = (issues: readonly { path: PropertyKey[]; message: string }[]) => {
  const errors: Record<string, string[]> = {}
  for (const i of issues) {
    const key = i.path.map(String).join('.') || '_'
    ;(errors[key] ??= []).push(i.message)
  }
  return errors
}

/**
 * Uploads photos to the CMS media library, then submits the report.
 *
 * The upload goes through Payload rather than straight to storage so the
 * derivative crops and EXIF stripping happen on ingest. Publishing a citizen's
 * photo with its GPS coordinates intact would be a privacy failure, and the
 * photos on this feed are taken outside people's homes.
 */
async function uploadPhotos(files: File[]): Promise<{ ids: number[]; error?: string }> {
  const cmsUrl = process.env.CMS_INTERNAL_URL ?? 'http://localhost:3001'
  const ids: number[] = []

  for (const file of files) {
    if (!file || file.size === 0) continue
    if (file.size > 8_000_000) return { ids, error: 'हर फोटो 8MB से छोटी होनी चाहिए।' }
    if (!file.type.startsWith('image/')) return { ids, error: 'सिर्फ़ फोटो अपलोड करें।' }

    const fd = new FormData()
    fd.append('file', file)
    fd.append(
      '_payload',
      JSON.stringify({
        alt_hi: 'पब्लिक रिपोर्ट के साथ भेजी गई फोटो',
        credit: 'उपयोगकर्ता',
      }),
    )

    const res = await fetch(`${cmsUrl}/api/media`, { method: 'POST', body: fd, cache: 'no-store' })
    if (!res.ok) return { ids, error: 'फोटो अपलोड नहीं हो सकी। दोबारा कोशिश करें।' }

    const body = (await res.json()) as { doc?: { id: number } }
    if (body.doc?.id) ids.push(body.doc.id)
  }

  return { ids }
}

export async function createReportAction(
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  if (!(await getAccessToken())) {
    // Only registered users may post (PRD §6.5). Reading stays open.
    redirect('/login?next=/public-report/new')
  }

  const values = {
    title: String(formData.get('title') ?? ''),
    description: String(formData.get('description') ?? ''),
    category: String(formData.get('category') ?? ''),
    cityId: String(formData.get('cityId') ?? ''),
  }

  const files = formData.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length === 0) {
    return { ok: false, errors: { photoIds: ['कम से कम एक फोटो लगाएँ'] }, values }
  }
  if (files.length > 4) {
    return { ok: false, errors: { photoIds: ['अधिकतम चार फोटो'] }, values }
  }

  const uploaded = await uploadPhotos(files)
  if (uploaded.error) return { ok: false, message: uploaded.error, values }

  const lat = Number(formData.get('lat'))
  const lng = Number(formData.get('lng'))

  const parsed = CreatePublicReportBodySchema.safeParse({
    title: values.title,
    description: values.description,
    category: values.category,
    photoIds: uploaded.ids,
    cityId: values.cityId,
    ...(Number.isFinite(lat) && lat !== 0 ? { lat } : {}),
    ...(Number.isFinite(lng) && lng !== 0 ? { lng } : {}),
  })

  if (!parsed.success) {
    return { ok: false, errors: collectErrors(parsed.error.issues), values }
  }

  const res = await apiFetch<{ id: number; message: string }>('/public-reports', {
    method: 'POST',
    body: JSON.stringify(parsed.data),
  })

  if (!res.ok) {
    if (res.status === 401) redirect('/login?next=/public-report/new')
    return { ok: false, message: res.detail, values }
  }

  revalidateTag('public-reports', { expire: 0 })
  redirect('/public-report/submitted')
}

export async function reportAbuseAction(
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const parsed = CreateAbuseReportBodySchema.safeParse({
    entityType: String(formData.get('entityType') ?? 'public-report'),
    entityId: String(formData.get('entityId') ?? ''),
    reason: String(formData.get('reason') ?? ''),
    note: String(formData.get('note') ?? '') || undefined,
    reporterContact: String(formData.get('reporterContact') ?? '') || undefined,
  })

  if (!parsed.success) {
    return { ok: false, errors: collectErrors(parsed.error.issues) }
  }

  // Deliberately unauthenticated: IT Rules 2021 requires a complaint mechanism
  // that anyone can use. Gating it behind a login would defeat the purpose.
  const res = await fetch(`${API}/abuse-reports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(parsed.data),
    cache: 'no-store',
  })

  if (!res.ok) {
    return { ok: false, message: 'शिकायत दर्ज नहीं हो सकी। कृपया दोबारा प्रयास करें।' }
  }

  return {
    ok: true,
    message: 'आपकी शिकायत दर्ज कर ली गई है। 24 घंटे में पावती भेजी जाएगी।',
  }
}

export async function toggleBookmarkAction(articleId: number, bookmarked: boolean) {
  const res = await apiFetch<{ ok: boolean }>(`/me/bookmarks/${articleId}`, {
    method: bookmarked ? 'DELETE' : 'POST',
  })
  if (!res.ok && res.status === 401) redirect('/login')
  return { bookmarked: !bookmarked }
}
