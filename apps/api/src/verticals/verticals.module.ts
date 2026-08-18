import { Controller, Get, Inject, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { and, asc, desc, eq, gte, isNotNull, lt, or, sql, type SQL } from 'drizzle-orm'
import { DB, type Db } from '../database/database.module'
import { adhyatmPosts, jobPosts, media, states } from '../database/schema/payload'
import { CacheFor, Public, decodeCursor, encodeCursor } from '../common'

/** जॉब्स (PRD §6.8). Structured so it can carry JobPosting schema later. */
@Controller('jobs')
export class JobsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(600, 1800)
  @Get()
  async list(@Query() query: Record<string, string>) {
    const limit = Math.min(Number(query.limit) || 20, 50)
    const conditions: SQL[] = [
      eq(jobPosts.status, 'published'),
      isNotNull(jobPosts.publishedAt),
      lt(jobPosts.publishedAt, sql`now()`),
    ]

    // A job whose deadline has passed is noise, not content -- and an expired
    // listing indexed by Google is a bad landing page.
    if (query.includeExpired !== 'true') {
      conditions.push(or(gte(jobPosts.lastDate, sql`now()`), sql`${jobPosts.lastDate} IS NULL`)!)
    }

    if (query.state) {
      const [s] = await this.db.select().from(states).where(eq(states.slug, query.state)).limit(1)
      if (s) conditions.push(eq(jobPosts.stateId, s.id))
    }

    const cur = decodeCursor(query.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(jobPosts.publishedAt, new Date(cur.t)),
          and(eq(jobPosts.publishedAt, new Date(cur.t)), lt(jobPosts.id, cur.i)),
        )!,
      )
    }

    const rows = await this.db
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        slug: jobPosts.slug,
        department: jobPosts.department,
        qualification: jobPosts.qualification,
        vacancies: jobPosts.vacancies,
        lastDate: jobPosts.lastDate,
        applyUrl: jobPosts.applyUrl,
        publishedAt: jobPosts.publishedAt,
        stateId: jobPosts.stateId,
        stateNameHi: states.nameHi,
        stateNameEn: states.nameEn,
      })
      .from(jobPosts)
      .leftJoin(states, eq(jobPosts.stateId, states.id))
      .where(and(...conditions))
      // Soonest deadline first: a job closing tomorrow is more useful than one
      // closing next month, regardless of which was posted first.
      .orderBy(asc(jobPosts.lastDate), desc(jobPosts.publishedAt))
      .limit(limit + 1)

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const last = page[page.length - 1]

    return {
      data: page.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title ?? '',
        department: r.department,
        qualification: r.qualification,
        vacancies: r.vacancies ? Number(r.vacancies) : null,
        lastDate: r.lastDate?.toISOString() ?? null,
        applyUrl: r.applyUrl,
        state: r.stateId ? { id: r.stateId, name_hi: r.stateNameHi, name_en: r.stateNameEn } : null,
        publishedAt: (r.publishedAt ?? new Date()).toISOString(),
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
}

/** अध्यात्म — पूजा विधि, व्रत/त्योहार, मंदिर, आरती (PRD §6.6). */
@Controller('adhyatm')
export class AdhyatmController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(1800, 3600)
  @Get()
  async list(@Query() query: Record<string, string>) {
    const limit = Math.min(Number(query.limit) || 20, 50)
    const conditions: SQL[] = [
      eq(adhyatmPosts.status, 'published'),
      eq(adhyatmPosts.language, query.lang === 'en' ? 'en' : 'hi'),
      isNotNull(adhyatmPosts.publishedAt),
      lt(adhyatmPosts.publishedAt, sql`now()`),
    ]
    if (query.type) conditions.push(eq(adhyatmPosts.type, query.type))

    const cur = decodeCursor(query.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(adhyatmPosts.publishedAt, new Date(cur.t)),
          and(eq(adhyatmPosts.publishedAt, new Date(cur.t)), lt(adhyatmPosts.id, cur.i)),
        )!,
      )
    }

    const rows = await this.db
      .select({
        id: adhyatmPosts.id,
        title: adhyatmPosts.title,
        slug: adhyatmPosts.slug,
        type: adhyatmPosts.type,
        publishedAt: adhyatmPosts.publishedAt,
        language: adhyatmPosts.language,
        mediaUrl: media.url,
        mediaAlt: media.altHi,
        mediaCard: media.sizesCardUrl,
        mediaThumb: media.sizesThumbUrl,
      })
      .from(adhyatmPosts)
      .leftJoin(media, eq(adhyatmPosts.imageId, media.id))
      .where(and(...conditions))
      .orderBy(desc(adhyatmPosts.publishedAt), desc(adhyatmPosts.id))
      .limit(limit + 1)

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const last = page[page.length - 1]

    return {
      data: page.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title ?? '',
        type: r.type,
        image: r.mediaUrl
          ? {
              url: r.mediaUrl,
              alt: r.mediaAlt ?? '',
              card: r.mediaCard ?? undefined,
              thumb: r.mediaThumb ?? undefined,
            }
          : null,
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

  @Public()
  @CacheFor(1800, 3600)
  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const [row] = await this.db
      .select({
        id: adhyatmPosts.id,
        title: adhyatmPosts.title,
        slug: adhyatmPosts.slug,
        type: adhyatmPosts.type,
        body: adhyatmPosts.body,
        publishedAt: adhyatmPosts.publishedAt,
        language: adhyatmPosts.language,
        mediaUrl: media.url,
        mediaAlt: media.altHi,
        media16x9: media.sizesW16x9Url,
      })
      .from(adhyatmPosts)
      .leftJoin(media, eq(adhyatmPosts.imageId, media.id))
      .where(and(eq(adhyatmPosts.slug, slug), eq(adhyatmPosts.status, 'published')))
      .limit(1)

    if (!row) throw new NotFoundException('यह पोस्ट उपलब्ध नहीं है।')

    return {
      id: row.id,
      slug: row.slug,
      title: row.title ?? '',
      type: row.type,
      body: row.body ?? null,
      image: row.mediaUrl
        ? { url: row.mediaUrl, alt: row.mediaAlt ?? '', w16x9: row.media16x9 ?? undefined }
        : null,
      publishedAt: (row.publishedAt ?? new Date()).toISOString(),
      language: (row.language ?? 'hi') as 'hi' | 'en',
    }
  }
}

@Module({ controllers: [JobsController, AdhyatmController] })
export class VerticalsModule {}
