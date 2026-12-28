// Lifts a product off a plain white backdrop: node cutout.mjs photo.jpg out.webp [width]. Run it from the repository root.
// What isn't white is the product; the soft edge keeps its part strength, with the white taken out of its colour.
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(join(process.cwd(), "package.json"));
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const [from, to, width] = process.argv.slice(2);
if (!from || !to) throw new Error("Use: node cutout.mjs photo.jpg out.webp [width]");

const { data, info } = await sharp(from).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const out = Buffer.alloc(w * h * 4);
let [left, right, top, bottom] = [w, 0, h, 0];
for (let k = 0; k < w * h; k++) {
  const darkest = Math.min(data[k * 3], data[k * 3 + 1], data[k * 3 + 2]);
  const t = Math.min(1, Math.max(0, (255 - darkest - 4) / 36));
  const alpha = t * t * (3 - 2 * t);
  for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.min(255, Math.max(0, (data[k * 3 + c] - 255 * (1 - alpha)) / Math.max(alpha, 0.02)));
  out[k * 4 + 3] = Math.round(alpha * 255);
  if (alpha > 0.5) {
    const [x, y] = [k % w, Math.floor(k / w)];
    [left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)];
  }
}
const box = { left: Math.max(0, left - 6), top: Math.max(0, top - 6) };
const size = { width: Math.min(w, right + 7) - box.left, height: Math.min(h, bottom + 7) - box.top };
await sharp(out, { raw: { width: w, height: h, channels: 4 } }).extract({ ...box, ...size }).resize(width ? { width: Number(width) } : {}).webp({ quality: 86, alphaQuality: 92 }).toFile(to);
console.log(`${to}: cut to ${size.width} by ${size.height}`);
