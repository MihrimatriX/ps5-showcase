"use client";
/** The Media tab's apps: the capture gallery, the music player and the trailers. */
import { useEffect, useRef, useState } from "react";
import { useCaptures, type Capture } from "@/lib/captures";
import { useConsole, useNowPlaying } from "@/lib/console";
import { pick } from "@/lib/i18n";
import { useLayer } from "@/lib/input";
import { navProps, useColumns, useGrid, useScrollToFocus, useTabFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound, tracks } from "@/lib/sound";
import { catalogs } from "@/lib/store";
import { CoverArt } from "../CoverArt";
import { ConfirmDialog, Picker, type Option } from "../Dialogs";
import { Icon } from "../Icons";
import { PageShell, PageTabs, usePageInput } from "../PageShell";
import { AmbientBg, Hints, Switch, fileSize } from "../ui";

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ------------------------------------------------------------------ gallery */

const FILTERS = ["all", "image", "video"] as const;

export function GalleryPage({ go }: { go: Go }) {
  const { t, x, lang, user } = useConsole();
  const store = useCaptures();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [open, setOpen] = useState<string | null>(null);
  const mine = store.list.filter((c) => c.user === user.id);
  const list = mine.filter((c) => filter === "all" || c.kind === filter);
  const cols = useColumns([[560, 2], [1000, 3]], 4);
  const rows = Math.ceil(list.length / cols);
  const grid = useGrid([FILTERS.length, ...Array.from({ length: rows }, (_, r) => Math.min(cols, list.length - r * cols))]);
  const name = { all: t("library.all"), image: x("Ekran görüntüleri", "Screenshots"), video: x("Video klipler", "Video clips") };
  const tabs = FILTERS.map((id) => ({ id, label: name[id] }));
  useScrollToFocus(scrollRef, grid.pos);
  useTabFocus(grid.pos, tabs, setFilter);
  const activate = ({ r, c }: Pos) => {
    sound.select();
    if (r === 0) setFilter(FILTERS[c]);
    else setOpen(list[(r - 1) * cols + c]?.id ?? null);
  };
  usePageInput(grid, go, activate, !open);
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  return (
    <PageShell
      className="captures"
      scrollRef={scrollRef}
      overlay={open && <Viewer list={list} id={open} setId={setOpen} />}
      go={go}
      bg={<AmbientBg />}
      icon="camera-solid"
      title={t("gallery")}
      tabs={<PageTabs tabs={tabs} tab={filter} nav={(i) => np(0, i)} />}
    >
      {list.length > 0 && (
        <div className="lib-bar">
          <span>
            {name[filter]}: {list.length}
          </span>
        </div>
      )}
      {list.length === 0 && (
        <div className="empty-state">
          <Icon name="camera" />
          <strong>{x("Henüz bir şey yakalamadın", "No captures yet")}</strong>
          <small className="muted">{x("Oluştur düğmesine (klavyede C) basıp ekran görüntüsü al. Lumen Rush oynarken video da kaydedebilirsin.", "Press the Create button (C on a keyboard) to take a screenshot. In Lumen Rush you can record video too.")}</small>
        </div>
      )}
      <section className="capture-grid" style={{ ["--cols" as string]: cols }}>
        {list.map((c, i) => (
          <button key={c.id} className="capture" {...np(1 + Math.floor(i / cols), i % cols)}>
            <span className="capture-art">
              {c.kind === "image" ? <img src={store.url(c)} alt="" draggable={false} /> : <video src={store.url(c)} muted playsInline preload="metadata" />}
              {c.kind === "video" && (
                <span className="capture-length">
                  <Icon name="play" />
                  {time(c.secs ?? 0)}
                </span>
              )}
            </span>
            <strong>{c.title}</strong>
            <small className="muted">{new Date(c.at).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</small>
          </button>
        ))}
      </section>
    </PageShell>
  );
}

function Viewer({ list, id, setId }: { list: Capture[]; id: string; setId: (id: string | null) => void }) {
  const { t, x, lang } = useConsole();
  const store = useCaptures();
  const i = Math.max(0, list.findIndex((c) => c.id === id));
  const c = list[i];
  const video = useRef<HTMLVideoElement>(null);
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState(false);
  const close = () => (sound.back(), setId(null));
  const turn = (d: number) => list[i + d] && (sound.move(), setId(list[i + d].id));

  const file = () => {
    const ext = c.kind === "image" ? "jpg" : c.blob.type.includes("mp4") ? "mp4" : "webm";
    return new File([c.blob], `${c.title} ${c.at.slice(0, 19).replace(/[T:]/g, "-")}.${ext}`, { type: c.blob.type });
  };
  const [canShare] = useState(() => {
    try {
      return !!navigator.canShare?.({ files: [file()] });
    } catch {
      return false;
    }
  });
  const actions: Option[] = [
    { value: "save", label: x("Bu cihaza kaydet", "Save to this device"), icon: "download" },
    ...(canShare ? [{ value: "share", label: x("Paylaş", "Share"), icon: "share" }] : []),
    { value: "delete", label: t("delete"), icon: "trash", danger: true },
  ];
  const act = (v: string | number) => {
    setMenu(false);
    if (v === "delete") return setAsk(true);
    // A cancelled share sheet rejects; there is nothing to do about it.
    if (v === "share") return void navigator.share({ files: [file()], title: c.title }).catch(() => {});
    const a = document.createElement("a");
    a.href = store.url(c);
    a.download = file().name;
    a.click();
  };
  useLayer(
    (a) => {
      if (a === "left") turn(-1);
      else if (a === "right") turn(1);
      else if (a === "back" || a === "home") close();
      else if (a === "options") (sound.select(), setMenu(true));
      else if (a === "confirm") {
        const v = video.current;
        if (!v) return sound.select(), setMenu(true);
        if (v.paused) void v.play();
        else v.pause();
      }
    },
    !menu && !ask,
    { options: true },
  );

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={c.title}>
      {c.kind === "image" ? <img src={store.url(c)} alt={c.title} draggable={false} /> : <video key={c.id} ref={video} src={store.url(c)} autoPlay controls playsInline />}
      <div className="viewer-bar">
        <button className="btn-round" onClick={close} aria-label={t("hint.back")}>
          <Icon name="chevronLeft" />
        </button>
        <span>
          <strong>{c.title}</strong>
          <small className="muted">
            {i + 1} / {list.length} · {fileSize(c.blob.size / 1e9, lang)}
          </small>
        </span>
        <button className="btn-round" onClick={() => turn(-1)} disabled={!i} aria-label={x("Önceki", "Previous")}>
          <Icon name="prev" />
        </button>
        <button className="btn-round" onClick={() => turn(1)} disabled={i === list.length - 1} aria-label={x("Sonraki", "Next")}>
          <Icon name="next" />
        </button>
        <button className="btn-round" onClick={() => (sound.select(), setMenu(true))} aria-label={t("options")}>
          <Icon name="dots" />
        </button>
      </div>
      <Hints options={t("options")} cc={false} />
      {menu && <Picker title={c.title} options={actions} onPick={act} onClose={() => setMenu(false)} />}
      {ask && (
        <ConfirmDialog
          text={x("Bu yakalama kalıcı olarak silinsin mi?", "Delete this capture for good?")}
          yes={t("delete")}
          onNo={() => setAsk(false)}
          onYes={() => {
            setAsk(false);
            setId((list[i + 1] ?? list[i - 1])?.id ?? null);
            void store.remove([c.id]);
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ music */

export function MusicPage({ go }: { go: Go }) {
  const { t, x, lang, setPref, gameThemes, award, find } = useConsole();
  const playing = useNowPlaying();
  const scrollRef = useRef<HTMLDivElement>(null);
  const themes = catalogs.games.filter((p) => p.owned !== false);
  const theme = playing.theme ? find(playing.theme) : undefined;
  const name = theme ? theme.title : pick(lang, tracks[playing.track].name);

  const start = () => {
    award("listener");
    if (!playing.on) setPref("music", true);
  };
  const toggle = () => (playing.on ? setPref("music", false) : start());
  const skip = (d: 1 | -1) => {
    sound.nextTrack(d);
    start();
  };
  const controls = [
    { icon: "prev", label: x("Önceki", "Previous"), run: () => skip(-1) },
    { icon: playing.on ? "pause" : "play", label: playing.on ? x("Duraklat", "Pause") : x("Çal", "Play"), run: toggle },
    { icon: "next", label: x("Sonraki", "Next"), run: () => skip(1) },
  ];
  const grid = useGrid([controls.length, ...tracks.map(() => 1), 1, themes.length], { r: 0, c: 1 });
  const TOGGLE = tracks.length + 1;
  const THEMES = TOGGLE + 1;
  useScrollToFocus(scrollRef, grid.pos);
  const activate = ({ r, c }: Pos) => {
    if (r === 0) return controls[c].run();
    sound.select();
    if (r === TOGGLE) return setPref("gameThemes", !gameThemes);
    if (r === THEMES) sound.setTheme(themes[c].id);
    else sound.setTrack(r - 1);
    start();
  };
  usePageInput(grid, go, activate);
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  return (
    <PageShell className="music" scrollRef={scrollRef} go={go} bg={<AmbientBg />} icon="music-solid" title={t("music")}>
      <section className="player">
        <Visualizer on={playing.on} />
        <div className="player-info">
          <small>{theme ? x("Oyun teması", "Game theme") : x("Sistem müziği", "System music")}</small>
          <strong>{name}</strong>
          <div className="player-controls">
            {controls.map((b, i) => (
              <button key={b.icon} className={`btn-round ${i === 1 ? "is-main" : ""}`} aria-label={b.label} {...np(0, i)}>
                <Icon name={b.icon} />
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="page-section">
        <h2>{x("Parçalar", "Tracks")}</h2>
        <div className="track-list">
          {tracks.map((tr, i) => {
            const now = !playing.theme && playing.track === i;
            return (
              <button key={tr.name.en} className={`track ${now ? "is-now" : ""} ${now && playing.on ? "is-playing" : ""}`} {...np(i + 1, 0)}>
                <span className="track-num">{now ? <Equalizer /> : i + 1}</span>
                <strong>{pick(lang, tr.name)}</strong>
                <small className="muted">{x("Kesintisiz", "Endless")}</small>
              </button>
            );
          })}
          <button className="track track-toggle" {...np(TOGGLE, 0)}>
            <Icon name="gamepad" />
            <strong>{x("Seçili oyunun temasını çal", "Play the selected game's theme")}</strong>
            <Switch on={gameThemes} />
          </button>
        </div>
      </section>
      <section className="page-section">
        <h2>{x("Oyun temaları", "Game themes")}</h2>
        <div className="row-scroll" data-row-scroll>
          {themes.map((p, i) => (
            <button key={p.id} className={`store-item ${playing.theme === p.id ? "is-now" : ""}`} {...np(THEMES, i)}>
              <span className="lib-art">
                <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
                {playing.theme === p.id && playing.on && (
                  <span className="lib-badge is-playing">
                    <Equalizer />
                  </span>
                )}
              </span>
              <span className="store-name">{p.title}</span>
            </button>
          ))}
        </div>
      </section>
    </PageShell>
  );
}

const Equalizer = () => (
  <span className="eq" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
  </span>
);

/** Bars around a circle that follow what's really playing. */
function Visualizer({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const px = Math.min(window.devicePixelRatio || 1, 2);
    const size = cv.clientWidth;
    cv.width = cv.height = size * px;
    c.scale(px, px);
    const css = getComputedStyle(document.documentElement);
    const light = css.getPropertyValue("--light");
    const colors = [`rgb(${light})`, `rgba(${light}, 0.55)`];
    const levels = new Uint8Array(128);
    const N = 72;
    const bars = new Float32Array(N);
    const still = document.documentElement.dataset.motion === "reduced";
    let raf = 0;
    const frame = (now: number) => {
      const live = on && !still && sound.levels(levels);
      c.clearRect(0, 0, size, size);
      c.lineCap = "round";
      c.lineWidth = Math.max(2, size * 0.012);
      let moving = false;
      for (let i = 0; i < N; i++) {
        // The low half holds almost all of a slow pad, so mirror it: the ring moves on both sides.
        const band = 1 + Math.floor((Math.min(i, N - i) / (N / 2)) * 26);
        const to = live ? Math.min(1, (levels[band] / 255) * 1.15 + 0.04 * Math.sin(now / 500 + i)) : 0;
        bars[i] += (to - bars[i]) * 0.14;
        if (bars[i] > 0.004) moving = true;
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        const r = size * 0.29;
        const len = size * (0.012 + Math.max(0, bars[i]) * 0.17);
        c.strokeStyle = colors[i % 2];
        c.beginPath();
        c.moveTo(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r);
        c.lineTo(size / 2 + Math.cos(a) * (r + len), size / 2 + Math.sin(a) * (r + len));
        c.stroke();
      }
      // Paused and settled: nothing left to animate.
      if ((on && !still) || moving) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return (
    <span className="visualizer">
      <canvas ref={ref} aria-hidden="true" />
      <Icon name="music" />
    </span>
  );
}

/* ------------------------------------------------------------------ trailers */

export function TrailersPage({ go }: { go: Go }) {
  const { t } = useConsole();
  const scrollRef = useRef<HTMLDivElement>(null);
  const shelves = (["games", "movies"] as const).map((shelf) => ({ shelf, list: catalogs[shelf].filter((p) => p.trailer) })).filter((s) => s.list.length);
  const cols = useColumns([[560, 1], [1000, 2]], 4);
  // One navigation row per line of tiles, shelf after shelf.
  const lines = shelves.flatMap((s) => Array.from({ length: Math.ceil(s.list.length / cols) }, (_, r) => s.list.slice(r * cols, (r + 1) * cols)));
  const grid = useGrid(lines.map((l) => l.length));
  useScrollToFocus(scrollRef, grid.pos);
  const activate = ({ r, c }: Pos) => {
    const p = lines[r]?.[c];
    if (p) go({ to: "video", id: p.trailer!, title: p.title });
  };
  usePageInput(grid, go, activate);
  let line = 0;
  return (
    <PageShell className="trailers" scrollRef={scrollRef} go={go} bg={<AmbientBg />} icon="film-solid" title={t("trailers")}>
      {shelves.map(({ shelf, list }) => {
        const from = line;
        line += Math.ceil(list.length / cols);
        return (
          <section key={shelf} className="page-section">
            <h2>{t(`tab.${shelf}`)}: {list.length}</h2>
            <div className="capture-grid" style={{ ["--cols" as string]: cols }}>
              {list.map((p, i) => {
                const r = from + Math.floor(i / cols);
                const c = i % cols;
                return (
                  <button key={p.id} className="capture" {...navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }))}>
                    <span className="capture-art">
                      <CoverArt src={p.screenshots?.[0] ?? p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
                      <span className="capture-play">
                        <Icon name="play" />
                      </span>
                    </span>
                    <strong>{p.title}</strong>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </PageShell>
  );
}
