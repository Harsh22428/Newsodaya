'use client'

import { useState } from 'react'

/** The 11-character id from any of YouTube's URL shapes, or null. */
function youtubeId(url: string): string | null {
  const m =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url)
  return m?.[1] ?? null
}

/**
 * A video that costs nothing until it is played.
 *
 * The poster is our own photograph and the play button is ours. YouTube's
 * iframe -- about 1 MB of script before a single frame -- is only created on
 * the tap, and from the no-cookie domain. On the connections this site is
 * built for, an eager embed would be most of the page's weight for a video
 * most readers scroll past.
 *
 * Anything that is not a YouTube link is treated as a direct file and played
 * with the browser's own player, `preload="none"` for the same reason.
 */
export function VideoPlayer({
  url,
  poster,
  title,
  duration,
}: {
  url: string
  poster?: string | null
  title: string
  duration?: string | null
}) {
  const [playing, setPlaying] = useState(false)
  const yt = youtubeId(url)

  if (!yt) {
    return (
      <video
        className="aspect-video w-full rounded-md bg-black"
        controls
        preload="none"
        playsInline
        poster={poster ?? undefined}
        src={url}
        title={title}
      />
    )
  }

  if (playing) {
    return (
      <iframe
        className="aspect-video w-full rounded-md bg-black"
        src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`}
        title={title}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-md bg-black"
      aria-label={`वीडियो चलाएँ: ${title}`}
    >
      {poster && (
        // Plain img: the poster is already a sized webp from the CMS, and
        // this component must not pull next/image into the client bundle.
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      )}
      <span className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/10">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-[var(--breaking)] text-white shadow-lg transition-transform group-hover:scale-105">
          <svg width="22" height="22" viewBox="0 0 10 10" aria-hidden focusable="false">
            <path d="M2 0.8v8.4L9 5 2 0.8Z" fill="currentColor" />
          </svg>
        </span>
      </span>
      {duration && (
        <span className="absolute right-2 bottom-2 rounded-xs bg-black/75 px-2 py-1 text-xs font-bold text-white">
          {duration}
        </span>
      )}
    </button>
  )
}
