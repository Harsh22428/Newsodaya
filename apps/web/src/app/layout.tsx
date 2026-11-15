import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import { sans, serif } from './fonts'
import '@/styles/globals.css'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Newsodaya — सच की पहली किरण',
    template: '%s — Newsodaya',
  },
  description:
    'हिन्दी में स्थानीय, राज्य और राष्ट्रीय खबरें। शॉर्ट खबरें, पब्लिक रिपोर्ट, राशिफल और जॉब्स — एक ही जगह।',
  applicationName: 'Newsodaya',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      // Without max-image-preview:large, Discover renders a small card and
      // the CTR collapses. It is effectively mandatory (ARCHITECTURE.md §6).
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'Newsodaya',
    locale: 'hi_IN',
    alternateLocale: 'en_IN',
  },
  // Controls the WhatsApp share preview, which is the single most important
  // share surface in this market.
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
  // iOS ignores the manifest for these two; without them an installed copy
  // opens in Safari with the address bar.
  appleWebApp: { capable: true, title: 'न्यूज़ोदय', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Tells the browser both palettes exist, so form controls and scrollbars
  // match before any CSS runs.
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf7f2' },
    { media: '(prefers-color-scheme: dark)', color: '#16121c' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning is required: next-themes writes data-theme on
    // <html> in a blocking inline script before React hydrates, so the server
    // markup legitimately differs from the first client render.
    <html lang="hi" suppressHydrationWarning className={`${sans.variable} ${serif.variable}`}>
      <head>
        {process.env.NODE_ENV === 'development' && (
          <Script
            src="//unpkg.com/react-grab/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </head>
      <body className="font-body antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
