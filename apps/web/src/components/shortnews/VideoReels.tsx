'use client'

import { useEffect, useRef, useState } from 'react'
import type { Article } from '@newsodaya/types'
import { VideoPlayer } from '@/components/formats/VideoPlayer'

type Reel = Pick<Article, 'id' | 'title' | 'heroImage' | 'videoUrl' | 'videoDuration' | 'standfirst'>

export function VideoReels({ videos }: { videos: Reel[] }) {
  const container = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index))
      }
    }, { root: container.current, threshold: 0.6 })
    container.current?.querySelectorAll('[data-index]').forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={container} className="mx-auto h-[78dvh] max-w-[440px] snap-y snap-mandatory overflow-y-auto rounded-lg bg-[#101114] text-white" aria-label="शॉर्ट वीडियो रील" tabIndex={0}>
      {videos.map((video, index) => (
        <article key={video.id} id={`video-${video.id}`} data-index={index} className="flex h-full snap-start snap-always flex-col justify-center">
          <div className="flex min-h-0 flex-1 items-center [&>video]:max-h-full [&>video]:rounded-none [&>video]:object-contain [&>button]:rounded-none [&>iframe]:rounded-none">
            {active === index && video.videoUrl && <VideoPlayer url={video.videoUrl} title={video.title} poster={video.heroImage?.url} duration={video.videoDuration} />}
          </div>
          <div className="p-5">
            <p className="mb-2 text-xs text-white/60">{index + 1} / {videos.length}</p>
            <h2 className="font-display text-xl font-bold leading-snug">{video.title}</h2>
            {video.standfirst && <p className="mt-2 line-clamp-3 text-sm text-white/75">{video.standfirst}</p>}
          </div>
        </article>
      ))}
    </div>
  )
}
