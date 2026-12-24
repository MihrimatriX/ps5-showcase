"use client";
/** Searching the stores beyond the synced catalogs: IGDB and TMDB through the API routes, or their snapshots on Pages. */
import { useEffect, useState } from "react";
import { games, movies } from "@/content/catalog";
import type { Project } from "./types";

/** The two things the console sells and keeps: games (Games tab) and movies (Movies tab). */
export type Shelf = "games" | "movies";
export const catalogs: Record<Shelf, Project[]> = { games, movies };
export const shelfOf = (p: Project): Shelf => (p.kind === "movie" ? "movies" : "games");

/**
 * Where there is no server (the GitHub Pages build), each store is a snapshot the deploy downloads from IGDB or TMDB
 * (scripts/sync-store.mjs) next to the page. scripts/build-preview.mjs turns this on; the Next app asks its API routes.
 */
const SNAPSHOTS = !!process.env.STORE_SNAPSHOTS;
const snapshotFile: Record<Shelf, string> = { games: "store.json", movies: "movies.json" };
const snapshots: Partial<Record<Shelf, Promise<Project[]>>> = {};

/** Downloaded once and shared by every search; a failed download is retried by the next one. */
function loadSnapshot(shelf: Shelf) {
  return (snapshots[shelf] ??= fetch(snapshotFile[shelf])
    .then((r) => r.json() as Promise<Project[]>)
    .catch((e) => {
      delete snapshots[shelf];
      throw e;
    }));
}

/** "Marvel's Spider-Man 2" → "marvelsspiderman2": case, accents, spaces and punctuation don't matter. */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Games in the snapshot whose title holds every typed word ("spiderman", "god war", "ragnarok"), at most 20.
 * Titles that start with what was typed come first ("halo" → Halo Infinite), then the file's most-rated-first order.
 */
function matchGames(games: Project[], term: string): Project[] {
  const words = term.split(/\s+/).map(fold).filter(Boolean);
  if (!words.length) return [];
  const whole = words.join("");
  return games
    .map((g) => ({ g, key: fold(g.title) }))
    .filter(({ key }) => words.every((w) => key.includes(w)))
    .sort((a, b) => Number(!a.key.startsWith(whole)) - Number(!b.key.startsWith(whole)))
    .slice(0, 20)
    .map(({ g }) => g);
}

async function searchStore(shelf: Shelf, term: string, signal: AbortSignal): Promise<Project[]> {
  if (SNAPSHOTS) return matchGames(await loadSnapshot(shelf), term);
  // /api/games answers { games }, /api/movies { movies }.
  const res = await fetch(`/api/${shelf}?q=${encodeURIComponent(term)}`, { signal });
  return ((await res.json()) as Record<Shelf, Project[]>)[shelf];
}

/**
 * Store search beyond the synced catalog: IGDB or TMDB through /api/games and /api/movies, or the snapshots above.
 * Debounced; titles already in the catalog are left out. Comes back empty when neither is reachable (the preview
 * opened as a file, the service down).
 */
export function useStoreSearch(q: string, shelf: Shelf = "games") {
  const term = q.trim();
  const [state, setState] = useState<{ games: Project[]; loading: boolean }>({ games: [], loading: false });
  // Start the snapshot download when a search box opens, so the first results don't wait for it.
  useEffect(() => {
    if (SNAPSHOTS) loadSnapshot(shelf).catch(() => {});
  }, [shelf]);
  useEffect(() => {
    if (term.length < 2) return setState({ games: [], loading: false });
    setState((s) => ({ ...s, loading: true }));
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const games = await searchStore(shelf, term, ctrl.signal);
        if (ctrl.signal.aborted) return;
        const known = new Set(catalogs[shelf].map((p) => p.id));
        setState({ games: games.filter((g) => !known.has(g.id)), loading: false });
      } catch {
        if (!ctrl.signal.aborted) setState({ games: [], loading: false });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [term, shelf]);
  return state;
}

