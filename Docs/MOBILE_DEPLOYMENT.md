# CrabWatch — Mobile App Guide

## Local Testing

### Prerequisites

1. **Node.js** >= 20.0.0
2. **pnpm** >= 8.0.0
3. **PostgreSQL** running (Docker or local)
4. **Azurite** (local Azure Blob emulator) — required for photo upload during local dev
5. **Development build** (`expo-dev-client`) — Expo Go is incompatible with React 19; use a development build instead
6. **Hoisted `node_modules`** (Windows) — the root `.npmrc` sets `node-linker=hoisted` so native CMake/Ninja build paths stay under Windows' 260-char limit. Don't switch back to pnpm's default isolated `.pnpm` layout or Android native builds break.

### Step 0: Start Azurite (Local Blob Storage)

The server uses Azure Blob Storage for photo uploads. For local development, run Azurite as an emulator:

```powershell
# Start Azurite (run in a separate terminal)
npx --package=azurite azurite --location C:\Works\CrabWatch\azurite-data --skipApiVersionCheck
```

> **Note:** The `--skipApiVersionCheck` flag is required because the Azure SDK may use a newer API version than Azurite supports by default.

Ensure `server/.env` has these settings for local blob storage:
```env
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1;
AZURE_BLOB_CONTAINER=crabwatch
```

### Step 1: Start the Backend Server

The mobile app needs the API server running locally:

```powershell
# From project root
pnpm install
pnpm --filter=server db:push
pnpm --filter=server db:seed
pnpm dev:server
```

Server should be running on `http://localhost:3001`. All API endpoints are versioned under `/api/v1/`.

> **Note:** The seed script uses `bcryptjs` (not `bcrypt`). If you see `Cannot find module 'bcrypt'`, check `server/prisma/seed.ts` imports.

### Step 2: Configure Environment

The mobile app already has a `.env` file with Firebase credentials. Verify the API URL:

```env
# mobile/.env
EXPO_PUBLIC_API_URL=http://localhost:3001/api/v1
```

> **Important for physical devices:** `localhost` on your phone refers to the phone itself, not your computer. If testing on a physical device, replace with your machine's LAN IP:
> ```env
> EXPO_PUBLIC_API_URL=http://192.168.x.x:3001/api/v1
> ```
> Find your IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux).

### Step 3: Start the Expo Dev Server

```powershell
cd mobile
pnpm dev
```

If Metro cache looks stale after dependency/config changes:

```powershell
# from project root
pnpm --filter=@crabwatch/mobile exec expo start --clear
```

This starts Metro bundler on port `8081` and prints a QR code.

### Step 4: Open on Your Device

> **Important:** Expo Go is incompatible with React 19. You must use a development build instead.

**Create a development build (first time only):**
```powershell
cd mobile
npx eas-cli build --platform android --profile development   # or --platform ios
```

1. **iOS**: Open the **Camera app**, point it at the QR code, tap the notification banner
2. **Android**: Open the development build app, scan the QR code directly
3. The app will load on your device

### Alternative: Run on Simulator/Emulator

**iOS Simulator (macOS only):**
```powershell
pnpm dev:ios
```

**Android Emulator:**
```powershell
# One command: builds (Gradle), installs, starts Metro, and launches
pnpm dev:android
```

**Android local-dev troubleshooting:**

- **`No matching variant... No variants exist`** (for libs like `react-native-maps`, `react-native-screens`, etc.): a stale RN autolinking cache is pointing at old `node_modules` paths. Delete it and rebuild:
  ```powershell
  Remove-Item mobile\android\build\generated\autolinking -Recurse -Force
  pnpm dev:android
  ```
  The cache only invalidates on `mobile/package.json` changes (not `pnpm-lock.yaml`), so a root-level reinstall won't refresh it.
- **`INSTALL_FAILED_VERSION_DOWNGRADE`**: the emulator has a newer EAS build installed. Uninstall it first, then reinstall:
  ```powershell
  adb -s emulator-5554 uninstall com.dsigncodehub.crabwatch
  ```
- **Manual install + launch** (if the `expo run:android` install step fails):
  ```powershell
  # Terminal 1 — Metro
  cd mobile; npx expo start --port 8081
  # Terminal 2 — install + launch
  adb -s emulator-5554 install -r mobile\android\app\build\outputs\apk\debug\app-debug.apk
  adb -s emulator-5554 shell monkey -p com.dsigncodehub.crabwatch -c android.intent.category.LAUNCHER 1
  ```

### Step 5: Test the App

1. **Login** — Use seed credentials:
    - `admin@crabwatch.my` / `Pa55w.rd`
    - `researcher@crabwatch.my` / `Pa55w.rd`
    - `citizen@crabwatch.my` / `Pa55w.rd`

> Password is controlled by `SEED_PASSWORD` env var (default: `Pa55w.rd`).

> **Note:** All API calls go through `/api/v1/` endpoints. The mobile app's `.env` should have `EXPO_PUBLIC_API_URL` including the versioned base path (e.g., `http://192.168.1.x:3001/api/v1` for physical devices).

2. **Test key flows:**
   - Home screen — view stats cards and quick actions
   - AI-Guided Capture — tap "New" tab → select coin series (Third/Second) → dorsal/ventral photos → AI analysis → review & submit
   - Analytics — view Gender Ratio, Size Frequency, CW50, Condition Index, Species Distribution, Temporal Trends charts, and Map tab with geographic distribution
   - Profile — view/edit user profile, view XP stats card
   - Logout — verify logout redirects to login screen

3. **Test dark mode:**
   - Toggle device between light/dark mode — verify all screens adapt
   - Check tab bar, status bar, and all screens for correct colors

4. **Test deep linking:**
   - Open `crabwatch://reset-password/<token>` from terminal or another app
   - Verify app opens to ResetPassword screen with token pre-filled
   - Test with app in foreground, background, and not running

5. **Test safe area:**
   - On iPhone with notch: verify tab bar not obscured by home indicator
   - On Android: verify tab bar at normal bottom position

8. **Test analytics map tab:**
   - Navigate to Analytics > Map tab — verify map renders centered on Malaysia
   - Verify status-colored markers (approved/pending/rejected)
   - Toggle gender filter — verify map updates
   - Tap marker — verify observation info card appears with species, gender, date, location
   - Tap photo in card — verify fullscreen photo modal opens

6. **Test dynamic type scaling (iOS):**
    - Go to Settings → Display & Brightness → Text Size
    - Increase text size to Large or Extra Large
    - Navigate through all screens and verify text scales appropriately
    - Verify no text overflow or layout breaking at maximum scale (2x cap)
    - On Android: verify text size remains at base values (no dynamic scaling)

7. **Test MD3 elevation:**
    - Navigate to screens with Card components (Home, Profile, Leaderboard, etc.)
    - Verify cards have consistent shadow/elevation
    - Test in both light and dark mode to verify shadows render correctly

3. **Role-based tabs (visible based on user role):**
   - **RESEARCHER**: "Researcher" tab — approve/reject pending observations
   - **ADMIN**: "Admin" tab — manage users, species, invites, and backups

6. **Test error handling:**
   - Disconnect network — verify offline banner appears
   - Invalid login — verify error messages display
   - Submit empty observation — verify form validation
   - AI analysis failure — verify fallback to manual observation form

### Troubleshooting

**Cannot connect to API server:**
```powershell
# Verify server is running
curl http://localhost:3001/health

# Check firewall allows localhost connections
# For physical devices, use your LAN IP instead of localhost
```

**Expo Go SDK version mismatch:**
- If you see "project is incompatible with this version of Expo Go", your Expo Go version doesn't match the project's SDK (54)
- Uninstall Expo Go and reinstall the latest version from the App Store / Play Store
- Alternatively, upgrade your project: `npx expo upgrade`

**Metro bundler won't start:**
```powershell
# Clear cache and restart
npx expo start -c
```

**App entry not found / app not registered:**
- Ensure `mobile/package.json` uses `"main": "index.js"`
- Ensure `mobile/app.json` uses `"entryPoint": "./index.js"`
- Ensure `mobile/index.js` registers the app root:

```javascript
import { registerRootComponent } from 'expo'
import App from './App'

registerRootComponent(App)
```

- Then restart with cache clear:

```powershell
pnpm --filter=@crabwatch/mobile exec expo start --clear
```

**Known Expo SDK 54 warnings:**
- `SafeAreaView has been deprecated`: migrate imports from `react-native` to `react-native-safe-area-context`
- `ImagePicker.MediaTypeOptions has been deprecated`: use `ImagePicker.MediaType` (or an array of media types)

**Module resolution errors:**
```powershell
# Ensure workspace dependencies are linked
pnpm install
```

**Camera/Location permissions denied:**
- Grant permissions in device settings or when prompted by the app
- iOS: Settings > Privacy > Camera/Location > CrabWatch

**App crashes on launch:**
```powershell
# Clear Expo cache and restart
rm -rf node_modules/.cache
npx expo start -c
```

---

## Publishing to App Stores

### Prerequisites
- **Android**: Google Play Developer account ($25 one-time fee)
- **iOS**: Apple Developer Program ($99/year)

### Build with EAS

```powershell
cd mobile

# Login and init (first time only)
npx eas-cli login
npx eas-cli init

# Build for stores
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production

# Build for internal testing (APK, no store required)
npx eas-cli build --platform android --profile preview
```

See `mobile/eas.json` for build profiles (development, preview, production).

### Submit to stores

```powershell
cd mobile

# Android — internal track (draft), then publish in Play Console
npx eas-cli submit --platform android --profile production --non-interactive

# Android — production track (draft)
npx eas-cli submit --platform android --profile prod --non-interactive

# iOS — uploads to App Store Connect (API key stored on EAS servers)
npx eas-cli submit --platform ios --profile production --non-interactive
```

Submit profiles in `mobile/eas.json`: `production` (Android internal track / iOS), `prod` (Android production track), `internal`, `alpha`.

### Store status (as of 2026-12-29)

- **Google Play: LIVE** — production track, package `com.dsigncodehub.crabwatch`
  - Listing: https://play.google.com/store/apps/details?id=com.dsigncodehub.crabwatch
- **App Store: UNDER REVIEW** — App Store Connect app id `6819166470` (build 17, 1.0.3). Do not link the App Store listing publicly until Apple approves it.

### Web download badges

The web app shows store download badges on the landing page hero, the public About page, and the dashboard About page (`web/src/components/StoreBadges.tsx`, URLs in `web/src/lib/storeLinks.ts`).

- Google Play badge is shown by default (live listing).
- The App Store badge is **hidden until iOS is approved**. To enable it, set `NEXT_PUBLIC_APP_STORE_URL=https://apps.apple.com/app/id6819166470` in the web app settings and redeploy — no code change needed. Set either `NEXT_PUBLIC_GOOGLE_PLAY_URL` / `NEXT_PUBLIC_APP_STORE_URL` to an empty string to hide that badge.

### ⚠️ ITMS-90725 — iOS 27 SDK deadline (April 2027)

Build 17 (1.0.3, Nov 2026) was built with the `macos-tahoe-26.5-xcode-26.6` image (iOS 26.5 SDK) and Apple returned the **ITMS-90725 warning**: starting **April 2027**, iOS/iPadOS apps must be built with the **iOS 27 SDK (Xcode 27+)** to be uploaded or submitted.

- The warning does **not** block the current submission — build 17 can be reviewed and released as-is.
- **Do not** switch the `eas.json` image pin to an Xcode 27 image now: Expo's docs state apps built on Xcode 27 images launch on iOS 27 only unless they use the UIKit scene lifecycle, and the recommended path for SDK 54 is to keep `auto` / `sdk-54` aliases.
- **Fix (Q1 2027, before the deadline):**
  1. Upgrade Expo SDK 54 → 57+ (supports Xcode 27 / iOS 27; on SDK 57 enable `ios.enableSceneSupport` in `expo-build-properties` if using Xcode 27 images)
  2. Rebuild with `image: "auto"` (or the then-current Xcode 27 image, e.g. `macos-tahoe-26.6-xcode-27.2`)
  3. Re-submit — the warning clears permanently

---

## Development Tips

- **Hot reload:** Changes to JS/TS files reload automatically in Expo Go
- **React DevTools:** Install React DevTools extension for debugging
- **Clear Metro cache** after dependency/config changes: `pnpm --filter=@crabwatch/mobile exec expo start --clear`
