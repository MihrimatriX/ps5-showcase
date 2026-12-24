/** Everything the console can play: the pack-in game, the games synced from IGDB and the movies synced from TMDB. */
import type { Project, Trophy } from "@/lib/types";
import { art } from "./art";
import { games as synced } from "./games";
import { turkish } from "./games.tr";
import { lumenRush } from "./lumen";

export { movies } from "./movies";

const inTurkish = (p: Project): Project => {
  const tr = turkish[p.id];
  return tr ? { ...p, tagline: { ...p.tagline, tr: tr[0] }, description: { ...p.description, tr: tr.join(" ") } } : p;
};

const withArt = (p: Project): Project => {
  const a = art[p.id];
  return a ? { ...p, hero: a.hero ?? p.hero, logo: a.type ?? p.logo } : p;
};

/** Every real game has the same short list: what there is to do with it on this console. The platinum comes by itself. */
const trophiesOf = (id: string): Trophy[] => [
  { id: `${id}:platinum`, tier: "platinum", name: { tr: "Hepsi tamam", en: "All of it" }, detail: { tr: "Bu oyunun diğer tüm kupalarını kazan", en: "Earn every other trophy in this game" } },
  { id: `${id}:start`, tier: "bronze", name: { tr: "Yolculuk başlıyor", en: "The journey begins" }, detail: { tr: "Oyunu ilk kez başlat", en: "Start the game for the first time" } },
  { id: `${id}:tour`, tier: "bronze", name: { tr: "Manzara turu", en: "Sightseer" }, detail: { tr: "Dünyasını gezerken bütün görüntüleri gör", en: "See every picture while looking around" } },
  { id: `${id}:shot`, tier: "silver", name: { tr: "Hatıra", en: "Worth keeping" }, detail: { tr: "Oyundayken ekran görüntüsü al", en: "Take a screenshot in the game" } },
  { id: `${id}:time`, tier: "gold", name: { tr: "Müdavim", en: "Regular" }, detail: { tr: "Oyunda toplam 10 dakika geçir", en: "Spend 10 minutes in the game" } },
];

const real = synced.map((p) => ({ ...withArt(inTurkish(p)), trophies: trophiesOf(p.id) }));
const owned = (p: Project) => p.owned !== false;

/** The games on the console come first, then the pack-in game, then what the store sells. */
export const games: Project[] = [...real.filter(owned), lumenRush, ...real.filter((p) => !owned(p))];
