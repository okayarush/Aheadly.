import { N, clamp, inside, rgb, segDist } from './cityEngine';

// The hero city: thousands of instanced blocks standing on the real ward boundaries, drawn in WebGL2.
// It shares its camera with cityEngine, so it lands exactly on the 2D map when the page scrolls on.
// Returns null when WebGL2 is unavailable; the caller then keeps the plain ward prisms.
const CELL = 0.0175;
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uView; uniform vec4 uCam; uniform vec4 uTurn; uniform vec3 uPoint; uniform float uTime, uBoot, uHero; uniform vec2 uStar;
vec4 project(vec2 p, float z) {
  vec2 r = vec2(p.x * uTurn.x - p.y * uTurn.y, p.x * uTurn.y + p.y * uTurn.x);
  vec2 s = uCam.xy + uCam.z * vec2(r.x, r.y * uTurn.z - z * uTurn.w);
  return vec4(s.x / uView.x * 2. - 1., 1. - s.y / uView.y * 2., -(r.y * uTurn.w + z * uTurn.z) * .3, 1.);
}
float rise(float d) { float a = max(0., uBoot - d * .85); return 1. - exp(-4.2 * a) * cos(6.5 * a); }
float pulse(float d) { float r = fract(uTime / 4.6) * 2.7; float k = (d - r) / .085; return exp(-k * k) * (1. - r / 2.7) * smoothstep(1.8, 3., uBoot); }
float touch(vec2 p) { vec2 q = (p - uPoint.xy) / .17; return exp(-dot(q, q)) * uPoint.z; }
`;
const BLOCK_V = `${HEAD}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNorm; layout(location=2) in vec4 aCell; layout(location=3) in vec3 aCol;
out vec3 vCol; out float vUp; out float vLit; out float vGlow; out float vTall;
void main() {
  float d = distance(aCell.xy, uStar); float g = pulse(d); float m = touch(aCell.xy);
  float h = (aCell.z * rise(d) * (1. + .3 * g + .4 * m) + .035 * g + .05 * m) * uHero + .003;
  gl_Position = project(aCell.xy + aPos.xy * aCell.w, aPos.z * h);
  float nx = aNorm.x * uTurn.x - aNorm.y * uTurn.y;
  vLit = aNorm.z > .5 ? 1. : .46 + .3 * nx; vCol = aCol; vUp = aPos.z; vGlow = g * .8 + m * .55; vTall = h;
}`;
const BLOCK_F = `#version 300 es
precision highp float;
uniform float uHero; uniform vec3 uFlat;
in vec3 vCol; in float vUp; in float vLit; in float vGlow; in float vTall; out vec4 o;
void main() {
  vec3 base = vec3(.045, .09, .135);
  vec3 c = mix(base, vCol, smoothstep(-.05, 1., vUp) * smoothstep(.0, .09, vTall) * .92 + .08) * vLit;
  c += vCol * vGlow * (.25 + .75 * vUp) + vec3(.22, .16, .1) * vGlow * vUp;
  c = mix(uFlat, c, uHero); float a = smoothstep(0., .22, uHero); o = vec4(c * a, a);
}`;
const MOTE_V = `${HEAD}
layout(location=0) in vec4 aCell; layout(location=1) in vec3 aCol; layout(location=2) in vec2 aSeed; uniform float uDpr; out vec3 vCol;
void main() {
  float k = fract(uTime * (.05 + .07 * aSeed.x) + aSeed.y); vec2 p = aCell.xy + .02 * vec2(sin(k * 9. + aSeed.y * 40.), cos(k * 7. + aSeed.x * 40.));
  gl_Position = project(p, aCell.z + k * .55); gl_PointSize = (1.3 + 2. * aSeed.x) * uDpr;
  vCol = aCol * smoothstep(0., .12, k) * (1. - k) * uHero * smoothstep(1.4, 3., uBoot);
}`;
const MOTE_F = `#version 300 es
precision highp float;
in vec3 vCol; out vec4 o; void main() { float d = length(gl_PointCoord - .5); o = vec4(vCol * smoothstep(.5, .1, d), 0.); }`;

// Unit block: top and four walls. No floor, it is never seen.
const box = () => {
  const out = []; const quad = (a, b, c, d, n) => [a, b, c, a, c, d].forEach((p) => out.push(...p, ...n));
  quad([-0.5, -0.5, 1], [0.5, -0.5, 1], [0.5, 0.5, 1], [-0.5, 0.5, 1], [0, 0, 1]);
  quad([-0.5, 0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1], [-0.5, 0.5, 1], [0, 1, 0]); quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, -0.5, 1], [-0.5, -0.5, 1], [0, -1, 0]);
  quad([0.5, -0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, -0.5, 1], [1, 0, 0]); quad([-0.5, -0.5, 0], [-0.5, 0.5, 0], [-0.5, 0.5, 1], [-0.5, -0.5, 1], [-1, 0, 0]);
  return new Float32Array(out);
};

// Lay blocks on a street grid inside each ward. Height follows the ward's score, with variation between blocks.
function build(city, score, color) {
  let seed = 4211; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cells = []; const motes = [];
  const boxes = city.wards.map((w) => { const xs = w.ring.map((q) => q[0]); const ys = w.ring.map((q) => q[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; });
  const n = Math.ceil(1.1 / CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    if (i % 7 === 0 || j % 9 === 0) continue;
    const x = i * CELL; const y = j * CELL;
    const k = city.wards.findIndex((q, m) => x >= boxes[m][0] && x <= boxes[m][1] && y >= boxes[m][2] && y <= boxes[m][3] && inside(x, y, q.ring)); if (k < 0) continue;
    const w = city.wards[k]; let edge = Infinity; for (let a = 0, b = w.ring.length - 1; a < w.ring.length; b = a++) edge = Math.min(edge, segDist([x, y], w.ring[b], w.ring[a]));
    if (edge < CELL * 0.62) continue;
    const s = score(w.id); const core = Math.exp(-((Math.hypot(x - w.at[0], y - w.at[1]) / (w.room * 1.1)) ** 2)); const r = rnd();
    const h = 0.012 + clamp((s - 20) / 70) ** 3 * (0.21 + 0.27 * r * r + 0.34 * core * (0.45 + 0.55 * rnd())); const col = color(w.id).map((v) => v / 255);
    cells.push(x, y, h, CELL * (0.66 + 0.2 * rnd()), ...col);
    if (s >= 65 && rnd() < (s >= 80 ? 0.5 : 0.07)) motes.push(x, y, h, 0, ...col, rnd(), rnd());
  }
  return { cells: new Float32Array(cells), motes: new Float32Array(motes) };
}

export function createSkyline(canvas, glow, city, { star, score, color, onLost }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const blocks = program(BLOCK_V, BLOCK_F); const dust = program(MOTE_V, MOTE_F); if (!blocks || !dust) return null;
  const { cells, motes } = build(city, score, color); const count = cells.length / 7; const nMotes = motes.length / 9;
  const buffers = [];
  const vao = (sets) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); sets.forEach(([data, stride, attrs, div]) => { const b = gl.createBuffer(); buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); attrs.forEach(([loc, size, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(loc, div); }); }); return a; };
  const blockVao = vao([[box(), 6, [[0, 3, 0], [1, 3, 3]], 0], [cells, 7, [[2, 4, 0], [3, 3, 4]], 1]]);
  const moteVao = vao([[motes, 9, [[0, 4, 0], [1, 3, 4], [2, 2, 7]], 0]]);
  const g2 = glow.getContext('2d'); const o = city.byId[star].at; const flat = rgb(N.dark).map((v) => v / 255); let shown = true;
  const lost = (e) => { e.preventDefault(); onLost(); }; canvas.addEventListener('webglcontextlost', lost);

  return {
    // cam: the state handed to cityEngine. boot: seconds since the city woke. point: [x, y, strength] on the map.
    draw({ cam, w, h, t, boot, hero, point }) {
      const on = hero > 0.001; if (on !== shown) { shown = on; canvas.style.visibility = glow.style.visibility = on ? 'visible' : 'hidden'; } if (!on) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2); const W = Math.round(w * dpr); const H = Math.round(h * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; glow.width = Math.ceil(w / 6); glow.height = Math.ceil(h / 6); }
      const R = (cam.rot * Math.PI) / 180; const T = (cam.tilt * Math.PI) / 180;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const set = ({ p, u }) => { gl.useProgram(p); gl.uniform2f(u.uView, w, h); gl.uniform4f(u.uCam, cam.cx, cam.cy, cam.s, 0); gl.uniform4f(u.uTurn, Math.cos(R), Math.sin(R), Math.cos(T), Math.sin(T)); gl.uniform3f(u.uPoint, ...point); gl.uniform1f(u.uTime, t / 1000); gl.uniform1f(u.uBoot, boot); gl.uniform1f(u.uHero, clamp(hero)); gl.uniform2f(u.uStar, o[0], o[1]); };
      set(blocks); gl.uniform3f(blocks.u.uFlat, ...flat); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(blockVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, count);
      set(dust); gl.uniform1f(dust.u.uDpr, dpr); gl.depthMask(false); gl.bindVertexArray(moteVao); gl.drawArrays(gl.POINTS, 0, nMotes); gl.depthMask(true);
      g2.clearRect(0, 0, glow.width, glow.height); g2.drawImage(canvas, 0, 0, glow.width, glow.height);
    },
    destroy() { canvas.removeEventListener('webglcontextlost', lost); buffers.forEach((b) => gl.deleteBuffer(b)); [blockVao, moteVao].forEach((v) => gl.deleteVertexArray(v)); [blocks, dust].forEach((q) => gl.deleteProgram(q.p)); },
  };
}
