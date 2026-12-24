/** Everywhere a screen or an overlay can send the player. src/components/Console.tsx carries these out. */
import type { Shelf } from "./store";
import type { Project } from "./types";

export type Nav =
  /** A game's or movie's own page; with "shot", that screenshot is open. */
  | { to: "game"; project: Project; shot?: number }
  /** Start a game, or go back to it when it's already running. */
  | { to: "play"; project: Project; /** Straight to looking around, past the menu. */ tour?: boolean }
  | { to: "close-game" }
  | { to: "library" | "store"; shelf: Shelf }
  | { to: "home" | "downloads" | "gallery" | "music" | "trailers" | "users" | "cc" | "back" }
  | { to: "settings"; category?: string }
  /** With a set's id: that set's own page. */
  | { to: "trophies"; set?: string }
  /** `q`: what was typed before the search opened. */
  | { to: "search"; q?: string }
  /** Without a friend: the player's own profile, or the friends list. */
  | { to: "profile" | "gamebase"; friend?: string }
  | { to: "link"; url: string; title: string }
  | { to: "video"; id: string; title: string }
  | { to: "power"; mode: "rest" | "off" | "restart" };

export type Go = (n: Nav) => void;
