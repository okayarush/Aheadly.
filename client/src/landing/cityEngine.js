// A small orthographic 2.5D renderer for the ward map. Pure function of the state it is handed,
// so scroll can scrub it in either direction. No React, no three.js.
export const N = { night: '#0A1520', ground: '#13222F', dark: '#1E3143', edge: '#0A1520', white: '#FFFFFF', mute: '#93A6B8' };
export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
export const span = (p, a, b) => smooth((p - a) / (b - a));
// Keyframe track: [[position, value], ...] with eased segments.
export const track = (p, keys) => {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const [a, x] = keys[i - 1]; const [b, y] = keys[i]; return x + (y - x) * smooth((p - a) / (b - a)); }
  return keys[keys.length - 1][1];
};
export const ramp = (stops, t) => { const f = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(f)); return mix(stops[i], stops[i + 1], f - i); };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const NIGHT = rgb(N.night);
const FACE = "'Archivo', 'Inter', sans-serif";

export const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const segDist = (p, a, b) => { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const thin = (pts, tol) => {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = 0; let k = -1; for (let i = a + 1; i < b; i++) { const d = segDist(pts[i], pts[a], pts[b]); if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return pts.filter((_, i) => keep[i]);
};
const thinRing = (r, tol) => { const m = r.length >> 1; return thin(r.slice(0, m + 1), tol).slice(0, -1).concat(thin(r.slice(m), tol).slice(0, -1)); };
const centre = (r) => {
  const xs = r.map((q) => q[0]); const ys = r.map((q) => q[1]); const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  let best = [(x0 + x1) / 2, (y0 + y1) / 2]; let bd = -1;
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const q = [x0 + ((x1 - x0) * i) / 14, y0 + ((y1 - y0) * j) / 14]; if (!inside(q[0], q[1], r)) continue; let d = Infinity; for (let k = 0, l = r.length - 1; k < r.length; l = k++) d = Math.min(d, segDist(q, r[l], r[k])); if (d > bd) { bd = d; best = q; } }
  return { at: best, room: bd };
};
const rand = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

export class City {
  constructor(features) {
    const all = features.flatMap((f) => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]).flatMap((p) => p[0]));
    const lng = all.map((q) => q[0]); const lat = all.map((q) => q[1]);
    const a = Math.min(...lng); const b = Math.max(...lng); const c = Math.min(...lat); const d = Math.max(...lat);
    const kx = Math.cos((((c + d) / 2) * Math.PI) / 180); const half = Math.max((b - a) * kx, d - c) / 2;
    this.P = (x, y) => [((x - (a + b) / 2) * kx) / half, -(y - (c + d) / 2) / half];
    this.geoBox = [a, b, c, d];
    this.wards = features.map((f) => {
      const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
      const raw = polys.reduce((m, p) => (p[0].length > m.length ? p[0] : m), []).map(([x, y]) => this.P(x, y));
      const ring = thinRing(raw, 0.0028);
      let area = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      if (area < 0) ring.reverse(); // consistent winding, so outward normals are known
      const { at, room } = centre(ring);
      const mid = ring.reduce((m, q) => [m[0] + q[0] / ring.length, m[1] + q[1] / ring.length], [0, 0]);
      return { id: f.id, n: parseInt(f.id.slice(-2), 10), ring, at, room, mid };
    });
    this.byId = Object.fromEntries(this.wards.map((w) => [w.id, w]));
  }

  // Deterministic spread of people around one ward, ordered outward from its centre.
  scatter(id, count, reach) {
    const o = this.byId[id].at; const r = rand(77); const out = [];
    while (out.length < count) { const an = r() * Math.PI * 2; const d = Math.sqrt(r()) * reach; const x = o[0] + Math.cos(an) * d; const y = o[1] + Math.sin(an) * d; if (this.wards.some((w) => inside(x, y, w.ring))) out.push({ x, y, d: d / reach, j: r() }); }
    return out.sort((m, n) => m.d + m.j * 0.35 - n.d - n.j * 0.35);
  }

  camera(s) {
    const co = Math.cos((s.rot * Math.PI) / 180); const si = Math.sin((s.rot * Math.PI) / 180);
    const ct = Math.cos((s.tilt * Math.PI) / 180); const st = Math.sin((s.tilt * Math.PI) / 180);
    this.turn = (x, y) => [x * co - y * si, x * si + y * co];
    this.view = (x, y, z = 0) => { const dx = x - (s.fx || 0); const dy = y - (s.fy || 0); return [s.cx + s.s * (dx * co - dy * si), s.cy + s.s * ((dx * si + dy * co) * ct - z * st)]; };
  }

  poly(c, ring, z) { c.beginPath(); for (let i = 0; i < ring.length; i++) { const q = this.view(ring[i][0], ring[i][1], z); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath(); }

  prism(c, w, z0, z1, col, o = {}) {
    const r = w.ring;
    if (z1 - z0 > 0.002) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = r[j]; const [bx, by] = r[i]; const [nx, ny] = this.turn(by - ay, ax - bx);
        if (ny <= 0) continue;
        const lit = 0.5 + 0.5 * (nx / (Math.hypot(nx, ny) || 1));
        const f = css(mix(col, NIGHT, 0.66 - lit * 0.34));
        const p = this.view(ax, ay, z1); const q = this.view(bx, by, z1); const q0 = this.view(bx, by, z0); const p0 = this.view(ax, ay, z0);
        c.fillStyle = f; c.strokeStyle = f; c.lineWidth = 0.7; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(q0[0], q0[1]); c.lineTo(p0[0], p0[1]); c.closePath(); c.fill(); c.stroke();
      }
    }
    this.poly(c, r, z1); c.fillStyle = css(col); c.fill();
    c.lineJoin = 'round'; c.strokeStyle = o.edge || css(NIGHT, 0.85); c.lineWidth = o.line || 1; c.stroke();
  }

  graticule(c, a) {
    const [x0, x1, y0, y1] = this.geoBox; const st = 0.05; c.strokeStyle = css(rgb(N.mute), 0.16 * a); c.lineWidth = 1;
    const m = 0.1;
    const L = (p, q) => { const u = this.view(...this.P(...p)); const v = this.view(...this.P(...q)); c.beginPath(); c.moveTo(u[0], u[1]); c.lineTo(v[0], v[1]); c.stroke(); };
    for (let x = Math.ceil((x0 - m) / st) * st; x < x1 + m; x += st) L([x, y0 - m], [x, y1 + m]);
    for (let y = Math.ceil((y0 - m) / st) * st; y < y1 + m; y += st) L([x0 - m, y], [x1 + m, y]);
  }

  ring(c, w, z, r, front, col, a) {
    c.strokeStyle = css(col, a); c.lineWidth = 1.5; c.setLineDash([5, 5]); c.beginPath(); let pen = false;
    for (let i = 0; i <= 96; i++) { const t = (i / 96) * Math.PI * 2; const x = Math.cos(t) * r; const y = Math.sin(t) * r; if ((this.turn(x, y)[1] >= 0) !== front) { pen = false; continue; } const q = this.view(w.mid[0] + x, w.mid[1] + y, z); if (pen) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); pen = true; }
    c.stroke(); c.setLineDash([]);
  }

  // Dashed wireframe column: the outcome that did not happen.
  ghost(c, w, z0, z1, col, a) {
    c.save(); c.globalAlpha = a; this.poly(c, w.ring, z1); c.fillStyle = css(col, 0.16); c.fill(); c.strokeStyle = css(col); c.lineWidth = 1.5; c.setLineDash([5, 4]); c.stroke();
    const pts = w.ring.map((q) => [q, this.view(q[0], q[1], z1)]).sort((m, n) => m[1][0] - n[1][0]);
    [pts[0], pts[pts.length - 1]].forEach(([q, t]) => { const b = this.view(q[0], q[1], z0); c.beginPath(); c.moveTo(t[0], t[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    c.restore();
  }

  text(c, str, x, y, { size = 12, weight = 500, col = [255, 255, 255], a = 1, align = 'center', halo } = {}) {
    c.font = `${weight} ${size}px ${FACE}`; c.textAlign = align; c.textBaseline = 'middle';
    if (halo) { c.strokeStyle = css(halo, a * 0.9); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText(str, x, y); }
    c.fillStyle = css(col, a); c.fillText(str, x, y);
  }

  draw(c, s) {
    this.camera(s); this.last = s;
    if (s.grid) this.graticule(c, s.grid);
    const order = [...this.wards].sort((a, b) => this.turn(...a.mid)[1] - this.turn(...b.mid)[1]);

    if (s.plates) {
      s.plates.forEach((pl) => {
        c.globalAlpha = pl.a; order.forEach((w) => this.prism(c, w, pl.z, pl.z + 0.014, pl.color(w)));
        if (s.core && s.core.a > 0) { c.globalAlpha = pl.a * s.core.a; this.poly(c, this.byId[s.star].ring, pl.z + 0.014); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke(); }
        c.globalAlpha = 1;
        if (pl.name) { let m = null; this.wards.forEach((w) => w.ring.forEach((q) => { const v = this.view(q[0], q[1], pl.z); if (!m || v[0] > m[0]) m = v; })); c.strokeStyle = `rgba(255,255,255,${0.5 * pl.on})`; c.lineWidth = 1; c.beginPath(); c.moveTo(m[0] + 6, m[1]); c.lineTo(m[0] + 26, m[1]); c.stroke(); this.text(c, pl.name, m[0] + 34, m[1], { align: 'left', size: 14, weight: 600, a: pl.on }); }
      });
      if (s.core) { // a core sample straight down through one ward
        const w = this.byId[s.star]; const top = this.view(w.at[0], w.at[1], s.core.top); const bot = this.view(w.at[0], w.at[1], 0);
        c.strokeStyle = `rgba(255,255,255,${0.9 * s.core.a})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(bot[0], bot[1]); c.stroke();
        s.plates.forEach((pl) => { const q = this.view(w.at[0], w.at[1], pl.z + 0.014); c.globalAlpha = s.core.a; c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1], 3.4, 0, 7); c.fill(); c.globalAlpha = 1; });
      }
    } else {
      order.forEach((w) => {
        const h = s.height ? s.height(w) : 0; w.h = h; const R = s.ring && s.ring.id === w.id && s.ring.a > 0 ? s.ring : null;
        if (R) this.ring(c, w, R.z, R.r, false, R.col, R.a);
        const up = s.hot && s.hot(w);
        this.prism(c, w, 0, h, s.color(w), up ? { edge: 'rgba(255,255,255,.95)', line: 2 } : {});
        if (s.ghost && s.ghost.id === w.id && s.ghost.a > 0) this.ghost(c, w, h, s.ghost.z, s.ghost.col, s.ghost.a);
        if (R) { this.ring(c, w, R.z, R.r, true, R.col, R.a); const q = this.view(w.mid[0] + R.r * R.lx, w.mid[1] + R.r * R.ly, R.z); this.text(c, R.label, q[0] - 12, q[1], { align: 'right', size: 13, weight: 600, a: R.a, col: R.col }); }
      });
      if (s.scan) { const x = s.scan.x; const a = this.view(x, -1.25); const b = this.view(x, 1.25); c.strokeStyle = `rgba(255,255,255,${s.scan.a})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      if (s.people) s.people.forEach((q) => {
        if (q.a <= 0) return; const v = this.view(q.x, q.y); const r = s.dot || 3.2; c.beginPath(); c.arc(v[0], v[1], r * (0.4 + 0.6 * q.a), 0, 7);
        if (q.seen > 0) { c.fillStyle = css(rgb('#D9483B'), q.seen); c.fill(); } c.strokeStyle = css(mix(rgb('#B9C7D4'), rgb('#D9483B'), q.seen), q.a); c.lineWidth = 1.2; c.stroke();
      });
      if (s.label) this.wards.forEach((w) => {
        const l = s.label(w); if (!l || l.a <= 0.01 || w.room * s.s < 7) return; const v = this.view(w.at[0], w.at[1], w.h); if (this.pick(v[0], v[1]) !== w) return; const col = l.col || [255, 255, 255];
        const k = clamp((w.room * s.s) / 26, 0.62, 1.15);
        if (l.sub && w.room * s.s > 20) { this.text(c, l.sub, v[0], v[1] - 10 * k, { size: 11, a: l.a * 0.85, col }); this.text(c, l.t, v[0], v[1] + 7 * k, { size: 17 * k, weight: 650, a: l.a, col }); }
        else this.text(c, l.t, v[0], v[1], { size: Math.max(10, 16 * k), weight: 650, a: l.a, col });
      });
    }
  }

  // Front-most ward whose top face, wall or footprint covers the point.
  pick(px, py) {
    const order = [...this.wards].sort((a, b) => this.turn(...b.mid)[1] - this.turn(...a.mid)[1]);
    return order.find((q) => { const top = q.ring.map((v) => this.view(v[0], v[1], q.h || 0)); if (inside(px, py, top)) return true; const drop = this.view(0, 0, 0)[1] - this.view(0, 0, q.h || 0)[1]; for (let k = 1; k <= 4; k++) if (drop > 2 && inside(px, py - (drop * k) / 4, top)) return true; return false; });
  }
  hit(px, py) { if (!this.last) return null; this.camera(this.last); const w = this.pick(px, py); return w ? w.id : null; }
}
