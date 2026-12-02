import { Controller, Get, Inject, Module, Query } from '@nestjs/common'
import { and, desc, eq, gte, isNotNull, lt, lte, or, sql, type SQL } from 'drizzle-orm'
import { ShortNewsQuerySchema } from '@newsodaya/types'
import { DB, type Db } from '../database/database.module'
import { cities, media, sections, shortNews, shortNewsVideos } from '../database/schema/payload'
import { CacheFor, Public, decodeCursor, encodeCursor } from '../common'

/**
 * शॉर्ट खबरें (PRD §6.4).
 *
 * A feed, never one page per flash. A 60-word item on its own URL is textbook
 * thin content and is one of the four things flagged as likely to get AdSense
 * rejected (ADSENSE §2.2) -- so there is deliberately no /short-news/:id here.
 */
@Controller('short-news')
export class ShortNewsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(30, 300)
  @Get()
  async list(@Query() query: Record<string, unknown>) {
    const parsed = ShortNewsQuerySchema.safeParse(query)
    const q = parsed.success ? parsed.data : ShortNewsQuerySchema.parse({})

    const conditions: SQL[] = [
      eq(shortNews.language, q.lang),
      isNotNull(shortNews.publishedAt),
      lt(shortNews.publishedAt, sql`now()`),
    ]

    // Dated archive: /short-news/2026-07-25/. Bounded in IST, because a
    // reader in Gonda means "yesterday" in their day, not UTC's.
    if (q.date) {
      conditions.push(
        gte(shortNews.publishedAt, sql`(${q.date}::date AT TIME ZONE 'Asia/Kolkata')`),
        lte(shortNews.publishedAt, sql`((${q.date}::date + 1) AT TIME ZONE 'Asia/Kolkata')`),
      )
    }

    if (q.city) {
      const [c] = await this.db.select().from(cities).where(eq(cities.slug, q.city)).limit(1)
      if (c) conditions.push(eq(shortNews.cityId, c.id))
    }

    const cur = decodeCursor(q.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(shortNews.publishedAt, new Date(cur.t)),
          and(eq(shortNews.publishedAt, new Date(cur.t)), lt(shortNews.id, cur.i)),
        )!,
      )
    }

    const rows = await this.db
      .select({
        id: shortNews.id,
        text: shortNews.text,
        isEditorial: shortNews.isEditorial,
        publishedAt: shortNews.publishedAt,
        language: shortNews.language,
        sectionId: shortNews.sectionId,
        sectionSlug: sections.slug,
        sectionNameHi: sections.nameHi,
        cityId: shortNews.cityId,
        citySlug: cities.slug,
        cityNameHi: cities.nameHi,
        cityNameEn: cities.nameEn,
        mediaUrl: media.url,
        mediaAlt: media.altHi,
        mediaThumb: media.sizesThumbUrl,
        mediaCard: media.sizesCardUrl,
        videoUrl: shortNewsVideos.url,
      })
      .from(shortNews)
      .leftJoin(sections, eq(shortNews.sectionId, sections.id))
      .leftJoin(cities, eq(shortNews.cityId, cities.id))
      .leftJoin(media, eq(shortNews.imageId, media.id))
      .leftJoin(shortNewsVideos, eq(shortNews.videoId, shortNewsVideos.id))
      .where(and(...conditions))
      .orderBy(desc(shortNews.publishedAt), desc(shortNews.id))
      .limit(q.limit + 1)

    const hasMore = rows.length > q.limit
    const page = hasMore ? rows.slice(0, q.limit) : rows
    const last = page[page.length - 1]

    return {
      data: page.map((r) => ({
        id: r.id,
        text: r.text ?? '',
        image: r.mediaUrl
          ? {
              url: r.mediaUrl,
              alt: r.mediaAlt ?? '',
              thumb: r.mediaThumb ?? undefined,
              card: r.mediaCard ?? undefined,
            }
          : null,
        videoUrl: r.videoUrl,
        section: r.sectionId
          ? { id: r.sectionId, slug: r.sectionSlug ?? '', name_hi: r.sectionNameHi ?? '' }
          : null,
        city: r.cityId
          ? { id: r.cityId, slug: r.citySlug ?? '', name_hi: r.cityNameHi, name_en: r.cityNameEn }
          : null,
        isEditorial: r.isEditorial ?? false,
        publishedAt: (r.publishedAt ?? new Date()).toISOString(),
        language: (r.language ?? 'hi') as 'hi' | 'en',
      })),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({ t: (last.publishedAt ?? new Date()).toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /** Dates that have flashes, for the archive picker. */
  @Public()
  @CacheFor(3600)
  @Get('dates')
  async dates(@Query('lang') lang = 'hi') {
    const rows = await this.db
      .select({
        day: sql<string>`to_char(${shortNews.publishedAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(shortNews)
      .where(and(eq(shortNews.language, lang), isNotNull(shortNews.publishedAt)))
      .groupBy(sql`1`)
      .orderBy(sql`1 DESC`)
      .limit(60)
    return rows
  }
}

@Module({ controllers: [ShortNewsController] })
export class ShortNewsModule {}
