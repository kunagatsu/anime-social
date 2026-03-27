import { Injectable } from '@nestjs/common';
import { MediaListStatus, MediaType } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';

function dedupeById<T extends { id: string }>(items: T[]) {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const it of items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
}

@Injectable()
export class OnboardingService {
  constructor(private readonly prisma: PrismaService) {}

  async options(viewerUserId: string) {
    const [
      trendingAnime,
      trendingManga,
      recentlyAddedAnime,
      recentlyAddedManga,
      existingPicks,
      following,
    ] = await Promise.all([
      this.prisma.media.findMany({
        take: 12,
        where: { type: MediaType.ANIME },
        orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
        include: { animeDetails: true },
      }),
      this.prisma.media.findMany({
        take: 12,
        where: { type: MediaType.MANGA },
        orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
        include: { mangaDetails: true },
      }),
      this.prisma.media.findMany({
        take: 12,
        where: { type: MediaType.ANIME },
        orderBy: [{ createdAt: 'desc' }],
        include: { animeDetails: true },
      }),
      this.prisma.media.findMany({
        take: 12,
        where: { type: MediaType.MANGA },
        orderBy: [{ createdAt: 'desc' }],
        include: { mangaDetails: true },
      }),
      this.prisma.userOnboardingPick.findMany({
        where: { userId: viewerUserId },
        select: { mediaId: true },
      }),
      this.prisma.follow.findMany({
        where: { followerId: viewerUserId },
        select: { followingId: true },
      }),
    ]);

    const picksSet = new Set(existingPicks.map((p) => p.mediaId));
    const followingSet = new Set(following.map((f) => f.followingId));

    const media = dedupeById([
      ...trendingAnime,
      ...recentlyAddedAnime,
      ...trendingManga,
      ...recentlyAddedManga,
    ]).map((m) => ({
      id: m.id,
      type: m.type,
      slug: m.slug,
      titleRomaji: m.titleRomaji,
      titleEnglish: m.titleEnglish,
      coverImageUrl: m.coverImageUrl,
      averageScore: m.averageScore,
      seasonLabel:
        m.type === 'ANIME' && (m as any).animeDetails?.season && (m as any).animeDetails?.seasonYear
          ? `${(m as any).animeDetails.season} ${(m as any).animeDetails.seasonYear}`
          : null,
      pickedByMe: picksSet.has(m.id),
    }));

    const suggestedUsersRaw = await this.prisma.user.findMany({
      take: 8,
      where: { id: { not: viewerUserId } },
      orderBy: [
        { posts: { _count: 'desc' } },
        { followers: { _count: 'desc' } },
        { createdAt: 'asc' },
      ],
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        _count: { select: { posts: true, followers: true } },
      },
    });

    const suggestedUsers = suggestedUsersRaw.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      stats: { posts: u._count.posts, followers: u._count.followers },
      followedByMe: followingSet.has(u.id),
    }));

    return { media, suggestedUsers };
  }

  async complete(
    viewerUserId: string,
    dto: { mediaIds?: string[]; animeIds?: string[]; followUserIds?: string[] },
  ) {
    const mediaIds = Array.from(
      new Set(
        [...(dto.mediaIds ?? []), ...(dto.animeIds ?? [])].map((x) => x.trim()).filter(Boolean),
      ),
    ).slice(0, 12);
    const followUserIds = Array.from(
      new Set((dto.followUserIds ?? []).map((x) => x.trim()).filter(Boolean)),
    )
      .filter((x) => x !== viewerUserId)
      .slice(0, 12);

    const [validMedia, validUsers] = await Promise.all([
      mediaIds.length
        ? this.prisma.media.findMany({ where: { id: { in: mediaIds } }, select: { id: true } })
        : Promise.resolve([]),
      followUserIds.length
        ? this.prisma.user.findMany({ where: { id: { in: followUserIds } }, select: { id: true } })
        : Promise.resolve([]),
    ]);
    const validMediaIds = validMedia.map((m) => m.id);
    const validFollowUserIds = validUsers.map((u) => u.id);

    await this.prisma.$transaction(async (tx) => {
      await tx.userOnboardingPick.deleteMany({ where: { userId: viewerUserId } });

      if (validMediaIds.length) {
        await tx.userOnboardingPick.createMany({
          data: validMediaIds.map((mediaId) => ({ userId: viewerUserId, mediaId })),
          skipDuplicates: true,
        });

        await tx.mediaListEntry.createMany({
          data: validMediaIds.map((mediaId) => ({
            userId: viewerUserId,
            mediaId,
            status: MediaListStatus.PLANNED,
            progress: null,
            score: null,
            notes: null,
            startedAt: null,
            completedAt: null,
          })),
          skipDuplicates: true,
        });
      }

      if (validFollowUserIds.length) {
        await tx.follow.createMany({
          data: validFollowUserIds.map((followingId) => ({
            followerId: viewerUserId,
            followingId,
          })),
          skipDuplicates: true,
        });
      }

      await tx.user.update({
        where: { id: viewerUserId },
        data: { onboardingCompleted: true, onboardingCompletedAt: new Date() },
        select: { id: true },
      });
    });

    const user = await this.prisma.user.findUnique({
      where: { id: viewerUserId },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        bannerUrl: true,
        accentColor: true,
        onboardingCompleted: true,
      },
    });

    return { user };
  }
}
