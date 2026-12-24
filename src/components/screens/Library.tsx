"use client";
/** The game and movie libraries: tabs on top, "Filter and sort" in the margin, square covers five to a row. */
import { useEffect, useRef, useState } from "react";
import { isInstalled, useConsole, useLibrary } from "@/lib/console";
import { gameSize, useDisk } from "@/lib/disk";
import { forMovie } from "@/lib/i18n";
import { navProps, useColumns, useGrid, useScrollToFocus, useTabFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Shelf } from "@/lib/store";
import type { Project } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { Picker } from "../Dialogs";
import { Icon } from "../Icons";
import { PageShell, PageTabs, usePageInput } from "../PageShell";
import { AmbientBg, InstallBar, Logo, fileSize } from "../ui";

const SORTS = ["recent", "name", "size"] as const;
type Tab = "installed" | "all";

/** A square cover with what's going on with it; the focused one tells its name. The home screen's library tile shows the same ones. */
export function LibCover({ p, note = "", nav }: { p: Project; note?: string; nav: object }) {
  const { running } = useConsole();
  const disk = useDisk();
  const remote = !isInstalled(p);
  return (
    <button className={`lib-item ${remote ? "is-remote" : ""}`} aria-label={p.title} {...nav}>
      <span className="lib-art">
        <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
        <Logo text={p.title} spec={p.logo} className="tile-logo" />
        {remote && disk.state(p.id) === "none" && p.status !== "dev" && <Icon name="download-solid" className="lib-mark" />}
        {running?.id === p.id && <span className="tile-running" />}
        <InstallBar id={p.id} />
        <span className="lib-note">
          <small>{note}</small>
          <strong>{p.title}</strong>
        </span>
      </span>
    </button>
  );
}

export function LibraryPage({ shelf, go }: { shelf: Shelf; go: Go }) {
  const { t, x, lang, award } = useConsole();
  const disk = useDisk();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLButtonElement>(null);
  useEffect(() => award("librarian"), [award]);
  const all = useLibrary(shelf);
  const films = shelf === "movies";
  const [tab, setTab] = useState<Tab>(films ? "all" : "installed");
  const [sort, setSort] = useState<(typeof SORTS)[number]>("recent");
  const [sorting, setSorting] = useState(false);
  /** The sort button sits in the left margin, outside the grid: left of any row's first cover. */
  const [margin, setMargin] = useState(false);
  const here = (id: string) => disk.state(id) !== "none";
  const list = tab === "installed" ? all.filter((p) => isInstalled(p) || here(p.id)) : [...all];
  // "recent" is the order the library already comes in.
  if (sort === "name") list.sort((a, b) => a.title.localeCompare(b.title, lang));
  if (sort === "size") list.sort((a, b) => gameSize(b) - gameSize(a));
  const sortName = { recent: x("En son oynanan", "Most recent"), name: x("Ad (A - Z)", "Name (A - Z)"), size: x("Boyut", "Size") };

  // Movies stream, so they have no "installed" tab and no sizes to sort by.
  const tabs: { id: Tab; label: string }[] = films
    ? [{ id: "all", label: x("Koleksiyonun", "Your Collection") }]
    : [
        { id: "installed", label: x("Yüklü", "Installed") },
        { id: "all", label: x("Koleksiyonun", "Your Collection") },
      ];
  const cols = useColumns([[760, 3]], 5);
  const lines = Math.ceil(list.length / cols);
  const grid = useGrid([tabs.length, ...Array.from({ length: lines }, (_, r) => Math.min(cols, list.length - r * cols))], { r: list.length ? 1 : 0, c: 0 });
  useScrollToFocus(scrollRef, grid.pos);
  useTabFocus(grid.pos, tabs, setTab);

  const openSort = () => (sound.select(), setSorting(true));
  const activate = (pos: Pos) => {
    if (pos.r === 0) return sound.select(), setTab(tabs[pos.c].id);
    const p = list[(pos.r - 1) * cols + pos.c];
    if (p) (sound.select(), go({ to: "game", project: p }));
  };
  usePageInput(grid, go, activate, !sorting, (a) => {
    // L1 / R1 switch between the tabs from anywhere on the page.
    if (a === "l1" || a === "r1") {
      const n = tabs.findIndex((q) => q.id === tab) + (a === "l1" ? -1 : 1);
      if (tabs[n]) (sound.move(), setMargin(false), setTab(tabs[n].id), grid.focus(0, n));
      return true;
    }
    if (margin && a === "confirm") return openSort(), true;
    if (margin && a !== "back") return sound.move(), setMargin(false), true;
    if (a === "left" && grid.pos.r > 0 && grid.pos.c === 0) return sound.move(), setMargin(true), true;
    return false;
  });
  const np = (r: number, c: number) => navProps(margin ? { r: -1, c: -1 } : grid.pos, r, c, (r, c) => (setMargin(false), grid.focus(r, c)), () => activate({ r, c }));

  const overlay = sorting && (
    <Picker
      title={x("Sırala", "Sort by")}
      at={sortRef.current?.offsetParent ? sortRef.current : null}
      side="left"
      options={SORTS.filter((s) => !films || s !== "size").map((s) => ({ label: sortName[s], value: s }))}
      value={sort}
      onClose={() => setSorting(false)}
      onPick={(v) => (setSort(v as typeof sort), setSorting(false))}
    />
  );

  return (
    <PageShell className="library" scrollRef={scrollRef} overlay={overlay} go={go} bg={<AmbientBg />} icon={films ? "film-solid" : "library-solid"} title={t(forMovie("library", films))} tabs={<PageTabs tabs={tabs} tab={tab} nav={(i) => np(0, i)} />}>
      <button ref={sortRef} className={`lib-sort ${margin ? "is-focus" : ""}`} onClick={openSort} aria-label={x("Sırala", "Sort by")}>
        <Icon name="sort" />
      </button>
      <div className="lib-bar">
        <span>{tab === "installed" ? x("Konsol depolaması", "Console storage") : x("Tümü", "All")}: {list.length}</span>
        <button onClick={openSort}>
          {x("Sırala", "Sort by")}: {sortName[sort]}
        </button>
      </div>
      {list.length === 0 && <p className="empty muted">{films ? x("Henüz filmin yok. Film Mağazası'ndan aldıkların burada görünür.", "No movies yet. The ones you get from the Movie Store show up here.") : x("Yüklü oyun yok.", "No installed games.")}</p>}
      <section className="lib-grid" style={{ ["--cols" as string]: cols }}>
        {list.map((p, i) => (
          // Everything here is owned; only a pre-order needs a word about it.
          <LibCover
            key={p.id}
            p={p}
            note={p.status === "dev" ? t("status.dev") : sort === "size" && !films ? fileSize(gameSize(p), lang) : tab === "all" && !films && isInstalled(p) ? x("Yüklü", "Installed") : ""}
            nav={np(1 + Math.floor(i / cols), i % cols)}
          />
        ))}
      </section>
    </PageShell>
  );
}
