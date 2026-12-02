import { router } from 'expo-router';
import { Compass, Home, SquarePlay, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Tab = 'home' | 'explore' | 'library' | 'profile';

export const PROFILE_BOTTOM_NAV_HEIGHT = 68;

export function ProfileBottomNav({ selected = 'profile' }: { selected?: Tab }) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  const tabs: { label: string; icon: typeof Home; route: '/' | '/explore' | '/library' | '/profile'; id: Tab }[] = [
    { label: 'Home', icon: Home, route: '/', id: 'home' },
    { label: 'Explore', icon: Compass, route: '/explore', id: 'explore' },
    { label: 'Library', icon: SquarePlay, route: '/library', id: 'library' },
    { label: 'Profile', icon: UserRound, route: '/profile', id: 'profile' },
  ];

  return (
    <View style={[styles.nav, { marginBottom: bottom }]}>
      {tabs.map(({ label, icon: Icon, route, id }) => {
        const active = selected === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => router.replace(route)}
            style={styles.item}>
            <Icon color={active ? '#08d5e8' : '#e8f0f8'} fill={active && id === 'profile' ? '#08d5e8' : 'none'} size={25} strokeWidth={active ? 2.2 : 1.8} />
            <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexShrink: 0,
    marginHorizontal: 12,
    height: PROFILE_BOTTOM_NAV_HEIGHT,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: '#18344c',
    backgroundColor: '#061727f5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
  },
  item: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { color: '#edf3fb', fontSize: 11, lineHeight: 14 },
  activeLabel: { color: '#08d5e8', fontWeight: '600' },
});
