# Safadi Animation Studio

A 2D cartoon animated entirely in code. Every frame is a pure function of time, painted on an HTML canvas in headless Chrome and encoded with ffmpeg. The architecture follows [PDoomVideo](../PDoomVideo): a storyboard, an animation guide, character rigs as functions, and a renderer that makes contact sheets for checking the work.

## Layout

| Path | What it is |
|---|---|
| [`characters/`](characters/) | One self-contained folder per character: `asset.js` (manifest), `README.md` (who they are, look, rig API), the rig code and reference art |
| [`locations/`](locations/) | One folder per set: `asset.js`, `README.md` (description, layout, spots, cameras), the 3D set code and reference art |
| [`scenes/`](scenes/) | One folder per series (`series.js`: title, category, scene order), and inside it one folder per scene: `asset.js` (title, cast, locations, optional synthesized music or audio), `README.md` (synopsis, script, shot list), `scene.js` |
| [`comics/`](comics/) | One folder per book (`book.js`: trim size, art style prompt & refs, comic order), and inside it one folder per comic: `asset.js`, `README.md`, `comic.js`, and optional `illustrated/` outputs |
| [`engine/`](engine/) | Shared code: drawing primitives and timing (`core.js`), 3D perspective (`persp.js`), speech bubbles (`callout.js`), studio intros (`intro.js`), shot transitions (`transitions.js`: storybook page flip, page curl, comic page zoom, dissolve, fade), comic layout & lettering (`comic.js`, `books.js`), scene/comic registry and frame dispatch (`timeline.js`) |
| [`registry.js`](registry.js) | The asset folder names, the scene series, comic books, and which series make the movie |
| [`studio.html`](studio.html) + [`studio/`](studio/) | **The studio**: browse scenes, comics, characters and locations; play; print PDFs; export MP4 right in the browser |
| [`serve.mjs`](serve.mjs) | Tiny local server for the studio (`npm run studio`) + local `/api/illustrate-comic` refinement route |
| [`render.mjs`](render.mjs) | Renderer: contact sheets, stills, clips, full frames, encoding, movie assembly |
| [`scripts/`](scripts/) | Shell & Node shortcuts: build scenes/movie/comics, illustrate comics with Gemini, preview, scaffold new assets |
| [`docs/HANDBOOK.md`](docs/HANDBOOK.md) | **Complete documentation:** moving to a new machine, architecture, full API, scenes, workflows, troubleshooting |
| [`docs/README.md`](docs/README.md) | Documentation index with setup guides, release notes, and design records |
| [`SERIES.md`](SERIES.md) | The series bible: premise, tone, look, and links to every character, set and episode |
| [`ANIMATION_GUIDE.md`](ANIMATION_GUIDE.md) | How to write a scene or rig, and the style rules |
| [`COMIC_GUIDE.md`](COMIC_GUIDE.md) | How to write, build, and illustrate comics (Studio blueprints → Gemini Nano Banana 2.1) |

## Project versioning

The version in [`package.json`](package.json) is the release version for the whole project, including the engine. The current version is `0.3.0`. See the [0.3.0 release notes](docs/releases/0.3.0__RELEASE_NOTES.md) for the Comics Creation Engine, Studio Comics UI, and Gemini illustration pipeline (and [0.2.0 release notes](docs/releases/0.2.0__RELEASE_NOTES.md) for earlier engine, Studio, export, and scene updates).

To prepare a release, update the package version and lockfile together without automatically committing or tagging:

```bash
npm version minor --no-git-tag-version   # for example, 0.2.0 → 0.3.0
```

Use `patch` for fixes, `minor` for new features, or an explicit version such as `1.0.0` for a major release. Run the relevant checks, commit the release changes, then tag that commit and publish release notes:

```bash
git tag -a v0.3.0 -m "Release 0.3.0"
git push origin v0.3.0
```

## Setup

You need Node.js 18+ and Google Chrome. ffmpeg comes with the project (`ffmpeg-static`), so a system install isn't needed. On a new machine, see [docs/HANDBOOK.md §2](docs/HANDBOOK.md#2-moving-to-a-new-machine).

```bash
npm install
node render.mjs --doctor      # checks Node, Chrome, ffmpeg and fonts, and renders a test frame
```

## Docker

Install Docker Desktop with Linux containers and Docker Compose v2. The image
includes Node.js 24, Chromium, ffmpeg, fonts, Git, and the Codex, Claude Code,
and Gemini CLIs. Internet access is needed for the build, AI services, and web fonts.

### Start the studio

Run Compose commands from the project folder, where `compose.yaml` lives.
For this checkout in PowerShell:

~~~powershell
cd C:\Users\samisaf\GitHub\2d-animation-studio
docker compose up --build -d studio
~~~

Open http://localhost:5173. The first build may take several minutes. Source edits
appear immediately through the project mount, and renders are saved in `out/`
on your computer. Container dependencies are stored in a separate Linux volume.

### Start the coding agents

Start both the studio and the tools container, then launch the CLI you want:

~~~sh
docker compose --profile tools up --build -d
docker compose exec agents codex
docker compose exec agents claude
docker compose exec agents gemini
~~~

Run each CLI in its own terminal. For a container shell, use
`docker compose exec agents bash`. Agents can edit the mounted project and run
rendering commands. Settings and logins persist in the `agent_home` volume.

For Codex account login:

~~~sh
docker compose exec agents codex login --device-auth
~~~

Open the printed URL on your computer and enter the code. Enable device code login
in your account or workspace settings if required. For Claude and Gemini, follow
their CLI login prompts. Use an API key if a browser callback cannot reach the container.

For API-key authentication, copy `.env.example` to `.env` (PowerShell:
`Copy-Item .env.example .env`) and fill in the relevant `OPENAI_API_KEY`,
`ANTHROPIC_API_KEY`, or `GEMINI_API_KEY`. Recreate the tools container after changing
keys with `docker compose --profile tools up -d agents`. Do not commit real keys.
The agents can read `.env` through the project mount.

For Codex API-key login:

~~~sh
docker compose exec agents sh -c 'printenv OPENAI_API_KEY | codex login --with-api-key'
~~~

Claude uses `ANTHROPIC_API_KEY`; in Gemini, select **Use Gemini API Key**.

### Default permissions

The tools container installs missing settings from
[`docker/agent-defaults/`](docker/agent-defaults/) into its persistent home directory:

| Agent | Default | Container settings file |
|---|---|---|
| Codex | Workspace writes, on-request approvals, outbound network access | `/home/node/.codex/config.toml` |
| Claude | Automatically accept file edits; other actions retain permission checks | `/home/node/.claude/settings.json` |
| Gemini | Automatically approve edit tools; other actions retain permission checks | `/home/node/.gemini/settings.json` |

Existing settings files and logins are preserved. To enable newly added templates,
rebuild with `docker compose --profile tools up --build -d agents`. If a settings
file already exists, merge the desired template values into it and restart the CLI.
Agents modify the actual checkout, so container isolation does not undo file edits.

### Render and check the environment

~~~sh
docker compose exec studio npm run doctor
docker compose exec studio node render.mjs --scene=scene01_juggling --sheet=1,4,8,12
docker compose exec studio node render.mjs --scene=scene01_juggling --clip=0:2
docker compose exec studio npm run movie
~~~

Inspect the doctor's output and `out/check/doctor.png`: the doctor currently exits
successfully even when a check fails.

### Updates and shutdown

After changing `package.json` or `package-lock.json`, refresh the shared dependency
volume; rebuilding alone does not replace its contents:

~~~sh
docker compose --profile tools stop
docker compose run --rm --no-deps studio npm ci
docker compose --profile tools up --build -d
~~~

Set `STUDIO_PORT` in `.env` to change the host port. Set `CODEX_VERSION`,
`CLAUDE_VERSION`, and `GEMINI_VERSION` to exact npm versions to pin the CLIs.
To refresh CLIs using `latest`, run `docker compose build --no-cache studio`,
then `docker compose --profile tools up -d`.

Stop the containers with:

~~~sh
docker compose --profile tools down
~~~

This preserves dependencies, settings, and logins. Adding `--volumes` deletes both
named volumes, including saved credentials. Rendered files in the checkout remain.

See [docs/DOCKER.md](docs/DOCKER.md) for standalone Docker commands and container details.

## The studio

```bash
npm run studio                                 # → http://localhost:5173
```

- **Scenes**: play/scrub with a shot timeline and audio preview; configure **shot transitions** (`Storybook page flip`, `Page curl`, `Comic book page` with configurable panel grids `2×1`–`3×3`, `Cross-dissolve`, `Warm fade`, plus pace `0.80–1.60 s` and reading/turn direction) and optional studio intros; **Export scene MP4** straight from the browser (WebCodecs; Chrome/Edge) at 720p to 4K; **Record voice-over** from your microphone while the scene plays, with an opening and outro sound and a VTT transcript. Scene 01 synthesizes music and cartoon dialogue from `scenes/scene01_juggling/asset.js`. **Copy play link** gives a URL such as `studio.html?scene=scene01_juggling&play=true` (preserving active intro and transition settings), which starts playback in a full-window view without the tools. If the browser blocks autoplay with sound, click **Tap for sound**; after the scene ends, **Replay with sound** starts it again.
- **Comics**: browse books and multi-page comics built from the same character rigs (`studio.html?comic=ice_skating`). Switch between **Studio (Code)**, **Illustrated (Gemini)**, and **Side by Side**, zoom **Full page** or panel-by-panel (chips, canvas click, or arrow keys), toggle **Fit page / Fit width** and lettering, print/save multi-page PDFs, or trigger local Gemini Nano Banana 2.1 refinement when running `npm run studio` with `GEMINI_API_KEY`.
- **Movie composer**: choose scenes, set in/out points, reorder or remove clips, preview the cut, and export the selected movie as MP4. The composition is saved in this browser.
- **Characters**: every pose (on paper or standing in a location at true scale) and the full model sheet, next to the reference art. Choose **Backdrop → Transparent** for a checkerboard preview and transparent PNG snapshots or GIF exports, including model sheets. **Export SVG** downloads the current animation frame as editable vector paths on a transparent 1920×1080 canvas. Pose view exports the selected pose at the current zoom; model-sheet view exports the model-sheet poses (excluding fight poses). Backdrops, grain, and sheet labels are omitted. Canvas glow/shadow and additive blending effects may look different, and text props use fonts installed in the viewer.
- **📄 Docs**: each asset's `README.md` (description, script, shot list, API) beside its preview, cross-linked (a scene ↔ its cast ↔ its locations); project docs in the sidebar.
- **Locations**: fly a camera through the set (presets, sliders, drag/wheel, WASD, **⇄ Reverse** for a reverse angle), drop a character on a spot for scale, and **Copy camera** as code for your scene.

## Compile a scene to video from the command line

```bash
scripts/build_scene.sh scene01_juggling        # → out/scene01_juggling/scene01_juggling.mp4
```

The script paints every frame in parallel into `out/<scene>/frames/`, then encodes 1080p H.264. A scene with `music` or `dialogue` in its `asset.js` gets a synthesized soundtrack; otherwise an optional audio file is used, or a silent track if neither exists.

## Synthesized music

Scene 01's `asset.js` contains a human-readable music prompt plus a deterministic score: tempo, melody motif, chord progression, energy sections, and cues tied to actions. The prompt describes the intended sound; the score fields produce it consistently during playback, scrubbing, movie trims, and exports. Add a `music` object to another scene manifest to use the same synthesizer without supplying an audio file.

## Cartoon voices

Scene 01 also has a `dialogue` list in its `asset.js`. Each line supplies the bubble text, speaker, start time, typing speed, and hold time. Jester's `voice` in `characters/jester_fester/asset.js` defines his pitch and tone. The soundtrack synthesizer makes short vowel-like syllables as the words appear, and lowers the music during speech. The bubbles remain responsible for the actual words. Playback and both MP4 exporters use the same rendered soundtrack. Add matching `dialogue` entries and a character `voice` profile to try this in another scene.

**Recorded voices (Gemini TTS):** a scene can replace the cartoon syllables with real speech. Add `tts: { model, voice, style }` to its `asset.js`, list `voice.js` in its `files`, and run `node scripts/tts_gemini.mjs <scene>` with `GEMINI_API_KEY` set. The script records each line (cached in `scenes/<scene>/voice/`), writes `voice.js`, and re-times the dialogue so each bubble types while its line is spoken. Scene 27 uses `gemini-3.1-flash-tts-preview` with the Charon voice.

Every scene with spoken bubbles now uses the same vocalization system. Fester sounds bouncy, Pearl clipped and regal, Safadi measured and warm, Housam quick and percussive, and Alma melodic. Dragon has a gentle low voice profile ready for a future spoken line. Scene 06 is a 110-second lesson outside DCES.

```bash
scripts/build_movie.sh                         # every scene in REGISTRY.movie, joined → out/movie.mp4
```

## Preview while animating

```bash
scripts/preview.sh studio                      # same as npm run studio
scripts/preview.sh sheet scene01_juggling 1,5,9.5,14,21.6,28.9
scripts/preview.sh clip scene01_juggling 20:26
```

## Build & illustrate comics

```bash
npm run comic:build -- ice_skating --panels --pdf       # Studio PNGs, clean panel PNGs, and print PDFs
npm run comic:illustrate -- ice_skating --dry-run       # inspect refs, aspect ratio, and cache hash
GEMINI_API_KEY=... npm run comic:illustrate -- ice_skating  # refine with Gemini Nano Banana 2.1
```

See [COMIC_GUIDE.md](COMIC_GUIDE.md) for the full `book.js`, `asset.js`, and `engine/comic.js` authoring guide.

## Add new things

```bash
scripts/new.sh character princess_petunia     # characters/princess_petunia/ {asset.js, README.md, rig} + registry
scripts/new.sh location castle_kitchen        # locations/castle_kitchen/ {asset.js, README.md, set} + registry
scripts/new.sh series auditions "Professor Safadi Studio"   # scenes/auditions/series.js + registry (add to movieSeries for the movie)
scripts/new.sh scene auditions scene45_auditions  # scenes/auditions/scene45_auditions/ {asset.js, README.md, scene.js} + series.js
scripts/new.sh book family_tales "Sami's Studio"            # comics/family_tales/ {book.js, style_refs/} + registry
scripts/new.sh comic sami_and_jenna snow_day                # comics/sami_and_jenna/snow_day/ {asset.js, README.md, comic.js} + book.js
```

Each new folder is self-contained: describe the asset in its `README.md` (for a scene: synopsis, script, shot list), put reference art in the folder and list it in `asset.js`, then write the code. See [ANIMATION_GUIDE.md](ANIMATION_GUIDE.md) and [docs/HANDBOOK.md §8](docs/HANDBOOK.md#8-assets-characters-locations-scenes).

> **Note on Naming Conflicts:** All character, location, and scene scripts are loaded into the same global environment without module isolation (no `import`/`export`). To avoid naming collisions that can cause scripts to silently overwrite each other or throw syntax errors, always namespace your internal helper functions and constants (e.g., prefixing them with `sm` for Sami, `sf` for Safadi, etc.) instead of using generic names.

## Embed a scene in a web page

Select a scene in the studio and choose **Export JavaScript (without sound)** or
**Export JavaScript (with sound)**. Each download includes the drawing engine,
shared character and location code, the selected scene, and embedded fonts.
The sound version renders the scene's music and cartoon voices during export and
embeds the finished WAV soundtrack (or its existing audio file). Long tracks render
in short overlapping sections to keep soundtrack preparation responsive. Downloaded players
need no audio synthesis: Unmute starts the embedded track at the current scene time.
Sound exports take longer to create and contain the full audio data, making them
larger than silent exports. The silent version keeps speech bubbles and omits audio. No studio server, CDN, or extra files are required by the downloaded player.
Export from the studio served by npm run studio; font embedding needs an internet
connection during export. A failed font or soundtrack download stops the export.

Put the downloaded JavaScript file beside index.html (or use its correct relative
path), then embed it with the following. Use your actual exported filename:

~~~html
<div id="animation"></div>
<script src="scene01_juggling.silent.js"
        data-mount="#animation" data-loop="true"></script>
~~~

The script mounts its own scene, so no scene identifier is needed. This also works
with async or defer and scripts placed in the head: it waits for the page content.
Set data-autoplay="false" or data-controls="false" as needed.

For manual control of a single export, load the script before calling:

~~~javascript
const player = await MyScene.mount('#animation', { loop: true });
// player.pause(); player.seek(8); await player.play(); player.destroy();
~~~

MyScene always refers to the most recently loaded export. For multiple exports,
use SafadiScenes['the-exact-scene-id'].mount(...). The scene ID is printed in the
first line of the downloaded file and is available as MyScene.id. For IDs containing
hyphens, use bracket notation. Do not keep scene01_juggling in manual code when
loading a different scene. An undefined mount error means that scene ID is absent
from the registry, or the downloaded script has not loaded yet. Check the script
filename/path and browser Network/Console errors. With manual code and async/defer,
wait for the script load event before calling mount.


For sound, change the script filename to scene01_juggling.with-sound.js.
Exported players start **muted**, play immediately without waiting for sound
preparation, and provide compact Play/Pause, a seek slider,
elapsed/total time, Mute/Unmute, and playback speed (0.5x–2x). Silent exports
disable the sound button. Re-export existing files to get the updated controls.
Use `data-muted="false"` to start with sound or `data-speed="1.5"` for a different
initial speed. Browsers may block audible autoplay; click Play to enable sound.
Each mount has independent playback and drawing state; several scenes or instances
can coexist. mount returns a promise for a player with play, pause, seek(seconds),
destroy, setMuted(boolean), setPlaybackRate(number), canvas, currentTime, duration,
playing, muted, and playbackRate. Manual mount options also accept muted (default
true) and playbackRate (default 1; supported range 0.25–4). Set autoplay: false for a still
first frame, or controls: false when providing your own controls. The canvas scales
to the container's width. Loading both variants for the same scene makes the last
loaded variant the one used by subsequent mounts.


## Robo Invader · The Ultimate Edition

Open [The Ultimate Edition](games/robo-invaders/index.html) directly in your browser or from the studio’s **Arcade** menu. Inspired by the game in **Scene 32 · Screen Time**, this edition stars King Neptune with rainbow trident blasts, red-eyed Robo-Safadis, a purple starfield, and a monitor frame. Move with arrows or A/D, hold Space to fire, and press P to pause; touch controls are included.

All seven arcade games are also available as a native phone app in [`arcade_app`](arcade_app/README.md), built with Flutter.

Run `npm run build:game` to rebuild. Share `index.html`, `style.css`, and `runtime.js` together for offline play. See the [The Ultimate Edition README](games/robo-invaders/README.md) for source and verification commands.
