'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { signupAction, type FormState } from '@/app/actions/auth'
import { Field } from '@/components/ui'

const initial: FormState = { ok: false }

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 disabled:opacity-60">
      {pending ? 'खाता बन रहा है…' : 'Sign'}
    </button>
  )
}

/**
 * Signup, matching the sketch's field list: नाम, फोन, Email, Location, Password,
 * then the consent checkbox and the Sign button.
 *
 * The consent checkbox is `required` in the markup AND validated server-side.
 * Under the DPDP Act consent has to be provable, and a client-side-only check
 * proves nothing -- the API records the acceptance timestamp and IP itself.
 */
export function SignupForm() {
  const [state, action] = useActionState(signupAction, initial)

  return (
    <form action={action} noValidate>
      {state.message && (
        <p role="alert" className="mb-4 rounded-md border border-[var(--breaking)] px-3 py-2 text-sm text-[var(--breaking)]">
          {state.message}
        </p>
      )}

      <Field label="नाम" error={state.errors?.name?.[0]}>
        <input name="name" required autoComplete="name" defaultValue={state.values?.name} placeholder="आपका पूरा नाम" />
      </Field>

      <Field
        label="फोन नंबर"
        hint="वैकल्पिक — OTP लॉगिन शुरू होने पर काम आएगा"
        error={state.errors?.phone?.[0]}
      >
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={state.values?.phone}
          placeholder="9XXXXXXXXX"
        />
      </Field>

      <Field label="ईमेल" error={state.errors?.email?.[0]}>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          placeholder="you@example.com"
        />
      </Field>

      <Field label="पासवर्ड" hint="कम से कम 8 अक्षर" error={state.errors?.password?.[0]}>
        <input name="password" type="password" autoComplete="new-password" required placeholder="••••••••" />
      </Field>

      {/* The sketch's Legal Information block, verbatim in intent. */}
      <div className="mt-6 rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-4">
        <h2 className="mb-2 text-sm font-semibold tracking-[0.08em] uppercase text-[var(--fg-faint)]">
          लीगल इनफार्मेशन
        </h2>
        <label className="flex items-start gap-2.5 text-sm">
          <input name="consentAccepted" type="checkbox" required className="mt-1 size-4 shrink-0 accent-[var(--dawn3)]" />
          <span>
            मैं{' '}
            <Link href="/p/terms" className="text-[var(--dawn3)] underline underline-offset-2">
              नियम व शर्तों
            </Link>{' '}
            और{' '}
            <Link href="/p/privacy-policy" className="text-[var(--dawn3)] underline underline-offset-2">
              गोपनीयता की नीति
            </Link>{' '}
            से सहमत हूँ।
          </span>
        </label>
        {state.errors?.consentAccepted?.[0] && (
          <p role="alert" className="mt-2 text-xs text-[var(--breaking)]">
            {state.errors.consentAccepted[0]}
          </p>
        )}
      </div>

      <div className="mt-5">
        <Submit />
      </div>
    </form>
  )
}
