This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## TechShelf quality-control checklist

Before changing the app:

- Inspect the relevant existing routes, components, configuration, and tests before editing.
- Check Git status and preserve all existing user changes. Do not reset, discard, or overwrite unrelated work.
- Extend working features and components rather than rebuilding them. Keep the approved TechShelf navy/cyan design, branding, navigation, and behavior.
- Keep changes inside `satowork/` unless the user explicitly authorizes a different project.

After changing code:

- Run `npx tsc --noEmit` and `npm run lint`.
- Run `npx expo install --check` when dependencies or Expo configuration change.
- Run existing automated tests and relevant Expo exports/build checks for the affected platform.
- For UI changes, inspect the affected route at appropriate mobile and web viewport sizes; check navigation, overflow, loading/error/empty states, and real interactions.
- Verify the feature at runtime where possible. A successful compile or export alone does not prove user-visible behavior works.
- Preserve useful local test evidence, but keep generated browser screenshots, traces, logs, and similar artifacts out of Git and EAS build uploads.
- Report only checks actually run. Distinguish passed, failed, partially tested, and not tested behavior; identify platform, credential, device, and service limitations.
- List the files changed and explain remaining issues or manual setup. Never expose credential values in output or logs.
