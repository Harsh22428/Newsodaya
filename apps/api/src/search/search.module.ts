import { Controller, Get, Inject, Module, Query } from '@nestjs/common'
import { and, desc, eq, isNotNull, lt, sql } from 'drizzle-orm'
import { SearchQuerySchema } from '@newsodaya/types'
import { DB, type Db } from '../database/database.module'
import { articles, authors, cities, media, sections, shortNews } from '../database/schema/payload'
import { CacheFor, Public } from '../common'
import { FeedService } from '../feed/feed.service'
import { FeedModule } from '../feed/feed.module'

/**
 * Full-text search over Postgres.
 *
 * The text-search config is 'simple', not 'english'. Postgres has no Devanagari
 * stemmer, and an English stemmer applied to Hindi mangles tokens -- it would
 * strip what it thinks are suffixes from words that have none. 'simple' does no
 * stemming and no stopword removal, which is the correct behaviour here.
 *
 * Meilisearch is the eventual answer for typo tolerance and prefix matching at
 * scale (ARCHITECTURE.md §1); this is deliberately good enough until the
 * article count makes that worth running.
 */
@Controller('search')
export class SearchController {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly feed: FeedService,
  ) {}

  @Public()
  @CacheFor(120, 600)
  @Get()
  async search(@Query() query: Record<string, unknown>) {
    const parsed = SearchQuerySchema.safeParse(query)
    if (!parsed.success) {
      return { data: { articles: [], shortNews: [] }, meta: { nextCursor: null, count: 0 } }
    }
    const q = parsed.data
    const term = q.q.trim()

    // websearch_to_tsquery handles quoted phrases and OR the way a reader
    // expects, and never throws on punctuation the way to_tsquery does.
    const tsq = sql`websearch_to_tsquery('simple', ${term})`
    const articleDoc = sql`to_tsvector('simple',
      coalesce(${articles.title}, '') || ' ' ||
      coalesce(${articles.standfirst}, '') || ' ' ||
      coalesce(${articles.seoDescription}, ''))`

    const rank = sql<number>`ts_rank(${articleDoc}, ${tsq})`

    const conditions = [
      eq(articles.status, 'published'),
      eq(articles.language, q.lang),
      isNotNull(articles.publishedAt),
      lt(articles.publishedAt, sql`now()`),
      sql`${articleDoc} @@ ${tsq}`,
    ]

    if (q.city) {
      const [c] = await this.db.select().from(cities).where(eq(cities.slug, q.city)).limit(1)
      if (c) conditions.push(eq(articles.cityId, c.id))
    }

    const rows = await this.db
      .select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        standfirst: articles.standfirst,
        publishedAt: articles.publishedAt,
        isBreaking: articles.isBreaking,
        isEditorPick: articles.isEditorPick,
        language: articles.language,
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
      })
      .from(articles)
      .leftJoin(sections, eq(articles.sectionId, sections.id))
      .leftJoin(cities, eq(articles.cityId, cities.id))
      .leftJoin(authors, eq(articles.authorId, authors.id))
      .leftJoin(media, eq(articles.heroImageId, media.id))
      .where(and(...conditions))
      // Relevance first, then recency. A news reader searching a term almost
      // always wants the most recent match among equally relevant ones.
      .orderBy(desc(rank), desc(articles.publishedAt))
      .limit(q.limit)

    const flashDoc = sql`to_tsvector('simple', coalesce(${shortNews.text}, ''))`
    const flashes = await this.db
      .select({
        id: shortNews.id,
        text: shortNews.text,
        isEditorial: shortNews.isEditorial,
        publishedAt: shortNews.publishedAt,
        language: shortNews.language,
        cityId: shortNews.cityId,
        citySlug: cities.slug,
        cityNameHi: cities.nameHi,
        cityNameEn: cities.nameEn,
      })
      .from(shortNews)
      .leftJoin(cities, eq(shortNews.cityId, cities.id))
      .where(and(eq(shortNews.language, q.lang), sql`${flashDoc} @@ ${tsq}`))
      .orderBy(desc(shortNews.publishedAt))
      .limit(10)

    return {
      data: {
        query: term,
        articles: rows.map((r) => this.feed.toCard(r)),
        shortNews: flashes.map((f) => ({
          id: f.id,
          text: f.text ?? '',
          image: null,
          section: null,
          city: f.cityId
            ? { id: f.cityId, slug: f.citySlug ?? '', name_hi: f.cityNameHi, name_en: f.cityNameEn }
            : null,
          isEditorial: f.isEditorial ?? false,
          publishedAt: (f.publishedAt ?? new Date()).toISOString(),
          language: (f.language ?? 'hi') as 'hi' | 'en',
        })),
      },
      meta: { nextCursor: null, count: rows.length + flashes.length },
    }
  }
}

@Module({ imports: [FeedModule], controllers: [SearchController] })
export class SearchModule {}
