#!/usr/bin/env node
/*
 * Claude Wrapped — local generator.
 *
 *   node wrapped.mjs [--year 2026] [--out DIR] [--lang es|en] [--name "Ada"]
 *                    [--chat export.zip|conversations.json] [--add DIR]... [--video] [--no-images] [--no-open]
 *
 * Reads the Claude Code transcripts on this machine, writes an aggregated
 * wrapped.json (numbers only, plus your first prompt of the year and session
 * titles), a self-contained claude-wrapped.html, and one PNG per slide.
 * No dependencies. Nothing is sent anywhere: the only network traffic is the
 * browser talking to this script on 127.0.0.1 to hand back the rendered PNGs.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { homedir, tmpdir, platform } from 'node:os';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { createAuto } = createRequire(import.meta.url)('./analyzer.cjs');

// ── args
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
if (flag('help') || flag('h')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\n?/, '').replace(/^ \* ?/gm, ''));
  process.exit(0);
}
const year = opt('year') ? Number(opt('year')) : undefined;
const lang = opt('lang', 'en') === 'es' ? 'es' : 'en';   // English unless --lang es
const log = (...a) => console.log(...a);

// ── where Claude Code keeps things
const home = homedir();
const roots = [process.env.CLAUDE_CONFIG_DIR, join(home, '.claude'), join(home, '.config', 'claude')].filter(Boolean).filter((d, i, a) => a.indexOf(d) === i && existsSync(d));
const projectDirs = roots.map((r) => join(r, 'projects')).filter(existsSync);
// --add DIR (repeatable): transcripts copied from other machines; duplicates are ignored by the analyzer
args.forEach((v, i) => { if (v === '--add' && args[i + 1]) { const d = resolve(args[i + 1]); if (existsSync(d)) projectDirs.push(d); else console.log(`(${d} does not exist; skipping it)`); } });

function walk(dir, out = []) {
  let names; try { names = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of names) {
    if (e.name === 'tool-results' || e.name === 'memory') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.jsonl')) out.push(p);
  }
  return out;
}

function readJson(p) { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } }

// prices cached by Claude Code itself (USD per million tokens), when present
function cachedPrices(cfg) {
  const c = cfg && cfg.additionalModelCostsCache;
  if (!c) return undefined;
  const t = {};
  for (const [k, v] of Object.entries(c)) {
    if (v && typeof v.inputTokens === 'number') t[k] = [v.inputTokens, v.outputTokens, v.promptCacheWriteTokens ?? v.inputTokens * 1.25, v.promptCacheWrite1hTokens ?? v.inputTokens * 2, v.promptCacheReadTokens ?? v.inputTokens * 0.1];
  }
  // family fallbacks for models the cache does not list
  const fallback = { 'claude-fable': [8, 40, 10, 16, 0.2], 'claude-opus': [5, 25, 6.25, 10, 0.5], 'claude-sonnet': [3, 15, 3.75, 6, 0.3], 'claude-haiku': [1, 5, 1.25, 2, 0.1] };
  return Object.keys(t).length ? { ...fallback, ...t } : undefined;
}

function setupInfo() {
  const info = { skills: 0, memoryFiles: 0, memoryWords: 0, mcpServers: 0, plugins: 0 };
  for (const r of roots) {
    try { info.skills += readdirSync(join(r, 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== 'synced').length; } catch {}
    const pd = join(r, 'projects');
    try {
      for (const p of readdirSync(pd)) {
        const m = join(pd, p, 'memory');
        if (!existsSync(m)) continue;
        for (const f of readdirSync(m)) if (f.endsWith('.md') && f !== 'MEMORY.md') {
          info.memoryFiles++;
          try { info.memoryWords += readFileSync(join(m, f), 'utf8').split(/\s+/).length; } catch {}
        }
      }
    } catch {}
  }
  return info;
}

// minimal zip reader for the claude.ai export (node >= 18)
async function conversationsFrom(path) {
  if (!/\.zip$/i.test(path)) return readJson(path);
  const { inflateRawSync } = await import('node:zlib');
  const buf = readFileSync(path);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  let pos = buf.readUInt32LE(eocd + 16);
  const end = pos + buf.readUInt32LE(eocd + 12);
  while (pos < end && buf.readUInt32LE(pos) === 0x02014b50) {
    const method = buf.readUInt16LE(pos + 10), csize = buf.readUInt32LE(pos + 20);
    const nlen = buf.readUInt16LE(pos + 28), elen = buf.readUInt16LE(pos + 30), clen = buf.readUInt16LE(pos + 32), lho = buf.readUInt32LE(pos + 42);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nlen);
    pos += 46 + nlen + elen + clen;
    if (!/(^|\/)conversations\.json$/i.test(name)) continue;
    const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    const raw = buf.subarray(start, start + csize);
    return JSON.parse((method === 8 ? inflateRawSync(raw) : raw).toString('utf8'));
  }
  return null;
}

// ── collect
async function collect() {
  const cfg = roots.map((r) => readJson(join(r, '.claude.json'))).find(Boolean) || readJson(join(home, '.claude.json'));
  const an = createAuto({ year, prices: cachedPrices(cfg) });
  const files = projectDirs.flatMap((d) => walk(d));
  let n = 0;
  for (const f of files) {
    n++;
    if (process.stdout.isTTY) process.stdout.write(`\r  leyendo transcripciones ${n}/${files.length}   `);
    const rl = createInterface({ input: createReadStream(f, { encoding: 'utf8' }), crlfDelay: Infinity });
    const ctx = { file: f, project: basename(dirname(f)) };
    for await (const line of rl) an.feedLine(line, ctx);
  }
  if (process.stdout.isTTY) process.stdout.write('\r' + ' '.repeat(60) + '\r');
  const chat = opt('chat');
  if (chat) {
    const conv = await conversationsFrom(resolve(chat));
    if (conv) an.feedChatExport(conv); else log(`  (could not read conversations from ${chat})`);
  }
  let name = opt('name');
  if (name == null) {
    const acct = cfg && cfg.oauthAccount;
    name = ((acct && (acct.displayName || acct.fullName)) || '').trim().split(/\s+/)[0] || '';
  }
  return { stats: an.finish({ name, setup: setupInfo() }), files: files.length };
}

// ── render
function browserPath() {
  const p = platform();
  const cands = p === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Arc.app/Contents/MacOS/Arc']
    : p === 'win32'
      ? [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env['LOCALAPPDATA']].filter(Boolean).flatMap((b) => [join(b, 'Google/Chrome/Application/chrome.exe'), join(b, 'Microsoft/Edge/Application/msedge.exe'), join(b, 'BraveSoftware/Brave-Browser/Application/brave.exe')])
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].map((b) => { try { return execFileSync('which', [b], { encoding: 'utf8' }).trim(); } catch { return ''; } });
  return cands.find((c) => c && existsSync(c));
}
function openDefault(target) {
  const p = platform();
  const [cmd, a] = p === 'darwin' ? ['open', [target]] : p === 'win32' ? ['cmd', ['/c', 'start', '', target]] : ['xdg-open', [target]];
  try { spawn(cmd, a, { stdio: 'ignore', detached: true }).unref(); return true; } catch { return false; }
}

function renderImages(html, outDir, video) {
  return new Promise((done) => {
    const saved = [];
    let ff = null, frames = 0;
    if (video) {
      ff = spawn(video.ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', video.path], { stdio: ['pipe', 'ignore', 'inherit'] });
      ff.on('error', () => { ff = null; finish(); });
      ff.stdin.on('error', () => {});
    }
    let child = null, profile = null, finished = false, fallbackTimer = null, giveUp = null;
    const server = createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method === 'GET' && url.pathname === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html); }
      if (req.method === 'POST' && url.pathname === '/frame') {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          if (!ff || finished) { res.statusCode = 500; return res.end(); }
          frames++;
          if (frames % 300 === 0) log(`    ${Math.round(frames / 30)} s of video…`);
          if (ff.stdin.write(Buffer.concat(chunks))) res.end('ok'); else ff.stdin.once('drain', () => res.end('ok'));
        });
        return;
      }
      if (req.method === 'POST' && (url.pathname === '/save' || url.pathname === '/done')) {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          if (url.pathname === '/save') {
            const name = basename(url.searchParams.get('name') || 'slide.png').replace(/[^A-Za-z0-9._-]/g, '');
            if (/\.png$/.test(name)) { writeFileSync(join(outDir, name), Buffer.concat(chunks)); saved.push(name); }
            res.end('ok');
          } else { res.end('ok'); finish(); }
        });
        return;
      }
      res.statusCode = 404; res.end();
    });
    function finish() {
      if (finished) return; finished = true;
      clearTimeout(fallbackTimer); clearTimeout(giveUp);
      try { if (child) child.kill(); } catch {}
      setTimeout(() => { try { if (profile) rmSync(profile, { recursive: true, force: true }); } catch {} }, 500);
      server.close(); server.closeAllConnections?.();
      if (video) {
        if (!ff) return done(0);
        ff.on('close', (code) => done(code === 0 ? frames : 0));
        ff.stdin.end();
      } else done(saved);
    }
    server.listen(0, '127.0.0.1', () => {
      const url = `http://127.0.0.1:${server.address().port}/?export=1&lang=${lang}${video ? '&video=1' : ''}`;
      const exe = browserPath();
      const visible = () => { if (!finished && !saved.length && !frames) { log('  opening the browser to draw the images…'); openDefault(url); } };
      if (exe) {
        profile = mkdtempSync(join(tmpdir(), 'claude-wrapped-'));
        child = spawn(exe, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--user-data-dir=${profile}`, '--window-size=1200,900', url], { stdio: 'ignore' });
        child.on('error', visible);
        fallbackTimer = setTimeout(visible, 25000);
      } else visible();
      giveUp = setTimeout(finish, video ? 1200000 : 120000);
    });
  });
}

// ── main
const { stats, files } = await collect();
if (!stats.totals.prompts) {
  log(`No Claude activity found in ${projectDirs.join(', ') || '~/.claude/projects'}.`);
  log('If you use claude.ai, request your export (Settings → Privacy → Export data) and pass it with --chat path/to.zip');
  process.exit(2);
}
const outDir = resolve(opt('out', `claude-wrapped-${stats.year}`));
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'wrapped.json'), JSON.stringify(stats, null, 1));

const template = readFileSync(join(here, '..', 'assets', 'wrapped.html'), 'utf8');
const payload = JSON.stringify(stats).replace(/</g, '\\u003c');
const html = template.replace(/<html\b/, () => `<html data-cw-lang="${lang}"`).replace('<script id="cw-data" type="application/json">null</script>', () => `<script id="cw-data" type="application/json">${payload}</script>`);
const htmlPath = join(outDir, 'claude-wrapped.html');
writeFileSync(htmlPath, html);

const T = stats.totals;
log(`\nClaude Wrapped ${stats.year}${stats.name ? ' · ' + stats.name : ''}`);
log(`  ${files} transcripts · ${T.prompts.toLocaleString('en-US')} prompts · ${T.activeDays} active days · ${T.hours} h`);
log(`  ${(T.tokens.total / 1e6).toFixed(1)} M tokens (${(T.tokens.output / 1e6).toFixed(1)} M written by Claude) · ${T.toolCalls.toLocaleString('en-US')} tool calls`);
if (stats.models[0]) log(`  top model: ${stats.models[0].name} · top tool: ${stats.tools[0] ? stats.tools[0].name : '—'} · top project: ${stats.projects[0] ? stats.projects[0].name : '—'}`);

let images = [];
if (!flag('no-images')) {
  log('\n  drawing the images…');
  images = await renderImages(html, outDir);
}
let videoPath = null;
if (flag('video')) {
  let ffmpeg = '';
  try { ffmpeg = execFileSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim(); } catch {}
  if (!ffmpeg) log('\n  (the video needs ffmpeg: install it, or record the video from claude-wrapped.html)');
  else {
    log('\n  rendering the video frame by frame (about a minute)…');
    const target = join(outDir, `claude-wrapped-${stats.year}.mp4`);
    const n = await renderImages(html, outDir, { ffmpeg, path: target });
    if (n) videoPath = target; else log('  (could not render the video)');
  }
}
log(`\nSaved to ${outDir}`);
log(`  wrapped.json          aggregated numbers (you can drop it on the web page)`);
log(`  claude-wrapped.html   the animated stories, in a single file`);
if (images.length) log(`  ${images.length} PNG images, 1080×1920, from ${images[0]} to ${images[images.length - 1]}`);
else if (!flag('no-images')) log('  (could not render the PNGs automatically: open claude-wrapped.html and press "Download all")');
if (!flag('no-open')) openDefault(htmlPath);
if (videoPath) log(`  ${basename(videoPath)}   vertical 1080×1920 video of the animated stories`);
console.log('\n' + JSON.stringify({ outDir, html: htmlPath, images, video: videoPath, year: stats.year }));
