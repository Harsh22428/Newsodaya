import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { withPayload } from '@payloadcms/next/withPayload'

// fileURLToPath, not new URL().pathname -- the latter yields "/D:/..." on
// Windows, which Turbopack cannot canonicalize.
const monorepoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Needed so `standalone` traces workspace packages outside apps/cms.
  outputFileTracingRoot: monorepoRoot,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
