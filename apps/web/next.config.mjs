import path from 'node:path'
import { fileURLToPath } from 'node:url'

const monorepoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** @type {import('next').NextConfig} */
export default {
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  transpilePackages: ['@newsodaya/ui-tokens'],
  images: {
    // Discover wants >=1200px wide; these are the widths the layout actually
    // requests, so nothing larger is generated for no reason.
    deviceSizes: [360, 420, 640, 828, 1080, 1200, 1600],
    imageSizes: [80, 120, 240, 320],
    formats: ['image/avif', 'image/webp'],
  },
  poweredByHeader: false,
  // Trailing slashes match the URL scheme in PRD 5.2 (/crime/, /lucknow/).
  trailingSlash: false,
}
