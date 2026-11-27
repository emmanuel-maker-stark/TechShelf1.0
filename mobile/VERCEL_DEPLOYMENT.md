# Deploying the Expo app to a separate Vercel project

This guide is for the Expo application in `mobile/`. It must be deployed as a **new Vercel project** connected to this existing GitHub repository (`emmanuel-maker-stark/TechShelf1.0`). Do not change or reconfigure the existing TechShelf website project or its `techshelf.vercel.app` domain.

## Vercel project settings

Create a separate Vercel project and import the existing GitHub repository. Use these settings:

- **Root Directory:** `mobile`
- **Framework Preset:** Other
- **Install Command:** `npm ci`
- **Build Command:** `npx expo export --platform web`
- **Output Directory:** `dist/client`
- **Node.js version:** 24.x (compatible with the locked Expo server adapter dependencies)
- **Production Branch:** `main` (confirm this in the new project's Git settings)
- **Preview Deployments:** enable for pull requests and non-production branches

Keep the `vercel.json` configuration enabled. Expo's server output needs both the client files in `dist/client` and the server bundle in `dist/server`; the API function includes the server bundle and routes requests through Expo's Vercel adapter. Do not use a static-only deployment for this `web.output: "server"` build.

Choose a distinct, available Vercel project name and generated `*.vercel.app` domain. Do not assign or claim `techshelf.vercel.app` or `techshelf1.vercel.app`; those are associated with the existing official website.

## Environment variables

Configure only variables that the application needs, in the new Vercel project. The names declared in `.env.example` are:

- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID`
- `EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID`
- `EXPO_PUBLIC_CONVEX_URL`

Set Preview and Production values independently. Use a Clerk development/test publishable key for Preview and the appropriate production publishable key for Production. The two Google client IDs and Convex URL are currently declared in the example/configuration, but the checked `mobile/src` code does not currently call Google sign-in or initialize/use Convex. Configure those only when the corresponding feature is intended and its service setup is complete. These `EXPO_PUBLIC_` values are bundled into client code and must not contain secrets. Never add Clerk secret keys, Google client secrets, or private Convex credentials to these variables or the repository.

The present `mobile/src/app/_layout.tsx` wraps routes in Clerk only when `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` is provided; it does not implement sign-in UI or a Google sign-in flow. A successful deployment therefore does not by itself mean authentication is functional.

## Authentication and service configuration

Before enabling production Clerk authentication, confirm the production Clerk instance and its domain requirements with Clerk. Clerk production instances require a domain you control; a generated Vercel subdomain is not a substitute for owning/configuring a custom domain. Add the eventual public app origin to the relevant Clerk allowed origins/redirect settings only when the final deployment URL is known. Preserve the existing mobile callback scheme `techshelf` unless the authentication implementation and Clerk configuration are intentionally revised.

If Google sign-in is implemented later, configure Google as a Clerk social connection. Use the exact redirect URI supplied by Clerk in the Google Cloud OAuth client. Keep the Google client secret in Clerk's provider configuration; it does not belong in Vercel. The Android OAuth client must match the app's Android package and signing certificate. The current mobile source does not implement the sign-in flow, so do not treat the declared IDs as proof that OAuth is ready.

Convex is listed as a dependency and `.env.example` declares a URL, but no Convex client/provider use was found in the current `mobile/src` source. If Convex is added, configure the correct deployment URL per environment and review any HTTP Action CORS allowlist for the new public origin.

## Preview-first update workflow

1. Make the requested code change and keep it on a feature branch for significant work.
2. Run the checks below from `mobile/`.
3. Review `git status` and stage only the intended `mobile/` files. Do not stage the repository wholesale.
4. After approval, push the feature branch. Vercel should create a Preview Deployment; inspect it before merging.
5. After explicit approval, merge/push to the new Vercel project's configured production branch (`main`). Vercel will build and publish that project's deployment. This does not change the existing website project.

Commands for local verification:

```sh
cd mobile
npm ci
npm run lint
npx tsc --noEmit
npx expo export --platform web
```

After the separate Vercel project has been created and linked by its own project ID, preview deployment can use:

```sh
npx vercel link
npx vercel pull --environment=preview
npx vercel build
npx vercel deploy --prebuilt
```

Production deployment must be performed only after approval and review of the Preview Deployment. Prefer the Git integration's approved merge to the new project's production branch; it automatically builds that branch. If deploying manually instead, use:

```sh
npx vercel pull --environment=production
npx vercel build --prod
npx vercel deploy --prebuilt --prod
```

Do not run production commands until the project link is confirmed to be the **new Expo project**, not the existing official website project.

## Current readiness notes

- The deployment files in this folder are intended for a separate Vercel project; they do not change the existing website's settings.
- The production branch seen in this repository is `main`, tracking `origin/main`. Vercel's branch setting must still be confirmed on the new project's dashboard.
- No values are copied from local environment files into this guide. Add valid environment values in the new project's dashboard after it is created.
- Production Clerk authentication is blocked until a controlled custom domain and production Clerk setup are available. Google sign-in and Convex are not currently wired into the app source.
- The generated Vercel domain, project name, and Git/Vercel integration state can only be confirmed after the new project is created in the dashboard. No project has been created or deployed as part of this preparation.
