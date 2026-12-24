"use client";
/** What there is to do with a title right now: the cards the console calls activities. The home screen and the title's own page show them. */
import { setProgress } from "@/content/trophies";
import { isInstalled, useConsole } from "@/lib/console";
import { percent, pick } from "@/lib/i18n";
import type { Nav } from "@/lib/routes";
import type { Project } from "@/lib/types";
import { playtime } from "./ui";

/** Seconds each picture stays while looking around in a game. */
export const SLIDE = 7;

export type Activity = { key: string; title: string; note: string; nav?: Nav; /** A bar along the bottom, 0..100. */ done?: number };

export function useActivities(p: Project | null): Activity[] {
  const { x, lang, earned, owns, progress, running } = useConsole();
  if (!p) return [];
  // Films have facts to tell instead, and the pack-in game its own rules.
  if (p.kind === "movie") return p.features.map((f, i) => ({ key: `f${i}`, title: pick(lang, f.body), note: pick(lang, f.title) }));
  if (p.builtin) return p.features.map((f, i) => ({ key: `f${i}`, title: pick(lang, f.title), note: pick(lang, f.body) }));
  const list: Activity[] = [];
  const pictures = 1 + (p.screenshots?.length ?? 0);
  const played = progress.seconds[p.id];
  if (owns(p) && isInstalled(p) && p.status !== "dev") {
    list.push({
      key: "play",
      title: running?.id === p.id ? x("Kaldığın yerden sürdür", "Pick up where you left off") : played ? x("Oynamaya devam et", "Continue playing") : x("Oyuna başla", "Start playing"),
      note: played ? x(`${playtime(played, lang)} oynadın`, `${playtime(played, lang)} played`) : x("Yeni oyun", "New game"),
      nav: { to: "play", project: p },
    });
    if (pictures > 1) {
      const min = Math.max(1, Math.round((pictures * SLIDE) / 60));
      list.push({ key: "tour", title: x("Dünyasını gez", "Look around its world"), note: x(`Yaklaşık ${min} dk`, `About ${min} min`), nav: { to: "play", project: p, tour: true } });
    }
  }
  if (p.trophies.length && owns(p)) {
    const done = setProgress(p.trophies, earned);
    list.push({ key: "trophies", title: x("Kupa avı", "Trophy hunt"), note: x(`${percent(done, lang)} tamamlandı`, `${percent(done, lang)} complete`), nav: { to: "trophies", set: p.id }, done });
  }
  if (p.trailer) list.push({ key: "trailer", title: x("Resmî fragman", "Official trailer"), note: x("Video", "Video"), nav: { to: "video", id: p.trailer, title: p.title } });
  if (pictures > 1) list.push({ key: "shots", title: x("Oyundan görüntüler", "Pictures from the game"), note: x(`${pictures - 1} görüntü`, `${pictures - 1} pictures`), nav: { to: "game", project: p, shot: 0 } });
  return list;
}
