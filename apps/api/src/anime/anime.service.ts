import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaSeason, MediaStatus, MediaType, PostCategory } from '@prisma/client';
import { PrismaService } from '../db/prisma.service';
import { MediaService } from '../media/media.service';
import { UpdateAnimeListEntryDto } from './dto/update-anime-list-entry.dto';
import { UpsertAnimeListEntryDto } from './dto/upsert-anime-list-entry.dto';

@Injectable()
export class AnimeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async list(limit = 30) {
    return this.media.list(limit, MediaType.ANIME);
  }

  async byId(id: string) {
    const m = await this.prisma.media.findFirst({ where: { id, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.byId(id);
  }

  async search(q: string, limit = 30) {
    return this.media.search(q, limit, MediaType.ANIME);
  }

  async trending(limit = 20) {
    return this.media.trending(limit, MediaType.ANIME);
  }

  async popular(limit = 20) {
    return this.media.popular(limit, MediaType.ANIME);
  }

  async recentlyAdded(limit = 30) {
    return this.media.recentlyAdded(limit, MediaType.ANIME);
  }

  async currentSeason(limit = 20) {
    return this.media.currentSeason(limit);
  }

  async posts(
    id: string,
    limit = 30,
    viewerUserId: string | null,
    sort?: string,
    category?: PostCategory,
  ) {
    const m = await this.prisma.media.findFirst({ where: { id, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.posts(id, limit, viewerUserId, sort, category);
  }

  async getMyListEntry(userId: string, animeId: string) {
    const m = await this.prisma.media.findFirst({ where: { id: animeId, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.getMyListEntry(userId, animeId);
  }

  async upsertMyListEntry(userId: string, animeId: string, dto: UpsertAnimeListEntryDto) {
    const m = await this.prisma.media.findFirst({ where: { id: animeId, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.upsertMyListEntry(userId, animeId, dto);
  }

  async updateMyListEntry(userId: string, animeId: string, dto: UpdateAnimeListEntryDto) {
    const m = await this.prisma.media.findFirst({ where: { id: animeId, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.updateMyListEntry(userId, animeId, dto);
  }

  async deleteMyListEntry(userId: string, animeId: string) {
    const m = await this.prisma.media.findFirst({ where: { id: animeId, type: MediaType.ANIME } });
    if (!m) throw new NotFoundException('Anime not found');
    return this.media.deleteMyListEntry(userId, animeId);
  }

  async seed() {
    const existing = await this.prisma.media.count({ where: { type: MediaType.ANIME } });
    if (existing > 0) return { ok: true, alreadySeeded: true };

    const rows = [
      {
        slug: 'fullmetal-alchemist-brotherhood-2009',
        titleEnglish: 'Fullmetal Alchemist: Brotherhood',
        titleRomaji: 'Hagane no Renkinjutsushi: Fullmetal Alchemist',
        coverImageUrl: 'https://cdn.myanimelist.net/images/anime/1223/96541.jpg',
        season: MediaSeason.SPRING,
        seasonYear: 2009,
        episodes: 64,
        status: MediaStatus.FINISHED,
        averageScore: 91,
      },
      {
        slug: 'attack-on-titan-2013',
        titleEnglish: 'Attack on Titan',
        titleRomaji: 'Shingeki no Kyojin',
        coverImageUrl: 'https://cdn.myanimelist.net/images/anime/10/47347.jpg',
        season: MediaSeason.SPRING,
        seasonYear: 2013,
        episodes: 25,
        status: MediaStatus.FINISHED,
        averageScore: 85,
      },
      {
        slug: 'spirited-away-2001',
        titleEnglish: 'Spirited Away',
        titleRomaji: 'Sen to Chihiro no Kamikakushi',
        coverImageUrl: 'https://cdn.myanimelist.net/images/anime/6/73199.jpg',
        season: null,
        seasonYear: 2001,
        episodes: 1,
        status: MediaStatus.FINISHED,
        averageScore: 87,
      },
      {
        slug: 'death-note-2006',
        titleEnglish: 'Death Note',
        titleRomaji: 'Death Note',
        coverImageUrl: 'https://cdn.myanimelist.net/images/anime/9/9453.jpg',
        season: MediaSeason.FALL,
        seasonYear: 2006,
        episodes: 37,
        status: MediaStatus.FINISHED,
        averageScore: 84,
      },
      {
        slug: 'one-piece-1999',
        titleEnglish: 'One Piece',
        titleRomaji: 'One Piece',
        coverImageUrl: 'https://cdn.myanimelist.net/images/anime/6/73245.jpg',
        season: MediaSeason.FALL,
        seasonYear: 1999,
        episodes: 1100,
        status: MediaStatus.RELEASING,
        averageScore: 87,
      },
    ];

    for (const r of rows) {
      await this.prisma.media.create({
        data: {
          type: MediaType.ANIME,
          slug: r.slug,
          titleRomaji: r.titleRomaji,
          titleEnglish: r.titleEnglish,
          titleNative: null,
          synopsis: null,
          coverImageUrl: r.coverImageUrl,
          bannerImageUrl: null,
          status: r.status,
          averageScore: r.averageScore,
          animeDetails: {
            create: {
              season: r.season,
              seasonYear: r.seasonYear,
              episodes: r.episodes,
            },
          },
        },
      });
    }

    return { ok: true, created: rows.length };
  }
}
