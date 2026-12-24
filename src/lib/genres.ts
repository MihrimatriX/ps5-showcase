/**
 * Turkish names for IGDB's genres, themes and game modes (IGDB only has English), and for TMDB's genres in the movie store.
 * Shared by src/lib/igdb.ts, which Node also runs directly, so only erasable TypeScript here.
 */
import type { Lang } from "./types";

const TR: Record<string, string> = {
  // genres
  "Point-and-click": "Tıkla ve ilerle",
  Fighting: "Dövüş",
  Shooter: "Nişancı",
  Music: "Müzik",
  Platform: "Platform",
  Puzzle: "Bulmaca",
  Racing: "Yarış",
  "Real Time Strategy (RTS)": "Gerçek zamanlı strateji",
  "Role-playing (RPG)": "Rol yapma (RPG)",
  Simulator: "Simülasyon",
  Sport: "Spor",
  Strategy: "Strateji",
  "Turn-based strategy (TBS)": "Sıra tabanlı strateji",
  Tactical: "Taktik",
  "Hack and slash/Beat 'em up": "Aksiyon dövüş",
  "Quiz/Trivia": "Bilgi yarışması",
  Pinball: "Pinball",
  Adventure: "Macera",
  Indie: "Bağımsız",
  Arcade: "Arcade",
  "Visual Novel": "Görsel roman",
  "Card & Board Game": "Kart ve masa oyunu",
  MOBA: "MOBA",
  Game: "Oyun",
  // themes
  Action: "Aksiyon",
  Fantasy: "Fantastik",
  "Science fiction": "Bilim kurgu",
  Horror: "Korku",
  Thriller: "Gerilim",
  Survival: "Hayatta kalma",
  Historical: "Tarihî",
  Stealth: "Gizlilik",
  Comedy: "Komedi",
  Business: "İşletme",
  Drama: "Dram",
  "Non-fiction": "Gerçekçi",
  Sandbox: "Serbest dünya",
  Educational: "Eğitici",
  Kids: "Çocuk",
  "Open world": "Açık dünya",
  Warfare: "Savaş",
  Party: "Parti",
  Mystery: "Gizem",
  Romance: "Romantik",
  // movie genres not covered above, as TMDB translates them
  Animation: "Animasyon",
  Crime: "Suç",
  Documentary: "Belgesel",
  Family: "Aile",
  History: "Tarih",
  "Science Fiction": "Bilim-Kurgu",
  "TV Movie": "TV film",
  War: "Savaş",
  Western: "Vahşi Batı",
  // game modes
  "Single player": "Tek oyunculu",
  Multiplayer: "Çok oyunculu",
  "Co-operative": "Eşli",
  "Split screen": "Bölünmüş ekran",
  "Massively Multiplayer Online (MMO)": "Devasa çok oyunculu (MMO)",
  "Battle Royale": "Battle Royale",
};

export const trName = (en: string) => TR[en] ?? en;

/** A genre, theme or mode in the console's language. Names without a translation (a movie's cast) stay as they are. */
export const tagName = (en: string, lang: Lang) => (lang === "tr" ? trName(en) : en);
