"use client";
/** The home screen: Games / Movies / Media tabs, the tile row, the hero area and the cards below it. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { consoleTrophies, countTiers } from "@/content/trophies";
import { useCaptures } from "@/lib/captures";
import { isInstalled, useConsole, useLibrary, useNowPlaying } from "@/lib/console";
import { useDisk } from "@/lib/disk";
import { forMovie, pick, type Key } from "@/lib/i18n";
import { useLayer, useSwipe, type Action } from "@/lib/input";
import type { Go, Nav } from "@/lib/routes";
import { sound, tracks } from "@/lib/sound";
import { catalogs, type Shelf } from "@/lib/store";
import { useColumns } from "@/lib/nav";
import type { Project, Trophy } from "@/lib/types";
import { useActivities } from "../activities";
import { CoverArt, warm } from "../CoverArt";
import { ConfirmDialog } from "../Dialogs";
import { Icon, TrophyIcon } from "../Icons";
import { AmbientBg, Avatar, Clock, InstallBar, Logo, TierCounts, Trailer, TrophyProgress, Wordmark, formatPrice } from "../ui";
import { LibCover } from "./Library";
import { TrophyCard } from "./Trophies";
import { HubArt, Welcome, useWidgets } from "./Welcome";

export type Tab = Shelf | "media";
/** Left to right in the top bar; L1 / R1 step through them. */
const TABS: Tab[] = ["games", "movies", "media"];
export type Zone = "top" | "tiles" | "actions" | "cards";
/** `row`: which of the rows under the hero the focus is in, or how far the library's covers are scrolled. */
export type HomeState = { tab: Tab; idx: Record<Tab, number>; zone: Zone; top: number; act: number; card: number; row: number };

/** The first game sits after the store and the welcome tile. A game that's started moves here. */
export const FIRST_GAME = 2;
export const initialHome: HomeState = { tab: "games", idx: { games: FIRST_GAME, movies: 1, media: 0 }, zone: "tiles", top: 0, act: 0, card: 0, row: 0 };

/** More than this many games on the home row are left to the library, like on the console. */
const HOME_GAMES = 14;

type App = "trophies" | "music" | "gallery" | "trailers";
export type Tile = { key: string } & ({ kind: "store"; shelf: Shelf; /** What the store shows off behind its tile. */ top?: Project } | { kind: "library"; shelf: Shelf } | { kind: "project"; p: Project } | { kind: App | "welcome" });

const sysIcon: Record<Exclude<Tile["kind"], "project" | "trophies">, string> = { store: "bag-solid", library: "library-solid", welcome: "shapes", music: "music-solid", gallery: "image", trailers: "video" };

/** Store titles worth showing first: not owned yet, best rated (catalog order) before upcoming. */
const storePicks = (owns: (p: Project) => boolean, shelf: Shelf) => catalogs[shelf].filter((p) => p.price && !owns(p));

/** A store tile when that store has anything for sale. */
const storeTile = (shelf: Shelf, owns: (p: Project) => boolean): Tile[] => (catalogs[shelf].some((p) => p.price) ? [{ kind: "store", key: `store-${shelf}`, shelf, top: storePicks(owns, shelf)[0] }] : []);

function useTiles(): Record<Tab, Tile[]> {
  const { owns } = useConsole();
  const library = useLibrary();
  const films = useLibrary("movies");
  const disk = useDisk();
  // Only what's on the disk (or on its way) gets a tile; the rest of the collection waits in the library.
  const onDisk = library.filter((p) => isInstalled(p) || disk.state(p.id) !== "none").slice(0, HOME_GAMES);
  const ids = onDisk.map((p) => p.id).join();
  return useMemo(
    () => ({
      games: [
        ...storeTile("games", owns),
        { kind: "welcome", key: "welcome" },
        ...onDisk.map((p) => ({ kind: "project" as const, key: `p-${p.id}`, p })),
        { kind: "trophies", key: "trophies" },
        { kind: "library", key: "library-games", shelf: "games" },
      ],
      movies: [...storeTile("movies", owns), ...films.slice(0, HOME_GAMES).map((p) => ({ kind: "project" as const, key: `p-${p.id}`, p })), { kind: "library", key: "library-movies", shelf: "movies" }],
      // Films come first in Media too: the movie store, and the player's own films once there are any.
      media: [
        ...storeTile("movies", owns),
        ...(films.length ? [{ kind: "library" as const, key: "library-movies", shelf: "movies" as const }] : []),
        { kind: "music", key: "music" },
        { kind: "gallery", key: "gallery" },
        { kind: "trailers", key: "trailers" },
      ],
    }),
    // `ids` stands for `onDisk`, which is a new array on every download tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ids, films, owns],
  );
}

function TileFace({ tile, running }: { tile: Tile; running: boolean }) {
  switch (tile.kind) {
    case "project":
      return (
        <>
          <CoverArt src={tile.p.cover} seed={tile.p.id} motif={tile.p.motif} palette={tile.p.palette} className="tile-art" />
          <Logo text={tile.p.title} spec={tile.p.logo} className="tile-logo" />
          {running && <span className="tile-running" />}
          <InstallBar id={tile.p.id} />
        </>
      );
    case "trophies":
      return (
        <span className="tile-sys">
          <TrophyIcon tier="gold" />
        </span>
      );
    default:
      return (
        <span className={`tile-sys sys-${tile.kind}`}>
          <Icon name={tile.kind === "library" && tile.shelf === "movies" ? "film-solid" : sysIcon[tile.kind]} />
        </span>
      );
  }
}

const tileLabel = (tile: Tile, t: (k: Key) => string) => (tile.kind === "project" ? tile.p.title : tile.kind === "store" || tile.kind === "library" ? t(forMovie(tile.kind, tile.shelf === "movies")) : t(tile.kind));

/** The title whose art fills the screen behind a tile. */
const artOf = (tile?: Tile) => (tile?.kind === "project" ? tile.p : tile?.kind === "store" ? tile.top : undefined);

/** Two stacked layers so the old background fades out under the new one, once the new picture has arrived. */
function HeroBg({ tile }: { tile: Tile }) {
  const [layers, setLayers] = useState<Tile[]>([tile]);
  useEffect(() => {
    let live = true;
    const show = () => live && setLayers((prev) => (prev[prev.length - 1]?.key === tile.key ? prev : [...prev.slice(-1), tile]));
    const p = artOf(tile);
    // On a slow line the old picture gives way after a while.
    const late = window.setTimeout(show, p ? 1500 : 0);
    if (p) void warm(p).then(show);
    return () => {
      live = false;
      clearTimeout(late);
    };
  }, [tile]);
  return (
    <div className="hero-bg" aria-hidden="true">
      {layers.map((l, i) => (
        <div key={l.key} className={`hero-layer ${i === layers.length - 1 ? "is-top" : ""}`}>
          <HeroArt tile={l} />
          {i === layers.length - 1 && l.kind === "project" && <Trailer id={l.p.trailer} />}
        </div>
      ))}
      <div className="hero-shade" />
    </div>
  );
}

function HeroArt({ tile }: { tile: Tile }) {
  const p = artOf(tile);
  if (p) return <CoverArt src={p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} className="hero-art" animated />;
  // Media apps fill the screen with their own colour.
  if (tile.kind === "music" || tile.kind === "gallery" || tile.kind === "trailers")
    return (
      <div className={`hero-app app-${tile.kind}`}>
        <Icon name={sysIcon[tile.kind]} />
      </div>
    );
  return tile.kind === "welcome" ? <HubArt /> : <AmbientBg />;
}

type Card = { key: string; title: string; body: string; nav: Nav; /** Drawn as a trophy card. */ trophy?: Trophy; done?: number; art?: { src?: string; seed: string; motif: Project["motif"]; palette: Project["palette"] } };
/** Cards side by side under a heading; `wide` ones are screenshots. */
type Row = { title: string; items: Card[]; wide?: boolean };
/** Covers per line under the library tile. */
const COLS = 5;
type MenuItem = { label: string; icon: string; danger?: boolean; run: () => void };

export function Home({ state, setState, go }: { state: HomeState; setState: (fn: (s: HomeState) => HomeState) => void; go: Go }) {
  const { t, x, lang, gameThemes, owns, earned, running, user, nameOf, install } = useConsole();
  const disk = useDisk();
  const gallery = useCaptures();
  const playing = useNowPlaying();
  const library = useLibrary();
  const films = useLibrary("movies");
  const tiles = useTiles()[state.tab];
  const idx = Math.min(state.idx[state.tab], tiles.length - 1);
  const tile = tiles[idx];
  const widgets = useWidgets();
  const hub = tile.kind === "welcome";
  // The library tile shows its covers right under the row. Phones have no room for that: there it opens the library.
  const phone = useColumns([[760, 1]], COLS) === 1;
  const covers = useMemo(() => (tile.kind !== "library" || phone ? [] : tile.shelf === "movies" ? films : library.filter((q) => isInstalled(q) || disk.state(q.id) !== "none")), [tile, phone, films, library, disk]);
  const shelf = covers.length > 0;
  const [menu, setMenu] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  // Warm the neighbours' key art so the hero crossfade never waits on the network.
  useEffect(() => {
    for (const n of [artOf(tiles[idx + 1]), artOf(tiles[idx - 1])]) if (n) void warm(n);
  }, [tiles, idx]);

  // The focused game's theme plays while its tile is selected (when music is on).
  const themeSeed = tile.kind === "project" && gameThemes ? tile.p.id : null;
  useEffect(() => {
    sound.setTheme(themeSeed);
  }, [themeSeed]);

  // Coming back from a game or page lands on the tile row, not halfway down the page.
  useEffect(() => {
    setState((s) => (s.zone === "cards" ? { ...s, zone: "tiles" } : s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ----- what the selected tile offers -----
  const p = tile.kind === "project" ? tile.p : null;
  const movie = p?.kind === "movie";
  const isRunning = !!p && running?.id === p.id;
  const dl = p && !isInstalled(p) ? disk.state(p.id) : null;

  /** The main button: play or resume a game, steer its download, or open whatever the tile stands for. */
  const primary: { label: string; run: () => void } = !p
    ? { label: t("open"), run: () => (tile.kind === "welcome" ? setZone("cards", { card: 0, row: 0 }) : open(tile.kind === "store" || tile.kind === "library" ? { to: tile.kind, shelf: tile.shelf } : { to: tile.kind as App })) }
    : movie
      ? { label: t("play.movie"), run: () => open({ to: "game", project: p }) }
      : dl === "downloading" || dl === "queued"
        ? { label: x("Duraklat", "Pause"), run: () => (sound.select(), disk.setPaused(p.id, true)) }
        : dl === "paused"
          ? { label: x("Sürdür", "Resume download"), run: () => (sound.select(), disk.setPaused(p.id, false)) }
          : dl === "none"
            ? { label: x("İndir", "Download"), run: () => (sound.select(), void install(p)) }
            : { label: isRunning ? t("resume") : t("play"), run: () => go({ to: "play", project: p }) };

  const more: MenuItem[] = [];
  if (p) {
    more.push({ label: t(forMovie("details", movie)), icon: movie ? "video" : "gamepad", run: () => open({ to: "game", project: p }) });
    if (p.trailer) more.push({ label: t("demo"), icon: "play", run: () => open({ to: "video", id: p.trailer!, title: p.title }) });
    if (p.links.repo) more.push({ label: t(forMovie("source", movie)), icon: "external", run: () => open({ to: "link", url: p.links.repo!, title: p.title }) });
    if (isRunning) more.push({ label: t("closeGame"), icon: "stop", run: () => open({ to: "close-game" }) });
    if (!movie && !p.builtin) more.push({ label: dl ? x("İndirmeyi iptal et", "Cancel download") : t("delete"), icon: "trash", danger: true, run: () => (sound.select(), setDeleting(p)) });
  }
  // The last one is the card with the title's store page, on the right of the screen.
  const actions = (more.length ? 2 : 1) + (p ? 1 : 0);
  const CARD = 2;

  const activities = useActivities(p);
  const cards = useMemo((): Row | null => {
    if (tile.kind === "store")
      return {
        title: t("store.featured"),
        items: storePicks(owns, tile.shelf)
          .slice(0, 4)
          .map((g) => ({ key: g.id, title: g.title, body: formatPrice(g.price!, lang), nav: { to: "game", project: g }, art: { src: g.hero ?? g.cover, seed: g.id, motif: g.motif, palette: g.palette } })),
      };
    if (tile.kind === "library" && tile.shelf === "movies" && films.length)
      return {
        title: t("tab.movies"),
        items: films.slice(0, 4).map((m) => ({ key: m.id, title: m.title, body: `${pick(lang, m.genre)} · ${m.year}`, nav: { to: "game", project: m }, art: { src: m.hero ?? m.cover, seed: m.id, motif: m.motif, palette: m.palette } })),
      };
    if (tile.kind === "trailers") {
      // Two films and two games when both have trailers, otherwise whatever there is.
      const [films, games] = [catalogs.movies, catalogs.games].map((list) => list.filter((q) => q.trailer));
      const mix = [...films.slice(0, 2), ...games.slice(0, 2), ...games.slice(2), ...films.slice(2)].slice(0, 4);
      return {
        title: t("trailers"),
        items: mix.map((q) => ({ key: q.id, title: q.title, body: `${pick(lang, q.genre)} · ${q.year}`, nav: { to: "video", id: q.trailer!, title: q.title }, art: { src: q.screenshots?.[0] ?? q.hero ?? q.cover, seed: q.id, motif: q.motif, palette: q.palette } })),
      };
    }
    if (tile.kind === "trophies") {
      // What's left to earn first: that's what the player can do something about.
      const next = [...consoleTrophies].sort((a, b) => Number(!!earned[a.id]) - Number(!!earned[b.id])).slice(0, 4);
      return { title: t("trophy.next"), items: next.map((q) => ({ key: q.id, title: pick(lang, q.name), body: "", trophy: q, nav: { to: "trophies" } })) };
    }
    return null;
  }, [tile, films, lang, t, owns, earned]);

  /** Everything under the hero, top to bottom. */
  const rows: Row[] = cards ? [cards] : [];
  if (p) {
    const picture = (src?: string) => ({ src, seed: p.id, motif: p.motif, palette: p.palette });
    const page: Nav = { to: "game", project: p };
    if (activities.length) rows.push({ title: t(forMovie("activities", movie)), items: activities.map((a, i) => ({ key: a.key, title: a.title, body: a.note, nav: a.nav ?? page, done: a.done, art: picture(p.screenshots?.[i]) })) });
    if (p.trophies.length) rows.push({ title: t("trophies"), items: p.trophies.map((q) => ({ key: q.id, title: pick(lang, q.name), body: "", trophy: q, nav: { to: "trophies", set: p.id } })) });
    if (p.screenshots?.length) rows.push({ title: t("gallery.shots"), wide: true, items: p.screenshots.map((src, i) => ({ key: src, title: "", body: "", nav: { to: "game", project: p, shot: i }, art: picture(src) })) });
  }
  const row = rows[Math.min(state.row, rows.length - 1)];
  const cardCount = row?.items.length ?? 0;
  /** To another row, or past the first one back up to the buttons. */
  const turnRow = (d: number) => {
    const n = state.row + d;
    if (n < 0) setZone("actions");
    else if (n < rows.length) setZone("cards", { row: n, card: Math.min(state.card, rows[n].items.length - 1) });
  };
  /** The library's lines above the visible ones. Two fit on the screen. */
  const lines = Math.max(0, Math.ceil(covers.length / COLS) - 2);

  const topItems: { id: string; run: () => void }[] = [
    ...TABS.map((tab) => ({ id: tab, run: () => switchTab(tab) })),
    { id: "search", run: () => open({ to: "search" }) },
    { id: "settings", run: () => open({ to: "settings" }) },
    { id: "profile", run: () => open({ to: "profile" }) },
  ];

  function open(n: Nav) {
    sound.select();
    go(n);
  }

  function openWidget(i: number) {
    // Starting a game brings its own sound.
    if (widgets[i].nav.to === "play") go(widgets[i].nav);
    else open(widgets[i].nav);
  }

  function switchTab(tab: Tab) {
    if (tab === state.tab) return;
    sound.select();
    setState((s) => ({ ...s, tab, zone: s.zone === "top" ? "top" : "tiles", top: TABS.indexOf(tab), act: 0, card: 0, row: 0 }));
  }

  function select(i: number) {
    const n = Math.max(0, Math.min(tiles.length - 1, i));
    if (n === idx) return false;
    sound.move();
    setState((s) => ({ ...s, idx: { ...s.idx, [s.tab]: n }, act: 0, card: 0, row: 0 }));
    return true;
  }

  const zone = state.zone;
  const setZone = (z: Zone, extra: Partial<HomeState> = {}) => {
    sound.move();
    setState((s) => ({ ...s, zone: z, ...extra }));
  };

  useLayer(
    (a: Action) => {
      if (a === "home") return go({ to: "cc" });
      if (a === "triangle") return open({ to: "search" });
      if (a === "l1" || a === "r1") {
        const n = TABS.indexOf(state.tab) + (a === "l1" ? -1 : 1);
        return n >= 0 && n < TABS.length && switchTab(TABS[n]);
      }
      if (a === "options") {
        // Options opens the "…" menu of the selected game, wherever the focus is.
        if (!more.length) return go({ to: "cc" });
        sound.select();
        setState((s) => ({ ...s, zone: "actions", act: 1 }));
        return setMenu(0);
      }
      if (zone === "top") {
        if (a === "left" && state.top > 0) setZone("top", { top: state.top - 1 });
        else if (a === "right" && state.top < topItems.length - 1) setZone("top", { top: state.top + 1 });
        else if (a === "down" || a === "back") setZone("tiles");
        else if (a === "confirm") topItems[state.top].run();
        return;
      }
      if (zone === "tiles") {
        if (a === "left") select(idx - 1);
        else if (a === "right") select(idx + 1);
        else if (a === "up") setZone("top", { top: TABS.indexOf(state.tab) });
        else if (a === "down") hub || shelf ? setZone("cards", { card: 0, row: 0 }) : setZone("actions", { act: 0 });
        else if (a === "confirm") primary.run();
        else if (a === "back" && state.tab !== "games") switchTab("games");
        return;
      }
      if (zone === "actions") {
        if (a === "left" && state.act > 0) setZone("actions", { act: state.act - 1 });
        else if (a === "right" && state.act < actions - 1) setZone("actions", { act: state.act + 1 });
        else if (a === "up" || a === "back") setZone("tiles");
        else if (a === "down" && cardCount) setZone("cards", { card: 0, row: 0 });
        else if (a === "confirm") {
          if (state.act === 0) primary.run();
          else if (state.act === CARD) open({ to: "game", project: p! });
          else {
            sound.select();
            setMenu(0);
          }
        }
        return;
      }
      if (zone === "cards" && hub) {
        // Widgets sit in columns of two.
        const i = state.card;
        if (a === "back" || (a === "up" && i % 2 === 0)) setZone("tiles");
        else if (a === "confirm") openWidget(i);
        else {
          const n = i + ({ up: -1, down: i % 2 ? 0 : 1, left: -2, right: 2 }[a as string] ?? 0);
          if (n !== i && n >= 0 && n < widgets.length) setZone("cards", { card: n });
        }
        return;
      }
      if (zone === "cards" && shelf) {
        const i = state.card;
        if (a === "back" || (a === "up" && i < COLS)) setZone("tiles", { row: 0 });
        else if (a === "confirm") open({ to: "game", project: covers[i] });
        else {
          const side = a === "left" ? i % COLS > 0 : a === "right" ? i % COLS < COLS - 1 : true;
          const step = { up: -COLS, down: COLS, left: -1, right: 1 }[a as string] ?? 0;
          // Down from a full line onto a shorter last one goes to its end.
          const n = a === "down" && Math.floor(i / COLS) < Math.floor((covers.length - 1) / COLS) ? Math.min(i + COLS, covers.length - 1) : i + step;
          if (step && side && n < covers.length) setZone("cards", { card: n, row: Math.min(lines, Math.max(0, Math.floor(n / COLS) - 1)) });
        }
        return;
      }
      if (zone === "cards") {
        if (a === "left" && state.card > 0) setZone("cards", { card: state.card - 1 });
        else if (a === "right" && state.card < cardCount - 1) setZone("cards", { card: state.card + 1 });
        else if (a === "up" || a === "down") turnRow(a === "up" ? -1 : 1);
        else if (a === "back") setZone("tiles", { row: 0 });
        else if (a === "confirm" && row) open(row.items[state.card].nav);
      }
    },
    menu === null && !deleting,
    { options: true },
  );

  // Mouse wheel: vertical scrolls between the tile row and the cards, horizontal (or Shift) moves through tiles.
  const wheelLock = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (menu !== null || deleting) return;
    const now = performance.now();
    if (now < wheelLock.current) return;
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (Math.abs(dx) > 8) {
      wheelLock.current = now + 140;
      select(idx + (dx > 0 ? 1 : -1));
      return;
    }
    if (Math.abs(e.deltaY) < 12) return;
    wheelLock.current = now + 450;
    const down = e.deltaY > 0;
    if (shelf) {
      // The covers move, the focus stays with the pointer.
      const n = Math.min(lines, Math.max(0, state.row + (down ? 1 : -1)));
      if (n !== state.row) setZone("cards", { row: n });
    } else if (down) {
      if (zone === "top") setZone("tiles");
      else if (zone === "cards" && !hub) turnRow(1);
      else if (zone !== "cards") cardCount || hub ? setZone("cards", { card: 0, row: 0 }) : setZone("actions");
    } else if (zone === "cards" && !hub && state.row > 0) turnRow(-1);
    else if (zone === "cards" || zone === "actions") setZone("tiles", { row: 0 });
  };

  // Swipe: sideways moves through tiles, up/down scrolls between hero and cards.
  const swipe = useSwipe((dir, steps) => {
    if (dir === "left") select(idx + steps);
    else if (dir === "right") select(idx - steps);
    else if (dir === "up" && cardCount) zone === "cards" ? turnRow(1) : setZone("cards", { card: 0, row: 0 });
    else if (dir === "down" && zone === "cards") turnRow(-1);
  }, 70);

  const focusClass = (z: Zone, i: number, cur: number) => (zone === z && i === cur ? "is-focus" : "");
  const hover = (fn: () => void) => ({
    onMouseEnter: () => {
      if (document.documentElement.dataset.input === "pointer") fn();
    },
  });

  let heroTitle: ReactNode = <Logo text={tileLabel(tile, t)} spec={{ font: "sans" }} className="hero-logo hero-logo-sys" />;
  let heroMeta: ReactNode = null;
  let heroText: string | null = null;
  let heroSide: ReactNode = null;
  const player = nameOf(user);
  const shots = gallery.list.filter((c) => c.user === user.id).length;
  switch (tile.kind) {
    case "project": {
      const q = tile.p;
      heroTitle = <Wordmark p={q} className="hero-mark" />;
      heroText = pick(lang, q.tagline);
      // On the right: what the store has for this title, and its trophies.
      heroSide = (
        <aside className="hero-side" key={q.id}>
          <button className={`hero-offer ${focusClass("actions", CARD, state.act)}`} onClick={() => open({ to: "game", project: q })} {...hover(() => setState((s) => ({ ...s, zone: "actions", act: CARD })))}>
            <CoverArt src={q.cover} seed={q.id} motif={q.motif} palette={q.palette} />
            <Logo text={q.title} spec={q.logo} className="tile-logo" />
            <span>
              <i>{movie ? x("Film", "Movie") : x("Tam Oyun", "Full Game")}</i>
              <b>{q.builtin ? x("Ücretsiz", "Free") : t("store.owned")}</b>
            </span>
          </button>
          {q.trophies.length > 0 && <TrophyProgress p={q} />}
        </aside>
      );
      break;
    }
    case "store":
      if (tile.top) {
        heroTitle = <Wordmark p={tile.top} className="hero-mark" />;
        heroText = pick(lang, tile.top.tagline);
      }
      break;
    case "library": {
      const n = tiles.filter((q) => q.kind === "project").length;
      if (tile.shelf === "games") heroMeta = <span>{x(`${n} yüklü oyun`, `${n} installed games`)}</span>;
      else if (!catalogs.movies.length) heroText = x("Film kataloğu henüz yüklenmemiş.", "The movie catalog hasn't been synced yet.");
      else heroMeta = <span>{x(`${films.length} film`, `${films.length} movies`)}</span>;
      break;
    }
    case "trophies":
      heroMeta = <TierCounts counts={countTiers(earned)} />;
      heroText = t("trophy.consoleNote");
      break;
    case "music":
      heroMeta = <span>{pick(lang, tracks[playing.track].name)}</span>;
      heroText = x("Tarayıcında o an üretilen altı ambiyans parçası. Oyun oynarken de çalmaya devam eder.", "Six ambient tracks, generated in your browser as you listen. They keep playing while you play.");
      break;
    case "gallery":
      heroMeta = <span>{x(`${shots} görüntü ve klip`, `${shots} captures`)}</span>;
      heroText = x("Oluştur düğmesiyle aldığın ekran görüntüleri ve videolar. Yalnızca bu cihazda saklanır.", "The screenshots and clips you took with the Create button. They stay on this device.");
      break;
    case "trailers":
      heroMeta = <span>{x(`${[...catalogs.games, ...catalogs.movies].filter((q) => q.trailer).length} fragman`, `${[...catalogs.games, ...catalogs.movies].filter((q) => q.trailer).length} trailers`)}</span>;
      heroText = x("Mağazadaki oyunların ve filmlerin resmî fragmanları.", "Official trailers of the games and movies in the stores.");
      break;
  }

  return (
    <div className={`screen home zone-${zone === "cards" && hub ? "widgets" : shelf ? "covers" : zone} tab-${state.tab}`} style={{ ["--row" as string]: state.row, ["--c" as string]: state.card }} {...swipe} onWheel={onWheel}>
      <HeroBg tile={tile} />
      <div className="home-scroll">
        <header className="topbar">
          <nav className="tabs">
            {TABS.map((tab, i) => (
              <button key={tab} className={`tab ${state.tab === tab ? "is-active" : ""} ${focusClass("top", i, state.top)}`} onClick={() => switchTab(tab)} {...hover(() => setState((s) => ({ ...s, zone: "top", top: i })))}>
                {t(`tab.${tab}`)}
              </button>
            ))}
          </nav>
          <div className="topbar-right">
            {(["search", "settings", "profile"] as const).map((id, k) => (
              <button
                key={id}
                className={`icon-btn ${id === "profile" ? "avatar-btn" : ""} ${focusClass("top", TABS.length + k, state.top)}`}
                aria-label={id === "search" ? t("search.title") : id === "settings" ? t("settings.title") : player}
                onClick={() => open({ to: id })}
                {...hover(() => setState((s) => ({ ...s, zone: "top", top: TABS.length + k })))}
              >
                {id === "profile" ? <Avatar id={user.avatar} size="sm" /> : <Icon name={id === "search" ? "search-solid" : "gear-solid"} />}
              </button>
            ))}
            <Clock />
          </div>
        </header>

        <div className="tiles-wrap">
          <div className="tiles" style={{ ["--i" as string]: idx }}>
            {tiles.map((tl, i) => (
              <button
                key={tl.key}
                className={`tile tile-${tl.kind} ${i === idx ? "is-sel" : ""} ${i === idx && zone === "tiles" ? "is-focus" : ""}`}
                data-launch-src={i === idx ? "true" : undefined}
                style={{ ["--d" as string]: `${Math.max(0, i - idx) * 40}ms` }}
                onClick={() => (i === idx ? primary.run() : (select(i), setState((s) => ({ ...s, zone: "tiles" }))))}
                aria-label={tileLabel(tl, t)}
              >
                <span className="tile-box">
                  <TileFace tile={tl} running={tl.kind === "project" && running?.id === tl.p.id} />
                </span>
                <span className="tile-label">{tileLabel(tl, t)}</span>
              </button>
            ))}
          </div>
        </div>

        {hub ? (
          <Welcome widgets={widgets} focus={zone === "cards" ? state.card : null} onHover={(i) => document.documentElement.dataset.input === "pointer" && setState((s) => ({ ...s, zone: "cards", card: i }))} onOpen={openWidget} />
        ) : shelf ? (
          <section className="home-covers" key={tile.key}>
            <div className="lib-bar">
              <span>
                {tile.kind === "library" && tile.shelf === "movies" ? x("Tümü", "All") : x("Konsol depolaması", "Console storage")}: {covers.length}
              </span>
              <span>
                {x("Sırala", "Sort by")}: {x("En son oynanan", "Most recent")}
              </span>
            </div>
            <div className="lib-grid" style={{ ["--cols" as string]: COLS }}>
              {covers.map((q, i) => (
                <LibCover key={q.id} p={q} nav={{ "data-focus": zone === "cards" && i === state.card ? "true" : undefined, onClick: () => open({ to: "game", project: q }), ...hover(() => setState((s) => ({ ...s, zone: "cards", card: i }))) }} />
              ))}
            </div>
          </section>
        ) : (
          <section className="hero" key={tile.key}>
            <div className="hero-title">{heroTitle}</div>
            {heroMeta && <div className="hero-meta">{heroMeta}</div>}
            {heroText && <p className="hero-text">{heroText}</p>}
            <div className="hero-actions">
              <button className={`btn-play ${focusClass("actions", 0, state.act)}`} onClick={() => primary.run()} {...hover(() => setState((s) => ({ ...s, zone: "actions", act: 0 })))}>
                {primary.label}
              </button>
              {more.length > 0 && (
                <div className="more-wrap">
                  <button
                    className={`btn-round ${focusClass("actions", 1, state.act)}`}
                    aria-label={t("options")}
                    onClick={() => {
                      sound.select();
                      setMenu(menu === null ? 0 : null);
                    }}
                    {...hover(() => setState((s) => ({ ...s, zone: "actions", act: 1 })))}
                  >
                    <Icon name="dots" />
                  </button>
                  {menu !== null && <MoreMenu items={more} index={menu} setIndex={setMenu} onClose={() => setMenu(null)} />}
                </div>
              )}
              {p && dl && <InstallBar id={p.id} />}
            </div>
          </section>
        )}
        {heroSide}

        <div className="home-rows">
          {rows.map((q, r) => (
            <section key={q.title} className={`home-cards ${q.wide ? "is-wide-row" : ""} ${zone === "cards" && r === state.row ? "is-current" : ""}`}>
              <h3>{q.title}</h3>
              <div className="cards-row">
                {q.items.map((c, i) => {
                  const nav = { onClick: () => (zone === "cards" ? open(c.nav) : setZone("cards", { card: i, row: r })), ...hover(() => zone === "cards" && r === state.row && setState((s) => ({ ...s, card: i }))) };
                  const focused = zone === "cards" && r === state.row && i === state.card;
                  if (c.trophy) return <TrophyCard key={c.key} trophy={c.trophy} nav={{ ...nav, "data-focus": focused ? "true" : undefined }} />;
                  return (
                    <button key={c.key} className={`card ${focused ? "is-focus" : ""}`} aria-label={c.title || p?.title} {...nav}>
                      {c.art && <CoverArt src={c.art.src} seed={c.art.seed} motif={c.art.motif} palette={c.art.palette} variant={i + 1} className="card-art" />}
                      {c.title && (
                        <span className="card-body">
                          <strong>{c.title}</strong>
                          <small>{c.body}</small>
                        </span>
                      )}
                      {c.done !== undefined && (
                        <span className="card-bar">
                          <span style={{ width: `${c.done}%` }} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      {cardCount > 0 && zone !== "cards" && (
        <button className="scroll-cue" onClick={() => setZone("cards", { card: 0, row: 0 })} aria-label={row?.title}>
          <span>{row?.title}</span>
          <Icon name="chevronRight" />
        </button>
      )}
      {deleting && (
        <ConfirmDialog
          text={x(`${deleting.title} konsoldan silinsin mi? Kütüphanende kalır, istediğin zaman yeniden indirebilirsin.`, `Delete ${deleting.title} from the console? It stays in your library and you can download it again any time.`)}
          yes={t("delete")}
          onNo={() => setDeleting(null)}
          onYes={() => {
            if (running?.id === deleting.id) go({ to: "close-game" });
            disk.remove(deleting.id);
            setDeleting(null);
            setState((s) => ({ ...s, zone: "tiles" }));
          }}
        />
      )}
    </div>
  );
}

function MoreMenu({ items, index, setIndex, onClose }: { items: MenuItem[]; index: number; setIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const choose = (it: MenuItem) => {
    onClose();
    it.run();
  };
  useLayer(
    (a) => {
      if (a === "up" && index > 0) {
        sound.move();
        setIndex(index - 1);
      } else if (a === "down" && index < items.length - 1) {
        sound.move();
        setIndex(index + 1);
      } else if (a === "confirm") choose(items[index]);
      else if (a === "back" || a === "home" || a === "options") {
        sound.back();
        onClose();
      }
    },
    true,
    { options: true },
  );
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [onClose]);
  return (
    <div className="menu" ref={ref} role="menu">
      {items.map((it, i) => (
        <button key={it.label} role="menuitem" className={`${i === index ? "is-focus" : ""} ${it.danger ? "is-danger" : ""}`} onMouseEnter={() => setIndex(i)} onClick={() => choose(it)}>
          <Icon name={it.icon} />
          {it.label}
        </button>
      ))}
    </div>
  );
}
