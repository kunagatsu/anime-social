import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../db/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async byId(id: string) {
    const item = await this.prisma.user.findUnique({
      where: { id },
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
          select: {
            posts: true,
            followers: true,
            following: true,
            mediaList: true,
          },
        },
      },
    });
    if (!item) throw new NotFoundException('User not found');
    return { item };
  }

  async posts(userId: string, limit = 20, viewerUserId: string | null) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');

    const posts = await this.prisma.post.findMany({
      where: { authorId: userId },
      take: limit,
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

    const items = posts.map((p) => ({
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
    }));

    return { items };
  }

  async animeList(userId: string, limit = 50) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');

    // Compatibility: `GET /api/users/:id/anime-list` continues to return ANIME-only tracking.
    const items = await this.prisma.mediaListEntry.findMany({
      where: { userId, media: { type: 'ANIME' } },
      take: limit,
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
    });

    return { items };
  }
}
