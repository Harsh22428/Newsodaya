import { Controller, Get, Inject, Module } from '@nestjs/common'
import { asc, desc, eq } from 'drizzle-orm'
import { DB, type Db } from '../database/database.module'
import { sections, siteConfig, tags } from '../database/schema/payload'
import { CacheFor, Public } from '../common'

/**
 * /v1/config -- everything a client needs to render its chrome without a
 * release: nav, trending chips, ad switch, legal strings, and the minimum app
 * version that lets us eventually kill old builds (ARCHITECTURE.md §8).
 */
@Controller('config')
export class SiteConfigController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(300)
  @Get()
  async config() {
    const [navRows, chipRows, cfgRows] = await Promise.all([
      this.db
        .select({
          id: sections.id,
          slug: sections.slug,
          name_hi: sections.nameHi,
          name_en: sections.nameEn,
          isInBottomNav: sections.isInBottomNav,
          isInTopNav: sections.isInTopNav,
          sortOrder: sections.sortOrder,
        })
        .from(sections)
        .orderBy(asc(sections.sortOrder)),
      this.db
        .select({
          id: tags.id,
          slug: tags.slug,
          name_hi: tags.nameHi,
          name_en: tags.nameEn,
        })
        .from(tags)
        .where(eq(tags.isTrending, true))
        .orderBy(asc(tags.trendingRank))
        .limit(12),
      this.db.select().from(siteConfig).orderBy(desc(siteConfig.id)).limit(1),
    ])

    const cfg = cfgRows[0]

    return {
      sections: navRows.map((s) => ({
        id: s.id,
        slug: s.slug,
        name_hi: s.name_hi ?? s.slug,
        name_en: s.name_en,
        isInBottomNav: s.isInBottomNav ?? false,
        isInTopNav: s.isInTopNav ?? true,
      })),
      trendingChips: chipRows.map((t) => ({
        id: t.id,
        slug: t.slug,
        name_hi: t.name_hi ?? t.slug,
        name_en: t.name_en,
      })),
      ads: {
        enabled: cfg?.adsEnabled ?? false,
        publisherId: cfg?.adsensePublisherId ?? null,
      },
      legal: {
        // Rendered on every Public Report post. Required by PRD §11.4, so it
        // has a hard fallback rather than an optional field the client can miss.
        ugcDisclaimer:
          cfg?.ugcDisclaimer ??
          'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।',
        grievanceOfficer: {
          name: cfg?.grievanceOfficerName ?? null,
          email: cfg?.grievanceOfficerEmail ?? null,
          phone: cfg?.grievanceOfficerPhone ?? null,
          address: cfg?.grievanceOfficerAddress ?? null,
        },
      },
      app: {
        minAppVersion: cfg?.minAppVersion ?? null,
        playStoreUrl: cfg?.playStoreUrl ?? null,
        appStoreUrl: cfg?.appStoreUrl ?? null,
      },
    }
  }

  /**
   * Served verbatim at /ads.txt by the web app. Lives in the CMS because
   * AdSense expects publishers to update it when an ad partner changes, and
   * that cannot wait on a deploy (ADSENSE §3.3).
   */
  @Public()
  @CacheFor(3600)
  @Get('ads-txt')
  async adsTxt() {
    const [cfg] = await this.db.select().from(siteConfig).orderBy(desc(siteConfig.id)).limit(1)
    return { content: cfg?.adsTxt ?? '' }
  }
}

@Module({ controllers: [SiteConfigController] })
export class SiteConfigModule {}
