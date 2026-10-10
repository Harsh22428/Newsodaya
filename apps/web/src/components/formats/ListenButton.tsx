'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * "सुनें" — reads the story aloud with the phone's own Hindi voice.
 *
 * The browser's speech engine, not an audio file: nothing to record, store or
 * download, and it works offline once the page is open. It is for the reader
 * on a bus, and for the one who finds a long page of Devanagari slow going.
 *
 * Renders nothing where the browser has no speech synthesis, so there is
 * never a dead button. The text is read from the article's own DOM rather
 * than passed as a prop, so the story is not shipped to the client twice.
 */
export function ListenButton({ selector, lang = 'hi' }: { selector: string; lang?: 'hi' | 'en' }) {
  const [supported, setSupported] = useState(false)
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle')
  const queue = useRef<string[]>([])

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window)
    // Navigating away must stop the voice: it otherwise keeps reading the
    // previous story over the next page.
    return () => window.speechSynthesis?.cancel()
  }, [])

  if (!supported) return null

  const speakNext = () => {
    const text = queue.current.shift()
    if (!text) {
      setState('idle')
      return
    }
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang === 'en' ? 'en-IN' : 'hi-IN'
    u.rate = 0.95
    u.onend = speakNext
    u.onerror = () => setState('idle')
    window.speechSynthesis.speak(u)
  }

  const start = () => {
    const root = document.querySelector(selector)
    if (!root) return
    // One utterance per paragraph: engines cut off long utterances (Chrome
    // at about 15 seconds), and pausing lands on a paragraph break.
    queue.current = [...root.querySelectorAll('h1, [data-listen], p, li')]
      .filter((el) => !el.closest('[data-nolisten]'))
      .map((el) => (el.textContent ?? '').trim())
      .filter((t) => t.length > 1)
    window.speechSynthesis.cancel()
    setState('playing')
    speakNext()
  }

  const toggle = () => {
    if (state === 'idle') start()
    else if (state === 'playing') {
      window.speechSynthesis.pause()
      setState('paused')
    } else {
      window.speechSynthesis.resume()
      setState('playing')
    }
  }

  const stop = () => {
    queue.current = []
    window.speechSynthesis.cancel()
    setState('idle')
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={state === 'playing'}
        className="btn btn-ghost gap-1.5 px-2.5 py-1 text-xs"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
          <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z" fill="currentColor" />
          {state !== 'paused' && (
            <path
              d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </svg>
        {state === 'idle' ? 'सुनें' : state === 'playing' ? 'रोकें' : 'जारी रखें'}
      </button>
      {state !== 'idle' && (
        <button type="button" onClick={stop} className="btn btn-ghost px-2 py-1 text-xs" aria-label="सुनना बंद करें">
          ✕
        </button>
      )}
    </span>
  )
}
