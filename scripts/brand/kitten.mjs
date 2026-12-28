// Makes everything the kitten needs from the owner's image (scripts/brand/farbaek-kitten-source.webp, 1254 px square,
// the drawing on a printed checkerboard; ADR 0383). The drawing is traced, never redrawn: the check at the end compares
// the two, pixel by pixel.
// - public/brand/farbaek-logo-v3.svg: the logo, black and white, with a white cut edge that is only seen on a dark page.
// - src/components/brand/kitten/paint.ts: the same curves by part, for the 3D figure's markings.
// - src/components/brand/kitten/figure.bin: the 3D figure. The drawing is blown up like a cushion: each part (tail, body,
//   head) is as deep as it is wide, and the white lines between legs and paws are seams.
// Run: node scripts/brand/kitten.mjs, then node scripts/brand-assets.mjs
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { outlines, toPath } from "./trace.mjs";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [dirname(require.resolve("next/package.json"))] }));

const SOURCE = "scripts/brand/farbaek-kitten-source.webp";
const N = 1254;
const at = (x, y) => y * N + x;

/* ---------- The drawing ---------- */

const { data, info } = await sharp(SOURCE).removeAlpha().greyscale().blur(0.7).raw().toBuffer({ resolveWithObject: true });
if (info.width !== N || info.height !== N) throw new Error(`expected ${N} px square`);
// Black is 0, the lightest grey of the checkerboard 176: a level between them finds the ink on either square.
const drawing = outlines(data, N, N, 104, info.channels).filter((l) => l.points.length > 14);
const ink = toPath(drawing[0].points);
const marks = drawing.slice(1).map((l) => ({ points: l.points, d: toPath(l.points), box: box(l.points) }));

function box(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

async function raster(shapes) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="100%" height="100%" fill="#fff"/>${shapes}</svg>`;
  const { data: px } = await sharp(Buffer.from(svg)).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  return px;
}
const mask = (px) => Uint8Array.from(px, (v) => (v < 128 ? 1 : 0));

/** Distance from every pixel to the nearest one whose value is `on` (Felzenszwalb and Huttenlocher). */
function distance(m, on) {
  const INF = 1e9;
  const f = new Float64Array(N * N);
  for (let i = 0; i < f.length; i++) f[i] = m[i] === on ? 0 : INF;
  const g = new Float64Array(N);
  const v = new Int32Array(N);
  const z = new Float64Array(N + 1);
  const pass = (start, step) => {
    for (let i = 0; i < N; i++) g[i] = f[start + i * step];
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < N; q++) {
      let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < N; q++) {
      while (z[k + 1] < q) k++;
      f[start + q * step] = (q - v[k]) ** 2 + g[v[k]];
    }
  };
  for (let x = 0; x < N; x++) pass(x, N);
  for (let y = 0; y < N; y++) pass(y * N, 1);
  return f.map(Math.sqrt);
}

/* ---------- The whole animal ---------- */

// Some white lines run out to the paper (between the legs, round the paws, the whiskers). They are part of the animal, so
// narrow gaps are closed, and of what that fills only the long lines are kept: the small nooks between tufts are paper.
const inkMask = mask(await raster(`<path d="${ink}"/>`));
const near = distance(inkMask, 1);
const grown = Uint8Array.from(near, (d) => (d <= 13 ? 1 : 0));
const deep = distance(grown, 0);
const solidMask = inkMask.slice();
const seams = new Uint8Array(N * N);
{
  const seen = new Uint8Array(N * N);
  for (let s = 0; s < N * N; s++) {
    if (seen[s] || inkMask[s] || deep[s] <= 13) continue;
    const group = [s];
    seen[s] = 1;
    for (let a = 0; a < group.length; a++) for (const n of [group[a] - 1, group[a] + 1, group[a] - N, group[a] + N]) if (!seen[n] && !inkMask[n] && deep[n] > 13) { seen[n] = 1; group.push(n); }
    if (group.length < 500) continue;
    const low = group.every((i) => i > at(0, 700));
    for (const i of group) {
      solidMask[i] = 1;
      if (low) seams[i] = 1;
    }
  }
}
const soft = await sharp(Buffer.from(solidMask.map((v) => (v ? 0 : 255))), { raw: { width: N, height: N, channels: 1 } }).blur(0.9).raw().toBuffer({ resolveWithObject: true });
const solid = toPath(outlines(soft.data, N, N, 128, soft.info.channels)[0].points);

/* ---------- The eyes ---------- */

// An eye is an open shape with a round pupil and a round light in it. The drawing shows only what is left white, so the
// round parts are found by fitting: whatever leaves the same white.
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half(p.reverse())];
}
const inside = (poly, x, y) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > y !== poly[j][1] > y && x < ((poly[j][0] - poly[i][0]) * (y - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) hit = !hit;
  return hit;
};
const round = ([cx, cy, rx, ry, a], x, y) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (((x - cx) * c + (y - cy) * s) / rx) ** 2 + (((y - cy) * c - (x - cx) * s) / ry) ** 2;
};
function eye(parts, pupil, light) {
  const shape = hull(parts.flatMap((m) => m.points));
  const [x0, y0, x1, y1] = box(shape).map(Math.round);
  const cells = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(shape, x, y)) cells.push([x, y, data[at(x, y) * info.channels] >= 104]);
  const wrong = (q) => cells.reduce((n, [x, y, white]) => n + ((!(round(q, x, y) < 1) || round(q.slice(5), x, y) < 1) !== white ? 1 : 0), 0);
  let best = [...pupil, ...light];
  let score = wrong(best);
  for (let step = 4; step > 0.1; step /= 2) for (let turn = 0, better = true; better && turn < 60; turn++) {
    better = false;
    for (let i = 0; i < 10; i++) for (const way of [-1, 1]) {
      const q = [...best];
      q[i] += way * step * (i % 5 === 4 ? 0.05 : 1);
      const w = wrong(q);
      if (w < score) [best, score, better] = [q, w, true];
    }
  }
  console.log(`eye: ${score} of ${cells.length} pixels differ`);
  return { shape: toPath(resample(shape, 3), 0.5), box: [x0, y0, x1, y1], pupil: best.slice(0, 5), light: best.slice(5) };
}
function resample(poly, step) {
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return out;
}
const within = (x0, y0, x1, y1) => marks.filter((m) => m.box[0] >= x0 && m.box[1] >= y0 && m.box[2] <= x1 && m.box[3] <= y1);
const leftParts = within(480, 435, 605, 530);
const rightParts = within(735, 412, 842, 504);
const eyes = [eye(leftParts, [552, 483, 35, 37, 0], [569, 461, 14, 14, 0]), eye(rightParts, [778, 458, 31, 39, 0], [763, 443, 13, 14, 0])];
const plain = marks.filter((m) => !leftParts.includes(m) && !rightParts.includes(m));

/* ---------- The logo ---------- */

const EDGE = 30;
const [bx0, by0, bx1, by1] = box(drawing[0].points);
const view = [Math.floor(bx0 - EDGE), Math.floor(by0 - EDGE), Math.ceil(bx1 - bx0 + EDGE * 2), Math.ceil(by1 - by0 + EDGE * 2)];
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}" width="${view[2]}" height="${view[3]}"><path fill="#fff" stroke="#fff" stroke-width="${EDGE * 2}" stroke-linejoin="round" d="${solid}"/><path fill-rule="evenodd" d="${ink}${marks.map((m) => m.d).join("")}"/></svg>\n`;
writeFileSync("public/brand/farbaek-logo-v3.svg", logo);
console.log(`logo: ${view[2]} by ${view[3]}, ${Math.round(logo.length / 1024)} KB. Keep LOGO in src/components/brand/brand-logo.tsx the same.`);

const drawn = await raster(`<path fill-rule="evenodd" d="${ink}${marks.map((m) => m.d).join("")}"/>`);
const original = await sharp(SOURCE).removeAlpha().greyscale().raw().toBuffer();
const inkAt = distance(mask(drawn), 1);
const offAt = distance(mask(drawn), 0);
let off = 0;
let far = 0;
for (let i = 0; i < N * N; i++) {
  const black = original[i] < 104;
  if (black === drawn[i] < 104) continue;
  off++;
  if (Math.max(black ? inkAt[i] : 0, black ? 0 : offAt[i]) > 2) far++;
}
console.log(`against the owner's image: ${((off / (N * N)) * 100).toFixed(2)}% of pixels differ, ${far} of them by more than two pixels`);

/* ---------- The figure ---------- */

const JAW = [[792, 653], [765, 664], [730, 672], [695, 678], [660, 680], [625, 678], [590, 674], [555, 668], [523, 662]];
const HEAD = [[250, 60], [1030, 60], [1030, 645], [800, 650], ...JAW, [515, 668], [420, 680], [250, 680]];
const TAIL = [[130, 640], [420, 640], [420, 800], [362, 862], [360, 960], [371, 1000], [395, 1042], [419, 1075], [470, 1130], [470, 1210], [130, 1210]];
const region = (poly) => {
  const m = new Uint8Array(N * N);
  const [x0, y0, x1, y1] = box(poly).map(Math.round);
  for (let y = Math.max(0, y0); y < Math.min(N, y1); y++) for (let x = Math.max(0, x0); x < Math.min(N, x1); x++) if (inside(poly, x + 0.5, y + 0.5)) m[at(x, y)] = 1;
  return m;
};
const headRegion = region(HEAD);
const tailRegion = region(TAIL);
const earMask = mask(await raster(marks.filter((m) => m.box[3] < 420 && m.box[2] - m.box[0] > 100).map((m) => `<path d="${m.d}"/>`).join("")));
const disc = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
// Hidden overlaps, so a part that turns never shows a gap: the neck goes up into the head, the tail in behind the body.
const neck = disc(658, 640, 118, 78);
const root = disc(428, 1082, 34, 32);
const parts = [
  { name: "tail", flat: 0.62, has: (i, x, y) => (solidMask[i] && tailRegion[i]) || root(x, y), pull: () => 0 },
  { name: "body", flat: 0.6, has: (i, x, y) => (solidMask[i] && !tailRegion[i] && !headRegion[i]) || neck(x, y), pull: (i) => (seams[i] ? 0.012 : 0) },
  { name: "head", flat: 0.6, has: (i) => solidMask[i] && headRegion[i], pull: (i) => (earMask[i] ? 0.0011 : 0) },
];

const out = [];
for (const part of parts) {
  const m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (part.has(at(x, y), x, y)) m[at(x, y)] = 1;
  const s = cushion(m, part.pull);
  const smooth = await sharp(Buffer.from(m.map((v) => (v ? 0 : 255))), { raw: { width: N, height: N, channels: 1 } }).blur(1.2).raw().toBuffer({ resolveWithObject: true });
  const edge = outlines(smooth.data, N, N, 128, smooth.info.channels).filter((l) => l.dark && l.area > 400);
  const mesh = triangulate(edge.map((l) => l.points), m, s, part);
  out.push(mesh);
  console.log(`${part.name}: ${mesh.v.length} points, ${mesh.t.length} triangles, ${Math.round(mesh.top)} deep`);
}

/** How high a cushion of this shape stands: Poisson's equation, held at 0 on the edge and pulled down along the seams. */
function cushion(m, pull) {
  // Three grids, coarse to fine, so the middle settles as well as the edge.
  let s = null;
  for (const k of [6, 3, 2]) {
    const n = Math.ceil(N / k);
    const on = new Uint8Array(n * n);
    const p = new Float64Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = at(Math.min(N - 1, x * k + (k >> 1)), Math.min(N - 1, y * k + (k >> 1)));
      on[y * n + x] = m[i];
      p[y * n + x] = pull(i);
    }
    const g = new Float64Array(n * n);
    if (s) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on[y * n + x]) g[y * n + x] = s.at(x * k, y * k);
    for (let round = 0; round < 700; round++) for (let odd = 0; odd < 2; odd++) for (let y = 1; y < n - 1; y++) for (let x = 1 + ((y + odd) & 1); x < n - 1; x += 2) {
      const i = y * n + x;
      if (on[i]) g[i] += 1.85 * ((g[i - 1] + g[i + 1] + g[i - n] + g[i + n] + k * k) / (4 + p[i] * k * k) - g[i]);
    }
    s = { g, n, k, at: (x, y) => {
      const u = Math.max(0, Math.min(n - 1.001, x / k - 0.5 + 0.5 / k));
      const w = Math.max(0, Math.min(n - 1.001, y / k - 0.5 + 0.5 / k));
      const a = u | 0;
      const b = w | 0;
      const i = b * n + a;
      return (g[i] * (1 - u + a) + g[i + 1] * (u - a)) * (1 - w + b) + (g[i + n] * (1 - u + a) + g[i + n + 1] * (u - a)) * (w - b);
    } };
  }
  return s.at;
}

function triangulate(edges, m, s, part) {
  const pts = [];
  // The edge: every real corner, and a point at least every nine pixels.
  for (const loop of edges) {
    let last = null;
    let since = 0;
    const n = loop.length;
    for (let i = 0; i < n; i++) {
      const [x, y] = loop[i];
      const a = loop[(i - 5 + n) % n];
      const b = loop[(i + 5) % n];
      const bend = Math.abs(Math.atan2((x - a[0]) * (b[1] - y) - (y - a[1]) * (b[0] - x), (x - a[0]) * (b[0] - x) + (y - a[1]) * (b[1] - y)));
      since += last ? Math.hypot(x - last[0], y - last[1]) : 99;
      last = loop[i];
      if (since > (bend > 0.35 ? 3 : 9)) {
        pts.push({ x, y, edge: true });
        since = 0;
      }
    }
  }
  const toEdge = distance(m, 0);
  const seamAt = distance(Uint8Array.from(m, (v, i) => (v && part.pull(i) > 0 ? 1 : 0)), 1);
  // Inside: the farther from an edge or a seam, the farther apart. A fixed sequence, so a second run makes the same file.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const [x0, y0, x1, y1] = box(pts.map((p) => [p.x, p.y]));
  const grid = new Map();
  const cell = 8;
  const put = (p) => {
    const k = `${(p.x / cell) | 0},${(p.y / cell) | 0}`;
    grid.set(k, [...(grid.get(k) ?? []), p]);
  };
  pts.forEach(put);
  for (let tries = 0; tries < 60000; tries++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const i = at(Math.round(x), Math.round(y));
    if (!m[i] || toEdge[i] < 5) continue;
    const gap = Math.min(34, 6 + toEdge[i] * 0.55, 8 + seamAt[i] * 0.6);
    let clear = true;
    const reach = Math.ceil(gap / cell);
    for (let a = -reach; a <= reach && clear; a++) for (let b = -reach; b <= reach && clear; b++) for (const q of grid.get(`${((x / cell) | 0) + a},${((y / cell) | 0) + b}`) ?? []) if (Math.hypot(q.x - x, q.y - y) < gap) { clear = false; break; }
    if (clear) {
      const p = { x, y, edge: false };
      pts.push(p);
      put(p);
    }
  }
  // Delaunay (Bowyer and Watson), then only the triangles inside the shape.
  const P = [...pts, { x: -9000, y: -9000 }, { x: 9000, y: -9000 }, { x: 0, y: 14000 }];
  const circle = (a, b, c) => {
    const [A, B, C] = [P[a], P[b], P[c]];
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    const [a2, b2, c2] = [A.x ** 2 + A.y ** 2, B.x ** 2 + B.y ** 2, C.x ** 2 + C.y ** 2];
    const x = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
    const y = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
    return { a, b, c, x, y, r: (A.x - x) ** 2 + (A.y - y) ** 2 };
  };
  const n = pts.length;
  let tris = [circle(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const p = P[i];
    const open = new Map();
    const keep = [];
    for (const t of tris) {
      if ((p.x - t.x) ** 2 + (p.y - t.y) ** 2 >= t.r) keep.push(t);
      else for (const [u, w] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) if (!open.delete(`${w},${u}`)) open.set(`${u},${w}`, [u, w]);
    }
    for (const [u, w] of open.values()) keep.push(circle(u, w, i));
    tris = keep;
  }
  const t = [];
  for (const { a, b, c } of tris) {
    if (a >= n || b >= n || c >= n) continue;
    const x = (P[a].x + P[b].x + P[c].x) / 3;
    const y = (P[a].y + P[b].y + P[c].y) / 3;
    if (!m[at(Math.round(x), Math.round(y))]) continue;
    const up = (P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[b].y - P[a].y) * (P[c].x - P[a].x);
    if (Math.abs(up) < 0.5) continue;
    t.push(up > 0 ? [a, c, b] : [a, b, c]);
  }
  let top = 0;
  const h = 3;
  const v = pts.map((p) => {
    const z = p.edge ? 0 : Math.max(0, s(p.x, p.y));
    top = Math.max(top, 2 * part.flat * Math.sqrt(z));
    return [p.x, p.y, z, (s(p.x + h, p.y) - s(p.x - h, p.y)) / (2 * h), (s(p.x, p.y + h) - s(p.x, p.y - h)) / (2 * h)];
  });
  return { v, t, top };
}

// The file: for each part, how many points and triangles; then every point (x, y, height, slope across, slope down) as
// 16 bit whole numbers in fixed units, then the triangles.
const SCALE = [40, 40, 2, 200, 200];
const head = new Uint16Array(6);
out.forEach((p, i) => {
  head[i * 2] = p.v.length;
  head[i * 2 + 1] = p.t.length;
});
const points = Int16Array.from(out.flatMap((p) => p.v.flatMap((v) => v.map((q, i) => Math.max(-32767, Math.min(32767, Math.round((i < 2 ? q - N / 2 : q) * SCALE[i])))))));
const faces = Uint16Array.from(out.flatMap((p) => p.t.flat()));
const bin = Buffer.concat([head, points, faces].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
mkdirSync("src/components/brand/kitten", { recursive: true });
writeFileSync("src/components/brand/kitten/figure.bin", bin);

const r1 = (q) => q.map((x) => Number(x.toFixed(2)));
writeFileSync(
  "src/components/brand/kitten/paint.ts",
  `// Made by scripts/brand/kitten.mjs from the owner's drawing. Change the script, not this file.

/** The figure's markings, in the drawing's own units (${N} across). */
export const PAINT = {
  size: ${N},
  view: ${JSON.stringify(view)},
  /** The whole animal, white lines and all. */
  solid: "${solid}",
  /** The black of it. */
  ink: "${ink}",
  /** The white the black encloses, all but the eyes. */
  white: "${plain.map((m) => m.d).join("")}",
  /** An eye's opening, and the pupil and the light in it: centre, radii, turn. */
  eyes: ${JSON.stringify(eyes.map((e) => ({ shape: e.shape, box: e.box, pupil: r1(e.pupil), light: r1(e.light) })))},
} as const;
`,
);
console.log(`figure.bin ${Math.round(bin.length / 1024)} KB`);
