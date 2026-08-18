import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { and, eq, isNull } from 'drizzle-orm'
import * as argon2 from 'argon2'
import type { LoginBody, RegisterBody } from '@newsodaya/types'
import { DB, type Db } from '../database/database.module'
import { appUser, auditLog } from '../database/schema/app'
import { TokenService } from './token.service'

export interface AuthContext {
  ip?: string
  userAgent?: string
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly tokens: TokenService,
  ) {}

  /** Live users only -- a soft-deleted row must not be able to log in. */
  private liveUser(where: ReturnType<typeof eq>) {
    return this.db
      .select()
      .from(appUser)
      .where(and(where, isNull(appUser.deletedAt)))
      .limit(1)
  }

  private toPublic(u: typeof appUser.$inferSelect) {
    return {
      id: String(u.id),
      name: u.name,
      email: u.email,
      phone: u.phone,
      photoUrl: u.photoUrl,
      cityId: u.cityId,
      language: u.languagePref as 'hi' | 'en',
      isVerified: u.isVerified,
      createdAt: u.createdAt.toISOString(),
    }
  }

  async register(body: RegisterBody, ctx: AuthContext) {
    const [existing] = await this.liveUser(eq(appUser.email, body.email))
    if (existing) {
      throw new ConflictException('यह ईमेल पहले से पंजीकृत है। लॉगिन करें।')
    }

    // argon2id: memory-hard, so a leaked hash table is not worth GPU time.
    const passwordHash = await argon2.hash(body.password, { type: argon2.argon2id })

    const [user] = await this.db
      .insert(appUser)
      .values({
        email: body.email,
        phone: body.phone ?? null,
        passwordHash,
        name: body.name,
        cityId: body.cityId ? Number(body.cityId) : null,
        languagePref: body.language,
        // DPDP Act 2023: consent must be provable. Both are recorded
        // server-side -- a client-supplied timestamp proves nothing.
        consentAcceptedAt: new Date(),
        consentIp: ctx.ip ?? null,
      })
      .returning()

    await this.audit('register', user!.id, ctx)
    const issued = await this.tokens.issue(user!, ctx)
    return { user: this.toPublic(user!), issued }
  }

  async login(body: LoginBody, ctx: AuthContext) {
    const [user] = await this.liveUser(eq(appUser.email, body.email))

    // Same message and roughly the same work whether the email exists or the
    // password is wrong, so the endpoint is not an account-enumeration oracle.
    if (!user?.passwordHash) {
      await argon2.hash(body.password, { type: argon2.argon2id }).catch(() => undefined)
      throw new UnauthorizedException('ईमेल या पासवर्ड ग़लत है।')
    }

    const ok = await argon2.verify(user.passwordHash, body.password)
    if (!ok) throw new UnauthorizedException('ईमेल या पासवर्ड ग़लत है।')

    if (user.bannedAt) {
      throw new UnauthorizedException('यह खाता निलंबित है।')
    }

    await this.audit('login', user.id, ctx)
    const issued = await this.tokens.issue(user, ctx)
    return { user: this.toPublic(user), issued }
  }

  async refresh(presented: string, ctx: AuthContext) {
    const result = await this.tokens.rotate(presented, ctx, async (id) => {
      const [u] = await this.liveUser(eq(appUser.id, id))
      return u && !u.bannedAt ? u : null
    })
    const [full] = await this.liveUser(eq(appUser.id, result.user.id))
    return { user: this.toPublic(full!), issued: result }
  }

  async logout(presented: string) {
    await this.tokens.revoke(presented)
  }

  async findById(id: number) {
    const [u] = await this.liveUser(eq(appUser.id, id))
    return u ? this.toPublic(u) : null
  }

  async updateProfile(id: number, patch: Record<string, unknown>) {
    const [u] = await this.db
      .update(appUser)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(appUser.id, id), isNull(appUser.deletedAt)))
      .returning()
    return u ? this.toPublic(u) : null
  }

  /**
   * Soft delete. Play Store has required an in-app account deletion path since
   * 2024, and the DPDP Act requires honouring erasure.
   *
   * The row is anonymised immediately and tombstoned; a purge job removes it
   * after 30 days. The delay exists because deleting a user who has posted a
   * Public Report would destroy the audit trail that IT Rules 2021 requires us
   * to be able to produce on a takedown order.
   */
  async deleteAccount(id: number, ctx: AuthContext) {
    const now = new Date()
    await this.db
      .update(appUser)
      .set({
        deletedAt: now,
        email: `deleted+${id}@newsodaya.invalid`,
        phone: null,
        passwordHash: null,
        name: 'हटाया गया उपयोगकर्ता',
        photoUrl: null,
        updatedAt: now,
      })
      .where(eq(appUser.id, id))

    await this.tokens.revokeAllForUser(id)
    await this.audit('delete_account', id, ctx)
  }

  private async audit(action: string, userId: number, ctx: AuthContext) {
    await this.db.insert(auditLog).values({
      actorType: 'app_user',
      actorId: String(userId),
      action,
      entityType: 'app_user',
      entityId: String(userId),
      ip: ctx.ip ?? null,
      userAgent: ctx.userAgent ?? null,
    })
  }
}
