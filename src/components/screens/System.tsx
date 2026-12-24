"use client";
/** Power-on, rest, shutdown and user-select screens. */
import { useEffect, useRef, useState } from "react";
import { GUEST, MAX_USERS, useConsole } from "@/lib/console";
import { useLayer, type Action } from "@/lib/input";
import { useGrid, navProps } from "@/lib/nav";
import { sound } from "@/lib/sound";
import { AvatarPicker } from "../Dialogs";
import { Icon } from "../Icons";
import { TextPrompt } from "../Osk";
import { Avatar, Hints } from "../ui";

const WARM = ["255,206,150", "240,170,104", "214,136,76", "255,232,204"];

/** The dark start-up backdrop: a shaft of light from the top left and golden dust drifting along a diagonal band. */
function Dust({ burst = false }: { burst?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(burst);
  burstRef.current = burst;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const rnd = Math.random;
    const specks = Array.from({ length: w < 700 ? 170 : 420 }, () => ({
      x: rnd() * 1.1 - 0.05,
      // Most of it hugs the middle of the band.
      off: (rnd() + rnd() + rnd() - 1.5) * 0.17,
      // Many specks, a few big soft discs.
      size: 0.0006 + rnd() ** 6 * 0.0065,
      glow: 0.22 + rnd() ** 2 * 0.75,
      speed: 0.3 + rnd() * 0.7,
      phase: rnd() * 6.28,
      color: WARM[Math.floor(rnd() * WARM.length)],
    }));
    const reduced = document.documentElement.dataset.motion === "reduced";
    let raf = 0;
    let time = 0;
    let spread = 1;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!reduced) time += 1 / 60;
      if (burstRef.current) spread *= 1.018;
      ctx.clearRect(0, 0, w, h);
      for (const p of specks) {
        const x = ((((p.x + time * 0.006 * p.speed + 0.05) % 1.1) + 1.1) % 1.1) - 0.05;
        const y = 0.8 - 0.4 * x + Math.sin(x * 6) * 0.05 + p.off + Math.sin(time * 0.3 * p.speed + p.phase) * 0.012;
        const r = Math.max(0.6, p.size * Math.max(w, h * 0.9)) * spread ** 0.5;
        const twinkle = 0.75 + 0.25 * Math.sin(time * p.speed * 1.4 + p.phase);
        ctx.fillStyle = `rgba(${p.color},${((p.glow * twinkle) / (r > 7 ? 1.6 : 1)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(w / 2 + (x - 0.5) * w * spread, h / 2 + (y - 0.5) * h * spread, r, 0, 6.29);
        ctx.fill();
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return (
    <div className="dust" aria-hidden="true">
      <div className="dust-light" />
      <canvas ref={ref} />
    </div>
  );
}

export function BootScreen({ onDone }: { onDone: () => void }) {
  const { t } = useConsole();
  const [phase, setPhase] = useState<"idle" | "go">("idle");
  const go = () => {
    if (phase === "go") return;
    sound.unlock();
    sound.boot();
    setPhase("go");
    setTimeout(onDone, 2100);
  };
  useLayer(() => go());
  return (
    <div className={`screen boot boot-${phase}`} onClick={go}>
      <Dust burst={phase === "go"} />
      <div className="boot-press">
        <span className="only-keys">{t("boot.press")}</span>
        <span className="only-touch">{t("boot.tap")}</span>
      </div>
      <div className="boot-mark">
        <Icon name="shapes" />
      </div>
      <div className="boot-flash" />
    </div>
  );
}

export function OffScreen({ mode, onWake }: { mode: "off" | "rest" | "shutdown"; onWake: () => void }) {
  const { t } = useConsole();
  const [ready, setReady] = useState(mode !== "shutdown");
  useEffect(() => {
    if (mode !== "shutdown") return;
    const id = setTimeout(() => setReady(true), 2600);
    return () => clearTimeout(id);
  }, [mode]);
  const wake = () => {
    if (!ready) return;
    sound.unlock();
    onWake();
  };
  useLayer(() => wake());
  return (
    <div className={`screen off off-${mode} ${ready ? "is-ready" : ""}`} onClick={wake}>
      {mode === "shutdown" && !ready && (
        <div className="shutdown">
          <span className="spinner" />
          {t("shutdown")}
        </div>
      )}
      {mode === "rest" && (
        <div className="rest">
          <span className="rest-led" />
          <span>{t("rest.title")}</span>
        </div>
      )}
      {mode !== "rest" && ready && (
        <div className="off-msg">
          <span className="off-led" />
          <strong>{t("off.title")}</strong>
          <span>{t("off.hint")}</span>
        </div>
      )}
    </div>
  );
}

export function UserSelect({ onPick }: { onPick: (id: string) => void }) {
  const { t, x, users, nameOf, user, addUser, levelOf } = useConsole();
  const cards: { id: string; name: string; note: string; avatar?: string }[] = [
    ...users.map((u) => ({ id: u.id, name: nameOf(u), note: `${x("Kupa seviyesi", "Trophy level")} ${levelOf(u.id)}`, avatar: u.avatar })),
    { id: GUEST.id, name: t("users.guest"), note: t("users.guestNote"), avatar: GUEST.avatar },
    ...(users.length < MAX_USERS ? [{ id: "add", name: t("users.add"), note: t("users.addNote") }] : []),
  ];
  const grid = useGrid([cards.length], { r: 0, c: Math.max(0, users.findIndex((u) => u.id === user.id)) });
  const [leaving, setLeaving] = useState<string | null>(null);
  /** Adding a player: first the name, then the picture. */
  const [adding, setAdding] = useState<null | { name?: string }>(null);
  const pickUser = (id: string) => {
    if (leaving) return;
    if (id === "add") {
      sound.select();
      return setAdding({});
    }
    sound.login();
    setLeaving(id);
    setTimeout(() => onPick(id), 900);
  };
  useLayer((a: Action) => {
    if (grid.move(a)) return;
    if (a === "confirm") pickUser(cards[grid.pos.c].id);
  }, !adding);
  return (
    <div className={`screen users ${leaving ? "is-leaving" : ""}`}>
      <Dust />
      <div className="users-head">
        <span>{t("users.welcome")}</span>
        <h1>{t("users.title")}</h1>
      </div>
      <div className="users-row">
        {cards.map((u, i) => (
          <button key={u.id} className={`user ${leaving === u.id ? "is-picked" : ""}`} {...navProps(grid.pos, 0, i, grid.focus, () => pickUser(u.id))}>
            {u.avatar ? (
              <Avatar id={u.avatar} size="xl" />
            ) : (
              <span className="avatar avatar-xl avatar-add">
                <Icon name="plus" />
              </span>
            )}
            <strong>{u.name}</strong>
            <small>{u.note}</small>
          </button>
        ))}
      </div>
      <Hints back={false} cc={false} />
      {adding && !adding.name && <TextPrompt title={x("Adın ne olsun?", "What should we call you?")} max={16} onDone={(name) => setAdding({ name })} onClose={() => setAdding(null)} />}
      {adding?.name && (
        <AvatarPicker
          onClose={() => setAdding(null)}
          onPick={(avatar) => {
            const u = addUser(adding.name!, avatar);
            setAdding(null);
            pickUser(u.id);
          }}
        />
      )}
    </div>
  );
}
