"use client";
/** The welcome hub: the widgets the home screen shows while its "Welcome" tile is selected. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { friends, presence } from "@/content/friends";
import { countTiers, trophyLevel } from "@/content/trophies";
import { useBattery } from "@/lib/battery";
import { useCaptures } from "@/lib/captures";
import { freeSpace, isInstalled, useConsole, useLibrary } from "@/lib/console";
import { CAPACITY, useDisk } from "@/lib/disk";
import { percent } from "@/lib/i18n";
import type { Nav } from "@/lib/routes";
import { catalogs } from "@/lib/store";
import type { Project, Tier } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { Icon, TrophyIcon } from "../Icons";
import { Avatar, InstallBar, ProgressRing, fileSize, playtime } from "../ui";

/** Re-render once a minute, for things that depend on the clock (who's online). */
export function useMinute() {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}

export type Widget = { key: string; tall?: boolean; nav: Nav; art?: Project; shot?: string; body: ReactNode };

const Head = ({ icon, children, extra }: { icon: string; children: ReactNode; extra?: ReactNode }) => (
  <span className="widget-head">
    <Icon name={icon} />
    <strong>{children}</strong>
    {extra && <span className="widget-extra">{extra}</span>}
  </span>
);

/** Columns of two, a tall and a short one taking turns, in reading order down each column. */
export function useWidgets(): Widget[] {
  const { t, x, lang, user, earned, progress, owns, running, find } = useConsole();
  const disk = useDisk();
  const gallery = useCaptures();
  const library = useLibrary();
  const battery = useBattery();
  useMinute();

  const online = friends.map((f) => ({ f, now: presence(f) })).filter(({ now }) => now.online);
  const counts = countTiers(earned);
  const { level, progress: toNext } = trophyLevel(counts);
  const free = freeSpace();
  const queue = disk.queue();
  // The library starts with what was played last.
  const last = running ?? library.find(isInstalled);
  const played = !!last && progress.opened.includes(last.id);
  const mine = gallery.list.filter((c) => c.user === user.id);
  const shot = mine.find((c) => c.kind === "image");
  const forSale = useMemo(() => catalogs.games.filter((p) => p.price && p.status !== "dev" && !owns(p)), [owns]);

  // The wishlist, or until there is one the store's best in the genre played (or owned) most.
  const wish = progress.wishlist.flatMap((id) => find(id) ?? [])[0];
  const pick = useMemo(() => {
    const mostPlayed = library.filter((p) => progress.opened.includes(p.id));
    const n = new Map<string, number>();
    for (const p of mostPlayed.length ? mostPlayed : library) for (const g of p.genre.en.split(" · ")) n.set(g, (n.get(g) ?? 0) + 1);
    const top = [...n].sort((a, b) => b[1] - a[1]).map(([g]) => g);
    // The first one is on the store widget already.
    const rest = forSale.slice(1);
    return top.map((g) => rest.find((p) => p.genre.en.includes(g))).find(Boolean) ?? rest[0];
  }, [library, progress.opened, forSale]);

  const wanted = wish ?? pick;
  const list: (Widget | null | undefined)[] = [
    {
      key: "friends",
      tall: true,
      nav: { to: "gamebase" },
      body: (
        <>
          <Head icon="faces-solid" extra={<span className="widget-online">{online.length}</span>}>
            {x("Çevrimiçi arkadaşlar", "Online friends")}
          </Head>
          <span className="widget-people">
            {online.slice(0, 4).map(({ f }) => (
              <Avatar key={f.id} id={f.avatar} size="lg" />
            ))}
          </span>
          <span className="widget-text">{online.length ? online.map(({ f }) => f.name).join(", ") : x("Şu an çevrimiçi kimse yok.", "Nobody is online right now.")}</span>
        </>
      ),
    },
    forSale[0] && {
      key: "store",
      nav: { to: "store", shelf: "games" },
      art: forSale[0],
      body: (
        <>
          <Head icon="bag-solid">{t("store")}</Head>
          <span className="widget-text">{forSale[0].title}</span>
        </>
      ),
    },
    {
      key: "access",
      nav: { to: "settings", category: "accessibility" },
      body: (
        <>
          <Head icon="access-solid">{x("Erişilebilirlik", "Accessibility")}</Head>
          <span className="widget-text">{x("PS5'ini kendine göre ayarla.", "Make your PS5 more usable for you.")}</span>
        </>
      ),
    },
    {
      key: "trophies",
      tall: true,
      nav: { to: "trophies" },
      body: (
        <>
          <Head icon="trophy-solid" extra={x(`Toplam: ${Object.keys(earned).length}`, `Total: ${Object.keys(earned).length}`)}>
            {t("trophies")}
          </Head>
          <span className="widget-cups">
            {(["platinum", "gold", "silver", "bronze"] as Tier[]).map((tier) => (
              <span key={tier}>
                <TrophyIcon tier={tier} />
                {counts[tier]}
              </span>
            ))}
          </span>
          <span className="widget-level">
            {x("Seviye", "Level")} {level}
            <span>{percent(toNext, lang)}</span>
          </span>
          <span className="level-bar">
            <span style={{ width: `${toNext}%` }} />
          </span>
        </>
      ),
    },
    {
      key: "status",
      nav: { to: "settings", category: "storage" },
      body: (
        <span className="widget-rings">
          {battery && (
            <span>
              <ProgressRing value={battery.level * 100} size="lg">
                <Icon name="pad-solid" />
              </ProgressRing>
              {percent(battery.level * 100, lang)}
            </span>
          )}
          <span>
            <ProgressRing value={(1 - free / CAPACITY) * 100} size="lg">
              <Icon name="storage" />
            </ProgressRing>
            {x(`${fileSize(free, lang)} boş`, `${fileSize(free, lang)} free`)}
          </span>
        </span>
      ),
    },
    wanted && {
      key: "wishlist",
      tall: true,
      nav: { to: "game", project: wanted },
      art: wanted,
      body: (
        <>
          <Head icon={wish ? "heart-full" : "star-solid"}>{wish ? x("İstek listesi", "Wishlist") : x("Sana göre", "For you")}</Head>
          <span className="widget-text">{wanted.title}</span>
        </>
      ),
    },
    last && {
      key: "last",
      tall: true,
      nav: { to: "play", project: last },
      art: last,
      body: (
        <>
          <Head icon="pad-solid">{running ? t("running") : played ? x("Kaldığın yer", "Where you left off") : x("Oynamaya hazır", "Ready to play")}</Head>
          <span className="widget-text">
            {last.title}
            {!!progress.seconds[last.id] && <small>{playtime(progress.seconds[last.id], lang)}</small>}
          </span>
        </>
      ),
    },
    queue[0]
      ? {
          key: "downloads",
          nav: { to: "downloads" },
          body: (
            <>
              <Head icon="download-solid" extra={queue.length > 1 ? queue.length : null}>
                {x("İndirmeler", "Downloads")}
              </Head>
              <InstallBar id={queue[0]} />
            </>
          ),
        }
      : {
          key: "captures",
          nav: { to: "gallery" },
          shot: shot && gallery.url(shot),
          body: (
            <>
              <Head icon="image">{t("gallery")}</Head>
              <span className="widget-text">{mine.length ? x(`${mine.length} görüntü ve klip`, `${mine.length} captures`) : x("Oluştur düğmesiyle ekran görüntüsü al.", "Take screenshots with the Create button.")}</span>
            </>
          ),
        },
  ];
  return list.filter((w) => !!w);
}

/** The hub's backdrop: contour lines and the outlines of the four shapes, faint on deep blue. */
export function HubArt() {
  const lines = Array.from({ length: 11 }, (_, i) => {
    const y = 180 + i * 62;
    const a = 46 + (i % 4) * 16;
    return `M-20 ${y + a * 0.6}C220 ${y - a} 380 ${y + a * 1.4} 620 ${y + a * 0.2}S1010 ${y - a * 1.5} 1240 ${y - a * 0.3}S1520 ${y + a} 1640 ${y - a}`;
  });
  const nest = [1, 0.8, 0.6, 0.4];
  return (
    <div className="ambient">
      <svg className="hub-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {lines.map((d, i) => (
          <path key={i} d={d} style={{ opacity: 0.1 + (i % 3) * 0.07 }} />
        ))}
        {nest.map((k) => (
          <g key={k} style={{ opacity: 0.12 + (1 - k) * 0.22 }}>
            <path d="M0-120 112 74H-112z" transform={`translate(1340 210) rotate(8) scale(${k})`} />
            <circle r="118" transform={`translate(560 420) scale(${k})`} />
            <rect x="-96" y="-96" width="192" height="192" rx="14" transform={`translate(760 150) rotate(-14) scale(${k})`} />
            <path d="M-110-70-70-110 0-40 70-110 110-70 40 0 110 70 70 110 0 40-70 110-110 70-40 0z" transform={`translate(1080 330) rotate(12) scale(${k})`} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function Welcome({ widgets, focus, onHover, onOpen }: { widgets: Widget[]; focus: number | null; onHover: (i: number) => void; onOpen: (i: number) => void }) {
  return (
    <section className="welcome" style={{ ["--c" as string]: Math.max(0, Math.floor((focus ?? 0) / 2) - 2) }}>
      {widgets.map((w, i) => (
        <button key={w.key} className={`widget widget-${w.key} ${w.tall ? "is-tall" : ""} ${w.art || w.shot ? "has-art" : ""} ${focus === i ? "is-focus" : ""}`} onMouseEnter={() => onHover(i)} onClick={() => onOpen(i)}>
          {w.art && <CoverArt src={w.art.hero ?? w.art.cover} seed={w.art.id} motif={w.art.motif} palette={w.art.palette} className="widget-art" />}
          {w.shot && <img src={w.shot} alt="" className="widget-art" draggable={false} />}
          <span className="widget-body">{w.body}</span>
        </button>
      ))}
    </section>
  );
}
