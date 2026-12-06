---
name: claude-wrapped
description: Generates the user's "Claude Wrapped", a Spotify-Wrapped-style year in review of their Claude usage, as vertical 1080x1920 PNG images plus an animated HTML story. Use when the user asks for their Claude Wrapped, a year in review or recap of their Claude or Claude Code usage, shareable stats images, or types /claude-wrapped. Also "mi Claude Wrapped", "resumen de mi año con Claude".
---

# Claude Wrapped

Builds a year-in-review of the user's Claude usage from the data already on their
machine: tokens, active hours, streaks, top projects, top tools, favourite model,
lines written, rush hour, manners, an archetype, and a shareable summary card.

Everything runs locally. The script has no dependencies and sends nothing anywhere.

## Run it

1. **Ask first, every time.** Before running anything, ask the user one question: do they also want the video (an MP4 of the animated stories, about a minute longer to make, needs `ffmpeg`)? Use the question tool if there is one, with "Images and video" and "Images only" as the options. Skip the question only when their request already answers it ("with video", "just the images").
2. Run the generator that ships with this skill (Node 18 or newer), adding `--video` if they said yes:

```bash
node "<this skill's directory>/scripts/wrapped.mjs" --no-open [--video]
```

**Language.** The images and the video are always in English, whatever language the user writes in. That is the script's default: do not pass `--lang`. Talk to the user in their own language as usual.

**One style.** The video always comes from this script's `--video`, unchanged: same slides, order, timing, transitions and look for everyone. Do not re-edit it, restyle it, re-encode it, build it another way (screen recording, another video tool or skill), or add music or captions as part of this skill. If the user asks for a change to the video afterwards, that is a separate request.

Options:

| Flag | What it does |
| --- | --- |
| `--year 2026` | Year to wrap. Default: the current year (in January and February, the previous one when it has more activity). |
| `--out DIR` | Output folder. Default: `./claude-wrapped-<year>` in the current directory. |
| `--name "Ada"` | Name printed on the images. Default: the first name of the Claude account. Pass `--name ""` for none. |
| `--chat PATH` | Also include a claude.ai data export (`.zip` or `conversations.json`), for people who use the web or mobile apps. |
| `--add DIR` | Also include Claude Code transcripts copied from another machine (a copy of its `~/.claude/projects` folder). Repeatable. Duplicates are ignored. |
| `--video` | Also render `claude-wrapped-<year>.mp4`: a 1080×1920, 30 fps video of the animated stories with transitions (about 75 s, 25 MB, no sound). Needs `ffmpeg` on the PATH and takes about a minute. Pass it when the user answered yes to the video question. If `ffmpeg` is missing the script says so and still writes the images: tell the user how to install it (`brew install ffmpeg`, `sudo apt install ffmpeg`, `winget install ffmpeg`) and offer to run again. |
| `--no-images` | Only write `wrapped.json` and the HTML. |
| `--no-open` | Do not open the HTML story in the browser when done. |

It writes into the output folder:

- `claude-wrapped-<year>-01-intro.png` … one PNG per slide, 1080×1920, ready for stories, LinkedIn, etc.
- `claude-wrapped.html`: the animated stories in a single file. It can also download a `.zip` of the images, record a video, change the name, and hide the prompt text or the dollar estimate.
- `wrapped.json`: the aggregated numbers.
- `claude-wrapped-<year>.mp4`, only with `--video`.

The last line of the output is a JSON object with `outDir`, `html`, `video` and the list of `images`.

## After it runs

1. Tell the user where the folder is and give them three or four highlights from the script's summary lines (tokens, hours, top project, top tool, archetype if you looked at the summary image).
2. Look at one or two of the PNGs yourself (the `summary` one first) to confirm they rendered, and mention anything that looks off.
3. Mention the two privacy switches when relevant: the `first` slide quotes their first prompt of the year, and the `busiest` slide shows a session title. If they plan to post publicly and those look sensitive, they can tick "hide the text of my prompts" in `claude-wrapped.html` and re-download, or just leave those two images out.
4. If they ask, help with a caption for the post. Keep it in their voice and use the hashtag `#ClaudeWrapped`.

## When things go wrong

- **No images were written.** The PNGs are drawn by a browser. The script first tries a headless Chrome, Edge, Brave or Chromium and then falls back to opening the default browser for a few seconds. If neither worked, have the user open `claude-wrapped.html` and press "Download all".
- **"No activity found".** Claude Code deletes transcripts older than `cleanupPeriodDays` (30 days by default), so there may be little history on disk. The Wrapped covers what is there. To keep a full year for next time, suggest raising `cleanupPeriodDays` in `~/.claude/settings.json`.
- **The user only uses claude.ai.** They need their export: claude.ai → Settings → Privacy → Export data. Pass the emailed `.zip` with `--chat`.
- **Node is not installed.** Open `assets/wrapped.html` from this skill in a browser and have them drop their `~/.claude/projects` folder (or the claude.ai `.zip`) on the page. It does the same analysis in the browser.

## What it reads

- `~/.claude/projects/**/*.jsonl` (or `$CLAUDE_CONFIG_DIR/projects`): Claude Code session transcripts, including subagents.
- `~/.claude.json`: only the account's display name and the cached model price list.
- Counts of skills and memory files.

`wrapped.json` holds aggregates only, with two exceptions that appear on the slides: the first prompt of the year (trimmed to 220 characters) and session titles. Do not read the transcripts yourself or paste their contents into the conversation; the script is the only thing that needs them.

The dollar figure on the receipt slide is an estimate at API list prices, not what the user paid. Subscribers pay a flat fee.
