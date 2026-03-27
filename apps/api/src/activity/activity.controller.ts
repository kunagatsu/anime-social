import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../db/prisma.service';

function shapeActivity(a: any) {
  return {
    id: a.id,
    type: a.type,
    createdAt: a.createdAt,
    readAt: a.readAt,
    actor: a.actor,
    post: a.post
      ? {
          id: a.post.id,
          media: a.post.media,
          character: a.post.character
            ? {
                id: a.post.character.id,
                slug: a.post.character.slug,
                name: a.post.character.name,
                imageUrl: a.post.character.imageUrl ?? null,
              }
            : null,
        }
      : null,
    comment: a.comment
      ? {
          id: a.comment.id,
          content: a.comment.content,
        }
      : null,
  };
}

@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUserId() userId: string, @Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    const take = Number.isFinite(parsed) ? Math.min(50, Math.max(1, parsed as number)) : 30;

    const items = await this.prisma.activity.findMany({
      where: { recipientUserId: userId },
      take,
      orderBy: [{ createdAt: 'desc' }],
      include: {
        actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        post: {
          select: {
            id: true,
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
              select: { id: true, slug: true, name: true, imageUrl: true },
            },
          },
        },
        comment: { select: { id: true, content: true } },
      },
    });

    const unreadCount = await this.prisma.activity.count({
      where: { recipientUserId: userId, readAt: null },
    });

    return { unreadCount, items: items.map(shapeActivity) };
  }

  @Get('unread-count')
  async unreadCount(@CurrentUserId() userId: string) {
    const unreadCount = await this.prisma.activity.count({
      where: { recipientUserId: userId, readAt: null },
    });
    return { unreadCount };
  }

  @Post('read-all')
  async readAll(@CurrentUserId() userId: string) {
    const now = new Date();
    await this.prisma.activity.updateMany({
      where: { recipientUserId: userId, readAt: null },
      data: { readAt: now },
    });
    return { ok: true };
  }

  @Post(':id/read')
  async readOne(@CurrentUserId() userId: string, @Param('id') id: string) {
    const now = new Date();
    await this.prisma.activity.updateMany({
      where: { id, recipientUserId: userId, readAt: null },
      data: { readAt: now },
    });
    return { ok: true };
  }
}
