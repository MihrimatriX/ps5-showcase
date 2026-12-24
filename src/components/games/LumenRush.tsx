"use client";
/**
 * Lumen Rush on screen: draws the tunnel on a canvas, reads keys, stick, mouse and touch every frame, and shows the
 * title, pause and result menus. What the ship can do and what a rock is worth is decided in src/lib/lumen.ts.
 */
import { useEffect, useRef, useState } from "react";
import { LUMEN } from "@/content/lumen";
import { captures } from "@/lib/captures";
import { useConsole } from "@/lib/console";
import { rumble, useLayer } from "@/lib/input";
import { FAR, PULSE_REACH, mult, newRun, step, type Event, type Input, type Run, type Thing } from "@/lib/lumen";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import { Icon } from "../Icons";
import { Hints } from "../ui";
import { Leaderboard } from "./Leaderboard";

type Phase = "title" | "help" | "count" | "run" | "pause" | "over";
type Spark = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; hue: number };
type Label = { text: string; x: number; y: number; life: number; big?: boolean };
/** What only the picture needs: sparks, floating points, shake, the pulse ring. */
type Fx = { sparks: Spark[]; labels: Label[]; shake: number; flash: number; ring: number | null };
type View = { w: number; h: number; k: number; cx: number; cy: number; follow: number; px: number };

const CAMERA = 2.2;
/** Seconds of "3, 2, 1" before the controls are live. */
const COUNT = 1.8;
const STEP = 1 / 60;

const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };

export function LumenRush({ active, go }: { active: boolean; go: Go }) {
  const { x, lang, award, submitScore, progress, reducedMotion } = useConsole();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhaseState] = useState<Phase>("title");
  const phaseRef = useRef<Phase>("title");
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [idx, setIdx] = useState(0);
  const [record, setRecord] = useState(false);
  const run = useRef<Run>(newRun());
  const fx = useRef<Fx>({ sparks: [], labels: [], shake: 0, flash: 0, ring: null });
  const count = useRef(0);
  const input = useRef<Input>({ x: 0, y: 0, pulse: false });
  const given = useRef(new Set<string>());

  const begin = () => {
    run.current = newRun();
    fx.current = { sparks: [], labels: [], shake: 0, flash: 0, ring: null };
    resume();
  };
  const resume = () => {
    count.current = COUNT;
    input.current = { x: 0, y: 0, pulse: false };
    setPhase("count");
  };
  const pause = () => {
    sound.back();
    setIdx(0);
    setPhase("pause");
  };

  /** Sounds, sparks and trophies for what happened in a step. */
  const react = (events: Event[]) => {
    const g = run.current;
    const f = fx.current;
    const burst = (ex: number, ey: number, n: number, hue: number, power: number) => {
      for (let i = 0; i < (reducedMotion ? n / 3 : n); i++) {
        const a = Math.random() * Math.PI * 2;
        const v = power * (0.3 + Math.random());
        f.sparks.push({ x: ex, y: ey, z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 4 + Math.random() * 10, life: 0.35 + Math.random() * 0.4, hue });
      }
    };
    const trophy = (id: string) => {
      if (given.current.has(id)) return;
      given.current.add(id);
      award(id);
    };
    for (const e of events) {
      if (e.type === "orb") {
        sound.orb(g.combo);
        burst(e.x, e.y, 10, 185, 1.4);
        f.labels.push({ text: `+${50 * mult(g.combo)}`, x: e.x, y: e.y, life: 0.7 });
      } else if (e.type === "near") {
        sound.whoosh();
        f.labels.push({ text: x("Kıl payı!", "Close!"), x: e.x, y: e.y, life: 0.8 });
      } else if (e.type === "pulse") {
        sound.pulse();
        rumble(220, 0.3, 0.9);
        f.ring = 0;
        f.flash = Math.max(f.flash, 0.35);
        if (e.n) f.labels.push({ text: `${e.n}×`, x: e.x, y: e.y - 0.3, life: 1.1, big: true });
      } else if (e.type === "hit") {
        sound.crash();
        rumble(320, 1, 0.5);
        burst(e.x, e.y, 36, 20, 2.6);
        f.shake = 1;
        f.flash = 0.6;
      } else {
        const best = submitScore(LUMEN, Math.floor(g.score));
        setRecord(best);
        setIdx(0);
        setPhase("over");
        trophy("lumen:first");
        if (best) sound.trophy();
      }
    }
    if (g.near >= 10) trophy("lumen:near");
    if (g.topPulse >= 15) trophy("lumen:pulse");
    if (g.orbs >= 60) trophy("lumen:orbs");
    if (g.topMult >= 8) trophy("lumen:combo");
    if (g.score > 10_000) trophy("lumen:10k");
    if (g.score > 30_000) trophy("lumen:30k");
  };
  const reactRef = useRef(react);
  reactRef.current = react;

  // ----- steering: keys, stick, mouse and touch, all read as a direction -----
  const held = useRef(new Set<string>());
  const pointer = useRef<{ x: number; y: number; touch: boolean; from?: { x: number; y: number; at: number } } | null>(null);
  useEffect(() => {
    if (!active) return;
    const name = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const down = (e: KeyboardEvent) => {
      if (!DIRS[name(e)]) return;
      held.current.add(name(e));
      pointer.current = null;
    };
    const up = (e: KeyboardEvent) => held.current.delete(name(e));
    const drop = () => held.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => {
      drop();
      pointer.current = null;
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
    };
  }, [active]);

  const steer = (v: View) => {
    let ix = 0;
    let iy = 0;
    for (const k of held.current) (ix += DIRS[k][0]), (iy += DIRS[k][1]);
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
    if (pad) {
      const dead = (n: number) => (Math.abs(n) < 0.16 ? 0 : n);
      ix += dead(pad.axes[0] ?? 0) + (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
      iy += dead(pad.axes[1] ?? 0) + (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);
    }
    const p = pointer.current;
    if (p?.touch && p.from) {
      // Touch: dragging anywhere is a stick centred where the finger went down.
      ix += (p.x - p.from.x) / 46;
      iy += (p.y - p.from.y) / 46;
    } else if (p && !p.touch) {
      // Mouse: the ship flies to the cursor.
      const s = project(v, run.current, run.current.x, run.current.y, 0);
      ix += (p.x - s.x) / (v.w * 0.05);
      iy += (p.y - s.y) / (v.w * 0.05);
    }
    input.current.x = Math.max(-1, Math.min(1, ix));
    input.current.y = Math.max(-1, Math.min(1, iy));
  };
  const steerRef = useRef(steer);
  steerRef.current = steer;

  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (phase !== "run") return;
    const touch = e.pointerType === "touch";
    // A second finger, or a click, fires the pulse.
    if (!touch || !e.isPrimary) input.current.pulse = true;
    if (e.isPrimary) pointer.current = { ...at(e), touch, from: { ...at(e), at: performance.now() } };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!e.isPrimary || (e.pointerType === "touch" && !pointer.current?.from)) return;
    pointer.current = { ...at(e), touch: e.pointerType === "touch", from: pointer.current?.from };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const from = pointer.current?.from;
    if (e.pointerType !== "touch" || !e.isPrimary || !from) return;
    const p = at(e);
    // A tap that didn't steer fires the pulse too.
    if (performance.now() - from.at < 220 && Math.hypot(p.x - from.x, p.y - from.y) < 12) input.current.pulse = true;
    pointer.current = null;
  };

  // ----- the loop -----
  useEffect(() => {
    const cv = canvas.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    let v: View = view(cv);
    const fit = () => {
      v = view(cv);
      draw(c, v, run.current, fx.current, phaseRef.current, count.current, lang);
    };
    const size = new ResizeObserver(fit);
    size.observe(cv);
    if (!active) return () => size.disconnect();
    let raf = 0;
    let last = performance.now();
    let spare = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const g = run.current;
      const f = fx.current;
      if (phaseRef.current === "run") {
        steerRef.current(v);
        // Fixed steps, so a slow or a very fast screen plays the same game.
        for (spare += dt; spare >= STEP && !g.over; spare -= STEP) {
          reactRef.current(step(g, input.current, STEP));
          input.current.pulse = false;
        }
      } else if (phaseRef.current === "count") {
        count.current -= dt;
        if (count.current <= 0) setPhase("run");
      } else if (phaseRef.current === "title" || phaseRef.current === "help") g.distance += dt * 14;
      if (phaseRef.current !== "pause") age(f, dt);
      draw(c, v, g, f, phaseRef.current, count.current, lang);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
    };
  }, [active, lang]);

  // Leaving (home, control center, a hidden tab) pauses the run; coming back needs a press.
  useEffect(() => {
    const hold = () => {
      if (phaseRef.current !== "run" && phaseRef.current !== "count") return;
      setIdx(0);
      setPhase("pause");
    };
    if (!active) hold();
    const onHide = () => document.hidden && hold();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [active]);

  // Screenshots and clips come straight from the game's canvas.
  useEffect(() => {
    captures.source = { title: "Lumen Rush", frame: () => canvas.current!, live: () => canvas.current };
    return () => {
      captures.stop();
      captures.source = null;
    };
  }, []);

  // ----- menus -----
  const quit = { label: x("Oyunu kapat", "Close game"), run: () => go({ to: "close-game" }) };
  const menus: Partial<Record<Phase, { label: string; run: () => void }[]>> = {
    title: [{ label: x("Uçuşa başla", "Start a run"), run: begin }, { label: x("Nasıl oynanır", "How to play"), run: () => (setIdx(0), setPhase("help")) }, quit],
    help: [{ label: x("Anladım", "Got it"), run: () => (setIdx(0), setPhase("title")) }],
    pause: [{ label: x("Devam et", "Resume"), run: resume }, { label: x("Baştan başla", "Restart"), run: begin }, quit],
    over: [{ label: x("Tekrar uç", "Fly again"), run: begin }, { label: x("Ana menü", "Main menu"), run: () => ((run.current = newRun()), setIdx(0), setPhase("title")) }, quit],
  };
  const menu = menus[phase];
  useLayer(
    (a) => {
      if (a === "home") return go({ to: "cc" });
      if (!menu) {
        if (a === "confirm" || a === "triangle") input.current.pulse = true;
        else if (a === "options" || a === "back") pause();
        return;
      }
      if ((a === "up" || a === "left") && idx > 0) (sound.move(), setIdx(idx - 1));
      else if ((a === "down" || a === "right") && idx < menu.length - 1) (sound.move(), setIdx(idx + 1));
      else if (a === "confirm") (sound.select(), menu[idx].run());
      else if (phase === "pause" && (a === "options" || a === "back")) (sound.select(), resume());
      else if (phase === "help" && a === "back") (sound.back(), menu[0].run());
      else if (a === "back") go({ to: "home" });
    },
    active,
    { options: true },
  );

  const g = run.current;
  const best = progress.scores[LUMEN] ?? 0;
  const num = (n: number) => Math.floor(n).toLocaleString(lang === "tr" ? "tr-TR" : "en-US");
  const stats: [string, string][] = [
    [x("Küre", "Orbs"), num(g.orbs)],
    [x("Kıl payı", "Near misses"), num(g.near)],
    [x("En yüksek çarpan", "Top multiplier"), `${g.topMult}x`],
    [x("Mesafe", "Distance"), `${num(g.distance)} m`],
  ];

  return (
    <div className={`lumen is-${phase}`}>
      <canvas ref={canvas} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />
      {!menu && (
        <button className="lumen-pause" onClick={pause} aria-label={x("Duraklat", "Pause")}>
          <Icon name="pause" />
        </button>
      )}
      {menu && (
        <div className="lumen-menu">
          <div className="lumen-main">
            {phase === "over" ? (
              <>
                <small className={record ? "is-record" : ""}>{record ? x("Yeni rekor!", "New high score!") : x("Uçuş bitti", "Run over")}</small>
                <strong className="lumen-score">{num(g.score)}</strong>
                <dl className="lumen-stats">
                  {stats.map(([k, val]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{val}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : phase === "help" ? (
              <ul className="lumen-help">
                <li>
                  <b>{x("Uç", "Fly")}</b> {x("Yön tuşları, WASD, sol çubuk, fare ya da parmağını sürükle.", "Arrows, WASD, the left stick, the mouse, or drag a finger.")}
                </li>
                <li>
                  <b>{x("Topla", "Collect")}</b> {x("Işık küreleri puanı, çarpanı ve nabız gücünü artırır.", "Light orbs raise your score, your multiplier and the pulse charge.")}
                </li>
                <li>
                  <b>{x("Nabız", "Pulse")}</b> {x("Çubuk dolunca ✕, Enter, tık ya da dokunuşla önündeki kayaları parçala.", "When the bar is full, press ✕, Enter, click or tap to shatter the rocks ahead.")}
                </li>
                <li>
                  <b>{x("Kaç", "Dodge")}</b> {x("Çarpmak bir kalkana ve çarpanına mal olur. Dibinden geçmek puan getirir.", "A crash costs a shield and your multiplier. Skimming past pays extra.")}
                </li>
              </ul>
            ) : (
              <>
                <h1>Lumen Rush</h1>
                <p>{phase === "pause" ? x("Duraklatıldı", "Paused") : best ? x(`Rekorun ${num(best)}`, `Your best: ${num(best)}`) : x("Işığı topla, kayalardan kaç.", "Gather the light, dodge the rocks.")}</p>
              </>
            )}
            <div className="lumen-buttons">
              {menu.map((m, i) => (
                <button key={m.label} className={`${i ? "btn-pill" : "btn-play"} ${i === idx ? "is-focus" : ""}`} onMouseEnter={() => setIdx(i)} onClick={() => (sound.select(), m.run())}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {(phase === "title" || phase === "over") && (
            <aside className="lumen-side">
              <h2>{x("Sıralama", "Leaderboard")}</h2>
              <Leaderboard game={LUMEN} />
            </aside>
          )}
        </div>
      )}
      {menu && <Hints extra={phase === "title" || phase === "over" ? x("Ana ekran", "Home") : undefined} />}
    </div>
  );
}

/* ------------------------------------------------------------------ drawing */

function view(cv: HTMLCanvasElement): View {
  // Capped at 1.5x: sharp enough for glowing shapes, and light on laptops with a high-density screen.
  const px = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = cv.clientWidth || 1;
  const h = cv.clientHeight || 1;
  // Setting a canvas's size wipes it, even to the same size: a screenshot taken as the game pauses would come out black.
  const [width, height] = [Math.round(w * px), Math.round(h * px)];
  if (cv.width !== width || cv.height !== height) [cv.width, cv.height] = [width, height];
  const tall = h > w;
  // On a tall phone the tunnel is wider than the screen, so the camera follows the ship more.
  return { w, h, px, k: tall ? w * 1.1 : Math.min(w * 0.6, h * 1.06), cx: w / 2, cy: h * (tall ? 0.44 : 0.5), follow: tall ? 0.72 : 0.3 };
}

function project(v: View, g: Run, x: number, y: number, z: number) {
  const s = v.k / (z + CAMERA);
  return { x: v.cx + (x - g.x * v.follow) * s, y: v.cy + (y - g.y * v.follow) * s, s };
}

function age(f: Fx, dt: number) {
  for (const s of f.sparks) (s.x += s.vx * dt), (s.y += s.vy * dt), (s.z += s.vz * dt), (s.life -= dt);
  f.sparks = f.sparks.filter((s) => s.life > 0);
  for (const l of f.labels) (l.life -= dt), (l.y -= dt * 0.35);
  f.labels = f.labels.filter((l) => l.life > 0);
  f.shake = Math.max(0, f.shake - dt * 2.4);
  f.flash = Math.max(0, f.flash - dt * 1.8);
  if (f.ring !== null && (f.ring += dt * 90) > PULSE_REACH) f.ring = null;
}

/** The walls sit a little outside where the ship can go. */
const WALL = { x: 2, y: 1.18 };
const RING_GAP = 5;

function draw(c: CanvasRenderingContext2D, v: View, g: Run, f: Fx, phase: Phase, count: number, lang: "tr" | "en") {
  const { w, h } = v;
  c.setTransform(v.px, 0, 0, v.px, 0, 0);
  const sky = c.createRadialGradient(v.cx, v.cy, 0, v.cx, v.cy, Math.max(w, h) * 0.75);
  sky.addColorStop(0, "#3b1d8f");
  sky.addColorStop(0.18, "#1c0f52");
  sky.addColorStop(0.6, "#0a0626");
  sky.addColorStop(1, "#050318");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  if (f.shake > 0) c.translate((Math.random() - 0.5) * f.shake * w * 0.016, (Math.random() - 0.5) * f.shake * w * 0.016);

  tunnel(c, v, g);

  // Far to near, so closer things cover the ones behind.
  const things = [...g.things].sort((a, b) => b.z - a.z);
  for (const o of things) (o.kind === "orb" ? orb : rock)(c, v, g, o);

  if (f.ring !== null) {
    const p = project(v, g, g.x, g.y, f.ring);
    c.strokeStyle = `rgba(165,243,252,${0.9 * (1 - f.ring / PULSE_REACH)})`;
    c.lineWidth = 2 + p.s * 0.02;
    c.beginPath();
    c.arc(p.x, p.y, p.s * 1.4, 0, Math.PI * 2);
    c.stroke();
  }

  const playing = phase !== "title" && phase !== "help";
  if (playing && !g.over) ship(c, v, g);

  c.globalCompositeOperation = "lighter";
  for (const s of f.sparks) {
    const p = project(v, g, s.x, s.y, Math.max(-1.4, s.z));
    c.fillStyle = `hsla(${s.hue},95%,72%,${Math.min(1, s.life * 2.4)})`;
    const r = Math.max(1, p.s * 0.012);
    c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = "source-over";

  const unit = Math.min(w, h * 1.78) / 100;
  c.textAlign = "center";
  for (const l of f.labels) {
    const p = project(v, g, l.x, l.y, 0);
    c.globalAlpha = Math.min(1, l.life * 2);
    c.fillStyle = l.big ? "#a5f3fc" : "#fff";
    c.font = `700 ${Math.max(13, unit * (l.big ? 3.4 : 1.5))}px Orbitron, sans-serif`;
    c.fillText(l.text, p.x, p.y - unit * 3);
  }
  c.globalAlpha = 1;

  if (f.flash > 0) {
    c.fillStyle = `rgba(255,255,255,${f.flash * 0.35})`;
    c.fillRect(-20, -20, w + 40, h + 40);
  }
  c.setTransform(v.px, 0, 0, v.px, 0, 0);
  if (playing && phase !== "over") hud(c, v, g, Math.max(7, unit), lang);
  if (phase === "count") {
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.font = `800 ${Math.max(60, unit * 12)}px Orbitron, sans-serif`;
    c.fillText(String(Math.max(1, Math.ceil((count / COUNT) * 3))), w / 2, h * 0.56);
  }
}

function tunnel(c: CanvasRenderingContext2D, v: View, g: Run) {
  const first = RING_GAP - (g.distance % RING_GAP);
  for (let z = first - RING_GAP; z < FAR; z += RING_GAP) {
    if (z < -1.6) continue;
    const near = 1 - z / FAR;
    const a = project(v, g, -WALL.x, -WALL.y, z);
    const b = project(v, g, WALL.x, WALL.y, z);
    // Every fourth ring is brighter: something for the eye to read the speed from.
    const beat = Math.round((g.distance + z) / RING_GAP) % 4 === 0;
    c.strokeStyle = beat ? `rgba(103,232,249,${near * near * 0.75})` : `rgba(168,85,247,${near * near * 0.42})`;
    c.lineWidth = Math.max(0.5, a.s * 0.006 * (beat ? 1.6 : 1));
    c.beginPath();
    c.roundRect(a.x, a.y, b.x - a.x, b.y - a.y, a.s * 0.5);
    c.stroke();
  }
  // Rails along the walls.
  c.lineWidth = 1;
  for (const [x, y] of [[-WALL.x, 0], [WALL.x, 0], [-0.8, -WALL.y], [0.8, -WALL.y], [-0.8, WALL.y], [0.8, WALL.y]]) {
    const a = project(v, g, x, y, FAR);
    const b = project(v, g, x, y, -1.5);
    const line = c.createLinearGradient(a.x, a.y, b.x, b.y);
    line.addColorStop(0, "rgba(168,85,247,0)");
    line.addColorStop(1, "rgba(168,85,247,0.45)");
    c.strokeStyle = line;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
}

/** Things fade in at the horizon instead of popping up. */
const fade = (z: number) => Math.min(1, Math.max(0, (FAR - z) / 16));

function orb(c: CanvasRenderingContext2D, v: View, g: Run, o: Thing) {
  const p = project(v, g, o.x, o.y, o.z);
  const r = Math.max(1.4, p.s * o.r);
  c.globalAlpha = fade(o.z);
  const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.8);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(0.28, "#a5f3fc");
  glow.addColorStop(0.5, "rgba(34,211,238,0.35)");
  glow.addColorStop(1, "rgba(34,211,238,0)");
  c.fillStyle = glow;
  c.fillRect(p.x - r * 2.8, p.y - r * 2.8, r * 5.6, r * 5.6);
  c.globalAlpha = 1;
}

const SIDES = 7;
function rock(c: CanvasRenderingContext2D, v: View, g: Run, o: Thing) {
  const p = project(v, g, o.x, o.y, o.z);
  const r = p.s * o.r;
  if (r < 0.6) return;
  const turn = o.spin + g.t * 0.6;
  const dark = 12 + (1 - o.z / FAR) * 16;
  c.globalAlpha = fade(o.z);
  c.beginPath();
  for (let i = 0; i < SIDES; i++) {
    const a = turn + (i / SIDES) * Math.PI * 2;
    // The same few corners stick out for the whole life of a rock.
    const d = r * (0.82 + 0.24 * Math.sin(i * 2.4 + o.spin * 5));
    c.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
  }
  c.closePath();
  const skin = c.createLinearGradient(p.x - r, p.y - r, p.x + r, p.y + r);
  skin.addColorStop(0, `hsl(${o.hue},45%,${dark + 26}%)`);
  skin.addColorStop(0.55, `hsl(${o.hue},42%,${dark + 4}%)`);
  skin.addColorStop(1, `hsl(${o.hue},50%,${dark * 0.4}%)`);
  c.fillStyle = skin;
  c.fill();
  c.strokeStyle = `hsla(${o.hue},90%,78%,0.75)`;
  c.lineWidth = Math.max(0.6, r * 0.035);
  c.stroke();
  c.globalAlpha = 1;
}

function ship(c: CanvasRenderingContext2D, v: View, g: Run) {
  // Blinks while it can't be hit.
  if (g.safe > 0 && g.lives < 3 && Math.floor(g.t * 14) % 2) return;
  const p = project(v, g, g.x, g.y, 0);
  const s = p.s * 0.15;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(Math.max(-0.5, Math.min(0.5, g.vx * 0.17)));
  c.globalCompositeOperation = "lighter";
  const flame = c.createRadialGradient(0, s * 0.5, 0, 0, s * 0.5, s * (1.7 + Math.random() * 0.25));
  flame.addColorStop(0, "rgba(224,242,254,0.95)");
  flame.addColorStop(0.3, "rgba(56,189,248,0.55)");
  flame.addColorStop(1, "rgba(124,58,237,0)");
  c.fillStyle = flame;
  c.fillRect(-s * 2, -s * 1.6, s * 4, s * 4.2);
  c.globalCompositeOperation = "source-over";
  // Wings, then the hull.
  c.fillStyle = "#c4b5fd";
  c.beginPath();
  c.moveTo(0, -s * 0.35);
  c.lineTo(s * 1.35, s * 0.52);
  c.lineTo(s * 0.35, s * 0.42);
  c.lineTo(-s * 0.35, s * 0.42);
  c.lineTo(-s * 1.35, s * 0.52);
  c.closePath();
  c.fill();
  c.fillStyle = "#f8fafc";
  c.beginPath();
  c.moveTo(0, -s * 0.72);
  c.lineTo(s * 0.36, s * 0.5);
  c.lineTo(-s * 0.36, s * 0.5);
  c.closePath();
  c.fill();
  c.fillStyle = "#0e7490";
  c.beginPath();
  c.ellipse(0, s * 0.05, s * 0.11, s * 0.24, 0, 0, Math.PI * 2);
  c.fill();
  if (g.charge >= 1) {
    c.strokeStyle = `rgba(165,243,252,${0.5 + 0.4 * Math.sin(g.t * 9)})`;
    c.lineWidth = Math.max(1.5, s * 0.07);
    c.beginPath();
    c.arc(0, 0, s * 1.65, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

function hud(c: CanvasRenderingContext2D, v: View, g: Run, u: number, lang: "tr" | "en") {
  const { w, h } = v;
  const pad = u * 3.4;
  const top = Math.max(u * 5, 46);
  c.textAlign = "left";
  c.fillStyle = "#fff";
  c.font = `800 ${u * 3.6}px Orbitron, sans-serif`;
  c.fillText(Math.floor(g.score).toLocaleString(lang === "tr" ? "tr-TR" : "en-US"), pad, top);
  const m = mult(g.combo);
  c.font = `700 ${u * 2}px Orbitron, sans-serif`;
  c.fillStyle = m > 1 ? "#67e8f9" : "rgba(255,255,255,0.5)";
  c.fillText(`${m}x`, pad, top + u * 3.4);
  // Orbs still needed for the next multiplier.
  for (let i = 0; i < 4; i++) {
    c.fillStyle = m >= 8 || i < g.combo % 4 ? "#67e8f9" : "rgba(255,255,255,0.2)";
    c.fillRect(pad + u * 5.2 + i * u * 1.6, top + u * 2.3, u * 1.2, u * 0.6);
  }
  // Shields.
  for (let i = 0; i < 3; i++) {
    const cx = pad + u * 1 + i * u * 2.8;
    const cy = top + u * 7;
    c.beginPath();
    c.moveTo(cx, cy - u);
    c.lineTo(cx + u * 0.95, cy - u * 0.5);
    c.quadraticCurveTo(cx + u * 0.9, cy + u * 0.9, cx, cy + u * 1.3);
    c.quadraticCurveTo(cx - u * 0.9, cy + u * 0.9, cx - u * 0.95, cy - u * 0.5);
    c.closePath();
    c.fillStyle = i < g.lives ? "#f0abfc" : "rgba(255,255,255,0.14)";
    c.fill();
  }
  // Pulse charge.
  const bw = u * 26;
  const bx = (w - bw) / 2;
  const by = h - Math.max(u * 5, 58);
  const full = g.charge >= 1;
  c.fillStyle = "rgba(255,255,255,0.16)";
  c.beginPath();
  c.roundRect(bx, by, bw, u * 0.8, u * 0.4);
  c.fill();
  c.fillStyle = full ? "#fff" : "#22d3ee";
  c.beginPath();
  c.roundRect(bx, by, Math.max(u * 0.8, bw * g.charge), u * 0.8, u * 0.4);
  c.fill();
  c.textAlign = "center";
  c.font = `600 ${u * 1.2}px "Noto Sans", sans-serif`;
  c.fillStyle = full ? "#a5f3fc" : "rgba(255,255,255,0.6)";
  c.fillText(full ? (lang === "tr" ? "NABIZ HAZIR" : "PULSE READY") : lang === "tr" ? "NABIZ" : "PULSE", w / 2, by - u);
}
