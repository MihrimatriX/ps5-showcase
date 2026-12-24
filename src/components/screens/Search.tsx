"use client";
/**
 * Full-screen search, like the console's: a query field, result rows, and an on-screen keyboard that works with a
 * controller. A physical keyboard types straight into the field; touch screens use the device's own keyboard.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { friends } from "@/content/friends";
import { useConsole } from "@/lib/console";
import { tagName } from "@/lib/genres";
import { pick } from "@/lib/i18n";
import { useLayer, type TextInput } from "@/lib/input";
import type { Go, Nav } from "@/lib/routes";
import { sound } from "@/lib/sound";
import { catalogs, useStoreSearch } from "@/lib/store";
import type { Project } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { Icon } from "../Icons";
import { Osk, useOsk } from "../Osk";
import { PageTop } from "../PageShell";
import { AmbientBg, Avatar, Hints, Logo } from "../ui";

type Result = { key: string; title: string; sub: string; /** Everything a query may match, in lower case. */ text: string; nav: Nav; project?: Project; icon?: string; avatar?: string };
type Row = { id: string; title: string; items: Result[] };

export function SearchScreen({ go, first = "" }: { go: Go; /** Typed before the search opened. */ first?: string }) {
  const { t, x, lang, opened, find } = useConsole();
  const [q, setQ] = useState(first);
  const [zone, setZone] = useState<"kb" | number>("kb");
  const [col, setCol] = useState<Record<number, number>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  /** True right after typing on a physical keyboard, so Enter means "search" rather than pressing the focused key. */
  const typed = useRef(false);
  const [touch] = useState(() => document.documentElement.dataset.input === "touch");

  useEffect(() => {
    if (touch) inputRef.current?.focus();
  }, [touch]);

  const lower = (s: string) => s.toLocaleLowerCase(lang);
  const all = useMemo(() => {
    const title = (p: Project): Result => ({
      key: `p-${p.id}`,
      title: p.title,
      sub: pick(lang, p.genre),
      // Title, genre, tags and the developer or director ("Insomniac" finds Spider-Man 2, "Nolan" finds Inception).
      text: lower([p.title, p.genre.tr, p.genre.en, p.role.en, ...p.tech, ...p.tech.map((q) => tagName(q, "tr"))].join(" ")),
      nav: { to: "game", project: p },
      project: p,
    });
    const app = (key: string, icon: string, name: string, words: string, nav: Nav): Result => ({ key, title: name, sub: x("Uygulama", "App"), text: lower(`${name} ${words}`), nav, icon });
    const setting = (category: string, icon: string, name: string, words: string): Result => ({ key: `s-${category}`, title: name, sub: t("settings.title"), text: lower(`${name} ${words} ${t("settings.title")}`), nav: { to: "settings", category }, icon });
    return {
      games: catalogs.games.map(title),
      movies: catalogs.movies.map(title),
      people: friends.map((f): Result => ({ key: f.id, title: f.name, sub: pick(lang, f.bio), text: lower(`${f.name} ${pick(lang, f.bio)}`), nav: { to: "profile", friend: f.id }, avatar: f.avatar })),
      apps: [
        app("a-gamebase", "chat", "Game Base", "arkadaş sohbet mesaj friends chat message", { to: "gamebase" }),
        app("a-gallery", "image", t("gallery"), "ekran görüntüsü video screenshot capture", { to: "gallery" }),
        app("a-music", "headphones", t("music"), "parça ses track song", { to: "music" }),
        app("a-trailers", "video", t("trailers"), "video", { to: "trailers" }),
        app("a-downloads", "download", x("İndirmeler", "Downloads"), "kurulum install", { to: "downloads" }),
        app("a-trophies", "trophy", t("trophies"), "platin platinum", { to: "trophies" }),
        setting("accessibility", "accessibility", x("Erişilebilirlik", "Accessibility"), "yazı kontrast hareket text contrast motion"),
        setting("sound", "volume", x("Ses", "Sound"), "müzik volume music"),
        setting("screen", "monitor", x("Ekran ve görüntü", "Screen and Video"), "tema fragman theme trailer fullscreen"),
        setting("captures", "camera", x("Yakalamalar", "Captures"), "oluştur create screenshot"),
        setting("notifications", "bell", x("Bildirimler", "Notifications"), "popup"),
        setting("users", "users", x("Kullanıcılar ve hesaplar", "Users and Accounts"), "ad resim name picture"),
        setting("system", "chip", x("Sistem", "System"), "dil sıfırla language reset"),
        setting("storage", "storage", x("Depolama", "Storage"), "disk sil delete space"),
      ],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, t, x]);

  // Games and movies beyond the catalogs, from IGDB and TMDB; they open in the store page with a Buy button.
  const remote = useStoreSearch(q);
  const remoteMovies = useStoreSearch(q, "movies");
  const rows: Row[] = useMemo(() => {
    const words = lower(q).split(/\s+/).filter(Boolean);
    const store = (list: Project[]): Result[] => list.map((p) => ({ key: `r-${p.id}`, title: p.title, sub: pick(lang, p.genre), text: "", nav: { to: "game", project: p }, project: p }));
    const found = (list: Result[]) => list.filter((r) => words.every((w) => r.text.includes(w)));
    const result = words.length
      ? [
          { id: "games", title: t("tab.games"), items: found(all.games) },
          { id: "store", title: t("store"), items: store(remote.games) },
          { id: "movies", title: t("tab.movies"), items: found(all.movies) },
          { id: "movie-store", title: t("store.movie"), items: store(remoteMovies.games) },
          { id: "people", title: x("Arkadaşlar", "Friends"), items: found(all.people) },
          { id: "apps", title: x("Uygulamalar ve ayarlar", "Apps and settings"), items: found(all.apps) },
        ]
      : [
          { id: "recent", title: x("Son açılanlar", "Recently opened"), items: store(opened.flatMap((id) => find(id) ?? []).slice(0, 10)) },
          { id: "games", title: t("tab.games"), items: all.games },
          { id: "movies", title: t("tab.movies"), items: all.movies },
          { id: "apps", title: x("Uygulamalar ve ayarlar", "Apps and settings"), items: all.apps },
        ];
    return result.filter((r) => r.items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, all, lang, opened, find, t, x, remote.games, remoteMovies.games]);

  // If the rows change under the focus (typing), keep the focus valid.
  useEffect(() => {
    if (zone !== "kb" && zone >= rows.length) setZone(rows.length ? rows.length - 1 : "kb");
  }, [rows, zone]);

  const type = (e: TextInput | { type: "clear" }) => setQ((v) => (e.type === "clear" ? "" : e.type === "backspace" ? v.slice(0, -1) : (v + e.ch).slice(0, 40)));
  const leave = () => (sound.back(), go({ to: "back" }));
  const done = () => (sound.move(), rows.length ? setZone(0) : leave());
  const osk = useOsk(type, done);
  const open = (r: Result) => (sound.select(), go(r.nav));
  const colOf = (r: number) => Math.min(col[r] ?? 0, (rows[r]?.items.length ?? 1) - 1);

  useLayer(
    (a) => {
      if (a === "home") return go({ to: "cc" });
      const wasTyping = typed.current;
      typed.current = false;
      if (a === "confirm" && wasTyping && zone === "kb") return done();
      if (a === "back") {
        if (zone !== "kb") return sound.back(), setZone("kb");
        if (q) return sound.back(), type({ type: "backspace" });
        return leave();
      }
      if (a === "triangle") return sound.move(), setQ("");
      if (zone === "kb") {
        // Up from the top row of keys goes to the results.
        if (!osk.act(a) && a === "up" && rows.length) (sound.move(), setZone(rows.length - 1));
        return;
      }
      const r = zone;
      const c = colOf(r);
      if (a === "left" && c > 0) (sound.move(), setCol({ ...col, [r]: c - 1 }));
      else if (a === "right" && c < rows[r].items.length - 1) (sound.move(), setCol({ ...col, [r]: c + 1 }));
      else if (a === "up" && r > 0) (sound.move(), setZone(r - 1));
      else if (a === "down") (sound.move(), setZone(r < rows.length - 1 ? r + 1 : "kb"));
      else if (a === "confirm") open(rows[r].items[c]);
    },
    true,
    { text: (e) => ((typed.current = true), type(e)) },
  );

  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zone === "kb" || document.documentElement.dataset.input === "pointer") return;
    const el = resultsRef.current?.querySelector<HTMLElement>(`[data-row="${zone}"] .is-focus`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [zone, col]);

  const pointer = () => document.documentElement.dataset.input === "pointer";
  const total = rows.reduce((s, r) => s + r.items.length, 0);

  return (
    <div className={`screen page search-app ${touch ? "is-touch" : ""}`}>
      <AmbientBg />
      <PageTop icon="search-solid" onBack={leave}>
        <label className={`search-field ${zone === "kb" ? "is-active" : ""}`}>
          <Icon name="search" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value.slice(0, 40))}
            onKeyDown={(e) => {
              if (e.key === "Enter") inputRef.current?.blur();
            }}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            enterKeyHint="search"
          />
          {q && (
            <button className="search-clear" onClick={() => (sound.back(), setQ(""))} aria-label={x("Temizle", "Clear")}>
              <Icon name="plus" className="rot45" />
            </button>
          )}
        </label>
      </PageTop>

      <div className="search-results" ref={resultsRef}>
        {q && total > 0 && <p className="search-count muted">{x(`"${q}" için ${total} sonuç`, `${total} results for "${q}"`)}</p>}
        {rows.length === 0 && (
          <div className="search-empty">
            <Icon name="search" />
            <strong>{remote.loading || remoteMovies.loading ? t("store.searching") : t("search.empty")}</strong>
            <small className="muted">{x("Başka bir oyun ya da film adı, tür, stüdyo veya yönetmen dene (ör. RPG, Insomniac, Nolan).", "Try another game or movie, genre, studio or director (e.g. RPG, Insomniac, Nolan).")}</small>
          </div>
        )}
        {rows.map((row, r) => (
          <section key={row.id} className="search-row" data-row={r}>
            <h3>{row.title}</h3>
            <div className="search-tiles">
              {row.items.map((it, i) => (
                <button
                  key={it.key}
                  className={`search-tile ${zone === r && colOf(r) === i ? "is-focus" : ""}`}
                  onMouseEnter={() => pointer() && (setZone(r), setCol({ ...col, [r]: i }))}
                  onClick={() => open(it)}
                >
                  <span className="search-art">
                    {it.project ? (
                      <>
                        <CoverArt src={it.project.cover} seed={it.project.id} motif={it.project.motif} palette={it.project.palette} />
                        <Logo text={it.project.title} spec={it.project.logo} className="tile-logo" />
                      </>
                    ) : (
                      <span className="search-app-icon">{it.avatar ? <Avatar id={it.avatar} size="lg" /> : <Icon name={it.icon!} />}</span>
                    )}
                  </span>
                  <span className="search-tile-text">
                    <strong>{it.title}</strong>
                    <small>{it.sub}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {!touch && <Osk osk={osk} active={zone === "kb"} onHover={() => setZone("kb")} />}
      <Hints extra={zone === "kb" && q ? x("Sil", "Delete") : undefined} />
    </div>
  );
}
