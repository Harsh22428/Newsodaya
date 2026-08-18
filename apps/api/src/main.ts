import 'reflect-metadata'
import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { ConfigService } from '@nestjs/config'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true })
  const config = app.get(ConfigService)
  const logger = new Logger('Bootstrap')

  // Behind Cloudflare -> Cloud Run there are two proxies, so X-Forwarded-For
  // is the only real client IP. It feeds rate limiting and the UGC audit log.
  app.set('trust proxy', true)

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(compression())
  app.use(cookieParser())

  app.enableCors({
    origin: config.getOrThrow<string[]>('CORS_ORIGINS'),
    credentials: true,
    // The app sets X-Client: app to get its refresh token in the body rather
    // than a cookie.
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Client', 'If-None-Match'],
    exposedHeaders: ['ETag'],
  })

  // /v1 in the path, not @nestjs/versioning: simpler, and it keeps health
  // under the same prefix so the load-balancer config stays uniform.
  app.setGlobalPrefix('v1')

  // No global ValidationPipe: every body is validated by ZodValidationPipe
  // against the same @newsodaya/types schema the web and app forms use, so a
  // class-validator DTO layer would be a second, divergent source of truth.
  app.enableShutdownHooks()

  if (config.get('NODE_ENV') !== 'production') {
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Newsodaya API')
        .setDescription('सच की पहली किरण — public read API, auth, and UGC.')
        .setVersion('1.0')
        .addBearerAuth()
        .build(),
    )
    SwaggerModule.setup('v1/docs', app, doc)
  }

  const port = config.get<number>('PORT') ?? 8080
  await app.listen(port, '0.0.0.0')
  logger.log(`Newsodaya API listening on :${port} (/v1)`)
}

bootstrap().catch((err) => {
  // Env validation failures land here. Failing loudly at boot beats 500ing on
  // the first request that needs the missing value.
  console.error('[api] failed to start:', err)
  process.exit(1)
})
