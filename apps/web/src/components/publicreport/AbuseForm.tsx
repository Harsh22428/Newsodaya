'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { ABUSE_REASONS, ABUSE_REASON_LABELS } from '@newsodaya/types'
import { reportAbuseAction, type ReportFormState } from '@/app/actions/reports'
import { Field } from '@/components/ui'

const initial: ReportFormState = { ok: false }

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 disabled:opacity-60">
      {pending ? 'भेजा जा रहा है…' : 'शिकायत भेजें'}
    </button>
  )
}

export function AbuseForm({
  entityType,
  entityId,
}: {
  entityType: 'public-report' | 'article' | 'short-news'
  entityId: string
}) {
  const [state, action] = useActionState(reportAbuseAction, initial)

  if (state.ok) {
    return (
      <p role="status" className="rounded-md border border-[var(--ok)] px-4 py-3 text-sm text-[var(--ok)]">
        {state.message}
      </p>
    )
  }

  return (
    <form action={action} noValidate>
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />

      {state.message && (
        <p role="alert" className="mb-4 rounded-md border border-[var(--breaking)] px-3 py-2 text-sm text-[var(--breaking)]">
          {state.message}
        </p>
      )}

      <Field label="कारण" error={state.errors?.reason?.[0]}>
        <select name="reason" required defaultValue="">
          <option value="" disabled>
            कारण चुनें…
          </option>
          {ABUSE_REASONS.map((r) => (
            <option key={r} value={r}>
              {ABUSE_REASON_LABELS[r]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="विवरण" hint="वैकल्पिक, अधिकतम 1000 अक्षर" error={state.errors?.note?.[0]}>
        <textarea name="note" rows={4} maxLength={1000} placeholder="समस्या क्या है, संक्षेप में बताएँ।" />
      </Field>

      <Field
        label="आपका संपर्क"
        hint="वैकल्पिक — निपटारे की सूचना भेजने के लिए"
        error={state.errors?.reporterContact?.[0]}
      >
        <input name="reporterContact" maxLength={160} placeholder="ईमेल या फोन" />
      </Field>

      <Submit />
    </form>
  )
}
