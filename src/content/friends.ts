/** The friends list. All of them are made up: they have no real accounts and their replies are canned. */
import type { L, Lang, Project, Tier } from "@/lib/types";
import { games } from "./catalog";

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  bio: L;
  trophies: Record<Tier, number>;
  /** High score in Lumen Rush, for the leaderboard. */
  lumen: number;
}

export const friends: Friend[] = [
  { id: "f-kuzey", name: "KuzeyRotasi", avatar: "rocket", bio: { tr: "Açık dünya gezgini. Ana görev bekleyebilir.", en: "Open-world wanderer. The main quest can wait." }, trophies: { platinum: 7, gold: 41, silver: 126, bronze: 480 }, lumen: 12400 },
  { id: "f-mila", name: "PikselMila", avatar: "cat", bio: { tr: "Bağımsız oyun avcısı, çay sever.", en: "Indie game hunter, tea drinker." }, trophies: { platinum: 12, gold: 63, silver: 190, bronze: 702 }, lumen: 27850 },
  { id: "f-atlas", name: "AtlasOmuzda", avatar: "crown", bio: { tr: "Platin olmadan bırakmam.", en: "I don't stop before the platinum." }, trophies: { platinum: 31, gold: 148, silver: 402, bronze: 1530 }, lumen: 41200 },
  { id: "f-gece", name: "GeceVardiyasi", avatar: "moon", bio: { tr: "Gece 23'ten sonra çevrimiçi.", en: "Online after 11 pm." }, trophies: { platinum: 3, gold: 22, silver: 71, bronze: 266 }, lumen: 8100 },
  { id: "f-volt", name: "VoltajYuksek", avatar: "bolt", bio: { tr: "Yarış oyunları ve yüksek ses.", en: "Racing games and loud music." }, trophies: { platinum: 5, gold: 30, silver: 98, bronze: 344 }, lumen: 19300 },
  { id: "f-yaprak", name: "SakinYaprak", avatar: "leaf", bio: { tr: "Rahat oyunlar, sıfır stres.", en: "Cosy games, zero stress." }, trophies: { platinum: 1, gold: 9, silver: 34, bronze: 151 }, lumen: 4600 },
];

export const findFriend = (id?: string) => friends.find((f) => f.id === id);

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** What a friend is up to now. Changes every 20 minutes; the first two are always around, so there's someone to talk to. */
export function presence(f: Friend, now = Date.now()): { online: boolean; game?: Project } {
  const h = hash(`${f.id}:${Math.floor(now / 1_200_000)}`);
  const online = friends.indexOf(f) < 2 || h % 100 < 55;
  const out = games.filter((g) => g.status === "live");
  return { online, game: online && (h >>> 8) % 100 < 75 ? out[(h >>> 4) % out.length] : undefined };
}

const x = (tr: string, en: string): L => ({ tr, en });

const rules: [RegExp, L[]][] = [
  [/lumen/i, [x("Lumen Rush mı? Rekorumu geçemezsin :)", "Lumen Rush? You can't beat my score :)"), x("Nabzı kombo yüksekken kullan, fark ediyor.", "Use the pulse while your combo is high, it makes a difference.")]],
  [/oyna|gel(ir|sene)|davet|play|join|invite/i, [x("Olur! Beş dakikaya geliyorum.", "Sure! Give me five minutes."), x("Şu bölümü bitireyim, hemen katılırım.", "Let me finish this level, then I'm in.")]],
  [/kupa|platin|trophy|platinum/i, [x("Tebrikler! Ben hâlâ bir gümüşte takıldım.", "Congrats! I'm still stuck on one silver."), x("Sıradaki hedef platin mi?", "Is the platinum next?")]],
  [/selam|merhaba|naber|hey|hello|\bhi\b/i, [x("Selam! Nasıl gidiyor?", "Hey! How's it going?"), x("Merhaba! Bugün ne oynuyorsun?", "Hi! What are you playing today?")]],
  [/iyi|güzel|good|great|fine/i, [x("Süper, sevindim!", "Great to hear!"), x("Harika. Akşam bir oyun oynayalım mı?", "Nice. Fancy a game tonight?")]],
  [/görüş|bay|hoşça|bye|later|gg/i, [x("Görüşürüz!", "See you!"), x("GG! Sonra yine oynayalım.", "GG! Let's play again soon.")]],
  [/\?/, [x("İyi soru, bir düşüneyim.", "Good question, let me think."), x("Bence kesinlikle evet.", "Definitely yes, if you ask me.")]],
];
const generic: L[] = [x("Haklısın :)", "True :)"), x("Aynen öyle.", "Exactly."), x("Bunu not aldım!", "Noted!"), x("Haha, süper.", "Haha, nice.")];

/** A canned answer that fits what was said; the same message gets another line the next time. */
export function replyTo(text: string, turn: number, lang: Lang) {
  const lines = rules.find(([re]) => re.test(text))?.[1] ?? generic;
  return lines[turn % lines.length][lang];
}

/** One-press messages in the chat. */
export const quickReplies: L[] = [x("Selam!", "Hey!"), x("Oynayalım mı?", "Want to play?"), x("Lumen Rush rekorun kaç?", "What's your Lumen Rush score?"), x("GG, görüşürüz!", "GG, see you!")];
