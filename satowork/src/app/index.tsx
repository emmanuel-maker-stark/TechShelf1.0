import { useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Compass, Home, Search, SquarePlay, UserRound } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CategoryTabs } from '@/components/category-tabs';
import { LibrarySearch, filterLibraryItems } from '@/components/library-search';
import { NotificationCenter } from '@/components/notification-center';
import { learningCategories, demoCourses } from '@/constants/learning-catalog';
import { TechShelfTypography } from '@/constants/theme';

export default function HomeScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [manualCategory, setManualCategory] = useState('all');
  const selectedCategory = params.category && learningCategories.some((item) => item.id === params.category)
    ? params.category
    : manualCategory;
  const [query, setQuery] = useState('');
  const insets = useSafeAreaInsets();
  const category = learningCategories.find((item) => item.id === selectedCategory);
  const categoryMatches = useMemo(() => {
    const categories = selectedCategory === 'all'
      ? learningCategories
      : learningCategories.filter((item) => item.id === selectedCategory);
    return filterLibraryItems(categories, query);
  }, [query, selectedCategory]);
  const contentMatches = useMemo(() => selectedCategory === 'all'
    ? filterLibraryItems(demoCourses.map((course) => ({ ...course, category: 'Demo content' })), query)
    : [], [query, selectedCategory]);
  const showDemo = selectedCategory === 'all' && !query.trim();


  return <SafeAreaView style={styles.safe} edges={['top']}>
    {Platform.OS === 'web' && <View style={styles.webInset} />}
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingBottom: 132 + insets.bottom }]} showsVerticalScrollIndicator={false}>
      <View style={styles.topbar}>
        <Text style={styles.brand}><Text style={styles.white}>TECH</Text><Text style={styles.blue}>SHELF</Text></Text>
        <View style={styles.actions}><NotificationCenter /><Image source={require('../../assets/images/dashboard/dashboard-avatar.png')} style={styles.avatar} /></View>
      </View>
      <LibrarySearch value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
      <Text style={styles.sectionTitle}>Browse technology</Text>
      <CategoryTabs selectedCategory={selectedCategory} onCategoryChange={setManualCategory} />
      {category ? <View style={styles.categorySummary}><Text style={styles.categoryTitle}>{category.label}</Text><Text style={styles.muted}>{category.description}</Text><Text style={styles.empty}>Lessons in this category aren’t available yet.</Text></View> : null}
      {query.trim() ? <>
        {categoryMatches.length > 0 && <View style={styles.resultBlock}><Text style={styles.sectionTitle}>Topics matching “{query.trim()}”</Text>{categoryMatches.map((item) => <Pressable key={item.id} onPress={() => { setManualCategory(item.id); router.setParams({ category: undefined }); setQuery(''); }} style={styles.resultRow}><Search color="#3aa7ff" size={18} /><Text style={styles.cardTitle}>{item.label}</Text><Text style={styles.muted}>Browse</Text></Pressable>)}</View>}
        {contentMatches.length > 0 && <View style={styles.demoNotice}><Text style={styles.demoTitle}>DEMO CONTENT</Text><Text style={styles.muted}>Sample artwork only. No published lessons match this search.</Text></View>}
        {!categoryMatches.length && !contentMatches.length && <Text style={styles.empty}>No topics match this search. Try another technology or AI subject.</Text>}
      </> : showDemo ? <View style={styles.demoNotice}><Text style={styles.demoTitle}>DEMO CONTENT</Text><Text style={styles.muted}>These bundled artwork cards are layout samples, not published courses or playable videos.</Text><View style={styles.demoRow}>{demoCourses.slice(0, 3).map((course) => <View key={course.id} style={styles.demoCard}><Image source={course.thumbnail} style={styles.demoImage} /><Text style={styles.demoLabel}>DEMO</Text><Text style={styles.cardTitle} numberOfLines={3}>{course.title}</Text></View>)}</View><Pressable accessibilityRole="button" onPress={() => router.push('/video-player-test')} style={styles.testLink}><Text style={styles.testLinkText}>Open licensed video playback test</Text></Pressable></View> : !category ? <Text style={styles.empty}>Select a topic to see its available lessons.</Text> : null}
    </ScrollView>
    <View style={[styles.nav, { bottom: insets.bottom + (Platform.OS === 'web' ? 25 : 5) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Home" style={styles.navItem}><Home color="#078ff5" fill="#078ff5" size={25} /><Text style={styles.navActive}>Home</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Explore topics" onPress={() => router.push('/explore')} style={styles.navItem}><Compass color="#f4f6fb" size={25} /><Text style={styles.navText}>Explore</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Library" onPress={() => router.push('/library')} style={styles.navItem}><SquarePlay color="#f4f6fb" size={25} /><Text style={styles.navText}>Library</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push('/profile')} style={styles.navItem}><UserRound color="#f4f6fb" size={25} /><Text style={styles.navText}>Profile</Text></Pressable>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#020b16' }, webInset: { height: 20 }, scroll: { flex: 1 }, content: { paddingBottom: 120 },
  topbar: { height: 62, paddingHorizontal: 21, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { fontSize: 14, fontWeight: '800', letterSpacing: -0.9 }, white: { color: '#f6f8fc' }, blue: { color: '#078df4' }, actions: { flexDirection: 'row', alignItems: 'center', gap: 18 }, avatar: { width: 32, height: 32, borderRadius: 16 },
  sectionTitle: { color: '#f5f7fc', ...TechShelfTypography.sectionHeading, fontWeight: '600', marginTop: 22, marginBottom: 10, paddingHorizontal: 20 },
  categorySummary: { margin: 18, padding: 18, borderRadius: 16, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#172637' }, categoryTitle: { color: '#f5f7fc', fontSize: 14, lineHeight: 19, fontWeight: '600' }, muted: { color: '#aab8c8', fontSize: 11, lineHeight: 17, marginTop: 6 }, empty: { color: '#c2cedb', textAlign: 'center', paddingHorizontal: 26, paddingVertical: 24, lineHeight: 18, fontSize: 11 },
  demoNotice: { margin: 18, padding: 16, borderRadius: 16, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#172637' }, demoTitle: { color: '#45b2ff', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 }, demoRow: { flexDirection: 'row', gap: 8, marginTop: 14 }, demoCard: { flex: 1, minWidth: 0, overflow: 'hidden', borderRadius: 10, backgroundColor: '#111f2e', paddingBottom: 8 }, demoImage: { width: '100%', height: 76, resizeMode: 'cover' }, demoLabel: { color: '#45b2ff', fontSize: 10, fontWeight: '800', marginTop: 8, marginHorizontal: 8 }, cardTitle: { color: '#eff4fa', ...TechShelfTypography.cardTitle, marginHorizontal: 8, marginTop: 5 }, testLink: { minHeight: 44, borderWidth: 1, borderColor: '#168ed2', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 12 }, testLinkText: { color: '#55bfff', fontSize: 11, lineHeight: 15, fontWeight: '600' },
  resultBlock: { marginTop: 10 }, resultRow: { minHeight: 52, marginHorizontal: 18, marginVertical: 4, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#0b1725', flexDirection: 'row', alignItems: 'center', gap: 12 },
  nav: { position: 'absolute', left: 16, right: 16, height: 68, borderRadius: 36, borderWidth: 1, borderColor: '#182738', backgroundColor: '#071321', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }, navItem: { alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 54 }, navText: { color: '#f4f6fb', ...TechShelfTypography.navigationLabel }, navActive: { color: '#078df5', ...TechShelfTypography.navigationLabel },
});
