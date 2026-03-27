import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ExternalSource,
  MediaSeason,
  MediaStatus,
  MediaType,
  Prisma,
  PrismaClient,
} from '@anime-social/db';
import { PrismaService } from '../../db/prisma.service';
import { AnilistAnimeDetail, AnilistClient } from '../anime/providers/anilist.client';

type ImportCandidate = {
  externalId: number;
  type: MediaType;
  title: string;
  titleEnglish: string | null;
  titleNative: string | null;
  coverImageUrl: string | null;
  season: MediaSeason | null;
  seasonYear: number | null;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  status: MediaStatus | null;
  averageScore: number | null;
  local: { id: string; slug: string } | null;
};

function toSlug(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function stripHtml(input: string) {
  return input
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\\n{3,}/g, '\n\n')
    .trim();
}

function mapSeason(value?: string | null): MediaSeason | null {
  if (!value) return null;
  const v = value.toUpperCase();
  if (v === 'WINTER') return MediaSeason.WINTER;
  if (v === 'SPRING') return MediaSeason.SPRING;
  if (v === 'SUMMER') return MediaSeason.SUMMER;
  if (v === 'FALL') return MediaSeason.FALL;
  return null;
}

function mapStatus(value?: string | null): MediaStatus | null {
  if (!value) return null;
  const v = value.toUpperCase();
  if (v === 'FINISHED') return MediaStatus.FINISHED;
  if (v === 'RELEASING') return MediaStatus.RELEASING;
  if (v === 'NOT_YET_RELEASED') return MediaStatus.NOT_YET_RELEASED;
  if (v === 'CANCELLED') return MediaStatus.CANCELLED;
  if (v === 'HIATUS') return MediaStatus.RELEASING;
  return null;
}

@Injectable()
export class MediaImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly anilist: AnilistClient,
  ) {}

  async search(type: MediaType, q: string, limit: number): Promise<ImportCandidate[]> {
    const items = await this.anilist.searchMedia(type, q, limit);
    const externalIds = items.map((x) => String(x.id));
    const locals = await this.prisma.media.findMany({
      where: { type, externalSource: ExternalSource.ANILIST, externalId: { in: externalIds } },
      select: { id: true, slug: true, externalId: true },
    });
    const localByExternalId = new Map<string, { id: string; slug: string }>(
      locals
        .filter((a) => a.externalId)
        .map((a) => [a.externalId as string, { id: a.id, slug: a.slug }]),
    );

    return items.map((x) => ({
      externalId: x.id,
      type,
      title: x.title.english?.trim() || x.title.romaji?.trim() || String(x.id),
      titleEnglish: x.title.english?.trim() || null,
      titleNative: x.title.native?.trim() || null,
      coverImageUrl: x.coverImage?.large ?? null,
      season: mapSeason(x.season),
      seasonYear: x.seasonYear ?? null,
      episodes: x.episodes ?? null,
      chapters: x.chapters ?? null,
      volumes: x.volumes ?? null,
      status: mapStatus(x.status),
      averageScore: x.averageScore ?? null,
      local: localByExternalId.get(String(x.id)) ?? null,
    }));
  }

  async importByExternalId(type: MediaType, externalId: number) {
    const existingByExternal = await this.prisma.media.findFirst({
      where: { type, externalSource: ExternalSource.ANILIST, externalId: String(externalId) },
      include: { animeDetails: true, mangaDetails: true },
    });
    if (existingByExternal) {
      return { item: existingByExternal, outcome: 'already_imported' as const };
    }

    const detail = await this.anilist.getMediaById(type, externalId);
    const mapped = this.mapToMediaInput(type, detail, externalId);

    const existingByHeuristic = await this.findExistingByHeuristic(this.prisma, type, mapped);
    if (existingByHeuristic) {
      const item = await this.prisma.media.update({
        where: { id: existingByHeuristic.id },
        data: {
          type,
          externalSource: existingByHeuristic.externalSource ?? ExternalSource.ANILIST,
          externalId: existingByHeuristic.externalId ?? String(externalId),
          synopsis: existingByHeuristic.synopsis ?? mapped.synopsis ?? null,
          coverImageUrl: existingByHeuristic.coverImageUrl ?? mapped.coverImageUrl ?? null,
          bannerImageUrl: existingByHeuristic.bannerImageUrl ?? mapped.bannerImageUrl ?? null,
          status: existingByHeuristic.status ?? mapped.status ?? null,
          averageScore: existingByHeuristic.averageScore ?? mapped.averageScore ?? null,
          ...(type === 'ANIME'
            ? {
                animeDetails: {
                  upsert: {
                    create: (mapped as any).animeDetails.create,
                    update: (mapped as any).animeDetails.create,
                  },
                },
              }
            : {
                mangaDetails: {
                  upsert: {
                    create: (mapped as any).mangaDetails.create,
                    update: (mapped as any).mangaDetails.create,
                  },
                },
              }),
        },
        include: { animeDetails: true, mangaDetails: true },
      });
      return { item, outcome: 'linked_to_existing' as const };
    }

    const baseSlug = mapped.slug;
    const slug = await this.ensureUniqueSlug(this.prisma, baseSlug, externalId);
    const item = await this.prisma.media.create({
      data: { ...mapped, slug },
      include: { animeDetails: true, mangaDetails: true },
    });
    return { item, outcome: 'created' as const };
  }

  private mapToMediaInput(
    type: MediaType,
    detail: AnilistAnimeDetail,
    externalId: number,
  ): Prisma.MediaCreateInput {
    const titleEnglish = detail.title.english?.trim() || null;
    const titleRomaji = detail.title.romaji?.trim() || String(externalId);
    const titleNative = detail.title.native?.trim() || null;

    const baseTitle = titleEnglish ?? titleRomaji;
    const year = detail.seasonYear ?? null;
    const slug =
      toSlug(year ? `${baseTitle} ${year}` : baseTitle) || `${type.toLowerCase()}-${externalId}`;

    const synopsisRaw = detail.description?.trim() || null;
    const synopsis = synopsisRaw ? stripHtml(synopsisRaw) : null;

    const common: Prisma.MediaCreateInput = {
      type,
      slug,
      titleRomaji,
      titleEnglish,
      titleNative,
      synopsis,
      coverImageUrl: detail.coverImage?.large ?? null,
      bannerImageUrl: detail.bannerImage ?? null,
      status: mapStatus(detail.status),
      averageScore: detail.averageScore ?? null,
      externalSource: ExternalSource.ANILIST,
      externalId: String(externalId),
    };

    if (type === 'ANIME') {
      return {
        ...common,
        animeDetails: {
          create: {
            season: mapSeason(detail.season),
            seasonYear: detail.seasonYear ?? null,
            episodes: detail.episodes ?? null,
          },
        },
      };
    }

    return {
      ...common,
      mangaDetails: {
        create: {
          chapters: detail.chapters ?? null,
          volumes: detail.volumes ?? null,
        },
      },
    };
  }

  private async ensureUniqueSlug(prisma: PrismaClient, baseSlug: string, externalId: number) {
    const exists = await prisma.media.findUnique({ where: { slug: baseSlug } });
    if (!exists) return baseSlug;
    return `${baseSlug}-${externalId}`;
  }

  private async findExistingByHeuristic(
    prisma: PrismaClient,
    type: MediaType,
    mapped: Prisma.MediaCreateInput,
  ) {
    const titleRomaji = mapped.titleRomaji;
    const titleEnglish = mapped.titleEnglish;

    const where: Prisma.MediaWhereInput = {
      type,
      OR: [
        { slug: mapped.slug },
        {
          titleRomaji: { equals: titleRomaji, mode: 'insensitive' as const },
        },
        ...(titleEnglish
          ? [{ titleEnglish: { equals: titleEnglish, mode: 'insensitive' as const } }]
          : []),
      ],
    };

    return await prisma.media.findFirst({ where });
  }

  async importCharactersForLocalMedia(localMediaId: string, limit = 25) {
    const media = await this.prisma.media.findUnique({
      where: { id: localMediaId },
      select: { id: true, type: true, externalSource: true, externalId: true },
    });
    if (!media) throw new NotFoundException('Media not found');

    if (!media.externalSource || !media.externalId) {
      throw new BadRequestException('Media has no external identity to import characters from');
    }
    if (media.externalSource !== ExternalSource.ANILIST) {
      throw new BadRequestException('Unsupported external source for character import');
    }

    const externalId = Number(media.externalId);
    if (!Number.isFinite(externalId)) {
      throw new BadRequestException('Invalid externalId on media');
    }

    const raw = await this.anilist.getCharactersForMedia(media.type, externalId, limit);
    const deduped = Array.from(new Map(raw.map((c) => [String(c.id), c] as const)).values()).filter(
      (c): c is (typeof raw)[number] => Boolean(c),
    );

    const upserted = await this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const [i, c] of deduped.entries()) {
        const name = (c.name?.full ?? '').trim() || `character-${c.id}`;
        const slugBase = toSlug(name) || `character-${c.id}`;
        const slug = slugBase.slice(0, 80);

        const item = await tx.character.upsert({
          where: {
            externalSource_externalId: {
              externalSource: ExternalSource.ANILIST,
              externalId: String(c.id),
            },
          },
          create: {
            mediaId: media.id,
            slug,
            name,
            nameNative: (c.name?.native ?? null)?.trim() || null,
            description: (c.description ?? null)?.trim() || null,
            imageUrl: c.image?.large ?? null,
            sortOrder: i + 1,
            externalSource: ExternalSource.ANILIST,
            externalId: String(c.id),
          },
          update: {
            mediaId: media.id,
            slug,
            name,
            nameNative: (c.name?.native ?? null)?.trim() || null,
            description: (c.description ?? null)?.trim() || null,
            imageUrl: c.image?.large ?? null,
            sortOrder: i + 1,
          },
          select: {
            id: true,
            slug: true,
            name: true,
            nameNative: true,
            imageUrl: true,
            sortOrder: true,
          },
        });
        results.push(item);
      }
      return results;
    });

    return { mediaId: media.id, count: upserted.length, items: upserted };
  }
}
