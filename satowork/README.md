# TechShelf1.0

Android-first Expo app for discovering and organizing technology learning videos. YouTube playback uses the official embedded player; YouTube video downloads are not supported.

## Local setup

### Prerequisites

- Node.js 22.13 or later.
- Android Studio with an Android SDK and emulator, or a physical Android device.
- A Convex deployment only when backend sync or YouTube search is being developed.

### Install and configure

```bash
npm ci
```

Copy `.env.example` to `.env.local` and set the Convex deployment URL if you are working on backend integration. The app does not require an account or authentication configuration.

The app opens with the TechShelf welcome screen, then proceeds to Home. No registration or sign-in is required.

Start the app in Expo Go for screen checks:

```bash
npm start
```

Scan the terminal QR code with SDK 58 Expo Go. Create a development build only when testing native modules that Expo Go does not support:

```bash
npx expo run:android
npm run start:dev-client
```

Build profiles are configured in `eas.json`. Example Android builds:

```bash
eas build --profile development --platform android
eas build --profile production --platform android
```

## Useful commands

```bash
npm run lint
npx tsc --noEmit
npx expo install --check
npx expo-doctor
```

## Main dependencies

- Expo SDK 58, React Native 0.88, Expo Router native tabs, and NativeWind 4.
- AsyncStorage for local bookmarks and playback progress; Expo Sharing for inbound shared links.
- Convex client is available for future backend integration; the current dashboard uses local demo content.
- React Native WebView for the official YouTube embedded player.
- Expo ImagePicker and Localization for profile photos and device-region defaults.

Direct dependency versions are pinned in `package.json` and `package-lock.json`. Keep the Expo SDK-managed packages aligned with SDK 58 using `npx expo install`.

