import { v } from 'convex/values';
import { env, internalAction, internalMutation, internalQuery } from './_generated/server';
import { internalRef } from './functionRefs';

const SEARCH_DAILY_LIMIT = 70;
const METADATA_DAILY_LIMIT = 5_000;
const METADATA_TTL_MS = 28 * 24 * 60 * 60 * 1000;
const LOCK_TTL_MS = 30 * 60 * 1000;
const categories = [
  { id: 'ai', query: 'artificial intelligence educational tutorial' },
  { id: 'machine-learning', query: 'machine learning educational tutorial' },
  { id: 'generative-ai', query: 'generative AI educational tutorial' },
  { id: 'prompt-engineering', query: 'prompt engineering educational tutorial' },
  { id: 'ai-agents', query: 'AI agents educational tutorial' },
  { id: 'ai-automation', query: 'AI automation educational tutorial' },
  { id: 'python', query: 'Python programming educational tutorial' },
  { id: 'web-development', query: 'web development educational tutorial' },
  { id: 'mobile-development', query: 'mobile app development educational tutorial' },
  { id: 'software-engineering', query: 'software engineering educational tutorial' },
  { id: 'cybersecurity', query: 'cybersecurity educational tutorial' },
  { id: 'data-science', query: 'data science educational tutorial' },
  { id: 'cloud-computing', query: 'cloud computing educational tutorial' },
  { id: 'devops', query: 'DevOps educational tutorial' },
  { id: 'ui-ux', query: 'UI UX design educational tutorial' },
  { id: 'no-code', query: 'no-code development educational tutorial' },
  { id: 'tech-careers', query: 'technology careers educational tutorial' },
] as const;

type Candidate = {
  externalId: string;
  categoryId: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  creatorName?: string;
  sourceUrl: string;
  youtubeVideoId: string;
  publishedAt?: number;
  durationSeconds?: number;
  license?: string;
  embedAllowed: boolean;
  madeForKids: boolean;
  regionBlocked: string[];
};

type QuotaArgs = { dayKey: string; endpoint: string; limit: number };
type QuotaResult = { reserved: boolean; used: number };
type StartRunResult = { runId?: string; locked: boolean };
type CandidateBatch = { items: Candidate[] };
type FinishRunArgs = { runId: string; status: 'succeeded' | 'failed' | 'paused'; discovered: number; updated: number; restricted: number; error?: string };
type DiscoveryQuery = { categoryId: string; query: string; regionCode?: string; language?: string };

const reserveQuotaRef = internalRef<'mutation', QuotaArgs, QuotaResult>('youtubeDiscovery:reserveQuota');
const startRunRef = internalRef<'mutation', Record<string, never>, StartRunResult>('youtubeDiscovery:startRun');
const persistBatchRef = internalRef<'mutation', CandidateBatch, { inserted: number; updated: number; restricted: number }>('youtubeDiscovery:persistBatch');
const finishRunRef = internalRef<'mutation', FinishRunArgs, null>('youtubeDiscovery:finishRun');
const pruneExpiredRef = internalRef<'mutation', Record<string, never>, number>('youtubeDiscovery:pruneExpired');
const listQueriesRef = internalRef<'query', Record<string, never>, DiscoveryQuery[]>('youtubeDiscovery:listQueries');

function dateKey(now: Date) {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
}

function parseDuration(value: string | undefined) {
  if (!value) return undefined;
  const match = value.match(/^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/);
  if (!match) return undefined;
  return (Number(match[1] ?? 0) * 86_400) + (Number(match[2] ?? 0) * 3_600) + (Number(match[3] ?? 0) * 60) + Number(match[4] ?? 0);
}

async function fetchYouTubeJson<T>(endpoint: string, params: Record<string, string>, apiKey: string, reserve: () => Promise<boolean>): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  Object.entries({ ...params, key: apiKey }).forEach(([key, value]) => url.searchParams.set(key, value));
  let lastStatus = 0;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (!await reserve()) throw new Error(`YouTube ${endpoint} daily quota budget is exhausted.`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (response.ok) return await response.json() as T;
      lastStatus = response.status;
      if (response.status < 500 && response.status !== 429) break;
    } catch {
      lastStatus = 0;
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 400 * (2 ** attempt)));
  }
  // Never include the request URL: it contains the private API key.
  throw new Error(lastStatus ? `YouTube API request failed with HTTP ${lastStatus}.` : 'YouTube API request timed out or the network was unavailable.');
}

export const startRun = internalMutation({
  args: {},
  handler: async (ctx): Promise<StartRunResult> => {
    const now = Date.now();
    const lock = await ctx.db.query('syncLocks').withIndex('by_key', (q) => q.eq('key', 'youtube-daily')).first();
    if (lock && lock.expiresAt > now) return { locked: true };
    const runId = await ctx.db.insert('syncRuns', {
      provider: 'youtube', mode: 'daily-category-search', status: 'running', startedAt: now,
      discovered: 0, updated: 0, restricted: 0,
    });
    if (lock) await ctx.db.patch(lock._id, { runId, expiresAt: now + LOCK_TTL_MS });
    else await ctx.db.insert('syncLocks', { key: 'youtube-daily', runId, expiresAt: now + LOCK_TTL_MS });
    return { runId, locked: false };
  },
});

export const listQueries = internalQuery({
  args: {},
  handler: async (ctx): Promise<DiscoveryQuery[]> => {
    const configured = await ctx.db.query('discoveryQueries')
      .withIndex('by_provider_enabled_category', (q) => q.eq('provider', 'youtube').eq('enabled', true))
      .collect();
    if (configured.length > 0) return configured.map(({ categoryId, query, regionCode, language }) => ({ categoryId, query, regionCode, language }));
    return categories.map((item) => ({ categoryId: item.id, query: item.query }));
  },
});

export const reserveQuota = internalMutation({
  args: { dayKey: v.string(), endpoint: v.string(), limit: v.number() },
  handler: async (ctx, args): Promise<QuotaResult> => {
    const record = await ctx.db.query('quotaUsage').withIndex('by_provider_day_endpoint', (q) =>
      q.eq('provider', 'youtube').eq('dayKey', args.dayKey).eq('endpoint', args.endpoint),
    ).first();
    const used = record?.requests ?? 0;
    if (used >= args.limit) return { reserved: false, used };
    const now = Date.now();
    if (record) await ctx.db.patch(record._id, { requests: used + 1, units: record.units + 1, updatedAt: now });
    else await ctx.db.insert('quotaUsage', { provider: 'youtube', dayKey: args.dayKey, endpoint: args.endpoint, requests: 1, units: 1, updatedAt: now });
    return { reserved: true, used: used + 1 };
  },
});

export const persistBatch = internalMutation({
  args: {
    items: v.array(v.object({
      externalId: v.string(), categoryId: v.string(), title: v.string(), description: v.string(),
      thumbnailUrl: v.optional(v.string()), creatorName: v.optional(v.string()), sourceUrl: v.string(),
      youtubeVideoId: v.string(), publishedAt: v.optional(v.number()), durationSeconds: v.optional(v.number()),
      license: v.optional(v.string()), embedAllowed: v.boolean(), madeForKids: v.boolean(), regionBlocked: v.array(v.string()),
    })),
  },
  handler: async (ctx, { items }) => {
    const now = Date.now();
    let inserted = 0;
    let updated = 0;
    let restricted = 0;
    for (const item of items) {
      const current = await ctx.db.query('contentItems').withIndex('by_provider_external_id', (q) =>
        q.eq('provider', 'youtube').eq('externalId', item.externalId),
      ).first();
      const eligible = item.embedAllowed && !item.madeForKids;
      if (!eligible) restricted += 1;
      const keepModeration = current?.status === 'published' || current?.status === 'approved' || current?.status === 'rejected' || current?.status === 'archived';
      const status = keepModeration ? current.status : eligible ? 'pending-review' : 'restricted';
      const values = {
        provider: 'youtube' as const,
        externalId: item.externalId,
        kind: 'video' as const,
        title: item.title,
        searchText: `${item.title}\n${item.description}\n${item.creatorName ?? ''}`.slice(0, 8_000),
        description: item.description.slice(0, 5_000),
        thumbnailUrl: item.thumbnailUrl,
        creatorName: item.creatorName,
        categoryId: item.categoryId,
        sourceUrl: item.sourceUrl,
        playbackKind: 'youtube-embed' as const,
        youtubeVideoId: item.youtubeVideoId,
        durationSeconds: item.durationSeconds,
        publishedAt: item.publishedAt,
        license: item.license,
        attribution: item.creatorName ? `YouTube · ${item.creatorName}` : 'YouTube',
        embedAllowed: item.embedAllowed,
        madeForKids: item.madeForKids,
        regionBlocked: item.regionBlocked,
        status,
        featured: current?.featured ?? false,
        reviewNote: current?.reviewNote,
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
        lastVerifiedAt: now,
        expiresAt: now + METADATA_TTL_MS,
      };
      if (current) {
        await ctx.db.patch(current._id, values);
        updated += 1;
      } else {
        await ctx.db.insert('contentItems', values);
        inserted += 1;
      }
    }
    return { inserted, updated, restricted };
  },
});

export const finishRun = internalMutation({
  args: {
    runId: v.id('syncRuns'),
    status: v.union(v.literal('succeeded'), v.literal('failed'), v.literal('paused')),
    discovered: v.number(), updated: v.number(), restricted: v.number(), error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const run = await ctx.db.get(args.runId);
    if (!run) return null;
    await ctx.db.patch(args.runId, { ...args, completedAt: Date.now() });
    const lock = await ctx.db.query('syncLocks').withIndex('by_key', (q) => q.eq('key', 'youtube-daily')).first();
    if (lock?.runId === args.runId) await ctx.db.delete(lock._id);
    return null;
  },
});

export const pruneExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db.query('contentItems')
      .withIndex('by_expires_at', (q) => q.lt('expiresAt', Date.now()))
      .take(100);
    for (const item of expired) {
      if (item.provider === 'youtube') {
        // Keep the stable internal ID so local Library references can show an
        // unavailable state, while removing expired YouTube API metadata.
        await ctx.db.patch(item._id, {
          externalId: `expired:${item._id}`,
          title: 'Unavailable video',
          searchText: '',
          description: 'This provider item expired and must be rediscovered before it can be shown again.',
          thumbnailUrl: undefined,
          creatorName: undefined,
          creatorId: undefined,
          sourceUrl: 'https://www.youtube.com',
          playbackKind: 'external-link',
          playbackUrl: undefined,
          youtubeVideoId: undefined,
          durationSeconds: undefined,
          publishedAt: undefined,
          language: undefined,
          license: undefined,
          attribution: undefined,
          embedAllowed: undefined,
          madeForKids: undefined,
          regionBlocked: undefined,
          status: 'unavailable',
          featured: false,
          reviewNote: undefined,
          lastVerifiedAt: Date.now(),
          expiresAt: Number.MAX_SAFE_INTEGER,
          updatedAt: Date.now(),
        });
      }
    }
    return expired.length;
  },
});

export const runDaily = internalAction({
  args: {},
  handler: async (ctx) => {
    const apiKey = env.YOUTUBE_API_KEY;
    if (env.YOUTUBE_DISCOVERY_ENABLED !== 'true' || !apiKey) {
      return { status: 'paused' as const, reason: 'Set the backend-only API key and enable discovery to run.' };
    }
    const started = await ctx.runMutation(startRunRef, {});
    if (started.locked || !started.runId) return { status: 'paused' as const, reason: 'A discovery job is already running.' };
    const runId = started.runId as string;
    let discovered = 0;
    let updated = 0;
    let restricted = 0;
    const timestamp = new Date();
    const day = dateKey(timestamp);
    try {
      const configuredQueries = await ctx.runQuery(listQueriesRef, {});
      const ids = new Map<string, string>();
      let categoriesSearched = 0;
      for (const category of configuredQueries) {
        const keyLimit = Math.min(SEARCH_DAILY_LIMIT, Math.max(1, Number(env.YOUTUBE_DAILY_SEARCH_BUDGET) || SEARCH_DAILY_LIMIT));
        const data = await fetchYouTubeJson<{ items?: Array<{ id?: { videoId?: string } }> }>('search', {
          part: 'snippet', type: 'video', maxResults: '25', order: 'relevance', videoEmbeddable: 'true', q: category.query,
          ...(category.regionCode ? { regionCode: category.regionCode } : env.YOUTUBE_REGION_CODE ? { regionCode: env.YOUTUBE_REGION_CODE } : {}),
          ...(category.language ? { relevanceLanguage: category.language } : env.YOUTUBE_RELEVANCE_LANGUAGE ? { relevanceLanguage: env.YOUTUBE_RELEVANCE_LANGUAGE } : {}),
        }, apiKey, async () => (await ctx.runMutation(reserveQuotaRef, { dayKey: day, endpoint: 'search.list', limit: keyLimit })).reserved);
        categoriesSearched += 1;
        for (const result of data.items ?? []) {
          const id = result.id?.videoId;
          if (id && !ids.has(id)) ids.set(id, category.id);
        }
      }

      const videoIds = [...ids.keys()];
      for (let offset = 0; offset < videoIds.length; offset += 50) {
        const batch = videoIds.slice(offset, offset + 50);
        const data = await fetchYouTubeJson<{ items?: Array<{
          id: string; snippet?: { title?: string; description?: string; channelTitle?: string; publishedAt?: string; thumbnails?: Record<string, { url?: string }> };
          contentDetails?: { duration?: string; licensedContent?: boolean; regionRestriction?: { blocked?: string[] } };
          status?: { embeddable?: boolean; privacyStatus?: string; license?: string; madeForKids?: boolean; selfDeclaredMadeForKids?: boolean };
        }> }>('videos', { part: 'snippet,contentDetails,status', id: batch.join(',') }, apiKey, async () =>
          (await ctx.runMutation(reserveQuotaRef, { dayKey: day, endpoint: 'videos.list', limit: METADATA_DAILY_LIMIT })).reserved,
        );
        const candidates: Candidate[] = (data.items ?? []).flatMap((video) => {
          const title = video.snippet?.title?.trim();
          if (!video.id || !title) return [];
          const snippet = video.snippet;
          return [{
            externalId: video.id,
            categoryId: ids.get(video.id) ?? 'software-engineering',
            title,
            description: snippet?.description ?? '',
            thumbnailUrl: snippet?.thumbnails?.maxres?.url ?? snippet?.thumbnails?.high?.url ?? snippet?.thumbnails?.medium?.url,
            creatorName: snippet?.channelTitle,
            sourceUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`,
            youtubeVideoId: video.id,
            publishedAt: snippet?.publishedAt ? Date.parse(snippet.publishedAt) : undefined,
            durationSeconds: parseDuration(video.contentDetails?.duration),
            license: video.status?.license ?? (video.contentDetails?.licensedContent ? 'standard' : undefined),
            embedAllowed: video.status?.embeddable === true && video.status?.privacyStatus === 'public',
            madeForKids: video.status?.madeForKids === true || video.status?.selfDeclaredMadeForKids === true,
            regionBlocked: video.contentDetails?.regionRestriction?.blocked ?? [],
          }];
        });
        const saved = await ctx.runMutation(persistBatchRef, { items: candidates });
        discovered += saved.inserted;
        updated += saved.updated;
        restricted += saved.restricted;
      }
      await ctx.runMutation(finishRunRef, { runId, status: 'succeeded', discovered, updated, restricted });
      return { status: 'succeeded' as const, discovered, updated, restricted, categoriesSearched };
    } catch (error) {
      console.error('YouTube discovery failed:', error instanceof Error ? error.message : 'Unknown error');
      await ctx.runMutation(finishRunRef, { runId, status: 'failed', discovered, updated, restricted, error: 'Discovery failed. Review backend function logs; request credentials are not logged.' });
      return { status: 'failed' as const, discovered, updated, restricted };
    }
  },
});

export const cleanupExpired = internalAction({
  args: {},
  handler: async (ctx) => {
    let deletedMetadata = 0;
    let batch = 100;
    while (batch === 100 && deletedMetadata < 5_000) {
      batch = await ctx.runMutation(pruneExpiredRef, {});
      deletedMetadata += batch;
    }
    return { expiredItemsScrubbed: deletedMetadata, reachedDailyLimit: deletedMetadata >= 5_000 };
  },
});
