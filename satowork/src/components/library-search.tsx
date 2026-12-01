import { Pressable, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { TechShelfTypography } from '@/constants/theme';

export type SearchableLibraryItem = Record<string, unknown>;

export function filterLibraryItems<T extends SearchableLibraryItem>(items: readonly T[], query: string): T[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [...items];
  return items.filter((item) => Object.values(item)
    .some((field) => typeof field === 'string' && field.toLocaleLowerCase().includes(normalized)));
}

type LibrarySearchProps = { value: string; onChangeText: (value: string) => void; onClear?: () => void; placeholder?: string };
export function LibrarySearch({ value, onChangeText, onClear, placeholder = 'Search topics and lessons', containerStyle }: LibrarySearchProps & { containerStyle?: StyleProp<ViewStyle> }) {
  return <View style={[styles.container, containerStyle]}>
    <Search color="#f3f6fb" size={21} strokeWidth={1.8} />
    <TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor="#a4adba" value={value} onChangeText={onChangeText} style={styles.input} returnKeyType="search" clearButtonMode="never" />
    {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={onClear ?? (() => onChangeText(''))} hitSlop={10}><X color="#a4adba" size={18} /></Pressable>}
  </View>;
}

const styles = StyleSheet.create({ container: { minWidth: 0, height: 46, marginHorizontal: 18, borderRadius: 24, backgroundColor: '#101b29', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 14 }, input: { flex: 1, minWidth: 0, color: '#f6f8fc', ...TechShelfTypography.searchInput, padding: 0, outlineStyle: 'none' } as never });
