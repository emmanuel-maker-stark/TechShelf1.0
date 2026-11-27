import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

export type TechShelfCollectionId = 'technology' | 'future' | 'recommended';

export function SeeAllLink({
  collection,
  title,
}: {
  collection: TechShelfCollectionId;
  title: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`See all ${title}`}
      onPress={() => router.push({ pathname: '/collection', params: { collection } })}>
      <Text style={styles.label}>See All</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ label: { color: '#078df4', fontSize: 15 } });
