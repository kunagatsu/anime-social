import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { FollowDto } from './dto/follow.dto';
import { ProfileService } from './profile.service';
import { PrismaService } from '../db/prisma.service';
import { ActivityService } from '../activity/activity.service';

@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get(':id/summary')
  @UseGuards(JwtOptionalAuthGuard)
  summary(@Param('id') id: string, @CurrentUser() user: { userId: string } | null) {
    return this.profileService.summary(id, user?.userId ?? null);
  }

  @Get(':id/custom-lists')
  @UseGuards(JwtOptionalAuthGuard)
  customLists(@Param('id') id: string, @CurrentUser() user: { userId: string } | null) {
    return this.profileService.customLists(id, user?.userId ?? null);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/follow')
  async follow(
    @Param('id') id: string,
    @CurrentUserId() followerId: string,
    @Body() _dto: FollowDto,
  ) {
    if (followerId === id) return { ok: true };
    await this.prisma.follow.upsert({
      where: { followerId_followingId: { followerId, followingId: id } },
      create: { followerId, followingId: id },
      update: {},
    });

    await this.activity.createUserFollowed({ recipientUserId: id, actorUserId: followerId });
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/follow')
  async unfollow(
    @Param('id') id: string,
    @CurrentUserId() followerId: string,
    @Body() _dto: FollowDto,
  ) {
    if (followerId === id) return { ok: true };
    await this.prisma.follow.deleteMany({ where: { followerId, followingId: id } });
    await this.activity.removeUserFollowed({ recipientUserId: id, actorUserId: followerId });
    return { ok: true };
  }
}
