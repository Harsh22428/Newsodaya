import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Module,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common'
import { and, desc, eq, lte, sql } from 'drizzle-orm'
import { LanguageSchema, ZodiacSignSchema } from '@newsodaya/types'
import { z } from 'zod'
import { DB, type Db } from '../database/database.module'
import { horoscope, horoscopeEditions } from '../database/schema/payload'
import { Public } from '../common'

const istToday = sql<string>`to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`
const dateFormat = z.iso.date()

/** Each edition becomes public at its scheduled time. */
@Controller('horoscope')
export class HoroscopeController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @Get()
  async today(@Query('lang') lang = 'hi', @Query('date') date?: string) {
    return this.predictions(lang, date)
  }

  @Public()
  @Get(':sign')
  async bySign(
    @Param('sign') sign: string,
    @Query('lang') lang = 'hi',
    @Query('date') date?: string,
  ) {
    if (!ZodiacSignSchema.safeParse(sign).success) {
      throw new NotFoundException(`अमान्य राशि: ${sign}`)
    }

    const [row] = await this.predictions(lang, date, sign)
    if (!row) throw new NotFoundException('इस तारीख का राशिफल अभी उपलब्ध नहीं है।')
    return row
  }

  private predictions(lang: string, date?: string, sign?: string) {
    if (!LanguageSchema.safeParse(lang).success) {
      throw new BadRequestException('भाषा hi या en में दें।')
    }
    if (date !== undefined && !dateFormat.safeParse(date).success) {
      throw new BadRequestException('तारीख YYYY-MM-DD में दें।')
    }

    return this.db
      .selectDistinctOn([horoscope.sign], {
        sign: horoscope.sign,
        date: horoscopeEditions.date,
        language: horoscope.language,
        text: horoscope.text,
        love: horoscope.love,
        career: horoscope.career,
        health: horoscope.health,
        luckyColor: horoscope.luckyColor,
        luckyNumber: horoscope.luckyNumber,
        direction: horoscope.direction,
      })
      .from(horoscope)
      .innerJoin(horoscopeEditions, eq(horoscope.editionId, horoscopeEditions.id))
      .where(
        and(
          eq(horoscope.language, lang),
          eq(horoscopeEditions.date, date ?? istToday),
          lte(horoscopeEditions.date, istToday),
          lte(horoscopeEditions.publishAt, sql`now()`),
          sign ? eq(horoscope.sign, sign) : undefined,
        ),
      )
      .orderBy(horoscope.sign, desc(horoscope.updatedAt), desc(horoscope.id))
  }
}

@Module({ controllers: [HoroscopeController] })
export class HoroscopeModule {}
