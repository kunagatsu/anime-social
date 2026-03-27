import { Injectable } from '@nestjs/common';
import {
  MediaListStatus,
  MediaSeason,
  MediaStatus,
  MediaType,
  PostCategory,
  Prisma,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../db/prisma.service';

type SeedUser = {
  username: string;
  email: string;
  displayName: string;
  bio?: string;
  accentColor?: string;
};

type SeedAnime = {
  slug: string;
  titleRomaji: string;
  titleEnglish?: string;
  averageScore?: number;
  season?: MediaSeason | null;
  seasonYear?: number | null;
  episodes?: number | null;
  status?: MediaStatus | null;
};

type SeedManga = {
  slug: string;
  titleRomaji: string;
  titleEnglish?: string;
  averageScore?: number;
  chapters?: number | null;
  volumes?: number | null;
  status?: MediaStatus | null;
};

@Injectable()
export class DevSeedService {
  constructor(private readonly prisma: PrismaService) {}

  async seedAll() {
    const activityKey = (input: {
      recipientUserId: string;
      actorUserId: string;
      type: 'POST_LIKED' | 'POST_COMMENTED' | 'USER_FOLLOWED';
      postId?: string | null;
      commentId?: string | null;
      followTargetUserId?: string | null;
    }) => {
      const p = input.postId ?? '-';
      const c = input.commentId ?? '-';
      const f = input.followTargetUserId ?? '-';
      return `${input.recipientUserId}:${input.type}:${input.actorUserId}:${p}:${c}:${f}`;
    };

    const users: SeedUser[] = [
      {
        username: 'akira',
        email: 'akira@local.test',
        displayName: 'Akira',
        bio: 'Hot takes, cool heads.',
        accentColor: '#7C3AED',
      },
      {
        username: 'mika',
        email: 'mika@local.test',
        displayName: 'Mika',
        bio: 'Slice-of-life defender.',
        accentColor: '#06B6D4',
      },
      {
        username: 'ren',
        email: 'ren@local.test',
        displayName: 'Ren',
        bio: 'Mecha enjoyer. Yes, really.',
        accentColor: '#F97316',
      },
      {
        username: 'sora',
        email: 'sora@local.test',
        displayName: 'Sora',
        bio: 'Here for the opening themes.',
        accentColor: '#22C55E',
      },
    ];

    // Dev auth credentials (MVP): username + `${username}12345` password.
    // This is intentionally simple for local development; do not copy to production seed flows.
    await Promise.all(
      users.map(async (u) => {
        const passwordHash = await bcrypt.hash(`${u.username}12345`, 10);
        const dt = new Date();
        await this.prisma.user.upsert({
          where: { username: u.username },
          create: {
            username: u.username,
            email: u.email,
            passwordHash,
            displayName: u.displayName,
            bio: u.bio ?? null,
            accentColor: u.accentColor ?? null,
            avatarUrl: null,
            bannerUrl: null,
            onboardingCompleted: true,
            onboardingCompletedAt: dt,
          },
          update: {
            email: u.email,
            passwordHash,
            displayName: u.displayName,
            bio: u.bio ?? null,
            accentColor: u.accentColor ?? null,
            onboardingCompleted: true,
            onboardingCompletedAt: dt,
          },
        });
      }),
    );

    const userRows = await this.prisma.user.findMany({
      where: { username: { in: users.map((u) => u.username) } },
      select: { id: true, username: true },
      orderBy: { username: 'asc' },
    });
    const userIdByUsername = new Map(userRows.map((u) => [u.username, u.id]));

    const anime: SeedAnime[] = [
      {
        slug: 'attack-on-titan',
        titleRomaji: 'Shingeki no Kyojin',
        titleEnglish: 'Attack on Titan',
        averageScore: 94,
        season: MediaSeason.SPRING,
        seasonYear: 2013,
        episodes: 25,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'fullmetal-alchemist-brotherhood',
        titleRomaji: 'Hagane no Renkinjutsushi: Fullmetal Alchemist',
        titleEnglish: 'Fullmetal Alchemist: Brotherhood',
        averageScore: 96,
        season: MediaSeason.SPRING,
        seasonYear: 2009,
        episodes: 64,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'death-note',
        titleRomaji: 'Death Note',
        titleEnglish: 'Death Note',
        averageScore: 92,
        season: MediaSeason.FALL,
        seasonYear: 2006,
        episodes: 37,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'one-piece',
        titleRomaji: 'One Piece',
        titleEnglish: 'One Piece',
        averageScore: 90,
        season: MediaSeason.FALL,
        seasonYear: 1999,
        episodes: 1100,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'demon-slayer',
        titleRomaji: 'Kimetsu no Yaiba',
        titleEnglish: 'Demon Slayer',
        averageScore: 88,
        season: MediaSeason.SPRING,
        seasonYear: 2019,
        episodes: 26,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'jujutsu-kaisen',
        titleRomaji: 'Jujutsu Kaisen',
        titleEnglish: 'Jujutsu Kaisen',
        averageScore: 89,
        season: MediaSeason.FALL,
        seasonYear: 2020,
        episodes: 24,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'steins-gate',
        titleRomaji: 'Steins;Gate',
        titleEnglish: 'Steins;Gate',
        averageScore: 93,
        season: MediaSeason.SPRING,
        seasonYear: 2011,
        episodes: 24,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'cowboy-bebop',
        titleRomaji: 'Cowboy Bebop',
        titleEnglish: 'Cowboy Bebop',
        averageScore: 91,
        season: MediaSeason.SPRING,
        seasonYear: 1998,
        episodes: 26,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'spy-x-family',
        titleRomaji: 'SPY×FAMILY',
        titleEnglish: 'SPY x FAMILY',
        averageScore: 87,
        season: MediaSeason.SPRING,
        seasonYear: 2022,
        episodes: 12,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'chainsaw-man',
        titleRomaji: 'Chainsaw Man',
        titleEnglish: 'Chainsaw Man',
        averageScore: 86,
        season: MediaSeason.FALL,
        seasonYear: 2022,
        episodes: 12,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'hunter-x-hunter-2011',
        titleRomaji: 'Hunter x Hunter (2011)',
        titleEnglish: 'Hunter x Hunter',
        averageScore: 95,
        season: MediaSeason.FALL,
        seasonYear: 2011,
        episodes: 148,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'your-name',
        titleRomaji: 'Kimi no Na wa.',
        titleEnglish: 'Your Name.',
        averageScore: 91,
        season: null,
        seasonYear: 2016,
        episodes: 1,
        status: MediaStatus.FINISHED,
      },
    ];

    const manga: SeedManga[] = [
      {
        slug: 'berserk-manga',
        titleRomaji: 'Berserk',
        titleEnglish: 'Berserk',
        averageScore: 95,
        chapters: 370,
        volumes: 42,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'one-piece-manga',
        titleRomaji: 'One Piece',
        titleEnglish: 'One Piece',
        averageScore: 96,
        chapters: 1100,
        volumes: 107,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'vinland-saga-manga',
        titleRomaji: 'Vinland Saga',
        titleEnglish: 'Vinland Saga',
        averageScore: 92,
        chapters: 210,
        volumes: 28,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'goodnight-punpun-manga',
        titleRomaji: 'Oyasumi Punpun',
        titleEnglish: 'Goodnight Punpun',
        averageScore: 91,
        chapters: 147,
        volumes: 13,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'vagabond-manga',
        titleRomaji: 'Vagabond',
        titleEnglish: 'Vagabond',
        averageScore: 94,
        chapters: 327,
        volumes: 37,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'monster-manga',
        titleRomaji: 'Monster',
        titleEnglish: 'Monster',
        averageScore: 90,
        chapters: 162,
        volumes: 18,
        status: MediaStatus.FINISHED,
      },
      {
        slug: 'chainsaw-man-manga',
        titleRomaji: 'Chainsaw Man',
        titleEnglish: 'Chainsaw Man',
        averageScore: 89,
        chapters: 160,
        volumes: 16,
        status: MediaStatus.RELEASING,
      },
      {
        slug: 'jujutsu-kaisen-manga',
        titleRomaji: 'Jujutsu Kaisen',
        titleEnglish: 'Jujutsu Kaisen',
        averageScore: 88,
        chapters: 270,
        volumes: 28,
        status: MediaStatus.RELEASING,
      },
    ];

    // Upsert media catalog (anime + manga).
    for (const a of anime) {
      await this.prisma.media.upsert({
        where: { slug: a.slug },
        create: {
          type: MediaType.ANIME,
          slug: a.slug,
          titleRomaji: a.titleRomaji,
          titleEnglish: a.titleEnglish ?? null,
          titleNative: null,
          synopsis: null,
          coverImageUrl: null,
          bannerImageUrl: null,
          status: a.status ?? null,
          averageScore: a.averageScore ?? null,
          animeDetails: {
            create: {
              season: a.season ?? null,
              seasonYear: a.seasonYear ?? null,
              episodes: a.episodes ?? null,
            },
          },
        },
        update: {
          type: MediaType.ANIME,
          titleRomaji: a.titleRomaji,
          titleEnglish: a.titleEnglish ?? null,
          status: a.status ?? null,
          averageScore: a.averageScore ?? null,
          animeDetails: {
            upsert: {
              create: {
                season: a.season ?? null,
                seasonYear: a.seasonYear ?? null,
                episodes: a.episodes ?? null,
              },
              update: {
                season: a.season ?? null,
                seasonYear: a.seasonYear ?? null,
                episodes: a.episodes ?? null,
              },
            },
          },
        },
      });
    }

    for (const m of manga) {
      await this.prisma.media.upsert({
        where: { slug: m.slug },
        create: {
          type: MediaType.MANGA,
          slug: m.slug,
          titleRomaji: m.titleRomaji,
          titleEnglish: m.titleEnglish ?? null,
          titleNative: null,
          synopsis: null,
          coverImageUrl: null,
          bannerImageUrl: null,
          status: m.status ?? null,
          averageScore: m.averageScore ?? null,
          mangaDetails: {
            create: {
              chapters: m.chapters ?? null,
              volumes: m.volumes ?? null,
            },
          },
        },
        update: {
          type: MediaType.MANGA,
          titleRomaji: m.titleRomaji,
          titleEnglish: m.titleEnglish ?? null,
          status: m.status ?? null,
          averageScore: m.averageScore ?? null,
          mangaDetails: {
            upsert: {
              create: {
                chapters: m.chapters ?? null,
                volumes: m.volumes ?? null,
              },
              update: {
                chapters: m.chapters ?? null,
                volumes: m.volumes ?? null,
              },
            },
          },
        },
      });
    }

    const mediaRows = await this.prisma.media.findMany({
      where: { slug: { in: [...anime.map((a) => a.slug), ...manga.map((m) => m.slug)] } },
      select: { id: true, slug: true, type: true },
    });
    const mediaIdBySlug = new Map(mediaRows.map((m) => [m.slug, m.id]));

    // Seed a small character layer for a few core fandom hubs (local-only, no external provider calls).
    const characterSeeds: Array<{
      mediaSlug: string;
      characters: Array<{ slug: string; name: string; nameNative?: string; sortOrder?: number }>;
    }> = [
      {
        mediaSlug: 'attack-on-titan',
        characters: [
          { slug: 'eren-yeager', name: 'Eren Yeager', sortOrder: 1 },
          { slug: 'mikasa-ackerman', name: 'Mikasa Ackerman', sortOrder: 2 },
          { slug: 'armin-arlert', name: 'Armin Arlert', sortOrder: 3 },
          { slug: 'levi-ackerman', name: 'Levi Ackerman', sortOrder: 4 },
        ],
      },
      {
        mediaSlug: 'death-note',
        characters: [
          { slug: 'light-yagami', name: 'Light Yagami', sortOrder: 1 },
          { slug: 'l-lawliet', name: 'L', sortOrder: 2 },
          { slug: 'misa-amane', name: 'Misa Amane', sortOrder: 3 },
        ],
      },
      {
        mediaSlug: 'one-piece',
        characters: [
          { slug: 'monkey-d-luffy', name: 'Monkey D. Luffy', sortOrder: 1 },
          { slug: 'roronoa-zoro', name: 'Roronoa Zoro', sortOrder: 2 },
          { slug: 'nami', name: 'Nami', sortOrder: 3 },
          { slug: 'sanji', name: 'Sanji', sortOrder: 4 },
        ],
      },
      {
        mediaSlug: 'berserk-manga',
        characters: [
          { slug: 'guts', name: 'Guts', sortOrder: 1 },
          { slug: 'griffith', name: 'Griffith', sortOrder: 2 },
          { slug: 'casca', name: 'Casca', sortOrder: 3 },
        ],
      },
      {
        mediaSlug: 'chainsaw-man-manga',
        characters: [
          { slug: 'denji', name: 'Denji', sortOrder: 1 },
          { slug: 'power', name: 'Power', sortOrder: 2 },
          { slug: 'makima', name: 'Makima', sortOrder: 3 },
        ],
      },
    ];

    for (const seed of characterSeeds) {
      const mediaId = mediaIdBySlug.get(seed.mediaSlug);
      if (!mediaId) continue;
      for (const c of seed.characters) {
        await this.prisma.character.upsert({
          where: { mediaId_slug: { mediaId, slug: c.slug } },
          create: {
            mediaId,
            slug: c.slug,
            name: c.name,
            nameNative: c.nameNative ?? null,
            description: null,
            imageUrl: null,
            sortOrder: c.sortOrder ?? null,
            externalSource: null,
            externalId: null,
          },
          update: {
            name: c.name,
            nameNative: c.nameNative ?? null,
            sortOrder: c.sortOrder ?? null,
          },
        });
      }
    }

    const characterRows = await this.prisma.character.findMany({
      where: { mediaId: { in: Array.from(mediaIdBySlug.values()) } },
      select: { id: true, slug: true, mediaId: true },
    });
    const characterIdByMediaIdAndSlug = new Map<string, string>(
      characterRows.map((c) => [`${c.mediaId}:${c.slug}`, c.id]),
    );

    const postTemplates: Array<{
      author: 'akira' | 'mika' | 'ren' | 'sora';
      content: string;
      mediaSlug: string;
      category?: PostCategory;
      characterSlug?: string;
    }> = [
      {
        author: 'akira',
        mediaSlug: 'attack-on-titan',
        content: 'Rewatching AOT and the pacing is still insane.',
        category: PostCategory.DISCUSSION,
        characterSlug: 'eren-yeager',
      },
      {
        author: 'mika',
        mediaSlug: 'spy-x-family',
        content: 'SPY x FAMILY is pure comfort. Anya carries.',
      },
      {
        author: 'ren',
        mediaSlug: 'cowboy-bebop',
        content: 'Bebop feels timeless. The vibe is undefeated.',
      },
      {
        author: 'sora',
        mediaSlug: 'jujutsu-kaisen',
        content: 'Season 2 hurt me emotionally. 10/10.',
      },
      {
        author: 'akira',
        mediaSlug: 'steins-gate',
        content: 'The first half is a slow burn and then it detonates.',
      },
      {
        author: 'mika',
        mediaSlug: 'one-piece',
        content: 'Hot take: weekly watching/reading is better than bingeing.',
        category: PostCategory.GENERAL,
        characterSlug: 'nami',
      },
      {
        author: 'ren',
        mediaSlug: 'chainsaw-man-manga',
        content: 'Chainsaw Man chaos is a feature, not a bug.',
        category: PostCategory.MEME,
        characterSlug: 'power',
      },
      { author: 'sora', mediaSlug: 'your-name', content: 'Still gets me. Every time.' },
      {
        author: 'akira',
        mediaSlug: 'death-note',
        content: 'What series has the best first episode? (In-universe rules count.)',
        category: PostCategory.DISCUSSION,
        characterSlug: 'l-lawliet',
      },
      {
        author: 'mika',
        mediaSlug: 'demon-slayer',
        content: 'Ufotable makes everything look illegal (in a good way).',
        category: PostCategory.EDIT,
      },
      {
        author: 'ren',
        mediaSlug: 'hunter-x-hunter-2011',
        content: 'Chimera Ant arc discourse is eternal.',
      },
      {
        author: 'sora',
        mediaSlug: 'death-note',
        content: 'Light was always going to lose. The hubris was the point.',
        category: PostCategory.DISCUSSION,
        characterSlug: 'light-yagami',
      },
      {
        author: 'akira',
        mediaSlug: 'fullmetal-alchemist-brotherhood',
        content: 'FMA:B is still the cleanest payoff.',
      },
      {
        author: 'mika',
        mediaSlug: 'goodnight-punpun-manga',
        content: 'Punpun is incredible and I will not reread it.',
      },
      {
        author: 'ren',
        mediaSlug: 'berserk-manga',
        content: 'Berserk panels are unfair. Miura was built different.',
        category: PostCategory.FANART,
        characterSlug: 'guts',
      },
      {
        author: 'sora',
        mediaSlug: 'monster-manga',
        content: 'Monster is slow, tense, and so rewarding.',
      },
      {
        author: 'akira',
        mediaSlug: 'vinland-saga-manga',
        content: 'Vinland’s growth arc hits harder in manga form.',
      },
      {
        author: 'mika',
        mediaSlug: 'vagabond-manga',
        content: 'Vagabond is peak… and eternal hiatus pain.',
      },
    ];

    const createdPosts: { id: string; authorId: string; mediaId: string }[] = [];
    for (const t of postTemplates) {
      const authorId = userIdByUsername.get(t.author)!;
      const mediaId = mediaIdBySlug.get(t.mediaSlug);
      if (!mediaId) throw new Error(`Missing mediaId for post seed template: ${t.mediaSlug}`);
      const characterId = t.characterSlug
        ? (characterIdByMediaIdAndSlug.get(`${mediaId}:${t.characterSlug}`) ?? null)
        : null;
      const p = await this.prisma.post.create({
        data: {
          authorId,
          mediaId,
          characterId,
          category: t.category ?? PostCategory.GENERAL,
          content: t.content,
          imageUrl: null,
        },
        select: { id: true, authorId: true, mediaId: true },
      });
      createdPosts.push(p);
    }

    // Comments: add a few on the most recent posts.
    const commentTemplates = [
      { by: 'mika', on: 0, content: 'Facts.' },
      { by: 'ren', on: 0, content: 'The rewatch hits different.' },
      { by: 'akira', on: 2, content: 'The soundtrack alone…' },
      { by: 'sora', on: 3, content: 'I’m still not okay.' },
      { by: 'mika', on: 13, content: 'It’s a masterpiece but it hurts.' },
      { by: 'ren', on: 14, content: 'Paneling is unreal.' },
    ] as const;

    const createdComments: { id: string; postId: string; authorId: string }[] = [];
    for (const c of commentTemplates) {
      const authorId = userIdByUsername.get(c.by)!;
      const postId = createdPosts[c.on]?.id;
      if (!postId) continue;
      const row = await this.prisma.comment.create({
        data: { postId, authorId, content: c.content },
        select: { id: true, postId: true, authorId: true },
      });
      createdComments.push(row);
    }

    // Likes (and activity de-dupe behavior will handle duplicates).
    const likePairs: Array<{ by: keyof typeof byUser; on: number }> = [];
    const byUser = { akira: true, mika: true, ren: true, sora: true } as const;
    const usernames = Object.keys(byUser) as Array<keyof typeof byUser>;
    for (let i = 0; i < createdPosts.length; i++) {
      const liker = usernames[i % usernames.length]!;
      likePairs.push({ by: liker, on: i });
      if (i % 3 === 0) likePairs.push({ by: usernames[(i + 1) % usernames.length]!, on: i });
    }
    for (const l of likePairs) {
      const userId = userIdByUsername.get(l.by)!;
      const postId = createdPosts[l.on]?.id;
      if (!postId) continue;
      await this.prisma.postLike.upsert({
        where: { userId_postId: { userId, postId } },
        create: { userId, postId },
        update: {},
      });
    }

    // Follows (simple graph).
    const follows: Array<[string, string]> = [
      ['akira', 'mika'],
      ['akira', 'ren'],
      ['mika', 'sora'],
      ['ren', 'akira'],
      ['sora', 'mika'],
    ];
    for (const [follower, following] of follows) {
      const followerId = userIdByUsername.get(follower)!;
      const followingId = userIdByUsername.get(following)!;
      await this.prisma.follow.upsert({
        where: { followerId_followingId: { followerId, followingId } },
        create: { followerId, followingId },
        update: {},
      });
    }

    // List entries for a few media across both types.
    const listToCreate: Prisma.MediaListEntryCreateManyInput[] = [];
    const addEntry = (
      username: string,
      mediaSlug: string,
      status: MediaListStatus,
      progress?: number,
      score?: number,
    ) => {
      const userId = userIdByUsername.get(username)!;
      const mediaId = mediaIdBySlug.get(mediaSlug);
      if (!mediaId) return;
      listToCreate.push({
        userId,
        mediaId,
        status,
        progress: progress ?? null,
        score: score ?? null,
        notes: null,
        startedAt: null,
        completedAt: null,
      });
    };

    addEntry('akira', 'attack-on-titan', MediaListStatus.COMPLETED, 25, 90);
    addEntry('akira', 'berserk-manga', MediaListStatus.IN_PROGRESS, 120, 95);
    addEntry('mika', 'spy-x-family', MediaListStatus.IN_PROGRESS, 12, 85);
    addEntry('mika', 'goodnight-punpun-manga', MediaListStatus.COMPLETED, 147, 92);
    addEntry('ren', 'cowboy-bebop', MediaListStatus.COMPLETED, 26, 88);
    addEntry('ren', 'vinland-saga-manga', MediaListStatus.IN_PROGRESS, 80, 90);
    addEntry('sora', 'your-name', MediaListStatus.COMPLETED, 1, 89);
    addEntry('sora', 'monster-manga', MediaListStatus.PLANNED);

    if (listToCreate.length) {
      await this.prisma.mediaListEntry.createMany({ data: listToCreate, skipDuplicates: true });
    }

    // Custom lists (mixed media).
    const customListsToCreate: Prisma.CustomListCreateManyInput[] = [
      {
        userId: userIdByUsername.get('akira')!,
        name: 'peak fiction',
        description: 'No elaboration.',
        isPublic: true,
      },
      {
        userId: userIdByUsername.get('mika')!,
        name: 'comfort rewatch',
        description: 'Cozy vibes only.',
        isPublic: true,
      },
      {
        userId: userIdByUsername.get('ren')!,
        name: 'anime that broke me',
        description: 'Emotional damage.',
        isPublic: true,
      },
      {
        userId: userIdByUsername.get('sora')!,
        name: 'mid but i still love it',
        description: null,
        isPublic: true,
      },
    ];

    await this.prisma.customList.createMany({
      data: customListsToCreate,
      skipDuplicates: true,
    });

    const listRows = await this.prisma.customList.findMany({
      where: {
        userId: { in: Array.from(userIdByUsername.values()) },
        name: { in: customListsToCreate.map((l) => l.name) },
      },
      select: { id: true, userId: true, name: true },
    });

    const listIdByUserAndName = new Map<string, string>(
      listRows.map((l) => [`${l.userId}:${l.name}`, l.id]),
    );

    const customItems: Prisma.CustomListItemCreateManyInput[] = [
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('akira')!}:peak fiction`)!,
        mediaId: mediaIdBySlug.get('fullmetal-alchemist-brotherhood')!,
        note: 'Perfect pacing, perfect payoff.',
        position: 1,
      },
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('akira')!}:peak fiction`)!,
        mediaId: mediaIdBySlug.get('monster-manga')!,
        note: 'Slow burn done right.',
        position: 2,
      },
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('mika')!}:comfort rewatch`)!,
        mediaId: mediaIdBySlug.get('spy-x-family')!,
        note: null,
        position: 1,
      },
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('mika')!}:comfort rewatch`)!,
        mediaId: mediaIdBySlug.get('one-piece-manga')!,
        note: 'When I want a long adventure.',
        position: 2,
      },
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('ren')!}:anime that broke me`)!,
        mediaId: mediaIdBySlug.get('attack-on-titan')!,
        note: null,
        position: 1,
      },
      {
        listId: listIdByUserAndName.get(`${userIdByUsername.get('ren')!}:anime that broke me`)!,
        mediaId: mediaIdBySlug.get('goodnight-punpun-manga')!,
        note: 'Do not read when sad.',
        position: 2,
      },
      {
        listId: listIdByUserAndName.get(
          `${userIdByUsername.get('sora')!}:mid but i still love it`,
        )!,
        mediaId: mediaIdBySlug.get('demon-slayer')!,
        note: 'I know. I know.',
        position: 1,
      },
    ].filter((x) => Boolean(x.mediaId));

    if (customItems.length) {
      await this.prisma.customListItem.createMany({
        data: customItems,
        skipDuplicates: true,
      });
    }

    // Onboarding picks (mixed).
    const onboardingPicks: Prisma.UserOnboardingPickCreateManyInput[] = [
      { userId: userIdByUsername.get('akira')!, mediaId: mediaIdBySlug.get('berserk-manga')! },
      { userId: userIdByUsername.get('akira')!, mediaId: mediaIdBySlug.get('attack-on-titan')! },
      { userId: userIdByUsername.get('mika')!, mediaId: mediaIdBySlug.get('spy-x-family')! },
      {
        userId: userIdByUsername.get('mika')!,
        mediaId: mediaIdBySlug.get('goodnight-punpun-manga')!,
      },
      { userId: userIdByUsername.get('ren')!, mediaId: mediaIdBySlug.get('vinland-saga-manga')! },
      { userId: userIdByUsername.get('ren')!, mediaId: mediaIdBySlug.get('cowboy-bebop')! },
      { userId: userIdByUsername.get('sora')!, mediaId: mediaIdBySlug.get('your-name')! },
      { userId: userIdByUsername.get('sora')!, mediaId: mediaIdBySlug.get('monster-manga')! },
    ].filter((x) => Boolean(x.mediaId));

    if (onboardingPicks.length) {
      await this.prisma.userOnboardingPick.createMany({
        data: onboardingPicks,
        skipDuplicates: true,
      });
    }

    // Minimal activity seed (optional): create a handful of inbox items from seeded likes/comments/follows.
    // We only generate activities if they don't already exist (dedupeKey unique).
    const activityInputs: Array<Prisma.ActivityCreateManyInput> = [];
    for (const l of likePairs.slice(0, 8)) {
      const actorUserId = userIdByUsername.get(l.by)!;
      const post = createdPosts[l.on];
      if (!post) continue;
      if (post.authorId === actorUserId) continue;
      activityInputs.push({
        dedupeKey: activityKey({
          recipientUserId: post.authorId,
          actorUserId,
          type: 'POST_LIKED',
          postId: post.id,
        }),
        type: 'POST_LIKED',
        recipientUserId: post.authorId,
        actorUserId,
        postId: post.id,
        commentId: null,
        followTargetUserId: null,
        readAt: null,
      });
    }
    for (const c of createdComments.slice(0, 6)) {
      const post = createdPosts.find((p) => p.id === c.postId);
      if (!post) continue;
      if (post.authorId === c.authorId) continue;
      activityInputs.push({
        dedupeKey: activityKey({
          recipientUserId: post.authorId,
          actorUserId: c.authorId,
          type: 'POST_COMMENTED',
          postId: c.postId,
          commentId: c.id,
        }),
        type: 'POST_COMMENTED',
        recipientUserId: post.authorId,
        actorUserId: c.authorId,
        postId: c.postId,
        commentId: c.id,
        followTargetUserId: null,
        readAt: null,
      });
    }
    for (const [follower, following] of follows.slice(0, 4)) {
      const actorUserId = userIdByUsername.get(follower)!;
      const recipientUserId = userIdByUsername.get(following)!;
      if (actorUserId === recipientUserId) continue;
      activityInputs.push({
        dedupeKey: activityKey({
          recipientUserId,
          actorUserId,
          type: 'USER_FOLLOWED',
          followTargetUserId: recipientUserId,
        }),
        type: 'USER_FOLLOWED',
        recipientUserId,
        actorUserId,
        postId: null,
        commentId: null,
        followTargetUserId: recipientUserId,
        readAt: null,
      });
    }

    if (activityInputs.length) {
      await this.prisma.activity.createMany({ data: activityInputs, skipDuplicates: true });
    }

    return {
      ok: true,
      users: users.map((u) => ({ username: u.username, email: u.email })),
      media: { anime: anime.length, manga: manga.length },
      posts: createdPosts.length,
    };
  }
}
