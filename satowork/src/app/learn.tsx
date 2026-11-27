import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function LearnScreen() {
  return (
    <View style={styles.page}>
      <StatusBar hidden />
      <Image
        source={require('../../assets/images/techshelf-network-top.png')}
        resizeMode="stretch"
        style={styles.networkTop}
      />
      <Image
        source={require('../../assets/images/techshelf-network-bottom.png')}
        resizeMode="stretch"
        style={styles.networkBottom}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandMark}>
          <Text style={styles.brandLetters}>
            T<Text style={styles.cyan}>S</Text>
          </Text>
        </View>
        <Text style={styles.brandName}>
          TECH<Text style={styles.cyan}>SHELF</Text>
        </Text>
        <Text style={styles.tagline}>UNLOCK THE POWER OF TECH</Text>

        <View style={styles.copy}>
          <Text style={styles.title}>Learn better with TechShelf</Text>
          <Text style={styles.description}>
            Your next step starts with curiosity. Explore TechShelf and keep discovering.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/explore')}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backLabel}>Back to home</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, overflow: 'hidden', backgroundColor: '#020b19' },
  networkTop: { position: 'absolute', top: 0, width: '100%', height: '28.3%' },
  networkBottom: { position: 'absolute', bottom: 0, width: '100%', height: '20.9%' },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
  },
  brandMark: {
    width: 84,
    height: 84,
    borderWidth: 2,
    borderColor: '#08bdeB',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLetters: { color: '#f7f9fd', fontSize: 42, fontWeight: '900', letterSpacing: -4 },
  brandName: {
    marginTop: 10,
    color: '#f7f9fd',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -1,
  },
  cyan: { color: '#08bdeb' },
  tagline: {
    marginTop: 6,
    color: '#f3f7fc',
    fontSize: 10,
    letterSpacing: 3,
    textAlign: 'center',
  },
  copy: { maxWidth: 440, alignItems: 'center', marginTop: 56 },
  title: { color: '#f7f9fd', fontSize: 25, fontWeight: '700', textAlign: 'center' },
  description: {
    marginTop: 14,
    color: '#c6d2e2',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  backButton: {
    minWidth: 220,
    marginTop: 32,
    paddingHorizontal: 24,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#08bdeb',
    borderRadius: 28,
    alignItems: 'center',
  },
  backLabel: { color: '#f4f6fa', fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.75 },
});
