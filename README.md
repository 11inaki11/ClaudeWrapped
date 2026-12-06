# Claude Wrapped

Your year with Claude, wrapped in colour. Like Spotify Wrapped, but with your
tokens, your projects, your tools, your late nights and your archetype.

A skill for Claude Code that turns the history already on your machine into
14 vertical images (1080×1920) and, if you want, a 75-second animated video.
Everything is computed locally. Nothing is uploaded.

![Five example slides made with demo data](docs/preview.jpg)

> Unofficial fan project. Not affiliated with Anthropic or Spotify.

## Install

You need [Claude Code](https://claude.com/claude-code), Node 18 or newer, and
Chrome, Edge, Brave or Chromium. The video also needs `ffmpeg`.

**As a plugin** (inside Claude Code):

```text
/plugin marketplace add 11inaki11/ClaudeWrapped
/plugin install claude-wrapped@claude-wrapped
```

**Or as a plain skill** (in a terminal):

```bash
git clone https://github.com/11inaki11/ClaudeWrapped.git
mkdir -p ~/.claude/skills
cp -R ClaudeWrapped/skills/claude-wrapped ~/.claude/skills/
```

On Windows, copy the `skills\claude-wrapped` folder into `%USERPROFILE%\.claude\skills\`.

## Use

Start a new Claude Code session and ask:

```text
Make my Claude Wrapped
```

or type `/claude-wrapped`. Claude asks whether you also want the video, runs the
generator, and tells you where the files are. You get a `claude-wrapped-<year>/`
folder with:

| File | What it is |
| --- | --- |
| `claude-wrapped-<year>-01-intro.png` … `-14-summary.png` | One image per story, ready to post |
| `claude-wrapped-<year>.mp4` | The animated stories with transitions, no sound (only if you asked for the video) |
| `claude-wrapped.html` | The same stories, animated, in one file you can open in a browser |
| `wrapped.json` | The aggregated numbers |

The images and the video are in English.

## The 14 stories

| # | Story | Where it comes from |
| --- | --- | --- |
| 1 | Cover | Your name and the year |
| 2 | Your first prompt of the year | The first message you wrote |
| 3 | Tokens | Total moved, and what Claude wrote for you, in copies of *War and Peace* |
| 4 | Hours and calendar | Active time, active days, longest streak |
| 5 | Your rush hour | A 24-hour clock and your late-night record |
| 6 | Top projects | The folders where you worked the most |
| 7 | Top tools | Bash, Read, Edit… and your favourite command |
| 8 | Your model of the year | The split between Opus, Sonnet, Fable, Haiku |
| 9 | Code | Lines written, files touched, languages |
| 10 | Your relationship | Thanks, please, interruptions |
| 11 | Your biggest day | The day with the most prompts and your longest marathon |
| 12 | Token receipt | The receipt, with an estimate at API prices |
| 13 | Your archetype | One of 11: Midnight Owl, The Orchestrator, The Polymath… |
| 14 | Summary | The card to share |

Stories with no data are skipped.

## Privacy

- The analysis runs in your terminal and in a local browser. The only network
  traffic is that browser talking to the script on `127.0.0.1`.
- The script reads `~/.claude/projects/**/*.jsonl` (your session transcripts) and,
  from `~/.claude.json`, only your display name and the cached model price list.
- `wrapped.json` holds aggregates, with two exceptions that also appear on the
  images: your first prompt of the year (trimmed to 220 characters) and session
  titles. Project folder names appear too. Look at the images before you post
  them. In `claude-wrapped.html` you can hide the prompt text and the dollar
  figure, then download the images again.
- The dollar figure is an estimate at API list prices, not what you paid.

## Good to know

- **Short history.** Claude Code deletes transcripts older than `cleanupPeriodDays`
  (30 days by default). The Wrapped covers what is on disk. To keep a full year for
  next time, raise that value in `~/.claude/settings.json`.
- **More than one computer.** Copy the other machine's `~/.claude/projects` folder
  over and add it with `--add` (see below). Duplicates are ignored.
- **Only claude.ai, no Claude Code.** Request your export (Settings → Privacy →
  Export data) and pass the `.zip` with `--chat`, or use the web page below.
- **Active hours** add up the gaps between events that are shorter than 10 minutes.
  It is an approximation.
- Developed and tested on macOS. Linux and Windows are supported by the script but
  have had less testing.

## Without Claude

The generator is a plain Node script with no dependencies:

```bash
node skills/claude-wrapped/scripts/wrapped.mjs --video
```

| Flag | What it does |
| --- | --- |
| `--video` | Also render the MP4 (needs `ffmpeg`) |
| `--year 2026` | Year to wrap. Default: the current year |
| `--out DIR` | Output folder. Default: `./claude-wrapped-<year>` |
| `--name "Ada"` | Name on the images. Default: the first name of your Claude account |
| `--add DIR` | Also read transcripts copied from another machine. Repeatable |
| `--chat PATH` | Also read a claude.ai export (`.zip` or `conversations.json`) |
| `--lang es` | Spanish instead of English |
| `--no-images` | Only write `wrapped.json` and the HTML |
| `--no-open` | Do not open the HTML when done |

## The web page

[`web/index.html`](web/index.html) is the whole app in one file. Open it with a
double click, or host it on any static host. Drop your `~/.claude/projects` folder,
a claude.ai export `.zip`, or a `wrapped.json` on it. It runs the same analysis in
the browser, makes no network requests, and can download the images or record a video.

## Development

```text
src/analyzer.js   data → stats (Node and browser)
src/gl.js         the backgrounds (one WebGL2 shader, 8 scenes)
src/draw.js       type and shapes on canvas
src/i18n.js       English and Spanish copy, archetypes
src/slides.js     the 14 stories
src/app.js        landing, data loading, viewer, export
build.mjs         bundles everything into web/index.html and the skill
```

```bash
node build.mjs
```

No dependencies.

## License

[MIT](LICENSE). The bundled fonts (Fraunces, DM Sans and DM Mono) are under the SIL Open Font License.
