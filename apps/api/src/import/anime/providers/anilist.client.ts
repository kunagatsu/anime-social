import { Injectable } from '@nestjs/common';

type AnilistTitle = { romaji?: string | null; english?: string | null; native?: string | null };
type AnilistCoverImage = { large?: string | null };

export type AnilistAnimeSearchItem = {
  id: number;
  title: AnilistTitle;
  coverImage?: AnilistCoverImage | null;
  season?: string | null;
  seasonYear?: number | null;
  episodes?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  status?: string | null;
  averageScore?: number | null;
};

export type AnilistAnimeDetail = AnilistAnimeSearchItem & {
  description?: string | null;
  bannerImage?: string | null;
};

export type AnilistCharacterItem = {
  id: number;
  name: { full?: string | null; native?: string | null };
  description?: string | null;
  image?: { large?: string | null } | null;
};

@Injectable()
export class AnilistClient {
  private readonly endpoint = 'https://graphql.anilist.co';

  private async request<T>(query: string, variables: Record<string, any>) {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join(', '));
    if (!json.data) throw new Error('AniList: missing data');
    return json.data;
  }

  async searchMedia(type: 'ANIME' | 'MANGA', search: string, limit: number) {
    const query = `
      query ($type: MediaType!, $search: String!, $perPage: Int!) {
        Page(perPage: $perPage) {
          media(type: $type, search: $search, sort: POPULARITY_DESC) {
            id
            title { romaji english native }
            coverImage { large }
            season
            seasonYear
            episodes
            chapters
            volumes
            status
            averageScore
          }
        }
      }
    `;
    const data = await this.request<{
      Page: { media: AnilistAnimeSearchItem[] };
    }>(query, { type, search, perPage: limit });
    return data.Page.media ?? [];
  }

  async getMediaById(type: 'ANIME' | 'MANGA', externalId: number) {
    const query = `
      query ($id: Int!, $type: MediaType!) {
        Media(id: $id, type: $type) {
          id
          title { romaji english native }
          description(asHtml: false)
          coverImage { large }
          bannerImage
          season
          seasonYear
          episodes
          chapters
          volumes
          status
          averageScore
        }
      }
    `;
    const data = await this.request<{ Media: AnilistAnimeDetail | null }>(query, {
      id: externalId,
      type,
    });
    if (!data.Media) throw new Error('AniList: not found');
    return data.Media;
  }

  async getCharactersForMedia(type: 'ANIME' | 'MANGA', externalId: number, limit: number) {
    const perPage = Math.max(1, Math.min(50, limit));
    const query = `
      query ($id: Int!, $type: MediaType!, $perPage: Int!) {
        Media(id: $id, type: $type) {
          id
          characters(perPage: $perPage, sort: [ROLE, RELEVANCE, ID]) {
            edges {
              node {
                id
                name { full native }
                description(asHtml: false)
                image { large }
              }
            }
          }
        }
      }
    `;

    const data = await this.request<{
      Media: { characters: { edges: Array<{ node: AnilistCharacterItem }> } } | null;
    }>(query, { id: externalId, type, perPage });

    const edges = data.Media?.characters?.edges ?? [];
    return edges.map((e) => e.node).filter((n): n is AnilistCharacterItem => Boolean(n));
  }

  // Convenience wrappers (kept for compatibility).
  searchAnime(search: string, limit: number) {
    return this.searchMedia('ANIME', search, limit);
  }
  getAnimeById(externalId: number) {
    return this.getMediaById('ANIME', externalId);
  }
}
