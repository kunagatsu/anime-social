import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaType, PostCategory } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';
import { MediaService } from '../media/media.service';
import { UpdateMangaListEntryDto } from './dto/update-manga-list-entry.dto';
import { UpsertMangaListEntryDto } from './dto/upsert-manga-list-entry.dto';

@Injectable()
export class MangaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async list(limit = 30) {
    return this.media.list(limit, MediaType.MANGA);
  }

  async byId(id: string) {
    const m = await this.prisma.media.findFirst({ where: { id, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.byId(id);
  }

  async search(q: string, limit = 30) {
    return this.media.search(q, limit, MediaType.MANGA);
  }

  async trending(limit = 20) {
    return this.media.trending(limit, MediaType.MANGA);
  }

  async popular(limit = 20) {
    return this.media.popular(limit, MediaType.MANGA);
  }

  async recentlyAdded(limit = 30) {
    return this.media.recentlyAdded(limit, MediaType.MANGA);
  }

  async posts(
    id: string,
    limit = 30,
    viewerUserId: string | null,
    sort?: string,
    category?: PostCategory,
  ) {
    const m = await this.prisma.media.findFirst({ where: { id, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.posts(id, limit, viewerUserId, sort, category);
  }

  async getMyListEntry(userId: string, mangaId: string) {
    const m = await this.prisma.media.findFirst({ where: { id: mangaId, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.getMyListEntry(userId, mangaId);
  }

  async upsertMyListEntry(userId: string, mangaId: string, dto: UpsertMangaListEntryDto) {
    const m = await this.prisma.media.findFirst({ where: { id: mangaId, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.upsertMyListEntry(userId, mangaId, dto);
  }

  async updateMyListEntry(userId: string, mangaId: string, dto: UpdateMangaListEntryDto) {
    const m = await this.prisma.media.findFirst({ where: { id: mangaId, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.updateMyListEntry(userId, mangaId, dto);
  }

  async deleteMyListEntry(userId: string, mangaId: string) {
    const m = await this.prisma.media.findFirst({ where: { id: mangaId, type: MediaType.MANGA } });
    if (!m) throw new NotFoundException('Manga not found');
    return this.media.deleteMyListEntry(userId, mangaId);
  }
}
