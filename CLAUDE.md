# CLAUDE.md

## Zweck / Purpose
"Saxophone Trainer": a local, browser-only practice app for B♭ tenor saxophone. It shows notes, listens through the microphone (YIN pitch detection) and stores results only on the device. Pages: note-reading trainer, melodies, statistics, pitch-detection page. No audio leaves the device, with one exception: the optional voice control on the melody page (see Conventions).

## Stack
- SvelteKit 2 + Svelte 5 (runes) + TypeScript (strict) + Vite 6, `adapter-auto`
- Node 20.19+ / 22.12+

## Commands
- `npm ci` / `npm install`: install dependencies
- `npm run dev`: dev server, HTTPS via `@vitejs/plugin-basic-ssl` (self-signed certificate, needed for `getUserMedia` on iPad), `--host 0.0.0.0`, port 5173. `.claude/launch.json` points to `https://localhost:5173`
- `npm run build`: production build (Panda's `test` step)
- `npm run check`: `svelte-check` (Panda's `lint` step)
- `npm run video:trainer|video:melodie|video:stimmen`: Playwright scripts that record tutorial videos
- `npm test`: Vitest, runs all unit tests once (`vitest run`); `npm run test:watch`: watch mode

## Structure
- `src/lib/audio`: `yin.ts` (pitch algorithm), `PitchDetector` in `pitch-detector.svelte.ts`, `melody-player.svelte.ts`, `voice-control.svelte.ts` + `voice-commands.ts` (optional voice commands)
- `src/lib/music/notes.ts`: MIDI numbers, German note names, `TENOR_SAX_TRANSPOSITION = 14`
- `src/lib/trainer`: `TrainingSession` (`session.svelte.ts`), `results-store.ts` (IndexedDB), `statistics.ts`
- `src/lib/pieces`: melody data and `piece-session.svelte.ts`
- `src/lib/components`: hand-drawn SVG staff (`Staff`, `NoteGlyph`, ...), no notation library
- `src/routes`: `/` trainer, `/stuecke` melody list, `/stuecke/[id]` play a melody, `/statistik` statistics, `/tonerkennung` pitch detection
- `videos/`: Playwright scripts for tutorial videos. They need the dev server running and write to `videos/out/`

## Conventions
- `ssr = false` is set globally in `src/routes/+layout.ts` (microphone and Web Audio need the browser).
- Reactive logic lives in classes in `*.svelte.ts` files using `$state`. Pages only wire the pieces together (detector → session → components).
- Components use `$props()` with a local `type Props`, `{@render children()}`, `$derived` / `$effect`.
- Imports use the `$lib/...` alias.
- Internal calculations use MIDI numbers (C4 = 60). "Written" (notiert) and "sounding" (klingend) pitch are kept apart.
- Persistence: IndexedDB for attempts (`results-store.ts`, promise-wrapped), `localStorage` for small UI settings.
- UI text and code comments are in German. Each file starts with a header comment explaining the "why". Constants are `UPPER_SNAKE_CASE` with a JSDoc line.
- Plain scoped `<style>` in each component. Global styles (dark theme, `.checkbox`) live only in `+layout.svelte`.
- Tests live as `*.test.ts` next to the code and cover pure functions only (no runes classes, IndexedDB, Web Audio or components). Test text is German.
- Voice control (`voice-control.svelte.ts`, melody page only) uses the browser's Web Speech API, so the browser vendor (Apple on iPad) evaluates the audio. It is off by default, and in Chromium it is only offered with on-device recognition (`processLocally`), so no audio goes to Google.
- No external UI or notation libraries.
- Never commit `.env`. `.env.example` documents the ElevenLabs keys, which only the videos use.

## Panda
`.panda/config.yml`: install = `npm ci`, test = `npm test && npm run build`, lint = `npm run check`.
