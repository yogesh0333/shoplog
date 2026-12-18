# Shoplog

A two-screen React Native app for logging shop visits without a signal. Save a shop name and outcome, optionally add a note or storefront photo, and see today’s visits with their sync status.

[Watch the 21-second Android demo](docs/shoplog.mp4) · [Download MP4](https://raw.githubusercontent.com/yogesh0333/shoplog/main/docs/shoplog.mp4)

<img src="docs/today.png" alt="Today’s visits in airplane mode, with one pending visit and two synced visits" width="265"> &nbsp; <img src="docs/form.png" alt="Log visit form with an order and a restocking note" width="265">

## Install on Android

[Download Shoplog 1.0.0 APK](https://github.com/yogesh0333/shoplog/releases/download/v1.0.0/Shoplog-1.0.0-arm64-v8a.apk) · [Release notes and checksum](https://github.com/yogesh0333/shoplog/releases/tag/v1.0.0)

Open the APK on an ARM64 device running Android 7.0 or later. This standalone build works without Expo Go or a development server. For the offline test below, force-stop **Shoplog** and reopen it from the app launcher.

## Run from source on Android

Use Node 22.22.3 (pinned in `.nvmrc`), npm, and a running Android emulator with `adb` on your path. From the repo root on macOS or Linux, run

```sh
./run-android
```

The script installs locked dependencies on first use and opens Expo Go through localhost. Allow the initial downloads, including Expo Go for SDK 58 if prompted. Keep the terminal running so Expo Go can reload the JavaScript bundle over the emulator’s ADB connection, even in airplane mode. No API keys or backend are needed.

On Windows, run `npm ci` then `npm run demo`. For an iOS simulator on macOS, use `npm ci` then `npm run ios`. I tested the iOS version in Expo Go on an iPhone 17 simulator running iOS 26.1. With **Simulate sync failure** enabled, a visit stayed pending. After force-quitting and reopening Expo Go, the saved visit and note were intact and the visit synced automatically. The iOS test used a simulated endpoint failure. The airplane-mode test ran on Android.

## Try losing signal

1. Enable airplane mode on the emulator and turn Wi-Fi off. Wait for **Offline**.
2. Tap **Log visit**, fill in the shop and outcome, and tap **Save visit**. The row shows **Pending**. Tap it to expand the note or photo.
3. Force-stop Expo Go, then press **a** in the Metro terminal to reopen the app. The visit should still be pending.
4. Restore connectivity. The badge changes to **Synced** automatically.

To test a failing endpoint while online, tap **Online** and enable **Simulate sync failure**. Save another visit and expand the row after a second. It stays pending and shows the failed attempt. Disable the switch to retry immediately. The switch resets on launch.

## How it works

The [screens](src/screens) render visit data and send user actions to [useVisits](src/hooks/useVisits.ts), the view model. The [repository](src/repositories/VisitRepository.ts) owns the queries. The [database module](src/database/SQLiteDatabase.ts) creates the schema. [Services](src/services) handle connectivity, sync, the local endpoint and photos. Shared types, date helpers, UI components and styles live in `models`, `utils`, `components` and `theme`.

- [Storage](src/repositories/VisitRepository.ts) uses Expo SQLite. A single insert commits the visit, optional resized JPEG and pending state. The form closes only after that write succeeds. The list uses local midnight boundaries. The queue covers every day.
- [Sync](src/services/SyncService.ts) sends one visit at a time. The local stub records a receipt keyed by the visit UUID. Only an acknowledgement marks the visit synced. If the app stops between those writes, replaying the same UUID is safe. **Synced** means the demo stub accepted the ID. There is no remote backup.
- [Lifecycle](src/hooks/useVisits.ts) checks the queue on launch, save, foregrounding and reconnect. Failed attempts persist in SQLite and retry after 5, 10, 20 seconds and so on, up to five minutes. Other visits can proceed while one waits. **Retry now** bypasses the delay.

## Checks

```sh
npm run check
```

This runs TypeScript and [five tests](tests/visits.test.ts) against Node’s SQLite, including reopening a file, replay after a lost acknowledgement, timed retries, day boundaries, concurrent saves and manual recovery. Node 22 may print experimental API warnings.

I also used a Pixel 4a emulator running Android 16 to save a camera photo and note offline, force-stop and reopen the app, restore signal, and simulate an endpoint failure. The demo uses fictional shops.

## What I’d change next

Retries run while the app is open. If an agent gets signal on the way home and never reopens the app, uploads wait. I’d schedule the same durable queue with the OS for background delivery, with the server enforcing the same UUID-based deduplication.
