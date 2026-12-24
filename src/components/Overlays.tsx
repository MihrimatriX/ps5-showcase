"use client";
/** Everything that opens over a screen: the control center, the Create menu, the idle dimmer, links and trailers. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { friends, presence } from "@/content/friends";
import { countTiers, levelTier, trophyLevel } from "@/content/trophies";
import { useBattery } from "@/lib/battery";
import { canShoot, useCaptures } from "@/lib/captures";
import { useConsole, useNotifications, useNowPlaying, type Note } from "@/lib/console";
import { useDisk } from "@/lib/disk";
import { percent, pick } from "@/lib/i18n";
import { useLayer } from "@/lib/input";
import type { Go, Nav } from "@/lib/routes";
import { sound, tracks } from "@/lib/sound";
import { catalogs } from "@/lib/store";
import type { Project } from "@/lib/types";
import { CoverArt } from "./CoverArt";
import { Icon, TrophyIcon } from "./Icons";
import { Avatar, Clock, NoteArt, Switch, timeAgo } from "./ui";

const icons = ["home", "switcher", "notifications", "gamebase", "downloads", "music", "sound", "accessories", "accessibility", "profile", "power"] as const;
type IconId = (typeof icons)[number];

type PItem = {
  key: string;
  label: string;
  hint?: string;
  icon?: string;
  art?: ReactNode;
  /** Shows a switch; confirm flips it. */
  toggle?: boolean;
  /** Shows a 0..max bar; left/right change it. */
  slider?: { value: number; max: number; set: (v: number) => void };
  run?: () => void;
};

/** One of the big cards above the icons: a picture with a badge, a figure on it if there's one, and two lines of text. */
type Card = { key: string; small: string; title: string; art: ReactNode; badge: ReactNode; figure?: string; run: () => void };

/** Where a notification leads. */
const noteTarget = (n: Note, find: (id: string) => Project | undefined): Nav => {
  const game = n.ref ? find(n.ref) : undefined;
  if (n.kind === "message") return { to: "gamebase", friend: n.ref };
  if (n.kind === "capture") return { to: "gallery" };
  if (n.kind === "trophy") return { to: "trophies" };
  return game ? { to: "game", project: game } : { to: "settings", category: "storage" };
};

export function ControlCenter({ current, clock, onClose, go }: { /** The game on screen, if one is. */ current: Project | null; /** False over home, whose own clock is in the same corner. */ clock: boolean; onClose: () => void; go: Go }) {
  const c = useConsole();
  const { t, x, lang, earned, running, find } = c;
  const notes = useNotifications();
  const playing = useNowPlaying();
  const disk = useDisk();
  const [row, setRow] = useState(1);
  const [col, setCol] = useState(0);
  const [sub, setSub] = useState<IconId | null>(null);
  const [subIdx, setSubIdx] = useState(0);
  const [closing, setClosing] = useState(false);
  const battery = useBattery();
  const captures = useCaptures();
  const cardsRef = useRef<HTMLDivElement>(null);

  // Opening the notifications list marks them as read.
  useEffect(() => {
    if (sub === "notifications" && notes.unread) c.markSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub]);

  const close = () => {
    sound.back();
    setClosing(true);
    setTimeout(onClose, 220);
  };

  // Games you started lately, the running one first.
  const recent = useMemo(() => {
    const list = c.opened.flatMap((id) => find(id) ?? []).filter((p) => p.kind !== "movie" && p.id !== running?.id);
    return (running ? [running, ...list] : list).slice(0, 5);
  }, [c.opened, find, running]);
  const online = friends.map((f) => ({ f, now: presence(f) })).filter(({ now }) => now.online);
  const queue = disk.queue();
  const pads = Array.from(navigator.getGamepads?.() ?? []).flatMap((q) => (q ? [q.id.replace(/\s*\(.*/, "") || x("Kablosuz kumanda", "Wireless controller")] : []));
  const musicName = playing.theme ? `${find(playing.theme)?.title ?? ""} · ${x("Tema", "Theme")}` : pick(lang, tracks[playing.track].name);

  const items: Record<IconId, PItem[]> = {
    home: [],
    switcher: recent.length
      ? [
          ...recent.map((p) => ({
            key: p.id,
            label: p.title,
            hint: p.id === running?.id ? t("running") : pick(lang, p.genre),
            art: <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />,
            run: () => go({ to: "play", project: p }),
          })),
          ...(running ? [{ key: "close", label: t("closeGame"), hint: running.title, icon: "stop", run: () => go({ to: "close-game" }) }] : []),
        ]
      : [{ key: "none", label: x("Henüz bir oyun başlatmadın", "You haven't started a game yet"), hint: x("Kütüphaneyi aç", "Open the library"), icon: "grid", run: () => go({ to: "library", shelf: "games" }) }],
    notifications: notes.list.length
      ? [
          ...notes.list.slice(0, 6).map((n) => ({
            key: n.id,
            label: pick(lang, n.title),
            hint: `${pick(lang, n.body)} · ${timeAgo(n.at, lang)}`,
            art: (
              <span className={`pop-note ${n.tier ? `tier-${n.tier}` : ""}`}>
                <NoteArt note={n} />
              </span>
            ),
            run: () => go(noteTarget(n, find)),
          })),
          { key: "clear", label: x("Tümünü temizle", "Clear all"), icon: "trash", run: () => c.clearNotifications() },
        ]
      : [{ key: "none", label: t("cc.noNotifications"), icon: "bell" }],
    gamebase: [
      ...online.slice(0, 4).map(({ f, now }) => ({ key: f.id, label: f.name, hint: now.game?.title ?? t("online"), art: <Avatar id={f.avatar} size="sm" />, run: () => go({ to: "gamebase", friend: f.id }) })),
      { key: "all", label: x("Game Base'i aç", "Open Game Base"), icon: "chat", run: () => go({ to: "gamebase" }) },
    ],
    downloads: [
      ...queue.slice(0, 4).flatMap((id) => {
        const p = find(id);
        const paused = disk.state(id) === "paused";
        return p
          ? [
              {
                key: id,
                label: p.title,
                hint: `${percent(Math.floor(disk.progress(id)), lang)} · ${paused ? x("Duraklatıldı", "Paused") : disk.state(id) === "queued" ? x("Sırada", "Waiting") : x(`${disk.eta(id)} sn kaldı`, `${disk.eta(id)} s left`)}`,
                art: <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />,
                run: () => disk.setPaused(id, !paused),
              },
            ]
          : [];
      }),
      { key: "all", label: queue.length ? x("Tüm indirmeler", "All downloads") : x("Süren indirme yok", "Nothing is downloading"), hint: queue.length ? undefined : x("İndirmeleri aç", "Open downloads"), icon: "download", run: () => go({ to: "downloads" }) },
    ],
    music: [
      { key: "play", label: c.music ? x("Duraklat", "Pause") : x("Çal", "Play"), hint: musicName, icon: c.music ? "pause" : "play", run: () => c.setPref("music", !c.music) },
      { key: "next", label: x("Sonraki parça", "Next track"), hint: pick(lang, tracks[(playing.track + 1) % tracks.length].name), icon: "next", run: () => sound.nextTrack(1) },
      { key: "themes", label: x("Oyun temaları", "Game themes"), toggle: c.gameThemes, run: () => c.setPref("gameThemes", !c.gameThemes) },
      { key: "app", label: x("Müzik uygulaması", "Music app"), icon: "headphones", run: () => go({ to: "music" }) },
    ],
    accessories: [
      ...pads.map((name, i) => ({ key: `pad${i}`, label: name, hint: battery ? percent(battery.level * 100, lang) : t("online"), icon: "pad-solid" })),
      ...(pads.length ? [] : [{ key: "none", label: x("Klavye, fare veya dokunmatik", "Keyboard, mouse or touch"), hint: x("Kumanda bağlı değil", "No controller connected"), icon: "pad-solid" }]),
      { key: "haptics", label: x("Titreşim", "Vibration"), toggle: c.haptics, run: () => c.setPref("haptics", !c.haptics) },
      { key: "settings", label: x("Aksesuar ayarları", "Accessory settings"), icon: "gear", run: () => go({ to: "settings", category: "accessories" }) },
    ],
    accessibility: [
      { key: "motion", label: x("Hareketi azalt", "Reduce motion"), toggle: c.reducedMotion, run: () => c.setPref("reducedMotion", !c.reducedMotion) },
      { key: "contrast", label: x("Yüksek kontrast", "High contrast"), toggle: c.contrast, run: () => c.setPref("contrast", !c.contrast) },
      { key: "text", label: x("Büyük yazı", "Large text"), toggle: c.textSize === "large", run: () => c.setPref("textSize", c.textSize === "large" ? "normal" : "large") },
    ],
    sound: [
      { key: "volume", label: x("Ses seviyesi", "Volume"), icon: c.volume ? "volume" : "mute", slider: { value: c.volume, max: 10, set: (v) => (c.setPref("volume", v), sound.move()) } },
      { key: "sfx", label: t("cc.sound"), toggle: c.sfx, run: () => c.setPref("sfx", !c.sfx) },
      { key: "settings", label: x("Ses ayarları", "Sound settings"), icon: "gear", run: () => go({ to: "settings", category: "sound" }) },
    ],
    profile: [
      { key: "me", label: c.nameOf(c.user), hint: x("Profili gör", "View profile"), art: <Avatar id={c.user.avatar} size="sm" />, run: () => go({ to: "profile" }) },
      { key: "trophies", label: t("trophies"), icon: "trophy", run: () => go({ to: "trophies" }) },
      { key: "users", label: x("Kullanıcı değiştir", "Switch user"), icon: "users", run: () => go({ to: "users" }) },
    ],
    power: [
      { key: "rest", label: t("power.rest"), icon: "moon", run: () => go({ to: "power", mode: "rest" }) },
      { key: "off", label: t("power.off"), icon: "power", run: () => go({ to: "power", mode: "off" }) },
      { key: "restart", label: t("power.restart"), icon: "restart", run: () => go({ to: "power", mode: "restart" }) },
    ],
  };
  const subItems = sub ? items[sub] : [];

  const iconLabel: Record<IconId, string> = {
    home: t("cc.home"),
    switcher: x("Değiştirici", "Switcher"),
    notifications: t("cc.notifications"),
    gamebase: "Game Base",
    downloads: x("İndirmeler", "Downloads"),
    music: t("cc.music"),
    sound: x("Ses", "Sound"),
    accessories: x("Aksesuarlar", "Accessories"),
    accessibility: x("Erişilebilirlik", "Accessibility"),
    profile: x("Profil", "Profile"),
    power: t("cc.power"),
  };
  const iconName: Record<IconId, string> = {
    home: "home-solid",
    switcher: "switcher",
    notifications: "bell-solid",
    gamebase: "faces-solid",
    downloads: "download-solid",
    music: "music-solid",
    sound: c.volume && c.sfx ? "volume-solid" : "mute-solid",
    accessories: "pad-solid",
    accessibility: "access-solid",
    profile: "users",
    power: "power-solid",
  };
  const badge: Partial<Record<IconId, number>> = { notifications: notes.unread, downloads: queue.length };

  const runIcon = (i: number) => {
    const id = icons[i];
    sound.select();
    if (id === "home") return go({ to: "home" });
    setSub(sub === id ? null : id);
    setSubIdx(0);
  };

  const runItem = (it: PItem) => {
    if (it.slider) return;
    if (!it.run) return sound.error();
    sound.select();
    it.run();
  };

  const { level, progress } = trophyLevel(countTiers(earned));
  const art = (p: Project, src = p.hero ?? p.cover) => <CoverArt src={src} seed={p.id} motif={p.motif} palette={p.palette} className="cc-card-art" />;
  const cover = (p: Project) => <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />;
  const last = running ?? recent[0];
  const shot = captures.list.find((s) => s.user === c.user.id && s.kind === "image");
  const news = catalogs.games.find((p) => p.price && !c.owns(p));
  const cards: Card[] = [
    ...(last
      ? [
          {
            key: "game",
            small: current ? t("cc.nowPlaying") : running ? t("resume") : x("Son oynanan", "Last played"),
            title: last.title,
            art: art(last, last.screenshots?.[0]),
            badge: cover(last),
            // With the game on screen its card only closes this panel.
            run: () => (current ? onClose() : go({ to: "play", project: last })),
          },
        ]
      : []),
    ...(shot ? [{ key: "shot", small: x("Son oluşturulan", "Recently created"), title: x("Yeni ekran görüntüsü", "New screenshot"), art: <img src={captures.url(shot)} alt="" className="cc-card-art" draggable={false} />, badge: <Icon name="camera" />, run: () => go({ to: "gallery" }) }] : []),
    { key: "trophies", small: `${x("Seviye", "Level")} ${level}`, title: t("trophies"), figure: percent(progress, lang), art: <span className="cc-card-art cc-art-trophies"><TrophyIcon tier={levelTier(level)} /></span>, badge: <Icon name="trophy-solid" />, run: () => go({ to: "trophies" }) },
    ...(news ? [{ key: "store", small: t("store"), title: news.title, art: art(news), badge: <Icon name="bag-solid" />, run: () => go({ to: "game", project: news }) }] : []),
    {
      key: "music",
      small: c.music ? x("Çalıyor", "Playing") : t("cc.music"),
      title: musicName,
      art: (
        <span className={`cc-card-art cc-art-music ${c.music ? "is-playing" : ""}`}>
          {c.music ? (
            <span className="eq" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : (
            <Icon name="play" />
          )}
        </span>
      ),
      badge: <Icon name="music-solid" />,
      run: () => c.setPref("music", !c.music),
    },
  ];
  const runCard = (i: number) => {
    sound.select();
    cards[i].run();
  };
  // Keys and pads bring the focused card into view; a mouse is already on it.
  useEffect(() => {
    if (row === 0 && document.documentElement.dataset.input !== "pointer") cardsRef.current?.children[col]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [row, col]);

  useLayer((a) => {
    if (sub) {
      const it = subItems[subIdx];
      if (a === "up" && subIdx > 0) (sound.move(), setSubIdx(subIdx - 1));
      else if (a === "down" && subIdx < subItems.length - 1) (sound.move(), setSubIdx(subIdx + 1));
      else if ((a === "left" || a === "right") && it?.slider) {
        const v = Math.max(0, Math.min(it.slider.max, it.slider.value + (a === "left" ? -1 : 1)));
        if (v !== it.slider.value) it.slider.set(v);
      } else if (a === "left" || a === "right") {
        // Move to the neighbouring icon and open its card, like sliding along the bar.
        const n = col + (a === "left" ? -1 : 1);
        if (n >= 0 && n < icons.length) {
          sound.move();
          setCol(n);
          setSub(icons[n] === "home" ? null : icons[n]);
          setSubIdx(0);
        }
      } else if (a === "down" || a === "back") (sound.back(), setSub(null));
      else if (a === "confirm" && it) runItem(it);
      else if (a === "home") close();
      return;
    }
    if (a === "back" || a === "home") return close();
    if (a === "up" && row === 1) (sound.move(), setRow(0), setCol(0));
    else if (a === "down" && row === 0) (sound.move(), setRow(1), setCol(0));
    else if (a === "left" && col > 0) (sound.move(), setCol(col - 1));
    else if (a === "right" && col < (row === 0 ? cards.length : icons.length) - 1) (sound.move(), setCol(col + 1));
    else if (a === "confirm") row === 0 ? runCard(col) : runIcon(col);
  });

  const pointer = () => document.documentElement.dataset.input === "pointer";
  const focusCard = (i: number) => pointer() && !sub && (setRow(0), setCol(i));
  const focusIcon = (i: number) => pointer() && !sub && (setRow(1), setCol(i));

  return (
    <div className={`cc ${closing ? "is-closing" : ""} ${sub ? "has-pop" : ""}`}>
      <div className="cc-backdrop" onClick={close} />
      {clock && <Clock />}
      <div className="cc-panel">
        <div className="cc-cards" ref={cardsRef}>
          {cards.map((card, i) => (
            <button key={card.key} className={`cc-card ${row === 0 && col === i ? "is-focus" : ""}`} onMouseEnter={() => focusCard(i)} onClick={() => runCard(i)}>
              {card.art}
              <span className="cc-card-badge">{card.badge}</span>
              {card.figure && <b className="cc-card-figure">{card.figure}</b>}
              <span className="cc-card-body">
                <small>{card.small}</small>
                <strong>{card.title}</strong>
              </span>
            </button>
          ))}
        </div>
        <div className="cc-bar-row">
          <div className="cc-icons">
            {icons.map((id, i) => (
              <div key={id} className={`cc-icon-wrap cc-wrap-${id}`}>
                {sub === id && (
                  <div className="cc-pop" role="menu" aria-label={iconLabel[id]}>
                    <h4>{iconLabel[id]}</h4>
                    {items[id].map((it, k) => (
                      <button
                        key={it.key}
                        role="menuitem"
                        className={`cc-pop-item ${k === subIdx ? "is-focus" : ""} ${it.run || it.slider ? "" : "is-static"}`}
                        onMouseEnter={() => setSubIdx(k)}
                        onClick={(e) => {
                          setSubIdx(k);
                          if (it.slider) {
                            const r = (e.currentTarget.querySelector(".cc-slider") as HTMLElement | null)?.getBoundingClientRect();
                            if (r) it.slider.set(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * it.slider.max));
                          } else runItem(it);
                        }}
                      >
                        {it.art ? <span className="cc-pop-art">{it.art}</span> : it.icon ? <Icon name={it.icon} className={it.icon === "plus" ? "rot45" : ""} /> : null}
                        <span className="cc-pop-text">
                          {it.label}
                          {it.hint && <small>{it.hint}</small>}
                          {it.slider && (
                            <span className="cc-slider">
                              <span style={{ width: `${(it.slider.value / it.slider.max) * 100}%` }} />
                            </span>
                          )}
                        </span>
                        {it.toggle !== undefined && <Switch on={it.toggle} />}
                        {it.slider && <b className="cc-pop-num">{it.slider.value}</b>}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className={`cc-icon ${row === 1 && col === i ? "is-focus" : ""} ${sub === id ? "is-open" : ""} ${id === "music" && c.music ? "is-on" : ""}`}
                  aria-label={iconLabel[id]}
                  onMouseEnter={() => focusIcon(i)}
                  onClick={() => (setRow(1), setCol(i), runIcon(i))}
                >
                  {id === "profile" ? <Avatar id={c.user.avatar} size="sm" /> : id === "switcher" && last ? <span className="cc-icon-game">{cover(last)}</span> : <Icon name={iconName[id]} />}
                  {!!badge[id] && <span className="cc-badge">{badge[id]}</span>}
                  {id === "accessories" && battery && (
                    <span className={`cc-battery ${battery.charging ? "is-charging" : ""}`}>
                      <Icon name="battery" />
                      <i style={{ width: `${battery.level * 62}%` }} />
                    </span>
                  )}
                </button>
                <span className="cc-icon-label">{iconLabel[id]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ create menu */

const clip = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The Create button's menu: screenshots and clips, then sharing the console itself. */
export function CreateMenu({ title, onClose, onShot, onRecord, go }: { title: string; onClose: () => void; onShot: () => void; onRecord: () => void; go: Go }) {
  const { t, x } = useConsole();
  const captures = useCaptures();
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const url = location.href.split("#")[0];
  const items: { key: string; icon: string; label: string; run: () => void | Promise<void> }[] = [
    ...(canShoot() ? [{ key: "shot", icon: "camera", label: x("Ekran görüntüsü al", "Take screenshot"), run: onShot }] : []),
    captures.recording !== null
      ? { key: "record", icon: "stop", label: x("Kaydı bitir", "Stop recording"), run: onRecord }
      : {
          key: "record",
          icon: "record",
          label: x("Kaydı başlat", "Start recording"),
          run: () => (captures.canRecord ? onRecord() : (sound.error(), setDone(x("Video yalnızca Lumen Rush oynarken kaydedilir", "Video can only be recorded while playing Lumen Rush")))),
        },
    { key: "gallery", icon: "image", label: t("gallery"), run: () => go({ to: "gallery" }) },
    {
      key: "copy",
      icon: "link",
      label: x("Bağlantıyı kopyala", "Copy link"),
      run: async () => {
        try {
          await navigator.clipboard.writeText(url);
          setDone(x("Bağlantı panoya kopyalandı", "Link copied to the clipboard"));
        } catch {
          setDone(url);
        }
      },
    },
    ...("share" in navigator
      ? [
          {
            key: "share",
            icon: "share",
            label: x("Paylaş", "Share"),
            run: async () => {
              try {
                await navigator.share({ title, url });
                onClose();
              } catch {
                /* cancelled */
              }
            },
          },
        ]
      : []),
    {
      key: "full",
      icon: "fullscreen",
      label: x("Tam ekran", "Full screen"),
      run: async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
          onClose();
        } catch {
          setDone(x("Tarayıcı tam ekrana izin vermedi", "The browser refused full screen"));
        }
      },
    },
  ];
  useLayer((a) => {
    if (a === "left" && idx > 0) (sound.move(), setIdx(idx - 1));
    else if (a === "right" && idx < items.length - 1) (sound.move(), setIdx(idx + 1));
    else if (a === "confirm") (sound.select(), void items[idx].run());
    else if (a === "back" || a === "home" || a === "down") (sound.back(), onClose());
  });
  return (
    <div className="create" onClick={(e) => e.target === e.currentTarget && (sound.back(), onClose())}>
      <div className="create-bar" role="menu" aria-label={x("Oluştur", "Create")}>
        <span className="create-title">
          <Icon name="camera" />
          {x("Oluştur", "Create")}
        </span>
        <div className="create-items">
          {items.map((it, i) => (
            <button key={it.key} className={`create-item ${i === idx ? "is-focus" : ""}`} onMouseEnter={() => setIdx(i)} onClick={() => (sound.select(), void it.run())}>
              <span className="create-icon">
                <Icon name={it.icon} />
              </span>
              <span>{it.label}</span>
            </button>
          ))}
        </div>
        {done && <span className="create-done">{done}</span>}
      </div>
    </div>
  );
}

/** Shown over everything while a clip records. */
export function RecordingBadge() {
  const captures = useCaptures();
  const { x } = useConsole();
  if (captures.recording === null) return null;
  return (
    <button className="rec-badge" onClick={() => captures.stop()} aria-label={x("Kaydı bitir", "Stop recording")}>
      <i />
      {clip(captures.recording)}
    </button>
  );
}

/* ------------------------------------------------------------------ idle dimmer */

/** The screen dims after a while without input; the first press only wakes it. */
export function Dimmer({ onWake }: { onWake: () => void }) {
  useLayer(() => onWake());
  return <div className="dimmer" onPointerDown={onWake} onWheel={onWake} />;
}

/* ------------------------------------------------------------------ link splash */

export function LinkSplash({ url, title, blocked, onClose }: { url: string; title: string; /** The browser stopped the new tab: offer a link to press instead. */ blocked: boolean; onClose: () => void }) {
  const { t } = useConsole();
  useEffect(() => {
    if (blocked) return;
    const id = setTimeout(onClose, 1500);
    return () => clearTimeout(id);
  }, [blocked, onClose]);
  useLayer((a) => {
    if (a === "back" || a === "home") (sound.back(), onClose());
    else if (a === "confirm" && blocked) {
      window.open(url, "_blank", "noopener");
      onClose();
    }
  });
  return (
    <div className="splash" onClick={onClose}>
      <div className="splash-card">
        <span className="spinner" />
        <strong>{title}</strong>
        <small>{t("leaving")}</small>
        {blocked && (
          <a className="btn-play" href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => (e.stopPropagation(), onClose())}>
            <Icon name="external" />
            {t("open")}
          </a>
        )}
      </div>
    </div>
  );
}

/** A game's trailer with sound and controls, over everything (the "Trailer" button). Back or a click outside closes it. */
export function VideoPlayer({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  const { t } = useConsole();
  useLayer((a) => {
    if (a === "back" || a === "home") (sound.back(), onClose());
  });
  // The synthesized music would play over the trailer's own sound.
  useEffect(() => {
    const was = sound.music;
    if (was) sound.setMusic(false);
    return () => {
      if (was) sound.setMusic(true);
    };
  }, []);
  return (
    <div className="video-player" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="video-frame" onClick={(e) => e.stopPropagation()}>
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
      </div>
      <div className="video-bar" onClick={(e) => e.stopPropagation()}>
        <strong>{title}</strong>
        <button className="btn-pill" onClick={() => (sound.back(), onClose())}>
          <Icon name="plus" className="rot45" />
          {t("store.close")}
        </button>
      </div>
    </div>
  );
}
