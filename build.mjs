#!/usr/bin/env node
// Builds the single-file web app from src/ and copies it into the skill.
//   node build.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = (f) => join(root, 'src', f);
const read = (f) => readFileSync(src(f), 'utf8');
const b64 = (f) => readFileSync(src('fonts/' + f)).toString('base64');

const face = (family, file, style, weight, extra = '') =>
  `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:block;` +
  `src:url(data:font/woff2;base64,${b64(file)}) format("woff2");${extra}}`;

const fonts = [
  face('Fraunces Wonk', 'fraunces.woff2', 'normal', '100 900', 'font-variation-settings:"SOFT" 100,"WONK" 1;'),
  face('Fraunces Wonk', 'fraunces-italic.woff2', 'italic', '100 900', 'font-variation-settings:"SOFT" 100,"WONK" 0;'),
  face('DM Sans', 'dmsans.woff2', 'normal', '100 1000'),
  face('DM Mono', 'dmmono.woff2', 'normal', '500'),
].join('\n');

const js = ['analyzer.js', 'gl.js', 'draw.js', 'i18n.js', 'slides.js', 'app.js']
  .map((f) => `// ── ${f}\n${read(f)}`).join('\n')
  .replace(/<\/script/gi, '<\\/script');

const html = read('index.html')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__CSS__*/', () => read('styles.css'))
  .replace('/*__JS__*/', () => js);

const outs = [join(root, 'web', 'index.html'), join(root, 'skills', 'claude-wrapped', 'assets', 'wrapped.html')];
for (const out of outs) { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); }
mkdirSync(join(root, 'skills', 'claude-wrapped', 'scripts'), { recursive: true });
copyFileSync(src('analyzer.js'), join(root, 'skills', 'claude-wrapped', 'scripts', 'analyzer.cjs'));

// shareable package of the skill (needs the `zip` command; skipped without it)
try {
  mkdirSync(join(root, 'dist'), { recursive: true });
  const zipPath = join(root, 'dist', 'claude-wrapped-skill.zip');
  rmSync(zipPath, { force: true });
  execFileSync('zip', ['-qr', zipPath, 'claude-wrapped', '-x', '*.DS_Store'], { cwd: join(root, 'skills') });
} catch { console.log('(zip not available: dist/claude-wrapped-skill.zip not refreshed)'); }

console.log(`built ${outs.length} files · ${(html.length / 1024).toFixed(0)} KB each`);
