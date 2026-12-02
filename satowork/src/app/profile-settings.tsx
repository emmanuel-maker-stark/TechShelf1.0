import { router, useLocalSearchParams } from 'expo-router';
import {
  Archive, ArrowLeft, Bell, BookOpen, Check, ChevronRight, CircleHelp, Code2, Database, ExternalLink,
  GraduationCap, Info, PlayCircle, RotateCcw, ShieldCheck, SlidersHorizontal,
  Sparkles, UserRound, X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfileBottomNav } from '@/components/profile-bottom-nav';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { learningCategories } from '@/constants/learning-catalog';
import { useSafeBack } from '@/hooks/use-safe-back';
import { useLibraryData } from '@/providers/library-data-provider';
import { useNotifications } from '@/providers/notification-provider';
import {
  DEFAULT_GUEST_PROFILE,
  type AvatarId, type GuestProfile, type PlaybackSpeed,
  useProfilePreferences,
} from '@/providers/profile-preferences-provider';

const officialSite = 'https://techshelf1.vercel.app/';
const externalPages = {
  'privacy-policy': `${officialSite}privacy`,
  terms: `${officialSite}terms`,
} as const;

type Section = 'edit' | 'preferences' | 'playback' | 'notifications' | 'privacy' | 'storage' | 'help' | 'privacy-policy' | 'terms' | 'about' | 'settings';
type ConfirmState = { title: string; message: string; label: string; action: () => void } | null;
type AvatarChoice = { id: AvatarId; label: string; icon: typeof UserRound };

const avatarChoices: AvatarChoice[] = [
  { id: 'person', label: 'Classic', icon: UserRound },
  { id: 'learner', label: 'Learner', icon: GraduationCap },
  { id: 'spark', label: 'Curious', icon: Sparkles },
  { id: 'code', label: 'Builder', icon: Code2 },
];
const playbackSpeeds: PlaybackSpeed[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const sectionTitles: Record<Section, string> = {
  edit: 'Edit Profile',
  preferences: 'Learning Preferences',
  playback: 'Playback Settings',
  notifications: 'Notifications',
  privacy: 'Privacy & Data',
  storage: 'Storage Management',
  help: 'Help & Support',
  'privacy-policy': 'Privacy Policy',
  terms: 'Terms & Conditions',
  about: 'About TechShelf',
  settings: 'Settings',
};

export default function ProfileSettingsScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const section = (params.section && params.section in sectionTitles ? params.section : 'settings') as Section;
  const safeBack = useSafeBack('/profile');
  const { width, height } = useWindowDimensions();
  const frameWidth = Platform.OS === 'web' ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT) : width;
  const contentWidth = Math.max(0, frameWidth - 32);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [notice, setNotice] = useState('');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.screen, { width: contentWidth }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Profile" onPress={safeBack} style={styles.headerBack}>
            <ArrowLeft color="#f2f6fc" size={23} />
          </Pressable>
          <Text numberOfLines={1} style={styles.headerTitle}>{sectionTitles[section]}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: 16 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {!!notice && <Text accessibilityRole="alert" style={styles.successNote}>{notice}</Text>}
          {section === 'settings' && <SettingsIndex onOpen={(value) => router.push({ pathname: '/profile-settings', params: { section: value } })} />}
          {section === 'edit' && <EditProfile onSaved={() => setNotice('Your guest profile was saved on this device.')} onReset={() => setNotice('Default guest identity restored. Save to keep it.')} />}
          {section === 'preferences' && <LearningPreferences onSaved={() => setNotice('Learning preferences saved on this device.')} onConfirm={setConfirm} />}
          {section === 'playback' && <PlaybackSettings onSaved={() => setNotice('Playback settings saved on this device.')} onConfirm={setConfirm} />}
          {section === 'notifications' && <NotificationSettings />}
          {section === 'privacy' && <PrivacyData onConfirm={setConfirm} />}
          {section === 'storage' && <StorageManagement onOpenPrivacy={() => router.push({ pathname: '/profile-settings', params: { section: 'privacy' } })} />}
          {section === 'help' && <HelpSupport />}
          {section === 'privacy-policy' && <ExternalPolicy section="privacy-policy" onError={setNotice} />}
          {section === 'terms' && <ExternalPolicy section="terms" onError={setNotice} />}
          {section === 'about' && <AboutTechShelf onError={setNotice} />}
        </ScrollView>

        <ProfileBottomNav />
        <ConfirmationDialog confirm={confirm} onCancel={() => setConfirm(null)} onConfirm={() => { confirm?.action(); setConfirm(null); }} />
      </View>
    </SafeAreaView>
  );
}

function SettingsIndex({ onOpen }: { onOpen: (section: Section) => void }) {
  const groups: { title: string; items: { label: string; section: Section; icon: typeof Bell }[] }[] = [
    { title: 'Personal Settings', items: [
      { label: 'Edit Profile', section: 'edit', icon: UserRound },
      { label: 'Notifications', section: 'notifications', icon: Bell },
      { label: 'Learning Preferences', section: 'preferences', icon: SlidersHorizontal },
      { label: 'Playback Settings', section: 'playback', icon: PlayCircle },
      { label: 'Privacy & Data', section: 'privacy', icon: ShieldCheck },
      { label: 'Storage Management', section: 'storage', icon: Archive },
    ] },
    { title: 'Support & Information', items: [
      { label: 'Help & Support', section: 'help', icon: CircleHelp },
      { label: 'Privacy Policy', section: 'privacy-policy', icon: ShieldCheck },
      { label: 'Terms & Conditions', section: 'terms', icon: BookOpen },
      { label: 'About TechShelf', section: 'about', icon: Info },
    ] },
  ];
  return <>
    <InfoCard title="Guest profile settings" text="Profile details and preferences stay on this device. No account is required." />
    {groups.map((group) => <View key={group.title} style={styles.group}>
      <Text style={styles.groupTitle}>{group.title}</Text>
      <View style={styles.card}>{group.items.map(({ label, section, icon: Icon }, index) => <Pressable key={section} accessibilityRole="button" onPress={() => onOpen(section)} style={[styles.row, index < group.items.length - 1 && styles.rowDivider]}>
        <Icon color="#08d5e8" size={20} /><Text style={styles.rowLabel}>{label}</Text><ChevronRight color="#08d5e8" size={19} />
      </Pressable>)}</View>
    </View>)}
  </>;
}

function EditProfile({ onSaved, onReset }: { onSaved: () => void; onReset: () => void }) {
  const preferences = useProfilePreferences();
  if (preferences.loading) return <EmptyCard text="Loading your guest profile…" />;
  return <EditProfileForm
    key={`${preferences.profile.displayName}:${preferences.profile.avatarId}`}
    profile={preferences.profile}
    saveProfile={preferences.saveProfile}
    onSaved={onSaved}
    onReset={onReset}
  />;
}

function EditProfileForm({
  profile,
  saveProfile,
  onSaved,
  onReset,
}: {
  profile: GuestProfile;
  saveProfile: (profile: GuestProfile) => void;
  onSaved: () => void;
  onReset: () => void;
}) {
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftAvatar, setDraftAvatar] = useState<AvatarId>(profile.avatarId);
  const [error, setError] = useState('');

  const trimmedName = draftName.trim();
  const PreviewIcon = avatarChoices.find((choice) => choice.id === draftAvatar)?.icon ?? UserRound;
  const save = () => {
    if (!trimmedName) {
      setError('Enter a name with at least one non-space character.');
      return;
    }
    if (trimmedName.length > 32) {
      setError('Keep your display name to 32 characters or fewer.');
      return;
    }
    saveProfile({ displayName: trimmedName, avatarId: draftAvatar });
    setError('');
    onSaved();
  };

  return <>
    <View style={styles.previewCard}>
      <View style={styles.previewAvatar}><PreviewIcon color="#08d5e8" size={32} strokeWidth={1.6} /></View>
      <Text numberOfLines={1} style={styles.previewName}>{trimmedName || 'Guest Learner'}</Text>
      <Text style={styles.secondary}>Your personal learning space</Text>
    </View>
    <SectionTitle title="Display name" />
    <TextInput
      accessibilityLabel="Profile display name"
      value={draftName}
      onChangeText={(value) => { setDraftName(value.slice(0, 32)); setError(''); }}
      placeholder="Guest Learner"
      placeholderTextColor="#8298ad"
      maxLength={32}
      autoCapitalize="words"
      returnKeyType="done"
      style={styles.input}
    />
    <Text style={styles.helper}>Up to 32 characters. No email or password is needed.</Text>
    <SectionTitle title="Choose an avatar" />
    <View style={styles.avatarChoices}>
      {avatarChoices.map(({ id, label, icon: Icon }) => {
        const active = draftAvatar === id;
        return <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${label} avatar`} accessibilityState={{ selected: active }} onPress={() => setDraftAvatar(id)} style={[styles.avatarChoice, active && styles.avatarChoiceActive]}>
          <Icon color={active ? '#08d5e8' : '#c8d7e5'} size={25} />
          <Text style={[styles.avatarLabel, active && styles.cyanText]}>{label}</Text>
          {active && <Check color="#08d5e8" size={14} />}
        </Pressable>;
      })}
    </View>
    {!!error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
    <View style={styles.actions}>
      <ActionButton label="Cancel" secondary onPress={() => router.replace('/profile')} />
      <ActionButton label="Save Profile" onPress={save} disabled={!trimmedName} />
    </View>
    <Pressable accessibilityRole="button" onPress={() => { setDraftName(DEFAULT_GUEST_PROFILE.displayName); setDraftAvatar(DEFAULT_GUEST_PROFILE.avatarId); setError(''); onReset(); }} style={styles.inlineAction}>
      <RotateCcw color="#93a8bd" size={15} /><Text style={styles.inlineActionText}>Restore default identity</Text>
    </Pressable>
  </>;
}

function LearningPreferences({ onSaved, onConfirm }: { onSaved: () => void; onConfirm: (value: ConfirmState) => void }) {
  const preferences = useProfilePreferences();
  if (preferences.loading) return <EmptyCard text="Loading learning preferences…" />;
  return <LearningPreferencesForm
    key={preferences.learningPreferences.join('|')}
    selectedIds={preferences.learningPreferences}
    savePreferences={preferences.saveLearningPreferences}
    resetPreferences={preferences.resetLearningPreferences}
    onSaved={onSaved}
    onConfirm={onConfirm}
  />;
}

function LearningPreferencesForm({
  selectedIds,
  savePreferences,
  resetPreferences,
  onSaved,
  onConfirm,
}: {
  selectedIds: string[];
  savePreferences: (ids: string[]) => void;
  resetPreferences: () => void;
  onSaved: () => void;
  onConfirm: (value: ConfirmState) => void;
}) {
  const [selected, setSelected] = useState<string[]>(selectedIds);

  const toggle = (id: string) => setSelected((current) => current.includes(id)
    ? current.filter((entry) => entry !== id)
    : [...current, id]);

  return <>
    <InfoCard title="Choose topics you want to learn" text="Select any of TechShelf’s existing technology categories. These interests are saved locally for future recommendations; they do not change the current Home or Explore catalog." />
    <View style={styles.categoryList}>
      {learningCategories.map((category) => {
        const active = selected.includes(category.id);
        return <Pressable key={category.id} accessibilityRole="checkbox" accessibilityState={{ checked: active }} onPress={() => toggle(category.id)} style={[styles.categoryChoice, active && styles.categoryChoiceActive]}>
          <View style={[styles.checkbox, active && styles.checkboxActive]}>{active && <Check color="#00141c" size={13} strokeWidth={3} />}</View>
          <View style={styles.flexCopy}><Text style={styles.categoryLabel}>{category.label}</Text><Text style={styles.categoryDescription}>{category.description}</Text></View>
        </Pressable>;
      })}
    </View>
    <Text style={styles.helper}>{selected.length} topic{selected.length === 1 ? '' : 's'} selected</Text>
    <View style={styles.actions}>
      <ActionButton label="Reset Preferences" secondary onPress={() => onConfirm({
        title: 'Reset learning preferences?',
        message: 'This clears only your selected topic interests. Your profile, saved videos, playlists, watch history, and playback settings remain unchanged.',
        label: 'Reset',
        action: resetPreferences,
      })} />
      <ActionButton label="Save Preferences" onPress={() => { savePreferences(selected); onSaved(); }} />
    </View>
  </>;
}

function PlaybackSettings({ onSaved, onConfirm }: { onSaved: () => void; onConfirm: (value: ConfirmState) => void }) {
  const preferences = useProfilePreferences();
  if (preferences.loading) return <EmptyCard text="Loading playback preferences…" />;
  return <PlaybackSettingsForm
    key={`${preferences.playbackPreferences.defaultPlaybackSpeed}:${preferences.playbackPreferences.rememberPlaybackPosition}`}
    defaultPreferences={preferences.playbackPreferences}
    savePreferences={preferences.savePlaybackPreferences}
    resetPreferences={preferences.resetPlaybackPreferences}
    onSaved={onSaved}
    onConfirm={onConfirm}
  />;
}

function PlaybackSettingsForm({
  defaultPreferences,
  savePreferences,
  resetPreferences,
  onSaved,
  onConfirm,
}: {
  defaultPreferences: { defaultPlaybackSpeed: PlaybackSpeed; rememberPlaybackPosition: boolean };
  savePreferences: (value: { defaultPlaybackSpeed: PlaybackSpeed; rememberPlaybackPosition: boolean }) => void;
  resetPreferences: () => void;
  onSaved: () => void;
  onConfirm: (value: ConfirmState) => void;
}) {
  const [speed, setSpeed] = useState<PlaybackSpeed>(defaultPreferences.defaultPlaybackSpeed);
  const [remember, setRemember] = useState(defaultPreferences.rememberPlaybackPosition);

  return <>
    <InfoCard title="Default playback speed" text="Choose the starting speed for Explore and Library video players. You can still change speed in the player. Videos remain paused until you press Play." />
    <View style={styles.speedGrid}>
      {playbackSpeeds.map((value) => {
        const active = speed === value;
        return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setSpeed(value)} style={[styles.speedChoice, active && styles.speedChoiceActive]}>
          <Text style={[styles.speedLabel, active && styles.cyanText]}>{value === 1 ? '1× Normal' : `${value}×`}</Text>
        </Pressable>;
      })}
    </View>
    <ToggleRow title="Remember playback position" detail="Resume from your saved position when you reopen a video." value={remember} onChange={setRemember} />
    <Text style={styles.helper}>Turning this off keeps Watch History and progress records, but video playback starts from the beginning.</Text>
    <View style={styles.actions}>
      <ActionButton label="Restore Defaults" secondary onPress={() => onConfirm({
        title: 'Restore playback defaults?',
        message: 'Default speed returns to 1× and playback-position resume is enabled. Existing watch history and saved progress are not deleted.',
        label: 'Restore',
        action: resetPreferences,
      })} />
      <ActionButton label="Save Settings" onPress={() => { savePreferences({ defaultPlaybackSpeed: speed, rememberPlaybackPosition: remember }); onSaved(); }} />
    </View>
  </>;
}

function NotificationSettings() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();
  return <>
    <InfoCard title="On-device notification inbox" text="TechShelf can show local in-app notices. It does not currently send push notifications, background alerts, or learning reminders." />
    {unreadCount > 0 && <Pressable accessibilityRole="button" onPress={markAllRead} style={styles.inlineAction}><Check color="#08d5e8" size={16} /><Text style={styles.inlineActionText}>Mark all {unreadCount} as read</Text></Pressable>}
    {loading ? <EmptyCard text="Loading saved notifications…" /> : notifications.length === 0 ? <EmptyCard text="No notifications yet. Notices will appear here when the app has a supported local event to show." /> : <View style={styles.card}>
      {notifications.map((item, index) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.title}, ${item.read ? 'read' : 'unread'}`} onPress={() => markRead(item.id)} style={[styles.notificationItem, index < notifications.length - 1 && styles.rowDivider]}>
        <View style={styles.notificationTitleRow}><Text style={styles.rowLabel}>{item.title}</Text>{!item.read && <View style={styles.unreadDot} />}</View>
        <Text style={styles.body}>{item.description}</Text>
        <Text style={styles.helper}>{new Date(item.createdAt).toLocaleString()}</Text>
      </Pressable>)}
    </View>}
  </>;
}

function PrivacyData({ onConfirm }: { onConfirm: (value: ConfirmState) => void }) {
  const library = useLibraryData();
  const preferences = useProfilePreferences();
  const anyLearningData = library.savedIds.length + library.history.length + library.playlists.length > 0;
  return <>
    <InfoCard title="Your data stays on this device" text="TechShelf guest profile, learning interests, playback preferences, saved videos, playlists, and watch records use local application storage. No account or cloud sync is configured. This page only changes the named TechShelf records." />
    <SectionTitle title="Manage your Library" />
    <SettingsAction icon={BookOpen} title="Manage saved videos" description={`${library.savedIds.length} saved video${library.savedIds.length === 1 ? '' : 's'} in Library`} onPress={() => router.push({ pathname: '/library', params: { filter: 'Saved' } })} />
    <SettingsAction icon={BookOpen} title="Manage playlists" description={`${library.playlists.length} playlist${library.playlists.length === 1 ? '' : 's'} stored locally`} onPress={() => router.push({ pathname: '/library', params: { filter: 'Playlists' } })} />
    <SectionTitle title="Remove selected local data" />
    <DangerAction title="Clear watch history" description="Removes watch history and saved resume positions. Saved videos and playlists stay." onPress={() => onConfirm({
      title: 'Clear watch history?',
      message: 'This removes all watch-history entries and saved playback positions. Bookmarks and playlists will remain on this device.',
      label: 'Clear history',
      action: library.clearWatchHistory,
    })} />
    <DangerAction title="Clear saved videos" description={`${library.savedIds.length} saved video${library.savedIds.length === 1 ? '' : 's'}. Watch history and playlists stay.`} onPress={() => onConfirm({
      title: 'Clear saved videos?',
      message: `This removes ${library.savedIds.length} saved-video bookmark${library.savedIds.length === 1 ? '' : 's'}. Watch history and playlists are not changed.`,
      label: 'Clear saved',
      action: library.clearSavedVideos,
    })} />
    <DangerAction title="Clear playlists" description={`${library.playlists.length} playlist${library.playlists.length === 1 ? '' : 's'}. Saved videos and watch history stay.`} onPress={() => onConfirm({
      title: 'Clear playlists?',
      message: `This removes ${library.playlists.length} locally stored playlist${library.playlists.length === 1 ? '' : 's'} and their organization only. Saved video bookmarks and watch history remain.`,
      label: 'Clear playlists',
      action: library.clearPlaylists,
    })} />
    <DangerAction title="Clear all learning data" description="Removes saved videos, watch history, playback progress, and playlists only." disabled={!anyLearningData} onPress={() => onConfirm({
      title: 'Clear all learning data?',
      message: 'This removes all saved-video IDs, watch-history records, playback progress, and playlists. Your guest profile and learning/playback preferences are preserved.',
      label: 'Clear learning data',
      action: library.clearLearningData,
    })} />
    <SectionTitle title="Reset profile preferences" />
    <DangerAction title="Reset learning preferences" description="Clears selected topics only. Learning activity remains." disabled={!preferences.learningPreferences.length} onPress={() => onConfirm({
      title: 'Reset learning preferences?',
      message: 'This clears only your selected topic interests. Profile details and all Library activity are preserved.',
      label: 'Reset interests',
      action: preferences.resetLearningPreferences,
    })} />
    <DangerAction title="Reset profile identity" description="Restores Guest Learner and the default neutral avatar." disabled={preferences.profile.displayName === DEFAULT_GUEST_PROFILE.displayName && preferences.profile.avatarId === DEFAULT_GUEST_PROFILE.avatarId} onPress={() => onConfirm({
      title: 'Reset profile identity?',
      message: 'This restores the display name to Guest Learner and the avatar to Classic. Learning activity and topic preferences are preserved.',
      label: 'Reset identity',
      action: preferences.resetProfile,
    })} />
    <DangerAction title="Reset playback preferences" description="Restores 1× speed and remembers playback position." disabled={preferences.playbackPreferences.defaultPlaybackSpeed === 1 && preferences.playbackPreferences.rememberPlaybackPosition} onPress={() => onConfirm({
      title: 'Reset playback preferences?',
      message: 'This restores default speed to 1× and enables saved-position resume. Existing playback records are preserved.',
      label: 'Reset playback',
      action: preferences.resetPlaybackPreferences,
    })} />
    <Text style={styles.privacyNote}>Storage actions are scoped to TechShelf’s known guest-data keys. They do not clear unrelated application storage or device files.</Text>
  </>;
}

function StorageManagement({ onOpenPrivacy }: { onOpenPrivacy: () => void }) {
  const library = useLibraryData();
  return <>
    <InfoCard title="Storage on this device" text="TechShelf keeps learner data locally on this device. It does not currently sync this information to a cloud account." />
    <SectionTitle title="Local learning data" />
    <View style={styles.storageSummary}>
      <StorageCount label="Saved videos" value={library.loading ? '—' : library.savedIds.length} />
      <StorageCount label="Watch records" value={library.loading ? '—' : library.history.length} />
      <StorageCount label="Playlists" value={library.loading ? '—' : library.playlists.length} />
    </View>
    <View style={styles.storageNote}>
      <Database color="#08d5e8" size={19} />
      <Text style={styles.body}>Storage size in bytes is not exposed by the current local data provider.</Text>
    </View>
    <ActionButton label="Review data and storage controls" onPress={onOpenPrivacy} />
  </>;
}

function StorageCount({ label, value }: { label: string; value: string | number }) {
  return <View style={styles.storageCount}><Text style={styles.storageValue}>{value}</Text><Text style={styles.body}>{label}</Text></View>;
}

function HelpSupport() {
  const topics = [
    ['Explore topics', 'Open Explore to browse the 17 technology categories or search for a topic, course, or lesson.'],
    ['Watch videos', 'Choose an available video and press Play. Video selection and resume actions keep playback paused until you start it.'],
    ['Save to Library', 'Use a video’s bookmark control in Explore or Library to save or remove it from Saved.'],
    ['Resume videos', 'Played videos appear in Library history. Use Continue Watching or Resume when a saved progress record is available.'],
    ['Personal playlists', 'In Library, choose Playlists, create a playlist, and use a video’s actions menu to add items.'],
    ['Learning preferences', 'Open Profile → Learning Preferences to select interests from TechShelf’s existing categories.'],
  ];
  return <>
    <InfoCard title="Using TechShelf" text="Quick steps for the features available in this application." />
    {topics.map(([title, description]) => <View key={title} style={styles.helpItem}><Text style={styles.helpTitle}>{title}</Text><Text style={styles.body}>{description}</Text></View>)}
    <EmptyCard text="No verified support email or phone number is configured. TechShelf support contact details are not available in this app." />
  </>;
}

function ExternalPolicy({ section, onError }: { section: 'privacy-policy' | 'terms'; onError: (message: string) => void }) {
  const url = externalPages[section];
  const label = section === 'privacy-policy' ? 'Open Privacy Policy' : 'Open Terms & Conditions';
  const open = async () => {
    try {
      await Linking.openURL(url);
    } catch {
      onError(`Could not open ${url}. Please try again from a browser.`);
    }
  };
  return <>
    <InfoCard title={section === 'privacy-policy' ? 'TechShelf Privacy Policy' : 'TechShelf Terms & Conditions'} text="This link opens the official TechShelf website. The page was verified as available when this Profile feature was implemented." />
    <ActionButton label={label} icon={ExternalLink} onPress={() => void open()} />
    <Text selectable style={styles.linkText}>{url}</Text>
  </>;
}

function AboutTechShelf({ onError }: { onError: (message: string) => void }) {
  const appVersion = require('../../app.json').expo.version as string;
  const openWebsite = async () => {
    try { await Linking.openURL(officialSite); }
    catch { onError('Could not open the TechShelf website. Please try again from a browser.'); }
  };
  return <>
    <View style={styles.aboutCard}>
      <View style={styles.logoFrame}><Image source={require('../../assets/images/techshelf-splash.png')} style={styles.logoImage} resizeMode="contain" accessible accessibilityLabel="TechShelf TS logo" /></View>
      <Text style={styles.aboutName}>TechShelf 1.0</Text>
      <Text style={styles.helper}>Application version {appVersion}</Text>
      <Text style={styles.bodyCentered}>TechShelf is a technology learning platform designed to help users discover, watch, organize and learn from educational technology and artificial intelligence videos.</Text>
    </View>
    <ActionButton label="Visit official website" icon={ExternalLink} onPress={() => void openWebsite()} />
    <Text selectable style={styles.linkText}>{officialSite}</Text>
  </>;
}

function ToggleRow({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (next: boolean) => void }) {
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.toggleRow}>
    <View style={styles.flexCopy}><Text style={styles.rowLabel}>{title}</Text><Text style={styles.body}>{detail}</Text></View>
    <View style={[styles.toggle, value && styles.toggleActive]}><View style={[styles.toggleKnob, value && styles.toggleKnobActive]} /></View>
  </Pressable>;
}

function SettingsAction({ icon: Icon, title, description, onPress }: { icon: typeof BookOpen; title: string; description: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.actionRow}>
    <Icon color="#08d5e8" size={19} /><View style={styles.flexCopy}><Text style={styles.rowLabel}>{title}</Text><Text style={styles.helper}>{description}</Text></View><ChevronRight color="#08d5e8" size={18} />
  </Pressable>;
}

function DangerAction({ title, description, onPress, disabled = false }: { title: string; description: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.dangerRow, disabled && styles.disabledAction]}>
    <Text style={styles.dangerTitle}>{title}</Text><Text style={styles.body}>{description}</Text>
  </Pressable>;
}

function InfoCard({ title, text }: { title: string; text: string }) {
  return <View style={styles.infoCard}><Text style={styles.infoTitle}>{title}</Text><Text style={styles.body}>{text}</Text></View>;
}

function EmptyCard({ text }: { text: string }) {
  return <View style={styles.emptyCard}><Bell color="#4dbbd0" size={20} /><Text style={styles.bodyCentered}>{text}</Text></View>;
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  icon?: typeof ExternalLink;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.actionButton, secondary && styles.actionButtonSecondary, disabled && styles.disabledAction]}>
    {Icon && <Icon color={secondary ? '#c6d7e7' : '#effcff'} size={16} />}
    <Text style={[styles.actionLabel, secondary && styles.secondaryLabel]}>{label}</Text>
  </Pressable>;
}

function ConfirmationDialog({ confirm, onCancel, onConfirm }: { confirm: ConfirmState; onCancel: () => void; onConfirm: () => void }) {
  return <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={styles.modalBackdrop}>
      <View style={styles.confirmCard}>
        <View style={styles.confirmIcon}><X color="#ff8d98" size={20} /></View>
        <Text style={styles.confirmTitle}>{confirm?.title}</Text>
        <Text style={styles.bodyCentered}>{confirm?.message}</Text>
        <View style={styles.confirmActions}>
          <ActionButton label="Cancel" secondary onPress={onCancel} />
          <ActionButton label={confirm?.label ?? 'Confirm'} onPress={onConfirm} />
        </View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' },
  screen: { flex: 1, minHeight: 0, maxWidth: 498, alignSelf: 'center', position: 'relative' },
  header: { height: 45, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  headerBack: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#f3f6fb', fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  headerSpacer: { width: 42 },
  scrollView: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 12, paddingTop: 8 },
  group: { marginBottom: 16 },
  groupTitle: { color: '#b4c5d7', fontSize: 13, lineHeight: 18, fontWeight: '700', marginBottom: 7 },
  card: { borderWidth: 1, borderColor: '#17354e', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 1, backgroundColor: '#04111d' },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c' },
  rowLabel: { flex: 1, color: '#f1f5fa', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  infoCard: { borderWidth: 1, borderColor: '#17354e', borderRadius: 13, backgroundColor: '#061625', padding: 13, marginBottom: 14 },
  infoTitle: { color: '#ecf5fc', fontSize: 13, lineHeight: 17, fontWeight: '700', marginBottom: 4 },
  storageSummary: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  storageCount: { flex: 1, minHeight: 68, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#17354e', borderRadius: 12, backgroundColor: '#04111d', paddingHorizontal: 4 },
  storageValue: { color: '#08d5e8', fontSize: 18, lineHeight: 22, fontWeight: '700' },
  storageNote: { flexDirection: 'row', alignItems: 'center', gap: 9, marginVertical: 4, padding: 12, borderWidth: 1, borderColor: '#17354e', borderRadius: 12, backgroundColor: '#04111d' },
  body: { color: '#aebed0', fontSize: 11, lineHeight: 16 },
  bodyCentered: { color: '#aebed0', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  secondary: { color: '#aabbd0', fontSize: 11, lineHeight: 16 },
  sectionTitle: { color: '#c4d3e2', fontSize: 13, lineHeight: 18, fontWeight: '700', marginTop: 13, marginBottom: 7 },
  input: { minHeight: 44, borderWidth: 1, borderColor: '#28455e', borderRadius: 11, color: '#eff5fb', backgroundColor: '#081a29', paddingHorizontal: 12, fontSize: 13 },
  helper: { color: '#8197ab', fontSize: 10, lineHeight: 14, marginTop: 5 },
  previewCard: { alignItems: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: '#17354e', backgroundColor: '#04111d', marginBottom: 12 },
  previewAvatar: { width: 66, height: 66, borderRadius: 33, borderWidth: 1.5, borderColor: '#08d5e8', alignItems: 'center', justifyContent: 'center' },
  previewName: { maxWidth: '90%', color: '#f2f7fc', fontSize: 17, lineHeight: 22, fontWeight: '700', marginTop: 6 },
  avatarChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarChoice: { flexGrow: 1, minWidth: '45%', minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: 9, borderRadius: 11, borderWidth: 1, borderColor: '#203a51', backgroundColor: '#061625' },
  avatarChoiceActive: { borderColor: '#08d5e8', backgroundColor: '#082533' },
  avatarLabel: { flex: 1, color: '#d8e3ed', fontSize: 11 },
  cyanText: { color: '#08d5e8', fontWeight: '700' },
  errorText: { color: '#ffabb3', fontSize: 11, lineHeight: 15, marginTop: 8 },
  successNote: { color: '#48debe', fontSize: 11, lineHeight: 15, marginVertical: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  actionButton: { flexGrow: 1, minWidth: '42%', minHeight: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12, backgroundColor: '#087f9e' },
  actionButtonSecondary: { backgroundColor: '#0c1e2e', borderWidth: 1, borderColor: '#28445b' },
  actionLabel: { color: '#f0fcff', fontSize: 11, lineHeight: 15, fontWeight: '700', textAlign: 'center' },
  secondaryLabel: { color: '#cad9e7' },
  inlineAction: { alignSelf: 'flex-start', minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 7, marginTop: 7 },
  inlineActionText: { color: '#9db2c7', fontSize: 11, lineHeight: 15 },
  categoryList: { borderWidth: 1, borderColor: '#17354e', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: '#04111d' },
  categoryChoice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c' },
  categoryChoiceActive: { backgroundColor: '#071c29' },
  checkbox: { width: 19, height: 19, borderWidth: 1, borderColor: '#476179', borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: '#08d5e8', backgroundColor: '#08d5e8' },
  flexCopy: { flex: 1, minWidth: 0 },
  categoryLabel: { color: '#e7f0f8', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  categoryDescription: { color: '#8197ac', fontSize: 9, lineHeight: 12, marginTop: 1 },
  speedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  speedChoice: { minWidth: '30%', flexGrow: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#203a51', borderRadius: 11, backgroundColor: '#061625' },
  speedChoiceActive: { borderColor: '#08d5e8', backgroundColor: '#082533' },
  speedLabel: { color: '#d5e3ef', fontSize: 12, lineHeight: 16 },
  toggleRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#18354d' },
  toggle: { width: 42, height: 24, borderRadius: 12, borderWidth: 1, borderColor: '#597087', padding: 2, justifyContent: 'center' },
  toggleActive: { alignItems: 'flex-end', backgroundColor: '#09647a', borderColor: '#08d5e8' },
  toggleKnob: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#bac9d6' },
  toggleKnobActive: { backgroundColor: '#08d5e8' },
  notificationItem: { paddingVertical: 12 },
  notificationTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#08d5e8' },
  emptyCard: { minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1, borderColor: '#17354e', borderRadius: 13, backgroundColor: '#04111d', padding: 16 },
  actionRow: { minHeight: 57, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c' },
  dangerRow: { minHeight: 56, justifyContent: 'center', gap: 2, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#23394e', paddingVertical: 7 },
  dangerTitle: { color: '#ff9d9d', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  disabledAction: { opacity: 0.45 },
  privacyNote: { color: '#8499ad', fontSize: 10, lineHeight: 15, marginTop: 13 },
  helpItem: { paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c' },
  helpTitle: { color: '#e8f1f8', fontSize: 12, lineHeight: 16, fontWeight: '700', marginBottom: 3 },
  linkText: { color: '#56c9e5', fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 9 },
  aboutCard: { alignItems: 'center', borderWidth: 1, borderColor: '#17354e', borderRadius: 14, backgroundColor: '#04111d', padding: 16, marginBottom: 12 },
  logoFrame: { width: 65, height: 65, borderRadius: 15, overflow: 'hidden', backgroundColor: '#020b16' },
  logoImage: { width: '100%', height: '100%' },
  aboutName: { color: '#f0f6fc', fontSize: 17, lineHeight: 22, fontWeight: '700', marginTop: 7 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#000b' },
  confirmCard: { width: '100%', maxWidth: 390, alignItems: 'center', borderWidth: 1, borderColor: '#34495b', borderRadius: 18, padding: 18, backgroundColor: '#071827' },
  confirmIcon: { width: 39, height: 39, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#39202a', marginBottom: 9 },
  confirmTitle: { color: '#f3f6fb', fontSize: 15, lineHeight: 20, fontWeight: '700', marginBottom: 7 },
  confirmActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 14 },
});
