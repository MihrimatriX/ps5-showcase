"use client";
/** People: Game Base (the friends list with its chats) and the profile of the player or of a friend. */
import { useEffect, useRef, useState } from "react";
import { findFriend, friends, presence, quickReplies, type Friend } from "@/content/friends";
import { LUMEN } from "@/content/lumen";
import { countTiers, findTrophy, levelTier, tierName, trophyLevel } from "@/content/trophies";
import { useCaptures } from "@/lib/captures";
import { GUEST, useConsole } from "@/lib/console";
import { pick } from "@/lib/i18n";
import { useLayer } from "@/lib/input";
import { navProps, useColumns, useGrid, useScrollToFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Project, Tier } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { AvatarPicker } from "../Dialogs";
import { Icon, TrophyIcon } from "../Icons";
import { TextPrompt } from "../Osk";
import { PageShell, PageTabs, PageTop, usePageInput } from "../PageShell";
import { AmbientBg, Avatar, Hints, TierCounts, playtime } from "../ui";
import { TrophyCard } from "./Trophies";
import { useMinute } from "./Welcome";

function Presence({ friend }: { friend: Friend }) {
  const { t, x } = useConsole();
  const now = presence(friend);
  return <small className={`presence ${now.online ? "is-online" : ""}`}>{now.game ? x(`${now.game.title} oynuyor`, `Playing ${now.game.title}`) : now.online ? t("online") : t("offline")}</small>;
}

/* ------------------------------------------------------------------ game base */

const MAX_MESSAGE = 120;

export function GameBase({ friend: first, go }: { friend?: string; go: Go }) {
  const { x, lang, user, progress, typing, sendMessage, chatOpen } = useConsole();
  useMinute();
  const [who, setWho] = useState(Math.max(0, friends.findIndex((f) => f.id === first)));
  const [pane, setPane] = useState<"friends" | "chat">(first ? "chat" : "friends");
  const [act, setAct] = useState(0);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const friend = friends[who];
  const chat = progress.chats[friend.id] ?? [];
  const log = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // While a chat is on screen its answers don't pop up as notifications.
  useEffect(() => {
    chatOpen.current = friend.id;
    return () => {
      chatOpen.current = null;
    };
  }, [friend.id, chatOpen]);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [chat.length, typing, friend.id]);
  useEffect(() => {
    if (document.documentElement.dataset.input !== "pointer") list.current?.querySelector(".is-sel")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [who]);

  const say = (text: string) => {
    sound.select();
    sendMessage(friend.id, text);
  };
  const actions = [
    { key: "write", icon: "edit", label: x("Mesaj yaz", "Write a message"), run: () => (sound.select(), setWriting(true)) },
    ...quickReplies.map((q, i) => ({ key: `q${i}`, icon: "", label: pick(lang, q), run: () => say(pick(lang, q)) })),
    { key: "profile", icon: "users", label: x("Profili gör", "View profile"), run: () => (sound.select(), go({ to: "profile", friend: friend.id })) },
  ];
  const choose = (i: number) => {
    if (i < 0 || i >= friends.length) return;
    sound.move();
    setWho(i);
  };

  useLayer(
    (a) => {
      if (a === "home") return go({ to: "cc" });
      if (pane === "friends") {
        if (a === "up") choose(who - 1);
        else if (a === "down") choose(who + 1);
        else if (a === "right" || a === "confirm") (sound.move(), setPane("chat"), setAct(0));
        else if (a === "back") (sound.back(), go({ to: "back" }));
        return;
      }
      if (a === "left" && act > 0) (sound.move(), setAct(act - 1));
      else if (a === "right" && act < actions.length - 1) (sound.move(), setAct(act + 1));
      else if (a === "up" || a === "down") log.current?.scrollBy({ top: a === "up" ? -120 : 120, behavior: "smooth" });
      else if (a === "confirm") actions[act].run();
      else if (a === "back" || a === "left") (sound.back(), setPane("friends"));
      else if (a === "l1") choose(who - 1);
      else if (a === "r1") choose(who + 1);
    },
    !writing,
  );

  const hover = (fn: () => void) => ({ onMouseEnter: () => document.documentElement.dataset.input === "pointer" && fn() });
  return (
    <div className="screen page gamebase">
      <AmbientBg light />
      <PageTop title="Game Base" onBack={() => (sound.back(), go({ to: "back" }))} />
      <div className="gb">
        <div className={`gb-friends ${pane === "friends" ? "is-active" : ""}`} ref={list} role="listbox" aria-label={x("Arkadaşlar", "Friends")}>
          {friends.map((f, i) => {
            const last = progress.chats[f.id]?.at(-1);
            return (
              <button key={f.id} role="option" aria-selected={i === who} className={`gb-friend ${i === who ? "is-sel" : ""} ${pane === "friends" && i === who ? "is-focus" : ""}`} onClick={() => (choose(i), setPane("chat"))}>
                <Avatar id={f.avatar} />
                <span>
                  <strong>{f.name}</strong>
                  {typing === f.id ? <small className="presence is-online">{x("yazıyor…", "typing…")}</small> : last ? <small className="presence">{last.text}</small> : <Presence friend={f} />}
                </span>
              </button>
            );
          })}
        </div>
        <section className="gb-chat">
          <header>
            <Avatar id={friend.avatar} />
            <span>
              <strong>{friend.name}</strong>
              <Presence friend={friend} />
            </span>
          </header>
          <div className="gb-log" ref={log} aria-live="polite">
            {chat.length === 0 && <p className="muted gb-empty">{x(`${friend.name} ile sohbetin burada başlıyor. Arkadaşların hayalî, yanıtları hazır metinlerdir.`, `This is the start of your chat with ${friend.name}. Your friends are made up and their replies are scripted.`)}</p>}
            {chat.map((m, i) => (
              <p key={i} className={`bubble ${m.mine ? "is-mine" : ""}`}>
                {m.text}
                <time>{new Date(m.at).toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
              </p>
            ))}
            {typing === friend.id && (
              <p className="bubble is-typing" aria-label={x("yazıyor", "typing")}>
                <i />
                <i />
                <i />
              </p>
            )}
          </div>
          <div className="gb-actions">
            {actions.map((b, i) => (
              <button key={b.key} className={`gb-action ${pane === "chat" && act === i ? "is-focus" : ""}`} onClick={() => (setPane("chat"), setAct(i), b.run())} {...hover(() => (setPane("chat"), setAct(i)))}>
                {b.icon && <Icon name={b.icon} />}
                {b.label}
              </button>
            ))}
          </div>
          {/* For a mouse or a finger. With a pad, "Write a message" opens the on-screen keyboard. */}
          <form
            className="gb-input"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              say(draft);
              setDraft("");
            }}
          >
            <Avatar id={user.avatar} size="sm" />
            <input value={draft} onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE))} onKeyDown={(e) => (e.stopPropagation(), e.key === "Escape" && e.currentTarget.blur())} placeholder={x("Mesaj yaz", "Write a message")} aria-label={x("Mesaj yaz", "Write a message")} enterKeyHint="send" />
            <button type="submit" className="btn-round" aria-label={x("Gönder", "Send")}>
              <Icon name="send" />
            </button>
          </form>
        </section>
      </div>
      {writing && (
        <TextPrompt
          title={x(`${friend.name} için mesaj`, `Message to ${friend.name}`)}
          max={MAX_MESSAGE}
          onClose={() => setWriting(false)}
          onDone={(text) => {
            setWriting(false);
            sendMessage(friend.id, text);
          }}
        />
      )}
      <Hints />
    </div>
  );
}

/* ------------------------------------------------------------------ profile */

export function ProfilePage({ friend: id, go }: { friend?: string; go: Go }) {
  const friend = findFriend(id);
  return friend ? <FriendProfile key={friend.id} friend={friend} go={go} /> : <OwnProfile go={go} />;
}

type Button = { label: string; icon: string; run: () => void };
type Tab = "overview" | "games" | "friends";

/** The key art of the last game over the top of a profile, like a cover image. */
const Cover = ({ game: p }: { game?: Project }) => (
  <>
    <AmbientBg light />
    {p && <CoverArt src={p.hero ?? p.cover} seed={p.id} motif={p.motif} palette={p.palette} className="profile-cover" />}
  </>
);

/** Picture, name and the round buttons; the label of the focused button shows under it. */
function Head({ avatar, name, note, buttons, nav }: { avatar: string; name: string; note: React.ReactNode; buttons: Button[]; nav: (i: number) => object }) {
  return (
    <section className="profile-head">
      <Avatar id={avatar} size="xl" />
      <div>
        <h1>{name}</h1>
        {note}
      </div>
      <div className="profile-buttons">
        {buttons.map((b, i) => (
          <button key={b.icon} aria-label={b.label} {...nav(i)}>
            <span className="btn-round">
              <Icon name={b.icon} />
            </span>
            <span>{b.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function OwnProfile({ go }: { go: Go }) {
  const { t, x, lang, user, nameOf, earned, progress, find, editUser } = useConsole();
  useMinute();
  const shots = useCaptures().list.filter((c) => c.user === user.id).length;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edit, setEdit] = useState<null | "name" | "avatar">(null);
  const [tab, setTab] = useState<Tab>("overview");
  const cols = useColumns([[760, 3]], 6);
  const counts = countTiers(earned);
  const { level, progress: toNext } = trophyLevel(counts);
  const played = progress.opened.flatMap((g) => find(g) ?? []).filter((p) => p.kind !== "movie");
  const latest = Object.entries(earned)
    .sort((a, b) => b[1].localeCompare(a[1]))
    .slice(0, 12)
    .flatMap(([k]) => findTrophy(k) ?? []);
  const total = Object.values(progress.seconds).reduce((s, n) => s + n, 0);
  const buttons: Button[] = [
    // The guest is nobody in particular, so there's nothing to edit.
    ...(user.id === GUEST.id
      ? []
      : [
          { label: x("Adını değiştir", "Change name"), icon: "edit", run: () => setEdit("name") },
          { label: x("Resmini değiştir", "Change picture"), icon: "smile", run: () => setEdit("avatar") },
        ]),
    { label: x("Kullanıcı değiştir", "Switch user"), icon: "switcher", run: () => go({ to: "users" }) },
  ];
  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: x("Genel bakış", "Overview") },
    { id: "games", label: t("tab.games") },
    { id: "friends", label: x("Arkadaşlar", "Friends") },
  ];

  const last = played[0];
  const cards = [
    {
      key: "trophies",
      title: t("trophies"),
      run: () => go({ to: "trophies" }),
      body: (
        <>
          <span className="pro-level">
            <TrophyIcon tier={levelTier(level)} />
            <b>{level}</b>
            <span className="thin-bar">
              <span style={{ width: `${toNext}%` }} />
            </span>
          </span>
          <TierCounts counts={counts} />
        </>
      ),
    },
    ...(last
      ? [
          {
            key: "last",
            title: x("Son oynanan", "Last played"),
            run: () => go({ to: "game", project: last }),
            body: (
              <span className="pro-last">
                <CoverArt src={last.cover} seed={last.id} motif={last.motif} palette={last.palette} />
                <span>
                  <strong>{last.title}</strong>
                  <small>{progress.seconds[last.id] ? playtime(progress.seconds[last.id], lang) : pick(lang, last.genre)}</small>
                </span>
              </span>
            ),
          },
        ]
      : []),
    {
      key: "numbers",
      title: x("Etkinliğin", "Your activity"),
      run: () => go({ to: "gallery" }),
      body: (
        <dl>
          {[
            [x("Başlatılan oyun", "Games started"), String(played.length)],
            [t("playtime"), total ? playtime(total, lang) : "—"],
            [x("Yakalama", "Captures"), String(shots)],
            [x("Lumen Rush rekoru", "Lumen Rush best"), progress.scores[LUMEN]?.toLocaleString(lang) ?? "—"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ),
    },
  ];
  // Navigation rows under the buttons and the tabs, by tab.
  const lines = (n: number, per: number) => Array.from({ length: Math.ceil(n / per) }, (_, r) => Math.min(per, n - r * per));
  const below = { overview: [cards.length, latest.length], games: lines(played.length, cols), friends: lines(friends.length, 1) }[tab];
  const grid = useGrid([buttons.length, tabs.length, ...below]);
  useScrollToFocus(scrollRef, grid.pos);
  const pickTab = (n: number) => tabs[n] && (sound.move(), setTab(tabs[n].id), grid.focus(1, n));
  const activate = ({ r, c }: Pos) => {
    if (r === 1) return void pickTab(c);
    sound.select();
    if (r === 0) return buttons[c].run();
    if (tab === "overview") return r === 2 ? cards[c].run() : go({ to: "trophies" });
    if (tab === "games") return go({ to: "game", project: played[(r - 2) * cols + c] });
    go({ to: "profile", friend: friends[r - 2].id });
  };
  usePageInput(grid, go, activate, !edit, (a) => {
    const n = tabs.findIndex((q) => q.id === tab);
    if (a === "l1" || a === "r1") return pickTab(n + (a === "l1" ? -1 : 1)), true;
    // Along the tabs, moving opens them.
    if (grid.pos.r === 1 && (a === "left" || a === "right")) return pickTab(grid.pos.c + (a === "left" ? -1 : 1)), true;
    return false;
  });
  const np = (r: number, c: number) => navProps(grid.pos, r, c, grid.focus, () => activate({ r, c }));

  const overlay = (
    <>
      {edit === "name" && (
        <TextPrompt
          title={x("Adın ne olsun?", "What should we call you?")}
          initial={user.name}
          max={16}
          onClose={() => setEdit(null)}
          onDone={(name) => {
            editUser(user.id, { name });
            setEdit(null);
          }}
        />
      )}
      {edit === "avatar" && (
        <AvatarPicker
          value={user.avatar}
          onClose={() => setEdit(null)}
          onPick={(avatar) => {
            editUser(user.id, { avatar });
            setEdit(null);
          }}
        />
      )}
    </>
  );

  return (
    <PageShell className="profile" scrollRef={scrollRef} overlay={overlay} go={go} bg={<Cover game={last} />}>
      <Head avatar={user.avatar} name={nameOf(user)} note={<small className="presence is-online">{t("online")}</small>} buttons={buttons} nav={(i) => np(0, i)} />
      <PageTabs tabs={tabs} tab={tab} nav={(i) => np(1, i)} />
      {tab === "overview" && (
        <>
          <div className="pro-cards">
            {cards.map((k, i) => (
              <button key={k.key} className="pro-card" {...np(2, i)}>
                <small>{k.title}</small>
                {k.body}
              </button>
            ))}
          </div>
          {latest.length > 0 && (
            <section className="page-section">
              <h2>{x("Son kupalar", "Latest trophies")}</h2>
              <div className="row-scroll" data-row-scroll>
                {latest.map((q, i) => (
                  <TrophyCard key={q.id} trophy={q} nav={np(3, i)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {tab === "games" &&
        (played.length ? (
          <div className="store-grid" style={{ ["--cols" as string]: cols }}>
            {played.map((p, i) => (
              <button key={p.id} className="store-item" {...np(2 + Math.floor(i / cols), i % cols)}>
                <span className="lib-art">
                  <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} />
                </span>
                <span className="store-name">{p.title}</span>
                <span className="store-price is-owned">{progress.seconds[p.id] ? playtime(progress.seconds[p.id], lang) : "—"}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="empty muted">{x("Oynadığın oyunlar burada görünür.", "The games you play show up here.")}</p>
        ))}
      {tab === "friends" && (
        <div className="people">
          {friends.map((f, i) => (
            <button key={f.id} className="gb-friend" {...np(2 + i, 0)}>
              <Avatar id={f.avatar} />
              <span>
                <strong>{f.name}</strong>
                <Presence friend={f} />
              </span>
            </button>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function FriendProfile({ friend: f, go }: { friend: Friend; go: Go }) {
  const { x, lang, user, nameOf, earned, progress } = useConsole();
  useMinute();
  const scrollRef = useRef<HTMLDivElement>(null);
  const game = presence(f).game;
  const mine = countTiers(earned);
  const buttons: Button[] = [
    { label: x("Mesaj gönder", "Send a message"), icon: "chat-solid", run: () => go({ to: "gamebase", friend: f.id }) },
    ...(game ? [{ label: game.title, icon: "pad-solid", run: () => go({ to: "game", project: game }) }] : []),
  ];
  const grid = useGrid([buttons.length]);
  const activate = ({ c }: Pos) => (sound.select(), buttons[c].run());
  usePageInput(grid, go, activate);
  const rows: [string, number, number][] = [
    [x("Kupa seviyesi", "Trophy level"), trophyLevel(mine).level, trophyLevel(f.trophies).level],
    ...(["platinum", "gold", "silver", "bronze"] as Tier[]).map((k): [string, number, number] => [tierName[k][lang], mine[k], f.trophies[k]]),
    [x("Lumen Rush rekoru", "Lumen Rush best"), progress.scores[LUMEN] ?? 0, f.lumen],
  ];
  return (
    <PageShell className="profile" scrollRef={scrollRef} go={go} bg={<Cover game={game} />}>
      <Head
        avatar={f.avatar}
        name={f.name}
        note={
          <>
            <Presence friend={f} />
            <p className="muted">{pick(lang, f.bio)}</p>
          </>
        }
        buttons={buttons}
        nav={(i) => navProps(grid.pos, 0, i, grid.focus, () => activate({ r: 0, c: i }))}
      />
      <section className="page-section">
        <h2>{x("Kupaları karşılaştır", "Compare trophies")}</h2>
        <table className="compare">
          <thead>
            <tr>
              <th />
              <th>
                <Avatar id={user.avatar} size="sm" /> {nameOf(user)}
              </th>
              <th>
                <Avatar id={f.avatar} size="sm" /> {f.name}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, a, b]) => (
              <tr key={k}>
                <th>{k}</th>
                <td className={a > b ? "is-best" : ""}>{a.toLocaleString(lang)}</td>
                <td className={b > a ? "is-best" : ""}>{b.toLocaleString(lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PageShell>
  );
}
