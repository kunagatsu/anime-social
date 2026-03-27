import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaListStatus, MediaType } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: string, viewerUserId: string | null) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        bannerUrl: true,
        accentColor: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { followers: true, following: true, posts: true, mediaList: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const topByScore = await this.prisma.mediaListEntry.findMany({
      where: { userId, score: { not: null } },
      take: 3,
      orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
      include: {
        media: {
          select: {
            id: true,
            type: true,
            slug: true,
            titleRomaji: true,
            titleEnglish: true,
            coverImageUrl: true,
          },
        },
      },
    });

    const remaining = 3 - topByScore.length;
    const recentCompletedNoScore =
      remaining > 0
        ? await this.prisma.mediaListEntry.findMany({
            where: { userId, score: null, status: MediaListStatus.COMPLETED },
            take: remaining,
            orderBy: [{ updatedAt: 'desc' }],
            include: {
              media: {
                select: {
                  id: true,
                  type: true,
                  slug: true,
                  titleRomaji: true,
                  titleEnglish: true,
                  coverImageUrl: true,
                },
              },
            },
          })
        : [];

    const highlightedMedia = [...topByScore, ...recentCompletedNoScore].map((e) => ({
      media: e.media,
      status: e.status,
      score: e.score,
      progress: e.progress,
      updatedAt: e.updatedAt,
    }));

    const [animeCounts, mangaCounts] = await Promise.all([
      this.prisma.mediaListEntry.groupBy({
        by: ['status'],
        where: { userId, media: { type: MediaType.ANIME } },
        _count: { _all: true },
      }),
      this.prisma.mediaListEntry.groupBy({
        by: ['status'],
        where: { userId, media: { type: MediaType.MANGA } },
        _count: { _all: true },
      }),
    ]);

    const counts = {
      ANIME: { IN_PROGRESS: 0, COMPLETED: 0, DROPPED: 0, PLANNED: 0 },
      MANGA: { IN_PROGRESS: 0, COMPLETED: 0, DROPPED: 0, PLANNED: 0 },
    };
    for (const row of animeCounts) counts.ANIME[row.status] = row._count._all;
    for (const row of mangaCounts) counts.MANGA[row.status] = row._count._all;

    const followedByMe =
      viewerUserId && viewerUserId !== userId
        ? Boolean(
            await this.prisma.follow.findUnique({
              where: { followerId_followingId: { followerId: viewerUserId, followingId: userId } },
              select: { followerId: true },
            }),
          )
        : false;

    const customListsWhere: { userId: string; isPublic?: boolean } = { userId };
    const canSeePrivate = viewerUserId === userId;
    if (!canSeePrivate) customListsWhere.isPublic = true;

    const customListsCount = await this.prisma.customList.count({ where: customListsWhere });

    const publicCustomListsPreview = await this.prisma.customList.findMany({
      where: { userId, isPublic: true },
      take: 2,
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        _count: { select: { items: true } },
        items: {
          take: 3,
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          include: {
            media: {
              select: {
                id: true,
                type: true,
                slug: true,
                titleRomaji: true,
                titleEnglish: true,
                coverImageUrl: true,
              },
            },
          },
        },
      },
    });

    const onboardingPicksPreview = await this.prisma.userOnboardingPick.findMany({
      where: { userId },
      take: 6,
      orderBy: [{ createdAt: 'desc' }],
      include: {
        media: {
          select: {
            id: true,
            type: true,
            slug: true,
            titleRomaji: true,
            titleEnglish: true,
            coverImageUrl: true,
          },
        },
      },
    });

    const [topMediaAgg, topCharacterAgg] = await Promise.all([
      this.prisma.post.groupBy({
        by: ['mediaId'],
        where: { authorId: userId },
        _count: { mediaId: true },
        orderBy: { _count: { mediaId: 'desc' } },
        take: 3,
      }),
      this.prisma.post.groupBy({
        by: ['characterId'],
        where: { authorId: userId, characterId: { not: null } },
        _count: { characterId: true },
        orderBy: { _count: { characterId: 'desc' } },
        take: 3,
      }),
    ]);

    const topMediaIds = topMediaAgg.map((r) => r.mediaId);
    const topCharacterIds = topCharacterAgg.map((r) => r.characterId).filter(Boolean) as string[];

    const [topMediaRows, topCharacterRows] = await Promise.all([
      topMediaIds.length
        ? this.prisma.media.findMany({
            where: { id: { in: topMediaIds } },
            select: {
              id: true,
              type: true,
              slug: true,
              titleRomaji: true,
              titleEnglish: true,
              coverImageUrl: true,
            },
          })
        : Promise.resolve([]),
      topCharacterIds.length
        ? this.prisma.character.findMany({
            where: { id: { in: topCharacterIds } },
            select: {
              id: true,
              slug: true,
              name: true,
              imageUrl: true,
              media: {
                select: {
                  id: true,
                  type: true,
                  slug: true,
                  titleRomaji: true,
                  titleEnglish: true,
                  coverImageUrl: true,
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const topMediaById = new Map(topMediaRows.map((m) => [m.id, m]));
    const topCharacterById = new Map(topCharacterRows.map((c) => [c.id, c]));

    return {
      user,
      stats: {
        followers: user._count.followers,
        following: user._count.following,
        posts: user._count.posts,
      },
      listCounts: counts,
      highlightedMedia,
      onboardingPicksPreview: onboardingPicksPreview.map((p) => p.media),
      fandom: {
        topMediaPostedAbout: topMediaAgg
          .map((r) => {
            const m = topMediaById.get(r.mediaId);
            if (!m) return null;
            return { media: m, postCount: r._count.mediaId };
          })
          .filter(Boolean),
        topCharactersPostedAbout: topCharacterAgg
          .map((r) => {
            const id = r.characterId as string | null;
            if (!id) return null;
            const c = topCharacterById.get(id);
            if (!c) return null;
            return { character: c, postCount: r._count.characterId };
          })
          .filter(Boolean),
      },
      customListsCount,
      publicCustomListsPreview: publicCustomListsPreview.map((l) => ({
        id: l.id,
        name: l.name,
        description: l.description,
        isPublic: l.isPublic,
        updatedAt: l.updatedAt,
        itemCount: l._count.items,
        previewMedia: l.items.map((i) => i.media),
      })),
      followedByMe,
    };
  }

  async customLists(userId: string, viewerUserId: string | null) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');

    const includePrivate = viewerUserId === userId;
    const where: { userId: string; isPublic?: boolean } = { userId };
    if (!includePrivate) where.isPublic = true;

    const items = await this.prisma.customList.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        _count: { select: { items: true } },
        items: {
          take: 3,
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          include: {
            media: {
              select: {
                id: true,
                type: true,
                slug: true,
                titleRomaji: true,
                titleEnglish: true,
                coverImageUrl: true,
              },
            },
          },
        },
      },
    });

    return {
      items: items.map((l) => ({
        id: l.id,
        userId: l.userId,
        name: l.name,
        description: l.description,
        isPublic: l.isPublic,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
        itemCount: l._count.items,
        previewMedia: l.items.map((i) => i.media),
      })),
    };
  }
}
