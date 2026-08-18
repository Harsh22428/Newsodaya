import { Global, Module, Inject, OnModuleDestroy, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { appSchema } from './schema/app'
import { payloadSchema } from './schema/payload'

export const DB = Symbol('DB')
export const PG = Symbol('PG')

const schema = { ...appSchema, ...payloadSchema }
export type Db = PostgresJsDatabase<typeof schema>

@Global()
@Module({
  providers: [
    {
      provide: PG,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        postgres(config.getOrThrow<string>('DATABASE_URL'), {
          // Deliberately small. Cloud Run scales horizontally and every
          // instance holds its own pool; Cloud SQL micro tiers cap out around
          // 25-50 connections, so a generous per-instance pool is how a
          // serverless + managed-Postgres setup falls over under load.
          max: 5,
          idle_timeout: 20,
          connect_timeout: 10,
          prepare: false,
        }),
    },
    {
      provide: DB,
      inject: [PG],
      useFactory: (sql: postgres.Sql) => drizzle(sql, { schema }),
    },
  ],
  exports: [DB, PG],
})
export class DatabaseModule implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseModule.name)
  constructor(@Inject(PG) private readonly sql: postgres.Sql) {}

  async onModuleDestroy() {
    // Cloud Run sends SIGTERM and gives ~10s. Drain rather than drop.
    this.logger.log('closing postgres pool')
    await this.sql.end({ timeout: 5 })
  }
}
