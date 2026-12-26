// Optional sound design. Off by default; the choice is remembered.
const KEY = 'cue_sound';
let ctx = null;
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage blocked */ }
const subs = new Set();

export const sound = {
  get enabled() { return on; },
  toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage blocked */ }
    subs.forEach((f) => f(on));
    if (on) sound.play('tick');
  },
  subscribe(f) { subs.add(f); return () => { subs.delete(f); }; },
  play(kind) {
    if (!on) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const spec = {
        tick: [880, 660, 0.05, 0.04, 'square'],
        arrive: [520, 780, 0.12, 0.05, 'sine'],
        land: [150, 42, 0.42, 0.22, 'sine'],
        cool: [320, 640, 0.6, 0.05, 'triangle'],
      }[kind];
      if (!spec) return;
      const [f0, f1, len, vol, type] = spec;
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + len);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + len);
    } catch (e) { /* audio unavailable */ }
  },
};
