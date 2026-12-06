/*
 * Claude Wrapped — 2D drawing helpers (canvas), number formatting and colours.
 */
(function (root) {
  'use strict';

  var C = {
    cream: '#F0EEE6', paper: '#FAF9F5', ink: '#141413', clay: '#D97757', clayDeep: '#B5512F',
    pink: '#FF4FA3', violet: '#7B3FF2', blue: '#2D5BFF', lime: '#C8F031', sun: '#FFC531',
    teal: '#00C2A8', orange: '#FF7A1A', plum: '#2A0F4F', sky: '#8FD3FF', rose: '#FFB3D1', grey: '#87867F'
  };

  function serif(size, weight, italic) { return (italic ? 'italic ' : '') + (weight || 900) + ' ' + size + 'px "Fraunces Wonk", "Fraunces", Georgia, serif'; }
  function sans(size, weight) { return (weight || 500) + ' ' + size + 'px "DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif'; }
  function mono(size) { return '500 ' + size + 'px "DM Mono", ui-monospace, Menlo, monospace'; }

  // ---------- animation ----------
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); }
  function back(x) { x = clamp(x); var c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  /** progress of an element that starts at `delay` seconds and lasts `dur` */
  function at(p, delay, dur) { return ease((p - delay) / (dur || 0.7)); }
  /** draw fn faded + slid in */
  function reveal(ctx, p, delay, fn, dy) {
    var a = at(p, delay, 0.7);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(0, (1 - a) * (dy == null ? 46 : dy));
    fn(a);
    ctx.restore();
  }
  /** draw fn popped in with a slight overshoot, scaling around (x,y) */
  function pop(ctx, p, delay, x, y, fn) {
    var raw = clamp((p - delay) / 0.75);
    if (raw <= 0) return;
    var s = 0.6 + 0.4 * back(raw);
    ctx.save();
    ctx.globalAlpha *= clamp(raw * 3);
    ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y);
    fn(raw);
    ctx.restore();
  }
  function count(value, p, delay, dur) { return value * ease((p - delay) / (dur || 1.4)); }

  // ---------- text ----------
  function setSpacing(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }

  /** largest font size (<= size) at which `text` fits in maxW */
  function fit(ctx, text, maxW, fontFn, size, min) {
    var s = size;
    ctx.font = fontFn(s);
    var w = ctx.measureText(text).width;
    if (w > maxW) { s = Math.max(min || 20, Math.floor(s * maxW / w)); ctx.font = fontFn(s); }
    return s;
  }

  function wrap(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      // break monster tokens (paths, urls)
      while (ctx.measureText(w).width > maxW && w.length > 4) {
        var cut = w.length - 1;
        while (cut > 1 && ctx.measureText(w.slice(0, cut) + '-').width > maxW) cut--;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, cut) + '-'); w = w.slice(cut);
      }
      var test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, '') + '…';
    }
    return lines;
  }

  /** multi-line text; returns the y after the last line */
  function para(ctx, text, x, y, maxW, lineH, maxLines) {
    var ls = wrap(ctx, text, maxW, maxLines);
    for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], x, y + i * lineH);
    return y + ls.length * lineH;
  }

  function ellipsis(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  }

  /**
   * Psychedelic poster lettering: the word is extruded through a stack of
   * coloured, ink-outlined copies.
   */
  function echo(ctx, text, x, y, o) {
    var colors = o.colors || [C.violet, C.pink, C.sun];
    var dx = o.dx == null ? 7 : o.dx, dy = o.dy == null ? 9 : o.dy;
    var grow = o.grow == null ? 1 : o.grow; // 0..1 animates the extrusion
    ctx.save();
    ctx.font = o.font;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.stroke == null ? 10 : o.stroke;
    ctx.strokeStyle = o.ink || C.ink;
    for (var i = colors.length; i >= 1; i--) {
      var ox = dx * i * grow, oy = dy * i * grow;
      ctx.fillStyle = colors[i - 1];
      ctx.strokeText(text, x + ox, y + oy);
      ctx.fillText(text, x + ox, y + oy);
    }
    ctx.fillStyle = o.fill || C.cream;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // ---------- shapes ----------
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** sticker-like box: flat fill, ink outline, hard offset shadow */
  function sticker(ctx, x, y, w, h, o) {
    o = o || {};
    var r = o.r == null ? 28 : o.r, sh = o.shadow == null ? 10 : o.shadow;
    ctx.save();
    if (sh) { ctx.fillStyle = o.shadowColor || C.ink; rrect(ctx, x + sh, y + sh, w, h, r); ctx.fill(); }
    ctx.fillStyle = o.fill || C.cream; rrect(ctx, x, y, w, h, r); ctx.fill();
    ctx.lineWidth = o.lw == null ? 5 : o.lw; ctx.strokeStyle = o.ink || C.ink;
    if (ctx.lineWidth) ctx.stroke();
    ctx.restore();
  }

  /** text inside a pill; returns the pill width */
  function pill(ctx, text, x, y, o) {
    o = o || {};
    var size = o.size || 34, padX = o.padX || size * 0.72, h = o.h || size * 1.9;
    ctx.save();
    ctx.font = o.font || sans(size, 700);
    setSpacing(ctx, o.spacing || 0);
    var tw = ctx.measureText(text).width;
    var w = tw + padX * 2;
    var left = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    sticker(ctx, left, y - h / 2, w, h, { r: h / 2, fill: o.fill || C.ink, shadow: o.shadow == null ? 0 : o.shadow, shadowColor: o.shadowColor, lw: o.lw == null ? 0 : o.lw, ink: o.ink });
    ctx.fillStyle = o.color || C.cream;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, left + padX, y + size * 0.04);
    ctx.restore();
    return w;
  }

  /**
   * A hand-cut spark: irregular rounded rays around a centre. Our own drawing —
   * a nod to the genre of "AI sparkles", not anyone's logo.
   */
  function burst(ctx, x, y, r, o) {
    o = o || {};
    var rays = o.rays || 11, rot = o.rot || 0, seed = o.seed || 1, w = r * (o.thick || 0.2);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.lineCap = 'round';
    function pass(width, color) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      ctx.beginPath();
      for (var i = 0; i < rays; i++) {
        var a = (i / rays) * Math.PI * 2 + 0.1;
        var k = Math.sin((i + 1) * 12.9898 * seed) * 43758.5453; k = k - Math.floor(k);
        var len = (r - w / 2) * (0.72 + 0.28 * k);
        ctx.moveTo(Math.cos(a) * r * 0.08, Math.sin(a) * r * 0.08);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      }
      ctx.stroke();
    }
    if (o.stroke) pass(w + (o.lw || 5) * 2, o.stroke);
    pass(w, o.fill || C.clay);
    ctx.restore();
  }

  // ---------- numbers ----------
  function loc(lang) { return lang === 'es' ? 'de-DE' : 'en-US'; } // de-DE groups like Spanish, even 4-digit numbers
  function int(n, lang) { return Math.round(n).toLocaleString(loc(lang)); }
  function dec(n, lang, digits) {
    return Number(n).toLocaleString(loc(lang), { minimumFractionDigits: digits == null ? 1 : digits, maximumFractionDigits: digits == null ? 1 : digits });
  }
  /** 2_310_000_000 -> { num:'2,31', unit:'mil millones', short:'2,31 mil M' } */
  function big(n, lang) {
    var es = lang === 'es';
    function d(v) { return dec(v, lang, v >= 100 ? 0 : v >= 10 ? 1 : 2); }
    if (n >= 1e12) return { num: d(n / 1e12), unit: es ? 'billones' : 'trillion', short: d(n / 1e12) + (es ? ' B' : 'T') };
    if (n >= 1e9) return { num: d(n / 1e9), unit: es ? 'mil millones' : 'billion', short: d(n / 1e9) + (es ? ' mil M' : 'B') };
    if (n >= 1e6) return { num: d(n / 1e6), unit: es ? 'millones' : 'million', short: d(n / 1e6) + (es ? ' M' : 'M') };
    if (n >= 1e4) return { num: d(n / 1e3), unit: es ? 'mil' : 'thousand', short: d(n / 1e3) + (es ? ' mil' : 'k') };
    return { num: int(n, lang), unit: '', short: int(n, lang) };
  }

  root.CWDraw = {
    C: C, serif: serif, sans: sans, mono: mono,
    clamp: clamp, ease: ease, back: back, at: at, reveal: reveal, pop: pop, count: count,
    setSpacing: setSpacing, fit: fit, wrap: wrap, para: para, ellipsis: ellipsis, echo: echo,
    rrect: rrect, sticker: sticker, pill: pill, burst: burst,
    int: int, dec: dec, big: big
  };
})(typeof self !== 'undefined' ? self : this);
