import { PAINT } from "./paint";

/**
 * The kitten as a solid figure (ADR 0383): the logo's own drawing blown up like a cushion, in polished black with its white
 * markings painted on. A few hundred points and one small shader drawn straight with WebGL, so no 3D library is loaded for it.
 * It moves only in answer to something: he looks at the pointer, at the box being typed in, at the piece just chosen.
 * Left alone he closes his eyes and nothing is drawn until someone comes back.
 */

const POINT = `#version 300 es
layout(location=0) in vec2 at; layout(location=1) in float raised; layout(location=2) in vec2 slope;
uniform mat4 pose; uniform vec4 fit; uniform vec4 part; uniform vec3 bend;
out vec2 spot; out float high; out vec2 fall; out vec3 place;
void main() {
  spot = at / 40.; high = raised / 2.; fall = slope / 200.;
  vec2 p = spot;
  vec2 arm = p - bend.xy; float turn = bend.z * smoothstep(20., 480., length(arm));
  p = bend.xy + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * arm;
  float z = 2. * part.x * sqrt(max(high, 0.)) * part.y + part.z;
  vec4 w = pose * vec4(p.x, -p.y, z, 1.);
  place = w.xyz;
  float far = 1. - w.z / 3600.;
  gl_Position = vec4((w.xy - fit.xy) * fit.zw, -w.z / 2000. * far, far);
}`;

const COLOUR = `#version 300 es
precision highp float;
in vec2 spot; in float high; in vec2 fall; in vec3 place;
uniform mat4 pose; uniform vec4 part; uniform sampler2D paint; uniform float night; uniform float lid; uniform vec2 look;
uniform vec4 pupil[2]; uniform vec4 light[2]; uniform vec2 turned[2]; uniform vec4 opening[2];
out vec4 colour;

float card(vec3 r, vec3 toward, vec2 size, float soft) {
  vec3 w = normalize(toward), u = normalize(cross(vec3(0., 1., 0.), w)), v = cross(w, u);
  float d = dot(r, w); if (d <= 0.) return 0.;
  vec2 q = abs(vec2(dot(r, u), dot(r, v)) / d) - size;
  return smoothstep(soft, -soft, max(q.x, q.y));
}
// The room he sits in: a tall window, a strip of light behind each shoulder, and a little of Farbaek's blue from below.
vec3 room(vec3 r) {
  vec3 c = mix(vec3(.05, .055, .07), mix(vec3(1.), vec3(.42, .46, .56), night), smoothstep(-.25, 1., r.y));
  float window = card(r, vec3(-.50, .80, .34), vec2(.26, .30), .02);
  vec3 w = normalize(vec3(-.50, .80, .34)); vec3 u = normalize(cross(vec3(0., 1., 0.), w)), v = cross(w, u);
  vec2 bars = vec2(dot(r, u), dot(r, v)) / max(dot(r, w), .01);
  window *= smoothstep(.010, .022, abs(bars.x)) * smoothstep(.010, .022, abs(bars.y));
  c += window * vec3(16., 16.2, 16.6);
  c += card(r, vec3(.95, .34, -.10), vec2(.12, .95), .10) * vec3(9., 9.2, 9.8);
  c += card(r, vec3(-1., .02, -.36), vec2(.16, .9), .14) * mix(vec3(3.), vec3(9., 9.2, 10.), night);
  c += card(r, vec3(.30, -.80, .40), vec2(.75, .20), .42) * vec3(.14, .31, .94) * 1.7;
  return c;
}
float ring(vec2 p, vec4 e, vec2 t, float soft) {
  p -= e.xy; vec2 q = vec2(p.x * t.x + p.y * t.y, p.y * t.x - p.x * t.y) / e.zw;
  float d = (length(q) - 1.) * min(e.z, e.w); return 1. - smoothstep(-soft, soft, d);
}
void main() {
  float px = max(fwidth(spot.x) + fwidth(spot.y), .9) * .5;
  float r = max(high, .35);
  vec2 d = fall * part.x / sqrt(r);
  vec3 n = normalize(mat3(pose) * normalize(vec3(-d.x, d.y, part.y)));
  vec3 eye = normalize(vec3(0., 0., 3600.) - place);
  float facing = max(dot(n, eye), 0.);
  vec3 glow = room(reflect(-eye, n));
  // Where the chin keeps the light off his chest.
  float under = part.w > 1.5 && part.w < 2.5 ? smoothstep(20., 150., spot.y) : 1.;
  vec3 black = vec3(.0075, .008, .0105) + glow * (.036 + .34 * pow(1. - facing, 5.)) * mix(.25, 1., under)
    + night * vec3(.34, .37, .44) * smoothstep(.62, .06, facing);

  float white = 0.;
  if (part.y > 0.) {
    vec2 p = spot + ${PAINT.size / 2}.;
    vec4 t = texture(paint, p / ${PAINT.size}.);
    white = smoothstep(.2, .8, t.r);
    if (part.w > 2.5 && t.g > .02) for (int i = 0; i < 2; i++) {
      vec4 o = opening[i];
      if (p.x < o.x - 6. || p.x > o.z + 6. || p.y < o.y - 6. || p.y > o.w + 6.) continue;
      float open = smoothstep(.2, .8, t.g);
      float dark = ring(p - look * vec2(11., 8.), pupil[i], vec2(cos(turned[i].x), sin(turned[i].x)), px);
      float shine = ring(p - look * vec2(8., 6.), light[i], vec2(cos(turned[i].y), sin(turned[i].y)), px);
      float seen = open * (1. - dark * (1. - shine));
      float brow = mix(o.y - 6., o.w - 4., lid) + (p.x - (o.x + o.z) * .5) * (i == 0 ? .10 : -.10) * lid;
      seen *= smoothstep(-1.5, 1.5, p.y - brow);
      vec2 a = p - vec2((o.x + o.z) * .5, (o.y + o.w) * .5 - 20.);
      float smile = (1. - smoothstep(3.6, 5.4, abs(length(a) - 44.))) * smoothstep(.52, .62, a.y / length(a));
      white = max(seen, smile * smoothstep(.82, 1., lid));
    }
  }
  vec3 sun = normalize(vec3(-.5, .75, .75));
  vec3 bright = vec3(.90) * (.74 + .34 * max(dot(n, sun), 0.)) + glow * .02;
  vec3 c = mix(black, min(bright, vec3(1.)), white);
  c = c / (1. + max(c - .8, 0.) * .55);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

/** The parts, in the order of the file: how flat each is, how far forward it sits, and the point it turns on. */
const PARTS = [
  { flat: 0.62, z: -64, pivot: [428, 1082] },
  { flat: 0.6, z: 0, pivot: [650, 1110] },
  { flat: 0.6, z: 52, pivot: [658, 640] },
] as const;
const HALF = PAINT.size / 2;
/** Room round the drawing, as a share of it, so a turning head or tail is never cut off. */
export const ROOM = 0.16;

type M4 = Float32Array;
const mul = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return o;
};
const move = (x: number, y: number, z: number): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
function turn(yaw: number, pitch: number, roll: number): M4 {
  const [a, b, c] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch)];
  const [d, e, f] = [Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const y = new Float32Array([a, 0, -b, 0, 0, 1, 0, 0, b, 0, a, 0, 0, 0, 0, 1]);
  const x = new Float32Array([1, 0, 0, 0, 0, c, d, 0, 0, -d, c, 0, 0, 0, 0, 1]);
  const z = new Float32Array([e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return mul(mul(y, x), z);
}
/** Turned about a point of the drawing rather than its middle. */
const about = ([x, y]: readonly [number, number], z: number, m: M4): M4 => mul(mul(move(x - HALF, HALF - y, z), m), move(HALF - x, y - HALF, -z));

function paintTexture(gl: WebGL2RenderingContext): void {
  const side = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, side, side);
  c.scale(side / PAINT.size, side / PAINT.size);
  const fill = (d: string, colour: string) => {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  };
  // Red is white paint; green is the opening of an eye, whose pupil the shader draws.
  fill(PAINT.solid, "#f00");
  fill(PAINT.ink, "#000");
  c.lineWidth = 5;
  c.strokeStyle = "#000";
  c.globalCompositeOperation = "source-over";
  fill(PAINT.white, "#f00");
  for (const e of PAINT.eyes) fill(e.shape, "#0f0");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}

/** Lets the page answer a tap or paint between two pieces of his start, so a slow phone never stops for all of it at once. */
const breath = () => new Promise<void>((go) => setTimeout(go));

async function program(gl: WebGL2RenderingContext): Promise<WebGLProgram | null> {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, POINT], [gl.FRAGMENT_SHADER, COLOUR]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  // Where the browser can prepare it on the side, asking before it is ready would wait for it here.
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  while (aside && !gl.isContextLost() && !gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR)) await new Promise((go) => setTimeout(go, 16));
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

/** Something that settles: it heads for where it should be and slows as it gets there, from wherever it is now. */
class Settle {
  at: number;
  to: number;
  private speed = 0;
  constructor(start: number, private readonly quick: number) {
    this.at = this.to = start;
  }
  step(dt: number): boolean {
    this.speed += ((this.to - this.at) * this.quick * this.quick - 2 * this.quick * this.speed) * dt;
    this.at += this.speed * dt;
    if (Math.abs(this.to - this.at) > 0.0008 || Math.abs(this.speed) > 0.004) return true;
    this.at = this.to;
    this.speed = 0;
    return false;
  }
}

export interface Figure {
  /** Look at a point on the screen. */
  look(x: number, y: number): void;
  /** Someone did something: wake up. */
  wake(): void;
  /** He was pressed: a hop and a turn right round. */
  play(): void;
  /** On screen or not. */
  show(on: boolean): void;
  destroy(): void;
}

const ASLEEP_AFTER = 9000;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** Draws the figure on a canvas laid over the drawing. Null when this browser can't, and the drawing stays. */
export async function bring(canvas: HTMLCanvasElement, options: { still: boolean; night: () => boolean; ready: () => void; lost: () => void }): Promise<Figure | null> {
  const file = await fetch(new URL("./figure.bin", import.meta.url));
  if (!file.ok) return null;
  const bytes = await file.arrayBuffer();
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  await breath();
  const p = await program(gl);
  if (!p) return null;
  await breath();
  gl.useProgram(p);

  const counts = new Uint16Array(bytes, 0, 6);
  const total = counts[0]! + counts[2]! + counts[4]!;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(bytes, 12, total * 5), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bytes, 12 + total * 10), gl.STATIC_DRAW);
  for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
  gl.enable(gl.DEPTH_TEST);
  await breath();
  paintTexture(gl);
  await breath();

  const u = (name: string) => gl.getUniformLocation(p, name);
  const at = { pose: u("pose"), fit: u("fit"), part: u("part"), bend: u("bend"), night: u("night"), lid: u("lid"), look: u("look") };
  gl.uniform4fv(u("pupil"), PAINT.eyes.flatMap((e) => e.pupil.slice(0, 4)));
  gl.uniform4fv(u("light"), PAINT.eyes.flatMap((e) => e.light.slice(0, 4)));
  gl.uniform2fv(u("turned"), PAINT.eyes.flatMap((e) => [e.pupil[4], e.light[4]]));
  gl.uniform4fv(u("opening"), PAINT.eyes.flatMap((e) => [...e.box]));
  const [vx, vy, vw, vh] = PAINT.view;
  gl.uniform4f(at.fit, vx + vw / 2 - HALF, HALF - vy - vh / 2, 2 / (vw * (1 + 2 * ROOM)), 2 / (vh * (1 + 2 * ROOM)));

  const yaw = new Settle(0, 7);
  const pitch = new Settle(0, 7);
  const roll = new Settle(0, 5);
  const body = new Settle(0, 4.5);
  const eyeX = new Settle(0, 16);
  const eyeY = new Settle(0, 16);
  const lid = new Settle(0, 24);
  const spin = new Settle(0, 5.5);
  const springs = [yaw, pitch, roll, body, eyeX, eyeY, lid, spin];
  let tail = 0;
  let tailFrom = 0;
  let hopFrom = -1e6;
  let blinkUntil = 0;
  let nextBlink = 0;
  let seen = 0;
  let asleep = false;
  let shown = true;
  let frame = 0;
  let before = 0;
  let first = true;

  function draw(now: number) {
    const g = gl!;
    const wide = canvas.width;
    const tall = canvas.height;
    g.viewport(0, 0, wide, tall);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.uniform1f(at.night, options.night() ? 1 : 0);
    g.uniform1f(at.lid, Math.max(0, Math.min(1, lid.at)));
    g.uniform2f(at.look, eyeX.at, eyeY.at);
    const t = (now - hopFrom) / 520;
    const hop = t > 0 && t < 1 ? 4 * t * (1 - t) * 120 : 0;
    const whole = mul(move(0, hop, 0), about([578, 1110], 0, turn(body.at + spin.at, 0, 0)));
    const swing = tail * Math.sin((now - tailFrom) / 260) * Math.exp(-(now - tailFrom) / 1500);
    let point = 0;
    let face = 0;
    PARTS.forEach((part, i) => {
      const pose = i === 2 ? mul(whole, about(part.pivot, part.z, turn(yaw.at, pitch.at, roll.at))) : whole;
      g.uniformMatrix4fv(at.pose, false, pose);
      g.uniform3f(at.bend, i === 0 ? part.pivot[0] - HALF : 0, i === 0 ? part.pivot[1] - HALF : 0, i === 0 ? swing : 0);
      const start = point * 10;
      g.vertexAttribPointer(0, 2, g.SHORT, false, 10, start);
      g.vertexAttribPointer(1, 1, g.SHORT, false, 10, start + 4);
      g.vertexAttribPointer(2, 2, g.SHORT, false, 10, start + 6);
      for (const side of [1, -0.7]) {
        g.uniform4f(at.part, part.flat, side, part.z, i + 1);
        g.drawElements(g.TRIANGLES, counts[i * 2 + 1]! * 3, g.UNSIGNED_SHORT, face * 6);
      }
      point += counts[i * 2]!;
      face += counts[i * 2 + 1]!;
    });
  }

  function tick(now: number) {
    frame = 0;
    // A page that was asleep must not jump.
    const dt = Math.min(0.032, before ? (now - before) / 1000 : 0.016);
    before = now;
    if (!asleep && now - seen > ASLEEP_AFTER) {
      asleep = true;
      yaw.to *= 0.3;
      pitch.to = 0.1;
      roll.to = 0.05;
      body.to = 0;
      eyeX.to = eyeY.to = 0;
    }
    if (!asleep && now > nextBlink) {
      blinkUntil = now + 110;
      nextBlink = now + 2600 + ((now * 7) % 2400);
    }
    lid.to = asleep || now < blinkUntil ? 1 : 0;
    let moving = !asleep;
    for (const s of springs) if (s.step(dt)) moving = true;
    if (Math.abs(spin.at - spin.to) < 0.001 && spin.to !== 0) spin.at = spin.to = 0;
    if (now - tailFrom < 5000 && tail !== 0) moving = true;
    draw(now);
    if (first) {
      first = false;
      options.ready();
    }
    if (moving && shown && !options.still) frame = requestAnimationFrame(tick);
    else before = 0;
  }
  const run = () => {
    if (shown && !frame) frame = requestAnimationFrame(tick);
  };

  function size() {
    const r = canvas.getBoundingClientRect();
    const dense = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(2, Math.round(r.width * dense));
    const h = Math.max(2, Math.round(r.height * dense));
    if (Math.abs(w - canvas.width) < 3 && Math.abs(h - canvas.height) < 3) return;
    canvas.width = w;
    canvas.height = h;
    run();
  }
  const sizes = new ResizeObserver(size);
  sizes.observe(canvas);
  const looks = new MutationObserver(run);
  looks.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  const lost = (e: Event) => {
    e.preventDefault();
    options.lost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  const swish = (much: number) => {
    tail = much;
    tailFrom = performance.now();
  };
  const wake = () => {
    if (options.still) return;
    const now = performance.now();
    seen = now;
    if (asleep) {
      asleep = false;
      pitch.to = roll.to = 0;
      nextBlink = now + 1400;
      swish(0.16);
    }
    run();
  };
  seen = performance.now();
  nextBlink = seen + 900;
  if (!options.still) swish(0.2);
  size();
  run();

  return {
    look(x, y) {
      if (options.still) return;
      wake();
      const r = canvas.getBoundingClientRect();
      const dx = clamp((x - (r.left + r.width * 0.58)) / (window.innerWidth * 0.42));
      const dy = clamp((y - (r.top + r.height * 0.4)) / (window.innerHeight * 0.55));
      if (Math.abs(dx - eyeX.to) + Math.abs(dy - eyeY.to) > 0.9) nextBlink = Math.min(nextBlink, performance.now() + 60);
      eyeX.to = dx;
      eyeY.to = dy;
      yaw.to = dx * 0.5;
      pitch.to = dy * 0.24;
      roll.to = -dx * 0.05;
      body.to = dx * 0.16;
    },
    wake,
    play() {
      if (options.still) return;
      wake();
      if (Math.abs(spin.to - spin.at) > 0.5) return;
      hopFrom = performance.now();
      spin.to = Math.PI * 2;
      swish(0.26);
    },
    show(on) {
      shown = on;
      if (on) wake();
      else {
        cancelAnimationFrame(frame);
        frame = before = 0;
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      shown = false;
      sizes.disconnect();
      looks.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
