import {
  Controller,
  Delete,
  Get,
  Inject,
  Module,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { CurrentUser } from '../common'
import { DB, type Db } from '../database/database.module'
import { userBookmark } from '../database/schema/app'
import { articles, authors, cities, media, sections } from '../database/schema/payload'
import { FeedService } from '../feed/feed.service'
import { FeedModule } from '../feed/feed.module'

/**
 * Saved articles.
 *
 * This is the join that justified keeping one database with two schemas rather
 * than two databases: app.user_bookmark joins straight to payload.articles.
 */
@Controller('me/bookmarks')
export class BookmarksController {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly feed: FeedService,
  ) {}

  @Get()
  async list(@CurrentUser('id') userId: number) {
    const marks = await this.db
      .select({ articleId: userBookmark.articleId, createdAt: userBookmark.createdAt })
      .from(userBookmark)
      .where(eq(userBookmark.userId, userId))
      .orderBy(desc(userBookmark.createdAt))
      .limit(200)

    if (!marks.length) return []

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
          inArray(
            articles.id,
            marks.map((m) => m.articleId),
          ),
          eq(articles.status, 'published'),
        ),
      )

    // Preserve bookmark order, which the SQL IN does not.
    const byId = new Map(rows.map((r) => [r.id, r]))
    return marks
      .map((m) => byId.get(m.articleId))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((r) => this.feed.toCard(r))
  }

  @Post(':articleId')
  async add(@CurrentUser('id') userId: number, @Param('articleId') articleId: string) {
    const id = Number(articleId)
    if (!Number.isFinite(id)) throw new NotFoundException()

    const [article] = await this.db.select().from(articles).where(eq(articles.id, id)).limit(1)
    if (!article) throw new NotFoundException('यह खबर उपलब्ध नहीं है।')

    await this.db
      .insert(userBookmark)
      .values({ userId, articleId: id })
      .onConflictDoNothing()
    return { ok: true, bookmarked: true }
  }

  @Delete(':articleId')
  async remove(@CurrentUser('id') userId: number, @Param('articleId') articleId: string) {
    const id = Number(articleId)
    await this.db
      .delete(userBookmark)
      .where(and(eq(userBookmark.userId, userId), eq(userBookmark.articleId, id)))
    return { ok: true, bookmarked: false }
  }
}

@Module({ imports: [FeedModule], controllers: [BookmarksController] })
export class BookmarksModule {}
