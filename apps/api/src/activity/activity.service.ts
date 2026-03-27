import { Injectable } from '@nestjs/common';
import { Prisma } from '@anime-social/db';
import { PrismaService } from '../db/prisma.service';

function activityKey(input: {
  recipientUserId: string;
  actorUserId: string;
  type: 'POST_LIKED' | 'POST_COMMENTED' | 'USER_FOLLOWED';
  postId?: string | null;
  commentId?: string | null;
  followTargetUserId?: string | null;
}) {
  const p = input.postId ?? '-';
  const c = input.commentId ?? '-';
  const f = input.followTargetUserId ?? '-';
  return `${input.recipientUserId}:${input.type}:${input.actorUserId}:${p}:${c}:${f}`;
}

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async createPostLiked(input: { recipientUserId: string; actorUserId: string; postId: string }) {
    if (input.recipientUserId === input.actorUserId) return;
    const dedupeKey = activityKey({ ...input, type: 'POST_LIKED' });
    await this.prisma.activity.upsert({
      where: { dedupeKey },
      create: {
        dedupeKey,
        type: 'POST_LIKED',
        recipientUserId: input.recipientUserId,
        actorUserId: input.actorUserId,
        postId: input.postId,
        commentId: null,
        followTargetUserId: null,
        readAt: null,
      },
      update: {
        // Keep the single like activity stable for a given actor+post.
        // We do not update `createdAt` to avoid "reordering" the inbox if a client replays a like request.
      },
    });
  }

  async removePostLiked(input: { recipientUserId: string; actorUserId: string; postId: string }) {
    const dedupeKey = activityKey({ ...input, type: 'POST_LIKED' });
    await this.prisma.activity.deleteMany({ where: { dedupeKey } });
  }

  async createPostCommented(input: {
    recipientUserId: string;
    actorUserId: string;
    postId: string;
    commentId: string;
  }) {
    if (input.recipientUserId === input.actorUserId) return;
    const dedupeKey = activityKey({ ...input, type: 'POST_COMMENTED' });
    try {
      await this.prisma.activity.create({
        data: {
          dedupeKey,
          type: 'POST_COMMENTED',
          recipientUserId: input.recipientUserId,
          actorUserId: input.actorUserId,
          postId: input.postId,
          commentId: input.commentId,
          followTargetUserId: null,
          readAt: null,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return;
      throw e;
    }
  }

  async createUserFollowed(input: { recipientUserId: string; actorUserId: string }) {
    if (input.recipientUserId === input.actorUserId) return;
    const dedupeKey = activityKey({
      ...input,
      type: 'USER_FOLLOWED',
      followTargetUserId: input.recipientUserId,
    });
    await this.prisma.activity.upsert({
      where: { dedupeKey },
      create: {
        dedupeKey,
        type: 'USER_FOLLOWED',
        recipientUserId: input.recipientUserId,
        actorUserId: input.actorUserId,
        postId: null,
        commentId: null,
        followTargetUserId: input.recipientUserId,
        readAt: null,
      },
      update: {},
    });
  }

  async removeUserFollowed(input: { recipientUserId: string; actorUserId: string }) {
    const dedupeKey = activityKey({
      ...input,
      type: 'USER_FOLLOWED',
      followTargetUserId: input.recipientUserId,
    });
    await this.prisma.activity.deleteMany({ where: { dedupeKey } });
  }
}
