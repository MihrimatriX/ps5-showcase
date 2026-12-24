"use client";
/** The PlayStation Store and its movie twin: Latest, Collections and Browse, with search and the wishlist on the right. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useConsole } from "@/lib/console";
import { tagName } from "@/lib/genres";
import { forMovie, pick } from "@/lib/i18n";
import { navProps, useColumns, useGrid, useScrollToFocus, useTabFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import { catalogs, type Shelf } from "@/lib/store";
import type { Project } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { Icon } from "../Icons";
import { PageShell, PageTabs, usePageInput } from "../PageShell";
import { Logo, Wordmark, formatPrice } from "../ui";

type Tab = "latest" | "collections" | "browse" | "wishlist";
/** wide: big pictures with tags and a price. tile: covers. genre: what Browse narrows the grid down to. grid: covers in lines. */
type Block = { key: string; title: string; kind: "wide" | "tile" | "grid"; items: Project[] } | { key: string; title: string; kind: "genre"; items: { id: string; art?: Project }[] };

export function StorePage({ shelf, go }: { shelf: Shelf; go: Go }) {
  const { t, x, lang, owns, award, progress, find } = useConsole();
  const films = shelf === "movies";
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => award("curious"), [award]);
  const [tab, setTab] = useState<Tab>("latest");
  const [genre, setGenre] = useState<string | null>(null);
  const cols = useColumns([[760, 3]], 6);

  const forSale = catalogs[shelf].filter((p) => p.price);
  const out = forSale.filter((p) => p.status !== "dev");
  // The catalog is ordered by rating. What you don't own yet comes first.
  const top = [...out].sort((a, b) => Number(owns(a)) - Number(owns(b)));
  const count = new Map<string, number>();
  forSale.forEach((p) => p.genre.en.split(" · ").forEach((g) => count.set(g, (count.get(g) ?? 0) + 1)));
  const genres = [...count].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([g]) => g);
  const inGenre = (g: string) => top.filter((p) => p.genre.en.split(" · ").includes(g));
  const wished = progress.wishlist.flatMap((id) => find(id) ?? []).filter((p) => (p.kind === "movie") === films);

  const blocks: Block[] = (
    {
      latest: [
        { key: "featured", title: t("store.featured"), kind: "wide", items: top.filter((p) => !owns(p)).slice(0, 8) },
        { key: "new", title: x("Yeni çıkanlar", "New releases"), kind: "tile", items: [...out].sort((a, b) => b.year - a.year) },
        { key: "soon", title: t("store.soon"), kind: "wide", items: forSale.filter((p) => p.status === "dev") },
        { key: "top", title: t("store.top"), kind: "tile", items: top },
      ],
      collections: genres.map((g) => ({ key: g, title: tagName(g, lang), kind: "tile", items: inGenre(g) })),
      browse: [
        { key: "genres", title: x("Türe göre göz at", "Browse by genre"), kind: "genre", items: genres.map((g) => ({ id: g, art: inGenre(g).find((p) => p.hero) })) },
        { key: "all", title: `${genre ? tagName(genre, lang) : x("Tümü", "All")}: ${genre ? inGenre(genre).length : forSale.length}`, kind: "grid", items: genre ? inGenre(genre) : forSale },
      ],
      wishlist: [{ key: "wished", title: `${x("İstek listen", "Your wishlist")}: ${wished.length}`, kind: "grid", items: wished }],
    } satisfies Record<Tab, Block[]>
  )[tab].filter((b) => b.items.length);

  const tabs: { id: Tab; label: string }[] = [
    { id: "latest", label: x("En yeniler", "Latest") },
    { id: "collections", label: x("Koleksiyonlar", "Collections") },
    { id: "browse", label: x("Göz at", "Browse") },
  ];
  const tools = [
    { icon: "search-solid", label: t("search.title"), run: () => go({ to: "search" }) },
    { icon: wished.length ? "heart-full" : "heart", label: x("İstek listesi", "Wishlist"), run: () => setTab("wishlist") },
  ];

  // Navigation rows: the tabs, then one per shelf, or one per line of a grid.
  const starts: number[] = [];
  const rows = [tabs.length + tools.length];
  for (const b of blocks) {
    starts.push(rows.length);
    if (b.kind === "grid") for (let i = 0; i < b.items.length; i += cols) rows.push(Math.min(cols, b.items.length - i));
    else rows.push(b.items.length);
  }
  const grid = useGrid(rows, { r: 1, c: 0 });
  useScrollToFocus(scrollRef, grid.pos);
  useTabFocus(grid.pos, tabs, setTab);

  const activate = (pos: Pos) => {
    sound.select();
    if (pos.r === 0) return pos.c < tabs.length ? setTab(tabs[pos.c].id) : tools[pos.c - tabs.length].run();
    const k = starts.findLastIndex((s) => s <= pos.r);
    const b = blocks[k];
    if (b.kind === "genre") return setGenre((g) => (g === b.items[pos.c].id ? null : b.items[pos.c].id));
    go({ to: "game", project: b.items[(pos.r - starts[k]) * cols + pos.c] });
  };
  usePageInput(
    grid,
    go,
    activate,
    true,
    (a) => {
      if (a !== "l1" && a !== "r1") return false;
      const n = tabs.findIndex((q) => q.id === tab) + (a === "l1" ? -1 : 1);
      if (tabs[n]) (sound.move(), setTab(tabs[n].id), grid.focus(0, n));
      return true;
    },
    // Typing anywhere in the store starts a search.
    (e) => e.type === "char" && go({ to: "search", q: e.ch }),
  );
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  const price = (p: Project) => <span className={`store-price ${owns(p) ? "is-owned" : ""}`}>{owns(p) ? t("store.owned") : formatPrice(p.price!, lang)}</span>;
  const tile = (p: Project, nav: object) => (
    <button key={p.id} className="store-item" {...nav}>
      <span className="lib-art">
        <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
        <Logo text={p.title} spec={p.logo} className="tile-logo" />
      </span>
      <span className="store-name">{p.title}</span>
      {price(p)}
    </button>
  );
  const wide = (p: Project, nav: object) => (
    <button key={p.id} className="store-wide" {...nav}>
      <span className="store-wide-art">
        <CoverArt src={p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
        <Wordmark p={p} />
      </span>
      <span className="store-tags">
        {!films && <b>PS5</b>}
        {[...p.genre.en.split(" · "), ...(films ? [] : p.tech)].slice(0, 5).map((g) => (
          <i key={g}>{tagName(g, lang)}</i>
        ))}
      </span>
      <span className="store-text">{pick(lang, p.tagline)}</span>
      {price(p)}
    </button>
  );
  const body = (b: Block, r: number): ReactNode => {
    if (b.kind === "grid")
      return (
        <div className="store-grid" style={{ ["--cols" as string]: cols }}>
          {b.items.map((p, i) => tile(p, np(r + Math.floor(i / cols), i % cols)))}
        </div>
      );
    return (
      <div className="row-scroll" data-row-scroll>
        {b.kind === "genre"
          ? b.items.map((g, i) => (
              <button key={g.id} className={`store-genre ${genre === g.id ? "is-active" : ""}`} {...np(r, i)}>
                {g.art && <CoverArt src={g.art.hero} seed={g.art.id} motif={g.art.motif} palette={g.art.palette} />}
                <strong>{tagName(g.id, lang)}</strong>
                {genre === g.id && <Icon name="check" />}
              </button>
            ))
          : b.items.map((p, i) => (b.kind === "wide" ? wide : tile)(p, np(r, i)))}
      </div>
    );
  };

  return (
    <PageShell
      className="store"
      scrollRef={scrollRef}
      go={go}
      icon={films ? "film-solid" : "bag-solid"}
      title={t(forMovie("store", films))}
      bg={<div className="store-bg" />}
      tabs={
        <>
          <PageTabs tabs={tabs} tab={tab} nav={(i) => np(0, i)} />
          <div className="page-tools">
            {tools.map((q, i) => (
              <button key={q.label} className="icon-btn" aria-label={q.label} title={q.label} {...np(0, tabs.length + i)}>
                <Icon name={q.icon} />
              </button>
            ))}
          </div>
        </>
      }
    >
      {blocks.map((b, k) => (
        <section key={b.key} className="page-section">
          <h2>{b.title}</h2>
          {body(b, starts[k])}
        </section>
      ))}
      {tab === "wishlist" && !wished.length && (
        <div className="empty-state">
          <Icon name="heart" />
          <strong>{x("İstek listen boş", "Your wishlist is empty")}</strong>
          <small className="muted">{x("Bir oyunun sayfasındaki kalp düğmesi onu buraya ekler.", "The heart button on a game's page adds it here.")}</small>
        </div>
      )}
      <p className="page-note">{t("store.demo")}</p>
    </PageShell>
  );
}
