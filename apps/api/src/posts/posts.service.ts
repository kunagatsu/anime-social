import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PostCategory } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';
import { ActivityService } from '../activity/activity.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateMediaPostDto } from './dto/create-media-post.dto';
import { CreatePostDto } from './dto/create-post.dto';
import { unlink } from 'fs/promises';

function shapeComment(c: any) {
  return {
    id: c.id,
    content: c.content,
    createdAt: c.createdAt,
    author: c.author,
  };
}

function shapeCharacter(c: any) {
  if (!c) return null;
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    nameNative: c.nameNative ?? null,
    imageUrl: c.imageUrl ?? null,
  };
}

function shapePostSummary(p: any, likedByMe?: boolean) {
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    category: p.category,
    createdAt: p.createdAt,
    author: p.author,
    media: p.media,
    character: shapeCharacter(p.character),
    likeCount: p._count?.likes ?? 0,
    commentCount: p._count?.comments ?? 0,
    ...(typeof likedByMe === 'boolean' ? { likedByMe } : {}),
  };
}

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  async list(limit = 20) {
    const items = await this.prisma.post.findMany({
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

    return {
      items: items.map((p) => shapePostSummary(p)),
    };
  }

  async byId(id: string, viewerUserId: string | null) {
    const item = await this.prisma.post.findUnique({
      where: { id },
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
        comments: {
          orderBy: [{ createdAt: 'asc' }],
          include: {
            author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
        _count: { select: { comments: true, likes: true } },
      },
    });
    if (!item) throw new NotFoundException('Post not found');

    const likedByMe = viewerUserId
      ? Boolean(
          await this.prisma.postLike.findUnique({
            where: { userId_postId: { userId: viewerUserId, postId: id } },
            select: { postId: true },
          }),
        )
      : false;

    return {
      item: {
        ...shapePostSummary(item, likedByMe),
        comments: item.comments.map(shapeComment),
      },
    };
  }

  async create(authorId: string, dto: CreatePostDto) {
    const author = await this.prisma.user.findUnique({ where: { id: authorId } });
    if (!author) throw new NotFoundException('Author not found');

    const mediaId = dto.mediaId ?? dto.animeId ?? null;
    if (!mediaId) throw new BadRequestException('mediaId is required');

    const [media, character] = await Promise.all([
      this.prisma.media.findUnique({ where: { id: mediaId }, select: { id: true } }),
      dto.characterId
        ? this.prisma.character.findUnique({
            where: { id: dto.characterId },
            select: { id: true, mediaId: true },
          })
        : Promise.resolve(null),
    ]);
    if (!media) throw new NotFoundException('Media not found');
    if (dto.characterId && !character) throw new NotFoundException('Character not found');
    if (character && character.mediaId !== mediaId) {
      throw new BadRequestException('Character does not belong to the selected media');
    }

    const item = await this.prisma.post.create({
      data: {
        authorId,
        mediaId,
        characterId: dto.characterId ?? null,
        content: dto.content,
        imageUrl: null,
        category: dto.category ?? PostCategory.GENERAL,
      },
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

    return { item: shapePostSummary(item, false) };
  }

  async createMedia(
    authorId: string,
    dto: CreateMediaPostDto,
    file: Express.Multer.File | undefined,
  ) {
    const author = await this.prisma.user.findUnique({ where: { id: authorId } });
    if (!author) throw new NotFoundException('Author not found');

    if (!file) {
      throw new BadRequestException('Image is required');
    }

    const mediaId = dto.mediaId ?? dto.animeId ?? null;
    if (!mediaId) throw new BadRequestException('mediaId is required');

    const [media, character] = await Promise.all([
      this.prisma.media.findUnique({ where: { id: mediaId }, select: { id: true } }),
      dto.characterId
        ? this.prisma.character.findUnique({
            where: { id: dto.characterId },
            select: { id: true, mediaId: true },
          })
        : Promise.resolve(null),
    ]);
    if (!media) throw new NotFoundException('Media not found');
    if (dto.characterId && !character) throw new NotFoundException('Character not found');
    if (character && character.mediaId !== mediaId) {
      throw new BadRequestException('Character does not belong to the selected media');
    }

    const content = (dto.content ?? '').trim();
    if (!content) {
      // Allow image-only posts (content stays empty).
    }

    const imageUrl = `/uploads/images/${file.filename}`;

    let item: any;
    try {
      item = await this.prisma.post.create({
        data: {
          authorId,
          mediaId,
          characterId: dto.characterId ?? null,
          content,
          imageUrl,
          category: dto.category ?? PostCategory.GENERAL,
        },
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
    } catch (e) {
      // Best-effort cleanup so failed DB writes don't leave orphaned files on disk.
      if (file.path) {
        try {
          await unlink(file.path);
        } catch {
          // ignore
        }
      }
      throw e;
    }

    return { item: shapePostSummary(item, false) };
  }

  async addComment(postId: string, authorId: string, dto: CreateCommentDto) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const author = await this.prisma.user.findUnique({ where: { id: authorId } });
    if (!author) throw new NotFoundException('Author not found');

    const item = await this.prisma.comment.create({
      data: {
        postId,
        authorId,
        content: dto.content,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    await this.activity.createPostCommented({
      recipientUserId: post.authorId,
      actorUserId: authorId,
      postId,
      commentId: item.id,
    });

    return { item };
  }

  async like(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const item = await this.prisma.postLike.upsert({
      where: { userId_postId: { userId, postId } },
      create: { userId, postId },
      update: {},
    });

    await this.activity.createPostLiked({
      recipientUserId: post.authorId,
      actorUserId: userId,
      postId,
    });

    return { item };
  }

  async unlike(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.postLike.deleteMany({
      where: { postId, userId },
    });

    // MVP behavior: if a like is removed, we remove the corresponding activity item as well.
    // This keeps the activity inbox from accumulating stale "liked your post" items.
    await this.activity.removePostLiked({
      recipientUserId: post.authorId,
      actorUserId: userId,
      postId,
    });

    return { ok: true };
  }
}
