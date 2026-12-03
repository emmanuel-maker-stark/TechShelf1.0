import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const provider = v.union(
  v.literal('youtube'),
  v.literal('educational-provider'),
  v.literal('techshelf-original'),
  v.literal('techshelf-creator'),
);
const contentKind = v.union(v.literal('video'), v.literal('course'), v.literal('playlist'), v.literal('resource'));
const moderationStatus = v.union(
  v.literal('discovered'),
  v.literal('pending-review'),
  v.literal('approved'),
  v.literal('published'),
  v.literal('restricted'),
  v.literal('unavailable'),
  v.literal('rejected'),
  v.literal('archived'),
);

export default defineSchema({
  contentItems: defineTable({
    provider,
    externalId: v.string(),
    kind: contentKind,
    title: v.string(),
    searchText: v.string(),
    description: v.string(),
    thumbnailUrl: v.optional(v.string()),
    creatorName: v.optional(v.string()),
    creatorId: v.optional(v.string()),
    categoryId: v.string(),
    sourceUrl: v.string(),
    playbackKind: v.union(v.literal('youtube-embed'), v.literal('hosted-stream'), v.literal('external-link')),
    playbackUrl: v.optional(v.string()),
    youtubeVideoId: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),
    publishedAt: v.optional(v.number()),
    language: v.optional(v.string()),
    difficulty: v.optional(v.union(v.literal('beginner'), v.literal('intermediate'), v.literal('advanced'))),
    license: v.optional(v.string()),
    attribution: v.optional(v.string()),
    embedAllowed: v.optional(v.boolean()),
    madeForKids: v.optional(v.boolean()),
    regionBlocked: v.optional(v.array(v.string())),
    status: moderationStatus,
    featured: v.boolean(),
    reviewNote: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    lastVerifiedAt: v.number(),
    expiresAt: v.number(),
  })
    .index('by_provider_external_id', ['provider', 'externalId'])
    .index('by_status_updated', ['status', 'updatedAt'])
    .index('by_status_provider_updated', ['status', 'provider', 'updatedAt'])
    .index('by_status_kind_updated', ['status', 'kind', 'updatedAt'])
    .index('by_status_category_updated', ['status', 'categoryId', 'updatedAt'])
    .index('by_status_category_kind_updated', ['status', 'categoryId', 'kind', 'updatedAt'])
    .index('by_status_category_provider_updated', ['status', 'categoryId', 'provider', 'updatedAt'])
    .index('by_status_provider_kind_updated', ['status', 'provider', 'kind', 'updatedAt'])
    .index('by_status_category_provider_kind_updated', ['status', 'categoryId', 'provider', 'kind', 'updatedAt'])
    .index('by_status_featured_updated', ['status', 'featured', 'updatedAt'])
    .index('by_expires_at', ['expiresAt'])
    .searchIndex('search_content', {
      searchField: 'searchText',
      filterFields: ['status', 'categoryId', 'provider', 'kind'],
    }),

  courses: defineTable({
    contentItemId: v.id('contentItems'),
    categoryId: v.string(),
    title: v.string(),
    description: v.string(),
    provider,
    sourceUrl: v.string(),
    instructor: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    difficulty: v.optional(v.union(v.literal('beginner'), v.literal('intermediate'), v.literal('advanced'))),
    durationSeconds: v.optional(v.number()),
    learningOutcomes: v.optional(v.array(v.string())),
    status: moderationStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_content_item', ['contentItemId'])
    .index('by_status_category', ['status', 'categoryId']),

  courseLessons: defineTable({
    courseId: v.id('courses'),
    moduleId: v.string(),
    moduleTitle: v.string(),
    moduleOrder: v.number(),
    title: v.string(),
    lessonOrder: v.number(),
    contentItemId: v.optional(v.id('contentItems')),
    sourceUrl: v.optional(v.string()),
    durationSeconds: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index('by_course_module_order', ['courseId', 'moduleOrder', 'lessonOrder'])
    .index('by_content_item', ['contentItemId']),

  contentProviders: defineTable({
    provider,
    name: v.string(),
    enabled: v.boolean(),
    discoveryMethod: v.string(),
    attribution: v.string(),
    rightsNotes: v.string(),
    updatedAt: v.number(),
  }).index('by_provider', ['provider']),

  discoveryQueries: defineTable({
    provider,
    categoryId: v.string(),
    query: v.string(),
    enabled: v.boolean(),
    regionCode: v.optional(v.string()),
    language: v.optional(v.string()),
    updatedAt: v.number(),
  }).index('by_provider_category', ['provider', 'categoryId'])
    .index('by_provider_enabled_category', ['provider', 'enabled', 'categoryId']),

  syncRuns: defineTable({
    provider,
    mode: v.string(),
    status: v.union(v.literal('running'), v.literal('succeeded'), v.literal('failed'), v.literal('paused')),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    discovered: v.number(),
    updated: v.number(),
    restricted: v.number(),
    error: v.optional(v.string()),
  }).index('by_provider_started', ['provider', 'startedAt']),

  quotaUsage: defineTable({
    provider,
    dayKey: v.string(),
    endpoint: v.string(),
    requests: v.number(),
    units: v.number(),
    updatedAt: v.number(),
  }).index('by_provider_day_endpoint', ['provider', 'dayKey', 'endpoint']),

  syncLocks: defineTable({
    key: v.string(),
    runId: v.id('syncRuns'),
    expiresAt: v.number(),
  }).index('by_key', ['key']),
});
