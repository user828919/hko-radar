# HKO Radar Worker by Codex

A small Cloudflare Worker that shows Hong Kong Observatory radar images for three ranges on one page:

- 64 km
- 128 km
- 256 km

The page uses one shared time slider. The right side is the latest available image, and the left side starts about 3 hours earlier. The slider has 30 six-minute positions.

## How It Works

HKO radar images use this URL format:

```text
https://www.hko.gov.hk/wxinfo/radars/rad_<range>_png/2d<range>nradar_<YYYYMMDDHHmm>.jpg
```

Example:

```text
https://www.hko.gov.hk/wxinfo/radars/rad_064_png/2d064nradar_202605211612.jpg
```

Images are expected every 6 minutes:

```text
00, 06, 12, 18, 24, 30, 36, 42, 48, 54
```

## Controls

- Drag the slider to change all three radar images by time.
- Click the left arrow to view the previous image time.
- Click the right arrow to view the next image time.
- The page refreshes every 6 minutes.

The slider changes images immediately and does not check for 404 errors. The arrow buttons check that all three images exist before moving.

## Local Development

Install dependencies:

```sh
npm install
```

Run the Worker locally:

```sh
npm run dev
```

Then open:

```text
http://127.0.0.1:8787
```

## Deploy

Deploy to Cloudflare Workers:

```sh
npm run deploy
```

The Worker entry file is:

```text
src/index.js
```
