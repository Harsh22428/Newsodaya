import { Inject, Injectable, UnauthorizedException, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { and, eq, isNull } from 'drizzle-orm'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { DB, type Db } from '../database/database.module'
import { refreshToken } from '../database/schema/app'

export const ACCESS_TTL_SECONDS = 15 * 60 // 15 minutes
export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export interface AccessClaims {
  sub: number
  email: string
  jti: string
  lang: string
  city?: number | null
}

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name)

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** SHA-256 is right here: the input is 256 bits of entropy, so there is
   *  nothing to brute-force and argon2's cost would just slow every refresh. */
  private hash(token: string) {
    return createHash('sha256').update(token).digest('hex')
  }

  private signAccess(claims: Omit<AccessClaims, 'jti'>): { token: string; jti: string } {
    const jti = randomUUID()
    const token = this.jwt.sign(
      { ...claims, jti },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TTL_SECONDS,
      },
    )
    return { token, jti }
  }

  /**
   * Issues a new access + refresh pair.
   *
   * The refresh token is opaque random bytes, not a JWT: a JWT cannot be
   * revoked, and a 30-day unrevokable credential is not acceptable. Only its
   * hash is stored, so a database leak does not hand out sessions.
   */
  async issue(
    user: { id: number; email: string; languagePref: string; cityId: number | null },
    ctx: { ip?: string; userAgent?: string; familyId?: string },
  ) {
    const { token: accessToken } = this.signAccess({
      sub: user.id,
      email: user.email,
      lang: user.languagePref,
      city: user.cityId,
    })

    const raw = randomBytes(32).toString('base64url')
    const familyId = ctx.familyId ?? randomUUID()

    const [row] = await this.db
      .insert(refreshToken)
      .values({
        userId: user.id,
        tokenHash: this.hash(raw),
        familyId,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        ip: ctx.ip,
        userAgent: ctx.userAgent,
      })
      .returning({ id: refreshToken.id })

    return {
      accessToken,
      refreshToken: raw,
      refreshTokenId: row!.id,
      familyId,
      expiresIn: ACCESS_TTL_SECONDS,
    }
  }

  /**
   * Rotates a refresh token, with reuse detection.
   *
   * Every refresh mints a new token and marks the old one `replacedBy`. If a
   * token that has ALREADY been replaced is presented again, the only
   * explanations are a stolen token or a cloned session -- so the entire
   * family is revoked and the user has to log in again.
   *
   * This is what makes a 30-day refresh lifetime defensible. Without it, one
   * leaked token is a month of silent access.
   */
  async rotate(
    presented: string,
    ctx: { ip?: string; userAgent?: string },
    loadUser: (id: number) => Promise<{
      id: number
      email: string
      languagePref: string
      cityId: number | null
    } | null>,
  ) {
    const hash = this.hash(presented)

    const [existing] = await this.db
      .select()
      .from(refreshToken)
      .where(eq(refreshToken.tokenHash, hash))
      .limit(1)

    if (!existing) throw new UnauthorizedException('सत्र समाप्त हो गया। दोबारा लॉगिन करें।')

    if (existing.replacedBy !== null || existing.revokedAt !== null) {
      this.logger.warn(
        `refresh token reuse detected for user ${existing.userId}; revoking family ${existing.familyId}`,
      )
      await this.revokeFamily(existing.familyId)
      throw new UnauthorizedException('सुरक्षा कारणों से सत्र समाप्त कर दिया गया। दोबारा लॉगिन करें।')
    }

    if (existing.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('सत्र समाप्त हो गया। दोबारा लॉगिन करें।')
    }

    const user = await loadUser(existing.userId)
    if (!user) throw new UnauthorizedException('खाता उपलब्ध नहीं है।')

    const issued = await this.issue(user, { ...ctx, familyId: existing.familyId })

    await this.db
      .update(refreshToken)
      .set({ replacedBy: issued.refreshTokenId, revokedAt: new Date() })
      .where(eq(refreshToken.id, existing.id))

    return { ...issued, user }
  }

  async revoke(presented: string) {
    await this.db
      .update(refreshToken)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshToken.tokenHash, this.hash(presented)), isNull(refreshToken.revokedAt)))
  }

  async revokeFamily(familyId: string) {
    await this.db
      .update(refreshToken)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshToken.familyId, familyId), isNull(refreshToken.revokedAt)))
  }

  /** Used by account deletion and by a ban. */
  async revokeAllForUser(userId: number) {
    await this.db
      .update(refreshToken)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshToken.userId, userId), isNull(refreshToken.revokedAt)))
  }
}
