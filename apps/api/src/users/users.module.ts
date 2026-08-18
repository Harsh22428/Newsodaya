import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Module,
  NotFoundException,
  Patch,
  Req,
  UsePipes,
} from '@nestjs/common'
import { eq } from 'drizzle-orm'
import type { Request } from 'express'
import {
  PreferencesSchema,
  UpdateMeBodySchema,
  type Preferences,
  type UpdateMeBody,
} from '@newsodaya/types'
import { CurrentUser, ZodValidationPipe, clientIp } from '../common'
import { AuthService } from '../auth/auth.service'
import { AuthModule } from '../auth/auth.module'
import { DB, type Db } from '../database/database.module'
import { appUser } from '../database/schema/app'

@Controller('me')
export class UsersController {
  constructor(
    private readonly auth: AuthService,
    @Inject(DB) private readonly db: Db,
  ) {}

  @Get()
  async me(@CurrentUser('id') id: number) {
    const user = await this.auth.findById(id)
    if (!user) throw new NotFoundException('खाता नहीं मिला')
    return user
  }

  @Patch()
  @UsePipes(new ZodValidationPipe(UpdateMeBodySchema))
  async update(@CurrentUser('id') id: number, @Body() body: UpdateMeBody) {
    const patch: Record<string, unknown> = {}
    if (body.name !== undefined) patch.name = body.name
    if (body.phone !== undefined) patch.phone = body.phone
    if (body.photoUrl !== undefined) patch.photoUrl = body.photoUrl
    if (body.cityId !== undefined) patch.cityId = body.cityId ? Number(body.cityId) : null

    const user = await this.auth.updateProfile(id, patch)
    if (!user) throw new NotFoundException('खाता नहीं मिला')
    return user
  }

  /**
   * Account deletion. Mandatory in-app since the 2024 Play Store policy, and
   * an erasure right under the DPDP Act.
   */
  @Delete()
  async remove(@CurrentUser('id') id: number, @Req() req: Request) {
    await this.auth.deleteAccount(id, {
      ip: clientIp(req),
      userAgent: req.headers['user-agent'],
    })
    return { ok: true, message: 'आपका खाता हटा दिया गया है।' }
  }

  @Get('preferences')
  async getPreferences(@CurrentUser('id') id: number) {
    const [u] = await this.db.select().from(appUser).where(eq(appUser.id, id)).limit(1)
    if (!u) throw new NotFoundException('खाता नहीं मिला')
    return {
      language: u.languagePref as 'hi' | 'en',
      cityId: u.cityId,
      notificationTopics: u.notificationTopics ?? [],
      dataSaver: u.dataSaver,
      readerScale: u.readerScale,
    }
  }

  @Patch('preferences')
  @UsePipes(new ZodValidationPipe(PreferencesSchema))
  async setPreferences(@CurrentUser('id') id: number, @Body() body: Preferences) {
    const patch: Record<string, unknown> = { updatedAt: new Date() }
    if (body.language !== undefined) patch.languagePref = body.language
    if (body.cityId !== undefined) patch.cityId = body.cityId ? Number(body.cityId) : null
    if (body.notificationTopics !== undefined) patch.notificationTopics = body.notificationTopics
    if (body.dataSaver !== undefined) patch.dataSaver = body.dataSaver
    if (body.readerScale !== undefined) patch.readerScale = body.readerScale

    const [u] = await this.db.update(appUser).set(patch).where(eq(appUser.id, id)).returning()
    if (!u) throw new NotFoundException('खाता नहीं मिला')
    return {
      language: u.languagePref as 'hi' | 'en',
      cityId: u.cityId,
      notificationTopics: u.notificationTopics ?? [],
      dataSaver: u.dataSaver,
      readerScale: u.readerScale,
    }
  }
}

@Module({ imports: [AuthModule], controllers: [UsersController] })
export class UsersModule {}
