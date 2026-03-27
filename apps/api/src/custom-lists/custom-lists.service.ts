import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@anime-social/db';
import { PrismaService } from '../db/prisma.service';
import { CreateCustomListDto } from './dto/create-custom-list.dto';
import { CreateCustomListItemDto } from './dto/create-custom-list-item.dto';
import { UpdateCustomListDto } from './dto/update-custom-list.dto';
import { UpdateCustomListItemDto } from './dto/update-custom-list-item.dto';

function shapeListRow(l: any) {
  return {
    id: l.id,
    userId: l.userId,
    name: l.name,
    description: l.description,
    isPublic: l.isPublic,
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
    itemCount: l._count?.items,
  };
}

function shapeItemRow(i: any) {
  return {
    id: i.id,
    listId: i.listId,
    mediaId: i.mediaId,
    note: i.note,
    position: i.position,
    createdAt: i.createdAt,
    media: i.media,
  };
}

@Injectable()
export class CustomListsService {
  constructor(private readonly prisma: PrismaService) {}

  private async canReadList(listId: string, viewerUserId: string | null) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true, isPublic: true },
    });
    if (!list) return null;
    if (list.isPublic) return list;
    if (viewerUserId && list.userId === viewerUserId) return list;
    return null;
  }

  async byId(listId: string, viewerUserId: string | null) {
    const readable = await this.canReadList(listId, viewerUserId);
    if (!readable) throw new NotFoundException('List not found');

    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { items: true } },
        items: {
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
    if (!list) throw new NotFoundException('List not found');

    return {
      item: shapeListRow(list),
      owner: list.user,
      items: list.items.map(shapeItemRow),
    };
  }

  async create(userId: string, dto: CreateCustomListDto) {
    try {
      const item = await this.prisma.customList.create({
        data: {
          userId,
          name: dto.name.trim(),
          description: dto.description?.trim() ?? null,
          isPublic: dto.isPublic ?? false,
        },
        include: { _count: { select: { items: true } } },
      });
      return { item: shapeListRow(item) };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('List name already exists');
      }
      throw e;
    }
  }

  async update(userId: string, listId: string, dto: UpdateCustomListDto) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true },
    });
    if (!list || list.userId !== userId) throw new NotFoundException('List not found');

    const data: Prisma.CustomListUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description?.trim() ?? null;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;

    try {
      const updated = await this.prisma.customList.update({
        where: { id: listId },
        data,
        include: { _count: { select: { items: true } } },
      });
      return { item: shapeListRow(updated) };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('List name already exists');
      }
      throw e;
    }
  }

  async remove(userId: string, listId: string) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true },
    });
    if (!list || list.userId !== userId) throw new NotFoundException('List not found');

    await this.prisma.customList.delete({ where: { id: listId } });
    return { ok: true };
  }

  async addItem(userId: string, listId: string, dto: CreateCustomListItemDto) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true },
    });
    if (!list || list.userId !== userId) throw new NotFoundException('List not found');

    const mediaId = dto.mediaId ?? dto.animeId;
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
      select: { id: true },
    });
    if (!media) throw new NotFoundException('Media not found');

    let position = dto.position;
    if (position == null) {
      const agg = await this.prisma.customListItem.aggregate({
        where: { listId },
        _max: { position: true },
      });
      position = (agg._max.position ?? 0) + 1;
    }

    try {
      const item = await this.prisma.customListItem.create({
        data: {
          listId,
          mediaId,
          note: dto.note?.trim() ?? null,
          position,
        },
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
      return { item: shapeItemRow(item) };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('Media already exists in list');
      }
      throw e;
    }
  }

  async updateItem(userId: string, listId: string, itemId: string, dto: UpdateCustomListItemDto) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true },
    });
    if (!list || list.userId !== userId) throw new NotFoundException('List not found');

    const existing = await this.prisma.customListItem.findUnique({
      where: { id: itemId },
      select: { id: true, listId: true },
    });
    if (!existing || existing.listId !== listId) throw new NotFoundException('List item not found');

    const data: Prisma.CustomListItemUpdateInput = {};
    if (dto.note !== undefined) data.note = dto.note?.trim() ?? null;
    if (dto.position !== undefined) data.position = dto.position;

    const item = await this.prisma.customListItem.update({
      where: { id: itemId },
      data,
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

    return { item: shapeItemRow(item) };
  }

  async deleteItem(userId: string, listId: string, itemId: string) {
    const list = await this.prisma.customList.findUnique({
      where: { id: listId },
      select: { id: true, userId: true },
    });
    if (!list || list.userId !== userId) throw new NotFoundException('List not found');

    const existing = await this.prisma.customListItem.findUnique({
      where: { id: itemId },
      select: { id: true, listId: true },
    });
    if (!existing || existing.listId !== listId) throw new NotFoundException('List item not found');

    await this.prisma.customListItem.delete({ where: { id: itemId } });
    return { ok: true };
  }
}
