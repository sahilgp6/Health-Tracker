# Health Tracker

A private health app that runs inside a photoreal mountain world: a smoke-free journey, recovery and sleep from Apple Health, workouts and a craving SOS. It runs as a Home Screen web app, works fully offline, and keeps all data encrypted on the phone.

## Install

1. In this repo on GitHub, go to **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
2. On iPhone, open `https://sahilgp6.github.io/Health-Tracker/` in **Safari**.
3. Tap **Share → Add to Home Screen**, then open the app from the Home Screen.
4. On the first open it downloads everything, about 50 MB. After that it opens instantly and works with no signal.

## What's inside

- **Home:** recovery ring, load, sleep, smoke-free stats, water and caffeine, danger hours, resting heart rate trend, and a scroll-driven recovery journey.
- **Quit plan:** a quit date. If the date is ahead of you, the app tapers you to it. A slip is logged without shame and the clock keeps your progress.
- **Train:** swipe to log or swap, drag to reorder, progression of +2.5 kg when you hit the top of the range, hotel-gym swaps, a weekly report, and editable splits.
- **SOS:** a liquid-glass breathing orb and a wipe-the-smog game. Each beaten craving is logged with its trigger.
- **Moments:** milestones, personal bests and the morning sunrise reveal.
- **Apple Health sync:** see `docs/apple-health-sync.md`.
- **Privacy:** data is encrypted with AES-GCM in IndexedDB using a key that never leaves the device. The optional Face ID lock and encrypted backup files are in Settings.

## Files

- `index.html`, `js/app.js`: the app
- `sw.js`: offline cache
- `a/`: images, videos and the exercise library
- `worker/worker.js`: the Cloudflare Worker for Health sync

## Credits

Design tokens (type scale, text levels) informed by the Sitepeel DESIGN.md library (sitepeel.dev, CC BY 4.0).

## Releasing

Run `python3 tools/build.py` after changing anything in `a/` so media URLs get new content hashes.
