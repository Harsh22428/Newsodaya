'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { loginAction, type FormState } from '@/app/actions/auth'
import { Field } from '@/components/ui'

const initial: FormState = { ok: false }

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 disabled:opacity-60">
      {pending ? 'रुकिए…' : label}
    </button>
  )
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, initial)

  return (
    // No onSubmit handler and no preventDefault: this posts as a plain form if
    // JS has not loaded yet, which on a budget Android is a real state.
    <form action={action} noValidate>
      {next && <input type="hidden" name="next" value={next} />}

      {state.message && (
        <p role="alert" className="mb-4 rounded-md border border-[var(--breaking)] px-3 py-2 text-sm text-[var(--breaking)]">
          {state.message}
        </p>
      )}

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

      <Field label="पासवर्ड" error={state.errors?.password?.[0]}>
        <input name="password" type="password" autoComplete="current-password" required placeholder="••••••••" />
      </Field>

      <Submit label="लॉगिन" />

      <p className="mt-4 text-xs text-[var(--fg-faint)]">
        मोबाइल OTP से लॉगिन जल्द आ रहा है।
      </p>
    </form>
  )
}
