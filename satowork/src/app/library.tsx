import Slider from '@react-native-community/slider';
import { useEvent } from 'expo';
import { router, useLocalSearchParams } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import {
  ArrowDownToLine, ArrowLeft, Bookmark, BookmarkCheck, ChevronDown, Clock3, Compass,
  Download, Home, MoreVertical, Pause, Play, Plus, Search, SquarePlay, UserRound, X,
} from 'lucide-react-native';
/* eslint-disable react-hooks/immutability -- expo-video player seeks use its documented imperative currentTime API. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSafeBack } from '@/hooks/use-safe-back';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { learningCategories } from '@/constants/learning-catalog';
import { categoryForVideo, techShelfVideoCatalog, type TechShelfVideo } from '@/constants/video-catalog';
import { useLibraryData, type Playlist } from '@/providers/library-data-provider';
import { useProfilePreferences } from '@/providers/profile-preferences-provider';

type Filter = 'All' | 'Saved' | 'History' | 'Playlists' | 'Downloads';
type Dialog =
  | { kind: 'create-playlist'; addVideoId?: string }
  | { kind: 'rename-playlist'; playlist: Playlist }
  | { kind: 'confirm'; title: string; message: string; action: () => void; videoId?: string; playlistId?: string }
  | null;

const filters: Filter[] = ['All', 'Saved', 'History', 'Playlists', 'Downloads'];
const timeLabel = (seconds: number) => {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return `${Math.floor(safeSeconds / 60)}:${String(Math.floor(safeSeconds % 60)).padStart(2, '0')}`;
};

export default function LibraryScreen() {
  const routeParams = useLocalSearchParams<{ filter?: string | string[] }>();
  const safeBack = useSafeBack('/');
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const library = useLibraryData();
  const profilePreferences = useProfilePreferences();
  const initialFilter = Array.isArray(routeParams.filter) ? routeParams.filter[0] : routeParams.filter;
  const [filter, setFilter] = useState<Filter>(() => filters.includes(initialFilter as Filter) ? initialFilter as Filter : 'All');
  const [query, setQuery] = useState('');
  const [menuVideo, setMenuVideo] = useState<TechShelfVideo | null>(null);
  const [detailsVideo, setDetailsVideo] = useState<TechShelfVideo | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dialogText, setDialogText] = useState('');
  const [playlistId, setPlaylistId] = useState<string | null>(null);
  const [playerVideo, setPlayerVideo] = useState<TechShelfVideo | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const [resumePosition, setResumePosition] = useState<number | null>(null);

  const frameWidth = Platform.OS === 'web'
    ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT)
    : width;
  const contentWidth = Math.max(0, frameWidth - 32);
  const cardWidth = Math.max(0, (contentWidth - 12) / 2);
  const navBottom = Math.max(insets.bottom, 10);

  const videosById = useMemo(() => new Map(techShelfVideoCatalog.map((video) => [video.id, video])), []);
  const progressById = library.progress;
  const visibleVideos = useMemo(() => {
    const saved = library.savedIds.map((id) => videosById.get(id)).filter((video): video is TechShelfVideo => !!video);
    const history = library.history.map((record) => videosById.get(record.videoId)).filter((video): video is TechShelfVideo => !!video);
    const playlist = playlistId ? library.playlists.find((item) => item.id === playlistId) : null;
    let values: TechShelfVideo[];
    if (filter === 'Saved') values = saved;
    else if (filter === 'History') values = history;
    else if (filter === 'Playlists') {
      values = playlist ? playlist.videoIds.map((id) => videosById.get(id)).filter((video): video is TechShelfVideo => !!video) : [];
    } else if (filter === 'All') {
      const ids = [...new Set([...history.map((video) => video.id), ...saved.map((video) => video.id)])];
      values = ids.map((id) => videosById.get(id)).filter((video): video is TechShelfVideo => !!video);
    } else values = [];

    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return values;
    if (filter === 'Playlists' && playlist && playlist.name.toLocaleLowerCase().includes(needle)) return values;
    if (filter === 'Playlists' && !playlist) {
      return library.playlists.filter((item) => item.name.toLocaleLowerCase().includes(needle))
        .flatMap((item) => item.videoIds.map((id) => videosById.get(id)).filter((video): video is TechShelfVideo => !!video));
    }
    return values.filter((video) => {
      const category = categoryForVideo(video, learningCategories)?.label ?? '';
      return [video.title, video.description, category, video.creator, video.sourceAttribution]
        .some((field) => field?.toLocaleLowerCase().includes(needle));
    });
  }, [filter, library.history, library.playlists, library.savedIds, playlistId, query, videosById]);

  const openVideo = useCallback((video: TechShelfVideo, resume = false) => {
    setMenuVideo(null);
    if (!video.videoSource) {
      setPlayerError('This demo item does not have a licensed video attached yet.');
      setDetailsVideo(video);
      return;
    }
    setPlayerError(null);
    const record = progressById[video.id];
    setResumePosition(resume && profilePreferences.playbackPreferences.rememberPlaybackPosition && record && !record.completed ? record.position : null);
    setPlayerAttempt((attempt) => attempt + 1);
    setPlayerVideo(video);
  }, [progressById, profilePreferences.playbackPreferences.rememberPlaybackPosition]);

  const closePlayer = () => {
    setPlayerVideo(null);
    setResumePosition(null);
  };

  const openPlaylistCreate = (addVideoId?: string) => {
    setDialogText('');
    setMenuVideo(null);
    setDialog({ kind: 'create-playlist', addVideoId });
  };

  const addVideoToPlaylist = (video: TechShelfVideo) => {
    setMenuVideo(null);
    if (!library.playlists.length) {
      openPlaylistCreate(video.id);
      return;
    }
    setDetailsVideo(null);
    setDialogText('');
    setDialog({ kind: 'confirm', title: `Add “${video.title}”`, message: 'Choose a playlist below.', action: () => {}, videoId: video.id });
  };

  const handleDialogSave = () => {
    if (!dialog) return;
    if (dialog.kind === 'create-playlist') {
      const createdId = library.createPlaylist(dialogText);
      if (createdId && dialog.addVideoId) library.addToPlaylist(createdId, dialog.addVideoId);
      if (createdId) {
        setFilter('Playlists');
        setPlaylistId(createdId);
        setDialog(null);
      }
    } else if (dialog.kind === 'rename-playlist') {
      library.renamePlaylist(dialog.playlist.id, dialogText);
      setDialog(null);
    }
  };

  const emptyCopy = () => {
    if (filter === 'Downloads') return { title: 'Offline downloads aren’t available yet', message: 'The current demo videos are streamed from their sources. TechShelf will add licensed offline downloads in a future release.' };
    if (filter === 'Playlists') return { title: 'No playlists yet', message: 'Create a playlist to organize saved technology lessons into a learning path.' };
    if (filter === 'Saved') return { title: 'No saved videos', message: 'Bookmark a video in Explore and it will appear here.' };
    if (filter === 'History') return { title: 'No watch history yet', message: 'Videos you actually play will appear here with their playback progress.' };
    if (query.trim()) return { title: 'No matching videos', message: 'Try another title, topic, creator, or source.' };
    return { title: 'Your Library is empty', message: 'Save your favorite technology and AI lessons to access them here whenever you need them.' };
  };

  const showVideoList = filter !== 'Downloads' && filter !== 'Playlists' || (filter === 'Playlists' && !!playlistId);
  const showLibraryEmpty = filter === 'All' && library.savedIds.length === 0 && library.history.length === 0 && !query.trim();

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={[styles.content, { width: contentWidth, paddingBottom: 92 + navBottom }]}>
      <View style={styles.header}>
        <Pressable onPress={safeBack} accessibilityRole="button" accessibilityLabel="Go back" style={styles.headerButton}><ArrowLeft color="#f3f7fc" size={24} /></Pressable>
        <Text style={styles.headerTitle}>Library</Text>
        <Pressable onPress={() => { setFilter('Downloads'); setPlaylistId(null); }} accessibilityRole="button" accessibilityLabel="Open downloads" style={styles.headerButton}><ArrowDownToLine color="#09d8eb" size={25} /></Pressable>
      </View>

      <View style={styles.searchBox}>
        <Search color="#bac9da" size={21} />
        <TextInput accessibilityLabel="Search in Library" placeholder="Search in Library" placeholderTextColor="#aab8ca" value={query} onChangeText={setQuery} style={styles.searchInput} returnKeyType="search" />
        {query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clearButton}><X color="#c2d1df" size={17} /></Pressable>}
      </View>

      <ScrollView horizontal style={styles.filterScroll} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} accessibilityLabel="Library filters">
        {filters.map((item) => <Pressable key={item} onPress={() => { setFilter(item); setPlaylistId(null); }} accessibilityRole="button" accessibilityState={{ selected: filter === item }} style={[styles.filterChip, filter === item && styles.filterChipActive]}><Text style={[styles.filterLabel, filter === item && styles.filterLabelActive]}>{item}</Text></Pressable>)}
      </ScrollView>

      {library.error && <View style={styles.errorBanner}><Text style={styles.errorText}>{library.error}</Text><Pressable onPress={library.clearStorageError} accessibilityRole="button"><Text style={styles.errorDismiss}>Dismiss</Text></Pressable></View>}
      {library.loading ? <View style={styles.stateCard}><Text style={styles.stateTitle}>Loading your Library…</Text><Text style={styles.stateMessage}>Checking saved videos and playlists on this device.</Text></View>
        : filter === 'Playlists' && !playlistId ? <View style={styles.playlistsPane}>
          <View style={styles.playlistHeading}><View><Text style={styles.sectionTitle}>Your playlists</Text><Text style={styles.sectionSubtitle}>{library.playlists.length} saved locally</Text></View><Pressable onPress={() => openPlaylistCreate()} accessibilityRole="button" accessibilityLabel="Create playlist" style={styles.createButton}><Plus color="#f3fbff" size={17} /><Text style={styles.createLabel}>New</Text></Pressable></View>
          {query.trim() ? library.playlists.filter((playlist) => playlist.name.toLowerCase().includes(query.trim().toLowerCase())).map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} onOpen={() => setPlaylistId(playlist.id)} onMenu={() => { setDialog({ kind: 'confirm', title: 'Playlist actions', message: 'Rename or delete this playlist.', action: () => {}, playlistId: playlist.id }); }} />) : library.playlists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} onOpen={() => setPlaylistId(playlist.id)} onMenu={() => { setDialog({ kind: 'confirm', title: 'Playlist actions', message: 'Rename or delete this playlist.', action: () => {}, playlistId: playlist.id }); }} />)}
          {!library.playlists.length && <EmptyState title="No playlists yet" message="Create a playlist to organize saved technology lessons into a learning path." actionLabel="Create playlist" onAction={() => openPlaylistCreate()} />}
          {!!query.trim() && !library.playlists.some((playlist) => playlist.name.toLowerCase().includes(query.trim().toLowerCase())) && <EmptyState title="No matching playlists" message="Search matches playlist names in this view." />}
        </View>
        : filter === 'Playlists' && playlistId ? <View style={styles.playlistDetailPane}>
          <View style={styles.playlistDetailHeader}><Pressable onPress={() => setPlaylistId(null)} accessibilityRole="button" accessibilityLabel="Back to playlists" style={styles.smallBack}><ArrowLeft color="#eaf5ff" size={17} /></Pressable><Text numberOfLines={1} style={styles.playlistTitle}>{library.playlists.find((item) => item.id === playlistId)?.name ?? 'Playlist'}</Text><Pressable onPress={() => { const item = library.playlists.find((entry) => entry.id === playlistId); if (item) { setDialogText(item.name); setDialog({ kind: 'rename-playlist', playlist: item }); } }} accessibilityRole="button" accessibilityLabel="Rename playlist"><Text style={styles.textAction}>Rename</Text></Pressable><Pressable onPress={() => { const id = playlistId; setDialog({ kind: 'confirm', title: 'Delete playlist?', message: 'This removes the playlist only. Saved videos and watch history stay in your Library.', action: () => { library.deletePlaylist(id); setPlaylistId(null); } }); }} accessibilityRole="button" accessibilityLabel="Delete playlist"><Text style={styles.dangerAction}>Delete</Text></Pressable></View>
          {visibleVideos.length ? <ScrollView style={styles.videoScroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{visibleVideos.map((video) => <VideoCard key={video.id} width={cardWidth} video={video} progress={progressById[video.id]} saved={library.savedIds.includes(video.id)} onPlay={() => openVideo(video, !!progressById[video.id] && !progressById[video.id].completed)} onToggleSaved={() => library.toggleSaved(video.id)} onMenu={() => setMenuVideo(video)} />)}</ScrollView>
            : <EmptyState title={query.trim() ? 'No matching videos' : 'This playlist is empty'} message={query.trim() ? 'Try another title, technology topic, creator, or source.' : 'Use a video’s three-dot menu and choose Add to playlist to build this learning path.'} />}
        </View>
        : filter === 'Downloads' ? <EmptyState title={emptyCopy().title} message={emptyCopy().message} icon={<Download color="#43c8ed" size={28} />} />
        : showVideoList && visibleVideos.length ? <ScrollView style={styles.videoScroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {visibleVideos.map((video) => <VideoCard key={video.id} width={cardWidth} video={video} progress={progressById[video.id]} saved={library.savedIds.includes(video.id)} onPlay={() => openVideo(video, !!progressById[video.id] && !progressById[video.id].completed)} onToggleSaved={() => library.toggleSaved(video.id)} onMenu={() => setMenuVideo(video)} />)}
        </ScrollView>
        : showLibraryEmpty ? <EmptyState title={emptyCopy().title} message={emptyCopy().message} actionLabel="Explore Videos" onAction={() => router.push('/explore')} />
        : showVideoList ? <EmptyState title={emptyCopy().title} message={emptyCopy().message} actionLabel={filter === 'All' ? 'Explore Videos' : undefined} onAction={filter === 'All' ? () => router.push('/explore') : undefined} />
        : null}
    </View>

    <View style={[styles.bottomNav, { bottom: navBottom }]}>
      <NavItem label="Home" icon="home" onPress={() => router.replace('/')} />
      <NavItem label="Explore" icon="explore" onPress={() => router.replace('/explore')} />
      <NavItem label="Library" icon="library" selected />
      <NavItem label="Profile" icon="profile" onPress={() => router.push('/profile')} />
    </View>

    <Modal visible={!!menuVideo} transparent animationType="fade" onRequestClose={() => setMenuVideo(null)}>
      <Pressable style={styles.modalScrim} onPress={() => setMenuVideo(null)}>
        <Pressable style={styles.menuSheet} onPress={(event) => event.stopPropagation()}>
          <View style={styles.sheetHandle} /><View style={styles.sheetTitleRow}><Text numberOfLines={1} style={styles.sheetTitle}>{menuVideo?.title}</Text><Pressable onPress={() => setMenuVideo(null)} accessibilityRole="button" accessibilityLabel="Close menu"><X color="#dceafa" size={20} /></Pressable></View>
          {menuVideo && <>
            <MenuAction icon={<Play color="#dff5ff" size={18} />} label={progressById[menuVideo.id] && !progressById[menuVideo.id].completed ? 'Resume watching' : 'Play video'} onPress={() => openVideo(menuVideo, !!progressById[menuVideo.id] && !progressById[menuVideo.id].completed)} />
            <MenuAction icon={<Plus color="#dff5ff" size={18} />} label="Add to playlist" onPress={() => addVideoToPlaylist(menuVideo)} />
            <MenuAction icon={<Search color="#dff5ff" size={18} />} label="View video details" onPress={() => { setDetailsVideo(menuVideo); setMenuVideo(null); }} />
            <MenuAction icon={library.savedIds.includes(menuVideo.id) ? <BookmarkCheck color="#08d5e8" size={18} /> : <Bookmark color="#dff5ff" size={18} />} label={library.savedIds.includes(menuVideo.id) ? 'Remove from saved videos' : 'Save to Library'} onPress={() => { library.toggleSaved(menuVideo.id); setMenuVideo(null); }} />
            {!!library.history.find((item) => item.videoId === menuVideo.id) && <MenuAction destructive icon={<Clock3 color="#ff9c9c" size={18} />} label="Remove from watch history" onPress={() => { const videoId = menuVideo.id; setMenuVideo(null); setDialog({ kind: 'confirm', title: 'Remove watch history?', message: 'This also clears this video’s saved playback progress. The saved bookmark and playlists remain unchanged.', action: () => library.removeHistory(videoId) }); }} />}
            {filter === 'Playlists' && playlistId && <MenuAction destructive icon={<X color="#ff9c9c" size={18} />} label="Remove from this playlist" onPress={() => { library.removeFromPlaylist(playlistId, menuVideo.id); setMenuVideo(null); }} />}
          </>}
        </Pressable>
      </Pressable>
    </Modal>

    <Modal visible={!!detailsVideo} transparent animationType="fade" onRequestClose={() => setDetailsVideo(null)}>
      <Pressable style={styles.modalScrim} onPress={() => setDetailsVideo(null)}><Pressable style={styles.dialogCard} onPress={(event) => event.stopPropagation()}>
        {detailsVideo && <><Image source={detailsVideo.thumbnail} style={styles.detailsImage} resizeMode="cover" /><Text style={styles.dialogTitle}>{detailsVideo.title}</Text><Text style={styles.dialogMessage}>{detailsVideo.description}</Text><Text style={styles.detailsMeta}>{categoryForVideo(detailsVideo, learningCategories)?.label ?? 'Technology'}{detailsVideo.creator ? ` · ${detailsVideo.creator}` : ''}</Text>{detailsVideo.sourceAttribution && <Text style={styles.detailsMeta}>Source: {detailsVideo.sourceAttribution}</Text>}{detailsVideo.isDemo && <Text style={styles.demoPill}>DEMO CONTENT</Text>}{playerError && <Text style={styles.errorText}>{playerError}</Text>}<View style={styles.dialogButtons}><ActionButton label="Done" onPress={() => { setDetailsVideo(null); setPlayerError(null); }} /></View></>}
      </Pressable></Pressable>
    </Modal>

    <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => setDialog(null)}>
      <Pressable style={styles.modalScrim} onPress={() => setDialog(null)}><Pressable style={styles.dialogCard} onPress={(event) => event.stopPropagation()}>
        {dialog && <>
          <Text style={styles.dialogTitle}>{dialog.kind === 'create-playlist' ? 'Create playlist' : dialog.kind === 'rename-playlist' ? 'Rename playlist' : dialog.title}</Text>
          {dialog.kind === 'confirm' ? <>
            <Text style={styles.dialogMessage}>{dialog.message}</Text>
            {dialog.videoId ? library.playlists.map((playlist) => <Pressable key={playlist.id} onPress={() => { library.addToPlaylist(playlist.id, dialog.videoId!); setDialog(null); }} accessibilityRole="button" style={styles.playlistChoice}><Text style={styles.playlistChoiceText}>{playlist.name}</Text><Text style={styles.playlistCount}>{playlist.videoIds.length} videos</Text></Pressable>) : null}
            {dialog.title === 'Delete playlist?' ? <View style={styles.dialogButtons}><ActionButton label="Cancel" secondary onPress={() => setDialog(null)} /><ActionButton label="Delete" destructive onPress={() => { dialog.action(); setDialog(null); }} /></View>
              : dialog.title === 'Remove watch history?' ? <View style={styles.dialogButtons}><ActionButton label="Cancel" secondary onPress={() => setDialog(null)} /><ActionButton label="Remove" destructive onPress={() => { dialog.action(); setDialog(null); }} /></View>
              : dialog.videoId ? <View style={styles.dialogButtons}><ActionButton label="Create new playlist" onPress={() => { const videoId = dialog.videoId; setDialog(null); openPlaylistCreate(videoId); }} /><ActionButton label="Cancel" secondary onPress={() => setDialog(null)} /></View>
                  : dialog.title === 'Playlist actions' && dialog.playlistId ? <View style={styles.dialogButtons}><ActionButton label="Rename" onPress={() => { const playlist = library.playlists.find((item) => item.id === dialog.playlistId); if (playlist) { setDialogText(playlist.name); setDialog({ kind: 'rename-playlist', playlist }); } }} /><ActionButton label="Delete playlist" destructive onPress={() => { const playlist = library.playlists.find((item) => item.id === dialog.playlistId); if (playlist) setDialog({ kind: 'confirm', title: 'Delete playlist?', message: 'This removes the playlist only. Saved videos and watch history stay in your Library.', action: () => library.deletePlaylist(playlist.id) }); }} /><ActionButton label="Close" secondary onPress={() => setDialog(null)} /></View>
                    : <View style={styles.dialogButtons}><ActionButton label="Close" secondary onPress={() => setDialog(null)} /></View>}
          </> : <>
            <TextInput accessibilityLabel="Playlist name" value={dialogText} onChangeText={setDialogText} placeholder="Playlist name" placeholderTextColor="#8ca2b9" autoFocus style={styles.dialogInput} maxLength={60} returnKeyType="done" onSubmitEditing={handleDialogSave} />
            <View style={styles.dialogButtons}><ActionButton label="Cancel" secondary onPress={() => setDialog(null)} /><ActionButton label="Save" onPress={handleDialogSave} disabled={!dialogText.trim()} /></View>
          </>}
        </>}
      </Pressable></Pressable>
    </Modal>

    <Modal visible={!!playerVideo} animationType="slide" presentationStyle="fullScreen" onRequestClose={closePlayer}>
      {playerVideo && <LibraryVideoPlayer
        key={`${playerVideo.id}:${playerAttempt}`}
        video={playerVideo}
        resumePosition={resumePosition}
        defaultPlaybackSpeed={profilePreferences.playbackPreferences.defaultPlaybackSpeed}
        frameWidth={frameWidth}
        frameHeight={Platform.OS === 'web' ? (frameWidth * 1080) / 498 : height}
        onRecordPlayback={library.recordPlayback}
        onClose={closePlayer}
        onRetry={() => setPlayerAttempt((attempt) => attempt + 1)}
      />}
    </Modal>
  </SafeAreaView>;
}

function LibraryVideoPlayer({
  video,
  resumePosition,
  defaultPlaybackSpeed,
  frameWidth,
  frameHeight,
  onRecordPlayback,
  onClose,
  onRetry,
}: {
  video: TechShelfVideo;
  resumePosition: number | null;
  defaultPlaybackSpeed: number;
  frameWidth: number;
  frameHeight: number;
  onRecordPlayback: ReturnType<typeof useLibraryData>['recordPlayback'];
  onClose: () => void;
  onRetry: () => void;
}) {
  const insets = useSafeAreaInsets();
  const player = useVideoPlayer(video.videoSource ?? null, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 1;
    instance.playbackRate = defaultPlaybackSpeed;
  });
  const playerStatus = useEvent(player, 'statusChange', { status: player.status });
  const playerTime = useEvent(player, 'timeUpdate', { currentTime: 0, bufferedPosition: 0, currentLiveTimestamp: null, currentOffsetFromLive: null });
  const playerPlaying = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const duration = Number.isFinite(player.duration) && player.duration > 0 ? player.duration : 0;
  const currentTime = Number.isFinite(playerTime.currentTime) && playerTime.currentTime >= 0
    ? Math.min(playerTime.currentTime, duration)
    : 0;
  const resumeApplied = useRef(false);
  const closing = useRef(false);
  const lastForcedPosition = useRef<number | null>(null);
  const progressWriteAt = useRef(0);

  useEffect(() => {
    player.playbackRate = defaultPlaybackSpeed;
  }, [defaultPlaybackSpeed, player]);

  useEffect(() => {
    if (playerStatus.status === 'readyToPlay' && !resumeApplied.current) {
      if (resumePosition !== null && Number.isFinite(resumePosition) && duration > 0) {
        player.currentTime = Math.max(0, Math.min(resumePosition, Math.max(0, duration - 1)));
      }
      resumeApplied.current = true;
    }
  }, [duration, player, playerStatus.status, resumePosition]);

  const persistProgress = useCallback((force = false) => {
    const position = player.currentTime;
    const total = player.duration;
    if (!Number.isFinite(position) || position < 1 || !Number.isFinite(total) || total <= 0) return;
    if (force && lastForcedPosition.current === position) return;
    const now = Date.now();
    if (!force && now - progressWriteAt.current < 5_000) return;
    if (force) lastForcedPosition.current = position;
    progressWriteAt.current = now;
    onRecordPlayback(video.id, position, total, force);
  }, [onRecordPlayback, player, video.id]);

  useEffect(() => {
    const timeSubscription = player.addListener('timeUpdate', () => {
      if (player.playing) persistProgress();
    });
    const playingSubscription = player.addListener('playingChange', ({ isPlaying }) => {
      if (!isPlaying && !closing.current) persistProgress(true);
    });
    const endedSubscription = player.addListener('playToEnd', () => persistProgress(true));
    return () => {
      if (!closing.current) persistProgress(true);
      timeSubscription.remove();
      playingSubscription.remove();
      endedSubscription.remove();
    };
  }, [persistProgress, player]);

  const handlePlayback = () => {
    if (playerStatus.status !== 'readyToPlay' || duration <= 0) return;
    if (playerPlaying.isPlaying) player.pause();
    else {
      if (currentTime >= duration) player.currentTime = 0;
      player.play();
    }
  };
  const handleClose = () => {
    if (closing.current) return;
    closing.current = true;
    persistProgress(true);
    onClose();
  };

  return <View style={styles.playerModalViewport}>
    <SafeAreaView style={[styles.playerSafe, { width: frameWidth, height: frameHeight }]} edges={['top', 'bottom']}>
      <View style={styles.playerHeader}><Pressable onPress={handleClose} accessibilityRole="button" accessibilityLabel="Close video player" style={styles.headerButton}><ArrowLeft color="#f3f7fc" size={23} /></Pressable><Text numberOfLines={1} style={styles.playerTitle}>{video.title}</Text><View style={{ width: 40 }} /></View>
      <View style={styles.playerFrame}>
        <VideoView player={player} style={StyleSheet.absoluteFill} nativeControls={false} fullscreenOptions={{ enable: true }} contentFit="contain" accessibilityLabel={`${video.title} video`} />
        {playerStatus.status !== 'readyToPlay' && playerStatus.status !== 'error' && <View style={styles.playerOverlay}><Text style={styles.playerOverlayText}>Loading video…</Text></View>}
        {playerStatus.status === 'error' && <View style={styles.playerOverlay}><Text style={styles.playerOverlayText}>This video could not be loaded. Check your connection and try again.</Text><Pressable onPress={onRetry} accessibilityRole="button" style={styles.retryButton}><Text style={styles.retryLabel}>Retry</Text></Pressable></View>}
      </View>
      <View style={[styles.playerControls, { paddingBottom: Math.max(20, insets.bottom) }]}>
        <Pressable onPress={handlePlayback} disabled={playerStatus.status !== 'readyToPlay'} accessibilityRole="button" accessibilityLabel={playerPlaying.isPlaying ? 'Pause video' : 'Play video'} style={[styles.playerPlay, playerStatus.status !== 'readyToPlay' && { opacity: 0.55 }]}>{playerPlaying.isPlaying ? <Pause color="#fff" size={22} /> : <Play color="#fff" size={22} fill="#fff" />}</Pressable>
        <View style={styles.playerSeek}>
          <Text style={styles.timeLabel}>{timeLabel(currentTime)}</Text>
          <Slider accessibilityLabel="Seek video" style={{ flex: 1 }} minimumValue={0} maximumValue={Math.max(duration, 1)} value={Math.max(0, Math.min(currentTime, duration))} disabled={!duration} minimumTrackTintColor="#08d5e8" maximumTrackTintColor="#40566e" thumbTintColor="#fff" onSlidingComplete={(value) => { if (duration > 0 && Number.isFinite(value)) player.currentTime = Math.max(0, Math.min(value, duration)); }} />
          <Text style={styles.timeLabel}>{timeLabel(duration)}</Text>
        </View>
        <Text style={styles.playerNote}>{video.sourceAttribution ?? 'Demo content · playback availability depends on its source.'}</Text>
      </View>
    </SafeAreaView>
  </View>;
}

function VideoCard({ width, video, progress, saved, onPlay, onToggleSaved, onMenu }: {
  width: number;
  video: TechShelfVideo;
  progress?: { position: number; duration: number; completed: boolean; lastWatchedAt: number };
  saved: boolean;
  onPlay: () => void;
  onToggleSaved: () => void;
  onMenu: () => void;
}) {
  const percent = progress && !progress.completed && Number.isFinite(progress.position) && Number.isFinite(progress.duration) && progress.duration > 0
    ? Math.min(100, Math.max(0, Math.round((progress.position / progress.duration) * 100)))
    : 0;
  const category = categoryForVideo(video, learningCategories)?.label ?? 'Technology';
  return <View style={[styles.videoCard, { width }]}>
    <Pressable onPress={onPlay} accessibilityRole="button" accessibilityLabel={video.videoSource ? `Play ${video.title}` : `${video.title}, video unavailable`} style={styles.thumbnailButton}>
      <Image source={video.thumbnail} style={styles.thumbnail} resizeMode="cover" />
      <View style={styles.thumbnailBadge}><Text style={styles.thumbnailBadgeText}>{video.isDemo ? 'DEMO' : 'LESSON'}</Text></View>
      {!!progress?.duration && <View style={styles.durationBadge}><Text style={styles.durationText}>{timeLabel(progress.duration)}</Text></View>}
      {!video.videoSource && <View style={styles.unavailableBadge}><Text style={styles.unavailableText}>Video unavailable</Text></View>}
    </Pressable>
    {percent > 0 && <View style={styles.progressRow}><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${percent}%` }]} /></View><Text style={styles.progressPercent}>{percent}%</Text></View>}
    <View style={styles.cardInfo}><View style={styles.cardCopy}><Text numberOfLines={2} style={styles.videoTitle}>{video.title}</Text><Text numberOfLines={1} style={styles.videoMeta}>{category} · {video.creator ?? 'TechShelf'}</Text>{progress && <Text numberOfLines={1} style={styles.lastWatched}>Watched {new Date(progress.lastWatchedAt).toLocaleDateString()}</Text>}</View><Pressable onPress={onMenu} accessibilityRole="button" accessibilityLabel={`More actions for ${video.title}`} hitSlop={8} style={styles.cardMenu}><MoreVertical color="#eff7ff" size={21} /></Pressable></View>
    <Pressable onPress={onToggleSaved} accessibilityRole="button" accessibilityLabel={saved ? `Remove ${video.title} bookmark` : `Save ${video.title}`} style={[styles.bookmarkButton, saved && styles.bookmarkActive]}>{saved ? <BookmarkCheck color="#08d5e8" size={20} fill="#08d5e8" /> : <Bookmark color="#f5f8fc" size={20} />}</Pressable>
  </View>;
}

function PlaylistCard({ playlist, onOpen, onMenu }: { playlist: Playlist; onOpen: () => void; onMenu: () => void }) {
  return <View style={styles.playlistCard}><Pressable onPress={onOpen} accessibilityRole="button" style={styles.playlistOpen}><View style={styles.playlistIcon}><SquarePlay color="#19c8eb" size={23} /></View><View style={{ flex: 1 }}><Text style={styles.playlistName}>{playlist.name}</Text><Text style={styles.sectionSubtitle}>{playlist.videoIds.length} {playlist.videoIds.length === 1 ? 'video' : 'videos'}</Text></View><ChevronDown color="#85a5c0" size={18} /></Pressable><Pressable onPress={onMenu} accessibilityRole="button" accessibilityLabel={`Playlist actions for ${playlist.name}`} style={styles.playlistMore}><MoreVertical color="#dbeafa" size={20} /></Pressable></View>;
}

function EmptyState({ title, message, actionLabel, onAction, icon }: { title: string; message: string; actionLabel?: string; onAction?: () => void; icon?: React.ReactNode }) {
  return <View style={styles.stateCard}>{icon ?? <Bookmark color="#4cc8ee" size={27} />}<Text style={styles.stateTitle}>{title}</Text><Text style={styles.stateMessage}>{message}</Text>{actionLabel && onAction && <Pressable onPress={onAction} accessibilityRole="button" style={styles.stateAction}><Text style={styles.stateActionText}>{actionLabel}</Text></Pressable>}</View>;
}

function MenuAction({ icon, label, onPress, destructive = false }: { icon: React.ReactNode; label: string; onPress: () => void; destructive?: boolean }) {
  return <Pressable onPress={onPress} accessibilityRole="button" style={styles.menuAction}>{icon}<Text style={[styles.menuActionText, destructive && styles.dangerText]}>{label}</Text></Pressable>;
}

function ActionButton({ label, onPress, secondary = false, destructive = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; destructive?: boolean; disabled?: boolean }) {
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={[styles.actionButton, secondary && styles.actionSecondary, destructive && styles.actionDestructive, disabled && { opacity: 0.45 }]}><Text style={[styles.actionLabel, secondary && styles.actionSecondaryLabel]}>{label}</Text></Pressable>;
}

function NavItem({ label, icon, selected = false, onPress }: { label: string; icon: 'home' | 'explore' | 'library' | 'profile'; selected?: boolean; onPress?: () => void }) {
  const color = selected ? '#08d5e8' : '#f2f7fc';
  const Icon = icon === 'home' ? Home : icon === 'explore' ? Compass : icon === 'profile' ? UserRound : SquarePlay;
  return <Pressable onPress={onPress} accessibilityRole={selected ? 'summary' : 'button'} accessibilityLabel={selected ? `${label} selected` : label} style={styles.navItem}><Icon color={color} size={25} /><Text style={[styles.navLabel, selected && styles.navLabelActive]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' },
  content: { flex: 1, alignSelf: 'center', paddingTop: 4 },
  header: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#f4f7fc', fontSize: 20, lineHeight: 26, fontWeight: '700' },
  searchBox: { height: 48, borderRadius: 25, borderWidth: StyleSheet.hairlineWidth, borderColor: '#40566e', backgroundColor: '#0d1d2e', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  searchInput: { flex: 1, minWidth: 0, color: '#f2f6fa', fontSize: 14, lineHeight: 19, outlineStyle: 'none' } as never,
  clearButton: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingVertical: 14, paddingHorizontal: 1, alignItems: 'center' },
  filterScroll: { flexGrow: 0, flexShrink: 0 },
  filterChip: { minHeight: 38, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: '#293d53', backgroundColor: '#0a1828', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  filterChipActive: { borderWidth: 1.5, borderColor: '#08d5e8', backgroundColor: '#061b2a' },
  filterLabel: { color: '#e7eef7', fontSize: 12, lineHeight: 16 },
  filterLabelActive: { color: '#08d5e8', fontWeight: '700' },
  videoScroll: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 2, paddingBottom: 22 },
  videoCard: { minWidth: 0, overflow: 'hidden', borderRadius: 15, borderWidth: StyleSheet.hairlineWidth, borderColor: '#263d55', backgroundColor: '#061727', paddingBottom: 9, position: 'relative' },
  thumbnailButton: { width: '100%', aspectRatio: 1.42, overflow: 'hidden', backgroundColor: '#091b2d' },
  thumbnail: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  thumbnailBadge: { position: 'absolute', left: 7, top: 7, borderRadius: 9, backgroundColor: '#03101dcc', paddingHorizontal: 7, paddingVertical: 4 },
  thumbnailBadgeText: { color: '#7dd4ff', fontSize: 8, lineHeight: 11, fontWeight: '800', letterSpacing: 0.4 },
  durationBadge: { position: 'absolute', right: 6, bottom: 6, borderRadius: 7, backgroundColor: '#020b16d9', paddingHorizontal: 6, paddingVertical: 4 },
  durationText: { color: '#f1f7fc', fontSize: 9, lineHeight: 12 },
  unavailableBadge: { position: 'absolute', bottom: 7, left: 7, right: 7, borderRadius: 7, backgroundColor: '#020b16cc', padding: 5 },
  unavailableText: { color: '#d7e4f2', textAlign: 'center', fontSize: 8, lineHeight: 11 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9, paddingTop: 7 },
  progressTrack: { flex: 1, height: 5, borderRadius: 4, backgroundColor: '#334a61', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: '#08d5e8' },
  progressPercent: { color: '#d9e8f7', fontSize: 9, lineHeight: 12 },
  cardInfo: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingTop: 7 },
  cardCopy: { flex: 1, minWidth: 0 },
  videoTitle: { color: '#f2f6fb', fontSize: 12, lineHeight: 16, fontWeight: '500' },
  videoMeta: { color: '#aebed0', fontSize: 9, lineHeight: 13, marginTop: 3 },
  lastWatched: { color: '#67cce7', fontSize: 8, lineHeight: 11, marginTop: 3 },
  cardMenu: { width: 26, height: 38, alignItems: 'center', justifyContent: 'center' },
  bookmarkButton: { position: 'absolute', top: 7, right: 7, width: 32, height: 32, borderRadius: 17, backgroundColor: '#04111dce', alignItems: 'center', justifyContent: 'center' },
  bookmarkActive: { backgroundColor: '#04111de8' },
  playlistsPane: { flex: 1 },
  playlistDetailPane: { flex: 1, minHeight: 0 },
  playlistHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, paddingVertical: 8 },
  sectionTitle: { color: '#f2f6fb', fontSize: 14, lineHeight: 18, fontWeight: '600' },
  sectionSubtitle: { color: '#97acc1', fontSize: 10, lineHeight: 14, marginTop: 3 },
  createButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 19, paddingHorizontal: 13, backgroundColor: '#078cba' },
  createLabel: { color: '#f3fbff', fontSize: 11, fontWeight: '600' },
  playlistCard: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#24394e' },
  playlistOpen: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 },
  playlistIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#0a2537', alignItems: 'center', justifyContent: 'center' },
  playlistName: { color: '#eef5fc', fontSize: 13, lineHeight: 17, fontWeight: '600' },
  playlistMore: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center' },
  playlistDetailHeader: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 12 },
  smallBack: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  playlistTitle: { flex: 1, color: '#f0f5fb', fontSize: 14, lineHeight: 18, fontWeight: '600' },
  textAction: { color: '#58cef0', fontSize: 10, fontWeight: '600' },
  dangerAction: { color: '#ff8f8f', fontSize: 10, fontWeight: '600' },
  stateCard: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 26 },
  stateTitle: { color: '#f2f6fb', fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  stateMessage: { maxWidth: 330, color: '#aebed0', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  stateAction: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#078cba', paddingHorizontal: 20, marginTop: 6 },
  stateActionText: { color: '#f3fbff', fontSize: 11, lineHeight: 15, fontWeight: '600' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: '#281721' },
  errorText: { flex: 1, color: '#ffc4c4', fontSize: 10, lineHeight: 14 },
  errorDismiss: { color: '#cde9ff', fontSize: 10 },
  bottomNav: { position: 'absolute', left: 15, right: 15, minHeight: 66, borderRadius: 35, borderWidth: StyleSheet.hairlineWidth, borderColor: '#263e55', backgroundColor: '#061727f5', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4 },
  navItem: { minWidth: 54, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navLabel: { color: '#edf3fb', fontSize: 10, lineHeight: 14 },
  navLabelActive: { color: '#08d5e8', fontWeight: '600' },
  modalScrim: { flex: 1, backgroundColor: '#0009', alignItems: 'center', justifyContent: 'flex-end', padding: 12 },
  menuSheet: { width: '100%', maxWidth: 478, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: '#2b4863', backgroundColor: '#081a2a', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18 },
  sheetHandle: { alignSelf: 'center', width: 34, height: 4, borderRadius: 4, backgroundColor: '#5d7083', marginBottom: 12 },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 7 },
  sheetTitle: { flex: 1, color: '#f1f6fc', fontSize: 14, lineHeight: 18, fontWeight: '600' },
  menuAction: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#20364b' },
  menuActionText: { color: '#e7f0f8', fontSize: 12, lineHeight: 16 },
  dangerText: { color: '#ff9c9c' },
  dialogCard: { width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: '#2c4861', backgroundColor: '#081a2a', padding: 18 },
  dialogTitle: { color: '#f2f7fc', fontSize: 16, lineHeight: 21, fontWeight: '700', marginBottom: 8 },
  dialogMessage: { color: '#b9c8d8', fontSize: 11, lineHeight: 17, marginBottom: 12 },
  dialogInput: { minHeight: 46, borderWidth: 1, borderColor: '#314a62', borderRadius: 12, backgroundColor: '#0c1e2e', color: '#eff7ff', paddingHorizontal: 12, fontSize: 13, outlineStyle: 'none' } as never,
  dialogButtons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 14 },
  actionButton: { minHeight: 38, borderRadius: 20, backgroundColor: '#078cba', paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  actionSecondary: { backgroundColor: '#102338', borderWidth: StyleSheet.hairlineWidth, borderColor: '#314a62' },
  actionDestructive: { backgroundColor: '#6c2430' },
  actionLabel: { color: '#f3fbff', fontSize: 10, lineHeight: 14, fontWeight: '600' },
  actionSecondaryLabel: { color: '#d5e2ef' },
  playlistChoice: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#23394e' },
  playlistChoiceText: { color: '#eef5fc', fontSize: 12 },
  playlistCount: { color: '#8ba3ba', fontSize: 10 },
  detailsImage: { width: '100%', aspectRatio: 1.55, borderRadius: 12, marginBottom: 12 },
  detailsMeta: { color: '#96b3ca', fontSize: 10, lineHeight: 15, marginTop: 5 },
  demoPill: { color: '#77d4fa', fontSize: 9, lineHeight: 13, fontWeight: '800', marginTop: 10 },
  playerModalViewport: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009' },
  playerSafe: { flex: 1, backgroundColor: '#020b16', paddingHorizontal: 16 },
  playerHeader: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  playerTitle: { flex: 1, color: '#f2f6fb', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  playerFrame: { flex: 1, maxHeight: 500, minHeight: 190, overflow: 'hidden', borderRadius: 14, backgroundColor: '#000', position: 'relative' },
  playerOverlay: { ...StyleSheet.absoluteFill, backgroundColor: '#03101dcc', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 14 },
  playerOverlayText: { color: '#e6f0f8', fontSize: 13, lineHeight: 19, textAlign: 'center' },
  retryButton: { minHeight: 36, borderRadius: 20, backgroundColor: '#087fad', paddingHorizontal: 18, justifyContent: 'center' },
  retryLabel: { color: '#fff', fontSize: 11, fontWeight: '600' },
  playerControls: { paddingTop: 14, paddingBottom: 20 },
  playerPlay: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', borderRadius: 24, backgroundColor: '#078cba' },
  playerSeek: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 },
  timeLabel: { minWidth: 32, color: '#c1d1df', fontSize: 10, textAlign: 'center' },
  playerNote: { color: '#89a1b7', fontSize: 9, lineHeight: 13, textAlign: 'center', marginTop: 8 },
});
