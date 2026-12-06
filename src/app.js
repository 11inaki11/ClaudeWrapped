/*
 * Claude Wrapped — the web app: landing, in-browser data loading, story viewer, export.
 */
(function () {
  'use strict';
  var D = window.CWDraw, C = D.C, Slides = window.CWSlides, W = Slides.W, H = Slides.H;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────────────────────── UI copy
  var UI = {
    es: {
      kicker: 'Tu año con', lede: 'Tokens, proyectos, herramientas, madrugadas y tu arquetipo. Tu año con Claude convertido en historias verticales listas para compartir.',
      dropTitle: 'Suelta aquí tus datos', dropSub: 'Una carpeta, un .zip o un wrapped.json', pickFolder: 'Elegir carpeta', pickFile: 'Elegir archivo', demo: 'Ver una demo',
      privacy: 'Todo se calcula en tu navegador. Tus datos no salen de tu equipo.',
      waysTitle: 'Tres formas de traer tus datos',
      way1Title: 'Claude Code, sin instalar nada',
      way1Body: 'Pulsa <b>Elegir carpeta</b> y selecciona <code>~/.claude/projects</code>. En el selector de macOS, <kbd>⌘</kbd><kbd>⇧</kbd><kbd>G</kbd> te deja escribir la ruta. En Windows está en <code>%USERPROFILE%\\.claude\\projects</code>.',
      way2Title: 'La skill, con todo incluido',
      way2Body: 'Instala la skill y escribe <code>/claude-wrapped</code> en Claude Code. Genera las imágenes en una carpeta y un <code>wrapped.json</code> que puedes soltar aquí.',
      way3Title: 'claude.ai (web y móvil)',
      way3Body: 'En claude.ai ve a <b>Ajustes → Privacidad → Exportar datos</b>. Te llega un <code>.zip</code> por correo: suéltalo aquí tal cual. Puedes combinarlo con lo de Claude Code.',
      footNote: 'Proyecto no oficial hecho por fans. Sin relación con Anthropic ni con Spotify.',
      loadingTitle: 'Envolviendo tu año…', pause: 'Pausa', play: 'Seguir',
      dlAll: 'Descargar todas (.zip)', dlOne: 'Esta imagen', share: 'Compartir', video: 'Grabar vídeo', videoStop: 'Parar grabación',
      nameLabel: 'Tu nombre en las imágenes', hidePrompts: 'Ocultar el texto de mis prompts', hideCost: 'Ocultar la estimación en dólares',
      saveJson: 'Guardar wrapped.json', reset: 'Cargar otros datos',
      reading: 'Leyendo', files: 'archivos', lines: 'líneas', unzip: 'Abriendo el .zip…', parsing: 'Leyendo conversaciones…',
      errNone: 'No he encontrado datos de Claude ahí. Prueba con la carpeta ~/.claude/projects, el .zip de claude.ai o un wrapped.json.',
      errEmpty: 'He leído los archivos, pero no hay actividad de este año en ellos.',
      rendering: 'Preparando imágenes…', zipped: 'Listo: revisa tus descargas.', saved: 'Imagen descargada.', recording: 'Grabando… no cambies de pestaña.', videoDone: 'Vídeo descargado.', noVideo: 'Este navegador no puede grabar vídeo. Prueba en Chrome.', shared: 'Compartido.'
    },
    en: {
      kicker: 'Your year with', lede: 'Tokens, projects, tools, late nights and your archetype. Your year with Claude turned into vertical stories, ready to share.',
      dropTitle: 'Drop your data here', dropSub: 'A folder, a .zip or a wrapped.json', pickFolder: 'Choose folder', pickFile: 'Choose file', demo: 'See a demo',
      privacy: 'Everything is computed in your browser. Your data never leaves your machine.',
      waysTitle: 'Three ways to bring your data',
      way1Title: 'Claude Code, nothing to install',
      way1Body: 'Press <b>Choose folder</b> and select <code>~/.claude/projects</code>. In the macOS picker, <kbd>⌘</kbd><kbd>⇧</kbd><kbd>G</kbd> lets you type the path. On Windows it lives in <code>%USERPROFILE%\\.claude\\projects</code>.',
      way2Title: 'The skill, batteries included',
      way2Body: 'Install the skill and type <code>/claude-wrapped</code> in Claude Code. It writes the images to a folder, plus a <code>wrapped.json</code> you can drop here.',
      way3Title: 'claude.ai (web and mobile)',
      way3Body: 'On claude.ai go to <b>Settings → Privacy → Export data</b>. You get a <code>.zip</code> by email: drop it here as is. You can combine it with your Claude Code data.',
      footNote: 'Unofficial fan project. Not affiliated with Anthropic or Spotify.',
      loadingTitle: 'Wrapping your year…', pause: 'Pause', play: 'Play',
      dlAll: 'Download all (.zip)', dlOne: 'This image', share: 'Share', video: 'Record video', videoStop: 'Stop recording',
      nameLabel: 'Your name on the images', hidePrompts: 'Hide the text of my prompts', hideCost: 'Hide the dollar estimate',
      saveJson: 'Save wrapped.json', reset: 'Load other data',
      reading: 'Reading', files: 'files', lines: 'lines', unzip: 'Opening the .zip…', parsing: 'Reading conversations…',
      errNone: 'I could not find Claude data there. Try the ~/.claude/projects folder, the claude.ai .zip or a wrapped.json.',
      errEmpty: 'I read the files, but there is no activity from this year in them.',
      rendering: 'Preparing images…', zipped: 'Done: check your downloads.', saved: 'Image downloaded.', recording: 'Recording… stay on this tab.', videoDone: 'Video downloaded.', noVideo: 'This browser cannot record video. Try Chrome.', shared: 'Shared.'
    }
  };

  var state = {
    lang: params.get('lang') || document.documentElement.getAttribute('data-cw-lang') || ((navigator.language || 'es').toLowerCase().indexOf('es') === 0 ? 'es' : 'en'),
    stats: null, slides: [], index: 0, started: 0, paused: false, pausedAt: 0,
    name: null, hidePrompts: false, hideCost: false, recording: null, screen: 'landing'
  };
  if (state.lang !== 'en') state.lang = 'es';
  var SLIDE_SECONDS = 8;
  function ui(k) { return UI[state.lang][k] || k; }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = ui(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = ui(el.getAttribute('data-i18n-html')); });
    $('langBtn').textContent = $('langBtn2').textContent = state.lang === 'es' ? 'EN' : 'ES';
    $('playBtn').textContent = state.paused ? ui('play') : ui('pause');
    $('videoBtn').textContent = state.recording ? ui('videoStop') : ui('video');
  }
  function toggleLang() {
    state.lang = state.lang === 'es' ? 'en' : 'es';
    applyLang();
    if (state.stats) rebuild(); else drawFan();
  }

  // ───────────────────────── rendering
  var canvas = $('canvas'), ctx = canvas.getContext('2d');
  var live = window.CWBackground.create(810, 1440);   // animated, a bit under full size
  var full = null;                                    // lazily created for exports
  function fullBg() { return full || (full = window.CWBackground.create(W, H)); }

  function paint(target, slide, p, bg) {
    bg.render(slide.bg(p));
    target.imageSmoothingQuality = 'high';
    target.drawImage(bg.canvas, 0, 0, W, H);
    target.save();
    slide.draw(target, p);
    target.restore();
  }

  function renderStill(slide) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    paint(c.getContext('2d'), slide, 99, fullBg());
    return c;
  }
  function toBlob(c, type, q) { return new Promise(function (res) { c.toBlob(res, type || 'image/png', q); }); }
  function fileName(i, slide) { return 'claude-wrapped-' + state.stats.year + '-' + (i + 1 < 10 ? '0' : '') + (i + 1) + '-' + slide.id + '.png'; }

  function buildOpts() {
    return { lang: state.lang, name: state.name, hidePrompts: state.hidePrompts, hideCost: state.hideCost, url: params.get('url') || (location.protocol.indexOf('http') === 0 && !/^(localhost|127\.)/.test(location.hostname) ? location.host + location.pathname.replace(/\/(index\.html)?$/, '') : '') };
  }
  function rebuild() {
    state.slides = Slides.build(state.stats, buildOpts());
    if (state.index >= state.slides.length) state.index = 0;
    var bars = $('bars'); bars.innerHTML = '';
    state.slides.forEach(function () { var i = document.createElement('i'); i.appendChild(document.createElement('b')); bars.appendChild(i); });
    updateCounter();
  }
  function updateCounter() { $('counter').textContent = (state.index + 1) + ' / ' + state.slides.length; }

  // ───────────────────────── backdrop (landing + behind the viewer)
  var backdrop = $('backdrop'), backBg = null, backCtx = null;
  function drawBackdrop(time) {
    var w = Math.max(2, Math.round(window.innerWidth / 1.5)), h = Math.max(2, Math.round(window.innerHeight / 1.5));
    if (!backBg) { backBg = window.CWBackground.create(w, h); backCtx = backdrop.getContext('2d'); }
    backBg.resize(w, h);
    if (backdrop.width !== w || backdrop.height !== h) { backdrop.width = w; backdrop.height = h; }
    backBg.render({ scene: 0, palette: [C.clay, C.pink, C.sun, C.violet, C.cream], time: 3 + time * 0.5, seed: 2.6, density: 0.9, line: 1, grain: 0.02 });
    backCtx.drawImage(backBg.canvas, 0, 0);
  }

  // ───────────────────────── main loop
  function now() { return performance.now() / 1000; }
  function elapsed() { return (state.paused ? state.pausedAt : now()) - state.started; }
  function go(i) {
    if (!state.slides.length) return;
    state.index = (i + state.slides.length) % state.slides.length;
    state.started = now(); state.pausedAt = state.started;
    updateCounter();
  }
  function setPaused(v) {
    if (v === state.paused) return;
    if (v) state.pausedAt = now(); else state.started += now() - state.pausedAt;
    state.paused = v;
    $('playBtn').textContent = v ? ui('play') : ui('pause');
  }
  var lastBackdrop = -1;
  function frame() {
    requestAnimationFrame(frame);
    var tnow = now();
    if (state.exporting) return;
    if (state.screen === 'viewer' && state.slides.length) {
      var p = reduced ? 99 : elapsed();
      var dur = state.recording ? state.recording.seconds : SLIDE_SECONDS;
      if (!reduced && !state.paused && p >= dur) {
        if (state.recording && state.index === state.slides.length - 1) { stopRecording(); }
        else { go(state.index + 1); p = 0; }
      }
      paint(ctx, state.slides[state.index], p, live);
      var bs = $('bars').children;
      for (var i = 0; i < bs.length; i++) bs[i].firstChild.style.width = (i < state.index ? 100 : i > state.index ? 0 : Math.min(100, (p / dur) * 100)) + '%';
    } else if (!reduced || lastBackdrop < 0) {
      if (tnow - lastBackdrop > 1 / 30) { drawBackdrop(tnow); lastBackdrop = tnow; }
    }
  }

  // ───────────────────────── screens
  function show(screen) {
    state.screen = screen;
    $('landing').hidden = screen !== 'landing';
    $('loading').hidden = screen !== 'loading';
    $('viewer').hidden = screen !== 'viewer';
    document.body.style.overflow = screen === 'viewer' ? 'hidden' : '';
    if (screen !== 'viewer') lastBackdrop = -1;
    window.scrollTo(0, 0);
  }
  function start(stats) {
    state.stats = stats;
    if (state.name == null) state.name = stats.name || '';
    $('nameInput').value = state.name;
    state.index = 0;
    rebuild();
    drawBackdrop(2);
    show('viewer');
    go(0);
    try { history.replaceState(null, '', location.pathname + location.search + '#wrapped'); } catch (e) {}
  }
  function fail(msg) { show('landing'); var s = $('dropHelp'); s.textContent = msg; s.style.color = C.clayDeep; s.style.fontWeight = '700'; }
  function progress(msg) { $('loadingSub').textContent = msg; }

  // ───────────────────────── demo data
  function demoStats() {
    var year = new Date().getFullYear(), days = {}, hours = [], weekdays = [0, 0, 0, 0, 0, 0, 0], seed = 42;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    var d = new Date(year, 0, 9), end = new Date(Math.min(Date.now(), new Date(year, 11, 20).getTime())), prompts = 0, active = 0;
    while (d <= end) {
      var wk = d.getDay() === 0 || d.getDay() === 6;
      if (rnd() < (wk ? 0.42 : 0.8)) {
        var n = Math.round(4 + Math.pow(rnd(), 2.2) * 80);
        var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        days[k] = [n, n * 1.9e6, n * 9]; prompts += n; active++; weekdays[d.getDay()] += n;
      }
      d.setDate(d.getDate() + 1);
    }
    var shape = [5, 3, 2, 1, 0, 0, 1, 2, 5, 9, 12, 13, 10, 7, 9, 11, 12, 11, 9, 8, 9, 11, 13, 9], hs = shape.reduce(function (a, b) { return a + b; }, 0);
    shape.forEach(function (v) { hours.push(Math.round(prompts * v / hs)); });
    return {
      v: 1, app: 'claude-wrapped', year: year, generatedAt: new Date().toISOString(), name: 'Ada', demo: true,
      sources: { code: true, chat: false },
      totals: { sessions: 412, prompts: prompts, messages: prompts * 9, toolCalls: 48210, activeDays: active, hours: 486.5,
        tokens: { input: 4.2e6, output: 38.6e6, cacheRead: 5.61e9, cacheWrite: 3.1e8, thinking: 9e6, total: 4.2e6 + 38.6e6 + 5.61e9 + 3.1e8 },
        tokensEstimated: false, costUSD: 6480, costPartial: false, linesAdded: 184320, linesRemoved: 61204, filesTouched: 3120, writes: 9800,
        subagents: 318, compactions: 64, apiErrors: 12, thinkingHours: 41.3, webSearches: 912, projects: 17, conversations: 0, wordsFromClaude: 2.4e7 },
      first: { date: new Date(year, 0, 9, 9, 12).toISOString(), text: 'Tengo una idea un poco loca para un motor analítico. ¿Me ayudas a diseñar el formato de las tarjetas y a escribir el primer programa?', project: 'analytical-engine' },
      days: days, hours: hours, weekdays: weekdays, nightPrompts: hours[23] + hours[0] + hours[1] + hours[2] + hours[3] + hours[4] + hours[5], weekendPrompts: weekdays[0] + weekdays[6],
      owl: { date: new Date(year, 4, 12, 4, 37).toISOString() },
      busiest: { date: year + '-10-14', prompts: 96, tokens: 2.12e8 },
      streak: { len: 27, start: year + '-03-02', end: year + '-03-28' },
      longestSession: { hours: 9.4, title: 'Refactor del motor de diferencias', prompts: 88, date: new Date(year, 9, 14).toISOString(), project: 'analytical-engine' },
      models: [{ id: 'claude-opus-5-5', name: 'Opus 5.5', tokens: 3.1e9, output: 2e7, msgs: 61000 }, { id: 'claude-fable-5-2', name: 'Fable 5.2', tokens: 1.9e9, output: 1.2e7, msgs: 24000 }, { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', tokens: 8e8, output: 6e6, msgs: 11000 }, { id: 'claude-haiku-5-5', name: 'Haiku 5.5', tokens: 1e8, output: 1e6, msgs: 3000 }],
      tools: [{ name: 'Bash', count: 19840 }, { name: 'Read', count: 11210 }, { name: 'Edit', count: 8420 }, { name: 'Grep', count: 3980 }, { name: 'Write', count: 1380 }, { name: 'WebSearch', count: 912 }, { name: 'Agent', count: 318 }],
      mcp: [], skills: [], agents: [{ name: 'Explore', count: 190 }], slash: [], bash: [{ name: 'git status', count: 2104 }, { name: 'pytest', count: 1380 }],
      languages: [{ name: 'Python', count: 4200 }, { name: 'TypeScript', count: 2900 }, { name: 'Markdown', count: 1100 }, { name: 'Rust', count: 640 }, { name: 'CSS', count: 420 }, { name: 'SQL', count: 260 }],
      projects: [{ name: 'analytical-engine', prompts: 2140, tokens: 2.4e9, hours: 162, sessions: 120 }, { name: 'bernoulli-notes', prompts: 1320, tokens: 1.3e9, hours: 96, sessions: 80 }, { name: 'punch-cards', prompts: 870, tokens: 8e8, hours: 71, sessions: 61 }, { name: 'difference-engine', prompts: 640, tokens: 6e8, hours: 55, sessions: 40 }, { name: 'poetical-science', prompts: 410, tokens: 3e8, hours: 38, sessions: 33 }],
      chats: [], effort: [], entrypoints: [],
      words: { thanks: 214, please: 96, swears: 31, absolutelyRight: 178, interruptions: 57, questions: 2400, shouts: 12, images: 140, avgPromptChars: 310, longestPromptChars: 9200 },
      setup: null
    };
  }

  // ───────────────────────── reading files
  async function readLines(file, onLine) {
    var reader = file.stream().pipeThrough(new TextDecoderStream()).getReader(), buf = '';
    for (;;) {
      var r = await reader.read();
      if (r.done) break;
      buf += r.value;
      var nl, startAt = 0;
      while ((nl = buf.indexOf('\n', startAt)) >= 0) { onLine(buf.slice(startAt, nl)); startAt = nl + 1; }
      buf = buf.slice(startAt);
    }
    if (buf) onLine(buf);
  }

  // minimal .zip reader (central directory + deflate via DecompressionStream)
  async function unzip(file, want) {
    var size = file.size, tailLen = Math.min(size, 65557);
    var tail = new DataView(await file.slice(size - tailLen).arrayBuffer()), eocd = -1;
    for (var i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return [];
    var cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
    var cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), out = [], pos = 0, dec = new TextDecoder();
    while (pos + 46 <= cd.byteLength && cd.getUint32(pos, true) === 0x02014b50) {
      var method = cd.getUint16(pos + 10, true), csize = cd.getUint32(pos + 20, true);
      var nlen = cd.getUint16(pos + 28, true), elen = cd.getUint16(pos + 30, true), clen = cd.getUint16(pos + 32, true), lho = cd.getUint32(pos + 42, true);
      var nm = dec.decode(new Uint8Array(cd.buffer, pos + 46, nlen));
      pos += 46 + nlen + elen + clen;
      if (!want(nm)) continue;
      var lh = new DataView(await file.slice(lho, lho + 30).arrayBuffer());
      var dataStart = lho + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      var blob = file.slice(dataStart, dataStart + csize);
      if (method === 8) {
        if (typeof DecompressionStream === 'undefined') continue;
        blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      } else if (method !== 0) continue;
      out.push(new File([blob], nm.split('/').pop()));
    }
    return out;
  }

  async function entriesToFiles(items) {
    var files = [];
    async function walk(entry, path) {
      if (entry.isFile) {
        if (!/\.(jsonl|json|zip)$/i.test(entry.name)) return;
        var f = await new Promise(function (res, rej) { entry.file(res, rej); });
        f.cwPath = path + entry.name; files.push(f);
      } else if (entry.isDirectory) {
        if (/^(node_modules|\.git|tool-results|file-history|shell-snapshots)$/.test(entry.name)) return;
        var reader = entry.createReader();
        for (;;) {
          var batch = await new Promise(function (res, rej) { reader.readEntries(res, rej); });
          if (!batch.length) break;
          for (var i = 0; i < batch.length; i++) await walk(batch[i], path + entry.name + '/');
        }
      }
    }
    for (var i = 0; i < items.length; i++) await walk(items[i], '');
    return files;
  }

  async function ingest(files) {
    show('loading'); progress('');
    try {
      files = Array.prototype.slice.call(files);
      var an = window.CWAnalyzer.createAuto({ year: params.get('year') ? +params.get('year') : undefined });
      var ready = null, used = 0, lines = 0, i, extra = [];
      for (i = 0; i < files.length; i++) if (/\.zip$/i.test(files[i].name)) {
        progress(ui('unzip'));
        extra = extra.concat(await unzip(files[i], function (n) { return /(^|\/)(conversations|wrapped)\.json$/i.test(n) || /\.jsonl$/i.test(n); }));
      }
      files = files.concat(extra);
      var jsonl = files.filter(function (f) { return /\.jsonl$/i.test(f.name); });
      var jsons = files.filter(function (f) { return /\.json$/i.test(f.name) && f.size > 2; });
      for (i = 0; i < jsonl.length; i++) {
        var f = jsonl[i], path = f.cwPath || f.webkitRelativePath || f.name;
        if (/(^|\/)(tool-results|file-history)\//.test(path)) continue;
        progress(ui('reading') + ' ' + (i + 1) + ' / ' + jsonl.length + ' ' + ui('files'));
        var fctx = { file: path };
        await readLines(f, function (line) { lines++; an.feedLine(line, fctx); });
        used++;
      }
      // candidate JSON files: prefer the obvious names, cap the rest
      jsons.sort(function (a, b) { return (/conversations|wrapped/i.test(b.name) ? 1 : 0) - (/conversations|wrapped/i.test(a.name) ? 1 : 0); });
      for (i = 0; i < jsons.length && i < 40; i++) {
        var jf = jsons[i];
        if (!/conversations|wrapped/i.test(jf.name) && (jf.size > 5e6 || jsonl.length)) continue;
        progress(ui('parsing'));
        var data; try { data = JSON.parse(await jf.text()); } catch (e) { continue; }
        if (data && data.app === 'claude-wrapped' && data.totals) { ready = data; break; }
        if (Array.isArray(data) && data.length && (data[0].chat_messages || data[0].messages)) { an.feedChatExport(data); used++; }
      }
      if (ready) return start(ready);
      if (!used) return fail(ui('errNone'));
      var stats = an.finish({});
      if (!stats.totals.prompts) return fail(ui('errEmpty'));
      start(stats);
    } catch (err) {
      console.error(err);
      fail(ui('errNone'));
    }
  }

  // ───────────────────────── export
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(entries) { // stored (PNG is already compressed)
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    entries.forEach(function (e) {
      var nm = enc.encode(e.name), crc = crc32(e.data), lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, e.data.length, true); lh.setUint32(22, e.data.length, true); lh.setUint16(26, nm.length, true);
      parts.push(lh, nm, e.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, e.data.length, true); ch.setUint32(24, e.data.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, offset, true);
      central.push(ch, nm);
      offset += 30 + nm.length + e.data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.byteLength; }, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  }
  function status(msg) { $('status').textContent = msg || ''; }
  async function withBusy(btn, fn) {
    btn.disabled = true; var was = state.paused; setPaused(true);
    try { await fn(); } catch (e) { console.error(e); status(String(e.message || e)); }
    btn.disabled = false; setPaused(was);
  }
  async function stills(each) {
    for (var i = 0; i < state.slides.length; i++) {
      status(ui('rendering') + ' ' + (i + 1) + ' / ' + state.slides.length);
      await new Promise(function (r) { setTimeout(r, 0); });
      await each(await toBlob(renderStill(state.slides[i])), fileName(i, state.slides[i]), i);
    }
  }
  async function downloadAll() {
    var entries = [];
    await stills(async function (blob, name) { entries.push({ name: name, data: new Uint8Array(await blob.arrayBuffer()) }); });
    download(zip(entries), 'claude-wrapped-' + state.stats.year + '.zip');
    status(ui('zipped'));
  }
  async function downloadOne() {
    var s = state.slides[state.index];
    download(await toBlob(renderStill(s)), fileName(state.index, s));
    status(ui('saved'));
  }
  async function share() {
    var s = state.slides[state.index], blob = await toBlob(renderStill(s));
    var file = new File([blob], fileName(state.index, s), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Claude Wrapped ' + state.stats.year, text: '#ClaudeWrapped' }); status(ui('shared')); } catch (e) { /* cancelled */ }
    } else { download(blob, file.name); status(ui('saved')); }
  }

  // video: record the canvas while the stories play themselves
  function startRecording() {
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') return status(ui('noVideo'));
    var types = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = '';
    for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported(types[i])) { type = types[i]; break; }
    if (!type) return status(ui('noVideo'));
    var rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 10e6 }), chunks = [];
    rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      download(new Blob(chunks, { type: type.split(';')[0] }), 'claude-wrapped-' + state.stats.year + (type.indexOf('mp4') >= 0 ? '.mp4' : '.webm'));
      status(ui('videoDone'));
    };
    state.recording = { rec: rec, seconds: 5 };
    $('rec').hidden = false; $('videoBtn').textContent = ui('videoStop'); status(ui('recording'));
    setPaused(false); go(0); rec.start(250);
  }
  function stopRecording() {
    if (!state.recording) return;
    var r = state.recording; state.recording = null;
    $('rec').hidden = true; $('videoBtn').textContent = ui('video');
    setTimeout(function () { r.rec.stop(); }, 150);
    setPaused(true);
  }

  // headless export for the skill: render every slide and hand it to the local helper
  async function autoExport() {
    var base = params.get('export') === '1' ? '' : params.get('export');
    try {
      for (var i = 0; i < state.slides.length; i++) {
        var blob = await toBlob(renderStill(state.slides[i]));
        await fetch(base + '/save?name=' + encodeURIComponent(fileName(i, state.slides[i])), { method: 'POST', body: blob });
      }
      await fetch(base + '/done', { method: 'POST', body: String(state.slides.length) });
      document.title = 'cw-export-done';
    } catch (e) { document.title = 'cw-export-failed'; console.error(e); }
  }

  // ───────────────────────── frame-exact video (for the skill's --video)
  // Slides overlap by `tr` seconds: the next one pours in behind two bands of colour.
  function easeIO(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function wavePath(g, k, i) {
    var y = H + 150 - k * (H + 300), ph = i * 1.7 + k * 5;
    g.beginPath(); g.moveTo(-10, H + 10);
    for (var x = -10; x <= W + 10; x += 20) g.lineTo(x, y + Math.sin(x / W * Math.PI * 3 + ph) * 80 + Math.sin(x / W * Math.PI * 7 - ph * 1.3) * 26);
    g.lineTo(W + 10, H + 10); g.closePath();
  }
  function irisPath(g, k, i) {
    var R = Math.sqrt(W * W + H * H) / 2 * 1.2 * k, ph = i * 0.9 + k * 4;
    g.beginPath();
    for (var a = 0; a <= 120; a++) {
      var th = a / 120 * Math.PI * 2, r = R * (1 + 0.07 * Math.sin(th * 6 + ph) + 0.03 * Math.sin(th * 11 - ph * 2));
      g.lineTo(W / 2 + Math.cos(th) * r, H * 0.47 + Math.sin(th) * r);
    }
    g.closePath();
  }
  function transition(g, next, pNext, u, i, bg) {
    var shape = i % 2 ? irisPath : wavePath, lead = [[C.clay, C.ink], [C.pink, C.ink], [C.sun, C.ink], [C.violet, C.ink]][i % 4];
    var k1 = easeIO(u / 0.72), k2 = easeIO((u - 0.13) / 0.74), k3 = easeIO((u - 0.27) / 0.73);
    if (k1 > 0) { shape(g, k1, i); g.fillStyle = lead[0]; g.fill(); }
    if (k2 > 0) { shape(g, k2, i + 0.4); g.fillStyle = lead[1]; g.fill(); }
    if (k3 > 0) { g.save(); shape(g, k3, i + 0.8); g.clip(); paint(g, next, pNext, bg); g.restore(); }
  }
  function storyBars(g, idx, frac, n) {
    var m = 56, gap = 8, w = (W - 2 * m - gap * (n - 1)) / n;
    g.save();
    for (var j = 0; j < n; j++) {
      var x = m + j * (w + gap), f = j < idx ? 1 : j > idx ? 0 : Math.max(0, Math.min(1, frac));
      g.fillStyle = 'rgba(26,20,16,0.34)'; g.beginPath(); g.roundRect(x, 50, w, 9, 4.5); g.fill();
      if (f > 0) { g.fillStyle = C.cream; g.beginPath(); g.roundRect(x, 50, Math.max(9, w * f), 9, 4.5); g.fill(); }
    }
    g.restore();
  }
  async function videoExport() {
    var base = params.get('export') === '1' ? '' : params.get('export');
    var fps = 30, dur = Number(params.get('sec')) || 6, tr = 0.8, tail = 1.5, n = state.slides.length, sent = 0;
    state.exporting = true;
    try {
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'), bg = fullBg();
      for (var i = 0; i < n; i++) {
        var from = i ? tr : 0, to = i === n - 1 ? dur + tail : dur;
        for (var f = 0; from + f / fps < to - 1e-6; f++) {
          var p = from + f / fps;
          paint(g, state.slides[i], p, bg);
          if (i < n - 1 && p > dur - tr) transition(g, state.slides[i + 1], p - (dur - tr), (p - (dur - tr)) / tr, i, bg);
          storyBars(g, i, p / dur, n);
          var r = await fetch(base + '/frame', { method: 'POST', body: await toBlob(c, 'image/jpeg', 0.95) });
          if (!r.ok) throw new Error('frame rejected');
          sent++;
        }
      }
      await fetch(base + '/done', { method: 'POST', body: String(sent) });
      document.title = 'cw-export-done';
    } catch (e) { document.title = 'cw-export-failed'; console.error(e); }
  }

  // ───────────────────────── landing preview fan
  function drawFan() {
    try {
      var demo = demoStats(), sl = Slides.build(demo, { lang: state.lang, name: demo.name });
      var pick = ['tokens', 'intro', 'persona'], cards = document.querySelectorAll('.fan-card');
      pick.forEach(function (id, i) {
        var s = sl.filter(function (x) { return x.id === id; })[0]; if (!s || !cards[i]) return;
        cards[i].getContext('2d').drawImage(renderStill(s), 0, 0, cards[i].width, cards[i].height);
      });
    } catch (e) { console.warn(e); }
  }

  // ───────────────────────── wiring
  function wire() {
    $('heroYear').textContent = new Date().getFullYear();
    $('langBtn').onclick = $('langBtn2').onclick = toggleLang;
    $('demoBtn').onclick = function (e) { e.stopPropagation(); state.name = null; start(demoStats()); };
    $('pickFolder').onclick = function (e) { e.stopPropagation(); $('folderInput').click(); };
    $('pickFile').onclick = function (e) { e.stopPropagation(); $('fileInput').click(); };
    $('folderInput').onchange = $('fileInput').onchange = function (e) { if (e.target.files.length) ingest(e.target.files); e.target.value = ''; };
    var drop = $('drop');
    drop.onclick = function () { $('fileInput').click(); };
    drop.onkeydown = function (e) { if (e.target === drop && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('fileInput').click(); } };
    ['dragenter', 'dragover'].forEach(function (ev) { window.addEventListener(ev, function (e) { e.preventDefault(); if (state.screen === 'landing') drop.classList.add('over'); }); });
    window.addEventListener('dragleave', function (e) { if (!e.relatedTarget) drop.classList.remove('over'); });
    window.addEventListener('drop', async function (e) {
      e.preventDefault(); drop.classList.remove('over');
      if (state.screen === 'loading') return;
      var items = e.dataTransfer.items, entries = [];
      if (items && items.length && items[0].webkitGetAsEntry) {
        for (var i = 0; i < items.length; i++) { var en = items[i].webkitGetAsEntry(); if (en) entries.push(en); }
        show('loading'); progress('');
        ingest(await entriesToFiles(entries));
      } else if (e.dataTransfer.files.length) ingest(e.dataTransfer.files);
    });

    $('tapPrev').onclick = function () { go(state.index - 1); };
    $('tapNext').onclick = function () { go(state.index + 1); };
    $('prevBtn').onclick = function () { go(state.index - 1); };
    $('nextBtn').onclick = function () { go(state.index + 1); };
    $('playBtn').onclick = function () { setPaused(!state.paused); };
    var holdTimer = null, held = false;
    $('stage').addEventListener('pointerdown', function () { held = false; holdTimer = setTimeout(function () { held = true; setPaused(true); }, 260); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      $('stage').addEventListener(ev, function () { clearTimeout(holdTimer); if (held) { setPaused(false); held = false; } });
    });
    window.addEventListener('keydown', function (e) {
      if (state.screen !== 'viewer' || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') go(state.index + 1);
      else if (e.key === 'ArrowLeft') go(state.index - 1);
      else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPaused(!state.paused); }
    });
    $('dlAll').onclick = function () { withBusy($('dlAll'), downloadAll); };
    $('dlOne').onclick = function () { withBusy($('dlOne'), downloadOne); };
    $('shareBtn').onclick = function () { withBusy($('shareBtn'), share); };
    $('videoBtn').onclick = function () { if (state.recording) stopRecording(); else startRecording(); };
    $('nameInput').oninput = function (e) { state.name = e.target.value.trim(); rebuild(); };
    $('hidePrompts').onchange = function (e) { state.hidePrompts = e.target.checked; rebuild(); };
    $('hideCost').onchange = function (e) { state.hideCost = e.target.checked; rebuild(); };
    $('saveJson').onclick = function () { download(new Blob([JSON.stringify(state.stats, null, 1)], { type: 'application/json' }), 'wrapped.json'); };
    $('resetBtn').onclick = function () { if (state.recording) stopRecording(); state.stats = null; state.name = null; show('landing'); };
  }

  async function boot() {
    applyLang(); wire();
    try {
      await Promise.all([
        document.fonts.load('900 80px "Fraunces Wonk"'), document.fonts.load('italic 900 80px "Fraunces Wonk"'),
        document.fonts.load('700 30px "DM Sans"'), document.fonts.load('500 30px "DM Mono"')
      ]);
    } catch (e) { /* fall back to system fonts */ }
    requestAnimationFrame(frame);
    var embedded = null;
    try { embedded = JSON.parse($('cw-data').textContent); } catch (e) {}
    if (embedded && embedded.totals) {
      start(embedded);
      if (params.get('export')) (params.get('video') ? videoExport : autoExport)();
    } else if (params.get('demo')) {
      start(demoStats());
      if (params.get('export')) (params.get('video') ? videoExport : autoExport)();
    } else {
      drawFan();
    }
  }
  boot();
})();
