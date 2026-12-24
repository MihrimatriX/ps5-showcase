"use client";
/** A game's or a movie's own page: what the home screen's hero says, then cards, details, trophies and pictures. */
import { useRef, useState, type ReactNode } from "react";
import { isInstalled, useConsole } from "@/lib/console";
import { gameSize, useDisk } from "@/lib/disk";
import { tagName } from "@/lib/genres";
import { forMovie, pick, type Key } from "@/lib/i18n";
import { rumble, useLayer } from "@/lib/input";
import { navProps, useGrid, useScrollToFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Project } from "@/lib/types";
import { useActivities } from "../activities";
import { CoverArt } from "../CoverArt";
import { ConfirmDialog, Picker, type Option } from "../Dialogs";
import { Leaderboard } from "../games/Leaderboard";
import { Icon } from "../Icons";
import { PageShell, usePageInput } from "../PageShell";
import { InstallBar, StatusChip, Trailer, TrophyProgress, Wordmark, fileSize, formatPrice, playtime } from "../ui";
import { TrophyCard } from "./Trophies";

type HubButton = { label: string; icon: string; run: () => void };

export function GameHub({ project: p, shot, go }: { project: Project; /** Open this screenshot. */ shot?: number; go: Go }) {
  const { t, x, lang, owns, running, progress, install, toggleWish, eraseSave } = useConsole();
  const disk = useDisk();
  const movie = p.kind === "movie";
  // A movie's page is the same hub with movie wording (Director, Cast, Open on TMDB).
  const tm = (k: Key) => t(forMovie(k, movie));
  const scrollRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<number | null>(shot ?? null);
  const activities = useActivities(p);
  const [checkout, setCheckout] = useState(false);
  const [options, setOptions] = useState(false);
  const [confirm, setConfirm] = useState<null | "delete" | "erase">(null);

  const owned = owns(p);
  const wished = progress.wishlist.includes(p.id);
  const isRunning = running?.id === p.id;
  const state = isInstalled(p) ? "installed" : disk.state(p.id);
  const played = progress.seconds[p.id];

  // The first button is what you'd most likely do next: buy, download, play. For movies you own it's the trailer.
  const buttons: HubButton[] = [];
  if (!owned && p.price) {
    buttons.push({ label: `${t(p.status === "dev" ? "store.preorder" : "store.buy")} · ${formatPrice(p.price, lang)}`, icon: "bag", run: () => setCheckout(true) });
    buttons.push({ label: wished ? x("İstek listende", "On your wishlist") : x("İstek listesine ekle", "Add to wishlist"), icon: wished ? "heart-full" : "heart", run: () => toggleWish(p) });
  } else if (!movie && p.status !== "dev") {
    if (state === "installed") buttons.push({ label: isRunning ? t("resume") : t("play"), icon: "play", run: () => go({ to: "play", project: p }) });
    else if (state === "none") buttons.push({ label: `${x("İndir", "Download")} · ${fileSize(gameSize(p), lang)}`, icon: "download", run: () => void install(p) });
    else buttons.push({ label: state === "paused" ? x("İndirmeyi sürdür", "Resume download") : x("Duraklat", "Pause"), icon: state === "paused" ? "download" : "pause", run: () => disk.setPaused(p.id, state !== "paused") });
  }
  // The trailer plays in the console; only titles without a YouTube id fall back to the link.
  if (p.links.demo) buttons.push({ label: t("demo"), icon: "video", run: () => go(p.trailer ? { to: "video", id: p.trailer, title: p.title } : { to: "link", url: p.links.demo!, title: p.title }) });
  if (p.links.repo) buttons.push({ label: tm("source"), icon: "external", run: () => go({ to: "link", url: p.links.repo!, title: p.title }) });

  const menu: Option[] = [];
  if (isRunning) menu.push({ label: t("closeGame"), value: "close", icon: "stop" });
  if (played || progress.scores[p.id]) menu.push({ label: x("Kayıtlı veriyi sil", "Delete saved data"), value: "erase", icon: "save", danger: true });
  if (owned && !movie && !p.builtin && state !== "none") menu.push({ label: state === "installed" ? t("delete") : x("İndirmeyi iptal et", "Cancel download"), value: "delete", icon: "trash", danger: true });
  if (menu.length) buttons.push({ label: t("options"), icon: "dots", run: () => setOptions(true) });

  const shots = p.screenshots ?? [];
  const ACTIVITIES = 1;
  const TROPHIES = 3;
  const GALLERY = 4;
  const grid = useGrid([buttons.length, activities.length, 1, p.trophies.length, shots.length]);
  useScrollToFocus(scrollRef, grid.pos);

  const activate = (pos: Pos) => {
    if (pos.r === 0) {
      sound.select();
      buttons[Math.min(pos.c, buttons.length - 1)]?.run();
    } else if (pos.r === ACTIVITIES) {
      const a = activities[pos.c];
      if (!a.nav) return;
      sound.select();
      if (a.key === "shots") setLightbox(0);
      else go(a.nav);
    } else if (pos.r === TROPHIES) {
      sound.select();
      go({ to: "trophies", set: p.id });
    } else if (pos.r === GALLERY) {
      sound.select();
      setLightbox(pos.c);
    }
  };
  usePageInput(grid, go, activate, lightbox === null && !checkout && !options && !confirm, (a) => {
    if (a !== "options" || !menu.length) return false;
    sound.select();
    setOptions(true);
    return true;
  });
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  const overlay = (
    <>
      {lightbox !== null && (
        <Lightbox count={shots.length} index={lightbox} setIndex={setLightbox} onClose={() => setLightbox(null)}>
          <CoverArt src={shots[lightbox]} seed={p.id} motif={p.motif} palette={p.palette} />
        </Lightbox>
      )}
      {checkout && <Checkout project={p} onClose={() => setCheckout(false)} />}
      {options && (
        <Picker
          title={p.title}
          options={menu}
          onClose={() => setOptions(false)}
          onPick={(v) => {
            setOptions(false);
            if (v === "close") go({ to: "close-game" });
            else setConfirm(v as "delete" | "erase");
          }}
        />
      )}
      {confirm && (
        <ConfirmDialog
          text={
            confirm === "delete"
              ? x(`${p.title} konsoldan silinsin mi? Kütüphanende kalır, istediğin zaman yeniden indirebilirsin.`, `Delete ${p.title} from the console? It stays in your library and you can download it again any time.`)
              : x(`${p.title} için oynama süren ve rekorun silinsin mi? Kupaların kalır.`, `Delete your playtime and high score for ${p.title}? Your trophies stay.`)
          }
          yes={t("delete")}
          onNo={() => setConfirm(null)}
          onYes={() => {
            if (confirm === "erase") eraseSave(p.id);
            else {
              if (isRunning) go({ to: "close-game" });
              disk.remove(p.id);
            }
            setConfirm(null);
            grid.setPos({ r: 0, c: 0 });
          }}
        />
      )}
    </>
  );

  return (
    <PageShell
      className="game"
      scrollRef={scrollRef}
      overlay={overlay}
      go={go}
      hint={menu.length ? t("options") : undefined}
      bg={
        <>
          <CoverArt src={p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} className="page-art" animated />
          <Trailer id={p.trailer} delay={1500} />
          <div className="page-shade" />
        </>
      }
    >
      <section className="game-hero">
        <Wordmark p={p} className="hero-mark" />
        <p className="hero-text">{pick(lang, p.tagline)}</p>
        <div className="hero-meta">
          <span>{pick(lang, p.genre)}</span>
          <span className="dot" />
          <span>{p.year}</span>
          {!!played && (
            <>
              <span className="dot" />
              <span>{playtime(played, lang)}</span>
            </>
          )}
          {isRunning ? <span className="badge badge-live">{t("running")}</span> : owned && !p.builtin ? <span className="badge">{p.status === "dev" ? x("Ön sipariş verildi", "Pre-ordered") : t("store.owned")}</span> : !p.builtin && <StatusChip status={p.status} />}
        </div>
        <div className="hero-actions">
          {buttons.map((b, i) => (
            <button key={b.icon} className={b.icon === "dots" ? "btn-round" : "btn-play"} aria-label={b.label} {...np(0, i)}>
              {b.icon === "dots" ? <Icon name="dots" /> : b.label}
            </button>
          ))}
        </div>
        {owned && <InstallBar id={p.id} />}
        {p.trophies.length > 0 && owned && (
          <div className="hero-side">
            <TrophyProgress p={p} />
          </div>
        )}
      </section>

      {activities.length > 0 && (
        <section className="page-section">
          <h2>{tm("activities")}</h2>
          <div className="row-scroll" data-row-scroll>
            {activities.map((a, i) => (
              <button key={a.key} className="activity" {...np(ACTIVITIES, i)}>
                <CoverArt src={p.screenshots?.[i]} seed={p.id} motif={p.motif} palette={p.palette} variant={i + 1} className="activity-art" />
                <span className="activity-body">
                  <small>{a.note}</small>
                  <strong>{a.title}</strong>
                </span>
                {a.done !== undefined && (
                  <span className="card-bar">
                    <span style={{ width: `${a.done}%` }} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="page-section">
        <h2>{t("about")}</h2>
        <div className="about" {...np(2, 0)}>
          <div>
            <p>{pick(lang, p.description)}</p>
            {p.builtin && <Leaderboard game={p.id} />}
          </div>
          <dl>
            <div>
              <dt>{tm("role")}</dt>
              <dd>{pick(lang, p.role)}</dd>
            </div>
            <div>
              <dt>{t("genre")}</dt>
              <dd>{pick(lang, p.genre)}</dd>
            </div>
            {movie || p.builtin ? (
              <div>
                <dt>{t("released")}</dt>
                <dd>{p.year}</dd>
              </div>
            ) : (
              p.features.map((f) => (
                <div key={f.title.en}>
                  <dt>{pick(lang, f.title)}</dt>
                  <dd>{pick(lang, f.body)}</dd>
                </div>
              ))
            )}
            {!movie && (
              <div>
                <dt>{x("Boyut", "Size")}</dt>
                <dd>{fileSize(gameSize(p), lang)}</dd>
              </div>
            )}
            {!!progress.scores[p.id] && (
              <div>
                <dt>{t("highscore")}</dt>
                <dd>{progress.scores[p.id].toLocaleString(lang)}</dd>
              </div>
            )}
            <div>
              <dt>{tm("tech")}</dt>
              <dd>{p.tech.map((q) => tagName(q, lang)).join(", ")}</dd>
            </div>
          </dl>
        </div>
      </section>

      {p.trophies.length > 0 && (
        <section className="page-section">
          <h2>{t("trophies")}</h2>
          <div className="row-scroll" data-row-scroll>
            {p.trophies.map((q, i) => (
              <TrophyCard key={q.id} trophy={q} nav={np(TROPHIES, i)} />
            ))}
          </div>
        </section>
      )}

      {shots.length > 0 && (
        <section className="page-section">
          <h2>{t("gallery.shots")}</h2>
          <div className="row-scroll" data-row-scroll>
            {shots.map((src, i) => (
              <button key={src} className="shot" {...np(GALLERY, i)}>
                <CoverArt src={src} seed={p.id} motif={p.motif} palette={p.palette} variant={i} />
              </button>
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}

/** Demo checkout: confirm, then the game joins the library. No payment details are ever asked for. */
function Checkout({ project: p, onClose }: { project: Project; onClose: () => void }) {
  const { t, lang, buy, owns } = useConsole();
  const done = owns(p);
  const [focus, setFocus] = useState(0);
  const confirm = () => {
    sound.select();
    rumble(160, 0.4, 0.2);
    buy(p);
  };
  useLayer((a) => {
    if (a === "back" || a === "home") (sound.back(), onClose());
    else if (done) a === "confirm" && (sound.select(), onClose());
    else if (a === "left" || a === "right") (sound.move(), setFocus((f) => 1 - f));
    else if (a === "confirm") focus === 0 ? confirm() : (sound.back(), onClose());
  });
  return (
    <div className="checkout" onClick={onClose}>
      <div className="checkout-card" role="dialog" aria-modal="true" aria-label={t("store.confirm")} onClick={(e) => e.stopPropagation()}>
        <span className="checkout-art">
          <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
        </span>
        <div className="checkout-body">
          <small className={done ? "checkout-done" : ""}>
            {done && <Icon name="check" />}
            {done ? t("store.done") : t("store.confirm")}
          </small>
          <strong>{p.title}</strong>
          <span className="muted">{pick(lang, p.genre)}</span>
          {!done && p.price && (
            <dl className="checkout-total">
              <dt>{t("store.total")}</dt>
              <dd>{formatPrice(p.price, lang)}</dd>
            </dl>
          )}
          <p className="checkout-note">{t("store.demo")}</p>
          <div className="checkout-buttons">
            {done ? (
              <button className="btn-play" data-focus onClick={onClose}>
                {t("store.ok")}
              </button>
            ) : (
              <>
                <button className="btn-play" data-focus={focus === 0 || undefined} onMouseEnter={() => setFocus(0)} onClick={confirm}>
                  <Icon name="bag" />
                  {t(p.status === "dev" ? "store.preorder" : "store.buy")}
                </button>
                <button className="btn-pill" data-focus={focus === 1 || undefined} onMouseEnter={() => setFocus(1)} onClick={onClose}>
                  {t("store.cancel")}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Lightbox({ count, index, setIndex, onClose, children }: { count: number; index: number; setIndex: (i: number) => void; onClose: () => void; children: ReactNode }) {
  useLayer((a) => {
    if (a === "left" && index > 0) (sound.move(), setIndex(index - 1));
    else if (a === "right" && index < count - 1) (sound.move(), setIndex(index + 1));
    else if (a === "back" || a === "confirm" || a === "home") (sound.back(), onClose());
  });
  return (
    <div className="lightbox" onClick={onClose}>
      <div className="lightbox-frame">{children}</div>
      <div className="lightbox-dots">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={i === index ? "is-on" : ""} />
        ))}
      </div>
    </div>
  );
}
