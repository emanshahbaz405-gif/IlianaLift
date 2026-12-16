# IlianaLift Android App

## Architecture

The Android app packages the existing React + TypeScript application in `engineering-app/` with Capacitor. It does not create a second project-management frontend, API, authentication system, or database.

- Frontend source: `engineering-app/`
- API: existing Cloudflare Worker at `https://api.ilianalift.ir`
- Database: existing Cloudflare D1 database through that Worker
- Native wrapper: Capacitor Android
- Android application ID: `ir.ilianalift.app`

When running as a native Android app, the existing application opens directly on its authenticated project dashboard. The existing website keeps its normal homepage entry point and routing.

## Session and API origin

Capacitor Android is configured to use the secure `https://localhost` WebView origin. The Worker CORS allow-list includes this exact origin and continues to require credentialed requests. The generated Android `MainActivity` enables third-party cookies for its WebView because the existing API session is an HttpOnly, Secure, SameSite=None cookie hosted on `api.ilianalift.ir`.

Do not remove the HttpOnly/Secure cookie attributes or replace the existing session model with local-storage tokens.

## Build locally

Requirements: Node.js 22, Java 21, Android SDK, and Android platform tools.

From `engineering-app/`:

```bash
npm ci
npm run build
npm run android:prepare
cd android
./gradlew assembleDebug
```

The debug APK is produced at:

```
engineering-app/android/app/build/outputs/apk/debug/app-debug.apk
```

The Android project is generated reproducibly by `scripts/android/prepare.sh`; native customizations should be added to that script or to tracked Capacitor configuration so they survive regeneration.

## GitHub Actions

Workflow: `.github/workflows/android-apk.yml`

It runs on relevant changes pushed to `main` or manually through GitHub Actions. A successful run uploads `IlianaLift-Android-debug` as a downloadable artifact for 14 days.

A successful compilation alone is not final device acceptance. Before release, verify on a physical Android device:

1. Login with email and phone-number flows.
2. Session persistence after app restart and logout behavior.
3. Admin, partner, and customer role-based access.
4. Project listing, creation, opening, editing, and saving.
5. Partner assignment and permission enforcement.
6. Image and 3D model loading, including large CAD projects.
7. Network loss, retry behavior, keyboard layout, RTL, and safe-area handling.

## Scope of this phase

This phase adds the native Android wrapper and a repeatable debug APK build. Push notifications, camera/file picker integrations, share sheet, biometric unlock, deep links, and signed release APK/AAB are later phases and must be implemented without changing the existing web experience or creating a second backend.
