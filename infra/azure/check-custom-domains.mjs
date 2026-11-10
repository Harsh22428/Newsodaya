import { spawnSync } from 'node:child_process'

const expected = [
  {
    app: 'newsodaya-api',
    hosts: ['api.newsodaya.com'],
    env: { PAYLOAD_URL: 'https://cms.newsodaya.com' },
  },
  {
    app: 'newsodaya-cms',
    hosts: ['cms.newsodaya.com'],
    env: {
      PAYLOAD_PUBLIC_SERVER_URL: 'https://cms.newsodaya.com',
      NEXT_PUBLIC_SITE_URL: 'https://newsodaya.com',
    },
  },
  {
    app: 'newsodaya-web',
    hosts: ['newsodaya.com', 'www.newsodaya.com'],
    env: {
      NEXT_PUBLIC_SITE_URL: 'https://newsodaya.com',
      API_INTERNAL_URL: 'https://api.newsodaya.com/v1',
      MEDIA_ORIGIN: 'https://cms.newsodaya.com',
    },
  },
]
const deadline = Date.now() + (process.argv.includes('--wait') ? 20 * 60_000 : 0)
while (true) {
  let ready = true
  for (const target of expected) {
    const result = spawnSync(
      'az',
      ['containerapp', 'show', '-g', 'rg-newsodaya-pilot', '-n', target.app, '-o', 'json'],
      { encoding: 'utf8' },
    )
    if (result.status !== 0) throw new Error(`Unable to read ${target.app} configuration`)
    const app = JSON.parse(result.stdout)
    const domains = app.properties.configuration.ingress.customDomains ?? []
    const env = app.properties.template.containers[0].env ?? []
    const bound = target.hosts.every((host) =>
      domains.some((domain) => domain.name === host && domain.bindingType === 'SniEnabled'),
    )
    const configured = Object.entries(target.env).every(([name, value]) =>
      env.some((item) => item.name === name && item.value === value),
    )
    if (!bound || !configured) {
      ready = false
      console.log(`${target.app}: waiting for secured domains and production origins`)
    }
  }
  if (ready) {
    console.log('Custom domain bindings and runtime origins verified')
    break
  }
  if (Date.now() >= deadline) throw new Error('Custom domain setup is not ready for deployment')
  await new Promise((resolve) => setTimeout(resolve, 30_000))
}
