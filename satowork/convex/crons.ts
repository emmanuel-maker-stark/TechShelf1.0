import { cronJobs } from 'convex/server';
import { internalRef } from './functionRefs';

const runDaily = internalRef<'action', Record<string, never>, unknown>('youtubeDiscovery:runDaily');
const cleanupExpired = internalRef<'action', Record<string, never>, unknown>('youtubeDiscovery:cleanupExpired');
const crons = cronJobs();

// A daily search schedule stays within YouTube's default 100 search.list calls
// per day while leaving most capacity for operator-initiated recovery.
crons.daily('TechShelf YouTube content discovery', { hourUTC: 5, minuteUTC: 20 }, runDaily, {});
crons.daily('Scrub expired YouTube metadata', { hourUTC: 6, minuteUTC: 10 }, cleanupExpired, {});

export default crons;
