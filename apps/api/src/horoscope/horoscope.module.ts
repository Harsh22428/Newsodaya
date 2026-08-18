import { Controller, Get, Inject, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { and, desc, eq, lte, sql } from 'drizzle-orm'
import { ZODIAC_SIGNS } from '@newsodaya/types'
import { DB, type Db } from '../database/database.module'
import { horoscope } from '../database/schema/payload'
import { CacheFor, Public } from '../common'

/** राशिफल (PRD §6.6). Refreshes daily at 05:00 IST. */
@Controller('horoscope')
export class HoroscopeController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @CacheFor(1800, 3600)
  @Get()
  async today(@Query('lang') lang = 'hi', @Query('date') date?: string) {
    // "Today" is an IST day. A reader in Gonda checking at 00:30 wants the
    // date on their wall, not UTC's.
    const on = date ?? sql<string>`(now() AT TIME ZONE 'Asia/Kolkata')::date`

    const rows = await this.db
      .select()
      .from(horoscope)
      .where(
        and(
          eq(horoscope.language, lang),
          lte(horoscope.date, date ? sql`${date}::date` : sql`(now() AT TIME ZONE 'Asia/Kolkata')::date`),
        ),
      )
      .orderBy(desc(horoscope.date))
      .limit(12)

    void on
    return rows.map(this.toDto)
  }

  @Public()
  @CacheFor(1800, 3600)
  @Get(':sign')
  async bySign(@Param('sign') sign: string, @Query('lang') lang = 'hi', @Query('date') date?: string) {
    if (!(ZODIAC_SIGNS as readonly string[]).includes(sign)) {
      throw new NotFoundException(`अमान्य राशि: ${sign}`)
    }

    const [row] = await this.db
      .select()
      .from(horoscope)
      .where(
        and(
          eq(horoscope.sign, sign),
          eq(horoscope.language, lang),
          lte(horoscope.date, date ? sql`${date}::date` : sql`(now() AT TIME ZONE 'Asia/Kolkata')::date`),
        ),
      )
      .orderBy(desc(horoscope.date))
      .limit(1)

    if (!row) throw new NotFoundException('आज का राशिफल अभी उपलब्ध नहीं है।')
    return this.toDto(row)
  }

  private toDto(r: typeof horoscope.$inferSelect) {
    return {
      sign: r.sign,
      date: r.date?.toISOString().slice(0, 10) ?? null,
      language: r.language,
      text: r.text ?? '',
      love: r.love,
      career: r.career,
      health: r.health,
      luckyColor: r.luckyColor,
      luckyNumber: r.luckyNumber,
      direction: r.direction,
    }
  }
}

@Module({ controllers: [HoroscopeController] })
export class HoroscopeModule {}
