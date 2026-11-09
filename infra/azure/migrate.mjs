import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

for (const key of ['DATABASE_URI', 'DATABASE_URL', 'PAYLOAD_SECRET']) {
  if (!process.env[key]) throw new Error(`${key} is required`)
}
const root = new URL('../../', import.meta.url)
const steps = [
  ['apps/cms/', ['node_modules/payload/bin.js', 'migrate']],
  ['apps/api/', ['node_modules/drizzle-kit/bin.cjs', 'migrate']],
  ['apps/api/', ['scripts/verify-migration.mjs']],
]
for (const [directory, args] of steps) {
  const result = spawnSync(process.execPath, args, {
    cwd: fileURLToPath(new URL(directory, root)),
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production', PAYLOAD_PUSH: 'false' },
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
