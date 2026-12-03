import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

export const SAVED_VIDEO_IDS_KEY = 'techshelf:library:saved-video-ids';
export const WATCH_HISTORY_KEY = 'techshelf:library:watch-history';
export const PLAYBACK_PROGRESS_KEY = 'techshelf:library:playback-progress';
export const PLAYLISTS_KEY = 'techshelf:library:playlists';

export type WatchRecord = {
  videoId: string;
  position: number;
  duration: number;
  lastWatchedAt: number;
  completed: boolean;
};

export type Playlist = {
  id: string;
  name: string;
  videoIds: string[];
  createdAt: number;
  updatedAt: number;
};

type LibraryState = {
  savedIds: string[];
  history: WatchRecord[];
  progress: Record<string, WatchRecord>;
  playlists: Playlist[];
  loading: boolean;
  error: string | null;
};

type LibraryContextValue = LibraryState & {
  toggleSaved: (videoId: string) => void;
  removeSaved: (videoId: string) => void;
  recordPlayback: (videoId: string, position: number, duration: number, force?: boolean) => void;
  removeHistory: (videoId: string) => void;
  clearWatchHistory: () => void;
  clearSavedVideos: () => void;
  clearPlaylists: () => void;
  clearLearningData: () => void;
  createPlaylist: (name: string) => string | null;
  renamePlaylist: (playlistId: string, name: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addToPlaylist: (playlistId: string, videoId: string) => void;
  removeFromPlaylist: (playlistId: string, videoId: string) => void;
  clearStorageError: () => void;
};

const initialState: LibraryState = {
  savedIds: [],
  history: [],
  progress: {},
  playlists: [],
  loading: true,
  error: null,
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

function parseStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? [...new Set(value.filter((entry): entry is string => typeof entry === 'string'))]
      : [];
  } catch {
    return [];
  }
}

function parseRecords(raw: string | null): WatchRecord[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is WatchRecord =>
      !!item && typeof item.videoId === 'string' &&
      Number.isFinite(item.position) && Number.isFinite(item.duration) &&
      Number.isFinite(item.lastWatchedAt) && typeof item.completed === 'boolean' &&
      item.position >= 0 && item.duration > 0,
    );
  } catch {
    return [];
  }
}

function parsePlaylists(raw: string | null): Playlist[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is Playlist =>
      !!item && typeof item.id === 'string' && typeof item.name === 'string' &&
      Array.isArray(item.videoIds) && item.videoIds.every((id: unknown) => typeof id === 'string') &&
      Number.isFinite(item.createdAt) && Number.isFinite(item.updatedAt),
    ).map((playlist) => ({ ...playlist, videoIds: [...new Set(playlist.videoIds)] }));
  } catch {
    return [];
  }
}

export function LibraryDataProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState(initialState);
  const stateRef = useRef(state);
  const lastPersistedAt = useRef<Record<string, number>>({});
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([
      SAVED_VIDEO_IDS_KEY,
      WATCH_HISTORY_KEY,
      PLAYBACK_PROGRESS_KEY,
      PLAYLISTS_KEY,
    ]).then((entries) => {
      if (!active) return;
      const stored = new Map(entries);
      const savedIds = parseStringArray(stored.get(SAVED_VIDEO_IDS_KEY) ?? null);
      const history = parseRecords(stored.get(WATCH_HISTORY_KEY) ?? null)
        .sort((left, right) => right.lastWatchedAt - left.lastWatchedAt);
      const progressRecords = parseRecords(stored.get(PLAYBACK_PROGRESS_KEY) ?? null);
      const progress = Object.fromEntries(progressRecords.map((record) => [record.videoId, record]));
      const playlists = parsePlaylists(stored.get(PLAYLISTS_KEY) ?? null);
      const loaded = { savedIds, history, progress, playlists, loading: false, error: null };
      stateRef.current = loaded;
      setState(loaded);
    }).catch(() => {
      if (!active) return;
      const failed = { ...stateRef.current, loading: false, error: 'Saved Library data could not be loaded. Your existing data was left untouched.' };
      stateRef.current = failed;
      setState(failed);
    });
    return () => { active = false; };
  }, []);

  const commit = useCallback((mutate: (current: LibraryState) => LibraryState, keys: string[]) => {
    if (stateRef.current.loading) return;
    const next = mutate(stateRef.current);
    stateRef.current = next;
    setState(next);
    const values: Record<string, string> = {
      [SAVED_VIDEO_IDS_KEY]: JSON.stringify(next.savedIds),
      [WATCH_HISTORY_KEY]: JSON.stringify(next.history),
      [PLAYBACK_PROGRESS_KEY]: JSON.stringify(Object.values(next.progress)),
      [PLAYLISTS_KEY]: JSON.stringify(next.playlists),
    };
    writeQueue.current = writeQueue.current.then(async () => {
      await Promise.all(keys.map((key) => AsyncStorage.setItem(key, values[key])));
    }).catch(() => {
      const failed = { ...stateRef.current, error: 'Library changes could not be saved on this device.' };
      stateRef.current = failed;
      setState(failed);
    });
  }, []);

  const toggleSaved = useCallback((videoId: string) => commit((current) => ({
    ...current,
    savedIds: current.savedIds.includes(videoId)
      ? current.savedIds.filter((id) => id !== videoId)
      : [...current.savedIds, videoId],
    error: null,
  }), [SAVED_VIDEO_IDS_KEY]), [commit]);

  const removeSaved = useCallback((videoId: string) => commit((current) => ({
    ...current, savedIds: current.savedIds.filter((id) => id !== videoId), error: null,
  }), [SAVED_VIDEO_IDS_KEY]), [commit]);

  const recordPlayback = useCallback((videoId: string, position: number, duration: number, force = false) => {
    const now = Date.now();
    if (!videoId || !Number.isFinite(position) || position < 1 || !Number.isFinite(duration) || duration <= 0) return;
    if (!force && now - (lastPersistedAt.current[videoId] ?? 0) < 15_000) return;
    lastPersistedAt.current[videoId] = now;
    const record: WatchRecord = {
      videoId,
      position: Math.min(position, duration),
      duration,
      lastWatchedAt: now,
      completed: position >= duration * 0.95,
    };
    commit((current) => ({
      ...current,
      history: [record, ...current.history.filter((item) => item.videoId !== videoId)]
        .sort((left, right) => right.lastWatchedAt - left.lastWatchedAt),
      progress: { ...current.progress, [videoId]: record },
      error: null,
    }), [WATCH_HISTORY_KEY, PLAYBACK_PROGRESS_KEY]);
  }, [commit]);

  const removeHistory = useCallback((videoId: string) => commit((current) => {
    const history = current.history.filter((item) => item.videoId !== videoId);
    const progress = { ...current.progress };
    delete progress[videoId];
    return { ...current, history, progress, error: null };
  }, [WATCH_HISTORY_KEY, PLAYBACK_PROGRESS_KEY]), [commit]);

  const clearWatchHistory = useCallback(() => commit((current) => ({
    ...current,
    history: [],
    progress: {},
    error: null,
  }), [WATCH_HISTORY_KEY, PLAYBACK_PROGRESS_KEY]), [commit]);

  const clearSavedVideos = useCallback(() => commit((current) => ({
    ...current, savedIds: [], error: null,
  }), [SAVED_VIDEO_IDS_KEY]), [commit]);

  const clearPlaylists = useCallback(() => commit((current) => ({
    ...current, playlists: [], error: null,
  }), [PLAYLISTS_KEY]), [commit]);

  const clearLearningData = useCallback(() => commit((current) => ({
    ...current,
    savedIds: [],
    history: [],
    progress: {},
    playlists: [],
    error: null,
  }), [SAVED_VIDEO_IDS_KEY, WATCH_HISTORY_KEY, PLAYBACK_PROGRESS_KEY, PLAYLISTS_KEY]), [commit]);

  const createPlaylist = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed || stateRef.current.loading) return null;
    const id = `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    commit((current) => ({
      ...current,
      playlists: [{ id, name: trimmed, videoIds: [], createdAt: now, updatedAt: now }, ...current.playlists],
      error: null,
    }), [PLAYLISTS_KEY]);
    return id;
  }, [commit]);

  const renamePlaylist = useCallback((playlistId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    commit((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) => playlist.id === playlistId
        ? { ...playlist, name: trimmed, updatedAt: Date.now() }
        : playlist),
      error: null,
    }), [PLAYLISTS_KEY]);
  }, [commit]);

  const deletePlaylist = useCallback((playlistId: string) => commit((current) => ({
    ...current, playlists: current.playlists.filter((playlist) => playlist.id !== playlistId), error: null,
  }), [PLAYLISTS_KEY]), [commit]);

  const addToPlaylist = useCallback((playlistId: string, videoId: string) => commit((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => playlist.id === playlistId
      ? { ...playlist, videoIds: playlist.videoIds.includes(videoId) ? playlist.videoIds : [...playlist.videoIds, videoId], updatedAt: Date.now() }
      : playlist),
    error: null,
  }), [PLAYLISTS_KEY]), [commit]);

  const removeFromPlaylist = useCallback((playlistId: string, videoId: string) => commit((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => playlist.id === playlistId
      ? { ...playlist, videoIds: playlist.videoIds.filter((id) => id !== videoId), updatedAt: Date.now() }
      : playlist),
    error: null,
  }), [PLAYLISTS_KEY]), [commit]);

  const clearStorageError = useCallback(() => {
    const cleared = { ...stateRef.current, error: null };
    stateRef.current = cleared;
    setState(cleared);
  }, []);

  const value = useMemo<LibraryContextValue>(() => ({
    ...state, toggleSaved, removeSaved, recordPlayback, removeHistory,
    clearWatchHistory, clearSavedVideos, clearPlaylists, clearLearningData,
    createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist, clearStorageError,
  }), [state, toggleSaved, removeSaved, recordPlayback, removeHistory, clearWatchHistory, clearSavedVideos, clearPlaylists, clearLearningData, createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist, clearStorageError]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibraryData() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error('useLibraryData must be used inside LibraryDataProvider');
  return value;
}
