import {
  Body,
  ConflictException,
  Controller,
  Get,
  Inject,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql, type SQL } from 'drizzle-orm'
import type { Request } from 'express'
import {
  CreateAbuseReportBodySchema,
  CreatePublicReportBodySchema,
  PublicReportQuerySchema,
  type CreateAbuseReportBody,
  type CreatePublicReportBody,
  type ImageVariants,
} from '@newsodaya/types'
import {
  CacheFor,
  CurrentUser,
  Public,
  ZodValidationPipe,
  clientIp,
  decodeCursor,
  encodeCursor,
} from '../common'
import { DB, type Db } from '../database/database.module'
import { appUser, auditLog, publicReportMetoo } from '../database/schema/app'
import {
  abuseReports,
  cities,
  media,
  publicReports,
  publicReportsRels,
} from '../database/schema/payload'

/**
 * पब्लिक रिपोर्ट (PRD §6.5) -- the moat, and the reason this product is an
 * intermediary under IT Rules 2021.
 *
 * Reading is open to everyone; posting requires an account. Every submission
 * lands as `pending` and is invisible until a moderator approves it in the
 * CMS. Nothing here can publish.
 */
@Controller()
export class PublicReportsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  private visible(): SQL {
    return and(
      eq(publicReports.status, 'approved'),
      // The 7-day lifetime, enforced at read time as well as by the archive
      // job -- so an expired post disappears even if the job has not run yet.
      or(
        eq(publicReports.pinnedByAdmin, true),
        isNull(publicReports.expiresAt),
        gt(publicReports.expiresAt, sql`now()`),
      ),
    )!
  }

  @Public()
  @CacheFor(60, 300)
  @Get('public-reports')
  async list(@Query() query: Record<string, unknown>, @CurrentUser('id') userId?: number) {
    const parsed = PublicReportQuerySchema.safeParse(query)
    const q = parsed.success ? parsed.data : PublicReportQuerySchema.parse({})

    const conditions: SQL[] = [this.visible()]

    if (q.city) {
      const [c] = await this.db.select().from(cities).where(eq(cities.slug, q.city)).limit(1)
      if (c) conditions.push(eq(publicReports.cityId, c.id))
    }
    if (q.category) conditions.push(eq(publicReports.category, q.category))

    const cur = decodeCursor(q.cursor)
    if (cur) {
      conditions.push(
        or(
          lt(publicReports.publishedAt, new Date(cur.t)),
          and(eq(publicReports.publishedAt, new Date(cur.t)), lt(publicReports.id, cur.i)),
        )!,
      )
    }

    const rows = await this.db
      .select({
        id: publicReports.id,
        title: publicReports.title,
        description: publicReports.description,
        category: publicReports.category,
        status: publicReports.status,
        publishedAt: publicReports.publishedAt,
        expiresAt: publicReports.expiresAt,
        viewCount: publicReports.viewCount,
        metooCount: publicReports.metooCount,
        authorName: publicReports.authorName,
        cityId: publicReports.cityId,
        citySlug: cities.slug,
        cityNameHi: cities.nameHi,
        cityNameEn: cities.nameEn,
      })
      .from(publicReports)
      .leftJoin(cities, eq(publicReports.cityId, cities.id))
      .where(and(...conditions))
      .orderBy(desc(publicReports.publishedAt), desc(publicReports.id))
      .limit(q.limit + 1)

    const hasMore = rows.length > q.limit
    const page = hasMore ? rows.slice(0, q.limit) : rows
    const last = page[page.length - 1]

    // Which of these the reader has already marked. One query, not N.
    let metooed = new Set<number>()
    if (userId && page.length) {
      const marks = await this.db
        .select({ reportId: publicReportMetoo.reportId })
        .from(publicReportMetoo)
        .where(
          and(
            eq(publicReportMetoo.userId, userId),
            sql`${publicReportMetoo.reportId} = ANY(${page.map((p) => p.id)})`,
          ),
        )
      metooed = new Set(marks.map((m) => m.reportId))
    }

    // Photos live in Payload's rels table (an upload hasMany). One query for
    // the whole page, grouped by report, in the order the reporter added them.
    const photos = new Map<number, ImageVariants[]>()
    if (page.length) {
      const pics = await this.db
        .select({
          reportId: publicReportsRels.parentId,
          url: media.url,
          altHi: media.altHi,
          credit: media.credit,
          width: media.width,
          height: media.height,
          w16x9: media.sizesW16x9Url,
          w4x3: media.sizesW4x3Url,
          w1x1: media.sizesW1x1Url,
          card: media.sizesCardUrl,
          thumb: media.sizesThumbUrl,
        })
        .from(publicReportsRels)
        .innerJoin(media, eq(publicReportsRels.mediaId, media.id))
        .where(
          and(
            eq(publicReportsRels.path, 'photos'),
            inArray(
              publicReportsRels.parentId,
              page.map((p) => p.id),
            ),
          ),
        )
        .orderBy(asc(publicReportsRels.order))
      for (const p of pics) {
        if (!p.url || p.reportId == null) continue
        const list = photos.get(p.reportId) ?? []
        list.push({
          url: p.url,
          alt: p.altHi ?? '',
          credit: p.credit ?? undefined,
          width: p.width ? Number(p.width) : undefined,
          height: p.height ? Number(p.height) : undefined,
          w16x9: p.w16x9 ?? undefined,
          w4x3: p.w4x3 ?? undefined,
          w1x1: p.w1x1 ?? undefined,
          card: p.card ?? undefined,
          thumb: p.thumb ?? undefined,
        })
        photos.set(p.reportId, list)
      }
    }

    return {
      data: page.map((r) => ({
        id: r.id,
        title: r.title ?? '',
        description: r.description ?? '',
        category: r.category ?? 'other',
        photos: photos.get(r.id) ?? [],
        city: r.cityId
          ? { id: r.cityId, slug: r.citySlug ?? '', name_hi: r.cityNameHi, name_en: r.cityNameEn }
          : null,
        status: r.status ?? 'approved',
        publishedAt: r.publishedAt?.toISOString() ?? null,
        expiresAt: r.expiresAt?.toISOString() ?? null,
        viewCount: Number(r.viewCount ?? 0),
        metooCount: Number(r.metooCount ?? 0),
        hasMetoo: metooed.has(r.id),
        reporterName: r.authorName,
      })),
      meta: {
        nextCursor:
          hasMore && last && last.publishedAt
            ? encodeCursor({ t: last.publishedAt.toISOString(), i: last.id })
            : null,
        count: page.length,
      },
    }
  }

  /**
   * Submit a report.
   *
   * Identity comes from the token, never the body. IP and user-agent are
   * captured for the audit trail that a takedown order requires us to be able
   * to produce (PRD §11.4).
   *
   * Note: this writes to a Payload-owned table via Drizzle, so Payload's hooks
   * do not fire. That is fine on create -- a pending report is not public, so
   * there is nothing to revalidate. Approve/reject happen in the admin, where
   * the hooks do run.
   */
  @Throttle({
    default: {
      ttl: 3_600_000,
      limit: () => Number(process.env.THROTTLE_UGC_PER_HOUR ?? 15),
    },
  })
  @Post('public-reports')
  async create(
    @Body(new ZodValidationPipe(CreatePublicReportBodySchema)) body: CreatePublicReportBody,
    @CurrentUser('id') userId: number,
    @Req() req: Request,
  ) {
    const [user] = await this.db.select().from(appUser).where(eq(appUser.id, userId)).limit(1)
    if (!user || user.bannedAt) throw new NotFoundException('खाता उपलब्ध नहीं है।')

    const [city] = await this.db
      .select()
      .from(cities)
      .where(eq(cities.id, Number(body.cityId)))
      .limit(1)
    if (!city) throw new NotFoundException('शहर नहीं मिला।')

    const [row] = await this.db
      .insert(publicReports)
      .values({
        title: body.title,
        description: body.description,
        category: body.category,
        status: 'pending',
        cityId: city.id,
        stateId: city.stateId,
        lat: body.lat ?? null,
        lng: body.lng ?? null,
        authorUserId: String(userId),
        authorName: user.name,
        authorPhone: user.phone,
        createdIp: clientIp(req),
        createdDevice: req.headers['user-agent'] ?? null,
        viewCount: '0',
        metooCount: '0',
        pinnedByAdmin: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning({ id: publicReports.id })

    await this.db.insert(auditLog).values({
      actorType: 'app_user',
      actorId: String(userId),
      action: 'public_report.create',
      entityType: 'public_report',
      entityId: String(row!.id),
      ip: clientIp(req),
      userAgent: req.headers['user-agent'] ?? null,
    })

    return {
      id: row!.id,
      status: 'pending',
      message: 'आपकी रिपोर्ट समीक्षा के लिए भेज दी गई है। स्वीकृत होने पर यह सार्वजनिक हो जाएगी।',
    }
  }

  /** "मैं भी प्रभावित हूँ" — one per user, count denormalised on the report. */
  @Post('public-reports/:id/metoo')
  async metoo(@Param('id') id: string, @CurrentUser('id') userId: number) {
    const reportId = Number(id)
    if (!Number.isFinite(reportId)) throw new NotFoundException()

    const [report] = await this.db
      .select()
      .from(publicReports)
      .where(and(eq(publicReports.id, reportId), this.visible()))
      .limit(1)
    if (!report) throw new NotFoundException('रिपोर्ट उपलब्ध नहीं है।')

    const inserted = await this.db
      .insert(publicReportMetoo)
      .values({ reportId, userId })
      .onConflictDoNothing()
      .returning({ reportId: publicReportMetoo.reportId })

    if (!inserted.length) {
      throw new ConflictException('आप पहले ही इसे चिह्नित कर चुके हैं।')
    }

    const [updated] = await this.db
      .update(publicReports)
      .set({ metooCount: sql`COALESCE(${publicReports.metooCount}, 0) + 1` })
      .where(eq(publicReports.id, reportId))
      .returning({ metooCount: publicReports.metooCount })

    return { metooCount: Number(updated?.metooCount ?? 0), hasMetoo: true }
  }

  /**
   * Report abuse. Open to anyone, logged in or not.
   *
   * IT Rules 2021 §3(1)(d) requires a visible complaint mechanism, so gating
   * this behind a login would defeat it.
   *
   * Writes straight to the table rather than calling the CMS over HTTP. The
   * collection has no Payload hooks, and a complaint route that fails when
   * another service is slow is not a complaint route -- this one has a 24-hour
   * acknowledgement obligation attached to it.
   */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @Post('abuse-reports')
  async abuse(
    @Body(new ZodValidationPipe(CreateAbuseReportBodySchema)) body: CreateAbuseReportBody,
    @Req() req: Request,
    @CurrentUser('id') userId?: number,
  ) {
    const now = new Date()
    const [row] = await this.db
      .insert(abuseReports)
      .values({
        entityType: body.entityType,
        entityId: String(body.entityId),
        reason: body.reason,
        note: body.note ?? null,
        reporterContact: body.reporterContact ?? null,
        reporterUserId: userId ? String(userId) : null,
        reporterIp: clientIp(req),
        status: 'open',
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: abuseReports.id })

    await this.db.insert(auditLog).values({
      actorType: userId ? 'app_user' : 'anonymous',
      actorId: userId ? String(userId) : null,
      action: 'abuse_report.create',
      entityType: body.entityType,
      entityId: String(body.entityId),
      ip: clientIp(req),
      userAgent: req.headers['user-agent'] ?? null,
    })

    return {
      id: row!.id,
      ok: true,
      message: 'आपकी शिकायत दर्ज कर ली गई है। 24 घंटे में पावती भेजी जाएगी।',
    }
  }

  @Get('me/public-reports')
  async mine(@CurrentUser('id') userId: number) {
    const rows = await this.db
      .select({
        id: publicReports.id,
        title: publicReports.title,
        category: publicReports.category,
        status: publicReports.status,
        rejectReason: publicReports.rejectReason,
        publishedAt: publicReports.publishedAt,
        expiresAt: publicReports.expiresAt,
        metooCount: publicReports.metooCount,
        createdAt: publicReports.createdAt,
      })
      .from(publicReports)
      .where(eq(publicReports.authorUserId, String(userId)))
      .orderBy(desc(publicReports.createdAt))
      .limit(50)
    return rows
  }
}

@Module({ controllers: [PublicReportsController] })
export class PublicReportsModule {}
