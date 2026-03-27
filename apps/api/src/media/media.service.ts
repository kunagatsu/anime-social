import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaListStatus, MediaType, PostCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';
import { UpdateMediaListEntryDto } from './dto/update-media-list-entry.dto';
import { UpsertMediaListEntryDto } from './dto/upsert-media-list-entry.dto';

function shapeMedia(m: any) {
  return {
    id: m.id,
    type: m.type,
    slug: m.slug,
    titleRomaji: m.titleRomaji,
    titleEnglish: m.titleEnglish,
    titleNative: m.titleNative ?? null,
    synopsis: m.synopsis ?? null,
    coverImageUrl: m.coverImageUrl ?? null,
    bannerImageUrl: m.bannerImageUrl ?? null,
    status: m.status ?? null,
    averageScore: m.averageScore ?? null,
    seasonLabel:
      m.type === 'ANIME' && m.animeDetails?.season && m.animeDetails?.seasonYear
        ? `${m.animeDetails.season} ${m.animeDetails.seasonYear}`
        : null,
    details:
      m.type === 'ANIME'
        ? {
            season: m.animeDetails?.season ?? null,
            seasonYear: m.animeDetails?.seasonYear ?? null,
            episodes: m.animeDetails?.episodes ?? null,
          }
        : {
            chapters: m.mangaDetails?.chapters ?? null,
            volumes: m.mangaDetails?.volumes ?? null,
          },
  };
}

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  async list(limit = 30, type?: MediaType) {
    const take = Math.min(100, Math.max(1, limit));
    const items = await this.prisma.media.findMany({
      where: type ? { type } : {},
      take,
      orderBy: [{ createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });
    return { items: items.map(shapeMedia) };
  }

  async byId(id: string) {
    const item = await this.prisma.media.findUnique({
      where: { id },
      include: { animeDetails: true, mangaDetails: true },
    });
    if (!item) throw new NotFoundException('Media not found');

    const [postCount, listAgg, completedCount, avgUserScore, featuredCharacters] =
      await Promise.all([
        this.prisma.post.count({ where: { mediaId: id } }),
        this.prisma.mediaListEntry.aggregate({ where: { mediaId: id }, _count: { _all: true } }),
        this.prisma.mediaListEntry.count({
          where: { mediaId: id, status: MediaListStatus.COMPLETED },
        }),
        this.prisma.mediaListEntry.aggregate({
          where: { mediaId: id, score: { not: null } },
          _avg: { score: true },
        }),
        this.prisma.character.findMany({
          where: { mediaId: id },
          take: 6,
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          select: { id: true, slug: true, name: true, nameNative: true, imageUrl: true },
        }),
      ]);

    return {
      item: {
        ...shapeMedia(item),
        community: {
          postCount,
          listEntryCount: listAgg._count._all,
          completedCount,
          avgUserScore: avgUserScore._avg.score,
        },
        featuredCharacters,
      },
    };
  }

  async search(q: string, limit = 30, type?: MediaType) {
    const query = q.trim();
    if (!query) return { items: [] };
    const take = Math.min(50, Math.max(1, limit));

    const items = await this.prisma.media.findMany({
      where: {
        ...(type ? { type } : {}),
        OR: [
          { slug: { contains: query, mode: 'insensitive' } },
          { titleRomaji: { contains: query, mode: 'insensitive' } },
          { titleEnglish: { contains: query, mode: 'insensitive' } },
          { titleNative: { contains: query, mode: 'insensitive' } },
        ],
      },
      take,
      orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });

    return { items: items.map(shapeMedia) };
  }

  async recentlyAdded(limit = 30, type?: MediaType) {
    const take = Math.min(50, Math.max(1, limit));
    const items = await this.prisma.media.findMany({
      where: type ? { type } : {},
      take,
      orderBy: [{ createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });
    return { items: items.map(shapeMedia) };
  }

  async trending(limit = 20, type?: MediaType) {
    const take = Math.min(50, Math.max(1, limit));
    const items = await this.prisma.media.findMany({
      where: type ? { type } : {},
      take,
      orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });
    return { items: items.map(shapeMedia) };
  }

  async popular(limit = 20, type?: MediaType) {
    const take = Math.min(50, Math.max(1, limit));

    const items = await this.prisma.media.findMany({
      where: type ? { type } : {},
      take: Math.min(200, take * 10),
      orderBy: [{ createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });

    const ids = items.map((m) => m.id);

    const [postCounts, listCounts, completedCounts] = await Promise.all([
      this.prisma.post.groupBy({
        by: ['mediaId'],
        where: { mediaId: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.mediaListEntry.groupBy({
        by: ['mediaId'],
        where: { mediaId: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.mediaListEntry.groupBy({
        by: ['mediaId'],
        where: { mediaId: { in: ids }, status: MediaListStatus.COMPLETED },
        _count: { _all: true },
      }),
    ]);

    const postsById = new Map(
      postCounts.filter((x) => x.mediaId).map((x) => [x.mediaId as string, x._count._all] as const),
    );
    const listById = new Map(listCounts.map((x) => [x.mediaId, x._count._all] as const));
    const completedById = new Map(completedCounts.map((x) => [x.mediaId, x._count._all] as const));

    const scored = items.map((m) => {
      const posts = postsById.get(m.id) ?? 0;
      const lists = listById.get(m.id) ?? 0;
      const completed = completedById.get(m.id) ?? 0;
      const scoreFallback = (m.averageScore ?? 0) / 10;
      const score = posts * 3 + lists * 2 + completed * 2.5 + scoreFallback;
      return { m, score };
    });

    scored.sort((a, b) => b.score - a.score || (b.m.averageScore ?? 0) - (a.m.averageScore ?? 0));

    return { items: scored.slice(0, take).map((x) => shapeMedia(x.m)) };
  }

  async currentSeason(limit = 20) {
    const take = Math.min(50, Math.max(1, limit));
    const year = new Date().getUTCFullYear();

    const items = await this.prisma.media.findMany({
      where: {
        type: MediaType.ANIME,
        animeDetails: { seasonYear: year },
      },
      take,
      orderBy: [{ averageScore: 'desc' }, { createdAt: 'desc' }],
      include: { animeDetails: true, mangaDetails: true },
    });

    if (items.length) return { items: items.map(shapeMedia) };
    return this.trending(take, MediaType.ANIME);
  }

  async posts(
    mediaId: string,
    limit = 30,
    viewerUserId: string | null,
    sortRaw?: string,
    category?: PostCategory,
  ) {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
      select: { id: true },
    });
    if (!media) throw new NotFoundException('Media not found');

    const take = Math.min(100, Math.max(1, limit));
    const sort = sortRaw === 'top' ? 'top' : 'recent';
    const posts = await this.prisma.post.findMany({
      where: { mediaId, ...(category ? { category } : {}) },
      take: sort === 'top' ? Math.min(200, take * 8) : take,
      orderBy: [{ createdAt: 'desc' }],
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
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
        character: {
          select: { id: true, slug: true, name: true, nameNative: true, imageUrl: true },
        },
        _count: { select: { comments: true, likes: true } },
      },
    });

    const likedSet = new Set<string>();
    if (viewerUserId) {
      const liked = await this.prisma.postLike.findMany({
        where: { userId: viewerUserId, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true },
      });
      for (const l of liked) likedSet.add(l.postId);
    }

    const sorted =
      sort === 'recent'
        ? posts.slice(0, take)
        : [...posts]
            .map((p) => {
              const likeCount = p._count.likes ?? 0;
              const commentCount = p._count.comments ?? 0;
              const hoursSince = (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
              const recencyBoost = Math.max(0, 72 - hoursSince) / 72;
              const score = likeCount * 3 + commentCount * 2 + recencyBoost * 2;
              return { p, score };
            })
            .sort(
              (a, b) => b.score - a.score || +new Date(b.p.createdAt) - +new Date(a.p.createdAt),
            )
            .slice(0, take)
            .map((x) => x.p);

    return {
      sort,
      category: category ?? null,
      items: sorted.map((p) => ({
        id: p.id,
        content: p.content,
        imageUrl: p.imageUrl,
        category: p.category,
        createdAt: p.createdAt,
        author: p.author,
        media: p.media,
        character: p.character,
        likeCount: p._count.likes,
        commentCount: p._count.comments,
        likedByMe: likedSet.has(p.id),
      })),
    };
  }

  async characters(mediaId: string, limit = 30) {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
      select: { id: true },
    });
    if (!media) throw new NotFoundException('Media not found');

    const take = Math.min(100, Math.max(1, limit));
    const items = await this.prisma.character.findMany({
      where: { mediaId },
      take,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        nameNative: true,
        imageUrl: true,
        sortOrder: true,
      },
    });
    return { items };
  }

  async getMyListEntry(userId: string, mediaId: string) {
    const item = await this.prisma.mediaListEntry.findUnique({
      where: { userId_mediaId: { userId, mediaId } },
      include: {
        media: {
          select: { id: true, type: true, slug: true, titleRomaji: true, titleEnglish: true },
        },
      },
    });
    return { item };
  }

  async upsertMyListEntry(userId: string, mediaId: string, dto: UpsertMediaListEntryDto) {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
      select: { id: true },
    });
    if (!media) throw new NotFoundException('Media not found');

    const item = await this.prisma.mediaListEntry.upsert({
      where: { userId_mediaId: { userId, mediaId } },
      create: {
        userId,
        mediaId,
        status: dto.status,
        progress: dto.progress ?? null,
        score: dto.score ?? null,
        notes: dto.notes ?? null,
        startedAt: dto.startedAt ? new Date(dto.startedAt) : null,
        completedAt: dto.completedAt ? new Date(dto.completedAt) : null,
      },
      update: {
        status: dto.status,
        progress: dto.progress ?? null,
        score: dto.score ?? null,
        notes: dto.notes ?? null,
        startedAt: dto.startedAt ? new Date(dto.startedAt) : null,
        completedAt: dto.completedAt ? new Date(dto.completedAt) : null,
      },
    });

    return { item };
  }

  async updateMyListEntry(userId: string, mediaId: string, dto: UpdateMediaListEntryDto) {
    const existing = await this.prisma.mediaListEntry.findUnique({
      where: { userId_mediaId: { userId, mediaId } },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('List entry not found');

    const data: Prisma.MediaListEntryUpdateInput = {};
    if (dto.status) data.status = dto.status;
    if (typeof dto.progress === 'number') data.progress = dto.progress;
    if (typeof dto.score === 'number') data.score = dto.score;
    if (typeof dto.notes === 'string') data.notes = dto.notes;
    if (dto.startedAt) data.startedAt = new Date(dto.startedAt);
    if (dto.completedAt) data.completedAt = new Date(dto.completedAt);

    const item = await this.prisma.mediaListEntry.update({
      where: { id: existing.id },
      data,
    });
    return { item };
  }

  async deleteMyListEntry(userId: string, mediaId: string) {
    await this.prisma.mediaListEntry.deleteMany({ where: { userId, mediaId } });
    return { ok: true };
  }
}
