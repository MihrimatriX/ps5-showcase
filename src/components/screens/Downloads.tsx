"use client";
/** The downloads list: what's on its way, and what's in the library but not on the disk. */
import { useEffect, useRef } from "react";
import { freeSpace, isInstalled, useConsole, useLibrary } from "@/lib/console";
import { gameSize, useDisk } from "@/lib/disk";
import { navProps, useGrid, useScrollToFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import { CoverArt } from "../CoverArt";
import { Icon } from "../Icons";
import { PageShell, usePageInput } from "../PageShell";
import { AmbientBg, InstallBar, fileSize } from "../ui";

export function DownloadsPage({ go }: { go: Go }) {
  const { x, lang, find, install } = useConsole();
  const disk = useDisk();
  const library = useLibrary();
  const scrollRef = useRef<HTMLDivElement>(null);
  const queue = disk.queue().flatMap((id) => find(id) ?? []);
  const waiting = library.filter((p) => !isInstalled(p) && p.status !== "dev" && disk.state(p.id) === "none");

  const grid = useGrid([...queue.map(() => 3), waiting.length]);
  // A finished download leaves the list: keep the focus on something that exists.
  const rows = queue.length;
  useEffect(() => {
    if (grid.pos.r > rows || (grid.pos.r === rows && !waiting.length)) grid.setPos({ r: Math.max(0, rows - 1), c: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, waiting.length]);
  useScrollToFocus(scrollRef, grid.pos);
  const activate = ({ r, c }: Pos) => {
    const p = queue[r];
    if (!p) {
      const q = waiting[c];
      if (q) (sound.select(), install(q));
      return;
    }
    if (c === 0) (sound.select(), disk.setPaused(p.id, disk.state(p.id) !== "paused"));
    else if (c === 1) (sound.select(), go({ to: "game", project: p }));
    else (sound.back(), disk.remove(p.id));
  };
  usePageInput(grid, go, activate);
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  return (
    <PageShell className="downloads" scrollRef={scrollRef} go={go} bg={<AmbientBg />} icon="download-solid" title={x("İndirmeler ve kopyalamalar", "Downloads and Uploads")}>
      <p className="muted">{x(`${fileSize(freeSpace(), lang)} boş alan`, `${fileSize(freeSpace(), lang)} free`)}</p>
      {queue.length === 0 && (
        <div className="empty-state">
          <Icon name="download" />
          <strong>{x("Süren bir indirme yok", "Nothing is downloading")}</strong>
          <small className="muted">{x("Mağazadan aldığın oyunlar burada görünür.", "Games you get from the store show up here.")}</small>
        </div>
      )}
      <div className="dl-list">
        {queue.map((p, r) => {
          const paused = disk.state(p.id) === "paused";
          return (
            <div key={p.id} className="dl">
              <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} className="dl-art" />
              <span className="dl-body">
                <strong>{p.title}</strong>
                <InstallBar id={p.id} />
                <small className="muted">
                  {fileSize((gameSize(p) * disk.progress(p.id)) / 100, lang)} / {fileSize(gameSize(p), lang)}
                </small>
              </span>
              <button className="btn-round" aria-label={paused ? x("Sürdür", "Resume") : x("Duraklat", "Pause")} {...np(r, 0)}>
                <Icon name={paused ? "play" : "pause"} />
              </button>
              <button className="btn-round" aria-label={x("Oyun sayfası", "Game page")} {...np(r, 1)}>
                <Icon name="info" />
              </button>
              <button className="btn-round" aria-label={x("İptal et", "Cancel")} {...np(r, 2)}>
                <Icon name="plus" className="rot45" />
              </button>
            </div>
          );
        })}
      </div>
      {waiting.length > 0 && (
        <section className="page-section">
          <h2>{x("Kütüphanende, indirilmeyi bekliyor", "In your library, not downloaded")}</h2>
          <div className="row-scroll" data-row-scroll>
            {waiting.map((p, i) => (
              <button key={p.id} className="store-item" {...np(rows, i)}>
                <span className="lib-art">
                  <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
                  <span className="lib-badge">
                    <Icon name="download" />
                  </span>
                </span>
                <span className="store-name">{p.title}</span>
                <span className="store-price">{fileSize(gameSize(p), lang)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
