"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { art } from "@/content/art";
import { findAvatar } from "@/content/avatars";
import { findFriend } from "@/content/friends";
import { setProgress } from "@/content/trophies";
import { useConsole, type Note } from "@/lib/console";
import { useDisk } from "@/lib/disk";
import { percent, pick } from "@/lib/i18n";
import { startThreads } from "@/lib/threads";
import type { Lang, Logo as LogoSpec, Project, Tier } from "@/lib/types";
import { CoverArt } from "./CoverArt";
import { Icon, TrophyIcon } from "./Icons";

export function Logo({ text, spec, className }: { text: string; spec: LogoSpec; className?: string }) {
  // --fit: longest word length, so tile logos can shrink until that word fits on one line.
  const style = { "--fit": Math.max(...text.split(/\s+/).map((w) => w.length)), "--len": text.length } as CSSProperties;
  if (spec.gradient) style.backgroundImage = `linear-gradient(100deg, ${spec.gradient[0]}, ${spec.gradient[1]})`;
  // Titles aren't Turkish: capitals must not turn "Witcher" into "WİTCHER".
  return (
    <div lang="en" className={`logo logo-${spec.font} ${spec.caps ? "logo-caps" : ""} ${spec.gradient ? "logo-grad" : ""} ${className ?? ""}`} style={style}>
      {text}
    </div>
  );
}

/** A title's own logo, or its name in type when there is none (or it doesn't load). */
export function Wordmark({ p, className }: { p: Project; className?: string }) {
  const [failed, setFailed] = useState(false);
  const a = art[p.id];
  const src = a?.logo ?? p.wordmark?.src;
  if (!src || failed) return <Logo text={p.title} spec={p.logo} className={`wordmark-type ${className ?? ""}`} />;
  const [ratio, left, top, width, height] = a?.mark ?? [p.wordmark?.ratio ?? 0, 0, 0, 1, 1];
  // Steam's logos float in the middle of an empty 16:9 picture: show only the lettering itself.
  return (
    <span className={`wordmark ${ratio ? "" : "is-loose"} ${a?.tone ? `tone-${a.tone}` : ""} ${className ?? ""}`} style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}>
      <img src={src} alt={p.title} draggable={false} onError={() => setFailed(true)} style={ratio ? { width: `${100 / width}%`, left: `${(-left / width) * 100}%`, top: `${(-top / height) * 100}%` } : undefined} />
    </span>
  );
}

/** How far along a title's trophies are: the small panel on the right of its art. */
export function TrophyProgress({ p }: { p: Project }) {
  const { x, lang, earned } = useConsole();
  const got = p.trophies.filter((q) => earned[q.id]);
  return (
    <dl className="tro-prog">
      {got.some((q) => q.tier === "platinum") ? <TrophyIcon tier="platinum" /> : <Icon name="trophy-solid" />}
      <div>
        <dt>{x("İlerleme", "Progress")}</dt>
        <dd>{percent(setProgress(p.trophies, earned), lang)}</dd>
      </div>
      <div>
        <dt>{x("Kazanılan", "Earned")}</dt>
        <dd>
          {got.length}/{p.trophies.length}
        </dd>
      </div>
    </dl>
  );
}

export function Clock() {
  const { clock24, lang } = useConsole();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span className="clock" />;
  return <span className="clock">{now.toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-US", { hour: clock24 ? "2-digit" : "numeric", minute: "2-digit", hour12: !clock24 })}</span>;
}

/** A store price, e.g. "$69.99" / "69,99 $". */
export function formatPrice(usd: number, lang: "tr" | "en") {
  return usd.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", { style: "currency", currency: "USD" });
}

/** "3 min ago" style label for notification times. */
export function timeAgo(iso: string, lang: "tr" | "en") {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (s < 60) return rtf.format(0, "second");
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
}

/** Pill-shaped on/off switch, like the console's settings toggles. */
export function Switch({ on }: { on: boolean }) {
  return (
    <span className={`switch ${on ? "is-on" : ""}`} aria-hidden="true">
      <span />
    </span>
  );
}

/** Face-button glyphs drawn as plain geometry. */
export function Glyph({ kind }: { kind: "cross" | "circle" | "home" | "options" }) {
  return (
    <span className={`glyph glyph-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 20 20">
        {kind === "cross" && <path d="M6 6l8 8M14 6l-8 8" />}
        {kind === "circle" && <circle cx="10" cy="10" r="4.6" />}
        {kind === "options" && <path d="M6 7h8M6 10h8M6 13h8" />}
        {kind === "home" && <path d="M5 10.5 10 6l5 4.5M7 9.3V14h6V9.3" />}
      </svg>
    </span>
  );
}

export function Hints({ back = true, select = true, cc = true, extra, options }: { back?: boolean; select?: boolean; cc?: boolean; extra?: string; options?: string }) {
  const { t } = useConsole();
  return (
    <div className="hints">
      {select && (
        <span>
          <Glyph kind="cross" />
          {t("hint.select")}
          <kbd>Enter</kbd>
        </span>
      )}
      {back && (
        <span>
          <Glyph kind="circle" />
          {extra ?? t("hint.back")}
          <kbd>Esc</kbd>
        </span>
      )}
      {options && (
        <span>
          <Glyph kind="options" />
          {options}
          <kbd>M</kbd>
        </span>
      )}
      {cc && (
        <span>
          <Glyph kind="home" />
          {t("hint.cc")}
          <kbd>P</kbd>
        </span>
      )}
    </div>
  );
}

export function StatusChip({ status }: { status: Project["status"] }) {
  const { t } = useConsole();
  return <span className={`badge badge-${status}`}>{t(`status.${status}`)}</span>;
}

export function ProgressRing({ value, size = "md", children }: { value: number; size?: "sm" | "md" | "lg"; children?: React.ReactNode }) {
  const { lang } = useConsole();
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <span className={`ring ring-${size}`}>
      <svg viewBox="0 0 40 40">
        <circle cx="20" cy="20" r={r} className="ring-track" />
        <circle cx="20" cy="20" r={r} className="ring-bar" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="ring-label">{children ?? percent(value, lang)}</span>
    </span>
  );
}

/** Cups by grade. Grades missing from `counts` aren't shown. */
export function TierCounts({ counts }: { counts: Partial<Record<Tier, number>> }) {
  return (
    <span className="tier-counts">
      {(["platinum", "gold", "silver", "bronze"] as Tier[]).filter((tier) => tier in counts).map((tier) => (
        <span key={tier} className="tier-count">
          <TrophyIcon tier={tier} />
          {counts[tier]}
        </span>
      ))}
    </span>
  );
}

/** A profile picture: a player's or a friend's (src/content/avatars.ts). */
export function Avatar({ id, size = "md", ring }: { id: string; size?: "sm" | "md" | "lg" | "xl"; ring?: boolean }) {
  const { icon, colors } = findAvatar(id);
  return (
    <span className={`avatar avatar-${size} ${ring ? "avatar-ring" : ""}`} style={{ background: `radial-gradient(circle at 30% 25%, ${colors[0]}, ${colors[1]} 55%, ${colors[2]})` }}>
      <Icon name={icon} />
    </span>
  );
}

/**
 * A game's trailer behind its key art, muted, once it has stayed selected for a moment (like the console's home screen).
 * Nothing loads with reduced motion, with the setting off, or on phone-sized screens (mobile data).
 */
export function Trailer({ id, delay = 2500 }: { id?: string; delay?: number }) {
  const { reducedMotion, trailers } = useConsole();
  const [on, setOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    setOn(false);
    setPlaying(false);
    if (!id || reducedMotion || !trailers || window.matchMedia("(max-width: 760px)").matches) return;
    const timer = setTimeout(() => setOn(true), delay);
    return () => clearTimeout(timer);
  }, [id, delay, reducedMotion, trailers]);

  // The player is only shown once YouTube reports the video actually playing: a slow, blocked or failed
  // video leaves the key art alone instead of covering it with a black frame and a spinner.
  useEffect(() => {
    if (!on) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      let msg: { event?: string; info?: unknown };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      const state = msg.event === "onStateChange" ? msg.info : msg.event === "infoDelivery" ? (msg.info as { playerState?: number } | null)?.playerState : undefined;
      // Shown only while playing: paused (Chrome pauses muted video in hidden tabs), ended or unstarted all fall
      // back to the key art. Buffering (3) keeps the current state so a short stall doesn't flicker.
      if (state === 1) setPlaying(true);
      else if (typeof state === "number" && state !== 3) setPlaying(false);
      if (msg.event === "onError") setOn(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [on]);

  if (!on || !id) return null;
  const origin = "https://www.youtube-nocookie.com";
  return (
    <div className={`trailer ${playing ? "is-ready" : ""}`} aria-hidden="true">
      <iframe
        ref={frame}
        src={`${origin}/embed/${id}?autoplay=1&mute=1&controls=0&start=4&playsinline=1&rel=0&modestbranding=1&disablekb=1&iv_load_policy=3&enablejsapi=1`}
        title=""
        tabIndex={-1}
        allow="autoplay; encrypted-media"
        // Subscribe to the player's state events (the embed's postMessage protocol).
        onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "trailer", channel: "widget" }), origin)}
      />
    </div>
  );
}

/** A cloth of tiny lights folding slowly over black (src/lib/threads.ts). The color comes from the theme. */
function Threads() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    return startThreads(ref.current!, () => getComputedStyle(root).getPropertyValue("--light"), root.dataset.motion === "reduced");
  }, []);
  return <canvas ref={ref} className="threads" aria-hidden="true" />;
}

/** Behind the system screens: black with the cloth of light, or (`light`) the warm light from above that Settings and Trophies have. */
export function AmbientBg({ light }: { light?: boolean }) {
  return (
    <div className={`ambient ${light ? "ambient-light" : ""}`} aria-hidden="true">
      {!light && <Threads />}
    </div>
  );
}

/** The picture on a notification: a trophy, a game's cover, a friend, or an icon for its kind. */
export function NoteArt({ note }: { note: Note }) {
  const { find } = useConsole();
  if (note.kind === "trophy" && note.tier) return <TrophyIcon tier={note.tier} />;
  if (note.kind === "message") return <Avatar id={findFriend(note.ref)?.avatar ?? "guest"} />;
  const p = note.ref ? find(note.ref) : undefined;
  if (p) return <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />;
  return <Icon name={{ capture: "camera", download: "download", system: "info", trophy: "trophy", message: "chat" }[note.kind]} />;
}

export function Toasts() {
  const { toasts, lang } = useConsole();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((n) => (
        <div key={n.key} className={`toast toast-${n.kind}`}>
          <span className={`toast-icon ${n.tier ? `tier-${n.tier}` : ""}`}>
            <NoteArt note={n} />
          </span>
          <span className="toast-text">
            <small>{pick(lang, n.kind === "message" ? n.title : n.body)}</small>
            <strong>{pick(lang, n.kind === "message" ? n.body : n.title)}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}

/** "2 h 5 min" from seconds; under a minute counts as one. */
export function playtime(seconds: number, lang: Lang) {
  const min = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(min / 60);
  const [H, M] = lang === "tr" ? ["sa", "dk"] : ["h", "min"];
  return h ? `${h} ${H} ${min % 60} ${M}` : `${min} ${M}`;
}

/** Install and file sizes: GB, MB or KB, whichever reads best. */
export function fileSize(gb: number, lang: Lang) {
  const [n, unit] = gb >= 1 ? [gb, "GB"] : gb >= 0.001 ? [gb * 1000, "MB"] : [gb * 1e6, "KB"];
  return `${n.toLocaleString(lang === "tr" ? "tr-TR" : "en-US", { maximumFractionDigits: unit === "GB" ? 1 : 0 })} ${unit}`;
}

/** Download progress and what it's doing, for a game that isn't fully installed. */
export function InstallBar({ id }: { id: string }) {
  const { x, lang } = useConsole();
  const d = useDisk();
  const state = d.state(id);
  if (state === "none" || state === "installed") return null;
  const label = { downloading: x(`İndiriliyor · ${d.eta(id)} sn`, `Downloading · ${d.eta(id)} s`), queued: x("Sırada", "Waiting"), paused: x("Duraklatıldı", "Paused") }[state];
  return (
    <span className={`install-bar is-${state}`}>
      <span className="level-bar">
        <span style={{ width: `${d.progress(id)}%` }} />
      </span>
      <small>
        {percent(Math.floor(d.progress(id)), lang)} · {label}
      </small>
    </span>
  );
}

/** Round button in the bottom centre that opens the control center; mainly for mouse and touch. */
export function HomeButton({ onClick }: { onClick: () => void }) {
  const { t } = useConsole();
  return (
    <button className="home-btn" onClick={onClick} aria-label={t("hint.cc")}>
      <span className="home-btn-mark">
        <Icon name="gamepad" />
      </span>
    </button>
  );
}

/** Feeds pointer position (-1..1) into CSS variables on the root for parallax. */
export function useParallax() {
  useEffect(() => {
    if (document.documentElement.dataset.motion === "reduced") return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      const s = document.documentElement.style;
      s.setProperty("--mx", x.toFixed(4));
      s.setProperty("--my", y.toFixed(4));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
}
