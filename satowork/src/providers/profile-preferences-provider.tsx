import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { learningCategories } from '@/constants/learning-catalog';

export const PROFILE_PREFERENCES_KEY = 'techshelf:profile:preferences';
export const LEARNING_PREFERENCES_KEY = 'techshelf:profile:learning-preferences';
export const PLAYBACK_PREFERENCES_KEY = 'techshelf:profile:playback-preferences';

export type AvatarId = 'person' | 'learner' | 'spark' | 'code';
export type PlaybackSpeed = 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;

export type GuestProfile = {
  displayName: string;
  avatarId: AvatarId;
};

export type PlaybackPreferences = {
  defaultPlaybackSpeed: PlaybackSpeed;
  rememberPlaybackPosition: boolean;
};

type ProfilePreferencesContextValue = {
  profile: GuestProfile;
  learningPreferences: string[];
  playbackPreferences: PlaybackPreferences;
  loading: boolean;
  error: string | null;
  saveProfile: (profile: GuestProfile) => void;
  saveLearningPreferences: (categoryIds: string[]) => void;
  savePlaybackPreferences: (preferences: PlaybackPreferences) => void;
  resetProfile: () => void;
  resetLearningPreferences: () => void;
  resetPlaybackPreferences: () => void;
  clearError: () => void;
};

export const DEFAULT_GUEST_PROFILE: GuestProfile = {
  displayName: 'Guest Learner',
  avatarId: 'person',
};

export const DEFAULT_PLAYBACK_PREFERENCES: PlaybackPreferences = {
  defaultPlaybackSpeed: 1,
  rememberPlaybackPosition: true,
};

const allowedAvatars: AvatarId[] = ['person', 'learner', 'spark', 'code'];
const allowedSpeeds: PlaybackSpeed[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ProfilePreferencesContext = createContext<ProfilePreferencesContextValue | null>(null);

function parseProfile(raw: string | null): GuestProfile {
  if (!raw) return DEFAULT_GUEST_PROFILE;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return DEFAULT_GUEST_PROFILE;
    const candidate = value as Partial<GuestProfile>;
    const displayName = typeof candidate.displayName === 'string'
      ? candidate.displayName.trim().slice(0, 32)
      : '';
    return {
      displayName: displayName || DEFAULT_GUEST_PROFILE.displayName,
      avatarId: allowedAvatars.includes(candidate.avatarId as AvatarId)
        ? candidate.avatarId as AvatarId
        : DEFAULT_GUEST_PROFILE.avatarId,
    };
  } catch {
    return DEFAULT_GUEST_PROFILE;
  }
}

function parseLearningPreferences(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const validIds = new Set(learningCategories.map((category) => category.id));
    return [...new Set(value.filter((id): id is string => typeof id === 'string' && validIds.has(id)))];
  } catch {
    return [];
  }
}

function parsePlaybackPreferences(raw: string | null): PlaybackPreferences {
  if (!raw) return DEFAULT_PLAYBACK_PREFERENCES;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return DEFAULT_PLAYBACK_PREFERENCES;
    const candidate = value as Partial<PlaybackPreferences>;
    return {
      defaultPlaybackSpeed: allowedSpeeds.includes(candidate.defaultPlaybackSpeed as PlaybackSpeed)
        ? candidate.defaultPlaybackSpeed as PlaybackSpeed
        : 1,
      rememberPlaybackPosition: typeof candidate.rememberPlaybackPosition === 'boolean'
        ? candidate.rememberPlaybackPosition
        : true,
    };
  } catch {
    return DEFAULT_PLAYBACK_PREFERENCES;
  }
}

export function ProfilePreferencesProvider({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState(DEFAULT_GUEST_PROFILE);
  const [learningPreferences, setLearningPreferences] = useState<string[]>([]);
  const [playbackPreferences, setPlaybackPreferences] = useState(DEFAULT_PLAYBACK_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([
      PROFILE_PREFERENCES_KEY,
      LEARNING_PREFERENCES_KEY,
      PLAYBACK_PREFERENCES_KEY,
    ]).then((entries) => {
      if (!active) return;
      const stored = new Map(entries);
      setProfile(parseProfile(stored.get(PROFILE_PREFERENCES_KEY) ?? null));
      setLearningPreferences(parseLearningPreferences(stored.get(LEARNING_PREFERENCES_KEY) ?? null));
      setPlaybackPreferences(parsePlaybackPreferences(stored.get(PLAYBACK_PREFERENCES_KEY) ?? null));
      loaded.current = true;
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      loaded.current = true;
      setLoading(false);
      setError('Profile preferences could not be loaded. Existing saved activity was left untouched.');
    });
    return () => { active = false; };
  }, []);

  const persist = useCallback((key: string, value: unknown) => {
    if (!loaded.current) return;
    writeQueue.current = writeQueue.current
      .then(() => AsyncStorage.setItem(key, JSON.stringify(value)))
      .catch(() => setError('A profile preference could not be saved on this device.'));
  }, []);

  const saveProfile = useCallback((next: GuestProfile) => {
    const displayName = next.displayName.trim().slice(0, 32);
    if (!displayName || !allowedAvatars.includes(next.avatarId)) return;
    const safeProfile = { displayName, avatarId: next.avatarId };
    setProfile(safeProfile);
    setError(null);
    persist(PROFILE_PREFERENCES_KEY, safeProfile);
  }, [persist]);

  const saveLearningPreferences = useCallback((next: string[]) => {
    const validIds = new Set(learningCategories.map((category) => category.id));
    const safeIds = [...new Set(next.filter((id) => validIds.has(id)))];
    setLearningPreferences(safeIds);
    setError(null);
    persist(LEARNING_PREFERENCES_KEY, safeIds);
  }, [persist]);

  const savePlaybackPreferences = useCallback((next: PlaybackPreferences) => {
    const safePreferences: PlaybackPreferences = {
      defaultPlaybackSpeed: allowedSpeeds.includes(next.defaultPlaybackSpeed) ? next.defaultPlaybackSpeed : 1,
      rememberPlaybackPosition: Boolean(next.rememberPlaybackPosition),
    };
    setPlaybackPreferences(safePreferences);
    setError(null);
    persist(PLAYBACK_PREFERENCES_KEY, safePreferences);
  }, [persist]);

  const resetProfile = useCallback(() => saveProfile(DEFAULT_GUEST_PROFILE), [saveProfile]);
  const resetLearningPreferences = useCallback(() => saveLearningPreferences([]), [saveLearningPreferences]);
  const resetPlaybackPreferences = useCallback(
    () => savePlaybackPreferences(DEFAULT_PLAYBACK_PREFERENCES),
    [savePlaybackPreferences],
  );
  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<ProfilePreferencesContextValue>(() => ({
    profile,
    learningPreferences,
    playbackPreferences,
    loading,
    error,
    saveProfile,
    saveLearningPreferences,
    savePlaybackPreferences,
    resetProfile,
    resetLearningPreferences,
    resetPlaybackPreferences,
    clearError,
  }), [profile, learningPreferences, playbackPreferences, loading, error, saveProfile,
    saveLearningPreferences, savePlaybackPreferences, resetProfile, resetLearningPreferences,
    resetPlaybackPreferences, clearError]);

  return <ProfilePreferencesContext.Provider value={value}>{children}</ProfilePreferencesContext.Provider>;
}

export function useProfilePreferences() {
  const value = useContext(ProfilePreferencesContext);
  if (!value) throw new Error('useProfilePreferences must be used inside ProfilePreferencesProvider');
  return value;
}
