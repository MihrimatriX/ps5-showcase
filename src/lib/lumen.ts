/**
 * The rules of Lumen Rush, without any drawing: a ship at depth 0 slides around a cross-section of the tunnel while
 * orbs and rocks come at it. src/components/games/LumenRush.tsx draws it and feeds it the input.
 */

/** How far the ship can go from the middle. */
export const BOUNDS = { x: 1.5, y: 0.82 };
/** Things appear this far ahead. */
export const FAR = 70;
/** The pulse reaches this far. */
export const PULSE_REACH = 34;
export const MAX_MULT = 8;
const LIVES = 3;
const SHIP = 0.13;
const ORB_GRAB = 0.27;

export type Thing = { kind: "orb" | "rock"; x: number; y: number; z: number; r: number; spin: number; hue: number };
export type Input = { x: number; y: number; pulse: boolean };
/** What happened in a step, for sounds, sparks and rumble. */
export type Event = { type: "orb" | "near" | "hit" | "pulse" | "over"; x: number; y: number; n?: number };

export type Run = {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  distance: number;
  score: number;
  combo: number;
  topMult: number;
  orbs: number;
  near: number;
  /** Most rocks shattered by a single pulse. */
  topPulse: number;
  lives: number;
  /** 0..1; the pulse can fire at 1. */
  charge: number;
  /** Seconds the ship can't be hit after a crash. */
  safe: number;
  things: Thing[];
  /** Distance at which the next pattern appears. */
  next: number;
  over: boolean;
};

export const newRun = (): Run => ({
  t: 0, x: 0, y: 0.1, vx: 0, vy: 0, speed: 20, distance: 0, score: 0, combo: 0, topMult: 1, orbs: 0, near: 0, topPulse: 0,
  lives: LIVES, charge: 0, safe: 1, things: [], next: 14, over: false,
});

export const mult = (combo: number) => Math.min(MAX_MULT, 1 + Math.floor(combo / 4));

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** Add the next pattern beyond the horizon: a ribbon of orbs, loose rocks, or a wall with a way through. */
function spawn(g: Run, rnd: () => number) {
  const { x: bx, y: by } = BOUNDS;
  const orb = (x: number, y: number, z: number) => g.things.push({ kind: "orb", x: clamp(x, bx), y: clamp(y, by), z, r: 0.09, spin: rnd() * 6, hue: 185 });
  const rock = (x: number, y: number, z: number) => g.things.push({ kind: "rock", x, y, z, r: 0.17 + rnd() * 0.16, spin: rnd() * 6, hue: 255 + rnd() * 60 });
  const roll = rnd();
  const hard = Math.min(1, g.t / 120);
  if (roll < 0.42) {
    // A ribbon: orbs along a sine, sometimes with rocks beside it.
    const cx = (rnd() * 2 - 1) * bx * 0.7;
    const cy = (rnd() * 2 - 1) * by * 0.7;
    const phase = rnd() * 6;
    for (let i = 0; i < 6; i++) {
      const x = cx + Math.sin(phase + i * 0.55) * 0.5;
      const y = cy + Math.cos(phase + i * 0.4) * 0.25;
      orb(x, y, FAR + i * 3.2);
      if (rnd() < 0.25 + hard * 0.35) rock(x + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.3), y + (rnd() - 0.5) * 0.4, FAR + i * 3.2);
    }
    g.next = g.distance + 24;
  } else if (roll < 0.75) {
    const n = 3 + Math.floor(rnd() * (3 + hard * 4));
    for (let i = 0; i < n; i++) rock((rnd() * 2 - 1) * bx * 1.1, (rnd() * 2 - 1) * by * 1.1, FAR + rnd() * 14);
    // One rock flies where the ship is now, so hovering in one spot never works.
    rock(g.x, g.y, FAR + 6);
    orb((rnd() * 2 - 1) * bx, (rnd() * 2 - 1) * by, FAR + 7);
    g.next = g.distance + 20 - hard * 5;
  } else {
    // A wall across the tunnel with one gap, and orbs in the gap.
    const gx = (rnd() * 2 - 1) * bx * 0.75;
    const gy = (rnd() * 2 - 1) * by * 0.6;
    const hole = 0.62 - hard * 0.14;
    for (let x = -1.65; x <= 1.66; x += 0.47) for (let y = -0.9; y <= 0.91; y += 0.45) if (Math.hypot(x - gx, y - gy) > hole) rock(x + (rnd() - 0.5) * 0.1, y + (rnd() - 0.5) * 0.1, FAR + rnd() * 1.5);
    for (let i = 0; i < 3; i++) orb(gx, gy, FAR - 2 + i * 3);
    g.next = g.distance + 30;
  }
}

/** Advance the run by `dt` seconds. Changes `g` in place and returns what happened. */
export function step(g: Run, input: Input, dt: number, rnd: () => number = Math.random): Event[] {
  const out: Event[] = [];
  if (g.over) return out;
  g.t += dt;
  g.safe = Math.max(0, g.safe - dt);
  g.speed = Math.min(62, g.speed + dt * 0.3);

  // The ship eases towards the speed the stick asks for.
  const ease = 1 - Math.exp(-dt * 11);
  g.vx += (input.x * 2.7 - g.vx) * ease;
  g.vy += (input.y * 2.1 - g.vy) * ease;
  g.x = clamp(g.x + g.vx * dt, BOUNDS.x);
  g.y = clamp(g.y + g.vy * dt, BOUNDS.y);

  const move = g.speed * dt;
  g.distance += move;
  g.score += move * 1.5;
  if (g.distance >= g.next) spawn(g, rnd);

  if (input.pulse && g.charge >= 1) {
    g.charge = 0;
    const before = g.things.length;
    g.things = g.things.filter((o) => o.kind === "orb" || o.z > PULSE_REACH);
    const n = before - g.things.length;
    g.topPulse = Math.max(g.topPulse, n);
    g.score += n * 12 * mult(g.combo);
    out.push({ type: "pulse", x: g.x, y: g.y, n });
  }

  const left: Thing[] = [];
  for (const o of g.things) {
    o.z -= move;
    if (o.z > 0) {
      left.push(o);
      continue;
    }
    // It just passed the ship's plane: caught, hit, or a near miss.
    const d = Math.hypot(o.x - g.x, o.y - g.y);
    if (o.kind === "orb") {
      if (d < ORB_GRAB) {
        g.combo++;
        g.orbs++;
        g.charge = Math.min(1, g.charge + 0.09);
        g.topMult = Math.max(g.topMult, mult(g.combo));
        g.score += 50 * mult(g.combo);
        out.push({ type: "orb", x: o.x, y: o.y });
      }
    } else if (d < o.r * 0.85 + SHIP) {
      if (g.safe > 0) continue;
      g.lives--;
      g.combo = 0;
      g.safe = 1.6;
      out.push({ type: "hit", x: g.x, y: g.y });
      if (g.lives <= 0) {
        g.over = true;
        out.push({ type: "over", x: g.x, y: g.y });
      }
    } else if (d < o.r + SHIP + 0.16 && g.safe <= 0) {
      g.near++;
      g.score += 25 * mult(g.combo);
      out.push({ type: "near", x: o.x, y: o.y });
    }
  }
  g.things = left;
  return out;
}
