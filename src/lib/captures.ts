"use client";
/**
 * Screenshots and video clips, kept in IndexedDB on this device (nothing is uploaded).
 * A running game registers itself as the `source`; other screens are captured by asking the browser for this tab.
 */
import { useEffect, useState } from "react";
import { sound } from "./sound";

export type Capture = { id: string; kind: "image" | "video"; user: string; at: string; title: string; blob: Blob; /** Clip length in seconds. */ secs?: number };

type Source = {
  title: string;
  /** Draws the current frame, for a screenshot. */
  frame: () => HTMLCanvasElement | Promise<HTMLCanvasElement>;
  /** The live canvas, when it can be recorded. */
  live?: () => HTMLCanvasElement | null;
};

export const MAX_CLIP = 60;
const DB = "ps5-captures";
const TABLE = "items";

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });

class Captures {
  list: Capture[] = [];
  source: Source | null = null;
  /** Seconds recorded so far, or null when not recording. */
  recording: number | null = null;
  private db: Promise<IDBDatabase> | null = null;
  private urls = new Map<string, string>();
  private listeners = new Set<() => void>();
  private recorder: MediaRecorder | null = null;
  private clock: ReturnType<typeof setInterval> | null = null;

  private table(mode: IDBTransactionMode) {
    this.db ??= new Promise((ok, fail) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
    return this.db.then((db) => db.transaction(TABLE, mode).objectStore(TABLE));
  }

  async load() {
    try {
      const saved = await request((await this.table("readonly")).getAll() as IDBRequest<Capture[]>);
      // Anything captured while the database was opening is already in the list.
      this.list = [...this.list, ...saved.filter((s) => !this.list.some((c) => c.id === s.id))].sort((a, b) => b.at.localeCompare(a.at));
      this.emit();
    } catch {
      /* no IndexedDB (private window): captures last until the page closes */
    }
  }

  private async add(c: Omit<Capture, "id" | "at">) {
    const item: Capture = { ...c, id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, at: new Date().toISOString() };
    this.list = [item, ...this.list];
    this.emit();
    try {
      await request((await this.table("readwrite")).put(item));
    } catch {
      /* kept in memory only */
    }
    return item;
  }

  async remove(ids: string[]) {
    this.list = this.list.filter((c) => !ids.includes(c.id));
    for (const id of ids) {
      const url = this.urls.get(id);
      if (url) URL.revokeObjectURL(url);
      this.urls.delete(id);
    }
    this.emit();
    try {
      const t = await this.table("readwrite");
      await Promise.all(ids.map((id) => request(t.delete(id))));
    } catch {
      /* nothing was stored */
    }
  }

  url(c: Capture) {
    let u = this.urls.get(c.id);
    if (!u) this.urls.set(c.id, (u = URL.createObjectURL(c.blob)));
    return u;
  }

  /** Bytes used by one player's captures (or everyone's). */
  size(user?: string) {
    return this.list.reduce((s, c) => s + (!user || c.user === user ? c.blob.size : 0), 0);
  }

  /** Take a screenshot. Rejects when the screen can't be captured or the browser's permission is refused. */
  async shoot(user: string, title: string) {
    const canvas = this.source ? await this.source.frame() : await grabTab();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.9));
    if (!blob) throw new Error("empty frame");
    return this.add({ kind: "image", user, title: this.source?.title ?? title, blob });
  }

  get canRecord() {
    return typeof MediaRecorder !== "undefined" && !!this.source?.live?.();
  }

  /** Record the running game with its sound. `onSaved` runs when the clip is in the gallery. */
  record(user: string, onSaved: (c: Capture) => void) {
    const canvas = this.source?.live?.();
    if (!canvas || this.recorder) return false;
    const stream = canvas.captureStream(30);
    const audio = sound.stream();
    if (audio) for (const track of audio.getAudioTracks()) stream.addTrack(track);
    const type = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const parts: Blob[] = [];
    const title = this.source!.title;
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      const secs = this.recording ?? 0;
      if (this.clock) clearInterval(this.clock);
      this.recorder = null;
      this.recording = null;
      stream.getVideoTracks().forEach((t) => t.stop());
      this.emit();
      if (parts.length) void this.add({ kind: "video", user, title, blob: new Blob(parts, { type: rec.mimeType }), secs }).then(onSaved);
    };
    this.recorder = rec;
    this.recording = 0;
    this.clock = setInterval(() => {
      this.recording = (this.recording ?? 0) + 1;
      if (this.recording >= MAX_CLIP) this.stop();
      else this.emit();
    }, 1000);
    rec.start(1000);
    this.emit();
    return true;
  }

  stop() {
    if (this.recorder?.state === "recording") this.recorder.stop();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((fn) => fn());
  }
}

/** One frame of this tab, through the browser's own share prompt. */
async function grabTab() {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: "browser" }, preferCurrentTab: true } as DisplayMediaStreamOptions);
  try {
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    // The first frames can still show the browser's prompt fading out.
    await new Promise((r) => setTimeout(r, 400));
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    return canvas;
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

/** Whether a screenshot is possible right now. */
export const canShoot = () => !!captures.source || !!navigator.mediaDevices?.getDisplayMedia;

export const captures = new Captures();

export function useCaptures() {
  const [, force] = useState(0);
  useEffect(() => captures.subscribe(() => force((n) => n + 1)), []);
  return captures;
}
