'use client'

import { useEffect, useState } from 'react'
import type { Quiz } from '@newsodaya/types'

/**
 * One quiz question.
 *
 * The answer is remembered on the device, so a reader who comes back sees
 * what they chose rather than a fresh question they can keep retrying. There
 * is no account and no score sent anywhere; this is a reason to open the site
 * tomorrow, not a leaderboard.
 */
export function QuizCard({ quiz, compact = false }: { quiz: Quiz; compact?: boolean }) {
  const key = `nd:quiz:${quiz.id}`
  const [picked, setPicked] = useState<number | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem(key)
    if (saved !== null && /^\d$/.test(saved)) setPicked(Number(saved))
  }, [key])

  const choose = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    try {
      localStorage.setItem(key, String(i))
    } catch {
      // Private mode: the answer simply is not remembered.
    }
  }

  const answered = picked !== null
  const correct = picked === quiz.answerIndex

  return (
    <div>
      <p className={`font-display font-bold ${compact ? 'text-base leading-snug' : 'text-xl leading-snug'}`}>
        {quiz.question}
      </p>
      <ul className="mt-3 space-y-2">
        {quiz.options.map((opt, i) => {
          const isAnswer = i === quiz.answerIndex
          const state = !answered
            ? 'border-[var(--border)] hover:border-[var(--dawn2)]'
            : isAnswer
              ? 'border-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] font-semibold'
              : i === picked
                ? 'border-[var(--breaking)] bg-[color-mix(in_srgb,var(--breaking)_9%,transparent)]'
                : 'border-[var(--border)] opacity-60'
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => choose(i)}
                disabled={answered}
                className={`flex w-full items-center gap-2.5 rounded-md border bg-[var(--surface)] px-3 py-2.5 text-left text-base transition-colors ${state}`}
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">
                  {answered && isAnswer ? '✓' : answered && i === picked ? '✕' : 'कखगघ'[i]}
                </span>
                {opt}
              </button>
            </li>
          )
        })}
      </ul>
      {/* aria-live so a screen reader hears the result of the tap. */}
      <p aria-live="polite" className="mt-3 min-h-6 text-sm">
        {answered && (
          <>
            <b className={correct ? 'text-[var(--ok)]' : 'text-[var(--breaking)]'}>
              {correct ? 'सही जवाब!' : 'गलत जवाब।'}
            </b>{' '}
            <span className="text-[var(--fg-soft)]">{quiz.explanation}</span>
          </>
        )}
      </p>
    </div>
  )
}
