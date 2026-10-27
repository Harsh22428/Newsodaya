import { Controller, Get, Inject, Module } from '@nestjs/common'
import { asc, desc, eq } from 'drizzle-orm'
import { DB, type Db } from '../database/database.module'
import {
  sections,
  siteConfig,
  siteConfigElectionParties,
  siteConfigMandi,
  tags,
} from '../database/schema/payload'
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

    const [mandiRows, partyRows] = cfg
      ? await Promise.all([
          this.db
            .select()
            .from(siteConfigMandi)
            .where(eq(siteConfigMandi.parentId, cfg.id))
            .orderBy(asc(siteConfigMandi.order)),
          cfg.electionEnabled
            ? this.db
                .select()
                .from(siteConfigElectionParties)
                .where(eq(siteConfigElectionParties.parentId, cfg.id))
                .orderBy(asc(siteConfigElectionParties.order))
            : Promise.resolve([]),
        ])
      : [[], []]

    // Rates older than two days are worse than no rates: a reader acts on a
    // gold price. The strip disappears rather than showing a stale figure.
    const ratesFresh =
      cfg?.ratesAsOf != null && Date.now() - cfg.ratesAsOf.getTime() < 2 * 24 * 60 * 60 * 1000
    const num = (v: string | null | undefined) => (v == null ? null : Number(v))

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
      social: {
        whatsappChannelUrl: cfg?.socialWhatsappChannelUrl ?? null,
        googleNewsUrl: cfg?.socialGoogleNewsUrl ?? null,
        facebookUrl: cfg?.socialFacebookUrl ?? null,
        xUrl: cfg?.socialXUrl ?? null,
        instagramUrl: cfg?.socialInstagramUrl ?? null,
        youtubeUrl: cfg?.socialYoutubeUrl ?? null,
      },
      rates:
        cfg && ratesFresh
          ? {
              asOf: cfg.ratesAsOf!.toISOString(),
              city: cfg.ratesCity,
              gold: num(cfg.ratesGold),
              silver: num(cfg.ratesSilver),
              petrol: num(cfg.ratesPetrol),
              diesel: num(cfg.ratesDiesel),
              mandi: mandiRows
                .filter((m) => m.crop && m.price != null)
                .map((m) => ({ crop: m.crop!, market: m.market, price: Number(m.price) })),
            }
          : null,
      election:
        cfg?.electionEnabled && cfg.electionTitle
          ? {
              title: cfg.electionTitle,
              totalSeats: num(cfg.electionTotalSeats),
              majority: num(cfg.electionMajority),
              note: cfg.electionNote,
              link: cfg.electionLink,
              parties: partyRows
                .filter((p) => p.name)
                .map((p) => ({
                  name: p.name!,
                  won: Number(p.won ?? 0),
                  leading: Number(p.leading ?? 0),
                  color: p.color,
                })),
            }
          : null,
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
