import { Body, Controller, Inject, Module, Post, Req } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { sql } from 'drizzle-orm'
import type { Request } from 'express'
import { z } from 'zod'
import { CurrentUser, Public, ZodValidationPipe } from '../common'
import { DB, type Db } from '../database/database.module'
import { userReadEvent } from '../database/schema/app'

const EventSchema = z.object({
  entityType: z.enum(['article', 'short-news', 'public-report']),
  entityId: z.coerce.number().int(),
  sectionId: z.coerce.number().int().optional(),
  cityId: z.coerce.number().int().optional(),
  dwellMs: z.coerce.number().int().min(0).max(3_600_000).optional(),
  /** scroll >= 80%, per PRD §9's article_read_complete */
  completed: z.boolean().default(false),
  at: z.string().optional(),
})

const BatchSchema = z.object({
  deviceId: z.string().max(64).optional(),
  events: z.array(EventSchema).min(1).max(50),
})

type Batch = z.infer<typeof BatchSchema>

/**
 * Read/dwell events -- the interest profile behind the sketch's note about
 * tracking what a reader opens.
 *
 * Batched on purpose: one request per article view would be a request per
 * scroll on a feed. The client buffers and flushes.
 *
 * PRD §9 is explicit that this exists because ad blockers and low-end Androids
 * eat 20-30% of client-side analytics -- GA4 alone would undercount the
 * audience we are selling.
 *
 * Anonymous events are accepted (deviceId only); signal from logged-out
 * readers is most of the signal.
 */
@Controller('events')
export class EventsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post()
  async ingest(
    @Body(new ZodValidationPipe(BatchSchema)) body: Batch,
    @Req() _req: Request,
    @CurrentUser('id') userId?: number,
  ) {
    await this.db.insert(userReadEvent).values(
      body.events.map((e) => ({
        userId: userId ?? null,
        deviceId: body.deviceId ?? null,
        entityType: e.entityType,
        entityId: e.entityId,
        sectionId: e.sectionId ?? null,
        cityId: e.cityId ?? null,
        dwellMs: e.dwellMs ?? null,
        completed: e.completed,
        readAt: e.at ? new Date(e.at) : new Date(),
      })),
    )

    // Fire-and-forget view counter. Approximate by design -- exact counts are
    // not worth a synchronous write on the hot read path.
    const articleIds = body.events.filter((e) => e.entityType === 'article').map((e) => e.entityId)
    if (articleIds.length) {
      await this.db.execute(
        sql`UPDATE payload.articles
            SET view_count = COALESCE(view_count, 0) + 1
            WHERE id = ANY(${articleIds})`,
      )
    }

    return { ok: true, accepted: body.events.length }
  }
}

@Module({ controllers: [EventsController] })
export class EventsModule {}
