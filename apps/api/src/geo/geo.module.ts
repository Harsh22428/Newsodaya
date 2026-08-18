import { Controller, Get, Inject, Module, NotFoundException, Query } from '@nestjs/common'
import { asc, eq, ilike, or, and, sql } from 'drizzle-orm'
import { DB, type Db } from '../database/database.module'
import { cities, districts, states } from '../database/schema/payload'
import { CacheFor, Public } from '../common'

/**
 * Geography lookups for the city picker (PRD §6.8).
 *
 * Cached hard: 36 states and 725 districts change roughly never, and this is
 * hit on every first app open. A 24h s-maxage means Cloudflare answers almost
 * all of it.
 */
@Controller('geo')
export class GeoController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(86_400)
  @Get('states')
  async states() {
    return this.db
      .select({
        id: states.id,
        slug: states.slug,
        name_hi: states.nameHi,
        name_en: states.nameEn,
        isUnionTerritory: states.isUnionTerritory,
      })
      .from(states)
      .orderBy(asc(states.nameEn))
  }

  @Public()
  @CacheFor(86_400)
  @Get('districts')
  async districts(@Query('state') stateSlug?: string) {
    const base = this.db
      .select({
        id: districts.id,
        slug: districts.slug,
        name_hi: districts.nameHi,
        name_en: districts.nameEn,
        state: districts.stateId,
      })
      .from(districts)

    if (!stateSlug) return base.orderBy(asc(districts.nameEn)).limit(1000)

    const [state] = await this.db.select().from(states).where(eq(states.slug, stateSlug)).limit(1)
    if (!state) throw new NotFoundException(`राज्य नहीं मिला: ${stateSlug}`)

    return base.where(eq(districts.stateId, state.id)).orderBy(asc(districts.nameEn))
  }

  @Public()
  @CacheFor(86_400)
  @Get('cities')
  async cities(@Query('district') districtSlug?: string, @Query('state') stateSlug?: string) {
    const select = this.db
      .select({
        id: cities.id,
        slug: cities.slug,
        name_hi: cities.nameHi,
        name_en: cities.nameEn,
        district: cities.districtId,
        state: cities.stateId,
        lat: cities.lat,
        lng: cities.lng,
        isPopular: cities.isPopular,
      })
      .from(cities)

    if (districtSlug) {
      const [d] = await this.db
        .select()
        .from(districts)
        .where(eq(districts.slug, districtSlug))
        .limit(1)
      if (!d) throw new NotFoundException(`ज़िला नहीं मिला: ${districtSlug}`)
      return select.where(eq(cities.districtId, d.id)).orderBy(asc(cities.nameEn))
    }

    if (stateSlug) {
      const [s] = await this.db.select().from(states).where(eq(states.slug, stateSlug)).limit(1)
      if (!s) throw new NotFoundException(`राज्य नहीं मिला: ${stateSlug}`)
      return select.where(eq(cities.stateId, s.id)).orderBy(asc(cities.nameEn))
    }

    // No filter: only the popular list, not all 725 rows.
    return select.where(eq(cities.isPopular, true)).orderBy(asc(cities.nameEn)).limit(60)
  }

  /**
   * Typeahead for the city picker's search box.
   *
   * Matches Hindi and English names and the slug, so a user can type "lucknow"
   * or "लखनऊ" and get the same row.
   */
  @Public()
  @CacheFor(3600)
  @Get('cities/search')
  async searchCities(@Query('q') q?: string) {
    if (!q || q.trim().length < 2) return []
    const term = `%${q.trim()}%`
    return this.db
      .select({
        id: cities.id,
        slug: cities.slug,
        name_hi: cities.nameHi,
        name_en: cities.nameEn,
        state_en: states.nameEn,
        state_hi: states.nameHi,
      })
      .from(cities)
      .leftJoin(states, eq(cities.stateId, states.id))
      .where(
        or(ilike(cities.nameEn, term), ilike(cities.nameHi, term), ilike(cities.slug, term)),
      )
      .orderBy(
        // Prefix matches first -- typing "luck" should surface Lucknow above
        // any city that merely contains the string.
        sql`CASE WHEN ${cities.nameEn} ILIKE ${q + '%'} THEN 0 ELSE 1 END`,
        asc(cities.nameEn),
      )
      .limit(25)
  }

  /** Nearest city to a GPS fix, for "मेरी लोकेशन इस्तेमाल करें". */
  @Public()
  @Get('cities/nearest')
  async nearest(@Query('lat') lat?: string, @Query('lng') lng?: string) {
    const la = Number(lat)
    const ln = Number(lng)
    if (!Number.isFinite(la) || !Number.isFinite(ln)) {
      throw new NotFoundException('lat और lng आवश्यक हैं')
    }
    // Euclidean on lat/lng is wrong on a sphere, but at city scale within one
    // country the ordering is identical and it needs no PostGIS.
    const rows = await this.db
      .select({ id: cities.id, slug: cities.slug, name_hi: cities.nameHi, name_en: cities.nameEn })
      .from(cities)
      .where(and(sql`${cities.lat} IS NOT NULL`, sql`${cities.lng} IS NOT NULL`))
      .orderBy(sql`((${cities.lat} - ${la})^2 + (${cities.lng} - ${ln})^2)`)
      .limit(1)
    return rows[0] ?? null
  }
}

@Module({ controllers: [GeoController] })
export class GeoModule {}
