"use client";
/**
 * The console's storage and its download queue. One game downloads at a time, the rest wait, and progress survives a
 * reload. It lives outside React state because it ticks twice a second: only components that show it re-render (useDisk).
 * ponytail: nothing is really downloaded; the speed and the install sizes are made up.
 */
import { useEffect, useState } from "react";
import type { Project } from "./types";

/** What a PS5 with the 1 TB drive has free for games and data, in GB. */
export const CAPACITY = 842.2;
export const SYSTEM_SIZE = 28.4;
/** GB per second, so a game takes well under a minute. */
const SPEED = 1.6;
const TICK = 500;
const STORE = "ps5-disk.v1";

/** Install size in GB. IGDB has no sizes, so each game gets a stable 20–90 GB from its id. */
export function gameSize(p: Project) {
  if (p.builtin) return 1.2;
  let h = 0;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 20 + (h % 700) / 10;
}

type Entry = { got: number; size: number; paused?: boolean };
export type InstallState = "none" | "queued" | "downloading" | "paused" | "installed";

class Disk {
  /** By game id, oldest first: the order is the download queue. */
  private entries: Record<string, Entry> = {};
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private last = 0;
  private savedAt = 0;
  /** Called with the game's id when its download completes. */
  onDone: ((id: string) => void) | null = null;

  /** Restore the disk, or fill a new one with the games that come installed. */
  load(preinstalled: Project[]) {
    try {
      this.entries = JSON.parse(localStorage.getItem(STORE) || "null") ?? {};
    } catch {
      this.entries = {};
    }
    if (!Object.keys(this.entries).length) this.reset(preinstalled);
    else this.changed();
  }

  reset(preinstalled: Project[]) {
    this.entries = Object.fromEntries(preinstalled.map((p) => [p.id, { got: gameSize(p), size: gameSize(p) }]));
    this.changed();
  }

  /** The one that's downloading now: the first unfinished entry that isn't paused. */
  private current() {
    return Object.keys(this.entries).find((id) => this.entries[id].got < this.entries[id].size && !this.entries[id].paused);
  }

  state(id: string): InstallState {
    const e = this.entries[id];
    if (!e) return "none";
    if (e.got >= e.size) return "installed";
    if (e.paused) return "paused";
    return this.current() === id ? "downloading" : "queued";
  }

  entry(id: string) {
    return this.entries[id];
  }

  /** 0..100 */
  progress(id: string) {
    const e = this.entries[id];
    return e ? (e.got / e.size) * 100 : 0;
  }

  /** Seconds left at the current speed, counting the downloads ahead of it in the queue. */
  eta(id: string) {
    let gb = 0;
    for (const [k, e] of Object.entries(this.entries)) {
      if (!e.paused || k === id) gb += e.size - e.got;
      if (k === id) break;
    }
    return Math.ceil(gb / SPEED);
  }

  /** Unfinished downloads, in queue order. */
  queue() {
    return Object.keys(this.entries).filter((id) => this.entries[id].got < this.entries[id].size);
  }

  /** GB taken by games; a download reserves its full size from the start. */
  games() {
    return Object.values(this.entries).reduce((s, e) => s + e.size, 0);
  }

  /** Queue a download. False when it doesn't fit. */
  install(p: Project, free: number) {
    if (this.entries[p.id]) return true;
    const size = gameSize(p);
    if (size > free) return false;
    this.entries = { ...this.entries, [p.id]: { got: 0, size } };
    this.changed();
    return true;
  }

  setPaused(id: string, paused: boolean) {
    const e = this.entries[id];
    if (!e) return;
    this.entries = { ...this.entries, [id]: { ...e, paused } };
    this.changed();
  }

  /** Delete a game, or cancel its download. */
  remove(id: string) {
    const { [id]: _, ...rest } = this.entries;
    this.entries = rest;
    this.changed();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private changed(save = true) {
    if (save) {
      this.savedAt = Date.now();
      try {
        localStorage.setItem(STORE, JSON.stringify(this.entries));
      } catch {
        /* storage unavailable: the disk just won't persist */
      }
    }
    const busy = !!this.current();
    if (busy && !this.timer) {
      this.last = Date.now();
      this.timer = setInterval(() => this.tick(), TICK);
    } else if (!busy && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.listeners.forEach((fn) => fn());
  }

  private tick() {
    const id = this.current();
    // Real elapsed time: browsers slow timers down in background tabs, and the download shouldn't care.
    const now = Date.now();
    const dt = (now - this.last) / 1000;
    this.last = now;
    if (!id) return this.changed();
    const e = this.entries[id];
    const got = Math.min(e.size, e.got + dt * SPEED);
    this.entries = { ...this.entries, [id]: { ...e, got } };
    const done = got >= e.size;
    this.changed(done || now - this.savedAt > 3000);
    if (done) this.onDone?.(id);
  }
}

export const disk = new Disk();

/** The disk, re-rendering whenever it changes. */
export function useDisk() {
  const [, force] = useState(0);
  useEffect(() => disk.subscribe(() => force((n) => n + 1)), []);
  return disk;
}
