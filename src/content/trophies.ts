/** Every trophy on the console: the ones for exploring it, plus those of the games that have a trophy list. */
import type { L, Tier, Trophy } from "@/lib/types";
import { games } from "./catalog";

/** Earned by using the console. "platinum" comes by itself once the rest are in. */
export const consoleTrophies: Trophy[] = [
  { id: "hello", tier: "bronze", name: { tr: "Hoş geldin", en: "Welcome" }, detail: { tr: "Konsola giriş yap", en: "Sign in to the console" } },
  { id: "first-play", tier: "bronze", name: { tr: "İlk oyun", en: "First game" }, detail: { tr: "Bir oyun başlat", en: "Start a game" } },
  { id: "explorer", tier: "silver", name: { tr: "Kaşif", en: "Explorer" }, detail: { tr: "Üç farklı oyun başlat", en: "Start three different games" } },
  { id: "curious", tier: "bronze", name: { tr: "Meraklı", en: "Curious" }, detail: { tr: "Mağazaya göz at", en: "Browse the store" } },
  { id: "wisher", tier: "bronze", name: { tr: "Dilek tut", en: "Make a wish" }, detail: { tr: "İstek listene bir şey ekle", en: "Add something to your wishlist" } },
  { id: "shopper", tier: "bronze", name: { tr: "Müşteri", en: "Customer" }, detail: { tr: "Mağazadan bir oyun ya da film al", en: "Buy a game or a movie from the store" } },
  { id: "downloader", tier: "bronze", name: { tr: "Kurulum tamam", en: "Ready to play" }, detail: { tr: "Bir oyunun indirmesini bitir", en: "Finish downloading a game" } },
  { id: "librarian", tier: "bronze", name: { tr: "Kütüphaneci", en: "Librarian" }, detail: { tr: "Kütüphaneye göz at", en: "Browse the library" } },
  { id: "photographer", tier: "bronze", name: { tr: "Fotoğrafçı", en: "Photographer" }, detail: { tr: "Bir ekran görüntüsü al", en: "Take a screenshot" } },
  { id: "social", tier: "bronze", name: { tr: "Selam!", en: "Say hi" }, detail: { tr: "Bir arkadaşına mesaj gönder", en: "Send a friend a message" } },
  { id: "listener", tier: "bronze", name: { tr: "Kulak ver", en: "Listen up" }, detail: { tr: "Müzik uygulamasında bir parça çal", en: "Play a track in the Music app" } },
  { id: "decorator", tier: "bronze", name: { tr: "Dekoratör", en: "Decorator" }, detail: { tr: "Sistem temasını değiştir", en: "Change the system theme" } },
  { id: "polyglot", tier: "bronze", name: { tr: "Çok dilli", en: "Polyglot" }, detail: { tr: "Konsolun dilini değiştir", en: "Change the console's language" } },
  { id: "identity", tier: "silver", name: { tr: "Bu benim", en: "That's me" }, detail: { tr: "Adını ya da profil resmini değiştir", en: "Change your name or your picture" } },
  { id: "power-nap", tier: "silver", name: { tr: "Şekerleme", en: "Power nap" }, detail: { tr: "Dinlenme moduna gir", en: "Enter rest mode" } },
  { id: "platinum", tier: "platinum", name: { tr: "Tam tur", en: "Grand tour" }, detail: { tr: "Diğer tüm konsol kupalarını kazan", en: "Earn every other console trophy" } },
];

export const tierName: Record<Tier, L> = {
  platinum: { tr: "Platin kupa", en: "Platinum trophy" },
  gold: { tr: "Altın kupa", en: "Gold trophy" },
  silver: { tr: "Gümüş kupa", en: "Silver trophy" },
  bronze: { tr: "Bronz kupa", en: "Bronze trophy" },
};

export type TrophySet = { id: string; title: L | string; trophies: Trophy[] };

export const trophySets: TrophySet[] = [
  { id: "console", title: { tr: "Konsol kupaları", en: "Console trophies" }, trophies: consoleTrophies },
  ...games.filter((g) => g.trophies.length).map((g) => ({ id: g.id, title: g.title, trophies: g.trophies })),
];

export const allTrophies = trophySets.flatMap((s) => s.trophies);
export const findTrophy = (id: string) => allTrophies.find((x) => x.id === id);

export type Earned = Record<string, string>;

/** Earned trophies per tier. */
export function countTiers(earned: Earned) {
  const n: Record<Tier, number> = { platinum: 0, gold: 0, silver: 0, bronze: 0 };
  for (const x of allTrophies) if (earned[x.id]) n[x.tier]++;
  return n;
}

const POINTS: Record<Tier, number> = { bronze: 15, silver: 30, gold: 90, platinum: 300 };
const PER_LEVEL = 60;

/** Trophy level from points, like the console's: a platinum is worth twenty bronzes. */
export function trophyLevel(counts: Record<Tier, number>) {
  const points = (Object.keys(counts) as Tier[]).reduce((s, k) => s + counts[k] * POINTS[k], 0);
  return { level: 1 + Math.floor(points / PER_LEVEL), progress: ((points % PER_LEVEL) / PER_LEVEL) * 100 };
}

/** The cup next to a level. The console changes it every 300 levels; the trophies here are worth about a third of that in all. */
export const levelTier = (level: number): Tier => (level > 75 ? "platinum" : level > 50 ? "gold" : level > 25 ? "silver" : "bronze");

/** Share of a set that's earned, 0..100. */
export const setProgress = (trophies: Trophy[], earned: Earned) => (trophies.length ? (trophies.filter((x) => earned[x.id]).length / trophies.length) * 100 : 0);
