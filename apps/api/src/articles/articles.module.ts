import { Controller, Get, Inject, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { and, desc, eq, isNotNull, lt, ne, or, sql, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { DB, type Db } from '../database/database.module'
import {
  articles,
  articlesGallery,
  articlesLiveUpdates,
  articlesRels,
  authors,
  cities,
  media,
  sections,
  tags,
} from '../database/schema/payload'
import { CacheFor, Public, decodeCursor, encodeCursor } from '../common'
import { FeedService } from '../feed/feed.service'
import { FeedModule } from '../feed/feed.module'

@Controller()
export class ArticlesController {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly feed: FeedService,
  ) {}

  /**
   * Articles resolve by numeric id, taken from the URL's `-<id>` suffix.
   *
   * That suffix is why a headline edit never breaks a link (PRD §5.2): the
   * slug can change freely, the id cannot. The slug is still accepted as a
   * fallback for hand-typed URLs.
   */
  @Public()
  @CacheFor(300, 600)
  @Get('articles/:idOrSlug')
  async byIdOrSlug(@Param('idOrSlug') idOrSlug: string, @Query('lang') lang = 'hi') {
    const trailingId = /-(\d+)$/.exec(idOrSlug)?.[1] ?? (/^\d+$/.test(idOrSlug) ? idOrSlug : null)
    const authorPhoto = alias(media, 'author_photo')

    const [row] = await this.db
      .select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        standfirst: articles.standfirst,
        body: articles.body,
        publishedAt: articles.publishedAt,
        updatedAt: articles.updatedAt,
        isBreaking: articles.isBreaking,
        isEditorPick: articles.isEditorPick,
        language: articles.language,
        translationOfId: articles.translationOfId,
        seoTitle: articles.seoTitle,
        seoDescription: articles.seoDescription,
        canonicalUrl: articles.canonicalUrl,
        viewCount: articles.viewCount,
        highlights: articles.highlights,
        highlightsApproved: articles.highlightsApproved,
        format: articles.format,
        videoUrl: articles.videoUrl,
        videoDuration: articles.videoDuration,
        sectionId: articles.sectionId,
        sectionSlug: sections.slug,
        sectionNameHi: sections.nameHi,
        sectionNameEn: sections.nameEn,
        cityId: articles.cityId,
        citySlug: cities.slug,
        cityNameHi: cities.nameHi,
        cityNameEn: cities.nameEn,
        authorId: authors.id,
        authorSlug: authors.slug,
        authorName: authors.displayName,
        authorDesignation: authors.designation,
        authorBioHi: authors.bioHi,
        authorPhotoUrl: authorPhoto.url,
        mediaUrl: media.url,
        mediaAltHi: media.altHi,
        mediaAltEn: media.altEn,
        mediaCredit: media.credit,
        mediaWidth: media.width,
        mediaHeight: media.height,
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
      .leftJoin(authorPhoto, eq(authors.photoId, authorPhoto.id))
      .leftJoin(media, eq(articles.heroImageId, media.id))
      .where(
        and(
          eq(articles.status, 'published'),
          isNotNull(articles.publishedAt),
          lt(articles.publishedAt, sql`now()`),
          trailingId ? eq(articles.id, Number(trailingId)) : eq(articles.slug, idOrSlug),
        ),
      )
      .limit(1)

    if (!row) throw new NotFoundException('यह खबर उपलब्ध नहीं है।')

    const tagRows = await this.db
      .select({ id: tags.id, slug: tags.slug, name_hi: tags.nameHi, name_en: tags.nameEn })
      .from(articlesRels)
      .innerJoin(tags, eq(articlesRels.tagsId, tags.id))
      .where(and(eq(articlesRels.parentId, row.id), eq(articlesRels.path, 'tags')))

    const format = (row.format ?? 'standard') as 'standard' | 'live' | 'photo' | 'video'

    // Only fetched for the format that has them: two extra queries on every
    // article read would be paid by the 95% of stories that are plain text.
    const liveRows =
      format === 'live'
        ? await this.db
            .select()
            .from(articlesLiveUpdates)
            .where(eq(articlesLiveUpdates.parentId, row.id))
            .orderBy(desc(articlesLiveUpdates.at))
        : []

    const galleryRows =
      format === 'photo'
        ? await this.db
            .select({
              caption: articlesGallery.caption,
              url: media.url,
              altHi: media.altHi,
              altEn: media.altEn,
              credit: media.credit,
              width: media.width,
              height: media.height,
              w16x9: media.sizesW16x9Url,
              w4x3: media.sizesW4x3Url,
              card: media.sizesCardUrl,
            })
            .from(articlesGallery)
            .innerJoin(media, eq(articlesGallery.imageId, media.id))
            .where(eq(articlesGallery.parentId, row.id))
            .orderBy(articlesGallery.order)
        : []

    // The 🌐 toggle. Resolved server-side so the client never has to guess
    // whether a translation exists before rendering the control.
    let translation: { id: number; href: string; language: 'hi' | 'en' } | null = null
    if (row.translationOfId) {
      const [t] = await this.db
        .select({ id: articles.id, slug: articles.slug, language: articles.language, sectionSlug: sections.slug })
        .from(articles)
        .leftJoin(sections, eq(articles.sectionId, sections.id))
        .where(and(eq(articles.id, row.translationOfId), eq(articles.status, 'published')))
        .limit(1)
      if (t) {
        const prefix = t.language === 'en' ? '/en' : ''
        translation = {
          id: t.id,
          href: `${prefix}/${t.sectionSlug ?? 'news'}/${t.slug ?? ''}-${t.id}`,
          language: (t.language ?? 'hi') as 'hi' | 'en',
        }
      }
    }

    return {
      id: row.id,
      slug: row.slug ?? '',
      href: `/${row.sectionSlug ?? 'news'}/${row.slug ?? ''}-${row.id}`,
      title: row.title ?? '',
      standfirst: row.standfirst,
      // Lexical rich-text, already an object -- the column is jsonb.
      body: row.body ?? null,
      heroImage: row.mediaUrl
        ? {
            url: row.mediaUrl,
            alt: row.mediaAltHi ?? row.mediaAltEn ?? '',
            credit: row.mediaCredit ?? undefined,
            width: row.mediaWidth ? Number(row.mediaWidth) : undefined,
            height: row.mediaHeight ? Number(row.mediaHeight) : undefined,
            og: row.mediaOg ?? undefined,
            w16x9: row.media16x9 ?? undefined,
            w4x3: row.media4x3 ?? undefined,
            w1x1: row.media1x1 ?? undefined,
            card: row.mediaCard ?? undefined,
            thumb: row.mediaThumb ?? undefined,
          }
        : null,
      section: row.sectionId
        ? {
            id: row.sectionId,
            slug: row.sectionSlug ?? '',
            name_hi: row.sectionNameHi ?? '',
            name_en: row.sectionNameEn,
          }
        : null,
      city: row.cityId
        ? { id: row.cityId, slug: row.citySlug ?? '', name_hi: row.cityNameHi, name_en: row.cityNameEn }
        : null,
      author: row.authorId
        ? {
            id: row.authorId,
            slug: row.authorSlug ?? '',
            displayName: row.authorName ?? '',
            designation: row.authorDesignation,
            bio: row.authorBioHi,
            photo: row.authorPhotoUrl,
          }
        : null,
      tags: tagRows,
      publishedAt: (row.publishedAt ?? new Date()).toISOString(),
      updatedAt: row.updatedAt?.toISOString() ?? null,
      isBreaking: row.isBreaking ?? false,
      isEditorPick: row.isEditorPick ?? false,
      language: (row.language ?? 'hi') as 'hi' | 'en',
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      canonicalUrl: row.canonicalUrl,
      translation,
      viewCount: Number(row.viewCount ?? 0),
      format,
      videoUrl: format === 'video' ? row.videoUrl : null,
      videoDuration: row.videoDuration,
      // Machine-drafted points are never served: the approval flag is the
      // whole contract with the desk.
      highlights: row.highlightsApproved
        ? (row.highlights ?? '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 5)
        : [],
      liveUpdates: liveRows.map((u) => ({
        id: u.id,
        at: (u.at ?? new Date()).toISOString(),
        title: u.title,
        text: u.text ?? '',
      })),
      gallery: galleryRows
        .filter((g) => g.url)
        .map((g) => ({
          caption: g.caption,
          image: {
            url: g.url!,
            alt: g.altHi ?? g.altEn ?? '',
            credit: g.credit ?? undefined,
            width: g.width ? Number(g.width) : undefined,
            height: g.height ? Number(g.height) : undefined,
            w16x9: g.w16x9 ?? undefined,
            w4x3: g.w4x3 ?? undefined,
            card: g.card ?? undefined,
          },
        })),
      _lang: lang,
    }
  }

  /**
   * "संबंधित खबरें" -- 6 related stories.
   *
   * Same tags first, then same city, then same section. Tag overlap is the
   * strongest signal a newsroom actually maintains; section alone would return
   * near-random stories on a busy day.
   */
  @Public()
  @CacheFor(300, 900)
  @Get('articles/:id/related')
  async related(@Param('id') id: string) {
    const articleId = Number(id)
    if (!Number.isFinite(articleId)) throw new NotFoundException()

    const [source] = await this.db.select().from(articles).where(eq(articles.id, articleId)).limit(1)
    if (!source) throw new NotFoundException()

    const tagIds = (
      await this.db
        .select({ tagId: articlesRels.tagsId })
        .from(articlesRels)
        .where(and(eq(articlesRels.parentId, articleId), eq(articlesRels.path, 'tags')))
    )
      .map((r) => r.tagId)
      .filter((t): t is number => t !== null)

    const relevance = sql<number>`(
      ${tagIds.length ? sql`3 * (SELECT count(*) FROM payload.articles_rels r WHERE r.parent_id = ${articles.id} AND r.path = 'tags' AND r.tags_id = ANY(${tagIds}))` : sql`0`}
      + 2 * (CASE WHEN ${articles.cityId} = ${source.cityId ?? -1}::int THEN 1 ELSE 0 END)
      + 1 * (CASE WHEN ${articles.sectionId} = ${source.sectionId ?? -1}::int THEN 1 ELSE 0 END)
    )`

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
      .where(
        and(
          eq(articles.status, 'published'),
          eq(articles.language, source.language ?? 'hi'),
          isNotNull(articles.publishedAt),
          lt(articles.publishedAt, sql`now()`),
          ne(articles.id, articleId),
        ),
      )
      .orderBy(desc(relevance), desc(articles.publishedAt))
      .limit(6)

    return rows.map((r) => this.feed.toCard(r))
  }

  @Public()
  @CacheFor(300)
  @Get('tags/:slug/articles')
  async byTag(@Param('slug') slug: string, @Query() query: Record<string, string>) {
    const [tag] = await this.db.select().from(tags).where(eq(tags.slug, slug)).limit(1)
    if (!tag) throw new NotFoundException(`टैग नहीं मिला: ${slug}`)

    const limit = Math.min(Number(query.limit) || 20, 50)
    const cur = decodeCursor(query.cursor)

    const ids = await this.db
      .select({ parentId: articlesRels.parentId })
      .from(articlesRels)
      .where(and(eq(articlesRels.tagsId, tag.id), eq(articlesRels.path, 'tags')))
    const articleIds = ids.map((i) => i.parentId).filter((i): i is number => i !== null)
    if (!articleIds.length) {
      return { tag, data: [], meta: { nextCursor: null, count: 0 } }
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
      .where(
        and(
          inArray(articles.id, articleIds),
          eq(articles.status, 'published'),
          isNotNull(articles.publishedAt),
          lt(articles.publishedAt, sql`now()`),
          ...(cur
            ? [
                or(
                  lt(articles.publishedAt, new Date(cur.t)),
                  and(eq(articles.publishedAt, new Date(cur.t)), lt(articles.id, cur.i)),
                )!,
              ]
            : []),
        ),
      )
      .orderBy(desc(articles.publishedAt), desc(articles.id))
      .limit(limit + 1)

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const last = page[page.length - 1]

    return {
      tag: { id: tag.id, slug: tag.slug, name_hi: tag.nameHi, name_en: tag.nameEn },
      data: page.map((r) => this.feed.toCard(r)),
      meta: {
        nextCursor:
          hasMore && last
            ? encodeCursor({ t: (last.publishedAt ?? new Date()).toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /** Author page. Required for Discover E-E-A-T (ARCHITECTURE.md §6). */
  @Public()
  @CacheFor(600)
  @Get('authors/:slug')
  async author(@Param('slug') slug: string) {
    const [a] = await this.db
      .select({
        id: authors.id,
        slug: authors.slug,
        displayName: authors.displayName,
        designation: authors.designation,
        bio_hi: authors.bioHi,
        bio_en: authors.bioEn,
        cityId: authors.cityId,
        photoUrl: media.url,
      })
      .from(authors)
      .leftJoin(media, eq(authors.photoId, media.id))
      .where(eq(authors.slug, slug))
      .limit(1)

    if (!a) throw new NotFoundException(`लेखक नहीं मिला: ${slug}`)

    const recent = await this.db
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
      .where(and(eq(articles.authorId, a.id), eq(articles.status, 'published')))
      .orderBy(desc(articles.publishedAt))
      .limit(20)

    return { author: a, articles: recent.map((r) => this.feed.toCard(r)) }
  }
}

@Module({ imports: [FeedModule], controllers: [ArticlesController] })
export class ArticlesModule {}
