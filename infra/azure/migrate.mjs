import { spawnSync } from 'node:child_process'

for (const key of ['DATABASE_URI', 'DATABASE_URL', 'PAYLOAD_SECRET']) {
  if (!process.env[key]) throw new Error(`${key} is required`)
}
for (const workspace of ['@newsodaya/cms', '@newsodaya/api']) {
  const result = spawnSync('pnpm', ['--filter', workspace, 'db:migrate'], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production', PAYLOAD_PUSH: 'false' },
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
