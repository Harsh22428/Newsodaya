import configPromise from './payload.config'
import { readFile } from 'node:fs/promises'

// A missing provider silently renders null around every admin page.
// Check the actual sanitized config against the map generated for this build.
const config = await configPromise
// Read the generated keys without importing browser modules (which include CSS).
const source = await readFile(
  new URL('./app/(payload)/admin/importMap.js', import.meta.url),
  'utf8',
)
const keys = new Set(Array.from(source.matchAll(/^\s*['"]([^'"]+)['"]\s*:/gm), (match) => match[1]))
for (const provider of config.admin.components.providers ?? []) {
  if (!provider) continue
  const path = typeof provider === 'string' ? provider : provider.path
  const exportName = typeof provider === 'object' ? provider.exportName : undefined
  const key = exportName ? `${path}#${exportName}` : path
  if (!keys.has(key)) {
    throw new Error(`Admin provider is missing from the generated import map: ${key}`)
  }
}
console.log('Admin provider import map verified')
