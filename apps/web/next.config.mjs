import path from 'node:path'
import { fileURLToPath } from 'node:url'

const monorepoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// Where uploaded media lives. With local-disk storage (development) Payload
// serves it itself at /api/media/file/*, so those paths are proxied to the
// CMS and stay same-origin. With object storage the URLs are absolute and
// MEDIA_HOST names the bucket's public host for next/image.
const MEDIA_ORIGIN = process.env.MEDIA_ORIGIN ?? 'http://localhost:3001'
const MEDIA_HOST = process.env.NEXT_PUBLIC_MEDIA_HOST

/** @type {import('next').NextConfig} */
export default {
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.newsodaya.com' }],
        destination: 'https://newsodaya.com/:path*',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      { source: '/api/media/:path*', destination: `${MEDIA_ORIGIN}/api/media/:path*` },
      {
        source: '/api/short-news-videos/file/:path*',
        destination: `${MEDIA_ORIGIN}/api/short-news-videos/file/:path*`,
      },
    ]
  },
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    '/*': ['../../node_modules/.pnpm/@swc+helpers@*/node_modules/@swc/helpers/**/*'],
  },
  transpilePackages: ['@newsodaya/ui-tokens'],
  images: {
    // Discover wants >=1200px wide; these are the widths the layout actually
    // requests, so nothing larger is generated for no reason.
    deviceSizes: [360, 420, 640, 828, 1080, 1200, 1600],
    imageSizes: [80, 120, 240, 320],
    formats: ['image/avif', 'image/webp'],
    remotePatterns: MEDIA_HOST ? [{ protocol: 'https', hostname: MEDIA_HOST }] : [],
  },
  poweredByHeader: false,
  // Trailing slashes match the URL scheme in PRD 5.2 (/crime/, /lucknow/).
  trailingSlash: false,
}
