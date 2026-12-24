/**
 * The console's idle background: a cloth of tiny lights folding slowly over black. Every light is a point on a sheet of threads;
 * where the sheet folds back on itself the points crowd together, and the fold shines.
 */

type Pt = [number, number];
type Sheet = {
  /** The first and the last thread, as Bézier curves in screen fractions; the others lie in between. */
  from: [Pt, Pt, Pt, Pt];
  to: [Pt, Pt, Pt, Pt];
  threads: number;
  points: number;
  /** How deep, how many and how slanted the folds are. */
  fold: [number, number, number];
  light: number;
};

const SHEETS: Sheet[] = [
  {
    from: [[0.672, 0.34], [0.672, -0.1], [0.75, 0.04], [0.949, 0.425]],
    to: [[0.652, 0.62], [0.615, 0.12], [0.71, 0.2], [0.79, 0.66]],
    threads: 150,
    points: 440,
    fold: [0.052, 30, 6],
    light: 0.3,
  },
  {
    from: [[0.745, 1.06], [0.69, 0.58], [0.85, 0.46], [0.985, 1.04]],
    to: [[0.79, 1.1], [0.735, 0.58], [0.96, 0.5], [0.94, 1.08]],
    threads: 50,
    points: 360,
    fold: [0.1, 17, 4],
    light: 0.13,
  },
];
const DUST = 220;

const VERTEX = `
attribute vec3 p;
uniform vec2 f[4];
uniform vec2 g[4];
uniform vec3 fold;
uniform float time, light, dot, dust;
varying float glow, warm;

void main() {
  if (dust > 0.5) {
    // Specks around the cloth, drifting on their own.
    vec2 at = vec2(0.6 + p.x * 0.4, p.y * 0.95) + 0.012 * vec2(sin(time * 0.09 + p.z * 40.0), cos(time * 0.07 + p.z * 90.0));
    float near = 1.0 - smoothstep(0.05, 0.42, distance(at, vec2(0.79, 0.24)));
    glow = light * (0.15 + near) * (0.5 + 0.5 * sin(time * 0.4 + p.z * 60.0));
    warm = p.z;
    gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
    gl_PointSize = dot * (1.0 + 2.2 * p.z * p.z);
    return;
  }
  float a = p.x;
  float k = p.y + fold.x * sin(p.y * fold.y + a * fold.z + time * 0.16) * (0.45 + 0.55 * sin(a * 3.1416)) + 0.03 * sin(a * 9.0 - time * 0.11 + p.y * 4.0);
  vec2 q[4];
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    q[i] = mix(f[i], g[i], k) + 0.011 * vec2(sin(time * 0.12 + n * 1.7 + k * 2.6), cos(time * 0.1 + n * 2.3 + k * 2.1));
  }
  float b = 1.0 - a;
  vec2 at = b * b * b * q[0] + 3.0 * b * b * a * q[1] + 3.0 * b * a * a * q[2] + a * a * a * q[3];
  // Grain: no two lights are equally bright, and the edges of the cloth dissolve.
  float edge = smoothstep(0.0, 0.16, a) * (1.0 - 0.75 * smoothstep(0.7, 1.0, a));
  glow = light * (0.2 + 0.8 * p.z * p.z) * edge;
  warm = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(p.y * 7.0 + a * 3.0 + 0.6));
  at += (p.z - 0.5) * vec2(0.0018, -0.0026);
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
  gl_PointSize = dot * (0.85 + 0.55 * p.z);
}`;

const FRAGMENT = `
precision mediump float;
uniform vec3 cool, tint;
varying float glow, warm;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = glow * (1.0 - smoothstep(0.25, 0.5, r));
  gl_FragColor = vec4(mix(cool, tint, warm) * a, a);
}`;

function program(gl: WebGLRenderingContext) {
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

/** x: along the thread, y: which thread, z: a random number of its own. */
function grid(threads: number, points: number) {
  const out = new Float32Array(threads * points * 3);
  let o = 0;
  for (let i = 0; i < threads; i++)
    for (let j = 0; j < points; j++) {
      out[o++] = (j + Math.random() * 0.7) / points;
      out[o++] = i / (threads - 1);
      out[o++] = Math.random();
    }
  return out;
}

/** Draws into `canvas` until the returned function is called. `color` ("r,g,b") is the light of the theme. Without WebGL nothing is drawn. */
export function startThreads(canvas: HTMLCanvasElement, color: () => string, still: boolean) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  const prog = gl && program(gl);
  if (!gl || !prog) return () => {};
  gl.useProgram(prog);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const at = (n: string) => gl.getUniformLocation(prog, n);
  const u = { f: at("f"), g: at("g"), fold: at("fold"), time: at("time"), light: at("light"), dot: at("dot"), dust: at("dust"), cool: at("cool"), tint: at("tint") };
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  const buffer = (data: Float32Array<ArrayBuffer>) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };
  const sheets = SHEETS.map((s) => ({ s, b: buffer(grid(s.threads, s.points)), n: s.threads * s.points }));
  const dust = buffer(Float32Array.from({ length: DUST * 3 }, Math.random));

  let scale = 1;
  const paint = (time: number) => {
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.dot, scale);
    gl.uniform1f(u.dust, 0);
    for (const { s, b, n } of sheets) {
      gl.uniform2fv(u.f, s.from.flat());
      gl.uniform2fv(u.g, s.to.flat());
      gl.uniform3fv(u.fold, s.fold);
      gl.uniform1f(u.light, s.light);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    gl.uniform1f(u.dust, 1);
    gl.uniform1f(u.light, 0.5);
    gl.bindBuffer(gl.ARRAY_BUFFER, dust);
    gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, DUST);
  };

  // Every visit starts at another moment of the fold.
  const start = Math.random() * 60;
  let last = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    scale = Math.max(1.35, (canvas.height / 1080) * 1.7);
    const light = color().split(",").map((v) => Number(v) / 255);
    const gray = (light[0] + light[1] + light[2]) / 3;
    // Most threads are nearly white; some folds catch the color of the theme, stronger than elsewhere on the screen.
    gl.uniform3fv(u.tint, light.map((v) => Math.min(1, Math.max(0, gray + (v - gray) * 2.6))));
    gl.uniform3fv(u.cool, light.map((v) => v * 0.3 + 0.6));
    paint(start + last / 1000);
  };
  resize();
  window.addEventListener("resize", resize);
  let raf = 0;
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    if (now - last < 32) return; // slow folds don't need more frames
    last = now;
    paint(start + now / 1000);
  };
  if (!still) raf = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}
