import Slider from '@react-native-community/slider';
import { useEvent } from 'expo';
import { router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronRight, Code2, Compass, GraduationCap, Home, Maximize, Pause, Play, Search, Shield, SlidersHorizontal, Sparkles, SquarePlay, UserRound, Volume2, VolumeX } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { learningCategories } from '@/constants/learning-catalog';
import { techShelfVideoCatalog } from '@/constants/video-catalog';
import { useLibraryData } from '@/providers/library-data-provider';
import { useProfilePreferences } from '@/providers/profile-preferences-provider';
import { TechShelfTypography } from '@/constants/theme';
import type { LearningCategory } from '@/types/learning-content';

const demoVideos = techShelfVideoCatalog;
type ExploreVideo = typeof demoVideos[number];

// expo-video is an imperative player API; only event handlers mutate its controls.
/* eslint-disable react-hooks/immutability */

const categoryIcon = (id: string) => id.includes('python') ? Code2 : id.includes('security') ? Shield : id === 'all' ? Sparkles : Compass;
const timeLabel = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const library = useLibraryData();
  const profilePreferences = useProfilePreferences();
  const { width, height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedId, setSelectedId] = useState(demoVideos[0].id);
  const [expanded, setExpanded] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const viewportWidth = Platform.OS === 'web' ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT) : width;
  const contentWidth = Math.max(0, viewportWidth - 32);
  const filteredVideos = useMemo(() => demoVideos.filter((item) => {
    const category = learningCategories.find((entry) => entry.id === item.categoryId);
    const matchesCategory = selectedCategory === 'all' || item.categoryId === selectedCategory;
    const matchesQuery = !query.trim() || [item.title, item.description, category?.label, 'TechShelf Learning', 'demo'].some((field) => field?.toLowerCase().includes(query.trim().toLowerCase()));
    return matchesCategory && matchesQuery;
  }), [query, selectedCategory]);
  const featured = filteredVideos.find((item) => item.id === selectedId) ?? filteredVideos[0];
  const { recordPlayback } = library;
  const relatedVideos = featured ? filteredVideos.filter((item) => item.id !== featured.id) : [];

  const toggleSaved = (id: string) => library.toggleSaved(id);
  const selectVideo = (video: ExploreVideo) => { setSelectedId(video.id); setExpanded(false); };
  const categoryList: (LearningCategory | { id: 'all'; label: string; description: string })[] = [{ id: 'all', label: 'All topics', description: '' }, ...learningCategories];
  const navBottom = Math.max(insets.bottom, 12);

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={[styles.page, { width: contentWidth, paddingBottom: 112 + navBottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Pressable onPress={() => router.replace('/')} accessibilityRole="button" accessibilityLabel="Back to Home" style={styles.back}><ArrowLeft color="#f3f6fb" size={23} /></Pressable>
        <Text style={styles.headerTitle}>Explore</Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}><Search color="#bac9da" size={21} /><TextInput accessibilityLabel="Search courses, videos and topics" placeholder="Search courses, videos and topics" placeholderTextColor="#aab8ca" value={query} onChangeText={setQuery} style={styles.searchInput} returnKeyType="search" /></View>
        {query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}><Text style={styles.clearText}>×</Text></Pressable>}
        <Pressable onPress={() => setFilterOpen((value) => !value)} accessibilityRole="button" accessibilityLabel="Toggle filters" style={[styles.filterButton, filterOpen && styles.filterActive]}><SlidersHorizontal color="#e7f5ff" size={21} /></Pressable>
      </View>
      {filterOpen && <View style={styles.filterPanel}><Text style={styles.filterHeading}>Filters</Text><Text style={styles.filterNote}>Topic filters are available below. Difficulty and duration filters will appear when verified course details are added.</Text></View>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories} accessibilityLabel="Explore topics">
        {categoryList.map((category) => { const Icon = categoryIcon(category.id); const active = selectedCategory === category.id; return <Pressable key={category.id} onPress={() => setSelectedCategory(category.id)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.categoryChip, active && styles.categoryChipActive]}><Icon size={17} color={active ? '#ffffff' : '#49bdff'} /><Text style={[styles.categoryLabel, active && styles.categoryLabelActive]}>{category.label}</Text></Pressable>; })}
      </ScrollView>

      {featured ? <View style={styles.mainContent}>
        <View style={styles.primaryColumn}>
          <ExploreFeaturedPlayer
            key={`${featured.id}:${playerAttempt}`}
            video={featured}
            resumePosition={profilePreferences.playbackPreferences.rememberPlaybackPosition && library.progress[featured.id] && !library.progress[featured.id].completed ? library.progress[featured.id].position : null}
            defaultPlaybackSpeed={profilePreferences.playbackPreferences.defaultPlaybackSpeed}
            recordPlayback={recordPlayback}
            onRetry={() => setPlayerAttempt((attempt) => attempt + 1)}
          />
          <View style={styles.sourceRow}><View style={styles.sourceIcon}><GraduationCap color="#e9f7ff" size={22} /></View><View style={styles.sourceCopy}><Text style={styles.sourceTitle}>{featured.creator ?? 'TechShelf Learning · Demo'}</Text><Text style={styles.sourceSubtitle}>{featured.sourceAttribution ?? 'Illustrative content · no published course connected'}</Text></View><Pressable onPress={() => void toggleSaved(featured.id)} accessibilityRole="button" accessibilityLabel={library.savedIds.includes(featured.id) ? 'Remove featured video from library' : 'Save featured video to library'} style={styles.saveButton}>{library.savedIds.includes(featured.id) ? <BookmarkCheck color="#39bdff" size={23} /> : <Bookmark color="#e5f3ff" size={23} />}</Pressable></View>
          <View style={styles.infoRow}><View style={styles.titleCopy}><Text style={styles.title}>{featured.title}</Text><Text style={styles.description} numberOfLines={expanded ? undefined : 3}>{featured.description}</Text><Pressable onPress={() => setExpanded((value) => !value)} accessibilityRole="button"><Text style={styles.readMore}>{expanded ? 'Show less' : 'Read more'}</Text></Pressable></View><Pressable onPress={() => void toggleSaved(featured.id)} accessibilityRole="button" accessibilityLabel={library.savedIds.includes(featured.id) ? 'Unsave video' : 'Save video'} style={styles.titleSave}>{library.savedIds.includes(featured.id) ? <BookmarkCheck color="#38baff" size={23} /> : <Bookmark color="#e4effa" size={23} />}</Pressable></View>
          <View style={styles.metaRow}><View style={styles.metaPill}><Compass size={15} color="#49caff" /><Text style={styles.metaText}>{learningCategories.find((item) => item.id === featured.categoryId)?.label ?? 'Technology'}</Text></View></View>
        </View>
        <View style={styles.relatedColumn}>
          <View style={styles.relatedHeader}><Text style={styles.relatedTitle}>Related Videos</Text><Text style={styles.relatedCount}>{relatedVideos.length}</Text></View>
          {relatedVideos.length === 0 ? <Text style={styles.emptyCopy}>No related demo videos are available for this topic.</Text> : relatedVideos.map((video) => {
            const category = learningCategories.find((item) => item.id === video.categoryId);
            return <View key={video.id} style={styles.relatedItem}><Pressable onPress={() => selectVideo(video)} accessibilityRole="button" accessibilityLabel={`${video.videoSource ? 'Play' : 'View'} ${video.title}`} style={styles.relatedMain}><Image source={video.thumbnail} style={styles.relatedImage as never} resizeMode="cover" /><View style={styles.relatedCopy}><Text numberOfLines={2} style={styles.relatedVideoTitle}>{video.title}</Text><Text style={styles.provider}>TechShelf Learning · Demo</Text><Text style={styles.relatedCategory}>{category?.label} · Demo</Text></View></Pressable><Pressable onPress={() => void toggleSaved(video.id)} accessibilityRole="button" accessibilityLabel={library.savedIds.includes(video.id) ? `Remove ${video.title} from library` : `Save ${video.title} to library`} style={styles.relatedSave}>{library.savedIds.includes(video.id) ? <BookmarkCheck color="#38baff" size={21} /> : <Bookmark color="#e4effa" size={21} />}</Pressable><ChevronRight color="#8eb9da" size={19} /></View>;
          })}
        </View>
      </View> : <View style={styles.empty}><Search size={25} color="#5ea9d9" /><Text style={styles.emptyTitle}>No matching videos</Text><Text style={styles.emptyCopy}>Try another search or choose All topics.</Text></View>}
      {!library.loading && library.savedIds.length > 0 && <Text style={styles.savedNotice}>{library.savedIds.length} demo {library.savedIds.length === 1 ? 'video' : 'videos'} saved on this device</Text>}
    </ScrollView>
    <View style={[styles.bottomNav, { bottom: navBottom }]}>
      <Pressable onPress={() => router.replace('/')} accessibilityRole="button" accessibilityLabel="Home" style={styles.navItem}><Home color="#e6eef8" size={25} /><Text style={styles.navText}>Home</Text></Pressable>
      <View accessibilityRole="summary" accessibilityLabel="Explore selected" style={styles.navItem}><Compass color="#12b7ff" size={25} /><Text style={styles.navActive}>Explore</Text></View>
      <Pressable onPress={() => router.push('/library')} accessibilityRole="button" accessibilityLabel="Library" style={styles.navItem}><SquarePlay color="#e6eef8" size={25} /><Text style={styles.navText}>Library</Text></Pressable>
      <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile" style={styles.navItem}><UserRound color="#e6eef8" size={25} /><Text style={styles.navText}>Profile</Text></Pressable>
    </View>
  </SafeAreaView>;
}

function ExploreFeaturedPlayer({
  video,
  resumePosition,
  defaultPlaybackSpeed,
  recordPlayback,
  onRetry,
}: {
  video: ExploreVideo;
  resumePosition: number | null;
  defaultPlaybackSpeed: number;
  recordPlayback: ReturnType<typeof useLibraryData>['recordPlayback'];
  onRetry: () => void;
}) {
  const player = useVideoPlayer(video.videoSource ?? null, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 1;
    instance.playbackRate = defaultPlaybackSpeed;
  });
  const videoRef = useRef<VideoView>(null);
  const status = useEvent(player, 'statusChange', { status: player.status });
  const progress = useEvent(player, 'timeUpdate', { currentTime: 0, bufferedPosition: 0, currentLiveTimestamp: null, currentOffsetFromLive: null });
  const playing = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const isPlaying = playing.isPlaying;
  const [muted, setMuted] = useState(false);
  const [playbackRateOverride, setPlaybackRateOverride] = useState<{ base: number; value: number } | null>(null);
  const playbackRate = playbackRateOverride?.base === defaultPlaybackSpeed
    ? playbackRateOverride.value
    : defaultPlaybackSpeed;
  const resumeApplied = useRef(false);
  const duration = Number.isFinite(player.duration) && player.duration > 0 ? player.duration : 0;
  const currentTime = Number.isFinite(progress.currentTime) && progress.currentTime >= 0
    ? Math.min(progress.currentTime, duration)
    : 0;

  useEffect(() => {
    player.playbackRate = defaultPlaybackSpeed;
  }, [defaultPlaybackSpeed, player]);

  useEffect(() => {
    if (status.status !== 'readyToPlay' || resumeApplied.current) return;
    if (resumePosition !== null && Number.isFinite(resumePosition) && duration > 0) {
      player.currentTime = Math.max(0, Math.min(resumePosition, Math.max(0, duration - 1)));
    }
    resumeApplied.current = true;
  }, [duration, player, resumePosition, status.status]);

  useEffect(() => {
    const timeSubscription = player.addListener('timeUpdate', ({ currentTime: position }) => {
      const total = player.duration;
      if (player.playing && video.videoSource && Number.isFinite(position) && Number.isFinite(total) && position >= 1 && total > 0) {
        recordPlayback(video.id, position, total);
      }
    });
    const playingSubscription = player.addListener('playingChange', ({ isPlaying: nowPlaying }) => {
      const position = player.currentTime;
      const total = player.duration;
      if (!nowPlaying && video.videoSource && Number.isFinite(position) && Number.isFinite(total) && position >= 1 && total > 0) {
        recordPlayback(video.id, position, total, true);
      }
    });
    const endedSubscription = player.addListener('playToEnd', () => {
      const total = player.duration;
      if (video.videoSource && Number.isFinite(total) && total > 0) recordPlayback(video.id, total, total, true);
    });
    return () => {
      const position = player.currentTime;
      const total = player.duration;
      if (video.videoSource && Number.isFinite(position) && Number.isFinite(total) && position >= 1 && total > 0) {
        recordPlayback(video.id, position, total, true);
      }
      timeSubscription.remove();
      playingSubscription.remove();
      endedSubscription.remove();
    };
  }, [player, recordPlayback, video.id, video.videoSource]);

  const togglePlayback = () => {
    if (!video.videoSource || status.status !== 'readyToPlay') return;
    if (isPlaying) player.pause(); else player.play();
  };
  const toggleRate = () => {
    const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRateOverride({ base: defaultPlaybackSpeed, value: next });
    player.playbackRate = next;
  };

  return <View style={styles.featuredFrame}>
    <Image source={video.thumbnail} style={styles.fillImage as never} resizeMode="cover" />
    {video.videoSource && <VideoView ref={videoRef} player={player} style={styles.video} nativeControls={false} fullscreenOptions={{ enable: true }} contentFit="cover" accessibilityLabel="Creative Commons demo video" />}
    {!!video.videoSource && status.status === 'loading' && <View style={styles.loading}><Text style={styles.loadingText}>Loading demo playback…</Text></View>}
    {!video.videoSource && <View style={styles.loading}><Text style={styles.loadingText}>This sample has no licensed lesson video attached yet.</Text></View>}
    {!!video.videoSource && status.status === 'error' && <View style={styles.loading}><Text style={styles.loadingText}>Video unavailable. Check your connection and retry.</Text><Pressable onPress={onRetry} style={styles.retry}><Text style={styles.retryText}>Retry</Text></Pressable></View>}
    {!!video.videoSource && !isPlaying && status.status !== 'error' && <Pressable style={styles.bigPlay} onPress={togglePlayback} accessibilityRole="button" accessibilityLabel={`Play ${video.title}`}><Play size={22} color="#fff" fill="#fff" /></Pressable>}
    <View style={styles.demoBadge}><Text style={styles.demoBadgeText}>{video.videoSource ? 'DEMO PLAYBACK · CC0 SAMPLE' : 'DEMO ITEM · VIDEO UNAVAILABLE'}</Text></View>
    {!!video.videoSource && <View style={styles.videoControls}>
      <View style={styles.progressRow}>
        <Text style={styles.videoTime}>{timeLabel(currentTime)}</Text>
        <Slider style={styles.progressSlider} minimumValue={0} maximumValue={Math.max(duration, 1)} value={Math.max(0, Math.min(currentTime, duration))} disabled={!duration} minimumTrackTintColor="#10b8ff" maximumTrackTintColor="#839bb344" thumbTintColor="#fff" onSlidingComplete={(value) => { if (duration > 0 && Number.isFinite(value)) player.currentTime = Math.max(0, Math.min(value, duration)); }} />
        <Text style={styles.videoTime}>{timeLabel(duration)}</Text>
      </View>
      <View style={styles.controlRow}>
        <Pressable onPress={togglePlayback} accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause video' : 'Play video'} style={styles.controlButton}>{isPlaying ? <Pause color="#fff" size={19} /> : <Play color="#fff" size={19} fill="#fff" />}</Pressable>
        <Pressable onPress={() => { setMuted((value) => !value); player.muted = !muted; }} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'} style={styles.controlButton}>{muted ? <VolumeX color="#fff" size={19} /> : <Volume2 color="#fff" size={19} />}</Pressable>
        <Pressable onPress={toggleRate} accessibilityRole="button" accessibilityLabel={`Playback speed ${playbackRate} times. Change speed`} style={styles.rateButton}><Text style={styles.rateText}>{playbackRate}×</Text></Pressable>
        <Pressable onPress={() => void videoRef.current?.enterFullscreen()} accessibilityRole="button" accessibilityLabel="Enter fullscreen" style={styles.controlButton}><Maximize color="#fff" size={18} /></Pressable>
      </View>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' }, page: { alignSelf: 'center', paddingTop: 12 },
  header: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }, back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }, headerTitle: { color: '#f3f7fc', fontSize: 18, lineHeight: 23, fontWeight: '700' }, headerSpacer: { flex: 1 },
  searchRow: { flexDirection: 'row', gap: 10, alignItems: 'center' }, searchBox: { flex: 1, minWidth: 0, height: 48, borderRadius: 25, borderWidth: 1, borderColor: '#2b4561', backgroundColor: '#0b1b2d', alignItems: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 16 }, searchInput: { flex: 1, minWidth: 0, color: '#f2f6fa', ...TechShelfTypography.searchInput, outlineStyle: 'none' } as never, clear: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' }, clearText: { color: '#b7cadd', fontSize: 18 }, filterButton: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: '#2b4561', backgroundColor: '#0b1b2d', alignItems: 'center', justifyContent: 'center' }, filterActive: { borderColor: '#13b7ff' },
  filterPanel: { marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#1b3550' }, filterHeading: { color: '#eef5fb', fontSize: 13, lineHeight: 17, fontWeight: '600' }, filterNote: { color: '#91a7bd', fontSize: 11, lineHeight: 16, marginTop: 6 },
  categories: { gap: 9, paddingVertical: 14, paddingHorizontal: 1 }, categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 40, borderRadius: 22, paddingHorizontal: 13, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#304b69' }, categoryChipActive: { backgroundColor: '#078fe2', borderColor: '#27c5ff' }, categoryLabel: { color: '#edf5ff', ...TechShelfTypography.categoryLabel, whiteSpace: 'nowrap' } as never, categoryLabelActive: { color: '#fff' },
  mainContent: { gap: 24 }, primaryColumn: { minWidth: 0 }, relatedColumn: { minWidth: 0 },
  featuredFrame: { width: '100%', aspectRatio: 1.72, overflow: 'hidden', borderRadius: 21, backgroundColor: '#071b2e', borderWidth: 1, borderColor: '#1d4569', position: 'relative' }, fillImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, video: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, loading: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#041327dd' }, loadingText: { color: '#f1f7fc', fontSize: 13, lineHeight: 18, textAlign: 'center' }, retry: { marginTop: 12, borderRadius: 18, backgroundColor: '#087dbb', paddingHorizontal: 17, paddingVertical: 9 }, retryText: { color: '#fff', fontSize: 13, lineHeight: 17, fontWeight: '600' }, bigPlay: { position: 'absolute', alignSelf: 'center', top: '23%', width: 46, height: 46, borderRadius: 23, backgroundColor: '#061a2bdd', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 }, demoBadge: { position: 'absolute', left: 12, top: 12, backgroundColor: '#03101dcc', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 }, demoBadgeText: { color: '#81d4ff', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }, videoControls: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingBottom: 8, backgroundColor: '#061321bb' }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, videoTime: { color: '#e9f3fb', fontSize: 10, minWidth: 30, textAlign: 'center' }, progressSlider: { flex: 1, height: 24 }, controlRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, controlButton: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }, rateButton: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#ffffff20' }, rateText: { color: '#fff', fontSize: 11, lineHeight: 14 },
  sourceRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, gap: 10, borderBottomWidth: 1, borderColor: '#18314a' }, sourceIcon: { width: 42, height: 42, borderRadius: 22, backgroundColor: '#063ea4', alignItems: 'center', justifyContent: 'center' }, sourceCopy: { flex: 1 }, sourceTitle: { color: '#f4f7fc', fontSize: 11, lineHeight: 15, fontWeight: '600' }, sourceSubtitle: { color: '#aebed0', fontSize: 10, lineHeight: 14, marginTop: 3 }, saveButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }, infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 14 }, titleCopy: { flex: 1 }, title: { color: '#f5f7fb', ...TechShelfTypography.featuredTitle, fontWeight: '700' }, description: { color: '#bdc9d8', ...TechShelfTypography.body, marginTop: 7 }, readMore: { color: '#2bbcff', fontSize: 10, lineHeight: 14, fontWeight: '600', marginTop: 7 }, titleSave: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#102238', borderWidth: 1, borderColor: '#263f59' }, metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 11 }, metaPill: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 17, borderWidth: 1, borderColor: '#245777', backgroundColor: '#0b2337', paddingHorizontal: 11, paddingVertical: 8 }, metaText: { color: '#9be1ff', fontSize: 10, lineHeight: 14 },
  relatedHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 8 }, relatedTitle: { color: '#f5f7fc', ...TechShelfTypography.sectionHeading, fontWeight: '700', flex: 1 }, relatedCount: { color: '#79cfff', fontSize: 10, lineHeight: 14 }, relatedItem: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 108, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#162a3c' }, relatedMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 }, relatedImage: { width: '34%', aspectRatio: 1.28, borderRadius: 12, backgroundColor: '#0a1d30' }, relatedCopy: { flex: 1, minWidth: 0 }, relatedVideoTitle: { color: '#f4f7fc', ...TechShelfTypography.cardTitle, fontWeight: '600' }, provider: { color: '#a9b7c9', fontSize: 10, lineHeight: 14, marginTop: 4 }, relatedCategory: { color: '#58d4a4', fontSize: 10, lineHeight: 14, marginTop: 5 }, relatedSave: { width: 30, height: 42, alignItems: 'center', justifyContent: 'center' }, empty: { minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: 9, padding: 22 }, emptyTitle: { color: '#f2f6fc', fontWeight: '600', fontSize: 13, lineHeight: 17 }, emptyCopy: { color: '#aab9c9', textAlign: 'center', fontSize: 10, lineHeight: 15 }, savedNotice: { color: '#74d4ff', textAlign: 'center', fontSize: 10, lineHeight: 14, marginTop: 12 },
  bottomNav: { position: 'absolute', left: 15, right: 15, minHeight: 66, borderRadius: 35, borderWidth: 1, borderColor: '#234564', backgroundColor: '#06182bF2', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4 }, navItem: { minWidth: 54, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 }, navText: { color: '#edf3fb', fontSize: 11, lineHeight: 14 }, navActive: { color: '#12b7ff', fontSize: 11, lineHeight: 14, fontWeight: '600' },
});
