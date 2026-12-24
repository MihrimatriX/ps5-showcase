"use client";
/** Console-wide state: settings, the players and what each of them has done, purchases, notifications and the running game. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { countTiers, findTrophy, trophyLevel, trophySets, type Earned } from "@/content/trophies";
import { findFriend, presence, replyTo } from "@/content/friends";
import { captures } from "./captures";
import { CAPACITY, SYSTEM_SIZE, disk } from "./disk";
import { t as translate, type Key } from "./i18n";
import { rumble } from "./input";
import { sound } from "./sound";
import { catalogs, shelfOf, type Shelf } from "./store";
import type { L, Lang, Project, Tier, User } from "./types";

export type Theme = "cosmic" | "aurora" | "ember" | "mono";

/** Everything the Settings app can change; persisted in localStorage and shared by all players. */
export type Prefs = {
  lang: Lang;
  theme: Theme;
  reducedMotion: boolean;
  sfx: boolean;
  music: boolean;
  /** 0..10 */
  volume: number;
  textSize: "normal" | "large";
  contrast: boolean;
  clock24: boolean;
  /** Minutes of inactivity before the screen dims; 0 = never. */
  idleDim: number;
  /** Minutes of inactivity before the console enters rest mode; 0 = never. */
  autoRest: number;
  /** Show pop-up notifications (everything is still logged). */
  popups: boolean;
  /** Which kinds may pop up. */
  popTrophies: boolean;
  popDownloads: boolean;
  popMessages: boolean;
  haptics: boolean;
  /** Play each game's theme while its tile is focused (when music is on). */
  gameThemes: boolean;
  /** Animated wave field behind system screens. */
  waves: boolean;
  /** Play a game's trailer behind its key art after a moment. */
  trailers: boolean;
  /** Start downloading a game as soon as it's bought. */
  autoInstall: boolean;
  /** What the Create button does: open its menu, or take a screenshot right away. */
  createTap: "menu" | "shot";
};

export const defaultPrefs: Prefs = {
  lang: "tr",
  theme: "cosmic",
  reducedMotion: false,
  sfx: true,
  music: false,
  volume: 8,
  textSize: "normal",
  contrast: false,
  clock24: true,
  idleDim: 5,
  autoRest: 0,
  popups: true,
  popTrophies: true,
  popDownloads: true,
  popMessages: true,
  haptics: true,
  gameThemes: true,
  waves: true,
  trailers: true,
  autoInstall: true,
  createTap: "menu",
};

export type NoteKind = "trophy" | "download" | "message" | "capture" | "system";
export type Note = { id: string; at: string; kind: NoteKind; title: L; body: L; tier?: Tier; /** Trophy, game or friend it's about. */ ref?: string };
export type Message = { mine: boolean; text: string; at: string };

/** What one player has done. The guest's is forgotten at the next sign-in. */
export type Progress = {
  earned: Earned;
  /** Started games and opened movies, latest first. */
  opened: string[];
  /** Seconds played, by game. */
  seconds: Record<string, number>;
  /** High scores, by game. */
  scores: Record<string, number>;
  wishlist: string[];
  notes: Note[];
  /** Notifications read up to this ISO time; newer ones count as unread. */
  seenAt: string;
  chats: Record<string, Message[]>;
};
const noProgress: Progress = { earned: {}, opened: [], seconds: {}, scores: {}, wishlist: [], notes: [], seenAt: "", chats: {} };

export const GUEST: User = { id: "guest", name: "", avatar: "guest" };
const firstUser: User = { id: "p1", name: "", avatar: "smile" };
export const MAX_USERS = 4;

export type Toast = Note & { key: number };

type ConsoleState = Prefs & {
  prefs: Prefs;
  setPref: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void;
  t: (k: Key) => string;
  /** One-off text in the console's language. */
  x: (tr: string, en: string) => string;

  users: User[];
  user: User;
  /** The player's name; the unnamed first player and the guest get a translated one. */
  nameOf: (u: User) => string;
  /** A player's trophy level. */
  levelOf: (id: string) => number;
  signIn: (id: string) => void;
  addUser: (name: string, avatar: string) => User;
  editUser: (id: string, change: Partial<Pick<User, "name" | "avatar">>) => void;
  deleteUser: (id: string) => void;

  progress: Progress;
  earned: Earned;
  award: (id: string) => void;
  resetTrophies: () => void;
  resetAll: () => void;
  opened: string[];
  markOpened: (id: string) => void;
  addPlaytime: (id: string, seconds: number) => void;
  /** Keeps the score if it's a record, and says whether it is. */
  submitScore: (id: string, score: number) => boolean;
  /** Erase a game's saved data (playtime and high score) for this player. */
  eraseSave: (id: string) => void;
  toggleWish: (p: Project) => void;

  toasts: Toast[];
  notify: (n: Omit<Note, "id" | "at">, onlyLog?: boolean) => void;
  markSeen: () => void;
  clearNotifications: () => void;

  /** The friend who is typing an answer. */
  typing: string | null;
  sendMessage: (friendId: string, text: string) => void;
  /** Set to the friend whose chat is on screen, so their answers don't pop up as notifications. */
  chatOpen: { current: string | null };

  /** Store titles bought on this device (demo purchases, no payment). */
  bought: string[];
  /** Bought or wished titles that aren't in the synced catalog: found by the live search, or dropped from it since. */
  extras: Project[];
  buy: (p: Project) => void;
  owns: (p: Project) => boolean;
  /** Queue a download; false (with a notification) when the disk is full. */
  install: (p: Project) => boolean;
  find: (id: string) => Project | undefined;

  /** The game that's running, in front or suspended. */
  running: Project | null;
  setRunning: (p: Project | null) => void;
};

const Ctx = createContext<ConsoleState | null>(null);
const STORE = "ps5-console.v1";

type Saved = { prefs?: Partial<Prefs>; users?: User[]; last?: string; data?: Record<string, Progress>; bought?: string[]; extras?: Project[] };

function load(): Saved {
  try {
    return (JSON.parse(localStorage.getItem(STORE) || "{}") as Saved) ?? {};
  } catch {
    return {};
  }
}

/** Games that come installed. */
const preinstalled = () => catalogs.games.filter((p) => p.owned !== false && !p.builtin);

/** GB left for new games: everything but the system, the games and this device's captures. */
export const freeSpace = () => Math.max(0, CAPACITY - SYSTEM_SIZE - disk.games() - captures.size() / 1e9);

/** Movies stream and the pack-in game is part of the system; everything else has to be on the disk. */
export const isInstalled = (p: Project) => p.kind === "movie" || !!p.builtin || disk.state(p.id) === "installed";

export function ConsoleProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [users, setUsers] = useState<User[]>([firstUser]);
  const [userId, setUserId] = useState(firstUser.id);
  const [data, setData] = useState<Record<string, Progress>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [bought, setBought] = useState<string[]>([]);
  const [extras, setExtras] = useState<Project[]>([]);
  const [running, setRunning] = useState<Project | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const ready = useRef(false);
  const toastKey = useRef(0);
  /** When the last queued pop-up shows, so several in a row don't pile up. */
  const toastAt = useRef(0);
  const chatOpen = useRef<string | null>(null);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const userRef = useRef(userId);
  const dataRef = useRef(data);

  /** Change a player's progress. Goes through a ref so several changes in one event build on each other. */
  const patch = useCallback((change: (p: Progress) => Partial<Progress>, id = userRef.current) => {
    const old = { ...noProgress, ...dataRef.current[id] };
    dataRef.current = { ...dataRef.current, [id]: { ...old, ...change(old) } };
    setData(dataRef.current);
  }, []);

  useEffect(() => {
    const s = load();
    const next: Prefs = {
      ...defaultPrefs,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      lang: navigator.language?.toLowerCase().startsWith("tr") ? "tr" : "en",
      ...s.prefs,
    };
    // Music needs a user gesture; it is started from the boot screen if the preference is on.
    setPrefs(next);
    sound.sfx = next.sfx;
    sound.setVolume(next.volume / 10);
    if (s.users?.length) {
      setUsers(s.users);
      userRef.current = s.users.some((u) => u.id === s.last) ? s.last! : s.users[0].id;
      setUserId(userRef.current);
    }
    if (s.data) setData((dataRef.current = s.data));
    if (s.bought) setBought(s.bought);
    if (s.extras) setExtras(s.extras);
    disk.load(preinstalled());
    void captures.load();
    ready.current = true;
  }, []);

  useEffect(() => {
    if (!ready.current) return;
    const { [GUEST.id]: _, ...kept } = data;
    const saved: Saved = { prefs, users, last: userId, data: kept, bought, extras };
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      /* storage unavailable: nothing persists, everything still works */
    }
  }, [prefs, users, userId, data, bought, extras]);

  useEffect(() => {
    const d = document.documentElement;
    d.lang = prefs.lang;
    d.dataset.consoleTheme = prefs.theme;
    d.dataset.motion = prefs.reducedMotion ? "reduced" : "full";
    d.dataset.text = prefs.textSize;
    d.dataset.contrast = prefs.contrast ? "high" : "normal";
    d.dataset.haptics = prefs.haptics ? "on" : "off";
    d.dataset.waves = prefs.waves ? "on" : "off";
  }, [prefs]);

  /** Log a notification for the player, and show it unless its kind is switched off. */
  const notify = useCallback(
    (n: Omit<Note, "id" | "at">, onlyLog = false) => {
      const key = ++toastKey.current;
      const note: Note = { ...n, id: `${Date.now()}-${key}`, at: new Date().toISOString() };
      patch((p) => ({ notes: [note, ...p.notes].slice(0, 40) }));
      const p = prefsRef.current;
      const allowed = { trophy: p.popTrophies, download: p.popDownloads, message: p.popMessages, capture: true, system: true }[n.kind];
      if (onlyLog || !p.popups || !allowed) return;
      const wait = Math.max(350, toastAt.current + 2200 - Date.now());
      toastAt.current = Date.now() + wait;
      setTimeout(() => {
        if (n.kind === "trophy") {
          sound.trophy();
          rumble(180, 0.3, 0.8);
        } else if (n.kind !== "capture") sound.notify();
        setToasts((ts) => [...ts, { ...note, key }]);
        setTimeout(() => setToasts((ts) => ts.filter((x) => x.key !== key)), 4600);
      }, wait);
    },
    [patch],
  );

  const award = useCallback(
    (id: string) => {
      const has = dataRef.current[userRef.current]?.earned ?? {};
      const trophy = findTrophy(id);
      if (!trophy || has[id]) return;
      const give = [trophy];
      // The platinum comes with the last of the others.
      const set = trophySets.find((s) => s.trophies.includes(trophy))!;
      const platinum = set.trophies.find((x) => x.tier === "platinum");
      if (platinum && !has[platinum.id] && set.trophies.every((x) => x === platinum || x === trophy || has[x.id])) give.push(platinum);
      const now = Date.now();
      patch((p) => ({ earned: { ...p.earned, ...Object.fromEntries(give.map((x, i) => [x.id, new Date(now + i).toISOString()])) } }));
      for (const x of give) notify({ kind: "trophy", title: x.name, body: { tr: "Bir kupa kazandın", en: "You've earned a trophy" }, tier: x.tier, ref: x.id });
    },
    [notify, patch],
  );

  const setPref = useCallback(
    <K extends keyof Prefs>(k: K, v: Prefs[K]) => {
      if (k === "sfx") sound.sfx = v as boolean;
      if (k === "volume") sound.setVolume((v as number) / 10);
      if (k === "music") {
        sound.unlock();
        sound.setMusic(v as boolean);
      }
      if (prefsRef.current[k] !== v) {
        if (k === "theme") award("decorator");
        if (k === "lang") award("polyglot");
      }
      setPrefs((p) => ({ ...p, [k]: v }));
    },
    [award],
  );

  const extrasRef = useRef(extras);
  extrasRef.current = extras;
  // The catalogs are synced daily, so a title can leave them: keep the data of everything bought or wished for.
  const keep = useCallback((p: Project) => setExtras((e) => (e.some((q) => q.id === p.id) ? e : [...e, p])), []);
  const find = useCallback((id: string) => catalogs.games.find((p) => p.id === id) ?? catalogs.movies.find((p) => p.id === id) ?? extrasRef.current.find((p) => p.id === id), []);

  useEffect(() => {
    disk.onDone = (id) => {
      const p = find(id);
      if (p) notify({ kind: "download", title: { tr: p.title, en: p.title }, body: { tr: "Yüklendi, oynamaya hazır", en: "Installed and ready to play" }, ref: id });
      award("downloader");
    };
    return () => {
      disk.onDone = null;
    };
  }, [award, find, notify]);

  const install = useCallback(
    (p: Project) => {
      const ok = disk.install(p, freeSpace());
      if (!ok) notify({ kind: "system", title: { tr: "Yeterli alan yok", en: "Not enough space" }, body: { tr: `${p.title} için Ayarlar → Depolama'dan yer aç`, en: `Free up space for ${p.title} in Settings → Storage` } });
      return ok;
    },
    [notify],
  );

  const sendMessage = useCallback(
    (friendId: string, text: string) => {
      const friend = findFriend(friendId);
      if (!friend || !text.trim()) return;
      const owner = userRef.current;
      const say = (m: Omit<Message, "at">) => patch((p) => ({ chats: { ...p.chats, [friendId]: [...(p.chats[friendId] ?? []), { ...m, at: new Date().toISOString() }].slice(-60) } }), owner);
      say({ mine: true, text: text.trim() });
      award("social");
      if (!presence(friend).online) return;
      const turn = dataRef.current[owner].chats[friendId].length;
      const answer = replyTo(text, turn >> 1, prefsRef.current.lang);
      setTimeout(() => setTyping(friendId), 600);
      setTimeout(
        () => {
          setTyping((f) => (f === friendId ? null : f));
          // The player may have signed out in the meantime.
          if (userRef.current !== owner) return;
          say({ mine: false, text: answer });
          if (chatOpen.current === friendId) sound.notify();
          else notify({ kind: "message", title: { tr: friend.name, en: friend.name }, body: { tr: answer, en: answer }, ref: friendId });
        },
        1800 + Math.min(1800, answer.length * 40),
      );
    },
    [award, notify, patch],
  );

  const user = userId === GUEST.id ? GUEST : (users.find((u) => u.id === userId) ?? users[0]);
  const progress = useMemo(() => ({ ...noProgress, ...data[userId] }), [data, userId]);

  const value = useMemo<ConsoleState>(() => {
    const x = (tr: string, en: string) => (prefs.lang === "tr" ? tr : en);
    const wipe = (id: string) => {
      const { [id]: _, ...rest } = dataRef.current;
      setData((dataRef.current = rest));
      void captures.remove(captures.list.filter((c) => c.user === id).map((c) => c.id));
    };
    const signIn = (id: string) => {
      if (id === GUEST.id) wipe(GUEST.id);
      userRef.current = id;
      setUserId(id);
    };
    return {
      ...prefs,
      prefs,
      setPref,
      t: (k) => translate(prefs.lang, k),
      x,
      users,
      user,
      nameOf: (u) => u.name || (u.id === GUEST.id ? translate(prefs.lang, "users.guest") : translate(prefs.lang, "users.player1")),
      levelOf: (id) => trophyLevel(countTiers(data[id]?.earned ?? {})).level,
      signIn,
      addUser: (name, avatar) => {
        const u: User = { id: `u-${Date.now().toString(36)}`, name, avatar };
        setUsers((list) => [...list, u]);
        return u;
      },
      editUser: (id, change) => {
        setUsers((list) => list.map((u) => (u.id === id ? { ...u, ...change } : u)));
        award("identity");
      },
      deleteUser: (id) => {
        setUsers((list) => list.filter((u) => u.id !== id));
        wipe(id);
      },
      progress,
      earned: progress.earned,
      award,
      resetTrophies: () => patch((p) => ({ earned: {}, notes: p.notes.filter((n) => n.kind !== "trophy") })),
      resetAll: () => {
        sound.setMusic(false);
        sound.sfx = true;
        sound.setVolume(defaultPrefs.volume / 10);
        setPrefs({ ...defaultPrefs, lang: prefsRef.current.lang });
        setUsers([firstUser]);
        userRef.current = firstUser.id;
        setUserId(firstUser.id);
        setData((dataRef.current = {}));
        setBought([]);
        setExtras([]);
        setRunning(null);
        disk.reset(preinstalled());
        void captures.remove(captures.list.map((c) => c.id));
      },
      opened: progress.opened,
      markOpened: (id) => {
        patch((p) => ({ opened: [id, ...p.opened.filter((o) => o !== id)] }));
        if (find(id)?.kind === "movie") return;
        award(`${id}:start`);
        award("first-play");
        if (dataRef.current[userRef.current].opened.filter((o) => find(o)?.kind !== "movie").length >= 3) award("explorer");
      },
      addPlaytime: (id, s) => {
        patch((p) => ({ seconds: { ...p.seconds, [id]: (p.seconds[id] ?? 0) + s } }));
        if ((dataRef.current[userRef.current]?.seconds[id] ?? 0) >= 600) award(`${id}:time`);
      },
      submitScore: (id, score) => {
        const best = dataRef.current[userRef.current]?.scores?.[id] ?? 0;
        if (score <= best) return false;
        patch((p) => ({ scores: { ...p.scores, [id]: score } }));
        return true;
      },
      eraseSave: (id) =>
        patch((p) => {
          const { [id]: _s, ...seconds } = p.seconds;
          const { [id]: _h, ...scores } = p.scores;
          return { seconds, scores };
        }),
      toggleWish: (p) => {
        patch((d) => ({ wishlist: d.wishlist.includes(p.id) ? d.wishlist.filter((w) => w !== p.id) : [p.id, ...d.wishlist] }));
        keep(p);
        award("wisher");
      },
      toasts,
      notify,
      markSeen: () => patch(() => ({ seenAt: new Date().toISOString() })),
      clearNotifications: () => patch(() => ({ notes: [], seenAt: new Date().toISOString() })),
      typing,
      sendMessage,
      chatOpen,
      bought,
      extras: extras.filter((p) => !catalogs[shelfOf(p)].some((c) => c.id === p.id)),
      buy: (p) => {
        setBought((b) => (b.includes(p.id) ? b : [...b, p.id]));
        keep(p);
        patch((d) => ({ wishlist: d.wishlist.filter((w) => w !== p.id) }));
        award("shopper");
        if (p.kind !== "movie" && p.status !== "dev" && prefsRef.current.autoInstall) install(p);
      },
      owns: (p) => bought.includes(p.id) || (p.owned !== false && !!find(p.id)),
      install,
      find,
      running,
      setRunning,
    };
  }, [prefs, setPref, users, user, data, progress, award, patch, find, keep, toasts, notify, typing, sendMessage, bought, extras, install, running]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** What the music engine is doing right now (re-renders when the track, theme or on/off state changes). */
export function useNowPlaying() {
  const [, force] = useState(0);
  useEffect(() => sound.subscribe(() => force((n) => n + 1)), []);
  return { on: sound.music, track: sound.track, theme: sound.theme };
}

/** The player's notifications, newest first, and how many are unread. */
export function useNotifications() {
  const { progress } = useConsole();
  return { list: progress.notes, unread: progress.notes.filter((n) => n.at > progress.seenAt).length };
}

/** Games (or movies) the player owns: what they opened last comes first, then the latest purchases, then the starting library. */
export function useLibrary(shelf: Shelf = "games") {
  const { bought, extras, opened, find } = useConsole();
  return useMemo(() => {
    const recent = [...bought].reverse().flatMap((id) => {
      const p = find(id);
      return p && shelfOf(p) === shelf ? [p] : [];
    });
    const all = [...recent, ...catalogs[shelf].filter((p) => p.owned !== false && !bought.includes(p.id))];
    const rank = (p: Project) => {
      const i = opened.indexOf(p.id);
      return i < 0 ? opened.length : i;
    };
    return all.sort((a, b) => rank(a) - rank(b));
    // `extras` is what `find` reads through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bought, extras, opened, shelf, find]);
}

export function useConsole() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConsole must be used inside ConsoleProvider");
  return c;
}
