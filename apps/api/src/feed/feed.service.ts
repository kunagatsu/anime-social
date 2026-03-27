import { Injectable } from '@nestjs/common';
import { PrismaService } from '../db/prisma.service';

function shapePost(p: any, likedByMe: boolean) {
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    category: p.category,
    createdAt: p.createdAt,
    author: p.author,
    media: p.media,
    character: p.character
      ? {
          id: p.character.id,
          slug: p.character.slug,
          name: p.character.name,
          nameNative: p.character.nameNative ?? null,
          imageUrl: p.character.imageUrl ?? null,
        }
      : null,
    likeCount: p._count.likes,
    commentCount: p._count.comments,
    likedByMe,
  };
}

@Injectable()
export class FeedService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(limit = 20, sort: string | undefined, viewerUserId: string | null) {
    const mode = sort === 'top' ? 'top' : 'latest';
    const take = Math.min(50, Math.max(1, limit));

    const [onboardingPicks, following] = viewerUserId
      ? await Promise.all([
          this.prisma.userOnboardingPick.findMany({
            where: { userId: viewerUserId },
            select: { mediaId: true },
            take: 24,
            orderBy: [{ createdAt: 'desc' }],
          }),
          this.prisma.follow.findMany({
            where: { followerId: viewerUserId },
            select: { followingId: true },
          }),
        ])
      : [[], []];

    const picksSet = new Set(onboardingPicks.map((p) => p.mediaId));
    const followingSet = new Set(following.map((f) => f.followingId));
    const hasPersonalSignals = picksSet.size > 0 || followingSet.size > 0;

    const candidates = await this.prisma.post.findMany({
      take: hasPersonalSignals
        ? Math.min(200, take * 10)
        : mode === 'top'
          ? Math.min(120, take * 6)
          : take,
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

    const posts =
      !hasPersonalSignals && mode === 'latest'
        ? candidates.slice(0, take)
        : [...candidates]
            .map((p) => {
              const likeCount = p._count.likes ?? 0;
              const commentCount = p._count.comments ?? 0;
              const hoursSince = (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
              const recencyBoost = Math.max(0, 48 - hoursSince) / 48; // 0..1 over the last 48h

              const pickBoost = p.media?.id && picksSet.has(p.media.id) ? 3.5 : 0;
              const followingBoost = followingSet.has(p.author.id) ? 2.5 : 0;

              // MVP scoring only (not a recommendation system):
              // - "top" is engagement + recency
              // - signed-in users get a small boost for onboarding picks + followed authors
              const score =
                likeCount * 3 + commentCount * 2 + recencyBoost * 2 + pickBoost + followingBoost;
              return { p, score };
            })
            .sort(
              (a, b) => b.score - a.score || +new Date(b.p.createdAt) - +new Date(a.p.createdAt),
            )
            .slice(0, take)
            .map((x) => x.p);

    const likedSet = new Set<string>();
    if (viewerUserId) {
      const liked = await this.prisma.postLike.findMany({
        where: { userId: viewerUserId, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true },
      });
      for (const l of liked) likedSet.add(l.postId);
    }

    return {
      sort: mode,
      viewerUserId,
      items: posts.map((p) => shapePost(p, likedSet.has(p.id))),
    };
  }
}
