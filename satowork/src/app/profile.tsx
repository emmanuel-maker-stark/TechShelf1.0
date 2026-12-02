import { router, type Href } from 'expo-router';
import {
  Archive, ArrowLeft, Bell, BookOpen, ChevronRight, CircleHelp, Code2, GraduationCap,
  Info, Pencil, PlayCircle, Settings, ShieldCheck, SlidersHorizontal, Sparkles,
  UserRound, Video,
} from 'lucide-react-native';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfileBottomNav } from '@/components/profile-bottom-nav';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { TechShelfTypography } from '@/constants/theme';
import { useSafeBack } from '@/hooks/use-safe-back';
import { useLibraryData } from '@/providers/library-data-provider';
import { useNotifications } from '@/providers/notification-provider';
import { useProfilePreferences } from '@/providers/profile-preferences-provider';

type ProfileSection = 'notifications' | 'preferences' | 'playback' | 'privacy' | 'storage' | 'help' | 'privacy-policy' | 'terms' | 'about' | 'edit';
type ProfileRow = { label: string; section: ProfileSection | 'creator'; icon: typeof Bell };

const personalRows: ProfileRow[] = [
  { label: 'Notifications', section: 'notifications', icon: Bell },
  { label: 'Learning Preferences', section: 'preferences', icon: SlidersHorizontal },
  { label: 'Playback Settings', section: 'playback', icon: PlayCircle },
  { label: 'Privacy & Data', section: 'privacy', icon: ShieldCheck },
  { label: 'Storage Management', section: 'storage', icon: Archive },
  { label: 'Creator Studio', section: 'creator', icon: Video },
];

const supportRows: ProfileRow[] = [
  { label: 'Help & Support', section: 'help', icon: CircleHelp },
  { label: 'Privacy Policy', section: 'privacy-policy', icon: ShieldCheck },
  { label: 'Terms & Conditions', section: 'terms', icon: BookOpen },
  { label: 'About TechShelf', section: 'about', icon: Info },
];

const avatarIcons = {
  person: UserRound,
  learner: GraduationCap,
  spark: Sparkles,
  code: Code2,
} as const;

export default function ProfileScreen() {
  const safeBack = useSafeBack('/');
  const { width, height } = useWindowDimensions();
  const { profile, error: profileError, clearError } = useProfilePreferences();
  const library = useLibraryData();
  const { unreadCount } = useNotifications();
  const frameWidth = Platform.OS === 'web' ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT) : width;
  const compactStats = frameWidth < 300;
  const contentWidth = Math.max(0, frameWidth - 32);
  const completedCount = new Set(library.history.filter((record) => record.completed).map((record) => record.videoId)).size;
  const watchedCount = new Set(library.history.map((record) => record.videoId)).size;
  const watchedLabel = 'Watched';
  const Avatar = avatarIcons[profile.avatarId];

  const openSection = (section: ProfileSection) => router.push({ pathname: '/profile-settings', params: { section } });
  const openCreatorStudio = () => router.push('/creator-studio' as Href);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.screen, { width: contentWidth }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={safeBack} style={styles.headerButton}>
            <ArrowLeft color="#f2f6fc" size={24} />
          </Pressable>
          <Text style={styles.headerTitle}>Profile</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push('/profile-settings')} style={styles.headerButton}>
            <Settings color="#f2f6fc" size={23} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: 16 }]}
          showsVerticalScrollIndicator={false}>
          {profileError && <Pressable onPress={clearError} style={styles.errorNotice}><Text style={styles.errorText}>{profileError} Tap to dismiss.</Text></Pressable>}

          <View style={styles.identity}>
            <View style={styles.avatarRing}>
              <Avatar color="#08d5e8" size={43} strokeWidth={1.6} />
            </View>
            <Text style={styles.displayName} numberOfLines={1}>{profile.displayName}</Text>
            <Text style={styles.subtitle}>Your personal learning space</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => openSection('edit')} style={styles.editAction}>
              <Pencil color="#08d5e8" size={16} />
              <Text style={styles.editText}>Edit Profile</Text>
            </Pressable>
          </View>

          <View style={styles.activity}>
            <View style={styles.statsRow}>
              <Stat value={library.loading ? '—' : String(new Set(library.savedIds).size)} label={compactStats ? 'Saved\nVideos' : 'Saved Videos'} />
              <View style={styles.statDivider} />
              <Stat value={library.loading ? '—' : String(completedCount)} label="Completed" />
              <View style={styles.statDivider} />
              <Stat value={library.loading ? '—' : String(watchedCount)} label={watchedLabel} />
            </View>
          </View>

          <SettingsGroup title="Personal Settings" rows={personalRows} onSelect={openSection} onCreatorStudio={openCreatorStudio} notificationCount={unreadCount} />
          <SettingsGroup title="Support & Information" rows={supportRows} onSelect={openSection} />

          <View style={styles.footer}>
            <Text style={styles.footerBrand}>TechShelf 1.0</Text>
            <Text style={styles.footerTagline}>Learn. Explore. Grow.</Text>
          </View>
        </ScrollView>

        <ProfileBottomNav />
      </View>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text numberOfLines={2} style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SettingsGroup({
  title,
  rows,
  onSelect,
  onCreatorStudio,
  notificationCount,
}: {
  title: string;
  rows: ProfileRow[];
  onSelect: (section: ProfileSection) => void;
  onCreatorStudio?: () => void;
  notificationCount?: number;
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.groupCard}>
        {rows.map(({ label, section, icon: Icon }, index) => (
          <Pressable
            key={section}
            accessibilityRole="button"
            accessibilityLabel={section === 'notifications' && notificationCount ? `${label}, ${notificationCount} unread` : label}
            onPress={() => section === 'creator' ? onCreatorStudio?.() : onSelect(section)}
            style={[styles.settingRow, styles.settingDivider]}>
            <Icon color={section === 'notifications' ? '#08d5e8' : '#f0f5fb'} size={23} strokeWidth={1.8} />
            <Text style={styles.settingLabel}>{label}</Text>
            {section === 'notifications' && !!notificationCount && <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{notificationCount}</Text></View>}
            <ChevronRight color="#08d5e8" size={22} strokeWidth={2.2} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' },
  screen: { flex: 1, minHeight: 0, maxWidth: 498, alignSelf: 'center', position: 'relative' },
  header: { height: 45, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#f3f6fb', fontSize: 20, lineHeight: 26, fontWeight: '700' },
  scrollView: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 12, paddingTop: 4 },
  errorNotice: { backgroundColor: '#351c28', borderRadius: 9, padding: 9, marginBottom: 7 },
  errorText: { color: '#ffd2d2', fontSize: 10, lineHeight: 14 },
  identity: { alignItems: 'center', paddingTop: 5, paddingBottom: 13 },
  avatarRing: { width: 92, height: 92, borderRadius: 46, borderWidth: 2, borderColor: '#08d5e8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#041321' },
  displayName: { maxWidth: '100%', color: '#f3f6fb', fontSize: 20, lineHeight: 26, fontWeight: '700', marginTop: 7 },
  subtitle: { color: '#b6c4d5', ...TechShelfTypography.body, marginTop: 1 },
  editAction: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, marginTop: 1 },
  editText: { color: '#08d5e8', fontSize: 14, lineHeight: 18, fontWeight: '600' },
  activity: { marginTop: 10, marginBottom: 19 },
  statsRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  statValue: { color: '#08d5e8', fontSize: 21, lineHeight: 25, fontWeight: '700' },
  statLabel: { color: '#edf3fb', fontSize: 12, lineHeight: 15, marginTop: 2, textAlign: 'center' },
  statDivider: { width: StyleSheet.hairlineWidth, height: 50, backgroundColor: '#23405a' },
  group: { marginTop: 5, marginBottom: 18 },
  groupTitle: { color: '#b6c5d7', fontSize: 14, lineHeight: 19, fontWeight: '700', marginBottom: 8 },
  groupCard: { marginHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#17354e', paddingVertical: 0 },
  settingRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 2 },
  settingDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c' },
  settingLabel: { flex: 1, minWidth: 0, color: '#f1f5fa', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  unreadBadge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#08a9c1' },
  unreadBadgeText: { color: '#00141c', fontSize: 9, fontWeight: '700' },
  footer: { alignItems: 'center', paddingTop: 7, paddingBottom: 6, marginTop: 4 },
  footerBrand: { color: '#f2f6fc', fontSize: 18, lineHeight: 24, fontWeight: '700' },
  footerTagline: { color: '#aebdd0', fontSize: 14, lineHeight: 19, marginTop: 2 },
});
