'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Two-step delete.
 *
 * Deliberately requires typing a confirmation word rather than clicking a
 * second button: this is irreversible, and an accidental double-tap on a phone
 * should not end an account.
 */
const CONFIRM_WORD = 'हटाएँ'

export function DeleteAccountButton() {
  const [arming, setArming] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (!arming) {
    return (
      <button
        type="button"
        onClick={() => setArming(true)}
        className="btn btn-ghost border-[var(--breaking)] px-4 py-2 text-sm text-[var(--breaking)]"
      >
        खाता हटाएँ
      </button>
    )
  }

  const confirm = () => {
    if (typed.trim() !== CONFIRM_WORD) {
      setError(`पुष्टि के लिए "${CONFIRM_WORD}" लिखें।`)
      return
    }
    start(async () => {
      const res = await fetch('/api/account', { method: 'DELETE' })
      if (res.ok) {
        router.push('/')
        router.refresh()
      } else {
        setError('खाता नहीं हटाया जा सका। दोबारा कोशिश करें।')
      }
    })
  }

  return (
    <div className="field">
      <label className="mb-1.5 block text-sm">
        पुष्टि के लिए <b>{CONFIRM_WORD}</b> लिखें
      </label>
      <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={CONFIRM_WORD} />
      {error && (
        <p role="alert" className="mt-1 text-xs text-[var(--breaking)]">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={confirm}
          disabled={pending}
          className="btn btn-primary bg-[var(--breaking)] px-4 py-2 text-sm disabled:opacity-60"
        >
          {pending ? 'हटाया जा रहा है…' : 'हाँ, खाता हटाएँ'}
        </button>
        <button type="button" onClick={() => setArming(false)} className="btn btn-ghost px-4 py-2 text-sm">
          रद्द करें
        </button>
      </div>
    </div>
  )
}
