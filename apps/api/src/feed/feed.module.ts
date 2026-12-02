import { Controller, Get, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { HomeFeedQuerySchema } from '@newsodaya/types'
import { CacheFor, Public } from '../common'
import { FeedService } from './feed.service'

@Controller()
export class FeedController {
  constructor(private readonly feed: FeedService) {}

  private parse(q: Record<string, unknown>) {
    const parsed = HomeFeedQuerySchema.safeParse(q)
    return parsed.success ? parsed.data : HomeFeedQuerySchema.parse({})
  }

  // 60s matches the home/section TTL in ARCHITECTURE.md §2. The 10x
  // stale-while-revalidate window is what absorbs a breaking-news spike --
  // readers get the slightly-stale copy instantly while one request refills.
  @Public()
  @CacheFor(60, 600)
  @Get('feed/home')
  async home(@Query() query: Record<string, unknown>) {
    const q = this.parse(query)
    return this.feed.home({ citySlug: q.city, lang: q.lang, cursor: q.cursor, limit: q.limit })
  }

  @Public()
  @Get('feed/home/lead')
  async homepageLead(@Query('lang') lang?: string) {
    return this.feed.homepageLead(lang === 'en' ? 'en' : 'hi')
  }

  @Public()
  @CacheFor(60, 600)
  @Get('feed/section/:slug')
  async section(@Param('slug') slug: string, @Query() query: Record<string, unknown>) {
    const q = this.parse(query)
    const result = await this.feed.section({
      sectionSlug: slug,
      citySlug: q.city,
      lang: q.lang,
      cursor: q.cursor,
      limit: q.limit,
    })
    if (!result) throw new NotFoundException(`सेक्शन नहीं मिला: ${slug}`)
    return result
  }

  @Public()
  @CacheFor(60, 600)
  @Get('feed/city/:slug')
  async city(@Param('slug') slug: string, @Query() query: Record<string, unknown>) {
    const q = this.parse(query)
    const result = await this.feed.city({
      citySlug: slug,
      lang: q.lang,
      cursor: q.cursor,
      limit: q.limit,
    })
    if (!result) throw new NotFoundException(`शहर नहीं मिला: ${slug}`)
    return result
  }

  @Public()
  @CacheFor(60, 600)
  @Get('feed/format/:format')
  async format(@Param('format') format: string, @Query() query: Record<string, unknown>) {
    if (format !== 'live' && format !== 'photo' && format !== 'video') {
      throw new NotFoundException(`फ़ॉर्मेट नहीं मिला: ${format}`)
    }
    const q = this.parse(query)
    return this.feed.byFormat({ format, lang: q.lang, cursor: q.cursor, limit: q.limit })
  }

  /** Shorter TTL: the breaking box auto-refreshes every 60s on the client, so
   *  a 30s edge cache keeps it genuinely live without hammering the origin. */
  @Public()
  @CacheFor(30, 300)
  @Get('breaking')
  async breaking(@Query('lang') lang = 'hi', @Query('limit') limit?: string) {
    // Six for the ticker; the /breaking list page asks for more.
    const n = Math.min(Math.max(Number(limit) || 6, 1), 50)
    return this.feed.breaking(lang === 'en' ? 'en' : 'hi', n)
  }
}

@Module({ controllers: [FeedController], providers: [FeedService], exports: [FeedService] })
export class FeedModule {}
