import {
  Body,
  Controller,
  Get,
  Inject,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { and, asc, desc, eq, ilike, inArray, isNotNull, lt, sql } from 'drizzle-orm'
import { z } from 'zod'
import { DB, type Db } from '../database/database.module'
import {
  articles,
  cartoons,
  cities,
  media,
  quizzes,
  quizzesOptions,
  sections,
  webStories,
  webStoriesSlides,
} from '../database/schema/payload'
import { pushSubscription } from '../database/schema/app'
import { CacheFor, Public, ZodValidationPipe } from '../common'

const image = (m: {
  url: string | null
  altHi: string | null
  card?: string | null
  w16x9?: string | null
  w4x3?: string | null
}) =>
  m.url
    ? {
        url: m.url,
        alt: m.altHi ?? '',
        card: m.card ?? undefined,
        w16x9: m.w16x9 ?? undefined,
        w4x3: m.w4x3 ?? undefined,
      }
    : null

/** वेब स्टोरीज़. */
@Controller('web-stories')
export class WebStoriesController {
  constructor(@Inject(DB) private readonly db: Db) {}

  private published(lang: string) {
    return and(
      eq(webStories.language, lang === 'en' ? 'en' : 'hi'),
      isNotNull(webStories.publishedAt),
      lt(webStories.publishedAt, sql`now()`),
    )
  }

  @Public()
  @CacheFor(300, 1800)
  @Get()
  async list(@Query() query: Record<string, string>) {
    const limit = Math.min(Number(query.limit) || 12, 30)
    const rows = await this.db
      .select({
        id: webStories.id,
        slug: webStories.slug,
        title: webStories.title,
        publishedAt: webStories.publishedAt,
        url: media.url,
        altHi: media.altHi,
        card: media.sizesCardUrl,
        w4x3: media.sizesW4x3Url,
        slideCount: sql<number>`(
          select count(*)::int from payload.web_stories_slides s where s._parent_id = ${webStories.id}
        )`,
      })
      .from(webStories)
      .leftJoin(media, eq(webStories.coverId, media.id))
      .where(this.published(query.lang ?? 'hi'))
      .orderBy(desc(webStories.publishedAt))
      .limit(limit)

    return {
      data: rows.map((r) => ({
        id: r.id,
        slug: r.slug ?? '',
        title: r.title ?? '',
        cover: image(r),
        slideCount: Number(r.slideCount ?? 0),
        publishedAt: (r.publishedAt ?? new Date()).toISOString(),
      })),
      meta: { nextCursor: null, count: rows.length },
    }
  }

  @Public()
  @CacheFor(600, 3600)
  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const [row] = await this.db
      .select({
        id: webStories.id,
        slug: webStories.slug,
        title: webStories.title,
        publishedAt: webStories.publishedAt,
        url: media.url,
        altHi: media.altHi,
        card: media.sizesCardUrl,
        w4x3: media.sizesW4x3Url,
      })
      .from(webStories)
      .leftJoin(media, eq(webStories.coverId, media.id))
      .where(
        and(
          eq(webStories.slug, slug),
          isNotNull(webStories.publishedAt),
          lt(webStories.publishedAt, sql`now()`),
        ),
      )
      .limit(1)
    if (!row) throw new NotFoundException('यह वेब स्टोरी उपलब्ध नहीं है।')

    const slides = await this.db
      .select({
        heading: webStoriesSlides.heading,
        caption: webStoriesSlides.caption,
        url: media.url,
        altHi: media.altHi,
        card: media.sizesCardUrl,
        w4x3: media.sizesW4x3Url,
      })
      .from(webStoriesSlides)
      .innerJoin(media, eq(webStoriesSlides.imageId, media.id))
      .where(eq(webStoriesSlides.parentId, row.id))
      .orderBy(asc(webStoriesSlides.order))

    return {
      id: row.id,
      slug: row.slug ?? '',
      title: row.title ?? '',
      cover: image(row),
      slideCount: slides.length,
      publishedAt: (row.publishedAt ?? new Date()).toISOString(),
      slides: slides
        .filter((s) => s.url)
        .map((s) => ({ image: image(s)!, heading: s.heading, caption: s.caption })),
    }
  }
}

/** आज का क्विज़. */
@Controller('quiz')
export class QuizController {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The newest few questions that are not dated in the future; first is today's. */
  @Public()
  @CacheFor(600, 3600)
  @Get()
  async recent(@Query() query: Record<string, string>) {
    const limit = Math.min(Number(query.limit) || 5, 10)
    const rows = await this.db
      .select()
      .from(quizzes)
      .where(
        and(
          eq(quizzes.language, query.lang === 'en' ? 'en' : 'hi'),
          isNotNull(quizzes.date),
          lt(quizzes.date, sql`now()`),
        ),
      )
      .orderBy(desc(quizzes.date))
      .limit(limit)
    if (rows.length === 0) return { data: [], meta: { nextCursor: null, count: 0 } }

    const options = await this.db
      .select()
      .from(quizzesOptions)
      .where(
        inArray(
          quizzesOptions.parentId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(asc(quizzesOptions.order))

    return {
      data: rows.map((q) => ({
        id: q.id,
        question: q.question ?? '',
        options: options.filter((o) => o.parentId === q.id).map((o) => o.text ?? ''),
        answerIndex: Number(q.answerIndex ?? 0),
        explanation: q.explanation,
        date: (q.date ?? new Date()).toISOString(),
      })),
      meta: { nextCursor: null, count: rows.length },
    }
  }
}

/** आज का कार्टून. Newest first, never one dated in the future. */
@Controller('cartoons')
export class CartoonsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(300, 1800)
  @Get()
  async recent(@Query() query: Record<string, string>) {
    const limit = Math.min(Number(query.limit) || 1, 10)
    const rows = await this.db
      .select({
        id: cartoons.id,
        title: cartoons.title,
        caption: cartoons.caption,
        date: cartoons.date,
        url: media.url,
        altHi: media.altHi,
        credit: media.credit,
        width: media.width,
        height: media.height,
      })
      .from(cartoons)
      .innerJoin(media, eq(cartoons.imageId, media.id))
      .where(
        and(
          eq(cartoons.language, query.lang === 'en' ? 'en' : 'hi'),
          isNotNull(cartoons.date),
          lt(cartoons.date, sql`now()`),
        ),
      )
      .orderBy(desc(cartoons.date), desc(cartoons.id))
      .limit(limit)

    // The original upload, not a cropped size: a cartoon cut to 16:9 loses
    // its punchline.
    const data = rows
      .filter((r) => r.url)
      .map((r) => ({
        id: r.id,
        title: r.title ?? '',
        caption: r.caption,
        image: {
          url: r.url!,
          alt: r.altHi ?? r.title ?? '',
          credit: r.credit ?? undefined,
          width: r.width ? Number(r.width) : undefined,
          height: r.height ? Number(r.height) : undefined,
        },
        date: (r.date ?? new Date()).toISOString(),
      }))
    return { data, meta: { nextCursor: null, count: data.length } }
  }
}

/**
 * Current weather for a city, from Open-Meteo (no key, no account).
 *
 * Proxied rather than called from the browser so the reader's IP never goes
 * to a third party, and cached in-process for half an hour: weather for a
 * district does not change faster than that and 725 districts is a small map.
 */
@Controller('weather')
export class WeatherController {
  constructor(@Inject(DB) private readonly db: Db) {}

  private cache = new Map<string, { at: number; value: unknown }>()
  private coords = new Map<string, { lat: number; lng: number } | null>()

  private async json(url: string): Promise<unknown> {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 4000)
    try {
      const res = await fetch(url, { signal: ctrl.signal })
      return res.ok ? await res.json() : null
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  @Public()
  @CacheFor(1800, 3600)
  @Get(':citySlug')
  async forCity(@Param('citySlug') slug: string) {
    const hit = this.cache.get(slug)
    if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.value

    const [city] = await this.db.select().from(cities).where(eq(cities.slug, slug)).limit(1)
    if (!city) throw new NotFoundException('शहर नहीं मिला।')

    let point =
      city.lat != null && city.lng != null ? { lat: city.lat, lng: city.lng } : this.coords.get(slug)

    // The geo seed carries no coordinates. Look the name up once and keep it
    // for the life of the process.
    if (point === undefined && city.nameEn) {
      const geo = (await this.json(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.nameEn)}&count=1&country=IN&language=en&format=json`,
      )) as { results?: { latitude: number; longitude: number }[] } | null
      const first = geo?.results?.[0]
      point = first ? { lat: first.latitude, lng: first.longitude } : null
      this.coords.set(slug, point)
    }
    if (!point) throw new NotFoundException('इस शहर का मौसम उपलब्ध नहीं है।')

    const wx = (await this.json(
      `https://api.open-meteo.com/v1/forecast?latitude=${point.lat}&longitude=${point.lng}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=1`,
    )) as {
      current?: { temperature_2m: number; weather_code: number }
      daily?: { temperature_2m_max: number[]; temperature_2m_min: number[] }
    } | null
    if (!wx?.current) throw new NotFoundException('मौसम की जानकारी अभी उपलब्ध नहीं है।')

    const value = {
      city: city.nameHi ?? city.nameEn ?? slug,
      tempC: Math.round(wx.current.temperature_2m),
      minC: wx.daily?.temperature_2m_min?.[0] != null ? Math.round(wx.daily.temperature_2m_min[0]) : null,
      maxC: wx.daily?.temperature_2m_max?.[0] != null ? Math.round(wx.daily.temperature_2m_max[0]) : null,
      code: wx.current.weather_code,
    }
    this.cache.set(slug, { at: Date.now(), value })
    return value
  }
}

/** Headline suggestions for the search box. Titles only; cheap by design. */
@Controller('suggest')
export class SuggestController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(120, 600)
  @Get()
  async suggest(@Query() query: Record<string, string>) {
    const term = (query.q ?? '').trim()
    if (term.length < 2) return { data: [], meta: { nextCursor: null, count: 0 } }

    // Escape LIKE wildcards: a reader typing "50%" is not asking for a pattern.
    const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    const rows = await this.db
      .select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        sectionSlug: sections.slug,
      })
      .from(articles)
      .leftJoin(sections, eq(articles.sectionId, sections.id))
      .where(
        and(
          eq(articles.status, 'published'),
          eq(articles.language, query.lang === 'en' ? 'en' : 'hi'),
          isNotNull(articles.publishedAt),
          lt(articles.publishedAt, sql`now()`),
          ilike(articles.title, like),
        ),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(6)

    return {
      data: rows.map((r) => ({
        id: r.id,
        title: r.title ?? '',
        href: `/${r.sectionSlug ?? 'news'}/${r.slug ?? ''}-${r.id}`,
      })),
      meta: { nextCursor: null, count: rows.length },
    }
  }
}

const SubscriptionSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
  citySlug: z.string().max(80).optional(),
  lang: z.enum(['hi', 'en']).default('hi'),
})
type Subscription = z.infer<typeof SubscriptionSchema>

/**
 * Web-push subscriptions.
 *
 * This stores what a browser hands back when a reader says yes. Sending is a
 * separate job that needs the VAPID private key; nothing here can push.
 */
@Controller('push')
export class PushController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('subscribe')
  async subscribe(@Body(new ZodValidationPipe(SubscriptionSchema)) body: Subscription) {
    await this.db
      .insert(pushSubscription)
      .values({
        endpoint: body.endpoint,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        citySlug: body.citySlug ?? null,
        lang: body.lang,
      })
      .onConflictDoUpdate({
        target: pushSubscription.endpoint,
        set: { p256dh: body.keys.p256dh, auth: body.keys.auth, citySlug: body.citySlug ?? null },
      })
    return { ok: true }
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('unsubscribe')
  async unsubscribe(@Body(new ZodValidationPipe(z.object({ endpoint: z.string().url() }))) body: { endpoint: string }) {
    await this.db.delete(pushSubscription).where(eq(pushSubscription.endpoint, body.endpoint))
    return { ok: true }
  }
}

@Module({
  controllers: [
    WebStoriesController,
    QuizController,
    CartoonsController,
    WeatherController,
    SuggestController,
    PushController,
  ],
})
export class FormatsModule {}
