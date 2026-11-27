# TechShelf1.0

Android-first Expo app for discovering and organizing technology learning videos. YouTube playback uses the official embedded player; YouTube video downloads are not supported.

## Local setup

### Prerequisites

- Node.js 22.13 or later.
- Android Studio with an Android SDK and emulator, or a physical Android device.
- A Clerk application with Native API and Google enabled as a social connection.
- A Convex deployment when backend sync or YouTube search is being developed.

### Install and configure

```bash
npm ci
```

Copy `.env.example` to `.env.local` and set the Clerk development publishable key and Convex deployment URL. The hosted Expo Go and web development flow can use Clerk's shared development Google credentials. Native Google sign-in in Android development/production builds requires `EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID`; both are public client IDs and the dynamic app config forwards supplied values through `extra` for EAS builds. Add them to each EAS environment used by `eas.json` (`development`, `preview`, and `production`) as needed. Never put Clerk secret keys, Google OAuth client secrets, or the YouTube Data API key in `EXPO_PUBLIC_` variables. Configure the Google Web Client Secret only in Clerk Dashboard.

The login route and authentication UI have been removed. Clerk dependencies, the root provider, token cache, and Expo plugins remain configured for future use. The app now opens directly to the home screen.

Apple is disabled by default. After configuring Apple with Clerk and Apple Developer, set `EXPO_PUBLIC_CLERK_APPLE_ENABLED=true` in the selected environment and rebuild the native app. iOS uses Clerk's native Apple hook; Android uses the hosted Account Portal, and web uses Clerk browser OAuth.

Start the app in Expo Go for screen and hosted-auth checks:

```bash
npm start
```

Scan the terminal QR code with SDK 58 Expo Go. For native Google sign-in, create and install a new development build after adding Clerk's Google credentials and Native Applications registration, then start its QR server:

```bash
npx expo run:android
npm run start:dev-client
```

Build profiles are configured in `eas.json`. After creating the corresponding Android OAuth clients, store the public Web and Android Client IDs in the EAS `development`, `preview`, and `production` environments as appropriate. The Clerk Google Web Client Secret belongs only in the Clerk Dashboard's Google social connection credentials. Example Android builds:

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
- Clerk for identity and Google sign-in; Convex for authenticated backend data and server-side YouTube API calls.
- SQLite for on-device anonymous data, Expo SecureStore for auth session tokens, and Expo Sharing for inbound shared links.
- React Native WebView for the official YouTube embedded player.
- Expo ImagePicker and Localization for profile photos and device-region defaults.

Direct dependency versions are pinned in `package.json` and `package-lock.json`. Keep the Expo SDK-managed packages aligned with SDK 58 using `npx expo install`.

