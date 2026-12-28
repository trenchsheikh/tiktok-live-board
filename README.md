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

- **8 Starter Meme & Sound Pads** (zero downloads required, synthesized via Web Audio API + animated SVG graphics):
  - Vine Boom, MLG Airhorn, Level Up, Coin Combo, Radar Ping, Crowd Cheer, Dramatic Sting, Bruh Drop
- **Custom Meme & Sound Uploads:**
  - Click **+ Add Custom Meme / Sound** in `/deck` to upload your own `.gif`, `.webp`, `.png`, `.jpg`, `.mp4`, `.webm`, `.mp3`, `.wav`, or `.ogg` files (saved locally in `public/media/uploads/`).
- **Smart Auto-Reactions & Cooldowns:**
  - Automatic alerts for **New Follows**, **Like Milestones** (default every 50 likes), **Like Goal Reached** (auto-rolls over), and **Gift Coin Tiers** (Small 1-9, Medium 10-99, Big 100+).
  - Ignores unfinished TikTok gift streak updates (`repeatEnd: false`) so gifts never double-fire.
  - Sequential alert queue on `/overlay` so two sounds never talk over each other, with **Skip Alert** and **Clear Queue** controls.
- **Built-in Chat Commands:**
  - `!boom`, `!horn`, `!hype`, `!bruh`
- **Live `fhilo.io` Opportunity Radar:**
  - Viewers type `!hackathon`, `!job`, or `!grant` (with optional region like `!hackathon global` or `!job UK`) to pull a live opportunity card from `https://www.fhilo.io/api/discover` straight onto your stream. Toggle on/off anytime in Stream Settings.

## Running Tests

```bash
npm test
```

## Notes

- Settings and custom pads persist locally in `data/board-config.json` (gitignored).
- Uploaded media files live in `public/media/uploads/` (gitignored).
- To change the port, run `PORT=4000 npm start`.
