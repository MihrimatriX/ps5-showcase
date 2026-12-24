"use client";
/**
 * A running game. It stays mounted while it's suspended, so going home and back continues where it was.
 * Lumen Rush really runs; the games from the catalog get their title screen and a tour of their screenshots.
 */
import { useEffect, useRef, useState } from "react";
import { art } from "@/content/art";
import { captures } from "@/lib/captures";
import { useConsole } from "@/lib/console";
import { pick } from "@/lib/i18n";
import { useLayer } from "@/lib/input";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Project } from "@/lib/types";
import { SLIDE } from "../activities";
import { CoverArt } from "../CoverArt";
import { LumenRush } from "../games/LumenRush";
import { Icon } from "../Icons";
import { Hints, Wordmark } from "../ui";

/** Playtime is written this often, so a closed tab loses at most this much. */
const SAVE_EVERY = 20;

export function Session({ project: p, tour, shown, active, go }: { project: Project; /** Goes up each time looking around is asked for. */ tour: number; /** On screen, maybe under an overlay. */ shown: boolean; /** On screen and taking input. */ active: boolean; go: Go }) {
  const { addPlaytime } = useConsole();
  const save = useRef(addPlaytime);
  save.current = addPlaytime;

  // Time counts only while the game is really in front.
  useEffect(() => {
    if (!active) return;
    let from = Date.now();
    const flush = () => {
      const secs = Math.round((Date.now() - from) / 1000);
      from = Date.now();
      if (secs > 0) save.current(p.id, secs);
    };
    const timer = setInterval(() => (document.hidden ? (from = Date.now()) : flush()), SAVE_EVERY * 1000);
    const onHide = () => (document.hidden ? flush() : (from = Date.now()));
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      if (!document.hidden) flush();
    };
  }, [active, p.id]);

  return (
    <div className={`session ${shown ? "" : "is-away"}`} aria-hidden={!shown}>
      {p.builtin ? <LumenRush active={active} go={go} /> : <TitleScreen project={p} asked={tour} active={active} shown={shown} go={go} />}
    </div>
  );
}

function TitleScreen({ project: p, asked, active, shown, go }: { project: Project; asked: number; active: boolean; shown: boolean; go: Go }) {
  const { t, x, lang, reducedMotion, award } = useConsole();
  const slides = [p.hero, ...(p.screenshots ?? [])].filter((s): s is string => !!s);
  const [slide, setSlide] = useState(0);
  const [idx, setIdx] = useState(0);
  /** Pictures only, without the menu. */
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (asked) setTour(true);
  }, [asked]);
  const turn = (d: number) => setSlide((n) => (n + d + slides.length) % slides.length);
  // Looking around until every picture has been on screen is worth a trophy.
  const seen = useRef(new Set<number>());
  useEffect(() => {
    if (!tour || !active) return;
    seen.current.add(slide);
    if (seen.current.size === slides.length) award(`${p.id}:tour`);
  }, [tour, active, slide, slides.length, award, p.id]);

  useEffect(() => {
    if (!active || slides.length < 2 || (reducedMotion && !tour)) return;
    const id = setTimeout(() => turn(1), SLIDE * 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, slide, slides.length, reducedMotion, tour]);

  // A screenshot of a game is the picture on screen with its title.
  const src = slides[slide];
  useEffect(() => {
    if (!shown) return;
    captures.source = { title: p.title, frame: () => still(p, src) };
    return () => {
      captures.source = null;
    };
  }, [shown, p, src]);

  const menu = [
    ...(slides.length > 1 ? [{ label: x("Dünyasını gez", "Look around"), run: () => setTour(true) }] : []),
    ...(p.trailer ? [{ label: x("Fragmanı izle", "Watch the trailer"), run: () => go({ to: "video", id: p.trailer!, title: p.title }) }] : []),
    { label: x("Oyun sayfası", "Game page"), run: () => go({ to: "game", project: p }) },
    { label: t("closeGame"), run: () => go({ to: "close-game" }) },
  ];
  useLayer((a) => {
    if (a === "home") return go({ to: "cc" });
    if (tour) {
      if (a === "left" || a === "right") (sound.move(), turn(a === "left" ? -1 : 1));
      else if (a === "back" || a === "confirm") (sound.back(), setTour(false));
      return;
    }
    if ((a === "up" || a === "left") && idx > 0) (sound.move(), setIdx(idx - 1));
    else if ((a === "down" || a === "right") && idx < menu.length - 1) (sound.move(), setIdx(idx + 1));
    else if (a === "confirm") (sound.select(), menu[idx].run());
    else if (a === "back") go({ to: "home" });
  }, active);

  return (
    <div className={`title-screen ${tour ? "is-tour" : ""}`} onClick={() => tour && (sound.back(), setTour(false))}>
      <CoverArt key={src ?? "art"} src={src} seed={p.id} motif={p.motif} palette={p.palette} className="title-art" animated />
      {!tour && (
        <>
          <div className="title-shade" />
          <div className="title-body">
            <Wordmark p={p} className="title-logo" />
            <p>{pick(lang, p.genre)}</p>
            <div className="title-menu">
              {menu.map((m, i) => (
                <button key={m.label} className={i === idx ? "is-focus" : ""} onMouseEnter={() => setIdx(i)} onClick={(e) => (e.stopPropagation(), sound.select(), m.run())}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <small className="title-note">
            <Icon name="info" />
            {x("Oyunun kendisi bu konsolda çalışmaz; IGDB'deki görüntülerini gezersin. Gerçekten oynamak için: Lumen Rush.", "The game itself doesn't run on this console; you can look through its IGDB pictures. To really play: Lumen Rush.")}
          </small>
        </>
      )}
      {tour && (
        <div className="title-dots">
          {slides.map((s, i) => (
            <span key={s} className={i === slide ? "is-on" : ""} />
          ))}
        </div>
      )}
      {!tour && <Hints extra={x("Ana ekran", "Home")} />}
    </div>
  );
}

/** Draw the picture and the title into a 1080p canvas. Without the picture (offline) it's the game's colors. */
async function still(p: Project, src?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const c = canvas.getContext("2d")!;
  const bg = c.createLinearGradient(0, 0, 1920, 1080);
  p.palette.forEach((color, i) => bg.addColorStop(i / 2, color));
  c.fillStyle = bg;
  c.fillRect(0, 0, 1920, 1080);
  if (src) {
    // CORS is needed to read the canvas back; the copy already in the cache may have been loaded without it.
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = `${src}${src.includes("?") ? "&" : "?"}capture`;
    try {
      await img.decode();
      const s = Math.max(1920 / img.width, 1080 / img.height);
      // Framed like on screen: the subject of a wide picture stays in view.
      const w = img.width * s;
      const at = src === p.hero ? art[p.id]?.at : undefined;
      const left = at ? Math.min(0, Math.max(1920 - w, 1920 * 0.64 - at * w)) : (1920 - w) / 2;
      c.drawImage(img, left, (1080 - img.height * s) / 2, w, img.height * s);
    } catch {
      /* keep the gradient */
    }
  }
  c.fillStyle = "rgba(0,0,0,0.45)";
  c.fillRect(0, 960, 1920, 120);
  c.fillStyle = "#fff";
  c.font = '600 44px "Noto Sans", sans-serif';
  c.fillText(p.title, 60, 1036);
  return canvas;
}
