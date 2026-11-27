import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@clerk/expo';
import Slider from '@react-native-community/slider';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { ArrowLeft, Maximize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeBack } from '../hooks/use-safe-back';

// Expo Video exposes an imperative player by design; its properties are changed only in UI handlers.
/* eslint-disable react-hooks/immutability */

// MDN's interactive-examples repository publishes this clip under CC0-1.0.
const TEST_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const HISTORY_KEY_PREFIX = 'techshelf:video-test:history:';

type PlaybackRecord = { position: number; duration: number; updatedAt: number };

const formatTime = (seconds: number) => {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, '0')}`;
};

function PlayerExperience({ accountId }: { accountId: string }) {
  const { width } = useWindowDimensions();
  const safeBack = useSafeBack('/');
  const player = useVideoPlayer(TEST_VIDEO_URL, (videoPlayer) => {
    videoPlayer.loop = false;
    videoPlayer.timeUpdateEventInterval = 5;
  });
  const videoView = useRef<VideoView>(null);
  const statusEvent = useEvent(player, 'statusChange', { status: player.status });
  const timeEvent = useEvent(player, 'timeUpdate', { currentTime: 0, bufferedPosition: 0, currentLiveTimestamp: null, currentOffsetFromLive: null });
  const playingEvent = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const status = statusEvent?.status ?? player.status;
  const error = statusEvent?.error;
  const position = timeEvent?.currentTime ?? player.currentTime;
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const isPlaying = playingEvent?.isPlaying ?? player.playing;
  const historyKey = `${HISTORY_KEY_PREFIX}${accountId}`;
  const [savedRecord, setSavedRecord] = useState<PlaybackRecord | null>(null);
  const [volume, setVolume] = useState(1);
  const [playbackRateIndex, setPlaybackRateIndex] = useState(1);
  const [notice, setNotice] = useState('');
  const isWide = width >= 760;

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(historyKey).then((stored) => {
      if (!stored || !isMounted) return;
      const parsed = JSON.parse(stored) as PlaybackRecord;
      if (Number.isFinite(parsed.position) && parsed.position > 0 && isMounted) setSavedRecord(parsed);
    }).catch(() => {
      if (isMounted) setNotice('Saved playback data could not be read on this device.');
    });
    return () => { isMounted = false; };
  }, [historyKey]);

  useEffect(() => {
    const subscription = player.addListener('timeUpdate', ({ currentTime }) => {
      const currentDuration = player.duration;
      if (currentTime < 2 || !Number.isFinite(currentDuration) || currentDuration <= 0) return;
      const record = { position: currentTime, duration: currentDuration, updatedAt: Date.now() };
      setSavedRecord(record);
      AsyncStorage.setItem(historyKey, JSON.stringify(record)).catch(() => setNotice('Playback works, but progress could not be saved on this device.'));
    });
    return () => subscription.remove();
  }, [historyKey, player]);

  const togglePlayback = useCallback(() => {
    if (player.playing) player.pause();
    else player.play();
  }, [player]);

  const seek = useCallback((delta: number) => {
    if (duration <= 0) return;
    player.currentTime = Math.max(0, Math.min(duration, player.currentTime + delta));
  }, [duration, player]);

  const resume = () => {
    if (savedRecord && duration > 0) player.currentTime = Math.min(savedRecord.position, duration - 1);
    player.play();
  };

  const restart = () => {
    player.currentTime = 0;
    player.play();
  };

  const retry = () => {
    setNotice('');
    player.replace(TEST_VIDEO_URL);
  };

  const clearProgress = async () => {
    try {
      player.pause();
      player.currentTime = 0;
      await AsyncStorage.removeItem(historyKey);
      setSavedRecord(null);
      setNotice('This device’s saved demo progress was cleared.');
    } catch {
      setNotice('Could not clear saved progress from this device.');
    }
  };

  const toggleMute = () => {
    if (player.muted) {
      player.muted = false;
      player.volume = volume || 1;
    } else {
      setVolume(player.volume || 1);
      player.muted = true;
    }
  };

  const changePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const nextIndex = (playbackRateIndex + 1) % rates.length;
    setPlaybackRateIndex(nextIndex);
    player.playbackRate = rates[nextIndex];
  };

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={safeBack} style={styles.back}>
          <ArrowLeft size={20} color="#f2f7fc" />
        </Pressable>
        <View><Text style={styles.eyebrow}>PLAYER FOUNDATION</Text><Text style={styles.title}>Video playback</Text></View>
      </View>

      <View style={[styles.content, isWide && styles.contentWide]}>
        <View style={[styles.playerColumn, isWide && styles.playerColumnWide]}>
          <View style={styles.playerFrame}>
            <VideoView ref={videoView} player={player} style={styles.video} nativeControls={false} fullscreenOptions={{ enable: true }} contentFit="contain" accessibilityLabel="Flower CC0 test video" />
            {status === 'loading' && <View style={styles.loadingOverlay} pointerEvents="none"><Text style={styles.loadingText}>Loading video…</Text></View>}
          </View>
          <View style={styles.controls}>
            <View style={styles.seekRow}>
              <Text style={styles.time}>{formatTime(position)}</Text>
              <Slider
                accessibilityLabel="Video position"
                style={styles.slider}
                minimumValue={0}
                maximumValue={Math.max(duration, 1)}
                value={Math.min(position, duration || 0)}
                minimumTrackTintColor="#35aef0"
                maximumTrackTintColor="#30465b"
                thumbTintColor="#f3f8fc"
                disabled={duration <= 0}
                onSlidingComplete={(value) => { player.currentTime = value; }}
              />
              <Text style={styles.time}>{formatTime(duration)}</Text>
            </View>
            <View style={styles.actionRow}>
              <Pressable onPress={toggleMute} accessibilityRole="button" accessibilityLabel={player.muted ? 'Unmute' : 'Mute'} style={styles.iconButton}>
                {player.muted ? <VolumeX size={19} color="#dbe8f3" /> : <Volume2 size={19} color="#dbe8f3" />}
              </Pressable>
              <View style={styles.centerActions}>
                <Pressable onPress={() => seek(-10)} accessibilityRole="button" accessibilityLabel="Back 10 seconds" style={styles.iconButton}><RotateCcw size={20} color="#dbe8f3" /></Pressable>
                <Pressable onPress={togglePlayback} accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause video' : 'Play video'} style={styles.playButton}>
                  {isPlaying ? <Pause size={21} color="#061321" fill="#061321" /> : <Play size={21} color="#061321" fill="#061321" />}
                </Pressable>
                <Pressable onPress={() => seek(10)} accessibilityRole="button" accessibilityLabel="Forward 10 seconds" style={styles.iconButton}><RotateCw size={20} color="#dbe8f3" /></Pressable>
              </View>
              <Pressable onPress={() => void videoView.current?.enterFullscreen()} accessibilityRole="button" accessibilityLabel="Enter fullscreen" style={styles.iconButton}>
                <Maximize size={18} color="#dbe8f3" />
              </Pressable>
            </View>
            <View style={styles.extraControls}>
              <Text style={styles.controlLabel}>Volume</Text>
              <Slider
                accessibilityLabel="Volume"
                style={styles.volumeSlider}
                minimumValue={0}
                maximumValue={1}
                value={player.muted ? 0 : player.volume}
                minimumTrackTintColor="#35aef0"
                maximumTrackTintColor="#30465b"
                thumbTintColor="#f3f8fc"
                onValueChange={(value) => { setVolume(value); player.volume = value; if (value > 0) player.muted = false; }}
              />
              <Pressable onPress={changePlaybackRate} accessibilityRole="button" accessibilityLabel={`Playback speed ${player.playbackRate} times`} style={styles.speedButton}>
                <Text style={styles.speedText}>{player.playbackRate}×</Text>
              </Pressable>
            </View>
            {error && <View style={styles.errorBox}><Text style={styles.errorText}>Playback failed: {error.message}</Text><Pressable onPress={retry} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable></View>}
          </View>
        </View>

        <View style={[styles.details, isWide && styles.detailsWide]}>
          <Text style={styles.demoBadge}>CC0 SAMPLE · TEST ONLY</Text>
          <Text style={styles.videoTitle}>Flower sample</Text>
          <Text style={styles.copy}>This short public-domain video checks that playback and player controls work. It is not a TechShelf course or a licensed catalogue video.</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, status === 'readyToPlay' && styles.statusReady, !!error && styles.statusError]} />
            <Text style={styles.statusText}>{error ? 'Could not play the sample. Check your connection and retry.' : status === 'readyToPlay' ? 'Ready to play' : status === 'loading' ? 'Connecting to the sample…' : `Player status: ${status}`}</Text>
          </View>
          {savedRecord && <View style={styles.resumeCard}>
            <Text style={styles.resumeTitle}>Continue this demo</Text>
            <Text style={styles.resumeCopy}>Saved on this device at {formatTime(savedRecord.position)} of {formatTime(savedRecord.duration)}.</Text>
            <View style={styles.resumeActions}>
              <Pressable onPress={resume} style={styles.resumeButton}><Text style={styles.resumeButtonText}>Resume</Text></Pressable>
              <Pressable onPress={restart} style={styles.restartButton}><Text style={styles.restartText}>Start over</Text></Pressable>
            </View>
            <Pressable onPress={() => void clearProgress()} accessibilityRole="button"><Text style={styles.clearText}>Clear saved progress</Text></Pressable>
          </View>}
          <Text style={styles.localNote}>Progress is stored locally on this device, scoped to the signed-in Clerk account when available. It does not sync to a cloud account.</Text>
          {!!notice && <Text style={styles.notice}>{notice}</Text>}
          <View style={styles.sourceCard}>
            <Text style={styles.sourceTitle}>Sample source and license</Text>
            <Text style={styles.attribution}>“flower.mp4” from MDN Web Docs interactive examples, released under CC0 1.0 Universal.</Text>
            <Text style={styles.sourceUrl}>interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4</Text>
          </View>
          <Text style={styles.limitNote}>Licensed TechShelf playback still needs catalogue video URLs and access authorization from the content backend.</Text>
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const clerkIsConfigured = Boolean(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim());

export default function VideoPlayerTestScreen() {
  if (clerkIsConfigured) {
    return <SignedInPlayerExperience />;
  }
  return <PlayerExperience accountId="guest" />;
}

function SignedInPlayerExperience() {
  const { userId } = useAuth();
  const accountId = userId ?? 'signed-out';
  return <PlayerExperience key={accountId} accountId={accountId} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#020b16' },
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  header: { width: '100%', maxWidth: 1120, alignSelf: 'center', minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0b1725', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: '#39b4f5', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { marginTop: 3, color: '#f4f7fb', fontSize: 21, fontWeight: '700' },
  content: { width: '100%', maxWidth: 1120, alignSelf: 'center', marginTop: 24, gap: 22 },
  contentWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  playerColumn: { width: '100%' },
  playerColumnWide: { flex: 1.7, minWidth: 0 },
  playerFrame: { width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', borderRadius: 16, backgroundColor: '#000', borderWidth: 1, borderColor: '#1a3046' },
  video: { width: '100%', height: '100%' },
  loadingOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0008' },
  loadingText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  controls: { marginTop: 9, paddingHorizontal: 6 },
  seekRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { color: '#aab8c8', fontSize: 11, fontVariant: ['tabular-nums'], minWidth: 32, textAlign: 'center' },
  slider: { flex: 1, height: 34 },
  extraControls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  controlLabel: { color: '#8ea2b5', fontSize: 10 },
  volumeSlider: { width: 112, height: 30 },
  speedButton: { minWidth: 42, height: 30, borderRadius: 7, backgroundColor: '#122537', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  speedText: { color: '#dbe8f3', fontSize: 11, fontWeight: '700' },
  actionRow: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  centerActions: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  iconButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#59c2ff', alignItems: 'center', justifyContent: 'center' },
  errorBox: { marginTop: 10, padding: 12, borderRadius: 10, backgroundColor: '#301920', gap: 8 },
  errorText: { color: '#ffc1c5', fontSize: 13, lineHeight: 19 },
  retryButton: { alignSelf: 'flex-start', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 7, backgroundColor: '#51252d' },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  details: { minWidth: 0 },
  detailsWide: { flex: 1, minWidth: 240 },
  demoBadge: { color: '#48b7ff', fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  videoTitle: { color: '#f4f7fb', fontSize: 23, fontWeight: '700', marginTop: 10 },
  copy: { color: '#aab8c8', fontSize: 14, lineHeight: 22, marginTop: 9 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#f2bd59' },
  statusReady: { backgroundColor: '#4ac995' },
  statusError: { backgroundColor: '#ff777f' },
  statusText: { flexShrink: 1, color: '#c8d5e2', fontSize: 13, lineHeight: 19 },
  resumeCard: { marginTop: 20, padding: 14, borderRadius: 12, backgroundColor: '#0a1b2a', borderWidth: 1, borderColor: '#20394f' },
  resumeTitle: { color: '#f4f7fb', fontWeight: '700', fontSize: 14 },
  resumeCopy: { color: '#9eafc0', fontSize: 12, marginTop: 5 },
  resumeActions: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 9 },
  resumeButton: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#35aef0' },
  resumeButtonText: { color: '#041421', fontSize: 12, fontWeight: '800' },
  restartButton: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 8, backgroundColor: '#1b3042' },
  restartText: { color: '#dbe8f3', fontSize: 12, fontWeight: '700' },
  clearText: { color: '#92a6b9', fontSize: 11, paddingVertical: 4 },
  localNote: { color: '#768ba0', fontSize: 11, lineHeight: 17, marginTop: 13 },
  notice: { color: '#f1c475', fontSize: 12, lineHeight: 18, marginTop: 10 },
  sourceCard: { marginTop: 18, padding: 13, borderRadius: 10, backgroundColor: '#081725' },
  sourceTitle: { color: '#d9e5ef', fontSize: 12, fontWeight: '700' },
  attribution: { color: '#8094a8', fontSize: 11, lineHeight: 17, marginTop: 6 },
  sourceUrl: { color: '#65baf0', fontSize: 10, lineHeight: 16, marginTop: 5 },
  limitNote: { color: '#90a1b2', fontSize: 11, lineHeight: 17, marginTop: 14 },
});
