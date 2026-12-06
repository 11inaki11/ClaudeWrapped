/*
 * Claude Wrapped — analyzer
 * Turns raw Claude data into one small, aggregated stats object.
 * Runs unchanged in Node (the skill) and in the browser (the web app).
 * Nothing here touches the network.
 *
 * Inputs it understands:
 *   - Claude Code transcripts: ~/.claude/projects/<project>/<session>.jsonl (+ subagents)
 *   - claude.ai data export:   conversations.json
 */
(function (root) {
  'use strict';

  // USD per million tokens. A snapshot used only for the "API-price equivalent"
  // estimate; the skill overrides it with the price list cached by Claude Code.
  var PRICES = {
    'claude-fable-5-2': [8, 40, 10, 16, 0.2],
    'claude-fable-5-1': [10, 50, 12.5, 20, 0.25],
    'claude-fable-5': [10, 50, 12.5, 20, 1],
    'claude-opus-5-5': [4, 20, 5, 8, 0.2],
    'claude-opus-5': [5, 25, 6.25, 10, 0.5],
    'claude-opus-4': [5, 25, 6.25, 10, 0.5],
    'claude-sonnet-5-5': [2, 10, 2.5, 4, 0.1],
    'claude-sonnet-5': [2, 10, 2.5, 4, 0.2],
    'claude-sonnet-4': [3, 15, 3.75, 6, 0.3],
    'claude-haiku-5': [0.1, 0.5, 0.125, 0.2, 0.01],
    'claude-haiku-4': [1, 5, 1.25, 2, 0.1],
    'claude-fable': [8, 40, 10, 16, 0.2],
    'claude-opus': [5, 25, 6.25, 10, 0.5],
    'claude-sonnet': [3, 15, 3.75, 6, 0.3],
    'claude-haiku': [1, 5, 1.25, 2, 0.1]
  };

  var LANGS = {
    py: 'Python', ipynb: 'Jupyter', js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', jsx: 'JavaScript',
    ts: 'TypeScript', tsx: 'TypeScript', html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'CSS', sass: 'CSS', less: 'CSS',
    md: 'Markdown', mdx: 'Markdown', json: 'JSON', jsonl: 'JSON', tex: 'LaTeX', bib: 'LaTeX', sh: 'Shell', bash: 'Shell', zsh: 'Shell',
    rs: 'Rust', go: 'Go', java: 'Java', kt: 'Kotlin', swift: 'Swift', c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++',
    cs: 'C#', rb: 'Ruby', php: 'PHP', sql: 'SQL', yaml: 'YAML', yml: 'YAML', toml: 'TOML', vue: 'Vue', svelte: 'Svelte',
    r: 'R', dart: 'Dart', lua: 'Lua', ex: 'Elixir', exs: 'Elixir', hs: 'Haskell', scala: 'Scala', m: 'Objective-C',
    txt: 'Texto', csv: 'CSV', xml: 'XML', svg: 'SVG', tf: 'Terraform', sol: 'Solidity', zig: 'Zig', jl: 'Julia',
    astro: 'Astro', prisma: 'Prisma', graphql: 'GraphQL', proto: 'Protobuf', gd: 'GDScript', glsl: 'GLSL'
  };

  var RE_THANKS = /\b(gracias|thanks|thank you|thx|merci|danke|obrigad[oa]|grazie|gràcies|eskerrik)\b/i;
  var RE_PLEASE = /\b(por favor|porfa|porfi|please|pls|plz|bitte|per favore|s'il (vous|te) pla[iî]t|si us plau)\b/i;
  var RE_SWEAR = /\b(mierda|joder|co[ñn]o|hostia|puta|puto|fuck\w*|shit\w*|damn|wtf|merde|scheisse|cazzo|carajo|crap)\b/i;
  var RE_RIGHT = /(you(?:'|’| a)re absolutely right|tienes (?:toda la |mucha |absolutamente )?raz[oó]n|toda la raz[oó]n|vous avez (?:tout à fait |absolument )?raison|hai (?:assolutamente |perfettamente )?ragione|du hast (?:vollkommen |absolut )?recht)/i;
  var RE_STRIP = /<(ide_opened_file|ide_selection|system-reminder|pasted_content[^>]*|user-prompt-submit-hook)>[\s\S]*?<\/(ide_opened_file|ide_selection|system-reminder|pasted_content|user-prompt-submit-hook)>/g;
  var RE_SYSTEM_PROMPT = /^\s*(<task-notification|<local-command|<command-message|<fork-boilerplate|<bash-|<user-memory-input|Caveat: The messages below|\[Request interrupted|This session is being continued)/;

  var IDLE_GAP = 10 * 60 * 1000;
  var RUN_GAP = 20 * 60 * 1000;  // a longer silence ends a "marathon" // gaps longer than this do not count as time "with Claude"

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function inc(map, key, by) { map[key] = (map[key] || 0) + (by == null ? 1 : by); }
  function top(map, n, keyName) {
    return Object.keys(map).map(function (k) { var o = {}; o[keyName || 'name'] = k; o.count = map[k]; return o; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, n);
  }
  function lines(s) { if (!s) return 0; var n = 1; for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++; return n; }
  function baseName(p) { if (!p) return ''; var parts = String(p).split(/[\\/]/).filter(Boolean); return parts[parts.length - 1] || ''; }
  function clip(s, n) { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

  function priceFor(model, table) {
    if (table[model]) return table[model];
    var best = null, bestLen = 0;
    for (var k in table) if (model.indexOf(k) === 0 && k.length > bestLen) { best = table[k]; bestLen = k.length; }
    return best;
  }

  function prettyModel(id) {
    var m = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(id);
    if (!m) {
      m = /claude-(\d+)(?:-(\d{1,2}))?-([a-z]+)/.exec(id); // legacy: claude-3-5-sonnet
      if (m) return m[3].charAt(0).toUpperCase() + m[3].slice(1) + ' ' + m[1] + (m[2] ? '.' + m[2] : '');
      return id;
    }
    return m[1].charAt(0).toUpperCase() + m[1].slice(1) + ' ' + m[2] + (m[3] ? '.' + m[3] : '');
  }

  function bashHead(cmd) {
    if (!cmd) return null;
    var parts = String(cmd).split(/&&|;|\n/);
    for (var i = 0; i < parts.length; i++) {
      var toks = parts[i].trim().split(/\s+/);
      while (toks.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[0]) || toks[0] === 'sudo' || toks[0] === 'time' || toks[0] === 'command')) toks.shift();
      if (!toks.length) continue;
      var head = baseName(toks[0]);
      if (head === 'cd' && i < parts.length - 1) continue;
      if (!/^[A-Za-z0-9_.+-]{1,24}$/.test(head)) continue;
      if ((head === 'git' || head === 'npm' || head === 'docker' || head === 'gh' || head === 'cargo' || head === 'uv' || head === 'pnpm' || head === 'yarn' || head === 'kubectl') && toks[1] && /^[a-z][a-z-]{1,14}$/.test(toks[1])) return head + ' ' + toks[1];
      return head;
    }
    return null;
  }

  /** Parse one transcript line; returns null for the bulky bookkeeping records we never need. */
  function parseLine(line) {
    if (!line || line.length < 20) return null;
    var head = line.slice(0, 60);
    if (head.indexOf('"type":"api-request') >= 0 || head.indexOf('"type":"attachment"') >= 0 ||
        head.indexOf('"type":"data-flow') >= 0 || head.indexOf('"type":"file-history') >= 0) return null;
    try { return JSON.parse(line); } catch (e) { return null; }
  }

  /**
   * Analyses this year and the previous one in a single pass and keeps the right
   * one: in January and February, last year's Wrapped is what people want.
   */
  function createAuto(opts) {
    opts = opts || {};
    if (opts.year) return createAnalyzer(opts);
    var now = opts.now || new Date(), y = now.getFullYear();
    var a = createAnalyzer({ year: y, prices: opts.prices }), b = createAnalyzer({ year: y - 1, prices: opts.prices });
    return {
      feedLine: function (line, ctx) { var o = parseLine(line); if (o) { a.feedRecord(o, ctx); b.feedRecord(o, ctx); } },
      feedRecord: function (o, ctx) { a.feedRecord(o, ctx); b.feedRecord(o, ctx); },
      feedChatExport: function (c) { a.feedChatExport(c); b.feedChatExport(c); },
      finish: function (meta) {
        var ra = a.finish(meta), rb = b.finish(meta);
        if (ra.totals.prompts === 0 && rb.totals.prompts > 0) return rb;
        if (now.getMonth() < 2 && rb.totals.prompts > ra.totals.prompts) return rb;
        return ra;
      }
    };
  }

  function createAnalyzer(opts) {
    opts = opts || {};
    var year = opts.year || new Date().getFullYear();
    var prices = opts.prices || PRICES;

    var seen = new Set();          // record uuids (resumed / forked sessions repeat history)
    var msgs = new Map();          // assistant message id -> usage record (streamed in several lines)
    var S = {
      prompts: 0, promptChars: 0, longestPrompt: 0, questions: 0, shouts: 0, images: 0,
      thanks: 0, please: 0, swears: 0, right: 0, interruptions: 0, slash: {},
      toolCalls: 0, tools: {}, mcp: {}, skills: {}, agents: {}, subagents: 0, bash: {},
      langs: {}, files: new Set(), linesAdded: 0, linesRemoved: 0, writes: 0,
      compactions: 0, apiErrors: 0, thinkingMs: 0, effort: {}, entry: {},
      days: {}, hours: new Array(24).fill(0), weekdays: new Array(7).fill(0),
      sessions: {}, projects: {}, first: null, owl: null, activeMs: 0,
      chat: { conversations: 0, messages: 0 }, sources: { code: false, chat: false },
      webSearches: 0, assistantChars: 0
    };
    var lastTs = {};               // session -> last event time, for active-time estimation
    var runs = {};                 // session -> start of the current uninterrupted stretch
    var marathon = null;

    function session(id, project) {
      var s = S.sessions[id];
      if (!s) s = S.sessions[id] = { prompts: 0, activeMs: 0, title: '', first: 0, last: 0, project: project || '', tokens: 0, src: 'code' };
      if (project && !s.project) s.project = project;
      return s;
    }
    function project(name) {
      var p = S.projects[name];
      if (!p) p = S.projects[name] = { prompts: 0, tokens: 0, activeMs: 0, sessions: new Set() };
      return p;
    }
    function tick(sid, proj, t) {
      var s = session(sid, proj);
      var prev = lastTs[sid];
      if (prev && t > prev && t - prev < IDLE_GAP) {
        var gap = t - prev;
        s.activeMs += gap; S.activeMs += gap;
        if (proj) project(proj).activeMs += gap;
      }
      if (!prev || t - prev > RUN_GAP) runs[sid] = t;
      else if (t > prev && (!marathon || t - runs[sid] > marathon.ms)) marathon = { ms: t - runs[sid], start: runs[sid], sid: sid };
      if (!prev || t > prev) lastTs[sid] = t;
      if (!s.first || t < s.first) s.first = t;
      if (t > s.last) s.last = t;
    }
    function day(d) {
      var k = dayKey(d);
      return S.days[k] || (S.days[k] = { p: 0, t: 0, m: 0 });
    }

    function humanPrompt(text, d, sid, proj, hasImage) {
      var t = d.getTime();
      S.prompts++;
      S.promptChars += text.length;
      if (text.length > S.longestPrompt) S.longestPrompt = text.length;
      if (text.indexOf('?') >= 0) S.questions++;
      var letters = text.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
      if (letters.length >= 8 && letters === letters.toUpperCase()) S.shouts++;
      if (RE_THANKS.test(text)) S.thanks++;
      if (RE_PLEASE.test(text)) S.please++;
      if (RE_SWEAR.test(text)) S.swears++;
      if (hasImage) S.images++;
      day(d).p++;
      S.hours[d.getHours()]++;
      S.weekdays[d.getDay()]++;
      session(sid, proj).prompts++;
      if (proj) { var p = project(proj); p.prompts++; p.sessions.add(sid); }
      if (text.length >= 12 && (!S.first || t < S.first.ts)) S.first = { ts: t, text: clip(text, 220), project: proj || '' };
      // night-owl moment: the prompt sent deepest into the night (00:00–05:59)
      var h = d.getHours();
      if (h < 6) {
        var depth = h * 60 + d.getMinutes();
        if (!S.owl || depth > S.owl.depth) S.owl = { depth: depth, ts: t };
      }
    }

    function toolUse(b) {
      var name = b.name || '?', input = b.input || {};
      S.toolCalls++;
      var mcp = /^mcp__(.+?)__(.+)$/.exec(name);
      if (mcp) { inc(S.mcp, mcp[1].replace(/^claude_ai_/, '').replace(/_/g, ' ')); inc(S.tools, 'MCP'); return; }
      inc(S.tools, name);
      if (name === 'Bash') { var h = bashHead(input.command); if (h) inc(S.bash, h); }
      else if (name === 'Skill') { if (input.skill) inc(S.skills, String(input.skill).replace(/^.*:/, '')); }
      else if (name === 'Agent' || name === 'Task') { S.subagents++; inc(S.agents, input.subagent_type || 'general-purpose'); }
      else if (name === 'WebSearch' || name === 'web_search') S.webSearches++;
      else if (name === 'Edit' || name === 'Write' || name === 'MultiEdit' || name === 'NotebookEdit' || name === 'str_replace_based_edit_tool') {
        var fp = input.file_path || input.notebook_path || input.path;
        if (fp) {
          S.files.add(fp);
          var ext = (/\.([A-Za-z0-9]{1,8})$/.exec(baseName(fp)) || [])[1];
          if (ext) inc(S.langs, LANGS[ext.toLowerCase()] || ('.' + ext.toLowerCase()));
        }
        S.writes++;
        if (input.content != null) S.linesAdded += lines(input.content);
        if (input.new_string != null) { S.linesAdded += lines(input.new_string); S.linesRemoved += lines(input.old_string); }
        if (input.new_source != null) S.linesAdded += lines(input.new_source);
        if (Array.isArray(input.edits)) input.edits.forEach(function (e) { S.linesAdded += lines(e.new_string); S.linesRemoved += lines(e.old_string); });
      }
    }

    /** One parsed line of a Claude Code transcript. */
    function feedRecord(o, ctx) {
      if (!o || typeof o !== 'object') return;
      var type = o.type;
      if (type === 'ai-title' || type === 'custom-title') {
        if (o.sessionId) session(o.sessionId).title = o.customTitle || o.aiTitle || '';
        return;
      }
      if (type === 'summary' && o.summary && o.leafUuid) return;
      if (type !== 'user' && type !== 'assistant' && type !== 'system') return;
      if (!o.timestamp) return;
      var d = new Date(o.timestamp);
      if (isNaN(d) || d.getFullYear() !== year) return;
      if (o.uuid) { if (seen.has(o.uuid)) return; seen.add(o.uuid); }
      S.sources.code = true;

      var sid = o.sessionId || (ctx && ctx.file) || 'unknown';
      // a session's project is the folder it was started in, even if Claude later cd's around
      var proj = ctx ? (ctx.proj || (ctx.proj = baseName(o.cwd))) : baseName(o.cwd);
      proj = proj || '';
      var t = d.getTime();
      var side = !!o.isSidechain || !!o.agentId;
      if (!side) tick(sid, proj, t);

      if (type === 'system') {
        if (o.subtype === 'compact_boundary') S.compactions++;
        else if (o.subtype === 'api_error') S.apiErrors++;
        return;
      }

      var msg = o.message || {};
      if (type === 'user') {
        if (o.entrypoint && !side) inc(S.entry, o.entrypoint);
        if (o.toolUseResult != null || o.isMeta || o.isCompactSummary || side) return;
        if (o.origin && o.origin.kind && o.origin.kind !== 'human') return;
        var c = msg.content, text = '', hasImage = false, isToolResult = false;
        if (typeof c === 'string') text = c;
        else if (Array.isArray(c)) c.forEach(function (b) {
          if (b.type === 'text') text += (text ? '\n' : '') + b.text;
          else if (b.type === 'image') hasImage = true;
          else if (b.type === 'tool_result') isToolResult = true;
        });
        if (isToolResult) return;
        if (/\[Request interrupted by user/.test(text)) { S.interruptions++; return; }
        var cmd = /<command-name>\/?([^<]+)<\/command-name>/.exec(text);
        if (cmd) { inc(S.slash, '/' + cmd[1].trim()); return; }
        text = text.replace(RE_STRIP, '').trim();
        if (!text || RE_SYSTEM_PROMPT.test(text)) return;
        humanPrompt(text, d, sid, proj, hasImage);
        return;
      }

      // assistant
      if (msg.model === '<synthetic>') return;
      if (o.thinkingDurationMs) S.thinkingMs += o.thinkingDurationMs;
      if (o.effort && !side) inc(S.effort, o.effort);
      if (Array.isArray(msg.content)) msg.content.forEach(function (b) {
        if (b.type === 'tool_use') toolUse(b);
        else if (b.type === 'text' && b.text) {
          S.assistantChars += b.text.length;
          if (!side && RE_RIGHT.test(b.text)) S.right++;
        }
      });
      var u = msg.usage;
      if (u) {
        var id = msg.id || o.uuid;
        var cc = u.cache_creation || {};
        msgs.set(id, {
          t: t, model: msg.model || 'unknown', proj: proj, sid: sid,
          i: u.input_tokens || 0, o: u.output_tokens || 0,
          r: u.cache_read_input_tokens || 0, w: u.cache_creation_input_tokens || 0,
          w1h: cc.ephemeral_1h_input_tokens || 0,
          th: (u.output_tokens_details && u.output_tokens_details.thinking_tokens) || 0
        });
      }
    }

    function feedLine(line, ctx) { var o = parseLine(line); if (o) feedRecord(o, ctx); }

    /** claude.ai export: the parsed conversations.json array. */
    function feedChatExport(conversations) {
      if (!Array.isArray(conversations)) return;
      conversations.forEach(function (conv) {
        var list = conv.chat_messages || conv.messages || [];
        var sid = 'chat:' + (conv.uuid || conv.id || Math.random());
        var used = false;
        list.forEach(function (m) {
          var when = m.created_at || m.timestamp;
          if (!when) return;
          var d = new Date(when);
          if (isNaN(d) || d.getFullYear() !== year) return;
          var key = m.uuid || (sid + when);
          if (seen.has(key)) return; seen.add(key);
          var text = m.text || '';
          var hasImage = (m.files && m.files.length > 0) || false;
          if (Array.isArray(m.content)) {
            var joined = '';
            m.content.forEach(function (b) {
              if (b.type === 'text' && b.text) joined += b.text;
              else if (b.type === 'tool_use' && m.sender !== 'human') toolUse({ name: b.name, input: {} });
            });
            if (!text) text = joined;
          }
          S.sources.chat = true; used = true;
          var s = session(sid, ''); s.src = 'chat'; s.title = conv.name || conv.title || '';
          tick(sid, '', d.getTime());
          S.chat.messages++;
          var est = Math.round(text.length / 3.6);
          if (m.sender === 'human' || m.role === 'user') {
            if (text.trim()) humanPrompt(text.trim(), d, sid, '', hasImage);
            msgs.set('in:' + key, { t: d.getTime(), model: 'claude.ai', proj: '', sid: sid, i: est, o: 0, r: 0, w: 0, w1h: 0, th: 0, est: true });
          } else {
            S.assistantChars += text.length;
            if (RE_RIGHT.test(text)) S.right++;
            msgs.set('out:' + key, { t: d.getTime(), model: 'claude.ai', proj: '', sid: sid, i: 0, o: est, r: 0, w: 0, w1h: 0, th: 0, est: true });
          }
        });
        if (used) S.chat.conversations++;
      });
    }

    function finish(meta) {
      meta = meta || {};
      var tok = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, thinking: 0, total: 0 };
      var models = {}, cost = 0, estimated = false, unpriced = false;
      msgs.forEach(function (m) {
        tok.input += m.i; tok.output += m.o; tok.cacheRead += m.r; tok.cacheWrite += m.w; tok.thinking += m.th;
        var all = m.i + m.o + m.r + m.w;
        var mm = models[m.model] || (models[m.model] = { tokens: 0, output: 0, msgs: 0 });
        mm.tokens += all; mm.output += m.o; mm.msgs++;
        day(new Date(m.t)).t += all; day(new Date(m.t)).m++;
        if (S.sessions[m.sid]) S.sessions[m.sid].tokens += all;
        if (m.proj) project(m.proj).tokens += all;
        if (m.est) { estimated = true; return; }
        var p = priceFor(m.model, prices);
        if (!p) { unpriced = true; return; }
        cost += (m.i * p[0] + m.o * p[1] + (m.w - m.w1h) * p[2] + m.w1h * p[3] + m.r * p[4]) / 1e6;
      });
      tok.total = tok.input + tok.output + tok.cacheRead + tok.cacheWrite;

      // days: streak, busiest
      var keys = Object.keys(S.days).sort();
      var activeKeys = keys.filter(function (k) { return S.days[k].p > 0 || S.days[k].m > 0; });
      var streak = { len: 0, start: '', end: '' }, run = 0, runStart = '', prev = null;
      activeKeys.forEach(function (k) {
        var d = new Date(k + 'T12:00:00');
        if (prev && Math.round((d - prev) / 864e5) === 1) run++; else { run = 1; runStart = k; }
        if (run > streak.len) streak = { len: run, start: runStart, end: k };
        prev = d;
      });
      var busiest = null;
      activeKeys.forEach(function (k) {
        var v = S.days[k];
        if (!busiest || v.p > busiest.prompts || (v.p === busiest.prompts && v.t > busiest.tokens)) busiest = { date: k, prompts: v.p, tokens: v.t };
      });

      var sessList = Object.keys(S.sessions).map(function (k) { return S.sessions[k]; }).filter(function (s) { return s.prompts > 0; });
      var longest = sessList.slice().sort(function (a, b) { return b.activeMs - a.activeMs; })[0];
      var projList = Object.keys(S.projects).map(function (k) {
        var p = S.projects[k];
        return { name: k, prompts: p.prompts, tokens: p.tokens, hours: +(p.activeMs / 36e5).toFixed(1), sessions: p.sessions.size };
      }).filter(function (p) { return p.prompts > 0; }).sort(function (a, b) { return b.prompts - a.prompts || b.tokens - a.tokens; });
      var chats = sessList.filter(function (s) { return s.src === 'chat' && s.title; })
        .sort(function (a, b) { return b.prompts - a.prompts; }).slice(0, 8)
        .map(function (s) { return { name: s.title, prompts: s.prompts, tokens: s.tokens, hours: +(s.activeMs / 36e5).toFixed(1) }; });

      var modelList = Object.keys(models).filter(function (k) { return k !== 'unknown'; }).map(function (k) {
        return { id: k, name: k === 'claude.ai' ? 'Claude' : prettyModel(k), tokens: models[k].tokens, output: models[k].output, msgs: models[k].msgs };
      }).sort(function (a, b) { return b.msgs - a.msgs; });

      var night = 0, weekend = S.weekdays[0] + S.weekdays[6];
      for (var h = 0; h < 6; h++) night += S.hours[h];
      night += S.hours[23];

      var compactDays = {};
      keys.forEach(function (k) { var v = S.days[k]; compactDays[k] = [v.p, v.t, v.m]; });

      return {
        v: 1,
        app: 'claude-wrapped',
        year: year,
        generatedAt: new Date().toISOString(),
        name: meta.name || '',
        sources: S.sources,
        totals: {
          sessions: sessList.length, prompts: S.prompts, messages: msgs.size, toolCalls: S.toolCalls,
          activeDays: activeKeys.length, hours: +(S.activeMs / 36e5).toFixed(1),
          tokens: tok, tokensEstimated: estimated && !S.sources.code, costUSD: +cost.toFixed(2), costPartial: unpriced,
          linesAdded: S.linesAdded, linesRemoved: S.linesRemoved, filesTouched: S.files.size, writes: S.writes,
          subagents: S.subagents, compactions: S.compactions, apiErrors: S.apiErrors,
          thinkingHours: +(S.thinkingMs / 36e5).toFixed(1), webSearches: S.webSearches,
          projects: projList.length, conversations: S.chat.conversations, wordsFromClaude: Math.round(S.assistantChars / 5.5)
        },
        first: S.first ? { date: new Date(S.first.ts).toISOString(), text: S.first.text, project: S.first.project } : null,
        days: compactDays,
        hours: S.hours,
        weekdays: S.weekdays,
        nightPrompts: night,
        weekendPrompts: weekend,
        owl: S.owl ? { date: new Date(S.owl.ts).toISOString() } : null,
        busiest: busiest,
        streak: streak,
        longestSession: longest ? { hours: +(longest.activeMs / 36e5).toFixed(1), title: longest.title, prompts: longest.prompts, date: new Date(longest.first).toISOString(), project: longest.project } : null,
        marathon: marathon ? { hours: +(marathon.ms / 36e5).toFixed(1), date: new Date(marathon.start).toISOString(), title: (S.sessions[marathon.sid] || {}).title || '', project: (S.sessions[marathon.sid] || {}).project || '' } : null,
        models: modelList,
        tools: top(S.tools, 12),
        mcp: top(S.mcp, 6),
        skills: top(S.skills, 6),
        agents: top(S.agents, 5),
        slash: top(S.slash, 6),
        bash: top(S.bash, 8),
        languages: top(S.langs, 8),
        projects: projList.slice(0, 8),
        chats: chats,
        effort: top(S.effort, 4),
        entrypoints: top(S.entry, 4),
        words: {
          thanks: S.thanks, please: S.please, swears: S.swears, absolutelyRight: S.right,
          interruptions: S.interruptions, questions: S.questions, shouts: S.shouts, images: S.images,
          avgPromptChars: S.prompts ? Math.round(S.promptChars / S.prompts) : 0, longestPromptChars: S.longestPrompt
        },
        setup: meta.setup || null
      };
    }

    return { feedLine: feedLine, feedRecord: feedRecord, feedChatExport: feedChatExport, finish: finish, year: year };
  }

  var api = { createAnalyzer: createAnalyzer, createAuto: createAuto, parseLine: parseLine, PRICES: PRICES, prettyModel: prettyModel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CWAnalyzer = api;
})(typeof self !== 'undefined' ? self : this);
