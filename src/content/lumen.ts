/** Lumen Rush, the game that comes with the console. The rules are in src/lib/lumen.ts, the screen in src/components/games/LumenRush.tsx. */
import type { Project } from "@/lib/types";

export const LUMEN = "lumen-rush";

export const lumenRush: Project = {
  id: LUMEN,
  builtin: true,
  title: "Lumen Rush",
  tagline: {
    tr: "Işığı topla, kayalardan sıyrıl, hızlanan tünelde olabildiğince uzağa uç.",
    en: "Gather the light, slip past the rocks and fly as far as you can down a tunnel that only gets faster.",
  },
  genre: { tr: "Arcade · Nişancı", en: "Arcade · Shooter" },
  year: 2026,
  status: "live",
  palette: ["#050318", "#4c1d95", "#67e8f9"],
  motif: "grid",
  logo: { font: "orbitron", caps: true, gradient: ["#67e8f9", "#c084fc"] },
  description: {
    tr: "Konsolla birlikte gelen, tarayıcıda gerçekten çalışan bir arcade oyunu. Işık küreleri kombonu ve nabız gücünü doldurur; nabız önündeki kayaları parçalar. Kayalara ne kadar yakın geçersen o kadar çok puan alırsın, ama yalnızca üç kalkanın var.",
    en: "An arcade game that comes with the console and really runs in the browser. Light orbs build your combo and charge the pulse, which shatters the rocks ahead. The closer you pass a rock the more it pays, but you only have three shields.",
  },
  features: [
    { title: { tr: "Nasıl oynanır", en: "How to play" }, body: { tr: "Yön tuşları ya da sol çubukla uç", en: "Fly with the arrows or the left stick" } },
    { title: { tr: "Nabız", en: "Pulse" }, body: { tr: "Dolunca ✕ ile önündeki kayaları parçala", en: "When it's full, press ✕ to shatter the rocks ahead" } },
    { title: { tr: "Kıl payı", en: "Near miss" }, body: { tr: "Kayaların dibinden geç, ek puan al", en: "Skim past rocks for bonus points" } },
    { title: { tr: "Sıralama", en: "Leaderboard" }, body: { tr: "Arkadaşlarının rekorlarını geç", en: "Beat your friends' high scores" } },
  ],
  tech: ["Arcade", "Action", "Science fiction", "Single player"],
  role: { tr: "Konsolun kendi oyunu", en: "Made for this console" },
  trophies: [
    { id: "lumen:first", tier: "bronze", name: { tr: "İlk uçuş", en: "Maiden flight" }, detail: { tr: "Bir uçuşu tamamla", en: "Finish a run" } },
    { id: "lumen:near", tier: "bronze", name: { tr: "Kıl payı", en: "Close shave" }, detail: { tr: "Tek uçuşta 10 kayanın dibinden geç", en: "Skim past 10 rocks in one run" } },
    { id: "lumen:pulse", tier: "bronze", name: { tr: "Yol açık", en: "Clear the way" }, detail: { tr: "Tek nabızla en az 15 kaya parçala", en: "Shatter at least 15 rocks with one pulse" } },
    { id: "lumen:orbs", tier: "silver", name: { tr: "Işık toplayıcı", en: "Light keeper" }, detail: { tr: "Tek uçuşta 60 küre topla", en: "Collect 60 orbs in one run" } },
    { id: "lumen:combo", tier: "silver", name: { tr: "Tam gaz", en: "Full throttle" }, detail: { tr: "8 kat çarpana ulaş", en: "Reach the 8x multiplier" } },
    { id: "lumen:10k", tier: "silver", name: { tr: "Beş haneli", en: "Five digits" }, detail: { tr: "10.000 puanı geç", en: "Score over 10,000" } },
    { id: "lumen:30k", tier: "gold", name: { tr: "Işık hızı", en: "Speed of light" }, detail: { tr: "30.000 puanı geç", en: "Score over 30,000" } },
    { id: "lumen:platinum", tier: "platinum", name: { tr: "Lumen ustası", en: "Lumen master" }, detail: { tr: "Diğer tüm Lumen Rush kupalarını kazan", en: "Earn every other Lumen Rush trophy" } },
  ],
  links: {},
};
