"use client";
/**
 * The Settings app, laid out like the console's: a list of categories, then a page with its
 * sections on the left and the settings of the selected section on the right.
 * Every setting here really does something (see src/lib/console.tsx for what is stored).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { countTiers } from "@/content/trophies";
import { useCaptures } from "@/lib/captures";
import { GUEST, freeSpace, useConsole, useNotifications, useNowPlaying, type Theme } from "@/lib/console";
import { CAPACITY, SYSTEM_SIZE, gameSize, useDisk } from "@/lib/disk";
import { pick } from "@/lib/i18n";
import { rumble, useLayer, type Action } from "@/lib/input";
import type { Go } from "@/lib/routes";
import { sound, tracks } from "@/lib/sound";
import { catalogs } from "@/lib/store";
import type { Project } from "@/lib/types";
import { AvatarPicker, ConfirmDialog, Picker, type Option } from "../Dialogs";
import { Icon } from "../Icons";
import { CoverArt } from "../CoverArt";
import { TextPrompt } from "../Osk";
import { PageTop } from "../PageShell";
import { AmbientBg, Avatar, Hints, Switch, fileSize, playtime } from "../ui";

type Item =
  | { kind: "toggle"; id: string; label: string; desc?: string; value: boolean; set: (v: boolean) => void }
  | { kind: "slider"; id: string; label: string; desc?: string; value: number; min: number; max: number; set: (v: number) => void }
  | { kind: "choice"; id: string; label: string; desc?: string; value: string | number; options: Option[]; set: (v: string | number) => void }
  | { kind: "action"; id: string; label: string; desc?: string; value?: string; run: () => void; /** Asked before running. */ confirm?: string; danger?: boolean; /** A game's cover in front of the label. */ art?: Project }
  | { kind: "info"; id: string; label: string; value: string }
  | { kind: "custom"; id: string; render: (focused: boolean) => ReactNode };
type Section = { id: string; label: string; items: Item[] };
type Category = { id: string; icon: string; label: string; sections: Section[] };

type Net = { state: "idle" | "running" | "done"; ms?: number | null; online?: boolean };

export const APP_VERSION = "3.0.0";

export function SettingsApp({ start, go }: { /** Open straight at this category. */ start?: string; go: Go }) {
  const c = useConsole();
  const { lang, t, x } = c;
  const disk = useDisk();
  const gallery = useCaptures();
  const notes = useNotifications();
  const playing = useNowPlaying();

  const [cat, setCat] = useState<string | null>(start ?? null);
  const [catIdx, setCatIdx] = useState(0);
  const [sec, setSec] = useState(0);
  const [pane, setPane] = useState<"sections" | "items">("sections");
  const [item, setItem] = useState(0);
  const [picker, setPicker] = useState<Extract<Item, { kind: "choice" }> | null>(null);
  const [confirm, setConfirm] = useState<{ text: string; run: () => void } | null>(null);
  const [edit, setEdit] = useState<null | "name" | "avatar">(null);
  const [net, setNet] = useState<Net>({ state: "idle" });
  const [lastAction, setLastAction] = useState<{ a: Action; at: number } | null>(null);
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    on();
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 2200);
    return () => clearTimeout(id);
  }, [notice]);

  const runNetTest = async () => {
    setNet({ state: "running" });
    const online = navigator.onLine;
    const times: number[] = [];
    for (let i = 0; i < 3 && online; i++) {
      const t0 = performance.now();
      try {
        await fetch(`${location.href.split("#")[0]}${location.href.includes("?") ? "&" : "?"}ping=${Date.now()}`, { method: "HEAD", cache: "no-store" });
        times.push(performance.now() - t0);
      } catch {
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 700));
    times.sort((a, b) => a - b);
    setNet({ state: "done", online, ms: times.length ? Math.round(times[Math.floor(times.length / 2)]) : null });
    sound.select();
  };

  const conn = (typeof navigator !== "undefined" ? (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection : undefined) ?? undefined;

  const themes: Theme[] = ["cosmic", "aurora", "ember", "mono"];
  const onOff = (v: boolean) => (v ? t("on") : t("off"));

  const me = c.user;
  const isGuest = me.id === GUEST.id;
  // Biggest first: that's what you come here to delete.
  const games = [...catalogs.games, ...c.extras].filter((p) => !p.builtin && disk.state(p.id) !== "none").sort((a, b) => gameSize(b) - gameSize(a));
  const saves = [...new Set([...Object.keys(c.progress.seconds), ...Object.keys(c.progress.scores)])].flatMap((id) => c.find(id) ?? []);
  const shots = gallery.list.filter((q) => q.user === me.id);
  const got = countTiers(c.earned);
  const earnedCount = got.platinum + got.gold + got.silver + got.bronze;

  const menu: Category[] = [
    {
      id: "guide",
      icon: "guide-solid",
      label: x("Kullanım kılavuzu ve diğer bilgiler", "User's Guide and Other Information"),
      sections: [
        { id: "keys", label: x("Tuşlar", "Buttons and keys"), items: [{ kind: "custom", id: "keys", render: () => <KeyMap /> }] },
        {
          id: "about",
          label: x("Diğer bilgiler", "Other information"),
          items: [
            { kind: "info", id: "content", label: x("İçerik", "Content"), value: x(`${catalogs.games.length} oyun · ${catalogs.movies.length} film`, `${catalogs.games.length} games · ${catalogs.movies.length} movies`) },
            { kind: "info", id: "data", label: x("Oyun verisi", "Game data"), value: "Powered by IGDB.com" },
            { kind: "info", id: "art", label: x("Logolar ve geniş görseller", "Logos and key art"), value: "Steam · Wikimedia Commons" },
            // TMDB's terms ask for this notice wherever its data is shown.
            { kind: "info", id: "movie-data", label: x("Film verisi", "Movie data"), value: x("TMDB API'sini kullanır; TMDB tarafından onaylanmamıştır", "Uses the TMDB API but is not endorsed or certified by TMDB") },
          ],
        },
      ],
    },
    {
      id: "accessibility",
      icon: "access-solid",
      label: x("Erişilebilirlik", "Accessibility"),
      sections: [
        {
          id: "display",
          label: x("Görüntü ve hareket", "Display and motion"),
          items: [
            {
              kind: "choice",
              id: "text",
              label: x("Yazı boyutu", "Text size"),
              desc: x("Arayüzün tamamını büyütür.", "Scales the whole interface up."),
              value: c.textSize,
              options: [
                { label: x("Normal", "Normal"), value: "normal" },
                { label: x("Büyük", "Large"), value: "large" },
              ],
              set: (v) => c.setPref("textSize", v as "normal" | "large"),
            },
            { kind: "toggle", id: "contrast", label: x("Yüksek kontrast", "High contrast"), desc: x("Panelleri koyulaştırır, odak çerçevesini kalınlaştırır.", "Darker panels and a thicker focus frame."), value: c.contrast, set: (v) => c.setPref("contrast", v) },
            { kind: "toggle", id: "motion", label: x("Hareketi azalt", "Reduce motion"), desc: x("Geçişleri ve hareketli arka planları sadeleştirir.", "Simplifies transitions and animated backgrounds."), value: c.reducedMotion, set: (v) => c.setPref("reducedMotion", v) },
          ],
        },
        {
          id: "controller",
          label: x("Kumanda", "Controller"),
          items: [{ kind: "toggle", id: "haptics", label: x("Titreşim", "Vibration"), desc: x("Kupalarda, oyun açılışında ve Lumen Rush'ta kumanda titrer.", "The controller rumbles for trophies, game launches and in Lumen Rush."), value: c.haptics, set: (v) => c.setPref("haptics", v) }],
        },
      ],
    },
    {
      id: "sound",
      icon: "volume-solid",
      label: x("Ses", "Sound"),
      sections: [
        {
          id: "volume",
          label: x("Ses seviyesi", "Volume"),
          items: [
            { kind: "slider", id: "volume", label: x("Ana ses", "Master volume"), value: c.volume, min: 0, max: 10, set: (v) => (c.setPref("volume", v), sound.move()) },
            { kind: "toggle", id: "sfx", label: t("cc.sound"), desc: x("Gezinme, seçim ve kupa sesleri.", "Navigation, selection and trophy sounds."), value: c.sfx, set: (v) => c.setPref("sfx", v) },
            { kind: "action", id: "test", label: x("Sesi test et", "Test sound"), run: () => sound.trophy() },
          ],
        },
        {
          id: "music",
          label: x("Müzik", "Music"),
          items: [
            { kind: "toggle", id: "music", label: x("Arka plan müziği", "Background music"), desc: x("Tarayıcıda üretilen sakin bir ambiyans.", "A calm ambience generated in the browser."), value: c.music, set: (v) => c.setPref("music", v) },
            {
              kind: "choice",
              id: "track",
              label: x("Parça", "Track"),
              value: playing.track,
              options: tracks.map((tr, i) => ({ label: pick(lang, tr.name), value: i })),
              set: (v) => sound.setTrack(v as number),
            },
            { kind: "toggle", id: "themes", label: x("Oyun temaları", "Game themes"), desc: x("Ana ekranda seçili oyunun kendi teması çalar.", "The focused game's own theme plays on the home screen."), value: c.gameThemes, set: (v) => c.setPref("gameThemes", v) },
          ],
        },
      ],
    },
    {
      id: "screen",
      icon: "screen-solid",
      label: x("Ekran ve görüntü", "Screen and Video"),
      sections: [
        {
          id: "theme",
          label: x("Tema", "Theme"),
          items: [
            {
              kind: "choice",
              id: "theme",
              label: x("Sistem teması", "System theme"),
              desc: x("Sistem ekranlarının rengi.", "The color of the system screens."),
              value: c.theme,
              options: themes.map((th) => ({ label: t(`theme.${th}`), value: th, swatch: th })),
              set: (v) => c.setPref("theme", v as Theme),
            },
            { kind: "toggle", id: "trailers", label: x("Fragmanları otomatik oynat", "Autoplay trailers"), desc: x("Seçili oyunun fragmanı arka planda sessizce oynar.", "The selected game's trailer plays silently in the background."), value: c.trailers, set: (v) => c.setPref("trailers", v) },
            { kind: "toggle", id: "waves", label: x("Dalga arka planı", "Wave background"), desc: x("Sistem ekranlarının arkasındaki hareketli ışık dalgası.", "The moving sea of light behind system screens."), value: c.waves, set: (v) => c.setPref("waves", v) },
          ],
        },
        {
          id: "output",
          label: x("Görüntü çıkışı", "Video output"),
          items: [
            {
              kind: "toggle",
              id: "fullscreen",
              label: x("Tam ekran", "Full screen"),
              desc: x("Tarayıcı çubuklarını gizler.", "Hides the browser's toolbars."),
              value: full,
              set: (v) => {
                if (v) void document.documentElement.requestFullscreen?.().catch(() => setNotice(x("Tarayıcı tam ekrana izin vermedi", "The browser refused full screen")));
                else if (document.fullscreenElement) void document.exitFullscreen();
              },
            },
            { kind: "info", id: "res", label: x("Çözünürlük", "Resolution"), value: typeof window !== "undefined" ? `${window.innerWidth} × ${window.innerHeight} · ${window.devicePixelRatio}x` : "" },
            { kind: "toggle", id: "clock", label: x("24 saat biçimi", "24-hour clock"), value: c.clock24, set: (v) => c.setPref("clock24", v) },
          ],
        },
      ],
    },
    {
      id: "captures",
      icon: "camera-solid",
      label: x("Yakalamalar", "Captures"),
      sections: [
        {
          id: "create",
          label: x("Oluştur düğmesi", "Create button"),
          items: [
            {
              kind: "choice",
              id: "tap",
              label: x("Düğmeye basınca", "When you press it"),
              desc: x("Oyunlarda anında çekilir. Diğer ekranlarda tarayıcı sekmeyi paylaşmak için izin ister.", "In games it's instant. On other screens the browser asks to share this tab."),
              value: c.createTap,
              options: [
                { label: x("Oluştur menüsünü aç", "Open the Create menu"), value: "menu" },
                { label: x("Ekran görüntüsü al", "Take a screenshot"), value: "shot" },
              ],
              set: (v) => c.setPref("createTap", v as "menu" | "shot"),
            },
          ],
        },
        {
          id: "gallery",
          label: t("gallery"),
          items: [
            { kind: "action", id: "open", label: x("Galeriyi aç", "Open the gallery"), value: x(`${shots.length} yakalama`, `${shots.length} captures`), run: () => go({ to: "gallery" }) },
            ...(shots.length
              ? [
                  {
                    kind: "action" as const,
                    id: "wipe",
                    label: x("Tüm yakalamalarını sil", "Delete all your captures"),
                    value: fileSize(gallery.size(me.id) / 1e9, lang),
                    danger: true,
                    confirm: x("Ekran görüntülerinin ve kliplerinin tümü kalıcı olarak silinecek. Emin misin?", "All your screenshots and clips will be deleted for good. Are you sure?"),
                    run: () => {
                      void gallery.remove(shots.map((q) => q.id));
                      setItem(0);
                      setNotice(x("Yakalamalar silindi", "Captures deleted"));
                    },
                  },
                ]
              : []),
          ],
        },
      ],
    },
    {
      id: "saves",
      icon: "save-solid",
      label: x("Kayıtlı veri ve oyun ayarları", "Saved Data and Game Settings"),
      sections: [
        {
          id: "saved",
          label: x("Kayıtlı veriler", "Saved data"),
          items: saves.length
            ? saves.map((p) => ({
                kind: "action" as const,
                id: p.id,
                label: p.title,
                desc: c.progress.scores[p.id] ? `${t("highscore")}: ${c.progress.scores[p.id].toLocaleString(lang)}` : undefined,
                value: c.progress.seconds[p.id] ? playtime(c.progress.seconds[p.id], lang) : undefined,
                confirm: x(`${p.title} için oynama süren ve rekorun silinsin mi? Kupaların kalır.`, `Delete your playtime and high score for ${p.title}? Your trophies stay.`),
                run: () => {
                  c.eraseSave(p.id);
                  setItem(0);
                },
              }))
            : [{ kind: "info", id: "none", label: x("Henüz kayıtlı oyun verisi yok", "No saved game data yet"), value: "" }],
        },
        {
          id: "auto",
          label: x("Otomatik indirme", "Automatic downloads"),
          items: [{ kind: "toggle", id: "auto", label: x("Satın alınca hemen indir", "Download right after buying"), desc: x("Kapalıyken oyunları kütüphaneden kendin indirirsin.", "When off, you download games from the library yourself."), value: c.autoInstall, set: (v) => c.setPref("autoInstall", v) }],
        },
      ],
    },
    {
      id: "notifications",
      icon: "bell-solid",
      label: x("Bildirimler", "Notifications"),
      sections: [
        {
          id: "popups",
          label: x("Bildirimler", "Notifications"),
          items: [
            { kind: "toggle", id: "popups", label: x("Açılır bildirimler", "Pop-up notifications"), desc: x("Kapalıyken bildirimler yalnızca kontrol merkezinde birikir.", "When off, notifications only collect in the control center."), value: c.popups, set: (v) => c.setPref("popups", v) },
            { kind: "toggle", id: "popTrophies", label: x("Kupalar", "Trophies"), value: c.popups && c.popTrophies, set: (v) => (v && c.setPref("popups", true), c.setPref("popTrophies", v)) },
            { kind: "toggle", id: "popDownloads", label: x("İndirmeler", "Downloads"), value: c.popups && c.popDownloads, set: (v) => (v && c.setPref("popups", true), c.setPref("popDownloads", v)) },
            { kind: "toggle", id: "popMessages", label: x("Mesajlar", "Messages"), value: c.popups && c.popMessages, set: (v) => (v && c.setPref("popups", true), c.setPref("popMessages", v)) },
            { kind: "info", id: "count", label: x("Bildirim geçmişi", "Notification history"), value: `${notes.list.length}` },
            {
              kind: "action",
              id: "clear",
              label: x("Bildirimleri temizle", "Clear notifications"),
              run: () => {
                c.clearNotifications();
                setNotice(x("Bildirimler temizlendi", "Notifications cleared"));
              },
            },
          ],
        },
      ],
    },
    {
      id: "users",
      icon: "users",
      label: x("Kullanıcılar ve hesaplar", "Users and Accounts"),
      sections: [
        {
          id: "account",
          label: x("Hesap", "Account"),
          items: [
            { kind: "info", id: "who", label: x("Oturum açan", "Signed in as"), value: c.nameOf(me) },
            ...(isGuest
              ? []
              : [
                  { kind: "action" as const, id: "name", label: x("Adını değiştir", "Change your name"), run: () => setEdit("name") },
                  { kind: "action" as const, id: "picture", label: x("Profil resmini değiştir", "Change your picture"), run: () => setEdit("avatar") },
                ]),
            { kind: "action", id: "switch", label: x("Kullanıcı değiştir", "Switch user"), run: () => go({ to: "users" }) },
            // The console always keeps one player.
            ...(isGuest || c.users.length < 2
              ? []
              : [
                  {
                    kind: "action" as const,
                    id: "remove",
                    label: x("Bu oyuncuyu sil", "Delete this player"),
                    danger: true,
                    confirm: x(`${c.nameOf(me)} kupaları, kayıtları ve yakalamalarıyla birlikte silinecek. Emin misin?`, `${c.nameOf(me)} will be deleted with their trophies, saves and captures. Are you sure?`),
                    run: () => {
                      c.deleteUser(me.id);
                      go({ to: "users" });
                    },
                  },
                ]),
          ],
        },
        {
          id: "trophies",
          label: t("trophies"),
          items: [
            { kind: "action", id: "progress", label: x("Kazandığın kupalar", "Trophies you've earned"), value: String(earnedCount), run: () => go({ to: "trophies" }) },
            {
              kind: "action",
              id: "reset",
              label: t("settings.reset"),
              danger: true,
              confirm: x("Kazandığın tüm kupalar silinecek. Emin misin?", "All the trophies you've earned will be removed. Are you sure?"),
              run: () => {
                c.resetTrophies();
                setNotice(x("Kupalar sıfırlandı", "Trophies reset"));
              },
            },
          ],
        },
      ],
    },
    {
      id: "system",
      icon: "cube-solid",
      label: x("Sistem", "System"),
      sections: [
        {
          id: "language",
          label: x("Dil", "Language"),
          items: [
            {
              kind: "choice",
              id: "lang",
              label: x("Sistem dili", "System language"),
              value: lang,
              options: [
                { label: "Türkçe", value: "tr" },
                { label: "English", value: "en" },
              ],
              set: (v) => c.setPref("lang", v as "tr" | "en"),
            },
          ],
        },
        {
          id: "power",
          label: x("Güç tasarrufu", "Power saving"),
          items: [
            {
              kind: "choice",
              id: "idle",
              label: x("Ekranı karart", "Dim the screen"),
              desc: x("Bu kadar süre hiçbir şeye dokunulmazsa ekran kararır.", "The screen dims after this long without input."),
              value: c.idleDim,
              options: [0, 1, 5, 10, 20].map((m) => ({ label: m ? x(`${m} dakika sonra`, `After ${m} min`) : x("Asla", "Never"), value: m })),
              set: (v) => c.setPref("idleDim", v as number),
            },
            {
              kind: "choice",
              id: "rest",
              label: x("Dinlenme moduna geç", "Enter rest mode"),
              desc: x("Uzun süre dokunulmazsa konsol kendiliğinden uyur.", "The console goes to sleep by itself when left alone."),
              value: c.autoRest,
              options: [0, 10, 20, 60].map((m) => ({ label: m ? x(`${m} dakika sonra`, `After ${m} min`) : x("Asla", "Never"), value: m })),
              set: (v) => c.setPref("autoRest", v as number),
            },
          ],
        },
        {
          id: "info",
          label: x("Konsol bilgisi", "Console information"),
          items: [
            { kind: "info", id: "version", label: x("Sistem yazılımı", "System software"), value: `${APP_VERSION} · ${x("Güncel", "Up to date")}` },
            { kind: "info", id: "browser", label: x("Tarayıcı", "Browser"), value: typeof navigator !== "undefined" ? browserName(navigator.userAgent) : "" },
            { kind: "info", id: "cpu", label: x("İşlemci çekirdeği", "CPU cores"), value: typeof navigator !== "undefined" ? `${navigator.hardwareConcurrency ?? "?"}` : "" },
          ],
        },
        {
          id: "reset",
          label: x("Sıfırlama", "Reset options"),
          items: [
            {
              kind: "action",
              id: "defaults",
              label: x("Konsolu sıfırla", "Reset your console"),
              danger: true,
              confirm: x("Tüm oyuncular, kupalar, satın alınanlar, yakalamalar ve ayarlar silinecek. Emin misin?", "All players, trophies, purchases, captures and settings will be erased. Are you sure?"),
              run: () => {
                c.resetAll();
                go({ to: "power", mode: "restart" });
              },
            },
          ],
        },
      ],
    },
    {
      id: "storage",
      icon: "disk-solid",
      label: x("Depolama", "Storage"),
      sections: [
        { id: "console", label: x("Konsol depolaması", "Console storage"), items: [
            { kind: "custom", id: "bar", render: () => <StorageView /> },
            { kind: "action", id: "games", label: x("Oyunlar ve uygulamalar", "Games and apps"), value: fileSize(disk.games(), lang), run: () => (setSec(1), setItem(0)) },
            { kind: "action", id: "media", label: t("gallery"), value: fileSize(gallery.size() / 1e9, lang), run: () => go({ to: "gallery" }) },
            { kind: "info", id: "system", label: x("Sistem", "System"), value: fileSize(SYSTEM_SIZE, lang) },
          ] },
        {
          id: "games",
          label: x("Oyunlar ve uygulamalar", "Games and apps"),
          items: games.map((p) => ({
            kind: "action" as const,
            id: p.id,
            label: p.title,
            art: p,
            value: fileSize(gameSize(p), lang),
            confirm: x(`${p.title} konsoldan silinsin mi? Kütüphanende kalır, istediğin zaman yeniden indirebilirsin.`, `Delete ${p.title} from the console? It stays in your library and you can download it again any time.`),
            run: () => {
              if (c.running?.id === p.id) go({ to: "close-game" });
              disk.remove(p.id);
              setItem((n) => Math.max(0, Math.min(n, games.length - 2)));
            },
          })),
        },
      ],
    },
    {
      id: "network",
      icon: "globe-solid",
      label: x("Ağ", "Network"),
      sections: [
        {
          id: "status",
          label: x("Bağlantı durumu", "Connection status"),
          items: [
            {
              kind: "action",
              id: "test",
              label: x("İnternet bağlantısını test et", "Test internet connection"),
              value: net.state === "running" ? x("Test ediliyor…", "Testing…") : undefined,
              run: () => net.state !== "running" && void runNetTest(),
            },
            { kind: "info", id: "online", label: x("İnternet", "Internet"), value: net.state === "done" ? (net.online ? x("Bağlı", "Connected") : x("Bağlı değil", "Not connected")) : typeof navigator !== "undefined" && navigator.onLine ? x("Bağlı", "Connected") : x("Bağlı değil", "Not connected") },
            { kind: "info", id: "ping", label: x("Gecikme", "Latency"), value: net.state === "done" ? (net.ms != null ? `${net.ms} ms` : x("Ölçülemedi", "Couldn't measure")) : net.state === "running" ? "…" : "—" },
            { kind: "info", id: "type", label: x("Bağlantı türü", "Connection type"), value: conn?.effectiveType ? `${conn.effectiveType.toUpperCase()}${conn.downlink ? ` · ~${conn.downlink} Mbps` : ""}` : "—" },
          ],
        },
      ],
    },
    {
      id: "accessories",
      icon: "pad-solid",
      label: x("Aksesuarlar", "Accessories"),
      sections: [
        {
          id: "controllers",
          label: x("Kumandalar", "Controllers"),
          items: [
            { kind: "custom", id: "pad", render: () => <PadTester last={lastAction} /> },
            {
              kind: "action",
              id: "rumble",
              label: x("Titreşimi test et", "Test vibration"),
              run: () => {
                rumble(500, 1, 1);
                if (!navigator.getGamepads || !Array.from(navigator.getGamepads()).some(Boolean)) setNotice(x("Bağlı kumanda bulunamadı", "No controller connected"));
              },
            },
          ],
        },
      ],
    },
  ];

  // In the console's own order.
  const categories = ["guide", "accessibility", "network", "users", "system", "storage", "sound", "screen", "accessories", "saves", "notifications", "captures"].map((id) => menu.find((k) => k.id === id)!);
  const category = categories.find((k) => k.id === cat) ?? null;
  const section = category?.sections[Math.min(sec, category.sections.length - 1)];
  const items = section?.items ?? [];

  const openCat = (i: number) => {
    sound.select();
    setCat(categories[i].id);
    setCatIdx(i);
    setSec(0);
    setItem(0);
    setPane("sections");
  };

  const activate = (it: Item) => {
    if (it.kind === "toggle") {
      sound.select();
      it.set(!it.value);
    } else if (it.kind === "choice") {
      sound.select();
      setPicker(it);
    } else if (it.kind === "action") {
      sound.select();
      if (it.confirm) setConfirm({ text: it.confirm, run: it.run });
      else it.run();
    }
  };

  const nudge = (it: Item, dir: 1 | -1) => {
    if (it.kind !== "slider") return false;
    const v = Math.max(it.min, Math.min(it.max, it.value + dir));
    if (v !== it.value) it.set(v);
    return true;
  };

  /** Out of a category: to the list, or straight back when another screen opened it. */
  const leave = () => {
    sound.back();
    if (category && !start) return setCat(null);
    go({ to: "back" });
  };

  useLayer(
    (a) => {
      setLastAction({ a, at: performance.now() });
      if (a === "home") return go({ to: "cc" });
      if (!category) {
        if (a === "up" && catIdx > 0) (sound.move(), setCatIdx(catIdx - 1));
        else if (a === "down" && catIdx < categories.length - 1) (sound.move(), setCatIdx(catIdx + 1));
        else if (a === "confirm" || a === "right") openCat(catIdx);
        else if (a === "back" || a === "left") leave();
        return;
      }
      if (a === "l1" || a === "r1") {
        const n = sec + (a === "l1" ? -1 : 1);
        if (n >= 0 && n < category.sections.length) (sound.move(), setSec(n), setItem(0));
        return;
      }
      if (pane === "sections") {
        if (a === "up" && sec > 0) (sound.move(), setSec(sec - 1), setItem(0));
        else if (a === "down" && sec < category.sections.length - 1) (sound.move(), setSec(sec + 1), setItem(0));
        else if ((a === "right" || a === "confirm") && items.length) (sound.move(), setPane("items"), setItem(0));
        else if (a === "back" || a === "left") leave();
        return;
      }
      const it = items[item];
      if (a === "up" && item > 0) (sound.move(), setItem(item - 1));
      else if (a === "down" && item < items.length - 1) (sound.move(), setItem(item + 1));
      else if (a === "left") {
        if (!it || !nudge(it, -1)) (sound.back(), setPane("sections"));
      } else if (a === "right") {
        if (it) nudge(it, 1);
      } else if (a === "confirm" && it) activate(it);
      else if (a === "back") (sound.back(), setPane("sections"));
    },
    !picker && !confirm && !edit,
  );

  // Hover focus for the mouse.
  const pointer = () => document.documentElement.dataset.input === "pointer";
  const listRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = category ? itemsRef.current : listRef.current;
    const el = root?.querySelector<HTMLElement>(".is-focus");
    if (el && document.documentElement.dataset.input !== "pointer") el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [category, catIdx, item, sec, pane]);

  return (
    <div className={`screen settings-app ${category ? "is-cat" : "is-root"} ${picker ? "has-pick" : ""}`}>
      <AmbientBg light />
      <PageTop title={category ? category.label : t("settings.title")} onBack={leave} />

      {!category && (
        <div className="set-list" ref={listRef} role="menu">
          {categories.map((k, i) => (
            <button key={k.id} role="menuitem" className={`set-cat ${i === catIdx ? "is-focus" : ""}`} onMouseEnter={() => pointer() && setCatIdx(i)} onClick={() => openCat(i)}>
              {k.id === "users" ? <Avatar id={me.avatar} size="sm" /> : <Icon name={k.icon} />}
              <span>{k.label}</span>
            </button>
          ))}
        </div>
      )}

      {category && (
        <div className="set-page" key={category.id}>
          <nav className="set-sections">
            {category.sections.map((s, i) => (
              <button key={s.id} className={`set-sec ${i === sec ? "is-sel" : ""} ${pane === "sections" && i === sec ? "is-focus" : ""}`} onClick={() => (sound.move(), setSec(i), setItem(0), setPane("sections"))}>
                {s.label}
              </button>
            ))}
          </nav>
          <div className="set-items" ref={itemsRef} key={section?.id}>
            {items.map((it, i) => {
              const focused = pane === "items" && i === item;
              const hover = () => pointer() && (setPane("items"), setItem(i));
              if (it.kind === "custom")
                return (
                  <div key={it.id} className={`set-custom ${focused ? "is-focus" : ""}`} onMouseEnter={hover}>
                    {it.render(focused)}
                  </div>
                );
              return (
                <div
                  key={it.id}
                  data-id={it.id}
                  role="button"
                  tabIndex={-1}
                  className={`set-item set-${it.kind} ${focused ? "is-focus" : ""} ${it.kind === "action" && it.danger ? "is-danger" : ""}`}
                  onMouseEnter={hover}
                  onClick={(e) => {
                    setPane("items");
                    setItem(i);
                    if (it.kind === "slider") {
                      const r = (e.currentTarget.querySelector(".set-slider-track") as HTMLElement | null)?.getBoundingClientRect();
                      if (r && e.clientX >= r.left - 8) it.set(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (it.max - it.min) + it.min));
                    } else activate(it);
                  }}
                >
                  {it.kind === "action" && it.art && <CoverArt src={it.art.cover} seed={it.art.id} motif={it.art.motif} palette={it.art.palette} className="set-art" />}
                  <span className="set-item-text">
                    <span>{it.label}</span>
                    {"desc" in it && it.desc && <small>{it.desc}</small>}
                  </span>
                  <span className="set-item-value">
                    {it.kind === "toggle" && <Switch on={it.value} />}
                    {it.kind === "toggle" && <span className="sr">{onOff(it.value)}</span>}
                    {(it.kind === "info" || it.kind === "action") && it.value}
                    {it.kind === "choice" && it.options.find((o) => o.value === it.value)?.label}
                    {it.kind === "action" && it.id === "test" && net.state === "running" && <span className="spinner spinner-sm" />}
                    {it.kind === "slider" && (
                      <>
                        <span className="set-slider-track">
                          <span style={{ width: `${((it.value - it.min) / (it.max - it.min)) * 100}%` }} />
                        </span>
                        <b className="set-slider-num">{it.value}</b>
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {picker && (
        <Picker
          title={picker.label}
          at={itemsRef.current?.querySelector(`[data-id="${picker.id}"]`)}
          options={picker.options}
          value={picker.value}
          onPick={(v) => {
            picker.set(v);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {confirm && (
        <ConfirmDialog
          text={confirm.text}
          onYes={() => {
            confirm.run();
            setConfirm(null);
          }}
          onNo={() => setConfirm(null)}
        />
      )}
      {edit === "name" && (
        <TextPrompt
          title={x("Adın ne olsun?", "What should we call you?")}
          initial={me.name}
          max={16}
          onClose={() => setEdit(null)}
          onDone={(name) => {
            c.editUser(me.id, { name });
            setEdit(null);
          }}
        />
      )}
      {edit === "avatar" && (
        <AvatarPicker
          value={me.avatar}
          onClose={() => setEdit(null)}
          onPick={(avatar) => {
            c.editUser(me.id, { avatar });
            setEdit(null);
          }}
        />
      )}
      {notice && <div className="set-notice">{notice}</div>}
      <Hints />
    </div>
  );
}

function browserName(ua: string) {
  const m = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(ua);
  const name = !m ? "?" : m[1] === "Edg" ? "Edge" : m[1] === "OPR" ? "Opera" : m[1] === "Version" ? "Safari" : m[1];
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac/.test(ua) ? "macOS" : /Win/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "";
  return `${name}${m ? ` ${m[2]}` : ""}${os ? ` · ${os}` : ""}`;
}

/* ------------------------------------------------------------------ storage */

function StorageView() {
  const { x, lang } = useConsole();
  const disk = useDisk();
  const media = useCaptures().size() / 1e9;
  const parts = [
    { id: "games", size: disk.games() },
    { id: "media", size: media },
    { id: "system", size: SYSTEM_SIZE },
  ];
  return (
    <div className="storage">
      <span>{x("Boş alan", "Free space")}</span>
      <p>
        <strong>{fileSize(freeSpace(), lang)}</strong> / {fileSize(CAPACITY, lang)}
      </p>
      <div className="storage-bar">
        {parts.map((p) => (
          <span key={p.id} className={`seg seg-${p.id}`} style={{ width: `${(p.size / CAPACITY) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ controller tester */

const padButtons: { id: string; label: string; action?: Action; index: number }[] = [
  { id: "cross", label: "✕", action: "confirm", index: 0 },
  { id: "circle", label: "○", action: "back", index: 1 },
  { id: "square", label: "□", index: 2 },
  { id: "triangle", label: "△", action: "triangle", index: 3 },
  { id: "l1", label: "L1", action: "l1", index: 4 },
  { id: "r1", label: "R1", action: "r1", index: 5 },
  { id: "l2", label: "L2", index: 6 },
  { id: "r2", label: "R2", index: 7 },
  { id: "create", label: "", action: "create", index: 8 },
  { id: "options", label: "", action: "options", index: 9 },
  { id: "l3", label: "", index: 10 },
  { id: "r3", label: "", index: 11 },
  { id: "up", label: "", action: "up", index: 12 },
  { id: "down", label: "", action: "down", index: 13 },
  { id: "left", label: "", action: "left", index: 14 },
  { id: "right", label: "", action: "right", index: 15 },
  { id: "ps", label: "", action: "home", index: 16 },
];

/** A live controller diagram: buttons light up from the Gamepad API, or from keys mapped to them. */
function PadTester({ last }: { last: { a: Action; at: number } | null }) {
  const { x } = useConsole();
  const [state, setState] = useState<{ name: string | null; pressed: boolean[]; axes: number[] }>({ name: null, pressed: [], axes: [0, 0, 0, 0] });
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    let prev = "";
    const poll = () => {
      raf = requestAnimationFrame(poll);
      const pad = navigator.getGamepads ? Array.from(navigator.getGamepads()).find(Boolean) : null;
      const next = pad ? { name: pad.id.replace(/\s*\(.*?\)\s*/g, " ").trim(), pressed: pad.buttons.map((b) => b.pressed), axes: pad.axes.slice(0, 4).map((v) => Math.round(v * 20) / 20) } : { name: null, pressed: [], axes: [0, 0, 0, 0] };
      const key = JSON.stringify(next);
      if (key !== prev) {
        prev = key;
        setState(next);
      }
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (!last) return;
    const b = padButtons.find((p) => p.action === last.a);
    if (!b) return;
    setFlash(b.id);
    const id = setTimeout(() => setFlash(null), 220);
    return () => clearTimeout(id);
  }, [last]);
  const on = (id: string) => {
    const b = padButtons.find((p) => p.id === id)!;
    return !!state.pressed[b.index] || flash === id;
  };
  const cls = (id: string) => `pb ${on(id) ? "is-on" : ""}`;
  const [lx, ly, rx, ry] = state.axes;
  return (
    <div className="pad-tester">
      <svg viewBox="0 0 320 200" className="pad-svg" aria-hidden="true">
        <path className="pad-body" d="M88 38h144c26 0 44 16 52 40l22 70c8 26-14 46-36 36-12-6-22-20-32-34-6-8-12-10-22-10H104c-10 0-16 2-22 10-10 14-20 28-32 34-22 10-44-10-36-36l22-70c8-24 26-40 52-40z" />
        <rect className={cls("l2")} x="70" y="10" width="44" height="16" rx="7" />
        <rect className={cls("r2")} x="206" y="10" width="44" height="16" rx="7" />
        <rect className={cls("l1")} x="72" y="28" width="40" height="8" rx="4" />
        <rect className={cls("r1")} x="208" y="28" width="40" height="8" rx="4" />
        <rect className={cls("create")} x="104" y="54" width="8" height="14" rx="3" />
        <rect className={cls("options")} x="208" y="54" width="8" height="14" rx="3" />
        <path className={cls("up")} d="M80 66h12v14l-6 6-6-6z" />
        <path className={cls("down")} d="M80 112h12V98l-6-6-6 6z" />
        <path className={cls("left")} d="M60 83h14l6 6-6 6H60z" />
        <path className={cls("right")} d="M112 83H98l-6 6 6 6h14z" />
        <circle className={cls("triangle")} cx="234" cy="70" r="9" />
        <circle className={cls("square")} cx="214" cy="90" r="9" />
        <circle className={cls("circle")} cx="254" cy="90" r="9" />
        <circle className={cls("cross")} cx="234" cy="110" r="9" />
        <text x="234" y="74" className="pb-label">△</text>
        <text x="214" y="94" className="pb-label">□</text>
        <text x="254" y="94" className="pb-label">○</text>
        <text x="234" y="114" className="pb-label">✕</text>
        <circle className="stick-well" cx="124" cy="132" r="18" />
        <circle className="stick-well" cx="196" cy="132" r="18" />
        <circle className={cls("l3")} cx={124 + lx * 10} cy={132 + ly * 10} r="11" />
        <circle className={cls("r3")} cx={196 + rx * 10} cy={132 + ry * 10} r="11" />
        <circle className={cls("ps")} cx="160" cy="132" r="6" />
        <rect className="pad-touch" x="122" y="44" width="76" height="40" rx="8" />
      </svg>
      <div className="pad-info">
        <strong>{state.name ?? x("Kumanda bağlı değil", "No controller connected")}</strong>
        <small className="muted">
          {state.name
            ? x("Tuşlara bas, şemada yanacaklar.", "Press buttons and they light up on the diagram.")
            : x("Bir kumanda bağlayıp herhangi bir tuşa bas. Klavye tuşları da şemada görünür.", "Connect a controller and press any button. Keyboard keys show up on the diagram too.")}
        </small>
      </div>
    </div>
  );
}

function KeyMap() {
  const { x } = useConsole();
  const rows: [string, string, string][] = [
    [x("Gezin", "Navigate"), "← ↑ → ↓ / WASD", x("Yön tuşları, sol çubuk", "D-pad, left stick")],
    [x("Seç", "Select"), "Enter / Space", "✕"],
    [x("Geri", "Back"), "Esc / Backspace", "○"],
    [x("Kontrol merkezi", "Control center"), "P", "PS"],
    [x("Ana ekrana dön", "Go to the home screen"), x("P (basılı tut)", "P (hold)"), x("PS (basılı tut)", "PS (hold)")],
    [x("Seçenekler", "Options"), "M", "Options"],
    [x("Oluştur (yakala)", "Create (capture)"), "C", "Create"],
    [x("Önceki / sonraki sekme", "Previous / next tab"), "Q / E", "L1 / R1"],
    [x("Ara", "Search"), "T", "△"],
  ];
  return (
    <table className="keymap">
      <thead>
        <tr>
          <th />
          <th>{x("Klavye", "Keyboard")}</th>
          <th>{x("Kumanda", "Controller")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([a, k, p]) => (
          <tr key={a}>
            <td>{a}</td>
            <td>
              <kbd>{k}</kbd>
            </td>
            <td>{p}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
