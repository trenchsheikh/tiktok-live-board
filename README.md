# TikTok Live Board

A lightweight, self-hosted **Soundboard + Meme GIF Alert Board + Live `fhilo.io` Opportunity Radar** built for **TikTok LIVE Studio** and **OBS**.

Run it locally on your PC for zero-latency audio and GIF alerts with zero third-party watermarks.

## Quick Start (Windows / Mac / Linux)

Requirements: **Node.js 18+**

```bash
git clone https://github.com/trenchsheikh/tiktok-live-board.git
cd tiktok-live-board
npm install
npm start
```

Open:
- **Control Deck:** `http://localhost:3456/deck`
- **Live Overlay (Browser Source):** `http://localhost:3456/overlay`

## Set Up in TikTok LIVE Studio

1. Start the app with `npm start` on your PC.
2. In **TikTok LIVE Studio**, choose **Portrait (1080x1920)** for full-screen mobile reach.
3. Click **Add Source -> Link (Browser Source)** and paste:
   ```text
   http://localhost:3456/overlay
   ```
4. Place the overlay in the **top third** of the frame (so TikTok chat comments at the bottom do not cover your alerts).
5. Wear earbuds/headphones plugged into your PC so your mic does not echo your sound effects.
6. Use the **Simulate Live Events** buttons in `/deck` (`Test Follow`, `Test +50 Likes`, `Test Rose`, `Test Big Gift`, `Test !hackathon`) to verify audio and visuals before going Live.
7. When you go Live, type your TikTok `@username` in `/deck` and click **Connect**.

## Features

- **Full `myinstants.com` Soundboard (All Sounds):**
  - Browse **Trending** (12 regions), **TikTok Trends**, **Memes**, **Viral**, **Reactions**, **Sound Effects**, **Best All-Time**, **Just Added**, **Games**, **Anime & Manga**, **Movies**, **Music**, **Pranks**, **Television**, **Sports**, **Politics**, and **WhatsApp** with infinite pagination.
  - **Live Search** across every sound on `myinstants.com` straight from `/deck`.
  - **1-Click Fire & Pin:** Click any sound button to fire it live on `/overlay`, click **Test** to preview locally, or click **+ Pin** to save it permanently into your **Pinned Deck** and map it to Follows, Likes, Gifts, or Chat Rules.
  - **Local Audio Proxy & Disk Cache:** Sounds stream through `/api/myinstants/audio` and cache locally in `data/myinstants-cache/` for instant repeat playback with zero CORS issues (plus automatic Web Audio synth fallback if offline).
  - **Stop SFX & Deck Monitor:** Cut long sound effects immediately across `/deck` and `/overlay`, or toggle local deck audio monitoring.
- **16 Pre-Pinned Meme & Animal Pads** (backed by real MyInstants MP3s + built-in offline synth fallback):
  - **Animals:** Dog Bark, Cow Moo, Cat Meow, Frog Ribbit, Duck Quack, Rooster Crow, Goat Scream
  - **Comedy & Stream Classics:** Fart Poot, Sad Trombone, Cartoon Boing, Vine Boom, MLG Airhorn, Bruh Drop, Level Up, Coin Combo, Crowd Cheer
- **Live Like Goal Editor:**
  - Change your Like Goal target directly from the main bar (type any amount or click `100`, `500`, `1K`, `5K` + **Set Goal**) and your `/overlay` updates instantaneously.
- **Custom Meme & Sound Uploads:**
  - Click **+ Sound** in `/deck` to upload your own `.gif`, `.webp`, `.png`, `.jpg`, `.mp4`, `.webm`, `.mp3`, `.wav`, or `.ogg` files (saved locally in `public/media/uploads/`).
- **Smart Auto-Reactions & Cooldowns:**
  - Open **Rules** to map **New Follows**, **Like Milestones**, **Goal Reached**, and **Gift Coin Tiers** (Small 1-9, Medium 10-99, Big 100+) to any pinned or custom pad.
  - **Guaranteed Gift Audio:** Every gift (even a 1-coin Rose or rapid back-to-back streak) fires immediately with zero cooldown and never drops or plays silently.
  - Sequential alert queue on `/overlay` (gifts are protected from eviction) with **Skip**, **Clear**, and **Stop SFX** controls.
- **Built-in Chat Commands:**
  - `!sound <anything>` or `!sfx <anything>` — searches `myinstants.com` live and plays the top matching sound on stream!
  - Quick commands: `!dog`, `!moo`, `!cat`, `!frog`, `!quack`, `!goat`, `!fart`, `!boom`, `!horn`, `!bruh`
- **Live `fhilo.io` Opportunity Radar:**
  - Viewers type `!hackathon`, `!job`, or `!grant` (with optional region like `!hackathon global` or `!job UK`) to pull a live opportunity card from `https://www.fhilo.io/api/discover` straight onto your stream. Toggle on/off anytime at the bottom of the activity feed.

## Running Tests

```bash
npm test
```

## Notes

- Settings and pinned/custom pads persist locally in `data/board-config.json` (gitignored).
- Cached MyInstants MP3s live in `data/myinstants-cache/` (gitignored).
- Uploaded media files live in `public/media/uploads/` (gitignored).
- To change the port, run `PORT=4000 npm start`.
