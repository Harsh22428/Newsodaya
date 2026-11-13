import type { MetadataRoute } from 'next'

/**
 * Web app manifest: what makes "Add to Home screen" produce an app-shaped
 * thing rather than a bookmark.
 *
 * `display: standalone` with our own header means no browser chrome, so the
 * in-page navigation has to be complete on its own -- it is: the bottom tab
 * bar and the section nav are on every page.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'न्यूज़ोदय — Newsodaya',
    short_name: 'न्यूज़ोदय',
    description: 'हिन्दी में स्थानीय, राज्य और राष्ट्रीय खबरें।',
    lang: 'hi',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#faf7f2',
    theme_color: '#d61f26',
    categories: ['news'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'शॉर्ट खबरें', url: '/short-news' },
      { name: 'राशिफल', url: '/rashifal' },
      { name: 'वीडियो', url: '/video' },
    ],
  }
}
