// All sound is made here from scratch: plucked strings, a loom's knock, cloth.
(function (root) {
  'use strict';
  let ctx = null, out = null, musicOut = null, timer = null;
  const on = { sound: true, music: false };
  const strings = new Map();

  function wake() { // browsers allow sound only after a tap
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return false;
      try { ctx = new AC(); } catch { return false; }
      out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination);
      musicOut = ctx.createGain(); musicOut.gain.value = 0.2; musicOut.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }

  function string(freq) { // Karplus-Strong: a short burst of noise that settles into a note
    const key = Math.round(freq * 10);
    if (strings.has(key)) return strings.get(key);
    const rate = ctx.sampleRate, len = Math.floor(rate * 1.5), buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
    const n = Math.max(2, Math.round(rate / freq)), line = new Float32Array(n);
    let low = 0;
    for (let i = 0; i < n; i++) { low = low * 0.45 + (Math.random() * 2 - 1) * 0.55; line[i] = low; }
    for (let i = 0, p = 0; i < len; i++) {
      const q = (p + 1) % n, v = line[p];
      line[p] = (v + line[q]) * 0.4978; p = q;
      d[i] = v * Math.min(1, (len - i) / 4000);
    }
    strings.set(key, buf);
    return buf;
  }
  function pluck(freq, at = 0, gain = 0.5, to = out) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = string(freq); g.gain.value = gain;
    s.connect(g).connect(to); s.start(ctx.currentTime + at);
  }
  function noise(at, dur, from, till, gain, q = 1) {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = buf; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + dur);
    g.gain.value = gain; s.connect(f).connect(g).connect(out); s.start(t);
  }
  function knock(at, freq, gain) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.09);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.15);
  }

  const NOTE = [293.66, 329.63, 392, 440, 523.25, 587.33]; // each yarn has its own string
  const FX = {
    pick: c => pluck(NOTE[c], 0, 0.45),
    drop: c => pluck(NOTE[c] / 2, 0, 0.3),
    take: list => list.forEach((c, i) => pluck(NOTE[c], i * 0.07, 0.42)),
    tap: () => knock(0, 260, 0.12),
    weave: () => { for (let i = 0; i < 4; i++) { knock(i * 0.15, 150, 0.3); noise(i * 0.15 + 0.05, 0.07, 1900, 900, 0.16); } },
    done: () => [293.66, 440, 587.33].forEach((f, i) => pluck(f, i * 0.06, 0.45)),
    keep: () => { noise(0, 0.24, 700, 2400, 0.22, 0.8); pluck(NOTE[5], 0.12, 0.3); },
    unroll: () => noise(0, 0.2, 2200, 500, 0.12, 0.7),
    guest: () => [587.33, 440, 587.33, 783.99, 880].forEach((f, i) => pluck(f, i * 0.1, 0.45)),
    turn: () => { pluck(440, 0, 0.28); pluck(587.33, 0.1, 0.28); },
    win: () => [293.66, 392, 440, 587.33, 783.99, 880, 1174.66].forEach((f, i) => pluck(f, i * 0.11, 0.5)),
    lose: () => [440, 392, 329.63, 293.66].forEach((f, i) => pluck(f, i * 0.17, 0.4)),
  };
  function play(name, arg) { if (on.sound && ctx && ctx.state === 'running') try { FX[name](arg); } catch (e) { console.warn('sound', name, e); } }

  // Music: a slow tune in six, made up as it goes. A phrase is invented, answered,
  // and brought back, over a droning low string.
  const MODE = [146.83, 164.81, 196, 220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33];
  let phrase = [], step = 0, next = 0, bar = 0;
  function invent(near) {
    let k = near; const p = [];
    for (let i = 0; i < 12; i++) {
      const strong = i % 3 === 0;
      k = Math.max(2, Math.min(MODE.length - 1, k + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
      p.push(strong || Math.random() < 0.45 ? k : null);
    }
    p[9] = 5; p[10] = p[11] = null;
    return p;
  }
  function tune() {
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
    while (next < ctx.currentTime + 0.6) {
      if (step === 0) {
        const part = bar % 4;
        if (part === 0) tune.a = bar % 16 === 0 || !tune.a ? invent(6) : tune.a;
        phrase = part === 1 ? invent(7) : part === 2 ? invent(8) : tune.a;
        bar++;
      }
      const at = next - ctx.currentTime, soft = 0.55 + Math.random() * 0.25;
      if (step % 6 === 0) pluck(73.42, at, 0.6, musicOut);
      if (step % 6 === 3) pluck(110, at, 0.4, musicOut);
      const k = phrase[step];
      if (k != null) { pluck(MODE[k], at, soft, musicOut); if (step % 6 === 0 && k > 3) pluck(MODE[k - 2], at + 0.02, soft * 0.45, musicOut); }
      step = (step + 1) % 12; next += 0.27;
    }
  }
  function set(what, value) {
    on[what] = value;
    if (what === 'music') {
      clearInterval(timer); timer = null;
      if (value) { wake(); timer = setInterval(tune, 150); }
    }
  }
  if (root.document) document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); });

  root.Sound = { wake, play, set, on };
})(typeof self !== 'undefined' ? self : globalThis);
