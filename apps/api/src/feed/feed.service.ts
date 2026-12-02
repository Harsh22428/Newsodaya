import { Inject, Injectable } from '@nestjs/common'
import { and, desc, eq, isNotNull, lt, or, sql, type SQL } from 'drizzle-orm'
import { DB, type Db } from '../database/database.module'
import { articles, authors, cities, media, sections, siteConfig } from '../database/schema/payload'
import { decodeCursor, encodeCursor } from '../common'

/**
 * Feed assembly and ranking.
 *
 * Ranking lives here rather than in the client so web and app show the same
 * order and the weights can be tuned without an app release
 * (ARCHITECTURE.md §8).
 */
type CardRow = Awaited<ReturnType<FeedService['baseQuery']>>[number]

@Injectable()
export class FeedService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Columns every card needs, joined once. */
  private cardSelect() {
    return {
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      standfirst: articles.standfirst,
      publishedAt: articles.publishedAt,
      isBreaking: articles.isBreaking,
      isEditorPick: articles.isEditorPick,
      language: articles.language,
      format: articles.format,
      videoDuration: articles.videoDuration,
      sectionId: articles.sectionId,
      sectionSlug: sections.slug,
      sectionNameHi: sections.nameHi,
      sectionNameEn: sections.nameEn,
      cityId: articles.cityId,
      citySlug: cities.slug,
      cityNameHi: cities.nameHi,
      cityNameEn: cities.nameEn,
      stateId: articles.stateId,
      authorId: authors.id,
      authorSlug: authors.slug,
      authorName: authors.displayName,
      authorDesignation: authors.designation,
      mediaUrl: media.url,
      mediaAltHi: media.altHi,
      mediaAltEn: media.altEn,
      mediaCredit: media.credit,
      mediaOg: media.sizesOgUrl,
      media16x9: media.sizesW16x9Url,
      media4x3: media.sizesW4x3Url,
      media1x1: media.sizesW1x1Url,
      mediaCard: media.sizesCardUrl,
      mediaThumb: media.sizesThumbUrl,
    }
  }

  private baseQuery() {
    return this.db
      .select(this.cardSelect())
      .from(articles)
      .leftJoin(sections, eq(articles.sectionId, sections.id))
      .leftJoin(cities, eq(articles.cityId, cities.id))
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .leftJoin(media, eq(articles.heroImageId, media.id))
  }

  /** Published, not scheduled into the future, in the requested language. */
  private publishedWhere(lang: string, excludeEditorial = false): SQL {
    return and(
      eq(articles.status, 'published'),
      eq(articles.language, lang),
      isNotNull(articles.publishedAt),
      lt(articles.publishedAt, sql`now()`),
      excludeEditorial ? sql`${sections.slug} IS DISTINCT FROM 'sampadkiya'` : undefined,
    )!
  }

  async homepageLead(lang: string) {
    const selectedLead = this.db
      .select({ id: lang === 'en' ? siteConfig.leadStoryEnId : siteConfig.leadStoryId })
      .from(siteConfig)
      .orderBy(desc(siteConfig.id))
      .limit(1)

    const [row] = await this.baseQuery()
      .where(and(this.publishedWhere(lang), eq(articles.id, selectedLead)))
      .limit(1)

    return row ? this.toCard(row) : null
  }

  /**
   * `format` and `videoDuration` are optional on the way in: several callers
   * (related, bookmarks, search) select their own card columns, and a card
   * without them is simply a standard story.
   */
  toCard(
    r: Omit<CardRow, 'format' | 'videoDuration'> & Partial<Pick<CardRow, 'format' | 'videoDuration'>>,
  ) {
    return {
      id: r.id,
      slug: r.slug ?? '',
      href: `/${r.sectionSlug ?? 'news'}/${r.slug ?? ''}-${r.id}`,
      title: r.title ?? '',
      standfirst: r.standfirst,
      heroImage: r.mediaUrl
        ? {
            url: r.mediaUrl,
            alt: r.mediaAltHi ?? r.mediaAltEn ?? '',
            credit: r.mediaCredit ?? undefined,
            og: r.mediaOg ?? undefined,
            w16x9: r.media16x9 ?? undefined,
            w4x3: r.media4x3 ?? undefined,
            w1x1: r.media1x1 ?? undefined,
            card: r.mediaCard ?? undefined,
            thumb: r.mediaThumb ?? undefined,
          }
        : null,
      section: r.sectionId
        ? {
            id: r.sectionId,
            slug: r.sectionSlug ?? '',
            name_hi: r.sectionNameHi ?? '',
            name_en: r.sectionNameEn,
          }
        : null,
      city: r.cityId
        ? { id: r.cityId, slug: r.citySlug ?? '', name_hi: r.cityNameHi, name_en: r.cityNameEn }
        : null,
      author: r.authorId
        ? {
            id: r.authorId,
            slug: r.authorSlug ?? '',
            displayName: r.authorName ?? '',
            designation: r.authorDesignation,
          }
        : null,
      publishedAt: (r.publishedAt ?? new Date()).toISOString(),
      isBreaking: r.isBreaking ?? false,
      isEditorPick: r.isEditorPick ?? false,
      language: (r.language ?? 'hi') as 'hi' | 'en',
      format: (r.format ?? 'standard') as 'standard' | 'live' | 'photo' | 'video',
      videoDuration: r.videoDuration,
    }
  }

  /**
   * Everything in one format, newest first: the video hub, the photo hub and
   * the list of running live blogs are all this query.
   */
  async byFormat(opts: {
    format: 'live' | 'photo' | 'video'
    lang: string
    cursor?: string
    limit: number
    excludeEditorial?: boolean
  }) {
    const conditions: SQL[] = [
      this.publishedWhere(opts.lang, opts.excludeEditorial),
      eq(articles.format, opts.format),
    ]

    const cur = decodeCursor(opts.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(articles.publishedAt, new Date(cur.t)),
          and(eq(articles.publishedAt, new Date(cur.t)), lt(articles.id, cur.i)),
        )!,
      )
    }

    const rows = await this.baseQuery()
      .where(and(...conditions))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(opts.limit + 1)

    const hasMore = rows.length > opts.limit
    const page = hasMore ? rows.slice(0, opts.limit) : rows
    const last = page[page.length - 1]

    return {
      data: page.map((r) => this.toCard(r)),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({ t: (last.publishedAt ?? new Date()).toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /**
   * Home feed, ranked per PRD §6.2:
   *
   *   score = 100·is_breaking + 60·city_match + 30·state_match
   *         + 20·section_followed − 5·hours_since_publish + 15·is_editor_pick
   *
   * Deterministic, no ML -- which means it is explainable to an editor and
   * tunable by changing six numbers. The recency term is what stops a pinned
   * breaking story from sitting at the top for two days.
   *
   * `section_followed` needs a logged-in reader's interest profile, so it is
   * omitted here and added in Phase 1 when read events have accumulated.
   */
  async home(opts: {
    citySlug?: string
    lang: string
    cursor?: string
    limit: number
    excludeEditorial?: boolean
  }) {
    const { lang, limit } = opts

    let cityId: number | null = null
    let stateId: number | null = null
    if (opts.citySlug) {
      const [c] = await this.db
        .select({ id: cities.id, stateId: cities.stateId })
        .from(cities)
        .where(eq(cities.slug, opts.citySlug))
        .limit(1)
      cityId = c?.id ?? null
      stateId = c?.stateId ?? null
    }

    const cur = decodeCursor(opts.cursor)

    /**
     * Reference time the recency term is measured from.
     *
     * It has to be pinned for the whole scroll rather than re-read as now() on
     * every page. Scores drift downward with real time, so a row that scored
     * exactly S on page 1 scores slightly less by page 2, satisfies the
     * "score < S" boundary again, and comes back a second time. Carrying the
     * reference in the cursor freezes the ranking for that reader's session.
     */
    const refTime = cur?.r ?? new Date().toISOString()

    // Cast to double precision explicitly. Without it Postgres types the
    // expression as numeric, while the cursor value round-trips through JSON
    // as a JS double -- and numeric vs double comparison is not exact, so the
    // "score = s" half of the keyset boundary silently never matches and the
    // boundary row is returned twice.
    const score = sql<number>`(
      100 * (CASE WHEN ${articles.isBreaking} THEN 1 ELSE 0 END)
      + 60 * (CASE WHEN ${cityId ?? -1}::int  = ${articles.cityId}  THEN 1 ELSE 0 END)
      + 30 * (CASE WHEN ${stateId ?? -1}::int = ${articles.stateId} THEN 1 ELSE 0 END)
      + 15 * (CASE WHEN ${articles.isEditorPick} THEN 1 ELSE 0 END)
      - 5  * (EXTRACT(EPOCH FROM (${refTime}::timestamptz - ${articles.publishedAt})) / 3600.0)
    )::double precision`
    // Keyset on (score, id) as a row comparison, which gives exact
    // lexicographic ordering in one expression rather than an OR pair that has
    // to get the tie case right by hand.
    const after =
      cur?.s !== undefined
        ? sql`(${score}, ${articles.id}) < (${cur.s}::double precision, ${cur.i}::int)`
        : undefined

    // Select the score alongside the row so the cursor can be built without a
    // second pass over the same articles.
    const rows = await this.db
      .select({ ...this.cardSelect(), score })
      .from(articles)
      .leftJoin(sections, eq(articles.sectionId, sections.id))
      .leftJoin(cities, eq(articles.cityId, cities.id))
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .leftJoin(media, eq(articles.heroImageId, media.id))
      .where(and(this.publishedWhere(lang, opts.excludeEditorial), after))
      .orderBy(desc(score), desc(articles.id))
      .limit(limit + 1)

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const last = page[page.length - 1]

    return {
      data: page.map((r) => this.toCard(r)),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({
                t: (last.publishedAt ?? new Date()).toISOString(),
                i: last.id,
                s: Number(last.score),
                r: refTime,
              })
            : null,
        count: page.length,
      },
    }
  }

  /** Section listing. Plain reverse-chronological -- no ranking inside a section. */
  async section(opts: {
    sectionSlug: string
    citySlug?: string
    lang: string
    cursor?: string
    limit: number
  }) {
    const [section] = await this.db
      .select()
      .from(sections)
      .where(eq(sections.slug, opts.sectionSlug))
      .limit(1)
    if (!section) return null

    const conditions: SQL[] = [this.publishedWhere(opts.lang), eq(articles.sectionId, section.id)]

    if (opts.citySlug) {
      const [c] = await this.db.select().from(cities).where(eq(cities.slug, opts.citySlug)).limit(1)
      if (c) conditions.push(eq(articles.cityId, c.id))
    }

    const cur = decodeCursor(opts.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(articles.publishedAt, new Date(cur.t)),
          and(eq(articles.publishedAt, new Date(cur.t)), lt(articles.id, cur.i)),
        )!,
      )
    }

    const rows = await this.baseQuery()
      .where(and(...conditions))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(opts.limit + 1)

    const hasMore = rows.length > opts.limit
    const page = hasMore ? rows.slice(0, opts.limit) : rows
    const last = page[page.length - 1]

    return {
      section: {
        id: section.id,
        slug: section.slug ?? '',
        name_hi: section.nameHi ?? '',
        name_en: section.nameEn,
      },
      data: page.map((r) => this.toCard(r)),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({ t: (last.publishedAt ?? new Date()).toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /** City feed -- the local-first home when a reader has picked their city. */
  async city(opts: {
    citySlug: string
    lang: string
    cursor?: string
    limit: number
    excludeEditorial?: boolean
  }) {
    const [city] = await this.db
      .select()
      .from(cities)
      .where(eq(cities.slug, opts.citySlug))
      .limit(1)
    if (!city) return null

    const conditions: SQL[] = [
      this.publishedWhere(opts.lang, opts.excludeEditorial),
      eq(articles.cityId, city.id),
    ]

    const cur = decodeCursor(opts.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(articles.publishedAt, new Date(cur.t)),
          and(eq(articles.publishedAt, new Date(cur.t)), lt(articles.id, cur.i)),
        )!,
      )
    }

    const rows = await this.baseQuery()
      .where(and(...conditions))
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(opts.limit + 1)

    const hasMore = rows.length > opts.limit
    const page = hasMore ? rows.slice(0, opts.limit) : rows
    const last = page[page.length - 1]

    return {
      city: {
        id: city.id,
        slug: city.slug ?? '',
        name_hi: city.nameHi,
        name_en: city.nameEn,
      },
      data: page.map((r) => this.toCard(r)),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({ t: (last.publishedAt ?? new Date()).toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /**
   * The six lines in the red breaking box (PRD §6.2).
   *
   * Exactly six, because the sketch says "6 लाइन होगी" and the box is a fixed
   * height -- returning a variable count would make it shift.
   */
  async breaking(lang: string, limit = 6) {
    const rows = await this.db
      .select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        publishedAt: articles.publishedAt,
        sectionSlug: sections.slug,
      })
      .from(articles)
      .leftJoin(sections, eq(articles.sectionId, sections.id))
      .where(and(this.publishedWhere(lang), eq(articles.isBreaking, true)))
      .orderBy(desc(articles.publishedAt))
      .limit(limit)

    return rows.map((r) => ({
      id: r.id,
      href: `/${r.sectionSlug ?? 'news'}/${r.slug ?? ''}-${r.id}`,
      title: r.title ?? '',
      publishedAt: (r.publishedAt ?? new Date()).toISOString(),
    }))
  }
}
