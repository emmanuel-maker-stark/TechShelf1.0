import { router } from 'expo-router';
import { ArrowLeft, BarChart3, Camera, ChevronRight, CircleUserRound, Clapperboard, FileVideo2, Sparkles } from 'lucide-react-native';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TECHSHELF_APP_FRAME_ASPECT } from '@/constants/app-frame';
import { useSafeBack } from '@/hooks/use-safe-back';

const benefits = [
  { label: 'Upload educational videos', icon: FileVideo2 },
  { label: 'Publish tutorials and courses', icon: Clapperboard },
  { label: 'Manage content and drafts', icon: CircleUserRound },
  { label: 'Track video performance', icon: BarChart3 },
];

export default function CreatorStudioScreen() {
  const safeBack = useSafeBack('/profile');
  const { width, height } = useWindowDimensions();
  const frameWidth = Platform.OS === 'web' ? Math.min(width, height * TECHSHELF_APP_FRAME_ASPECT) : width;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.screen, { width: Math.max(0, frameWidth - 32) }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Profile" onPress={safeBack} style={styles.backButton}>
            <ArrowLeft color="#f2f6fc" size={23} />
          </Pressable>
          <Text style={styles.headerTitle}>Creator Studio</Text>
          <View style={styles.backButton} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.heroIcon}><Camera color="#08d5e8" size={38} strokeWidth={1.7} /></View>
          <Text style={styles.title}>Create with TechShelf</Text>
          <Text style={styles.description}>Share your knowledge. Inspire learners. Grow with the technology community.</Text>

          <View style={styles.benefits}>
            {benefits.map(({ label, icon: Icon }) => (
              <View key={label} style={styles.benefitRow}>
                <Icon color="#08d5e8" size={19} strokeWidth={1.8} />
                <Text style={styles.benefitText}>{label}</Text>
                <ChevronRight color="#7890a5" size={17} />
              </View>
            ))}
          </View>

          <View style={styles.setupNotice}>
            <Sparkles color="#08d5e8" size={18} />
            <View style={styles.noticeCopy}>
              <Text style={styles.noticeTitle}>Creator accounts are not configured yet</Text>
              <Text style={styles.noticeText}>Sign-in and account creation will become available after a secure creator authentication backend is connected. Your learner access remains unchanged.</Text>
            </View>
          </View>

          <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} disabled style={[styles.actionButton, styles.disabledButton]}>
            <Text style={styles.actionText}>Sign In</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} disabled style={[styles.actionButton, styles.secondaryButton, styles.disabledButton]}>
            <Text style={[styles.actionText, styles.secondaryText]}>Create Creator Account</Text>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={() => router.replace('/profile')} style={styles.returnButton}>
            <Text style={styles.returnText}>Return to learner Profile</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' },
  screen: { flex: 1, minHeight: 0, maxWidth: 498, alignSelf: 'center' },
  header: { height: 45, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#f3f6fb', fontSize: 18, lineHeight: 24, fontWeight: '700' },
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 12, paddingTop: 26, paddingBottom: 28, alignItems: 'center' },
  heroIcon: { width: 86, height: 86, borderRadius: 43, borderWidth: 1.5, borderColor: '#08d5e8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#041321' },
  title: { color: '#f3f6fb', fontSize: 21, lineHeight: 27, fontWeight: '700', marginTop: 15, textAlign: 'center' },
  description: { color: '#b6c4d5', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7, maxWidth: 340 },
  benefits: { width: '100%', marginTop: 25, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#17344c' },
  benefitRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#17344c', paddingHorizontal: 8 },
  benefitText: { flex: 1, color: '#edf3fb', fontSize: 13, lineHeight: 18 },
  setupNotice: { width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, marginTop: 19, borderWidth: 1, borderColor: '#17354e', borderRadius: 12, backgroundColor: '#04111d' },
  noticeCopy: { flex: 1, gap: 4 },
  noticeTitle: { color: '#eaf4fb', fontSize: 12, lineHeight: 17, fontWeight: '700' },
  noticeText: { color: '#aebed0', fontSize: 11, lineHeight: 16 },
  actionButton: { width: '100%', minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#087f9e', marginTop: 11 },
  secondaryButton: { backgroundColor: '#071827', borderWidth: 1, borderColor: '#29465f' },
  disabledButton: { opacity: 0.48 },
  actionText: { color: '#f0fcff', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  secondaryText: { color: '#cad9e7' },
  returnButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, marginTop: 5 },
  returnText: { color: '#08d5e8', fontSize: 12, lineHeight: 17, fontWeight: '600' },
});
