// WardField: draws ward polygons, short labels and markers on a canvas. It only redraws when
// data, size, view, hover or selection change. With { live: true } those changes are eased
// (colours blend, the selected ward lifts, the rest recede) and drawing stops once settled.
// The host supplies project(lng, lat) => [x, y] and a view { x, y, k } for pan and zoom.
import { C } from '../tokens';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const bright = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const lum = (hex) => bright(rgb(hex));
const PALETTE = { light: { bg: 0.95, gap: '#FFFFFF', edge: 'rgba(60,70,90,.45)', city: 'rgba(40,48,64,.75)', ink: '#1D1D1F', ring: '#0B62CC' }, dark: { bg: 0.1, gap: '#14151A', edge: 'rgba(0,0,0,.35)', city: 'rgba(255,255,255,.5)', ink: '#1D1D1F', ring: '#FFFFFF' } };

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
  constructor(canvas, { labels = true, live = false, theme = 'light', font = 'Inter, sans-serif' } = {}) {
    this.live = live; this.theme = theme; this.font = font; this.last = 0;
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.labels = labels;
    this.wards = []; this.byId = {}; this.markers = []; this.boundary = null; this.view = { x: 0, y: 0, k: 1 };
    this.showBoundary = true; this.showWards = true; this.fillAlpha = 0.8; this.hover = null; this.selected = null; this.focus = null;
    this.w = 0; this.h = 0; this.raf = 0; this.onFrame = null;
  }

  setWards(features) {
    this.wards = features.map(({ id, geometry }) => { const rings = ringsOf(geometry); return { id, rings, anchor: anchorOf(rings).at, color: '#E6EBF0', label: '', path: null, now: [230, 235, 240], a: 0, lift: 0, text: 0 }; });
    this.byId = Object.fromEntries(this.wards.map((w) => [w.id, w])); if (this.project) this.rebuild(); this.wake();
  }
  setBoundary(geometry) { this.boundary = geometry ? { rings: ringsOf(geometry), path: null } : null; if (this.project) this.rebuild(); this.wake(); }
  setMarkers(markers) { this.markers = markers; if (this.project) this.rebuild(); this.wake(); }
  // values: { [id]: { color, label } }
  setValues(values) { this.wards.forEach((w) => { const v = values[w.id]; if (!v) return; const label = v.label == null ? '' : String(v.label); if (label !== w.label) w.text = 0; w.color = v.color; w.label = label; }); this.wake(); }
  setTheme(theme) { this.theme = theme; this.wake(); }
  setProjection(project) { this.project = project; this.rebuild(); this.wake(); }
  setHover(id) { if (id === this.hover) return; this.hover = id; this.wake(); }
  // Keeps the listed wards at full strength and lets the others recede. null shows all.
  setFocus(ids) { this.focus = ids ? new Set(ids) : null; this.wake(); }
  setSelected(id) { this.selected = id; this.wake(); }

  resize(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 2); if (this.w === w && this.h === h && this.dpr === d) return;
    this.w = w; this.h = h; this.dpr = d; this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d);
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`; this.wake();
  }

  rebuild() {
    const P = this.project;
    const trace = (o) => { const path = new Path2D(); o.rings.forEach((poly) => poly.forEach((ring) => { ring.forEach(([lng, lat], i) => { const [x, y] = P(lng, lat); if (i) path.lineTo(x, y); else path.moveTo(x, y); }); path.closePath(); })); o.path = path; };
    this.wards.forEach((w) => { trace(w); w.c = P(w.anchor[0], w.anchor[1]); w.room = Math.min(...w.rings.map((poly) => { const r = poly[0].map(([a, b]) => P(a, b)); return inRing(w.c[0], w.c[1], r) ? edgeDist(w.c[0], w.c[1], r) : Infinity; })); });
    if (this.boundary) trace(this.boundary);
    this.markers.forEach((m) => { m.p = P(m.lng, m.lat); });
  }

  hitTest(px, py) {
    const { x, y, k } = this.view; this.ctx.save(); this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    const hit = this.wards.find((w) => w.path && this.ctx.isPointInPath(w.path, (px - x) / k, (py - y) / k)); this.ctx.restore(); return hit ? hit.id : null;
  }

  // Keeps a redraw that is already queued. Cancelling and requeueing it would starve drawing
  // whenever something else calls wake() on every frame, such as a camera flight.
  wake() { if (this.dead || this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; if (!this.dead) this.draw(); }); }
  // Draws at once, so the wards land in the same frame as the map tiles under them.
  drawNow() { if (this.dead) return; cancelAnimationFrame(this.raf); this.raf = 0; this.draw(); }

  draw() {
    const c = this.ctx; if (!this.w || !this.project) return; if (this.onFrame) this.onFrame();
    const { x, y, k } = this.view; const d = this.dpr; const px = 1 / k;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h); c.setTransform(d * k, 0, 0, d * k, d * x, d * y); c.lineJoin = 'round';
    if (this.live) { this.drawLive(c, px); return; }
    if (this.showWards) {
      this.wards.forEach((w) => { c.globalAlpha = w.id === this.hover ? 1 : this.fillAlpha; c.fillStyle = w.color; c.fill(w.path); }); c.globalAlpha = 1;
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.5 * px; this.wards.forEach((w) => c.stroke(w.path)); c.strokeStyle = '#5B6B7B'; c.lineWidth = 0.9 * px; this.wards.forEach((w) => c.stroke(w.path));
    }
    if (this.boundary && this.showBoundary) { c.strokeStyle = C.ink; c.lineWidth = 1.8 * px; c.stroke(this.boundary.path); }
    const sel = this.byId[this.selected]; if (sel && this.showWards) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 6 * px; c.stroke(sel.path); c.strokeStyle = C.action; c.lineWidth = 3 * px; c.stroke(sel.path); }
    this.drawMarkers(c, px); if (this.labels && this.showWards) this.drawLabels(c, px);
  }

  // Moves every eased value towards its target. Returns true while anything is still moving.
  step() {
    const t = performance.now(); const dt = Math.min(48, t - (this.last || t - 16)); this.last = t; const snap = this.reduced; let busy = false;
    const to = (v, goal, ms) => { const d = goal - v; if (snap || Math.abs(d) < 0.004) return goal; busy = true; return v + d * (1 - Math.exp(-dt / ms)); };
    this.wards.forEach((w) => {
      const goal = rgb(w.color); w.now = w.now.map((v, i) => { const d = goal[i] - v; if (snap || Math.abs(d) < 0.8) return goal[i]; busy = true; return v + d * (1 - Math.exp(-dt / 130)); });
      const on = w.id === this.selected; const hot = w.id === this.hover;
      w.a = to(w.a, on || hot ? Math.min(1, this.fillAlpha + 0.16) : (this.focus ? !this.focus.has(w.id) : this.selected && !this.keep) ? this.fillAlpha * (this.focus ? 0.22 : this.theme === 'dark' ? 0.66 : 0.5) : this.fillAlpha, 120); w.lift = to(w.lift, on ? 1 : hot ? 0.4 : 0, 110); w.text = to(w.text, 1, 120);
    });
    if (!busy) this.last = 0; return busy;
  }

  drawLive(c, px) {
    const p = PALETTE[this.theme] || PALETTE.light; const busy = this.step();
    if (this.showWards) {
      this.wards.forEach((w) => { c.globalAlpha = w.a; c.fillStyle = `rgb(${w.now.map(Math.round).join()})`; c.fill(w.path); }); c.globalAlpha = 1;
      c.strokeStyle = p.edge; c.lineWidth = 2.6 * px; this.wards.forEach((w) => c.stroke(w.path)); c.strokeStyle = p.gap; c.lineWidth = 1.5 * px; this.wards.forEach((w) => c.stroke(w.path));
    }
    if (this.boundary && this.showBoundary) { c.strokeStyle = p.city; c.lineWidth = 1.6 * px; c.stroke(this.boundary.path); }
    if (this.showWards) this.wards.filter((w) => w.lift > 0.01).sort((a, b) => a.lift - b.lift).forEach((w) => {
      c.save(); c.shadowColor = `rgba(10,14,28,${0.45 * w.lift})`; c.shadowBlur = 26 * w.lift * this.dpr; c.shadowOffsetY = 9 * w.lift * this.dpr; c.fillStyle = `rgb(${w.now.map(Math.round).join()})`; c.fill(w.path); c.restore();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = (1.5 + 4.5 * w.lift) * px; c.stroke(w.path); if (w.id === this.selected) { c.strokeStyle = p.ring; c.globalAlpha = w.lift; c.lineWidth = 2.6 * px; c.stroke(w.path); c.globalAlpha = 1; }
    });
    this.drawMarkers(c, px); if (this.labels && this.showWards) this.drawLabels(c, px);
    if (busy) this.wake();
  }

  // Text colour follows what is actually behind it: the ward colour blended with the map.
  textOn(w) { if (!this.live) return lum(w.color) < 0.5 ? '#FFFFFF' : C.ink; const p = PALETTE[this.theme] || PALETTE.light; const a = w.lift > 0.5 ? 1 : w.a; return bright(w.now) * a + p.bg * (1 - a) < 0.5 ? '#FFFFFF' : p.ink; }

  // Ward number on the first line, layer value on the second.
  drawLabels(c, px) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    this.wards.forEach((w) => {
      const m = w.room / px; if (m < 7) return; const wide = m > 34; const f = clamp(m * 0.62, 10, 13);
      c.fillStyle = this.textOn(w); const name = wide ? w.id.replace('Sector-', 'Ward ') : w.id.slice(-2);
      if (m < 13 || !w.label) { c.font = `600 ${(wide ? 12 : 10) * px}px ${this.font}`; c.fillText(name, w.c[0], w.c[1]); return; }
      c.font = `500 ${(wide ? 12 : 10) * px}px ${this.font}`; c.fillText(name, w.c[0], w.c[1] - f * 0.58 * px); if (this.live) c.globalAlpha = w.text;
      c.font = `700 ${(wide ? 15 : f) * px}px ${this.font}`; c.fillText(w.label, w.c[0], w.c[1] + (wide ? 9 : f * 0.6) * px); c.globalAlpha = 1;
    });
  }

  // Hospitals: white disc with a navy "H", the usual road-map convention.
  drawMarkers(c, px) {
    const rooms = this.wards.map((w) => w.room / px).sort((a, b) => a - b);
    if (rooms.length && rooms[rooms.length >> 1] < 18) return; // Too small to share space with ward numbers.
    const taken = this.showWards ? this.wards.map((w) => [w.c[0], w.c[1] + 4 * px, 24 * px]) : [];
    this.markers.forEach((m) => {
      if (!m.p) return; let [x, y] = m.p;
      // Step a marker aside when it would cover a ward number or another marker.
      for (let n = 0; n < 6; n += 1) { const t = taken.find(([a, b, r]) => Math.hypot(x - a, y - b) < r - 0.01 * px); if (!t) break; const g = Math.hypot(x - t[0], y - t[1]); const [ux, uy] = g > 1 * px ? [(x - t[0]) / g, (y - t[1]) / g] : [1, 0]; x = t[0] + ux * t[2]; y = t[1] + uy * t[2]; }
      taken.push([x, y, 15 * px]);
      c.beginPath(); c.arc(x, y, 6.5 * px, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4 * px; c.stroke();
      c.fillStyle = C.ink; c.font = `700 ${8.5 * px}px ${this.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', x, y + 0.5 * px);
    });
  }

  destroy() { this.dead = true; cancelAnimationFrame(this.raf); }
}
