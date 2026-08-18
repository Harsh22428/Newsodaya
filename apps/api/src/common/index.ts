/**
 * Cross-cutting API plumbing: error shape, response envelope, cursor codec,
 * cache headers, zod validation, and the decorators the guards read.
 *
 * All of it is proven in Phase 0 by the geo and auth endpoints, so the content
 * endpoints inherit a settled contract rather than inventing one each.
 */
import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExecutionContext,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
  PipeTransform,
  SetMetadata,
  createParamDecorator,
  type ArgumentMetadata,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { createHash } from 'node:crypto'
import { map, type Observable } from 'rxjs'
import type { ZodType } from 'zod'

// ---------------------------------------------------------------- decorators

export const IS_PUBLIC_KEY = 'isPublic'
/** Opt out of the global JWT guard. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)

export const ROLES_KEY = 'roles'
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles)

export const CACHE_KEY = 'cacheControl'
/**
 * Public cache policy for anonymous GETs. stale-while-revalidate is what lets
 * a breaking story survive a traffic spike -- the CDN keeps serving the old
 * copy while it fetches the new one, instead of stampeding the origin.
 */
export const CacheFor = (seconds: number, swr = seconds * 10) =>
  SetMetadata(CACHE_KEY, { seconds, swr })

export interface RequestUser {
  id: number
  email: string
  jti: string
}

export const CurrentUser = createParamDecorator((data: keyof RequestUser | undefined, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>()
  return data ? req.user?.[data] : req.user
})

/** Honours X-Forwarded-For, because behind Cloudflare + Cloud Run it is the only truth. */
export const clientIp = (req: Request): string => {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0]!.trim()
  if (Array.isArray(fwd) && fwd.length) return fwd[0]!.split(',')[0]!.trim()
  return req.ip ?? 'unknown'
}

// --------------------------------------------------------------------- errors

/** RFC 7807 problem+json. Every error response, without exception. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Http')

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()
    const req = ctx.getRequest<Request>()

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR

    let title = 'Internal Server Error'
    let detail: string | undefined
    let errors: Record<string, string[]> | undefined

    if (exception instanceof HttpException) {
      const body = exception.getResponse()
      if (typeof body === 'string') {
        title = body
      } else if (body && typeof body === 'object') {
        const b = body as Record<string, unknown>
        title = (b.error as string) ?? exception.name
        detail = typeof b.message === 'string' ? b.message : undefined
        if (Array.isArray(b.message)) detail = b.message.join('; ')
        errors = b.errors as Record<string, string[]> | undefined
      }
    }

    if (status >= 500) {
      // Never leak an internal message to a client; log it instead.
      this.logger.error(`${req.method} ${req.url}`, (exception as Error)?.stack)
      detail = undefined
    }

    res
      .status(status)
      .type('application/problem+json')
      .json({
        type: 'about:blank',
        title,
        status,
        ...(detail ? { detail } : {}),
        ...(errors ? { errors } : {}),
        instance: req.originalUrl,
      })
  }
}

// ------------------------------------------------------------------ envelope

/**
 * Wraps successful bodies as { data, meta }.
 *
 * A handler returning { data, meta } already is passed through untouched, so
 * paginated endpoints can supply their own nextCursor.
 */
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(_ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((body) => {
        if (body && typeof body === 'object' && 'data' in (body as object)) return body
        return { data: body }
      }),
    )
  }
}

/**
 * Cache-Control + ETag for public GETs.
 *
 * The ETag is a hash of the serialized body, so a repeat request with
 * If-None-Match gets a 304 and no payload. On Indian 4G that saves real bytes
 * on feed polling.
 */
@Injectable()
export class CacheInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = ctx.switchToHttp()
    const req = http.getRequest<Request & { user?: RequestUser }>()
    const res = http.getResponse<Response>()

    const handler = ctx.getHandler()
    const policy = Reflect.getMetadata(CACHE_KEY, handler) as
      | { seconds: number; swr: number }
      | undefined

    return next.handle().pipe(
      map((body) => {
        // Anything user-scoped must never be cached by a shared cache.
        if (req.user || !policy || req.method !== 'GET') {
          res.setHeader('Cache-Control', 'private, no-store')
          return body
        }

        res.setHeader(
          'Cache-Control',
          `public, max-age=0, s-maxage=${policy.seconds}, stale-while-revalidate=${policy.swr}`,
        )

        const etag = `W/"${createHash('sha1').update(JSON.stringify(body ?? null)).digest('base64url')}"`
        res.setHeader('ETag', etag)

        if (req.headers['if-none-match'] === etag) {
          res.status(HttpStatus.NOT_MODIFIED)
          return undefined
        }
        return body
      }),
    )
  }
}

// ------------------------------------------------------------------ zod pipe

/**
 * Validates with the same zod schemas the web and app forms use
 * (@newsodaya/types), so a rule cannot be enforced in one place and not the
 * other.
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value)
    if (result.success) return result.data

    const errors: Record<string, string[]> = {}
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_'
      ;(errors[key] ??= []).push(issue.message)
    }
    throw new HttpException(
      { error: 'Validation Failed', message: 'अनुरोध में त्रुटि है', errors },
      HttpStatus.UNPROCESSABLE_ENTITY,
    )
  }
}

// -------------------------------------------------------------------- cursor

/**
 * Opaque keyset cursor.
 *
 * Offset pagination is wrong for a news feed: new articles land at the top
 * constantly, so by the time a reader asks for page 2 the offset points
 * somewhere else and rows are duplicated or skipped. The cursor encodes the
 * last row's sort key instead.
 */
export interface Cursor {
  /** ISO timestamp of the last item. */
  t: string
  /** Tie-breaker id, for items sharing a timestamp. */
  i: number
  /** Optional score, for the ranked home feed. */
  s?: number
  /**
   * Reference time the score was computed against, for ranked feeds.
   *
   * The home-feed score has a recency term, so scores computed against now()
   * drift downward between requests. That breaks the keyset boundary: a row
   * that scored exactly S on page 1 scores S-epsilon by page 2 and satisfies
   * "score < S" again, so it appears twice. Pinning the reference time for the
   * whole scroll makes the sort key stable.
   */
  r?: string
}

export const encodeCursor = (c: Cursor): string =>
  Buffer.from(JSON.stringify(c), 'utf8').toString('base64url')

export const decodeCursor = (raw?: string): Cursor | null => {
  if (!raw) return null
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as Cursor
    if (typeof parsed?.t !== 'string' || typeof parsed?.i !== 'number') return null
    return parsed
  } catch {
    // A malformed cursor is a client bug, not a server error -- start over.
    return null
  }
}

export const listResponse = <T>(items: T[], toCursor: (item: T) => Cursor, limit: number) => {
  const hasMore = items.length > limit
  const data = hasMore ? items.slice(0, limit) : items
  const last = data[data.length - 1]
  return {
    data,
    meta: {
      nextCursor: hasMore && last ? encodeCursor(toCursor(last)) : null,
      count: data.length,
    },
  }
}
