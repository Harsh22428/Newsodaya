/*
 * Newsodaya service worker.
 *
 * Deliberately small. It does three things:
 *
 *   1. Makes the site installable (a fetch handler is part of the criteria).
 *   2. Shows an offline page instead of the browser's dinosaur when a
 *      navigation fails -- a reader on a train should be told, in Hindi, that
 *      the network is gone, with a way back.
 *   3. Displays push notifications and opens the story on tap.
 *
 * It does NOT cache articles or the home page. News that is an hour stale and
 * presented as current is worse than an honest offline page, and a cached
 * front page is how a publisher ends up showing yesterday's breaking box.
 */
const OFFLINE_URL = '/offline'
const CACHE = 'nd-shell-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  // Only page navigations. Everything else goes straight to the network,
  // untouched -- no risk of serving a stale script or image.
  if (event.request.mode !== 'navigate') return
  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await caches.match(OFFLINE_URL)
      return cached ?? Response.error()
    }),
  )
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'Newsodaya', body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'न्यूज़ोदय'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      image: data.image || undefined,
      // One notification per story: a second push for the same story
      // replaces the first instead of stacking.
      tag: data.tag || data.url || 'newsodaya',
      data: { url: data.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
