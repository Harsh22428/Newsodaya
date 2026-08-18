import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  Module,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UsePipes,
} from '@nestjs/common'
import { APP_GUARD, Reflector } from '@nestjs/core'
import { ConfigService, ConfigModule } from '@nestjs/config'
import { JwtModule, JwtService } from '@nestjs/jwt'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import {
  LoginBodySchema,
  RegisterBodySchema,
  type LoginBody,
  type RegisterBody,
} from '@newsodaya/types'
import {
  IS_PUBLIC_KEY,
  Public,
  ZodValidationPipe,
  clientIp,
  type RequestUser,
} from '../common'
import { AuthService } from './auth.service'
import { TokenService, REFRESH_TTL_MS, type AccessClaims } from './token.service'

const REFRESH_COOKIE = 'nd_rt'

/**
 * Global JWT guard. Everything is authenticated unless marked @Public().
 *
 * Defaulting to closed is the point: a new endpoint that someone forgets to
 * annotate fails safe (401) rather than leaking.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ])

    const req = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>()
    const header = req.headers.authorization
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined

    // Public routes still decode a token when present, so a logged-in reader
    // gets personalised data (hasMetoo, bookmarked) from a cacheable endpoint.
    if (token) {
      try {
        const claims = await this.jwt.verifyAsync<AccessClaims>(token, {
          secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        })
        req.user = { id: claims.sub, email: claims.email, jti: claims.jti }
      } catch {
        if (!isPublic) throw new UnauthorizedException('सत्र समाप्त हो गया।')
      }
    }

    if (isPublic) return true
    if (!req.user) throw new UnauthorizedException('कृपया लॉगिन करें।')
    return true
  }
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Web gets the refresh token in an httpOnly cookie (immune to XSS); the app
   * gets it in the body for Expo SecureStore. One endpoint, one header.
   */
  private respond(
    res: Response,
    req: Request,
    payload: { user: unknown; issued: { accessToken: string; refreshToken: string; expiresIn: number } },
  ) {
    const isApp = req.headers['x-client'] === 'app'
    if (!isApp) {
      res.cookie(REFRESH_COOKIE, payload.issued.refreshToken, {
        httpOnly: true,
        secure: this.config.get('NODE_ENV') === 'production',
        sameSite: 'lax',
        domain: this.config.get<string>('COOKIE_DOMAIN') || undefined,
        maxAge: REFRESH_TTL_MS,
        path: '/v1/auth',
      })
    }
    return {
      user: payload.user,
      tokens: {
        accessToken: payload.issued.accessToken,
        expiresIn: payload.issued.expiresIn,
        ...(isApp ? { refreshToken: payload.issued.refreshToken } : {}),
      },
    }
  }

  private ctx(req: Request) {
    return { ip: clientIp(req), userAgent: req.headers['user-agent'] }
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @UsePipes(new ZodValidationPipe(RegisterBodySchema))
  async register(@Body() body: RegisterBody, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, req, await this.auth.register(body, this.ctx(req)))
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @UsePipes(new ZodValidationPipe(LoginBodySchema))
  async login(@Body() body: LoginBody, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, req, await this.auth.login(body, this.ctx(req)))
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const presented =
      (req.body as { refreshToken?: string } | undefined)?.refreshToken ??
      (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE]
    if (!presented) throw new UnauthorizedException('रिफ्रेश टोकन नहीं मिला।')
    return this.respond(res, req, await this.auth.refresh(presented, this.ctx(req)))
  }

  @Public()
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const presented =
      (req.body as { refreshToken?: string } | undefined)?.refreshToken ??
      (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE]
    if (presented) await this.auth.logout(presented)
    res.clearCookie(REFRESH_COOKIE, { path: '/v1/auth' })
    return { ok: true }
  }

  /**
   * OTP surface exists so the contract is settled, but the provider is a stub
   * until Phase 3. Wiring MSG91 means implementing one interface, not
   * redesigning the endpoints -- and DLT template registration in India takes
   * days, so the shape needs to be agreed well before the app ships.
   */
  @Public()
  @Get('otp/status')
  otpStatus() {
    return { enabled: false, provider: null, note: 'OTP ships in Phase 3 (see docs/PRD.md Q5).' }
  }
}

@Module({
  imports: [
    ConfigModule,
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
