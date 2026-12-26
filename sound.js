// Every sound is made here with Web Audio. There are no audio files, so sound costs no data.
// Nothing is created until the visitor's first tap, click or key press.

var Sound = (() => {
  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: just not remembered */ } };

  let ctx, out, room, bed, timer, theme = 'start', step = 0;
  let muted = read('rk-muted') === '1';
  let music = read('rk-music') !== '0';
  const subs = [];
  const tell = () => subs.forEach((f) => f({ muted, music }));

  /** Master chain: a little generated room echo, then a limiter so stacked sounds never clip. */
  function chain(c) {
    const master = c.createGain(), limit = c.createDynamicsCompressor(), verb = c.createConvolver(), wet = c.createGain();
    limit.threshold.value = -12; limit.ratio.value = 12; limit.attack.value = 0.003;
    const len = Math.floor(c.sampleRate * 1.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = ir; wet.gain.value = 0.22;
    verb.connect(wet).connect(master); master.connect(limit).connect(c.destination);
    return { master, verb };
  }

  /** One soft note. */
  function note(c, to, { f, f2, t = 0, a = 0.004, d = 0.15, g = 0.1, type = 'sine', cut }) {
    const o = c.createOscillator(), v = c.createGain(), s = c.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + a + d);
    v.gain.setValueAtTime(0.0001, s);
    v.gain.exponentialRampToValueAtTime(g, s + a);
    v.gain.exponentialRampToValueAtTime(0.0001, s + a + d);
    let end = v;
    if (cut) { end = c.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = cut; v.connect(end); }
    o.connect(v); to.forEach((n) => end.connect(n));
    o.start(s); o.stop(s + a + d + 0.05);
  }

  /** A breath of filtered noise that slides from one pitch to another. */
  function air(c, to, { from, till, t = 0, d = 0.3, g = 0.05 }) {
    const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), v = c.createGain(), s = c.currentTime + t;
    src.buffer = b; flt.type = 'bandpass'; flt.Q.value = 1.2;
    flt.frequency.setValueAtTime(from, s); flt.frequency.exponentialRampToValueAtTime(till, s + d);
    v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(g, s + d * 0.35); v.gain.exponentialRampToValueAtTime(0.0001, s + d);
    src.connect(flt).connect(v); to.forEach((k) => v.connect(k)); src.start(s);
  }

  const FX = {
    move: (c, m, r) => { note(c, [m, r], { f: 880 * (0.98 + Math.random() * 0.04), f2: 700, d: 0.07, g: 0.26 }); air(c, [m], { from: 3800, till: 2400, d: 0.03, g: 0.08 }); },
    select: (c, m, r) => { note(c, [m, r], { f: 587.33, d: 0.2, g: 0.2 }); note(c, [m, r], { f: 880, t: 0.06, d: 0.34, g: 0.18 }); note(c, [r], { f: 1760, t: 0.06, d: 0.3, g: 0.025 }); },
    back: (c, m, r) => { note(c, [m, r], { f: 659.25, d: 0.12, g: 0.18 }); note(c, [m, r], { f: 440, t: 0.055, d: 0.2, g: 0.18 }); },
    bump: (c, m) => note(c, [m], { f: 150, f2: 90, d: 0.12, g: 0.4, type: 'triangle' }),
    menu: (c, m, r) => { air(c, [m, r], { from: 500, till: 2600, d: 0.36, g: 0.16 }); note(c, [m, r], { f: 440, t: 0.05, d: 0.28, g: 0.12 }); },
    menuClose: (c, m, r) => { air(c, [m, r], { from: 2200, till: 450, d: 0.28, g: 0.14 }); note(c, [m, r], { f: 330, d: 0.2, g: 0.13 }); },
    // Stepping inside: a chord that blooms from low to high over about two and a half seconds.
    enter: (c, m, r) => { [146.83, 220, 329.63, 440, 554.37, 880].forEach((f, i) => note(c, [m, r], { f, t: i * 0.09, a: 0.35, d: 1.7, g: 0.1 - i * 0.009, type: i < 2 ? 'triangle' : 'sine', cut: 2400 })); air(c, [r], { from: 300, till: 3200, d: 1.5, g: 0.05 }); },
    // Opening a live site: a quick rising run.
    launch: (c, m, r) => [440, 659.25, 880, 1318.5].forEach((f, i) => note(c, [m, r], { f, t: i * 0.06, d: 0.32, g: 0.07 })),
  };

  // Quiet background music: slow chords with a few plucked notes on top. The welcome screen is warmer, home is cooler.
  const THEMES = {
    start: [[110, 164.81, 246.94, 277.18], [92.5, 138.59, 220, 277.18], [73.42, 146.83, 220, 277.18], [82.41, 164.81, 207.65, 246.94]],
    home: [[98, 146.83, 220, 246.94], [82.41, 164.81, 196, 293.66], [65.41, 130.81, 196, 246.94], [73.42, 146.83, 220, 261.63]],
  };
  const BAR = 7;
  function bar(c, dry, wet, chord) {
    chord.forEach((f, i) => { note(c, [dry, wet], { f, t: i * 0.12, a: 2.4, d: 5.6, g: 0.013, type: 'triangle', cut: 750 }); note(c, [dry], { f: f * 1.003, a: 2.8, d: 5.2, g: 0.006, cut: 900 }); });
    for (let i = 0; i < 4; i++) if (Math.random() < 0.6) note(c, [wet, dry], { f: chord[1 + Math.floor(Math.random() * 3)] * 4, t: 0.6 + i * 1.5 + Math.random() * 0.3, a: 0.01, d: 1.1, g: 0.01 });
  }
  function playBars() {
    clearTimeout(timer);
    if (!ctx || muted || !music || document.hidden) return;
    const set = THEMES[theme]; bar(ctx, bed.dry, bed.wet, set[step++ % set.length]);
    timer = setTimeout(playBars, BAR * 1000);
  }
  const level = () => { if (bed) for (const g of [bed.dry, bed.wet]) g.gain.setTargetAtTime(music ? 1 : 0, ctx.currentTime, 0.25); };

  /** Called from the first real interaction. Browsers do not allow sound before that, and neither do we. */
  function wake() {
    if (muted || document.hidden) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); ctx.onstatechange = () => { if (ctx.state === 'running') playBars(); else clearTimeout(timer); }; // music follows the real state, so it never doubles up
      ({ master: out, verb: room } = chain(ctx));
      bed = { dry: ctx.createGain(), wet: ctx.createGain() }; bed.dry.connect(out); bed.wet.connect(room);
      bed.dry.gain.value = bed.wet.gain.value = 0; level();
    } else if (ctx.state !== 'running') { ctx.resume(); }
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume(); });

  return {
    wake,
    play(name) { if (muted) return; wake(); if (ctx) FX[name](ctx, out, room); },
    sleep() { clearTimeout(timer); ctx?.suspend(); },
    setTheme(t) { theme = t; },
    setMuted(v) { muted = v; write('rk-muted', v ? '1' : '0'); if (v) { clearTimeout(timer); ctx?.suspend(); } else wake(); tell(); },
    setMusic(v) { music = v; write('rk-music', v ? '1' : '0'); if (ctx) { level(); playBars(); } tell(); },
    onChange(f) { subs.push(f); f({ muted, music }); },
    get muted() { return muted; }, get music() { return music; }, get state() { return ctx ? ctx.state : 'none'; },
    _parts: { chain, FX, bar, THEMES }, // used only by the offline level check described in NOTES.md
  };
})();
