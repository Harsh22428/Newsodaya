import { Module } from '@nestjs/common'
import { APP_FILTER, APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core'
import { ConfigModule } from '@nestjs/config'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { validateEnv } from './config/env.schema'
import { CacheInterceptor, EnvelopeInterceptor, ProblemDetailsFilter } from './common'
import { DatabaseModule } from './database/database.module'
import { HealthModule } from './health/health.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { GeoModule } from './geo/geo.module'
import { SiteConfigModule } from './site-config/site-config.module'
import { FeedModule } from './feed/feed.module'
import { ArticlesModule } from './articles/articles.module'
import { ShortNewsModule } from './short-news/short-news.module'
import { PublicReportsModule } from './public-reports/public-reports.module'
import { HoroscopeModule } from './horoscope/horoscope.module'
import { BookmarksModule } from './bookmarks/bookmarks.module'
import { EventsModule } from './events/events.module'
import { SearchModule } from './search/search.module'
import { VerticalsModule } from './verticals/verticals.module'
import { FormatsModule } from './formats/formats.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      validate: validateEnv,
    }),
    // Blanket limit. Auth endpoints override it with tighter per-route rules.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    GeoModule,
    SiteConfigModule,
    FeedModule,
    ArticlesModule,
    ShortNewsModule,
    PublicReportsModule,
    HoroscopeModule,
    BookmarksModule,
    EventsModule,
    SearchModule,
    VerticalsModule,
    FormatsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
    // Order matters: Envelope wraps the body, then Cache hashes the wrapped
    // body for the ETag. Reversing them would ETag a payload that is not what
    // gets sent.
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_INTERCEPTOR, useClass: CacheInterceptor },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
