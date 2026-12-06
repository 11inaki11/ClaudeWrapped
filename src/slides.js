/*
 * Claude Wrapped — the slides.
 * Every slide is { id, bg(p) -> shader options, draw(ctx, p) } on a 1080x1920 canvas.
 * `p` is seconds since the slide appeared; a large p gives the final, static frame.
 */
(function (root) {
  'use strict';
  var D = root.CWDraw, X = root.CWText, C = D.C;
  var W = 1080, H = 1920;

  function isle(cx, cy, rx, ry, n, color, rings, ringW) {
    return { x: cx / W, y: cy / W, rx: rx / W, ry: ry / W, n: n || 2, color: color, rings: rings == null ? 3 : rings, ringW: (ringW || 30) / W };
  }
  function label(ctx, text, x, y, color, size, align) {
    ctx.save();
    ctx.font = D.sans(size || 30, 700);
    D.setSpacing(ctx, (size || 30) * 0.16);
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }

  function build(stats, opts) {
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en' : 'es';
    var t = X.T[lang];
    var year = stats.year;
    var name = (opts.name != null ? opts.name : stats.name) || '';
    var tot = stats.totals;
    var localeDate = lang === 'es' ? 'es-ES' : 'en-US';
    function dateLong(iso) { return new Date(iso).toLocaleDateString(localeDate, { day: 'numeric', month: 'long' }); }
    function dateShort(iso) { return new Date(iso).toLocaleDateString(localeDate, { day: 'numeric', month: 'short' }).replace('.', ''); }
    function hhmm(iso) { var d = new Date(iso); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
    function dayIso(k) { return k + 'T12:00:00'; }

    var personaKey = X.pickPersona(stats);
    var persona = X.PERSONAS[personaKey];
    var personaName = persona[lang][0] + ' ' + persona[lang][1];

    // shared chrome: small brand chip on top, hashtag at the bottom
    function chrome(ctx, p) {
      var a = D.at(p, 0.05, 0.6);
      ctx.save();
      ctx.globalAlpha = a;
      // brand chip
      ctx.font = D.serif(34, 700, true);
      var bw = ctx.measureText('Claude Wrapped').width + 104;
      D.sticker(ctx, 56, 104, bw, 68, { r: 34, fill: C.ink, shadow: 0, lw: 0 });
      D.burst(ctx, 94, 138, 22, { fill: C.clay, rot: p * 0.25, seed: 3 });
      text(ctx, 'Claude Wrapped', 126, 150, D.serif(34, 700, true), C.cream, 'left');
      D.pill(ctx, String(year), W - 56, 138, { align: 'right', size: 32, fill: C.cream, color: C.ink, font: D.sans(32, 800), h: 68, padX: 28 });
      D.pill(ctx, '#ClaudeWrapped', W / 2, H - 92, { size: 28, fill: C.ink, color: C.cream, font: D.sans(28, 700), h: 60, padX: 30 });
      ctx.restore();
    }

    var slides = [];
    function add(id, bg, draw) {
      var idx = slides.length;
      slides.push({
        id: id,
        bg: function (p) {
          var o = bg(p);
          o.time = idx * 7.31 + p * 0.55 + (o.t0 || 0);
          if (o.seed == null) o.seed = idx * 1.37 + 0.5;
          return o;
        },
        draw: function (ctx, p) { draw(ctx, p); chrome(ctx, p); }
      });
    }

    // ───────────────────────── 1 · intro
    add('intro', function () {
      return { scene: 3, palette: [C.clay, C.pink, C.sun, C.violet, C.cream], center: [0.5, 960 / W], density: 1,
        isle: isle(540, 960, 372, 372, 2, C.ink, 4, 34) };
    }, function (ctx, p) {
      D.pop(ctx, p, 0.1, 540, 520, function () {
        D.burst(ctx, 540, 520, 150, { fill: C.clay, stroke: C.ink, lw: 12, rot: p * 0.18, seed: 2, rays: 12 });
      });
      D.reveal(ctx, p, 0.35, function () { label(ctx, t.yourYear, 540, 770, C.cream, 32); });
      D.reveal(ctx, p, 0.5, function () { text(ctx, 'Claude', 540, 915, D.serif(168, 600, true), C.cream); });
      D.pop(ctx, p, 0.7, 540, 1040, function (r) {
        D.echo(ctx, 'Wrapped', 540, 1090, { font: D.serif(196, 900), colors: [C.pink, C.violet, C.sun], fill: C.cream, grow: D.ease(r), stroke: 12 });
      });
      D.pop(ctx, p, 1.0, 540, 1240, function () {
        D.echo(ctx, String(year), 540, 1275, { font: D.serif(150, 900, true), colors: [C.clay], fill: C.lime, dx: 6, dy: 8, stroke: 10 });
      });
      if (name) D.pop(ctx, p, 1.3, 540, 1560, function () {
        var s = (t.of ? t.of + ' ' : '') + name;
        ctx.font = D.serif(64, 800, true);
        var w = Math.min(820, ctx.measureText(s).width + 110);
        ctx.save(); ctx.translate(540, 1560); ctx.rotate(-0.035);
        D.sticker(ctx, -w / 2, -62, w, 124, { r: 62, fill: C.cream, shadow: 12 });
        D.fit(ctx, s, w - 90, function (z) { return D.serif(z, 800, true); }, 64);
        ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 2);
        ctx.restore();
      });
    });

    // ───────────────────────── 2 · first prompt
    if (stats.first) add('first', function () {
      return { scene: 1, palette: [C.plum, C.violet, C.blue, '#3B1A7A', C.pink], ink: C.lime, line: 1, density: 1,
        isle: isle(540, 1000, 440, 590, 4.5, C.cream, 3, 30) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.25, function () { label(ctx, t.firstLabel, 540, 590, C.clayDeep, 32); });
      D.pop(ctx, p, 0.45, 540, 720, function (r) {
        var s = dateLong(stats.first.date);
        var z = D.fit(ctx, s, 730, function (q) { return D.serif(q, 900); }, 150);
        D.echo(ctx, s, 540, 760, { font: D.serif(z, 900), colors: [C.sun, C.pink], fill: C.clay, dx: 5, dy: 7, stroke: 9, grow: D.ease(r) });
      });
      D.reveal(ctx, p, 0.8, function () {
        text(ctx, '“', 170, 1050, D.serif(300, 900), C.violet, 'left');
      });
      D.reveal(ctx, p, 1.0, function () {
        var body = opts.hidePrompts ? t.firstHidden : stats.first.text;
        ctx.font = D.serif(52, 500, true); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        var ls = D.wrap(ctx, body, 690, 6);
        var y0 = 1000 + (6 - ls.length) * 30;
        for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], 195, y0 + i * 70);
      });
      D.reveal(ctx, p, 1.4, function () {
        var foot = t.firstFoot + (stats.first.project && !opts.hidePrompts ? ' · ' + t.inProject + ' ' + stats.first.project : '');
        ctx.font = D.sans(30, 600);
        text(ctx, D.ellipsis(ctx, foot, 700), 540, 1470, D.sans(30, 600), C.grey);
      });
    });

    // ───────────────────────── 3 · tokens
    add('tokens', function () {
      return { scene: 0, palette: [C.pink, C.clay, C.sun, C.violet, C.blue], density: 1,
        isle: isle(540, 900, 430, 470, 2.6, C.ink, 3, 32) };
    }, function (ctx, p) {
      var total = tot.tokens.total;
      var shown = D.big(D.count(total, p, 0.5, 1.6), lang), fin = D.big(total, lang);
      D.reveal(ctx, p, 0.2, function () {
        ctx.font = D.sans(32, 700); D.setSpacing(ctx, 5);
        ctx.fillStyle = C.cream; ctx.textAlign = 'center';
        var ls = D.wrap(ctx, t.tokensLabel, 560);
        for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], 540, 610 + i * 46);
        D.setSpacing(ctx, 0);
      });
      D.pop(ctx, p, 0.45, 540, 880, function (r) {
        var z = D.fit(ctx, fin.num, 700, function (q) { return D.serif(q, 900); }, 330);
        D.echo(ctx, p > 2.2 ? fin.num : shown.num, 540, 940, { font: D.serif(z, 900), colors: [C.pink, C.violet, C.blue], fill: C.lime, grow: D.ease(r), stroke: 13, dx: 8, dy: 10 });
      });
      D.reveal(ctx, p, 0.9, function () {
        if (fin.unit) text(ctx, fin.unit, 540, 1085, D.serif(88, 600, true), C.cream);
        text(ctx, t.ofTokens, 540, fin.unit ? 1160 : 1090, D.sans(40, 600), C.sun);
      });
      D.pop(ctx, p, 1.5, 540, 1560, function () {
        var out = tot.tokens.output;
        var perBook = lang === 'es' ? 550000 : 780000;
        var books = out / perBook;
        var line1 = t.wrote + ' ' + D.big(out, lang).short + ' ' + t.tokens;
        var line2 = books >= 1.5 ? '≈ ' + (books >= 20 ? D.int(books, lang) : D.dec(books, lang, 1)) + ' ' + t.quijotes
          : '≈ ' + D.int(out / 400, lang) + ' ' + t.pages;
        ctx.save(); ctx.translate(540, 1560); ctx.rotate(0.025);
        D.sticker(ctx, -400, -105, 800, 210, { r: 40, fill: C.cream, shadow: 14 });
        text(ctx, line1, 0, -22, D.sans(36, 600), C.ink);
        var z = D.fit(ctx, line2, 720, function (q) { return D.serif(q, 900, true); }, 66);
        text(ctx, line2, 0, 58, D.serif(z, 900, true), C.clayDeep);
        ctx.restore();
      });
    });

    // ───────────────────────── 4 · time + heatmap
    add('time', function () {
      return { scene: 5, palette: [C.teal, C.lime, C.sun, C.clay, C.pink], density: 1,
        isle: isle(540, 985, 452, 610, 5, C.cream, 3, 30) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { label(ctx, t.timeLabel, 540, 555, C.clayDeep, 32); });
      D.pop(ctx, p, 0.4, 540, 720, function (r) {
        var hrs = tot.hours >= 100 ? D.int(D.count(tot.hours, p, 0.4, 1.4), lang) : D.dec(D.count(tot.hours, p, 0.4, 1.4), lang, 1);
        var s = hrs + ' h';
        var fin = (tot.hours >= 100 ? D.int(tot.hours, lang) : D.dec(tot.hours, lang, 1)) + ' h';
        var z = D.fit(ctx, fin, 700, function (q) { return D.serif(q, 900); }, 250);
        D.echo(ctx, s, 540, 800, { font: D.serif(z, 900), colors: [C.sun, C.pink, C.violet], fill: C.clay, grow: D.ease(r), stroke: 11 });
      });
      D.reveal(ctx, p, 0.9, function () {
        text(ctx, t.hoursIn + ' ' + D.int(tot.activeDays, lang) + ' ' + t.activeDays, 540, 905, D.serif(44, 500, true), C.ink);
      });
      // 12 months × 31 days
      var vals = [], k;
      for (k in stats.days) if (stats.days[k][0] > 0) vals.push(stats.days[k][0]);
      vals.sort(function (a, b) { return a - b; });
      function q(f) { return vals.length ? vals[Math.min(vals.length - 1, Math.floor(vals.length * f))] : 1; }
      var q1 = q(0.35), q2 = q(0.65), q3 = q(0.9);
      var ramp = ['#DAD6CA', C.sun, C.clay, C.pink, C.violet];
      var mFirst = 11, mLast = 0;
      for (k in stats.days) { var mm = +k.slice(5, 7) - 1; if (mm < mFirst) mFirst = mm; if (mm > mLast) mLast = mm; }
      if (mFirst > mLast) { mFirst = 0; mLast = 11; }
      while (mLast - mFirst < 5) { if (mFirst > 0) mFirst--; if (mLast - mFirst < 5 && mLast < 11) mLast++; }
      var nRows = mLast - mFirst + 1;
      var x0 = 196, px = 23.4, py = Math.min(62, 420 / nRows), y0 = 1190 - ((nRows - 1) * py) / 2;
      var big = py >= 50;
      for (var m = mFirst; m <= mLast; m++) {
        var row = m - mFirst;
        var a = D.at(p, 1.1 + row * 0.05, 0.5);
        if (a <= 0) continue;
        ctx.save(); ctx.globalAlpha = a;
        text(ctx, t.months[m], x0 - 36, y0 + row * py + 9, D.sans(24, 700), C.grey, 'center');
        var dim = new Date(year, m + 1, 0).getDate();
        for (var d = 1; d <= dim; d++) {
          var key = year + '-' + (m < 9 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d;
          var v = stats.days[key] ? (stats.days[key][0] || (stats.days[key][2] ? 1 : 0)) : 0;
          var lvl = v <= 0 ? 0 : v <= q1 ? 1 : v <= q2 ? 2 : v <= q3 ? 3 : 4;
          ctx.fillStyle = ramp[lvl];
          ctx.beginPath();
          if (big && lvl) D.rrect(ctx, x0 + (d - 1) * px - 9.5, y0 + row * py - 9.5 - lvl * 4, 19, 19 + lvl * 8, 9.5);
          else ctx.arc(x0 + (d - 1) * px, y0 + row * py, lvl ? 9.5 : 6, 0, 6.2832);
          ctx.fill();
        }
        ctx.restore();
      }
      D.pop(ctx, p, 1.9, 540, 1482, function () {
        var s = t.streak + ': ' + D.int(stats.streak.len, lang) + ' ' + (stats.streak.len === 1 ? t.dayRow : t.daysRow);
        D.pill(ctx, s, 540, 1482, { size: 36, fill: C.ink, color: C.lime, font: D.sans(36, 700), h: 84, padX: 40 });
      });
    });

    // ───────────────────────── 5 · clock
    add('clock', function () {
      return { scene: 2, palette: [C.violet, C.plum, C.pink, C.blue, C.plum], center: [0.5, 930 / W], density: 1,
        isle: isle(540, 930, 400, 400, 2, C.ink, 3, 30) };
    }, function (ctx, p) {
      var peak = 0, max = 1, P = Math.max(1, tot.prompts), h;
      for (h = 0; h < 24; h++) if (stats.hours[h] > stats.hours[peak]) peak = h;
      max = Math.max(1, stats.hours[peak]);
      D.pop(ctx, p, 0.2, 540, 345, function () {
        ctx.save(); ctx.translate(540, 345); ctx.rotate(-0.03);
        D.sticker(ctx, -330, -72, 660, 144, { r: 72, fill: C.cream, shadow: 12 });
        text(ctx, t.clockLabel, 0, 26, D.serif(76, 900, true), C.ink);
        ctx.restore();
      });
      // radial bars, midnight on top
      for (h = 0; h < 24; h++) {
        var g = D.at(p, 0.5 + h * 0.03, 0.6);
        var ang = (h / 24) * Math.PI * 2 - Math.PI / 2;
        var len = 26 + 150 * (stats.hours[h] / max) * g;
        var r0 = 204;
        var day = h >= 7 && h < 20;
        ctx.save();
        ctx.translate(540, 930); ctx.rotate(ang);
        ctx.fillStyle = h === peak ? C.lime : day ? (h % 2 ? C.sun : C.clay) : (h % 2 ? C.pink : C.violet);
        D.rrect(ctx, r0, -15, len, 30, 15); ctx.fill();
        ctx.restore();
      }
      [0, 6, 12, 18].forEach(function (hh) {
        var a2 = (hh / 24) * Math.PI * 2 - Math.PI / 2;
        text(ctx, (hh < 10 ? '0' : '') + hh, 540 + Math.cos(a2) * 170, 930 + Math.sin(a2) * 170 + 9, D.sans(24, 700), C.grey);
      });
      D.reveal(ctx, p, 0.6, function () {
        text(ctx, (peak < 10 ? '0' : '') + peak + ':00', 540, 956, D.serif(76, 900), C.cream);
      }, 0);
      D.pop(ctx, p, 1.5, 540, 1545, function () {
        var night = pct(stats.nightPrompts, P), wk = pct(stats.weekendPrompts, P);
        var l1, l2 = '';
        if (night >= 8) { l1 = night + '% ' + t.nightShare; }
        else if (wk >= 25) { l1 = wk + '% ' + t.weekendShare; }
        else l1 = t.dayPerson;
        if (stats.owl) {
          var od = new Date(stats.owl.date);
          l2 = t.owlRecord + ': ' + hhmm(stats.owl.date) + ', ' + t.onA + ' ' + t.weekdays[od.getDay()];
        }
        ctx.save(); ctx.translate(540, 1545); ctx.rotate(0.02);
        D.sticker(ctx, -430, l2 ? -105 : -70, 860, l2 ? 210 : 140, { r: 40, fill: C.ink, shadow: 12, shadowColor: C.lime, ink: C.lime, lw: 0 });
        var z = D.fit(ctx, l1, 780, function (q) { return D.serif(q, 800, true); }, 54);
        text(ctx, l1, 0, l2 ? -18 : 18, D.serif(z, 800, true), C.cream);
        if (l2) { var z2 = D.fit(ctx, l2, 780, function (q) { return D.sans(q, 600); }, 34); text(ctx, l2, 0, 52, D.sans(z2, 600), C.lime); }
        ctx.restore();
      });
    });

    // ───────────────────────── 6 · top projects (or chats)
    var list = (stats.projects && stats.projects.length) ? stats.projects : stats.chats || [];
    var listIsChats = !(stats.projects && stats.projects.length);
    if (list.length) add('projects', function () {
      return { scene: 4, palette: [C.violet, C.pink, C.clay, C.sun, C.blue], density: 1,
        isle: isle(540, 985, 455, 640, 6, C.cream, 3, 30) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { label(ctx, listIsChats ? t.chatsLabel : t.projectsLabel, 540, 500, C.clayDeep, 30); });
      D.reveal(ctx, p, 0.35, function () {
        var s = listIsChats ? t.chatsTitle : t.projectsTitle;
        var z = D.fit(ctx, s, 780, function (q) { return D.serif(q, 900, true); }, 80);
        text(ctx, s, 540, 600, D.serif(z, 900, true), C.ink);
      });
      var rows = list.slice(0, 5), rowH = 168, y0 = 690;
      var tints = [C.lime, C.sun, C.rose, C.sky, '#E3DACB'];
      rows.forEach(function (pr, i) {
        D.reveal(ctx, p, 0.6 + i * 0.16, function () {
          var y = y0 + i * rowH;
          D.sticker(ctx, 140, y, 800, rowH - 26, { r: 30, fill: tints[i], shadow: i === 0 ? 9 : 0, lw: i === 0 ? 5 : 0 });
          text(ctx, String(i + 1), 205, y + 104, D.serif(104, 900, true), i === 0 ? C.clayDeep : C.ink, 'center');
          ctx.font = D.serif(54, 800);
          var nm = D.ellipsis(ctx, pr.name, 610);
          text(ctx, nm, 280, y + 68, D.serif(54, 800), C.ink, 'left');
          var meta = D.int(pr.prompts, lang) + ' ' + t.prompts + (pr.hours >= 1 ? ' · ' + D.int(pr.hours, lang) + ' h' : '') + (pr.tokens >= 1e6 ? ' · ' + D.big(pr.tokens, lang).short + ' tok' : '');
          text(ctx, meta, 282, y + 114, D.sans(29, 600), 'rgba(20,20,19,.66)', 'left');
        }, 30);
      });
    });

    // ───────────────────────── 7 · tools
    if (stats.tools && stats.tools.length >= 2) add('tools', function () {
      return { scene: 6, palette: [C.blue, C.cream, C.pink, C.sun, C.lime], center: [0.5, 0.9], density: 1,
        isle: isle(540, 950, 445, 590, 5, C.ink, 3, 30) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { label(ctx, t.toolsLabel, 540, 520, C.lime, 30); });
      D.reveal(ctx, p, 0.35, function () { text(ctx, t.toolsTitle, 540, 615, D.serif(78, 900, true), C.cream); });
      var rows = stats.tools.slice(0, 5), max = rows[0].count, cols = [C.lime, C.pink, C.sun, C.sky, C.clay];
      rows.forEach(function (tl, i) {
        var y = 700 + i * 142;
        D.reveal(ctx, p, 0.55 + i * 0.14, function () {
          text(ctx, tl.name, 190, y + 48, D.serif(58, 800), C.cream, 'left');
          text(ctx, D.int(D.count(tl.count, p, 0.6 + i * 0.14, 1.1), lang), 890, y + 48, D.mono(40), cols[i], 'right');
          var g = D.at(p, 0.7 + i * 0.14, 0.9);
          ctx.fillStyle = 'rgba(240,238,230,.14)'; D.rrect(ctx, 190, y + 70, 700, 24, 12); ctx.fill();
          ctx.fillStyle = cols[i]; D.rrect(ctx, 190, y + 70, Math.max(24, 700 * (tl.count / max) * g), 24, 12); ctx.fill();
        }, 30);
      });
      var fav = stats.bash && stats.bash[0];
      D.pop(ctx, p, 1.6, 540, 1590, function () {
        ctx.save(); ctx.translate(540, 1590); ctx.rotate(-0.025);
        D.sticker(ctx, -400, -95, 800, 190, { r: 36, fill: C.cream, shadow: 12 });
        if (fav) {
          label(ctx, t.favCommand.toUpperCase(), 0, -34, C.clayDeep, 26);
          var s = '$ ' + fav.name + '  ×' + D.int(fav.count, lang);
          var z = D.fit(ctx, s, 720, function (q) { return D.mono(q); }, 58);
          text(ctx, s, 0, 46, D.mono(z), C.ink);
        } else {
          text(ctx, D.int(tot.toolCalls, lang), 0, 2, D.serif(84, 900), C.clayDeep);
          text(ctx, t.toolCalls, 0, 56, D.sans(34, 600), C.ink);
        }
        ctx.restore();
      });
    });

    // ───────────────────────── 8 · model of the year
    var realModels = (stats.models || []).filter(function (m) { return m.id !== 'claude.ai'; });
    if (realModels.length) add('model', function () {
      return { scene: 2, palette: [C.clay, C.cream, C.sun, C.pink, C.cream], center: [0.5, 860 / W], density: 0.9,
        isle: isle(540, 860, 390, 390, 2, C.cream, 4, 30) };
    }, function (ctx, p) {
      var allMsgs = realModels.reduce(function (a, m) { return a + m.msgs; }, 0);
      var m0 = realModels[0];
      D.reveal(ctx, p, 0.25, function () {
        ctx.font = D.sans(30, 700); D.setSpacing(ctx, 5); ctx.fillStyle = C.clayDeep; ctx.textAlign = 'center';
        var ls = D.wrap(ctx, t.modelLabel, 460);
        for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], 540, 640 + i * 42);
        D.setSpacing(ctx, 0);
      });
      D.pop(ctx, p, 0.5, 540, 860, function (r) {
        var parts = m0.name.split(' ');
        if (parts.length >= 2) {
          var z1 = D.fit(ctx, parts[0], 640, function (q) { return D.serif(q, 900); }, 210);
          D.echo(ctx, parts[0], 540, 870, { font: D.serif(z1, 900), colors: [C.sun, C.pink, C.violet], fill: C.clay, grow: D.ease(r), stroke: 12 });
          D.echo(ctx, parts.slice(1).join(' '), 540, 1020, { font: D.serif(140, 900, true), colors: [C.lime], fill: C.ink, dx: 6, dy: 8, stroke: 0, grow: D.ease(r) });
        } else {
          var z = D.fit(ctx, m0.name, 640, function (q) { return D.serif(q, 900); }, 190);
          D.echo(ctx, m0.name, 540, 930, { font: D.serif(z, 900), colors: [C.sun, C.pink, C.violet], fill: C.clay, grow: D.ease(r), stroke: 12 });
        }
      });
      D.reveal(ctx, p, 1.0, function () {
        text(ctx, pct(m0.msgs, allMsgs) + '% ' + t.ofMessages, 540, 1115, D.serif(42, 500, true), C.ink);
      });
      var others = realModels.slice(1, 4);
      if (others.length) D.pop(ctx, p, 1.4, 540, 1540, function () {
        var hgt = 96 + others.length * 66;
        ctx.save(); ctx.translate(540, 1470 + hgt / 2); ctx.rotate(0.02);
        D.sticker(ctx, -360, -hgt / 2, 720, hgt, { r: 36, fill: C.ink, shadow: 12, shadowColor: C.violet, lw: 0 });
        label(ctx, t.alsoWith.toUpperCase(), 0, -hgt / 2 + 54, C.lime, 25);
        others.forEach(function (m, i) {
          var y = -hgt / 2 + 116 + i * 66;
          text(ctx, m.name, -300, y, D.serif(46, 700), C.cream, 'left');
          text(ctx, pct(m.msgs, allMsgs) + '%', 300, y, D.mono(38), C.sun, 'right');
        });
        ctx.restore();
      });
    });

    // ───────────────────────── 9 · code
    if (tot.linesAdded > 0) add('code', function () {
      return { scene: 0, palette: [C.lime, C.teal, C.blue, C.violet, C.sun], density: 0.9,
        isle: isle(540, 940, 440, 520, 3.4, C.ink, 3, 32) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { label(ctx, t.codeLabel, 540, 610, C.lime, 30); });
      D.pop(ctx, p, 0.4, 540, 800, function (r) {
        var fin = '+' + D.int(tot.linesAdded, lang);
        var z = D.fit(ctx, fin, 720, function (q) { return D.serif(q, 900); }, 230);
        D.echo(ctx, p > 2.2 ? fin : '+' + D.int(D.count(tot.linesAdded, p, 0.4, 1.6), lang), 540, 830,
          { font: D.serif(z, 900), colors: [C.teal, C.blue, C.violet], fill: C.lime, grow: D.ease(r), stroke: 12 });
      });
      D.reveal(ctx, p, 0.9, function () {
        text(ctx, t.linesWritten, 540, 945, D.serif(82, 600, true), C.cream);
        text(ctx, t.inFiles + ' ' + D.int(tot.filesTouched, lang) + ' ' + t.files, 540, 1012, D.sans(38, 600), C.sun);
      });
      // language pills, flowed in rows
      var langs = (stats.languages || []).slice(0, 6), cols = [C.lime, C.pink, C.sun, C.sky, C.clay, C.rose];
      var rowsL = [[]], rowW = 0, maxW = 640;
      ctx.font = D.sans(34, 700);
      langs.forEach(function (l, i) {
        var w = ctx.measureText(l.name).width + 62;
        if (rowW + w > maxW && rowsL[rowsL.length - 1].length) { rowsL.push([]); rowW = 0; }
        rowsL[rowsL.length - 1].push({ name: l.name, w: w, c: cols[i], i: i }); rowW += w + 14;
      });
      rowsL.slice(0, 3).forEach(function (row, ri) {
        var total = row.reduce(function (a, b) { return a + b.w + 14; }, -14), x = 540 - total / 2;
        row.forEach(function (it) {
          D.pop(ctx, p, 1.3 + it.i * 0.1, x + it.w / 2, 1120 + ri * 84, function () {
            D.pill(ctx, it.name, x, 1120 + ri * 84, { align: 'left', size: 34, fill: it.c, color: C.ink, font: D.sans(34, 700), h: 68, padX: 31 });
          });
          x += it.w + 14;
        });
      });
      if (tot.linesRemoved > 0) D.pop(ctx, p, 1.9, 540, 1590, function () {
        ctx.save(); ctx.translate(540, 1590); ctx.rotate(0.025);
        var s = '−' + D.int(tot.linesRemoved, lang);
        D.sticker(ctx, -300, -70, 600, 140, { r: 70, fill: C.cream, shadow: 12 });
        ctx.font = D.mono(54); var w1 = ctx.measureText(s).width;
        ctx.font = D.sans(32, 600); var s2 = lang === 'es' ? 'borradas' : 'removed'; var w2 = ctx.measureText(s2).width;
        var x = -(w1 + 18 + w2) / 2;
        text(ctx, s, x, 20, D.mono(54), C.clayDeep, 'left');
        text(ctx, s2, x + w1 + 18, 16, D.sans(32, 600), C.ink, 'left');
        ctx.restore();
      });
    });

    // ───────────────────────── 10 · relationship
    var w = stats.words || {};
    var rel = [
      [w.thanks, t.thanks, C.pink], [w.please, t.please, C.violet], [w.absolutelyRight, t.right, C.clay],
      [w.interruptions, t.cuts, C.blue], [w.swears, t.swears, C.orange], [w.shouts, t.shouts, C.teal],
      [w.images, t.images, C.teal], [w.questions, t.questions, C.blue]
    ].filter(function (r) { return r[0] > 0; }).slice(0, 4);
    if (rel.length >= 2) add('relationship', function () {
      return { scene: 4, palette: [C.pink, C.sun, C.clay, C.violet, C.rose], density: 1.1, seed: 4.2,
        isle: isle(540, 975, 452, 620, 5, C.cream, 3, 30) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { text(ctx, t.relTitle, 540, 580, D.serif(84, 900, true), C.ink); });
      var rowH = rel.length >= 4 ? 190 : 220, y0 = 660 + (4 - rel.length) * 30;
      rel.forEach(function (r, i) {
        var y = y0 + i * rowH;
        D.reveal(ctx, p, 0.5 + i * 0.22, function () {
          var num = D.int(D.count(r[0], p, 0.5 + i * 0.22, 1.1), lang) + '×';
          var fin = D.int(r[0], lang) + '×';
          var z = D.fit(ctx, fin, 330, function (q) { return D.serif(q, 900); }, 124);
          D.echo(ctx, num, 185, y + 112, { font: D.serif(z, 900), colors: [C.ink], fill: r[2], dx: 5, dy: 6, stroke: 0, align: 'left' });
          ctx.font = D.serif(z, 900);
          var nx = 185 + Math.max(ctx.measureText(fin).width, 150) + 34;
          ctx.font = D.serif(44, 600, true); ctx.fillStyle = C.ink; ctx.textAlign = 'left';
          var ls = D.wrap(ctx, r[1], 905 - nx, 2);
          for (var j = 0; j < ls.length; j++) ctx.fillText(ls[j], nx, y + (ls.length === 1 ? 96 : 68) + j * 54);
          if (i < rel.length - 1) { ctx.fillStyle = 'rgba(20,20,19,.12)'; ctx.fillRect(185, y + rowH - 22, 710, 3); }
        }, 30);
      });
      D.pop(ctx, p, 1.7, 540, 1590, function () {
        var polite = ((w.thanks || 0) + (w.please || 0)) / Math.max(1, tot.prompts) >= 0.06;
        var s = polite ? t.verdictPolite : t.verdictDirect;
        ctx.save(); ctx.translate(540, 1600); ctx.rotate(-0.02);
        D.sticker(ctx, -430, -92, 860, 184, { r: 40, fill: C.ink, shadow: 12, shadowColor: C.pink, lw: 0 });
        ctx.font = D.serif(44, 700, true); ctx.fillStyle = C.cream; ctx.textAlign = 'center';
        var ls = D.wrap(ctx, s, 760, 2);
        for (var j = 0; j < ls.length; j++) ctx.fillText(ls[j], 0, (ls.length === 1 ? 16 : -12) + j * 56);
        ctx.restore();
      });
    });

    // ───────────────────────── 11 · busiest day
    if (stats.busiest && stats.busiest.prompts > 0) add('busiest', function () {
      return { scene: 1, palette: [C.clay, C.orange, C.sun, C.pink, C.clayDeep], ink: C.plum, density: 1.1,
        isle: isle(540, 880, 420, 430, 2.4, C.ink, 3, 32) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.2, function () { label(ctx, t.busyLabel, 540, 640, C.sun, 30); });
      D.pop(ctx, p, 0.4, 540, 860, function (r) {
        var s = dateShort(dayIso(stats.busiest.date));
        var z = D.fit(ctx, s, 680, function (q) { return D.serif(q, 900); }, 230);
        D.echo(ctx, s, 540, 900, { font: D.serif(z, 900), colors: [C.orange, C.pink, C.violet], fill: C.cream, grow: D.ease(r), stroke: 12 });
      });
      D.reveal(ctx, p, 0.9, function () {
        text(ctx, D.int(D.count(stats.busiest.prompts, p, 0.9, 1.1), lang) + ' ' + t.prompts, 540, 1040, D.serif(76, 700, true), C.lime);
        if (stats.busiest.tokens > 0) text(ctx, D.big(stats.busiest.tokens, lang).short + ' ' + t.tokens, 540, 1104, D.sans(36, 600), C.cream);
      });
      var ls = stats.marathon || stats.longestSession;
      if (ls && ls.hours > 0) D.pop(ctx, p, 1.5, 540, 1540, function () {
        ctx.save(); ctx.translate(540, 1540); ctx.rotate(-0.02);
        D.sticker(ctx, -420, -128, 840, 256, { r: 40, fill: C.cream, shadow: 14 });
        label(ctx, t.longest.toUpperCase(), 0, -62, C.clayDeep, 26);
        text(ctx, D.dec(ls.hours, lang, 1) + ' h', 0, 26, D.serif(96, 900), C.ink);
        var ttl = opts.hidePrompts ? '' : (ls.title || '');
        if (ttl) { ctx.font = D.serif(34, 500, true); text(ctx, '«' + D.ellipsis(ctx, ttl, 680) + '»', 0, 84, D.serif(34, 500, true), C.grey); }
        ctx.restore();
      });
    });

    // ───────────────────────── 12 · receipt
    add('receipt', function () {
      return { scene: 0, palette: [C.violet, C.pink, C.blue, C.lime, C.sun], density: 1.15, seed: 9.1 };
    }, function (ctx, p) {
      var g = D.at(p, 0.2, 1.3);
      var rows = [
        [t.rInput, D.big(tot.tokens.input, lang).short],
        [t.rOutput, D.big(tot.tokens.output, lang).short]
      ];
      if (tot.tokens.cacheRead) rows.push([t.rCacheR, D.big(tot.tokens.cacheRead, lang).short]);
      if (tot.tokens.cacheWrite) rows.push([t.rCacheW, D.big(tot.tokens.cacheWrite, lang).short]);
      rows.push(null);
      rows.push([t.rSessions, '×' + D.int(tot.sessions, lang)]);
      if (tot.toolCalls) rows.push([t.rTools, '×' + D.int(tot.toolCalls, lang)]);
      if (tot.subagents) rows.push([t.rAgents, '×' + D.int(tot.subagents, lang)]);
      if (tot.webSearches) rows.push([t.rSearch, '×' + D.int(tot.webSearches, lang)]);
      if (tot.compactions) rows.push([t.rCompact, '×' + D.int(tot.compactions, lang)]);
      if (tot.thinkingHours >= 0.1) rows.push([t.rThink, D.dec(tot.thinkingHours, lang, 1) + ' h']);
      var showCost = tot.costUSD > 0 && !opts.hideCost;
      var rh = 56, hgt = 470 + rows.length * rh + (showCost ? 250 : 130) + 190;
      var top = Math.max(210, (H - hgt) / 2 - 10);
      ctx.save();
      ctx.translate(540, top); ctx.rotate(-0.022);
      ctx.translate(0, -(1 - g) * 500); ctx.globalAlpha = D.clamp(g * 2);
      var pw = 740, x = -pw / 2;
      function paper(off, col) {
        ctx.fillStyle = col; ctx.beginPath();
        ctx.moveTo(x + off, off); ctx.lineTo(x + pw + off, off); ctx.lineTo(x + pw + off, hgt + off);
        var teeth = 26, tw = pw / teeth;
        for (var i = teeth; i > 0; i--) { ctx.lineTo(x + (i - 0.5) * tw + off, hgt + 22 + off); ctx.lineTo(x + (i - 1) * tw + off, hgt + off); }
        ctx.closePath(); ctx.fill();
      }
      paper(16, C.ink); paper(0, C.paper);
      var y = 96;
      D.burst(ctx, 0, y - 10, 44, { fill: C.clay, seed: 2, rays: 12 });
      y += 96; text(ctx, 'Claude Wrapped', 0, y, D.serif(64, 900, true), C.ink);
      y += 56; label(ctx, '*** ' + t.receiptTitle + ' ' + year + ' ***', 0, y, C.ink, 26);
      y += 50;
      ctx.font = D.mono(26); ctx.fillStyle = C.grey; ctx.textAlign = 'left';
      ctx.fillText(new Date(stats.generatedAt).toLocaleDateString(localeDate), x + 56, y);
      if (name) { ctx.textAlign = 'right'; ctx.fillText(t.customer + ': ' + D.ellipsis(ctx, name.toUpperCase(), 280), x + pw - 56, y); }
      function dash(yy) { ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.setLineDash([10, 9]); ctx.beginPath(); ctx.moveTo(x + 56, yy); ctx.lineTo(x + pw - 56, yy); ctx.stroke(); ctx.restore(); }
      y += 34; dash(y); y += 62;
      rows.forEach(function (r) {
        if (!r) { dash(y - 22); y += 34; return; }
        text(ctx, r[0], x + 56, y, D.mono(33), C.ink, 'left');
        text(ctx, r[1], x + pw - 56, y, D.mono(33), C.ink, 'right');
        y += rh;
      });
      dash(y - 18); y += 52;
      text(ctx, t.rTotal, x + 56, y, D.sans(36, 800), C.ink, 'left');
      text(ctx, D.big(tot.tokens.total, lang).short, x + pw - 56, y, D.serif(58, 900), C.clayDeep, 'right');
      if (showCost) {
        y += 76;
        text(ctx, t.rCost, x + 56, y, D.sans(36, 800), C.ink, 'left');
        text(ctx, '$' + D.int(tot.costUSD, lang), x + pw - 56, y, D.serif(58, 900), C.violet, 'right');
        y += 46; text(ctx, t.rNote, x + 56, y, D.mono(21), C.grey, 'left');
      }
      y += 58;
      // barcode
      var bx = x + 110, seedN = (tot.tokens.total % 9973) + 7;
      ctx.fillStyle = C.ink;
      while (bx < x + pw - 110) { seedN = (seedN * 73 + 31) % 9973; var bw = 3 + (seedN % 4) * 3; ctx.fillRect(bx, y, bw, 84); bx += bw + 4 + (seedN % 3) * 3; }
      y += 132; label(ctx, t.rBye, 0, y, C.ink, 27);
      ctx.restore();
    });

    // ───────────────────────── 13 · archetype
    add('persona', function () {
      return { scene: persona.scene, palette: persona.pal, density: 1, center: [0.5, 0.86], seed: 2.7,
        isle: isle(540, 1010, 446, 560, 4, C.ink, 4, 30) };
    }, function (ctx, p) {
      D.pop(ctx, p, 0.15, 540, 470, function () {
        D.burst(ctx, 540, 470, 170, { fill: persona.pal[0] === C.plum || persona.pal[0] === '#2A0F4F' ? C.sun : C.cream, stroke: C.ink, lw: 12, rot: -p * 0.15, seed: 5, rays: 13 });
        D.burst(ctx, 540, 470, 88, { fill: C.clay, rot: p * 0.3, seed: 2, rays: 9 });
      });
      D.reveal(ctx, p, 0.4, function () { label(ctx, t.personaLabel, 540, 760, C.lime, 30); });
      var l1 = persona[lang][0], l2 = persona[lang][1];
      D.pop(ctx, p, 0.6, 540, 920, function (r) {
        var z1 = D.fit(ctx, l1, 700, function (q) { return D.serif(q, 900, true); }, 130);
        text(ctx, l1, 540, 905, D.serif(z1, 900, true), C.cream);
        var z2 = D.fit(ctx, l2, 740, function (q) { return D.serif(q, 900); }, 170);
        D.echo(ctx, l2, 540, 905 + z2 * 0.98, { font: D.serif(z2, 900), colors: [persona.pal[2], persona.pal[1]], fill: C.lime, grow: D.ease(r), stroke: 11, dx: 6, dy: 8 });
      });
      D.reveal(ctx, p, 1.1, function () {
        ctx.font = D.serif(46, 500, true); ctx.fillStyle = C.cream; ctx.textAlign = 'center';
        var ls = D.wrap(ctx, persona[lang][2], 700, 4);
        for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], 540, 1200 + i * 60);
      });
      // three supporting facts
      var P = Math.max(1, tot.prompts), chips = [];
      var bash = X.toolCount(stats, ['Bash']);
      if (personaKey === 'owl') chips.push(pct(stats.nightPrompts, P) + '% ' + (lang === 'es' ? 'de noche' : 'at night'));
      if (personaKey === 'weekender') chips.push(pct(stats.weekendPrompts, P) + '% ' + (lang === 'es' ? 'en finde' : 'on weekends'));
      if (tot.subagents && (personaKey === 'orchestrator' || chips.length < 3)) chips.push(D.int(tot.subagents, lang) + ' ' + (lang === 'es' ? 'subagentes' : 'subagents'));
      if (bash && (personaKey === 'shaman' || chips.length < 2)) chips.push(D.int(bash, lang) + ' ' + (lang === 'es' ? 'comandos' : 'commands'));
      if (chips.length < 3 && tot.projects > 1) chips.push(D.int(tot.projects, lang) + ' ' + (lang === 'es' ? 'proyectos' : 'projects'));
      if (chips.length < 3) chips.push(D.int(tot.prompts, lang) + ' prompts');
      if (chips.length < 3 && tot.hours >= 1) chips.push(D.int(tot.hours, lang) + ' h');
      chips = chips.slice(0, 3);
      var cols = [C.lime, C.pink, C.sun];
      ctx.font = D.sans(32, 700);
      var ws = chips.map(function (c) { return ctx.measureText(c).width + 58; });
      var totalW = ws.reduce(function (a, b) { return a + b + 14; }, -14);
      var scale = Math.min(1.12, 770 / totalW), xx = 540 - (totalW * scale) / 2;
      chips.forEach(function (c, i) {
        D.pop(ctx, p, 1.5 + i * 0.12, xx + ws[i] * scale / 2, 1460, function () {
          D.pill(ctx, c, xx, 1460, { align: 'left', size: 32 * scale, fill: cols[i], color: C.ink, font: D.sans(32 * scale, 700), h: 72 * scale, padX: 29 * scale, lw: 0, shadow: 0 });
        });
        xx += (ws[i] + 14) * scale;
      });
    });

    // ───────────────────────── 14 · summary (the one people share)
    add('summary', function () {
      return { scene: 3, palette: [C.pink, C.violet, C.sun, C.clay, C.lime], center: [0.5, 0.2], density: 1.1,
        isle: isle(540, 975, 462, 690, 7, C.ink, 3, 26) };
    }, function (ctx, p) {
      D.reveal(ctx, p, 0.15, function () {
        D.burst(ctx, 205, 440, 54, { fill: C.clay, rot: p * 0.2, seed: 2, rays: 12 });
        text(ctx, t.sumTitle, 280, 432, D.serif(60, 900, true), C.cream, 'left');
        var sub = (name ? name + ' · ' : '') + year;
        ctx.font = D.sans(32, 700);
        text(ctx, D.ellipsis(ctx, sub, 600), 282, 482, D.sans(32, 700), C.lime, 'left');
      });
      function col(x, title, items, delay, color) {
        D.reveal(ctx, p, delay, function () {
          label(ctx, title.toUpperCase(), x, 590, color, 24, 'left');
          items.slice(0, 5).forEach(function (it, i) {
            var y = 652 + i * 62;
            text(ctx, String(i + 1), x, y, D.serif(40, 900, true), color, 'left');
            ctx.font = D.sans(36, 700);
            text(ctx, D.ellipsis(ctx, it.name, 320), x + 44, y, D.sans(36, 700), C.cream, 'left');
          });
        });
      }
      col(150, listIsChats ? t.sumChats : t.sumProjects, list, 0.4, C.pink);
      col(570, t.sumTools, stats.tools || [], 0.55, C.sun);
      function stat(x, y, title, value, color, delay, maxW) {
        D.reveal(ctx, p, delay, function () {
          label(ctx, title.toUpperCase(), x, y, color, 24, 'left');
          var z = D.fit(ctx, value, maxW || 380, function (q) { return D.serif(q, 900); }, 104, 40);
          text(ctx, value, x, y + 34 + z * 0.74, D.serif(z, 900), C.cream, 'left');
        });
      }
      stat(150, 1010, t.sumTokens, D.big(tot.tokens.total, lang).short, C.lime, 0.75);
      stat(570, 1010, t.sumHours, D.int(tot.hours, lang) + ' h', C.sky, 0.85);
      stat(150, 1210, realModels.length ? t.sumModel : 'Prompts', realModels.length ? realModels[0].name : D.int(tot.prompts, lang), C.sun, 0.95);
      stat(570, 1210, t.sumStreak, D.int(stats.streak.len, lang) + ' ' + t.sumDays, C.pink, 1.05);
      D.pop(ctx, p, 1.3, 540, 1490, function () {
        ctx.save(); ctx.translate(540, 1490); ctx.rotate(-0.02);
        D.sticker(ctx, -390, -80, 780, 160, { r: 80, fill: C.lime, shadow: 10, shadowColor: C.pink, lw: 0 });
        label(ctx, t.sumPersona.toUpperCase(), 0, -24, C.ink, 23);
        var z = D.fit(ctx, personaName, 680, function (q) { return D.serif(q, 900, true); }, 68);
        text(ctx, personaName, 0, 42, D.serif(z, 900, true), C.ink);
        ctx.restore();
      });
      D.reveal(ctx, p, 1.5, function () {
        var bits = [D.int(tot.prompts, lang) + ' prompts', D.int(tot.activeDays, lang) + ' ' + t.sumDays];
        if (tot.linesAdded > 0) bits.push('+' + D.big(tot.linesAdded, lang).short + ' ' + t.linesWritten);
        text(ctx, bits.join('  ·  '), 540, 1618, D.mono(27), 'rgba(240,238,230,.78)');
        if (opts.url) text(ctx, opts.url, 540, 1664, D.mono(24), C.lime);
      });
    });

    return slides;
  }

  root.CWSlides = { build: build, W: W, H: H };
})(typeof self !== 'undefined' ? self : this);
