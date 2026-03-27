import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaType, PostCategory } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';

function shapeCharacter(c: any) {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    nameNative: c.nameNative ?? null,
    description: c.description ?? null,
    imageUrl: c.imageUrl ?? null,
    sortOrder: c.sortOrder ?? null,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    media: c.media,
  };
}

@Injectable()
export class CharactersService {
  constructor(private readonly prisma: PrismaService) {}

  async search(q: string, limit = 20, mediaType?: MediaType) {
    const query = (q ?? '').trim();
    if (!query) return { items: [] };
    const take = Math.min(50, Math.max(1, limit));

    const items = await this.prisma.character.findMany({
      where: {
        ...(mediaType ? { media: { type: mediaType } } : {}),
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { slug: { contains: query, mode: 'insensitive' } },
          { nameNative: { contains: query, mode: 'insensitive' } },
        ],
      },
      take,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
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

    return {
      items: items.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        nameNative: c.nameNative ?? null,
        imageUrl: c.imageUrl ?? null,
        media: c.media,
      })),
    };
  }

  async byId(id: string) {
    const item = await this.prisma.character.findUnique({
      where: { id },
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
    if (!item) throw new NotFoundException('Character not found');
    return { item: shapeCharacter(item) };
  }

  async posts(
    characterId: string,
    limit = 30,
    viewerUserId: string | null,
    sortRaw?: string,
    category?: PostCategory,
  ) {
    const character = await this.prisma.character.findUnique({
      where: { id: characterId },
      select: { id: true },
    });
    if (!character) throw new NotFoundException('Character not found');

    const take = Math.min(100, Math.max(1, limit));
    const sort = sortRaw === 'top' ? 'top' : 'recent';

    const posts = await this.prisma.post.findMany({
      where: { characterId, ...(category ? { category } : {}) },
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
}
