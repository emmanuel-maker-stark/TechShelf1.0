import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TechShelfCollectionId } from '@/components/see-all-link';
import { useSafeBack } from '@/hooks/use-safe-back';

const collections = {
  technology: {
    title: 'Technology collection',
    items: [
      { title: 'Technology artwork sample 1', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/tech-thumb-ai.png') },
      { title: 'Technology artwork sample 2', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/tech-thumb-future.png') },
      { title: 'Technology artwork sample 3', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/tech-thumb-machine.png') },
    ],
  },
  future: {
    title: 'Future technology collection',
    items: [
      { title: 'Technology artwork sample 4', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/future-thumb-world.png') },
      { title: 'Technology artwork sample 5', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/future-thumb-people.png') },
      { title: 'Technology artwork sample 6', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/future-thumb-forward.png') },
    ],
  },
  recommended: {
    title: 'Recommended artwork samples',
    items: [
      { title: 'Technology artwork sample 7', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/recommended-mentor.png') },
      { title: 'Technology artwork sample 8', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/recommended-device.png') },
      { title: 'Technology artwork sample 9', subtitle: 'Demo artwork only', image: require('../../assets/images/dashboard/recommended-team.png') },
    ],
  },
} satisfies Record<TechShelfCollectionId, { title: string; items: { title: string; subtitle: string; image: number }[] }>;

export default function CollectionScreen() {
  const goBack = useSafeBack();
  const { collection: collectionParam } = useLocalSearchParams<{ collection?: string }>();
  const collection = collectionParam && collectionParam in collections
    ? collections[collectionParam as TechShelfCollectionId]
    : undefined;

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
          <ArrowLeft color="#f3f6fb" size={22} />
        </Pressable>
        <Text style={styles.heading}>{collection?.title ?? 'Collection'}</Text>
      </View>
      <View style={styles.demoNotice}>
        <Text style={styles.demoLabel}>DEMO CONTENT</Text>
        <Text style={styles.demoCopy}>These bundled artwork cards are layout samples only, not published courses or playable videos.</Text>
      </View>
      {collection ? (
        <ScrollView contentContainerStyle={styles.grid}>
          {collection.items.map((item) => (
            <View key={item.title} style={styles.card}>
              <View style={styles.art}>
                <Image source={item.image} contentFit="cover" style={StyleSheet.absoluteFill} />
              </View>
              <Text numberOfLines={1} style={styles.itemTitle}>{item.title}</Text>
              {!!item.subtitle && <Text numberOfLines={1} style={styles.subtitle}>{item.subtitle}</Text>}
            </View>
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>This collection is not available.</Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#020b16', paddingHorizontal: 18 },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 16 },
  back: { padding: 8 },
  heading: { color: '#f6f8fc', fontSize: 20, fontWeight: '600' },
  demoNotice: { padding: 14, marginTop: 8, borderRadius: 12, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#172637' },
  demoLabel: { color: '#45b2ff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  demoCopy: { color: '#aab8c8', fontSize: 13, lineHeight: 19, marginTop: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingTop: 16, paddingBottom: 32 },
  card: { width: '47%', overflow: 'hidden', borderRadius: 14, backgroundColor: '#0b1725', paddingBottom: 12 },
  art: { aspectRatio: 1.2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  itemTitle: { color: '#f5f7fb', fontSize: 15, marginHorizontal: 12, marginTop: 10 },
  subtitle: { color: '#adb7c4', fontSize: 13, marginHorizontal: 12, marginTop: 5 },
  empty: { color: '#adb7c4', marginTop: 32, textAlign: 'center' },
});
