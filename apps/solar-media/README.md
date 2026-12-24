# Solara

A browser library in the HASIB workspace at `apps/solar-media` for solar demonstrations and motivational talks. Select English, አማርኛ or العربية in the header. The language is saved locally and Arabic switches the document to RTL.

## Run

Use Node 22.14+ and pnpm. From the HASIB root run `pnpm --filter solar-media install --frozen-lockfile`, then `cd apps/solar-media` and `pnpm dev --host 127.0.0.1 --port 5187 --strictPort`. Open http://127.0.0.1:5187. The same browser profile, hostname and port must be used to see previously saved entries.

- `pnpm test` runs parser, URL and localization tests.
- `node tools/browser.mjs` uses installed Chrome in a temporary profile. The YouTube clock is simulated. No Google login or external clip is needed.
- `pnpm build` builds dist. Serve it over HTTP(S), with the site at the origin root.
- `node tools/render.mjs` re-records the three original silent 12-second illustrations using Chrome. The output bar demonstrates relative variation only.

## Curate solar videos

Select **Solar energy → Add video**. Select multiple MP4 or WebM files together, or supply a title and one HTTPS link ending in .mp4, .webm or .m3u8. Batch imports use filenames. Choose a category and save. Open a card to play, seek, change volume or enter fullscreen with native browser controls.

For local HLS, copy the complete playlist and associated segments under public/local/ and add a path like `/local/lesson/master.m3u8`. Keep relative paths intact. The app uses native HLS when available, otherwise it loads hls.js on demand. Cross-origin streams need CORS on the playlist, variants and segments. Playback depends on browser codec support.

**Private media:** public/local/ is ignored by Git but Vite serves and copies public files into dist. Remove private files before building for deployment. Prefer file attachment for private clips. Do not paste sensitive or signed URLs.

## Motivation and Amharic captions

1. Open **Motivation → Add a talk**. Give it a title and paste only the official HTTPS embed URL from YouTube's Share → Embed, for example `https://www.youtube.com/embed/VIDEO_ID` with a real 11-character ID. The app keeps the ID and discards URL parameters.
2. Optionally attach a UTF-8 .vtt or .srt file or link a CORS-enabled HTTPS caption source. A sample file is in examples/. Paste an Amharic transcript for use when a timed track cannot load.
3. Open the card. Use the official player's controls. Toggle the separate captions below it or read the transcript. When no separate transcript is supplied, the text comes from the loaded cues. Custom captions are outside the iframe and do not appear in YouTube fullscreen.

Entries start empty in Motivation. Use content you are allowed to embed and tracks you have permission to use. Opening a talk contacts YouTube via its official IFrame API. Availability depends on the publisher, browser and region. No scraping, video downloads, DRM workarounds, API keys or custom playback endpoints. Use a normal HTTP(S) referrer. See [YouTube terms](https://www.youtube.com/t/terms) and [embedded player requirements](https://developers.google.com/youtube/terms/required-minimum-functionality).

## Storage

Media entries and attached files stay in this origin's IndexedDB. External media and linked captions remain on their source servers. There is no account, sync or remote upload. Clearing site data, browser eviction or running out of quota may remove data or prevent imports. Keep originals. Use Remove in an imported entry to discard the browser copy.
