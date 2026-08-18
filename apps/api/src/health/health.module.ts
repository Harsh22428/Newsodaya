import { Controller, Get, Inject, Module, ServiceUnavailableException } from '@nestjs/common'
import type postgres from 'postgres'
import { PG } from '../database/database.module'
import { Public } from '../common'

@Controller('health')
class HealthController {
  constructor(@Inject(PG) private readonly sql: postgres.Sql) {}

  /** Liveness. Must not touch the database -- a slow query is not a dead process. */
  @Public()
  @Get()
  live() {
    return { status: 'ok', uptime: Math.round(process.uptime()) }
  }

  /** Readiness. Cloud Run's startup probe points here; a red DB pulls the instance. */
  @Public()
  @Get('ready')
  async ready() {
    try {
      await this.sql`SELECT 1`
      return { status: 'ok', db: 'up' }
    } catch {
      throw new ServiceUnavailableException('database unreachable')
    }
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
