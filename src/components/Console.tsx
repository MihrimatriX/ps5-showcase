"use client";
/** The console itself: which screen is up, the running game, the overlays on top, and the transitions between them. */
import { useCallback, useEffect, useRef, useState } from "react";
import { captures } from "@/lib/captures";
import { ConsoleProvider, isInstalled, useConsole, useLibrary } from "@/lib/console";
import { InputProvider, activity, rumble } from "@/lib/input";
import type { Go, Nav } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Shelf } from "@/lib/store";
import type { Project } from "@/lib/types";
import { CoverArt, warm } from "./CoverArt";
import { ConfirmDialog } from "./Dialogs";
import { ControlCenter, CreateMenu, Dimmer, LinkSplash, RecordingBadge, VideoPlayer } from "./Overlays";
import { DownloadsPage } from "./screens/Downloads";
import { FIRST_GAME, Home, initialHome, type HomeState } from "./screens/Home";
import { GalleryPage, MusicPage, TrailersPage } from "./screens/Media";
import { GameHub } from "./screens/Game";
import { LibraryPage } from "./screens/Library";
import { SearchScreen } from "./screens/Search";
import { StorePage } from "./screens/Store";
import { TrophiesPage } from "./screens/Trophies";
import { Session } from "./screens/Session";
import { SettingsApp } from "./screens/Settings";
import { GameBase, ProfilePage } from "./screens/Social";
import { BootScreen, OffScreen, UserSelect } from "./screens/System";
import { HomeButton, Toasts, Wordmark, useParallax } from "./ui";

type Screen =
  | { name: "boot" | "users" | "home" | "downloads" | "gallery" | "music" | "trailers" }
  /** The running game (src/components/screens/Session.tsx). */
  | { name: "play" }
  | { name: "off"; mode: "off" | "rest" | "shutdown" }
  | { name: "game"; project: Project; shot?: number }
  | { name: "profile" | "gamebase"; friend?: string }
  | { name: "library" | "store"; shelf: Shelf }
  | { name: "settings"; category?: string }
  | { name: "trophies"; set?: string }
  | { name: "search"; q?: string };

type Launch = { project: Project; rect: { x: number; y: number; w: number; h: number }; phase: "grow" | "splash" | "out" };
type Splash = { url: string; title: string; blocked: boolean };

/** Screens that sit outside the normal back-stack (power and sign-in). */
const systemScreens = ["boot", "off", "users"];

/** The same page twice in a row is one page: opening it again from the control center must not stack it. */
const same = (a: Screen, b: Screen) => a.name === b.name && JSON.stringify(a, (k, v) => (k === "project" ? v.id : v)) === JSON.stringify(b, (k, v) => (k === "project" ? v.id : v));

export default function App() {
  return (
    <InputProvider>
      <ConsoleProvider>
        <Console />
      </ConsoleProvider>
    </InputProvider>
  );
}

function Console() {
  const { award, markOpened, notify, t, x, user, signIn, prefs, gameThemes, idleDim, autoRest, createTap, running, setRunning } = useConsole();
  useParallax();
  const [screen, setScreen] = useState<Screen>({ name: "boot" });
  const [stack, setStack] = useState<Screen[]>([]);
  const [home, setHome] = useState<HomeState>(initialHome);
  const [cc, setCc] = useState(false);
  const [create, setCreate] = useState(false);
  const [dim, setDim] = useState(false);
  const [splash, setSplash] = useState<Splash | null>(null);
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);
  const [launch, setLaunch] = useState<Launch | null>(null);
  /** A game that wants to start while another one is running. */
  const [waiting, setWaiting] = useState<Project | null>(null);
  /** Counts the requests to look around in the running game. */
  const [tour, setTour] = useState(0);
  const [flash, setFlash] = useState(0);
  const [screenKey, setScreenKey] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // While the console starts, fetch the picture the home screen opens with.
  const first = useLibrary()[0];
  useEffect(() => {
    if (first) void warm(first);
  }, [first]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const stackRef = useRef(stack);
  stackRef.current = stack;
  const runningRef = useRef(running);
  runningRef.current = running;

  const setStackNow = (next: Screen[]) => {
    stackRef.current = next;
    setStack(next);
  };

  const show = useCallback((next: Screen, push = true) => {
    const cur = screenRef.current;
    if (same(cur, next)) return;
    if (push && !systemScreens.includes(cur.name)) setStackNow([...stackRef.current.slice(-10), cur]);
    screenRef.current = next;
    setScreen(next);
    setScreenKey((k) => k + 1);
  }, []);

  const back = useCallback(() => {
    const s = stackRef.current;
    const prev: Screen = s[s.length - 1] ?? { name: "home" };
    setStackNow(s.slice(0, -1));
    show(prev, false);
  }, [show]);

  const toHome = useCallback(() => {
    setStackNow([]);
    show({ name: "home" }, false);
  }, [show]);

  const closeGame = useCallback(() => {
    captures.stop();
    setRunning(null);
    runningRef.current = null;
    // Nothing may lead back to a game that isn't running.
    setStackNow(stackRef.current.filter((s) => s.name !== "play"));
    if (screenRef.current.name === "play") toHome();
  }, [setRunning, toHome]);

  // Game themes: the hub and the running game play their game's theme; the home screen and the Music app choose their
  // own; everything else goes back to the system track.
  useEffect(() => {
    const game = screen.name === "game" ? screen.project : screen.name === "play" ? running : null;
    if (game) sound.setTheme(gameThemes ? game.id : null);
    else if (screen.name !== "home" && screen.name !== "music") sound.setTheme(null);
  }, [screen, running, gameThemes]);

  // Leaving a game ends its recording: there is nothing left to film.
  useEffect(() => {
    if (screen.name !== "play") captures.stop();
  }, [screen.name]);

  /** Take a screenshot of what's on screen, once the menu is out of the way. */
  const shoot = async () => {
    setCreate(false);
    if (!captures.source) await new Promise((r) => setTimeout(r, 300));
    try {
      const c = await captures.shoot(user.id, t("boot.brand"));
      sound.shutter();
      setFlash((n) => n + 1);
      award("photographer");
      if (screen.name === "play" && running) award(`${running.id}:shot`);
      notify({ kind: "capture", title: { tr: c.title, en: c.title }, body: { tr: "Ekran görüntüsü kaydedildi", en: "Screenshot saved" } });
    } catch (e) {
      // The player said no in the browser's own prompt: nothing went wrong.
      if (e instanceof DOMException && e.name === "NotAllowedError") return;
      sound.error();
      notify({ kind: "capture", title: { tr: "Ekran görüntüsü alınamadı", en: "Couldn't take a screenshot" }, body: { tr: "Tarayıcı izin vermedi", en: "The browser didn't allow it" } });
    }
  };
  const record = () => {
    setCreate(false);
    if (captures.recording !== null) return captures.stop();
    captures.record(user.id, (c) => notify({ kind: "capture", title: { tr: c.title, en: c.title }, body: { tr: "Video klip kaydedildi", en: "Video clip saved" } }));
  };

  // The Create button, from any screen.
  const onCreate = useRef(() => {});
  onCreate.current = () => {
    if (systemScreens.includes(screen.name) || launch) return;
    if (createTap === "shot" && !create) return void shoot();
    sound.select();
    setCreate(!create);
  };
  // PS held down: straight home from anywhere, leaving a running game suspended.
  const onHold = useRef(() => {});
  onHold.current = () => {
    if (systemScreens.includes(screen.name) || launch) return;
    sound.select();
    setCc(false);
    setCreate(false);
    setVideo(null);
    setWaiting(null);
    toHome();
  };
  useEffect(() => {
    const create = () => onCreate.current();
    const hold = () => onHold.current();
    window.addEventListener("console:create", create);
    window.addEventListener("console:home", hold);
    return () => {
      window.removeEventListener("console:create", create);
      window.removeEventListener("console:home", hold);
    };
  }, []);

  const power = (mode: "rest" | "off" | "restart") => {
    setStackNow([]);
    captures.stop();
    sound.setMusic(false);
    if (mode === "rest") {
      award("power-nap");
      // Let the trophy show before the screen goes dark. A suspended game is still there after waking up.
      later(() => show({ name: "off", mode: "rest" }, false), 2600);
      return;
    }
    closeGame();
    show(mode === "off" ? { name: "off", mode: "shutdown" } : { name: "boot" }, false);
  };

  // Left alone, the screen dims and later the console goes to sleep. Watching a trailer or playing isn't being left alone.
  const busy = useRef(false);
  busy.current = !!video || screen.name === "play";
  const powerRef = useRef(power);
  powerRef.current = power;
  useEffect(() => {
    if (!idleDim && !autoRest) return;
    const id = setInterval(() => {
      if (systemScreens.includes(screenRef.current.name) || busy.current) return;
      const idle = (Date.now() - activity.at) / 60_000;
      if (autoRest && idle > autoRest) {
        activity.at = Date.now();
        setDim(false);
        setCc(false);
        powerRef.current("rest");
      } else if (idleDim && idle > idleDim) setDim(true);
    }, 5000);
    return () => clearInterval(id);
  }, [idleDim, autoRest]);

  /** Grow the focused tile to full screen, show the title card, then open the running game. */
  const start = useCallback(
    (project: Project) => {
      const el = document.querySelector<HTMLElement>("[data-launch-src] .tile-box") ?? document.querySelector<HTMLElement>('[data-focus="true"]') ?? document.querySelector<HTMLElement>(".is-focus");
      const r = el?.getBoundingClientRect();
      const rect = r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: window.innerWidth / 2 - 60, y: window.innerHeight / 2 - 60, w: 120, h: 120 };
      sound.open();
      rumble(260, 0.5, 0.3);
      setLaunch({ project, rect, phase: "grow" });
      later(() => setLaunch((l) => l && { ...l, phase: "splash" }), 60);
      later(() => {
        setRunning(project);
        markOpened(project.id);
        // Back on the home screen the game waits at the front of the row, like the last one played.
        setHome({ ...initialHome, idx: { ...initialHome.idx, games: FIRST_GAME } });
        setStackNow([]);
        show({ name: "play" }, false);
        setLaunch((l) => l && { ...l, phase: "out" });
      }, 1500);
      later(() => setLaunch(null), 2100);
    },
    [show, markOpened, setRunning],
  );

  const play = (project: Project) => {
    if (launch) return;
    const now = runningRef.current;
    if (now?.id === project.id) {
      sound.select();
      return show({ name: "play" }, false);
    }
    // Only what's on the disk can start; its page has the download button.
    if (!isInstalled(project)) return show({ name: "game", project });
    // One game at a time, like the console.
    if (now) {
      sound.select();
      return setWaiting(project);
    }
    start(project);
  };

  const openLink = (url: string, title: string) => {
    const w = window.open(url, "_blank");
    if (w) w.opener = null;
    setSplash({ url, title, blocked: !w });
  };

  const go: Go = (n: Nav) => {
    if (n.to !== "cc") setCc(false);
    setCreate(false);
    switch (n.to) {
      case "play":
        setTour(n.tour ? tour + 1 : 0);
        return play(n.project);
      case "close-game":
        return closeGame();
      case "game":
        if (n.project.kind === "movie") markOpened(n.project.id);
        return show({ name: "game", project: n.project, shot: n.shot });
      case "home":
        return toHome();
      case "back":
        return back();
      case "cc":
        sound.select();
        return setCc(true);
      case "video":
        sound.select();
        return setVideo({ id: n.id, title: n.title });
      case "link":
        return openLink(n.url, n.title);
      case "users":
        // Another player shouldn't walk into this one's game.
        closeGame();
        setStackNow([]);
        return show({ name: "users" }, false);
      case "power":
        return power(n.mode);
      case "library":
      case "store":
        return show({ name: n.to, shelf: n.shelf });
      case "settings":
        return show({ name: "settings", category: n.category });
      case "trophies":
        return show({ name: "trophies", set: n.set });
      case "search":
        return show({ name: "search", q: n.q });
      case "profile":
      case "gamebase":
        return show({ name: n.to, friend: n.friend });
      default:
        return show({ name: n.to });
    }
  };

  const playing = screen.name === "play" && !!running;
  const current = screen.name === "game" ? null : playing ? running : null;
  const overlay = cc || create || !!splash || !!video || !!waiting || dim || !!launch;

  let view: React.ReactNode = null;
  switch (screen.name) {
    case "boot":
      view = (
        <BootScreen
          onDone={() => {
            if (prefs.music) sound.setMusic(true);
            show({ name: "users" }, false);
          }}
        />
      );
      break;
    case "off":
      view = <OffScreen mode={screen.mode} onWake={() => show({ name: "boot" }, false)} />;
      break;
    case "users":
      view = (
        <UserSelect
          onPick={(id) => {
            // Someone else may have left a game suspended before the console went to sleep.
            if (id !== user.id) closeGame();
            signIn(id);
            award("hello");
            setHome(initialHome);
            setStackNow([]);
            show({ name: "home" }, false);
          }}
        />
      );
      break;
    case "home":
      view = <Home state={home} setState={setHome} go={go} />;
      break;
    case "downloads":
      view = <DownloadsPage go={go} />;
      break;
    case "game":
      view = <GameHub key={screen.project.id} project={screen.project} shot={screen.shot} go={go} />;
      break;
    case "trophies":
      view = <TrophiesPage go={go} set={screen.set} />;
      break;
    case "library":
      view = <LibraryPage shelf={screen.shelf} go={go} />;
      break;
    case "store":
      view = <StorePage shelf={screen.shelf} go={go} />;
      break;
    case "gallery":
      view = <GalleryPage go={go} />;
      break;
    case "music":
      view = <MusicPage go={go} />;
      break;
    case "trailers":
      view = <TrailersPage go={go} />;
      break;
    case "profile":
      view = <ProfilePage friend={screen.friend} go={go} />;
      break;
    case "gamebase":
      view = <GameBase friend={screen.friend} go={go} />;
      break;
    case "settings":
      view = <SettingsApp start={screen.category} go={go} />;
      break;
    case "search":
      view = <SearchScreen go={go} first={screen.q} />;
      break;
  }

  return (
    <div className={`console ${dim ? "is-dim" : ""} ${cc ? "has-cc" : ""}`}>
      {running && <Session key={running.id} project={running} tour={tour} shown={playing} active={playing && !overlay} go={go} />}
      {view && (
        <div className={`stage stage-${screen.name}`} key={screenKey}>
          {view}
        </div>
      )}
      {launch && <LaunchFx launch={launch} />}
      {!systemScreens.includes(screen.name) && !cc && <HomeButton onClick={() => go({ to: "cc" })} />}
      {cc && <ControlCenter current={current} clock={screen.name !== "home"} onClose={() => setCc(false)} go={go} />}
      {create && <CreateMenu title={current?.title ?? t("boot.brand")} onClose={() => setCreate(false)} onShot={() => void shoot()} onRecord={record} go={go} />}
      {waiting && running && (
        <ConfirmDialog
          text={x(`${waiting.title} başlatılırken ${running.title} kapatılacak. Kaydedilmemiş ilerleme kaybolur.`, `Starting ${waiting.title} closes ${running.title}. Any unsaved progress is lost.`)}
          yes={x("Kapat ve başlat", "Close and start")}
          onNo={() => setWaiting(null)}
          onYes={() => {
            const next = waiting;
            setWaiting(null);
            closeGame();
            start(next);
          }}
        />
      )}
      {splash && <LinkSplash {...splash} onClose={() => setSplash(null)} />}
      {video && <VideoPlayer {...video} onClose={() => setVideo(null)} />}
      {flash > 0 && <div key={flash} className="shot-flash" />}
      <RecordingBadge />
      <Toasts />
      {dim && (
        <Dimmer
          onWake={() => {
            activity.at = Date.now();
            setDim(false);
          }}
        />
      )}
      <noscript>{t("boot.press")}</noscript>
    </div>
  );
}

function LaunchFx({ launch }: { launch: Launch }) {
  const { project: p, rect, phase } = launch;
  const style =
    phase === "grow"
      ? { left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: 14 }
      : { left: 0, top: 0, width: "100%", height: "100%", borderRadius: 0 };
  return (
    <div className={`launch launch-${phase}`}>
      <div className="launch-box" style={style}>
        <CoverArt src={p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} className="launch-art" animated />
        <div className="launch-title">
          <Wordmark p={p} className="launch-logo" />
          <span className="launch-bar">
            <span />
          </span>
        </div>
      </div>
    </div>
  );
}
