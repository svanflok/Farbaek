// Turns a black and white picture into curves: the outlines are followed between pixels (marching squares), then fitted
// with cubic curves (Schneider, "An algorithm for automatically fitting digitized curves", 1990), keeping real corners.

/** The outlines of everything darker than `level` in a grey picture. `dark` is true round dark, false round a light hole in it. */
export function outlines(data, W, H, level, channels = 1) {
  const L = level + 0.01;
  const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 255 : data[(y * W + x) * channels]);
  const next = new Map();
  const pts = new Map();
  const E = (x0, y0, x1, y1) => { const a = v(x0, y0), b = v(x1, y1), t = (L - a) / (b - a); const k = x0 === x1 ? `v${x0},${Math.min(y0, y1)}` : `h${Math.min(x0, x1)},${y0}`; pts.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); return k; };
const link = (a, b) => next.set(a, b);
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
  const a = v(x, y) < L, b = v(x + 1, y) < L, c = v(x + 1, y + 1) < L, d = v(x, y + 1) < L; const m = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0); if (m === 0 || m === 15) continue;
  const T = () => E(x, y, x + 1, y), R = () => E(x + 1, y, x + 1, y + 1), B = () => E(x, y + 1, x + 1, y + 1), F = () => E(x, y, x, y + 1);
  switch (m) { case 1: link(B(), F()); break; case 2: link(R(), B()); break; case 3: link(R(), F()); break; case 4: link(T(), R()); break; case 5: link(T(), F()); link(B(), R()); break; case 6: link(T(), B()); break; case 7: link(T(), F()); break; case 8: link(F(), T()); break; case 9: link(B(), T()); break; case 10: link(F(), B()); link(R(), T()); break; case 11: link(R(), T()); break; case 12: link(F(), R()); break; case 13: link(B(), R()); break; case 14: link(F(), B()); break; }
}
  const loops = []; while (next.size) { const s = next.keys().next().value; const l = []; let k = s; while (next.has(k)) { const n = next.get(k); next.delete(k); l.push(pts.get(k)); k = n; } loops.push(l); }
  return loops.map((points) => ({ points, dark: area(points) < 0, area: Math.abs(area(points)) })).sort((a, b) => b.area - a.area);
}

const area = (p) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const bz = (c, t) => { const s = 1 - t; return [0, 1].map((i) => s * s * s * c[0][i] + 3 * s * s * t * c[1][i] + 3 * s * t * t * c[2][i] + t * t * t * c[3][i]); };
function gen(p, u, t1, t2) { let a = 0, b = 0, c = 0, x = 0, y = 0; const f = p[0], l = p[p.length - 1]; for (let i = 0; i < p.length; i++) { const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t; const A = mul(t1, b1), B = mul(t2, b2); a += dot(A, A); b += dot(A, B); c += dot(B, B); const q = sub(p[i], add(mul(f, b0 + b1), mul(l, b2 + b3))); x += dot(A, q); y += dot(B, q); } const D = a * c - b * b; const g = len(sub(l, f)); let r = Math.abs(D) < 1e-9 ? 0 : (x * c - y * b) / D, q = Math.abs(D) < 1e-9 ? 0 : (a * y - b * x) / D; if (r < g * 1e-3 || q < g * 1e-3) r = q = g / 3; return [f, add(f, mul(t1, r)), add(l, mul(t2, q)), l]; }
function fit(p, t1, t2, err) { if (p.length === 2) { const d = len(sub(p[1], p[0])) / 3; return [[p[0], add(p[0], mul(t1, d)), add(p[1], mul(t2, d)), p[1]]]; }
  let u = [0]; for (let i = 1; i < p.length; i++) u.push(u[i - 1] + len(sub(p[i], p[i - 1]))); u = u.map((q) => q / u[u.length - 1]); let c = gen(p, u, t1, t2), m, at;
  const worst = () => { m = 0; at = p.length >> 1; for (let i = 1; i < p.length - 1; i++) { const d = len(sub(bz(c, u[i]), p[i])); if (d > m) { m = d; at = i; } } }; worst();
  for (let k = 0; k < 8 && m > err && m < err * 6; k++) { u = u.map((t, i) => { const d = sub(bz(c, t), p[i]); const s = 1 - t; const d1 = [0, 1].map((j) => 3 * (s * s * (c[1][j] - c[0][j]) + 2 * s * t * (c[2][j] - c[1][j]) + t * t * (c[3][j] - c[2][j]))), d2 = [0, 1].map((j) => 6 * (s * (c[2][j] - 2 * c[1][j] + c[0][j]) + t * (c[3][j] - 2 * c[2][j] + c[1][j]))); const n = dot(d, d1), q = dot(d1, d1) + dot(d, d2); return q === 0 ? t : Math.min(1, Math.max(0, t - n / q)); }); c = gen(p, u, t1, t2); worst(); }
  if (m <= err) return [c]; const w = 4; const mid = unit(sub(p[Math.max(0, at - w)], p[Math.min(p.length - 1, at + w)])); return [...fit(p.slice(0, at + 1), t1, mid, err), ...fit(p.slice(at), mul(mid, -1), t2, err)]; }

/** One closed outline as an SVG path. */
export function toPath(l, tolerance = 0.7) {
  const n = l.length, w = 5; const P = (i) => l[((i % n) + n) % n]; const turn = l.map((_, i) => { const a = unit(sub(P(i), P(i - w))), b = unit(sub(P(i + w), P(i))); return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); });
  let cs = []; for (let i = 0; i < n; i++) if (turn[i] > 0.85) { let best = true; for (let k = -6; k <= 6; k++) if (turn[((i + k) % n + n) % n] > turn[i] || (k < 0 && turn[((i + k) % n + n) % n] === turn[i])) best = false; if (best) cs.push(i); } if (!cs.length) cs = [0, n >> 1]; const smooth = !turn.some((t) => t > 0.85); if (cs.length === 1) cs.push((cs[0] + (n >> 1)) % n); cs.sort((a, b) => a - b);
  let segs = []; for (let k = 0; k < cs.length; k++) { const a = cs[k], b = k + 1 < cs.length ? cs[k + 1] : cs[0] + n; const p = []; for (let i = a; i <= b; i++) p.push(P(i)); if (p.length < 2) continue; const isC = (i) => !smooth && turn[((i % n) + n) % n] > 0.85; const q = Math.min(4, p.length - 1); const t1 = isC(a) ? unit(sub(p[q], p[0])) : unit(sub(P(a + 4), P(a - 4))); const t2 = isC(b) ? unit(sub(p[p.length - 1 - q], p[p.length - 1])) : unit(sub(P(b - 4), P(b + 4))); segs.push(...fit(p, t1, t2, tolerance)); }
  const f = (q) => q.map((z) => (z + 0.5).toFixed(1).replace(/\.0$/, "")).join(" "); return `M${f(segs[0][0])}` + segs.map((s) => `C${f(s[1])} ${f(s[2])} ${f(s[3])}`).join("") + "Z"; }
