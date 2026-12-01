import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { learningCategories } from '@/constants/learning-catalog';
import { TechShelfTypography } from '@/constants/theme';

export type LibraryCategory = 'all' | string;
type CategoryTabsProps = { selectedCategory: LibraryCategory; onCategoryChange: (category: LibraryCategory) => void };

export function CategoryTabs({ selectedCategory, onCategoryChange }: CategoryTabsProps) {
  return (
    <View style={styles.wrapper}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityLabel="Technology categories">
        {[{ id: 'all', label: 'All topics' }, ...learningCategories].map(({ id, label }) => {
          const active = selectedCategory === id;
          return <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onCategoryChange(id)} style={[styles.tab, active && styles.activeTab]}>
            <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
          </Pressable>;
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%' }, row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  tab: { minHeight: 40, paddingHorizontal: 16, borderRadius: 22, backgroundColor: '#0b1725', borderWidth: 1, borderColor: '#172637', alignItems: 'center', justifyContent: 'center' },
  activeTab: { backgroundColor: '#0d2032', borderColor: '#078ff5' }, label: { color: '#d7e0eb', ...TechShelfTypography.categoryLabel, fontWeight: '500' }, activeLabel: { color: '#3aa7ff' },
});
