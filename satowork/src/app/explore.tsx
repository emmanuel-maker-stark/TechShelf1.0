import { useMemo, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Search, Sparkles } from 'lucide-react-native';
import { router } from 'expo-router';
import { LibrarySearch, filterLibraryItems } from '@/components/library-search';
import { learningCategories } from '@/constants/learning-catalog';
import { useSafeBack } from '@/hooks/use-safe-back';

function subscribe() { return () => {}; }
function snapshot() { return true; }
function serverSnapshot() { return Platform.OS !== 'web'; }

export default function ExploreScreen() {
  const goBack = useSafeBack();
  const [query, setQuery] = useState('');
  const categories = useMemo(() => filterLibraryItems(learningCategories, query), [query]);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hydrated = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  // On web, the app is intentionally rendered inside a phone-shaped screen by
  // the root layout. Match that available width instead of the outer desktop
  // viewport so the category grid cannot extend beyond the visible frame.
  const availableWidth = hydrated
    ? Platform.OS === 'web' ? Math.min(width, height * 852 / 1846) : width
    : 390;
  const columns = availableWidth < 360 ? 1 : availableWidth >= 1100 ? 4 : availableWidth >= 700 ? 3 : 2;
  const gap = availableWidth < 400 ? 10 : 14;
  const pageWidth = Math.min(availableWidth, 1120);
  const cardWidth = Math.max(0, pageWidth - 36);
  const tileWidth = (cardWidth - gap * (columns - 1)) / columns;

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <View style={Platform.OS === 'web' ? { height: Math.max(12, (hydrated ? height : 844) * 0.025) } : undefined} />
    <View style={[styles.header, { width: pageWidth }]}>
      <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}><ArrowLeft color="#f3f6fb" size={21} /></Pressable>
      <View><Text style={styles.eyebrow}>TECHSHELF DISCOVER</Text><Text style={styles.title}>Explore technology</Text></View>
    </View>
    <Text style={[styles.intro, { width: cardWidth } ]}>Choose a subject to browse. Categories will show lessons when real catalog content is available.</Text>
    <View style={{ width: cardWidth, alignSelf: 'center' }}><LibrarySearch value={query} onChangeText={setQuery} onClear={() => setQuery('')} placeholder="Search technology topics" containerStyle={{ marginHorizontal: 0 }} /></View>
    <View style={[styles.headingRow, { width: cardWidth }]}><Sparkles color="#38a9ff" size={18} /><Text style={styles.heading}>Topics</Text><Text style={styles.count}>{categories.length}</Text></View>
    {categories.length ? <ScrollView style={styles.list} contentContainerStyle={[styles.grid, { width: cardWidth, columnGap: gap, rowGap: gap }]} showsVerticalScrollIndicator={false}>
      {categories.map((category) => <Pressable key={category.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/', params: { category: category.id } })} style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && styles.pressed]}>
        <View style={styles.icon}><Text style={styles.iconText}>{category.label.slice(0, 1)}</Text></View>
        <Text style={styles.categoryTitle}>{category.label}</Text>
        <Text style={styles.description} numberOfLines={2}>{category.description}</Text>
        <Text style={styles.empty}>Lessons coming soon</Text>
      </Pressable>)}
    </ScrollView> : <View style={styles.emptyState}><Search color="#64788d" size={28} /><Text style={styles.emptyTitle}>No topics found</Text><Text style={styles.description}>Try a broader search, such as “AI”, “cloud”, or “design”.</Text></View>}
    <View style={[styles.bottom, { width: pageWidth, paddingBottom: Math.max(insets.bottom, 12) }]}><Text style={styles.footer}>Tech learning topics · Course catalog not yet connected</Text></View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: '#020b16' }, header: { minHeight: 64, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }, back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b1725' }, eyebrow: { color: '#49b6ff', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#f5f7fc', fontSize: 21, fontWeight: '700', marginTop: 3 }, intro: { color: '#afbdcc', lineHeight: 21, fontSize: 14, alignSelf: 'center', marginTop: 8, marginBottom: 18 }, headingRow: { alignSelf: 'center', paddingHorizontal: 2, flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 22, marginBottom: 14 }, heading: { color: '#f4f7fb', fontSize: 16, fontWeight: '600', flex: 1 }, count: { color: '#8ca0b4', fontSize: 13 }, list: { flex: 1, width: '100%' }, grid: { alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', paddingBottom: 20 }, tile: { minHeight: 158, padding: 14, borderRadius: 15, borderWidth: 1, borderColor: '#182a3d', backgroundColor: '#0a1624' }, icon: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#102b43', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }, iconText: { color: '#45b2ff', fontSize: 16, fontWeight: '800' }, categoryTitle: { color: '#f3f6fb', fontWeight: '600', fontSize: 14, lineHeight: 19 }, description: { color: '#9babbc', fontSize: 12, lineHeight: 17, marginTop: 5 }, empty: { color: '#43aaff', fontSize: 11, marginTop: 'auto', paddingTop: 10 }, pressed: { opacity: 0.78, borderColor: '#078ff5' }, emptyState: { alignItems: 'center', padding: 30, gap: 10 }, emptyTitle: { color: '#f4f7fb', fontSize: 17, fontWeight: '600' }, bottom: { paddingTop: 8, alignItems: 'center' }, footer: { color: '#607489', fontSize: 11 },
});
