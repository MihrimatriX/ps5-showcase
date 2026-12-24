export type Lang = "tr" | "en";
/** A string in both languages. */
export type L = Record<Lang, string>;

/** Procedural cover art styles (see src/components/CoverArt.tsx). */
export type Motif = "orbit" | "grid" | "waves" | "shards" | "rings" | "dunes" | "city" | "circuit";

export type LogoFont = "orbitron" | "bebas" | "righteous" | "playfair" | "space" | "sans";

export type Tier = "bronze" | "silver" | "gold" | "platinum";

export interface Logo {
  font: LogoFont;
  /** Uppercase + wide tracking, like most game logos. */
  caps?: boolean;
  /** Two colors for a gradient fill; omit for white. */
  gradient?: [string, string];
}

/** What it takes is in `detail`; who has it is in the player's progress (src/lib/console.tsx). */
export interface Trophy {
  id: string;
  tier: Tier;
  name: L;
  detail: L;
}

/** A game or a movie: everything the home screen, the store and its own page show. */
export interface Project {
  id: string;
  /** "movie" for films (Movies tab, from TMDB); missing means a game. */
  kind?: "movie";
  title: string;
  tagline: L;
  genre: L;
  year: number;
  /** dev: not out yet, so it can be pre-ordered but not played. */
  status: "live" | "dev";
  /** Background, mid tone, accent. */
  palette: [string, string, string];
  motif: Motif;
  logo: Logo;
  description: L;
  /** "Activities" cards: release date, publisher, modes… */
  features: { title: L; body: L }[];
  /** Tags; the leading cast for movies. */
  tech: string[];
  /** Developer, or the director for movies. */
  role: L;
  trophies: Trophy[];
  /** demo: trailer, repo: store or TMDB page. */
  links: { demo?: string; repo?: string };
  /** Real images; generated art is used when missing. */
  cover?: string;
  hero?: string;
  /** The title as a transparent picture, and its width / height. Games have theirs in src/content/art.ts. */
  wordmark?: { src: string; ratio: number };
  screenshots?: string[];
  /** YouTube video id of the trailer that plays behind the key art. */
  trailer?: string;
  /** Critic + user score, 0..100. */
  rating?: number;
  /** Store price in USD; games without one are not for sale. */
  price?: number;
  /** false for store-only games the player hasn't bought yet. Missing means owned. */
  owned?: boolean;
  /** A game that really runs inside the console (components/games) and comes installed with it. */
  builtin?: boolean;
}

/** A local player on this console. */
export interface User {
  id: string;
  /** Empty for the first player until they pick a name (shown as "Player 1"). */
  name: string;
  /** Id from src/content/avatars.ts. */
  avatar: string;
}
