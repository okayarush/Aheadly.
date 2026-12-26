// WardField: a framework-free canvas engine for the living ward map.
// It knows nothing about Leaflet or React. The host supplies project(lng, lat) => [x, y]
// and an optional per-frame view { x, y, k } so panning never rebuilds geometry.
import { C } from '../tokens';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const lum = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
const outCubic = (t) => 1 - Math.pow(1 - t, 3);
const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const SIGNAL = { satellite: rgb(C.cream), hospital: rgb('#FF8F80'), field: rgb(C.field) };

const ringsOf = (g) => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]);
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] * r[i][1]) - (r[i][0] * r[j][1]); return a / 2; };
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; } return c; };
const edgeDist = (x, y, r) => { let m = Infinity; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const ax = r[j][0]; const ay = r[j][1]; const dx = r[i][0] - ax; const dy = r[i][1] - ay; const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return m; };

// Label anchor: the grid point furthest from any edge, so text never sits on a border.
const anchorOf = (rings) => {
  const r = rings.reduce((a, b) => (Math.abs(ringArea(b[0])) > Math.abs(ringArea(a[0])) ? b : a))[0];
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  r.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  let best = [(x0 + x1) / 2, (y0 + y1) / 2]; let bd = -1; const N = 16;
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
    const x = x0 + ((x1 - x0) * i) / N; const y = y0 + ((y1 - y0) * j) / N;
    if (inRing(x, y, r)) { const d = edgeDist(x, y, r); if (d > bd) { bd = d; best = [x, y]; } }
  }
  return { at: best, r: bd };
};

export default class WardField {
  constructor(canvas, { reduced = false, labels = true, ambient = true } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduced = reduced; this.labels = labels; this.ambient = ambient;
    this.wards = []; this.byId = {}; this.fx = []; this.view = { x: 0, y: 0, k: 1 };
    this.markers = []; this.boundary = null; this.showBoundary = true; this.showWards = true;
    this.hover = null; this.selected = null; this.fillAlpha = 0.82;
    this.w = 0; this.h = 0; this.raf = 0; this.last = 0; this.nextAmbient = 1400;
    this.running = false; this.visible = true; this.inView = true;
    this.onFrame = null; this.onArrive = null; this.edge = 0.75; // boundary opacity
    this.hatch = this.makeHatch();
    this.tick = this.tick.bind(this);
    this.onVis = () => { this.visible = !document.hidden; this.wake(); };
    document.addEventListener('visibilitychange', this.onVis);
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver(([e]) => { this.inView = e.isIntersecting; this.wake(); });
      this.io.observe(canvas);
    }
  }

  makeHatch() {
    const p = document.createElement('canvas'); p.width = p.height = 8;
    const c = p.getContext('2d'); c.strokeStyle = 'rgba(20,17,15,.5)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-2, 10); c.lineTo(10, -2); c.moveTo(-6, 6); c.lineTo(6, -6); c.moveTo(2, 14); c.lineTo(14, 2); c.stroke();
    return this.ctx.createPattern(p, 'repeat');
  }

  setWards(features) {
    this.wards = features.map(({ id, geometry }) => {
      const rings = ringsOf(geometry);
      return { id, rings, ...(({ at }) => ({ anchor: at }))(anchorOf(rings)), cur: rgb('#2B2622'), to: rgb('#2B2622'), severe: false, glow: 0, label: '', word: '', acted: false, lift: 0, seed: Math.random() * TAU, path: null };
    });
    this.byId = Object.fromEntries(this.wards.map((w) => [w.id, w]));
    if (this.project) this.rebuild();
    this.wake();
  }

  setBoundary(geometry) { this.boundary = geometry ? { rings: ringsOf(geometry), path: null } : null; if (this.project) this.rebuild(); this.wake(); }
  setMarkers(markers) { this.markers = markers; if (this.project) this.rebuild(); this.wake(); }

  // values: { [id]: { color, label, word, level, acted } }
  setValues(values, { instant = false } = {}) {
    this.wards.forEach((w) => {
      const v = values[w.id]; if (!v) return;
      w.to = rgb(v.color);
      if (instant || this.reduced) w.cur = w.to.slice();
      w.label = v.label == null ? '' : String(v.label); w.word = v.word || '';
      w.acted = !!v.acted; w.severe = v.level === 'CRITICAL' && !v.acted;
      w.glow = v.acted ? 0 : v.level === 'CRITICAL' ? 1 : v.level === 'HIGH' ? 0.3 : 0;
    });
    this.wake();
  }

  resize(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (this.w === w && this.h === h && this.dpr === d) return;
    this.w = w; this.h = h; this.dpr = d;
    this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d);
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`;
    this.wake();
  }

  setProjection(project) { this.project = project; this.rebuild(); this.wake(); }

  rebuild() {
    const P = this.project;
    const trace = (o) => {
      const path = new Path2D(); let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
      o.rings.forEach((poly) => poly.forEach((ring) => {
        ring.forEach(([lng, lat], i) => {
          const [x, y] = P(lng, lat);
          if (i) path.lineTo(x, y); else path.moveTo(x, y);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        });
        path.closePath();
      }));
      o.path = path; o.box = [x0, y0, x1, y1];
    };
    this.wards.forEach((w) => { trace(w); w.c = P(w.anchor[0], w.anchor[1]); w.sprite = null; w.room = Math.min(...w.rings.map((poly) => { const r = poly[0].map(([a, b]) => P(a, b)); return inRing(w.c[0], w.c[1], r) ? edgeDist(w.c[0], w.c[1], r) : Infinity; })); });
    if (this.boundary) trace(this.boundary);
    this.markers.forEach((m) => { m.p = P(m.lng, m.lat); });
  }

  // Blurred silhouette, rendered once at low resolution and reused every frame.
  glowSprite(w) {
    const key = w.to.join();
    if (w.sprite && w.sprite.key === key) return w.sprite;
    const [x0, y0, x1, y1] = w.box; const pad = 26;
    const bw = x1 - x0 + pad * 2; const bh = y1 - y0 + pad * 2;
    const s = Math.min(0.5, 420 / Math.max(bw, bh));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(bw * s)); cv.height = Math.max(1, Math.ceil(bh * s));
    const c = cv.getContext('2d');
    c.scale(s, s); c.translate(pad - x0, pad - y0);
    c.shadowColor = css(w.to, 1); c.shadowBlur = 20 * s; c.strokeStyle = css(w.to, 1); c.lineWidth = 5; c.lineJoin = 'round';
    c.stroke(w.path); c.stroke(w.path);
    w.sprite = { key, cv, x: x0 - pad, y: y0 - pad, w: bw, h: bh };
    return w.sprite;
  }

  hitTest(px, py) {
    const { x, y, k } = this.view;
    this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    const hit = this.wards.find((w) => w.path && this.ctx.isPointInPath(w.path, (px - x) / k, (py - y) / k));
    this.ctx.restore();
    return hit ? hit.id : null;
  }

  setHover(id, px, py) {
    if (id === this.hover) return;
    this.hover = id;
    const w = this.byId[id];
    if (w && w.path && !this.reduced) {
      const { x, y, k } = this.view;
      const o = px == null ? w.c : [(px - x) / k, (py - y) / k];
      this.fx.push({ kind: 'ripple', w, x: o[0], y: o[1], t: 0, d: 850 });
    }
    this.wake();
  }
  setSelected(id) { this.selected = id; this.wake(); }

  // ----- signature moves -----
  // from: ward id, [lng, lat], or 'sky'
  signal(type, from, toId, { delay = 0, d = 1050, onArrive } = {}) {
    const w = this.byId[toId];
    if (!w || !this.project) { if (onArrive) onArrive(); return; }
    if (this.reduced) { if (onArrive) onArrive(); return; }
    this.fx.push({ kind: 'comet', type, w, from, t: -delay, d, onArrive, bend: (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.14) });
    this.wake();
  }
  converge(toId, sources, onLand) {
    const n = sources.length; let left = n;
    if (!n) { onLand(); return; }
    sources.forEach((s, i) => this.signal(s.type, s.from, toId, { delay: i * 90, d: 760, onArrive: () => { left -= 1; if (left === 0) onLand(); } }));
  }
  land(id, level = 'HIGH') {
    const w = this.byId[id]; if (!w || this.reduced) return;
    this.fx.push({ kind: 'shock', w, t: 0, d: level === 'CRITICAL' ? 900 : 650, big: level === 'CRITICAL' });
    this.wake();
  }
  // Teams stream from `from` to the ward, then onArrive fires so the host can cool it.
  dispatch(from, toId, { count = 16, delay = 0, onArrive } = {}) {
    const w = this.byId[toId];
    if (!w || this.reduced) { if (onArrive) onArrive(); return; }
    const dots = Array.from({ length: count }, (_, i) => ({ o: i * 42, j: (Math.random() - 0.5) * 26, a: Math.random() * TAU, r: 8 + Math.random() * 26 }));
    this.fx.push({ kind: 'team', w, from, dots, t: -delay, d: 900 + count * 42 + 700, hit: 900, onArrive });
    this.wake();
  }
  cool(id, color, { delay = 0, onDone } = {}) {
    const w = this.byId[id]; if (!w) return;
    const c = rgb(color);
    if (this.reduced) { w.to = c; w.cur = c.slice(); w.acted = true; w.severe = false; w.glow = 0; if (onDone) onDone(); this.wake(); return; }
    this.fx.push({ kind: 'cool', w, c, t: -delay, d: 1100, onDone });
    this.wake();
  }

  // ----- loop -----
  wake() {
    if (this.dead) return;
    if (this.reduced) { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => { if (!this.dead) this.draw(0, 0); }); return; }
    if (!this.running && this.visible && this.inView) { this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.tick); }
  }
  tick(now) {
    if (this.dead || !this.visible || !this.inView) { this.running = false; return; }
    const dt = this.last ? Math.min(48, now - this.last) : 16; this.last = now;
    this.draw(now, dt);
    this.raf = requestAnimationFrame(this.tick);
  }

  pos(from) {
    if (from === 'sky') { const { x, y, k } = this.view; return [(this.w * 0.92 - x) / k, (-30 - y) / k]; }
    if (typeof from === 'string') return this.byId[from] ? this.byId[from].c : [0, 0];
    return this.project(from[0], from[1]);
  }

  ambientPulse(dt) {
    this.nextAmbient -= dt; if (this.nextAmbient > 0) return;
    this.nextAmbient = 1500 + Math.random() * 1500;
    const hot = this.wards.filter((w) => w.glow > 0); if (!hot.length) return;
    const w = hot[(Math.random() * hot.length) | 0];
    const hs = this.markers.filter((m) => m.kind === 'hospital');
    const roll = Math.random();
    if (roll < 0.36) this.signal('satellite', 'sky', w.id, { d: 1900 });
    else if (roll < 0.7 && hs.length) { const h = hs[(Math.random() * hs.length) | 0]; h.ping = 1; this.signal('hospital', [h.lng, h.lat], w.id, { d: 1500 }); }
    else { const o = this.wards[(Math.random() * this.wards.length) | 0]; if (o !== w) this.signal('field', o.id, w.id, { d: 1500 }); }
  }

  draw(now, dt) {
    const c = this.ctx; if (!this.w || !this.project) return;
    if (this.onFrame) this.onFrame(now, dt);
    if (this.ambient && !this.reduced && dt) this.ambientPulse(dt);
    const { x, y, k } = this.view; const d = this.dpr;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h);
    c.setTransform(d * k, 0, 0, d * k, d * x, d * y);
    const px = 1 / k; const breath = this.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(now / 1500);
    const lerp = 1 - Math.exp(-dt / 260);

    if (this.showWards) {
      this.wards.forEach((w) => {
        for (let i = 0; i < 3; i++) w.cur[i] += (w.to[i] - w.cur[i]) * lerp;
        const up = w.id === this.hover || w.id === this.selected ? 1 : 0;
        w.lift += (up - w.lift) * (this.reduced ? 1 : 1 - Math.exp(-dt / 90));
        c.fillStyle = css(w.cur, this.fillAlpha + (1 - this.fillAlpha) * w.lift); c.fill(w.path);
        if (w.severe) { c.fillStyle = this.hatch; c.fill(w.path); }
      });
      c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = 1.6 * px;
      this.wards.forEach((w) => c.stroke(w.path));
      this.wards.forEach((w) => {
        if (!w.glow) return;
        const b = this.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(now / 1500 + w.seed);
        const s = this.glowSprite(w);
        c.globalAlpha = w.glow * (0.12 + 0.78 * b); c.drawImage(s.cv, s.x, s.y, s.w, s.h);
      });
      c.globalAlpha = 1;
    }
    if (this.boundary && this.showBoundary) { c.strokeStyle = C.cream; c.globalAlpha = this.edge; c.lineWidth = 1.6 * px; c.stroke(this.boundary.path); c.globalAlpha = 1; }

    // effects clipped inside wards sit under labels
    this.fx.forEach((f) => {
      f.t += dt; const t = clamp(f.t / f.d, 0, 1); if (f.t < 0) return;
      if (f.kind === 'ripple') {
        c.save(); c.clip(f.w.path); const R = Math.hypot(f.w.box[2] - f.w.box[0], f.w.box[3] - f.w.box[1]) * 0.7;
        c.strokeStyle = css([252, 248, 243], (1 - t) * 0.8);
        for (let i = 0; i < 2; i++) { const e = outCubic(clamp(t * 1.25 - i * 0.2, 0, 1)); if (e > 0) { c.lineWidth = (3 - i) * px; c.beginPath(); c.arc(f.x, f.y, e * R, 0, TAU); c.stroke(); } }
        c.restore();
      } else if (f.kind === 'cool') {
        const b = f.w.box; const R = Math.hypot(b[2] - b[0], b[3] - b[1]) * outCubic(t);
        c.save(); c.clip(f.w.path); c.fillStyle = css(f.c, 0.95); c.beginPath(); c.arc(f.w.c[0], f.w.c[1], R, 0, TAU); c.fill();
        c.strokeStyle = css([252, 248, 243], 1 - t); c.lineWidth = 3 * px; c.stroke(); c.restore();
        if (t >= 1) { f.w.cur = f.c.slice(); f.w.to = f.c.slice(); f.w.acted = true; f.w.severe = false; f.w.glow = 0; if (f.onDone) f.onDone(); }
      }
    });

    const sel = this.byId[this.selected];
    if (sel && this.showWards) { c.strokeStyle = C.ink; c.lineWidth = 6 * px; c.stroke(sel.path); c.strokeStyle = C.cream; c.lineWidth = 3 * px; c.stroke(sel.path); }

    this.drawMarkers(c, px, dt, breath);
    if (this.labels && this.showWards) this.drawLabels(c, px);

    this.fx.forEach((f) => {
      if (f.t < 0) return; const t = clamp(f.t / f.d, 0, 1);
      if (f.kind === 'comet') this.drawComet(c, f, t, px);
      else if (f.kind === 'shock') {
        const R = (f.big ? 210 : 120) * px;
        for (let i = 0; i < (f.big ? 3 : 2); i++) {
          const e = outCubic(clamp(t * 1.3 - i * 0.14, 0, 1)); if (e <= 0 || e >= 1) continue;
          c.strokeStyle = i ? css(f.w.cur, 1 - e) : css([252, 248, 243], 1 - e); c.lineWidth = (f.big ? 7 : 4) * (1 - e) * px + 0.5 * px;
          c.beginPath(); c.arc(f.w.c[0], f.w.c[1], 10 * px + e * R, 0, TAU); c.stroke();
        }
      } else if (f.kind === 'team') this.drawTeam(c, f, px);
    });
    this.fx = this.fx.filter((f) => f.t < f.d);
  }

  drawLabels(c, px) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    this.wards.forEach((w) => {
      if (!w.label) return;
      const m = w.room / px; if (m < 9) return;
      const n = String(w.label).length; const wide = n > 3 ? 0.62 : n > 2 ? 0.7 : 0.86;
      const size = clamp(m * wide, n > 2 ? 9 : 11, 46);
      const light = lum(w.cur) < 0.5; c.fillStyle = light ? '#FFFFFF' : C.ink;
      const showId = m > 34;
      c.font = `900 ${size * px}px Inter, sans-serif`;
      if (w.severe) { c.lineWidth = 4 * px; c.strokeStyle = css(w.cur, 1); c.strokeText(w.label, w.c[0], w.c[1]); }
      c.fillText(w.label, w.c[0], w.c[1]);
      if (showId) {
        c.font = `700 ${11 * px}px Inter, sans-serif`;
        const top = w.id.replace('Sector-', 'Ward '); const y1 = w.c[1] - (size * 0.5 + 9) * px; const y2 = w.c[1] + (size * 0.5 + 9) * px;
        if (w.severe) { c.strokeText(top, w.c[0], y1); if (w.word && m > 40) c.strokeText(w.word, w.c[0], y2); }
        c.fillText(top, w.c[0], y1);
        if (w.word && m > 40) c.fillText(w.word, w.c[0], y2);
      }
    });
  }

  drawMarkers(c, px, dt, breath) {
    this.markers.forEach((m) => {
      if (!m.p) return; const [x, y] = m.p;
      if (m.ping > 0) {
        m.ping = Math.max(0, m.ping - dt / 900); const e = outCubic(1 - m.ping);
        c.strokeStyle = css(SIGNAL.hospital, m.ping); c.lineWidth = 2.5 * px; c.beginPath(); c.arc(x, y, (6 + e * 24) * px, 0, TAU); c.stroke();
      }
      if (m.kind === 'hospital') {
        const q = this.w < 600 ? 0.72 : 0.86; const s = 6.5 * q * px; c.fillStyle = C.ink; c.fillRect(x - s - px, y - s - px, 2 * s + 2 * px, 2 * s + 2 * px); c.fillStyle = C.cream; c.fillRect(x - s, y - s, 2 * s, 2 * s);
        c.fillStyle = C.red; c.fillRect(x - 1.4 * q * px, y - 4.5 * q * px, 2.8 * q * px, 9 * q * px); c.fillRect(x - 4.5 * q * px, y - 1.4 * q * px, 9 * q * px, 2.8 * q * px);
      } else if (m.kind === 'control') {
        const s = 9 * px; c.strokeStyle = css([254, 145, 6], 0.35 + 0.5 * breath); c.lineWidth = 2 * px; const r = s + (5 + 3 * breath) * px; c.strokeRect(x - r, y - r, 2 * r, 2 * r);
        c.fillStyle = C.ink; c.fillRect(x - s - 2 * px, y - s - 2 * px, 2 * s + 4 * px, 2 * s + 4 * px); c.fillStyle = C.orange; c.fillRect(x - s, y - s, 2 * s, 2 * s);
        c.font = `700 ${12 * px}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = C.cream; c.fillText(m.name, x, y + 22 * px);
      }
    });
  }

  curve(a, b, bend) { const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend; const my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend; return (t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]; }; }

  drawComet(c, f, t, px) {
    const at = this.curve(this.pos(f.from), f.w.c, f.bend); const col = SIGNAL[f.type]; const e = inOut(t);
    c.lineCap = 'round';
    for (let i = 14; i > 0; i--) {
      const a = Math.max(0, e - i * 0.017); const b = Math.max(0, e - (i - 1) * 0.017); if (a === b) continue;
      const p = at(a); const q = at(b); c.strokeStyle = css(col, (1 - i / 15) * 0.85); c.lineWidth = (0.8 + (1 - i / 15) * 3) * px;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
    }
    c.lineCap = 'butt';
    const [x, y] = at(e); const r = 4 * px; c.fillStyle = css(col, 1);
    if (f.type === 'satellite') c.fillRect(x - r, y - r, 2 * r, 2 * r);
    else if (f.type === 'hospital') { c.fillRect(x - r * 0.45, y - r * 1.3, r * 0.9, r * 2.6); c.fillRect(x - r * 1.3, y - r * 0.45, r * 2.6, r * 0.9); }
    else { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    if (t >= 1 && !f.done) {
      f.done = true; f.t = f.d + 1;
      this.fx = this.fx.concat({ kind: 'shock', w: f.w, t: 0, d: 520 });
      if (f.onArrive) f.onArrive(); if (this.onArrive) this.onArrive(f.type);
    }
  }

  drawTeam(c, f, px) {
    const a = this.pos(f.from); const at = this.curve(a, f.w.c, 0.16);
    f.dots.forEach((o) => {
      const t = (f.t - o.o) / 900; if (t < 0) return;
      let x; let y; let al = 1;
      if (t < 1) { const p = at(inOut(t)); const s = Math.sin(t * Math.PI); x = p[0] + Math.cos(o.a) * o.j * s * px; y = p[1] + Math.sin(o.a) * o.j * s * px; }
      else { const s = outCubic(clamp((t - 1) * 1.5, 0, 1)); x = f.w.c[0] + Math.cos(o.a) * o.r * s * px; y = f.w.c[1] + Math.sin(o.a) * o.r * s * px; al = 1 - clamp((t - 1) * 1.4, 0, 1); }
      if (al <= 0) return;
      c.globalAlpha = al; const s = 3.4 * px; c.fillStyle = C.ink; c.fillRect(x - s - px, y - s - px, 2 * s + 2 * px, 2 * s + 2 * px); c.fillStyle = C.orange; c.fillRect(x - s, y - s, 2 * s, 2 * s); c.globalAlpha = 1;
    });
    if (!f.sent && f.t >= f.hit) { f.sent = true; if (f.onArrive) f.onArrive(); }
  }

  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVis); if (this.io) this.io.disconnect();
  }
}
