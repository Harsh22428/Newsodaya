/**
 * Edits an article so the publish hook fires, to prove the CMS -> web cache
 * purge actually reaches the site.
 *
 *   pnpm --filter @newsodaya/cms touch
 *
 * Development only. This is the loop behind "static speed, live news"
 * (ARCHITECTURE.md §2) and it is easy to break silently -- a wrong secret or a
 * wrong URL just logs and moves on, by design, so an editor is never blocked
 * from publishing by a dead cache.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

const SLUG = process.argv[2] ?? 'saryu-jalstar-gonda-badh'

async function main() {
  const payload = await getPayload({ config })

  const found = await payload.find({
    collection: 'articles',
    where: { slug: { equals: SLUG } },
    limit: 1,
  })

  const doc = found.docs[0]
  if (!doc) {
    payload.logger.error(`[touch] no article with slug "${SLUG}"`)
    process.exit(1)
  }

  const stamp = new Date().toISOString().slice(11, 19)
  await payload.update({
    collection: 'articles',
    id: doc.id,
    data: { seoDescription: `touched ${stamp}` },
  })

  payload.logger.info(`[touch] edited article ${doc.id} — a revalidate call should have fired`)
  process.exit(0)
}

main().catch((err) => {
  console.error('[touch] failed:', err)
  process.exit(1)
})
