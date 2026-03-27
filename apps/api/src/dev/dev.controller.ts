import { Controller, Get, Post } from '@nestjs/common';
import { DevSeedService } from './dev-seed.service';
import { DevUserService } from './dev-user.service';
import { PrismaService } from '../db/prisma.service';

@Controller('dev')
export class DevController {
  constructor(
    private readonly seed: DevSeedService,
    private readonly devUser: DevUserService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('user')
  async currentDevUser() {
    const devUserId = await this.devUser.getDevUserId();
    return { devUserId, note: 'Dev helper user id (for demo shortcuts only).' };
  }

  @Get('status')
  async status() {
    const devUserId = await this.devUser.getDevUserId();
    const hasSeedData = Boolean(await this.prisma.post.findFirst({ select: { id: true } }));

    const [users, anime, manga, posts, customLists] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.media.count({ where: { type: 'ANIME' } }),
      this.prisma.media.count({ where: { type: 'MANGA' } }),
      this.prisma.post.count(),
      this.prisma.customList.count(),
    ]);

    const suggestedAnime = await this.prisma.media.findFirst({
      where: { type: 'ANIME' },
      orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, slug: true, titleRomaji: true, titleEnglish: true, type: true },
    });

    const suggestedList = await this.prisma.customList.findFirst({
      where: { isPublic: true },
      orderBy: [{ updatedAt: 'desc' }],
      select: { id: true, name: true, userId: true },
    });

    const demoAccounts = await this.prisma.user.findMany({
      where: { username: { in: ['akira', 'mika', 'ren', 'sora'] } },
      select: { id: true, username: true, email: true, displayName: true },
      orderBy: [{ username: 'asc' }],
    });

    return {
      devUserId,
      hasSeedData,
      counts: { users, anime, manga, posts, customLists },
      demoAccounts,
      passwordHint: 'Seeded demo password is `${username}12345` (development-only).',
      suggested: {
        anime: suggestedAnime,
        customList: suggestedList,
      },
      note: 'Dev-only endpoint. Auth is implemented; this is only for demo/seed guidance.',
    };
  }

  @Post('seed')
  seedAll() {
    return this.seed.seedAll();
  }
}
