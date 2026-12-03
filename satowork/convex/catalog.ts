import { paginationOptsValidator } from 'convex/server';
import { v } from 'convex/values';
import { query } from './_generated/server';

const args = {
  paginationOpts: paginationOptsValidator,
  query: v.optional(v.string()),
  categoryId: v.optional(v.string()),
  provider: v.optional(v.union(
    v.literal('youtube'),
    v.literal('educational-provider'),
    v.literal('techshelf-original'),
    v.literal('techshelf-creator'),
  )),
  kind: v.optional(v.union(v.literal('video'), v.literal('course'), v.literal('playlist'), v.literal('resource'))),
};

/** Guest-safe search: only intentionally published content is returned. */
export const listPublished = query({
  args,
  handler: async (ctx, input) => {
    const search = input.query?.trim();
    if (search) {
      let searchQuery = ctx.db.query('contentItems').withSearchIndex('search_content', (q) => {
        let filtered = q.search('searchText', search).eq('status', 'published');
        if (input.categoryId) filtered = filtered.eq('categoryId', input.categoryId);
        if (input.provider) filtered = filtered.eq('provider', input.provider);
        if (input.kind) filtered = filtered.eq('kind', input.kind);
        return filtered;
      });
      return await searchQuery.paginate(input.paginationOpts);
    }

    let results;
    if (input.categoryId && input.provider && input.kind) {
      results = ctx.db.query('contentItems').withIndex('by_status_category_provider_kind_updated', (q) => q.eq('status', 'published').eq('categoryId', input.categoryId!).eq('provider', input.provider!).eq('kind', input.kind!));
    } else if (input.categoryId && input.provider) {
      results = ctx.db.query('contentItems').withIndex('by_status_category_provider_updated', (q) => q.eq('status', 'published').eq('categoryId', input.categoryId!).eq('provider', input.provider!));
    } else if (input.categoryId && input.kind) {
      results = ctx.db.query('contentItems').withIndex('by_status_category_kind_updated', (q) => q.eq('status', 'published').eq('categoryId', input.categoryId!).eq('kind', input.kind!));
    } else if (input.categoryId) {
      results = ctx.db.query('contentItems').withIndex('by_status_category_updated', (q) => q.eq('status', 'published').eq('categoryId', input.categoryId!));
    } else if (input.provider && input.kind) {
      results = ctx.db.query('contentItems').withIndex('by_status_provider_kind_updated', (q) => q.eq('status', 'published').eq('provider', input.provider!).eq('kind', input.kind!));
    } else if (input.provider) {
      results = ctx.db.query('contentItems').withIndex('by_status_provider_updated', (q) => q.eq('status', 'published').eq('provider', input.provider!));
    } else if (input.kind) {
      results = ctx.db.query('contentItems').withIndex('by_status_kind_updated', (q) => q.eq('status', 'published').eq('kind', input.kind!));
    } else {
      results = ctx.db.query('contentItems').withIndex('by_status_updated', (q) => q.eq('status', 'published'));
    }
    return await results.order('desc').paginate(input.paginationOpts);
  },
});

export const listFeatured = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => ctx.db.query('contentItems')
    .withIndex('by_status_featured_updated', (q) => q.eq('status', 'published').eq('featured', true))
    .order('desc')
    .take(Math.min(Math.max(limit ?? 12, 1), 30)),
});

export const getSyncStatus = query({
  args: {},
  handler: async (ctx) => {
    const latestRun = await ctx.db.query('syncRuns')
      .withIndex('by_provider_started', (q) => q.eq('provider', 'youtube'))
      .order('desc')
      .first();
    return latestRun ? {
      status: latestRun.status,
      startedAt: latestRun.startedAt,
      completedAt: latestRun.completedAt,
      discovered: latestRun.discovered,
      error: latestRun.error,
    } : null;
  },
});
