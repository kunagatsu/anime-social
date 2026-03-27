import { FollowButton } from '@/components/profile/FollowButton';
import { ProfileCustomListsClient } from '@/components/profile/ProfileCustomListsClient';
import { getApiBaseUrl } from '@/lib/api/client';

type ProfileSummary = {
  user: {
    id: string;
    username: string;
    displayName: string | null;
    bio: string | null;
    avatarUrl: string | null;
    bannerUrl: string | null;
    accentColor: string | null;
  };
  stats: { followers: number; following: number; posts: number };
  listCounts: {
    ANIME: { IN_PROGRESS: number; COMPLETED: number; DROPPED: number; PLANNED: number };
    MANGA: { IN_PROGRESS: number; COMPLETED: number; DROPPED: number; PLANNED: number };
  };
  highlightedMedia: Array<{
    media: {
      id: string;
      type: 'ANIME' | 'MANGA';
      slug: string;
      titleRomaji: string;
      titleEnglish: string | null;
      coverImageUrl: string | null;
    };
    status: 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'PLANNED';
    score: number | null;
    progress: number | null;
    updatedAt: string;
  }>;
  onboardingPicksPreview: Array<{
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImageUrl: string | null;
  }>;
  customListsCount: number;
  publicCustomListsPreview: Array<{
    id: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    updatedAt: string;
    itemCount: number;
    previewMedia: Array<{
      id: string;
      type: 'ANIME' | 'MANGA';
      titleRomaji: string;
      titleEnglish: string | null;
      coverImageUrl: string | null;
    }>;
  }>;
  followedByMe: boolean;
  fandom?: {
    topMediaPostedAbout: Array<{
      media: {
        id: string;
        type: 'ANIME' | 'MANGA';
        slug: string;
        titleRomaji: string;
        titleEnglish: string | null;
        coverImageUrl: string | null;
      };
      postCount: number;
    }>;
    topCharactersPostedAbout: Array<{
      character: {
        id: string;
        slug: string;
        name: string;
        imageUrl: string | null;
        media: {
          id: string;
          type: 'ANIME' | 'MANGA';
          slug: string;
          titleRomaji: string;
          titleEnglish: string | null;
          coverImageUrl: string | null;
        };
      };
      postCount: number;
    }>;
  };
};

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  author: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  media: {
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImageUrl: string | null;
  } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = getApiBaseUrl();

  const summary = await getJson<ProfileSummary>(`${base}/api/profile/${id}/summary`);
  const posts = await getJson<{ items: PostItem[] }>(`${base}/api/users/${id}/posts?limit=20`);

  if (!summary) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Profile</h1>
        <p className="mt-2 text-white/70">User not found.</p>
      </div>
    );
  }

  const u = summary.user;
  const list = summary.listCounts;
  const accent = u.accentColor ?? '#7C3AED';

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
        <div
          className="h-24"
          style={{
            background: `linear-gradient(90deg, ${accent}33, rgba(255,255,255,0.04))`,
          }}
        />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div
                className="h-14 w-14 rounded-full border bg-black/30"
                style={{ borderColor: `${accent}66` }}
              />
              <div className="min-w-0">
                <div className="text-xl font-semibold">{u.displayName ?? u.username}</div>
                <div className="text-sm text-white/60">@{u.username}</div>
                {u.bio ? <div className="mt-2 text-sm text-white/75">{u.bio}</div> : null}
              </div>
            </div>

            <FollowButton
              apiBaseUrl={base}
              profileId={u.id}
              initialFollowed={summary.followedByMe}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="text-white/60">Followers</div>
              <div className="mt-1 font-semibold">{summary.stats.followers}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="text-white/60">Following</div>
              <div className="mt-1 font-semibold">{summary.stats.following}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="text-white/60">Posts</div>
              <div className="mt-1 font-semibold">{summary.stats.posts}</div>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="text-sm font-semibold">Tracking</div>
            <div className="mt-3 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-white/70">Anime</div>
                <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center justify-between text-white/75">
                    <span>Watching</span>
                    <span className="font-semibold">{list.ANIME.IN_PROGRESS}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Plan</span>
                    <span className="font-semibold">{list.ANIME.PLANNED}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Completed</span>
                    <span className="font-semibold">{list.ANIME.COMPLETED}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Dropped</span>
                    <span className="font-semibold">{list.ANIME.DROPPED}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-white/75">
                <div className="text-xs font-semibold text-white/70">Manga</div>
                <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center justify-between text-white/75">
                    <span>Reading</span>
                    <span className="font-semibold">{list.MANGA.IN_PROGRESS}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Plan</span>
                    <span className="font-semibold">{list.MANGA.PLANNED}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Completed</span>
                    <span className="font-semibold">{list.MANGA.COMPLETED}</span>
                  </div>
                  <div className="flex items-center justify-between text-white/75">
                    <span>Dropped</span>
                    <span className="font-semibold">{list.MANGA.DROPPED}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="text-sm font-semibold">Taste highlights</div>
            <div className="mt-3 space-y-2 text-sm">
              {summary.highlightedMedia?.map((e) => (
                <a
                  key={e.media.id}
                  href={`/${e.media.type === 'MANGA' ? 'manga' : 'anime'}/${e.media.id}`}
                  className="block rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold">
                      {e.media.titleEnglish ?? e.media.titleRomaji}
                    </div>
                    <div className="text-xs text-white/60">
                      {e.score != null
                        ? `Score ${e.score}`
                        : e.media.type === 'MANGA' && e.status === 'IN_PROGRESS'
                          ? 'READING'
                          : e.media.type === 'ANIME' && e.status === 'IN_PROGRESS'
                            ? 'WATCHING'
                            : e.status}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-white/60">
                    {e.media.type === 'MANGA' ? 'Manga' : 'Anime'} · {e.media.titleRomaji}
                  </div>
                </a>
              ))}
              {summary.highlightedMedia?.length === 0 ? (
                <div className="text-sm text-white/60">No highlights yet.</div>
              ) : null}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="text-sm font-semibold">Taste picks</div>
            <div className="mt-3 grid grid-cols-1 gap-2 text-sm">
              {summary.onboardingPicksPreview?.map((a) => (
                <a
                  key={a.id}
                  href={`/${a.type === 'MANGA' ? 'manga' : 'anime'}/${a.id}`}
                  className="block rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
                >
                  <div className="font-semibold">{a.titleEnglish ?? a.titleRomaji}</div>
                  <div className="mt-1 text-xs text-white/60">
                    {a.type === 'MANGA' ? 'Manga' : 'Anime'} · {a.titleRomaji}
                  </div>
                </a>
              ))}
              {summary.onboardingPicksPreview?.length === 0 ? (
                <div className="text-sm text-white/60">No picks yet.</div>
              ) : null}
            </div>
          </div>

          {summary.fandom ? (
            <div className="mt-5 rounded-lg border border-white/10 bg-black/20 p-4">
              <div className="text-sm font-semibold">Fandom signals</div>
              <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                  <div className="text-xs font-semibold text-white/60">Top titles posted about</div>
                  <div className="mt-2 space-y-2">
                    {summary.fandom.topMediaPostedAbout?.map((x) => (
                      <a
                        key={x.media.id}
                        href={`/${x.media.type === 'MANGA' ? 'manga' : 'anime'}/${x.media.id}`}
                        className="block rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="font-semibold">
                            {x.media.titleEnglish ?? x.media.titleRomaji}
                          </div>
                          <div className="text-xs text-white/60">{x.postCount} posts</div>
                        </div>
                        <div className="mt-1 text-xs text-white/60">
                          {x.media.type === 'MANGA' ? 'Manga' : 'Anime'} Â· {x.media.titleRomaji}
                        </div>
                      </a>
                    ))}
                    {(summary.fandom.topMediaPostedAbout?.length ?? 0) === 0 ? (
                      <div className="text-sm text-white/60">No top titles yet.</div>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-black/20 p-3">
                  <div className="text-xs font-semibold text-white/60">
                    Top characters posted about
                  </div>
                  <div className="mt-2 space-y-2">
                    {summary.fandom.topCharactersPostedAbout?.map((x) => (
                      <a
                        key={x.character.id}
                        href={`/characters/${x.character.id}`}
                        className="block rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="font-semibold">{x.character.name}</div>
                          <div className="text-xs text-white/60">{x.postCount} posts</div>
                        </div>
                        <div className="mt-1 text-xs text-white/60">
                          {x.character.media.titleEnglish ?? x.character.media.titleRomaji}
                        </div>
                      </a>
                    ))}
                    {(summary.fandom.topCharactersPostedAbout?.length ?? 0) === 0 ? (
                      <div className="text-sm text-white/60">No top characters yet.</div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ProfileCustomListsClient apiBaseUrl={base} profileId={u.id} />

      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-sm font-semibold">Recent posts</div>
        <div className="mt-4 space-y-3">
          {posts?.items?.map((p) => (
            <a
              key={p.id}
              href={`/post/${p.id}`}
              className="block rounded-lg border border-white/10 bg-black/20 p-4 hover:bg-black/25"
            >
              {p.media ? (
                <div className="text-xs text-white/60">
                  {p.media.type === 'MANGA' ? 'Manga' : 'Anime'}:{' '}
                  {p.media.titleEnglish ?? p.media.titleRomaji}
                </div>
              ) : null}
              <div className="mt-2 whitespace-pre-wrap text-sm">
                {p.content ? p.content : p.imageUrl ? 'Image post' : ''}
              </div>
              {p.imageUrl ? (
                <img
                  src={`${base}${p.imageUrl}`}
                  alt="Post image"
                  className="mt-3 w-full rounded-lg border border-white/10 object-cover"
                  style={{ maxHeight: 520 }}
                  loading="lazy"
                />
              ) : null}
              <div className="mt-3 text-xs text-white/60">
                {p.likeCount} likes · {p.commentCount} comments
              </div>
            </a>
          ))}
          {posts?.items?.length === 0 ? (
            <div className="text-sm text-white/60">No posts yet.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
