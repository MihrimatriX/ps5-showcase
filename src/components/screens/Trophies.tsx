"use client";
/** Trophies: the player's level and the sets, then one set's cards. */
import { useRef, useState } from "react";
import { countTiers, levelTier, setProgress, tierName, trophyLevel, trophySets, type TrophySet } from "@/content/trophies";
import { useConsole } from "@/lib/console";
import { percent, pick } from "@/lib/i18n";
import { navProps, useGrid, useScrollToFocus, type Pos } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import type { Tier, Trophy } from "@/lib/types";
import { CoverArt } from "../CoverArt";
import { Picker } from "../Dialogs";
import { Icon, TrophyIcon } from "../Icons";
import { PageShell, usePageInput } from "../PageShell";
import { AmbientBg, TierCounts } from "../ui";

const TIERS: Tier[] = ["platinum", "gold", "silver", "bronze"];

/** One trophy: its cup when you have it, a grey one with a lock until then. */
export function TrophyCard({ trophy: q, nav }: { trophy: Trophy; nav: object }) {
  const { lang, earned } = useConsole();
  const got = earned[q.id];
  return (
    <div className={`tro-card ${got ? "is-earned" : "is-locked"}`} {...nav}>
      <span className={`tro-disc tier-${q.tier}`}>
        {got ? <TrophyIcon tier={q.tier} /> : <Icon name="trophy-solid" />}
        {!got && <Icon name="lock-solid" className="tro-lock" />}
      </span>
      <small>
        {tierName[q.tier][lang]}
        {got && ` · ${new Date(got).toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
      </small>
      <strong>{pick(lang, q.name)}</strong>
      <span>{pick(lang, q.detail)}</span>
    </div>
  );
}

/** What a set is filed under: its game's cover, or the four shapes for the console's own trophies. */
function SetArt({ set }: { set: TrophySet }) {
  const p = useConsole().find(set.id);
  return p ? <CoverArt src={p.cover} seed={p.id} motif={p.motif} palette={p.palette} /> : <Icon name="shapes" />;
}

const setTitle = (s: TrophySet, lang: "tr" | "en") => (typeof s.title === "string" ? s.title : pick(lang, s.title));

export function TrophiesPage({ go, set }: { go: Go; /** Open straight at this set. */ set?: string }) {
  const [open, setOpen] = useState<string | undefined>(set);
  /** The set the list was left for: coming back lands on it. */
  const [last, setLast] = useState<string>();
  const shown = trophySets.find((s) => s.id === open);
  if (!shown) return <SetList go={go} first={last} onOpen={(s) => (setOpen(s.id), setLast(s.id))} />;
  return <SetPage key={open} go={go} set={shown} onBack={set ? undefined : () => (sound.back(), setOpen(undefined))} />;
}

/** The console's own set and the games played so far, the latest trophy first. A game's set turns up once it has been started. */
function useSets() {
  const { earned, find, opened } = useConsole();
  const when = (s: TrophySet) => s.trophies.reduce((m, q) => ((earned[q.id] ?? "") > m ? earned[q.id] : m), "");
  return trophySets.filter((s) => s.id === "console" || find(s.id)?.builtin || opened.includes(s.id) || when(s)).sort((a, b) => when(b).localeCompare(when(a)));
}

function SetList({ go, first, onOpen }: { go: Go; first?: string; onOpen: (s: TrophySet) => void }) {
  const { t, x, lang, earned } = useConsole();
  const sets = useSets();
  const scrollRef = useRef<HTMLDivElement>(null);
  const grid = useGrid(sets.map(() => 1), { r: Math.max(0, sets.findIndex((s) => s.id === first)), c: 0 });
  useScrollToFocus(scrollRef, grid.pos);
  const activate = ({ r }: Pos) => (sound.select(), onOpen(sets[r]));
  usePageInput(grid, go, activate);
  const counts = countTiers(earned);
  const { level, progress } = trophyLevel(counts);
  const total = TIERS.reduce((s, k) => s + counts[k], 0);
  return (
    <PageShell className="trophies-page" scrollRef={scrollRef} go={go} bg={<AmbientBg light />} title={t("trophies")}>
      <dl className="tro-sum">
        <div>
          <dt>{x("Kupa seviyesi", "Trophy level")}</dt>
          <dd className="tro-level">
            <TrophyIcon tier={levelTier(level)} />
            {level}
          </dd>
        </div>
        <div>
          <dt>{x("Sonraki seviye", "Next level")}</dt>
          <dd>{percent(progress, lang)}</dd>
          <span className="thin-bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-label={x("Sonraki seviyeye ilerleme", "Progress to the next level")}>
            <span style={{ width: `${progress}%` }} />
          </span>
        </div>
        <div>
          <dt>{x("Toplam", "Total")}</dt>
          <dd>{total}</dd>
        </div>
        <TierCounts counts={counts} />
      </dl>
      <div className="tro-sets">
        {sets.map((s, r) => {
          const done = Math.round(setProgress(s.trophies, earned));
          return (
            <button key={s.id} className="tro-set" {...navProps(grid.pos, r, 0, grid.focus, () => activate({ r, c: 0 }))}>
              <span className="tro-set-art">
                <SetArt set={s} />
              </span>
              <span className="tro-set-text">
                <strong>{setTitle(s, lang)}</strong>
                <span className="thin-bar">
                  <span style={{ width: `${done}%` }} />
                </span>
              </span>
              <b>{percent(done, lang)}</b>
              <span className="tro-set-n">
                {s.trophies.filter((q) => earned[q.id]).length}/{s.trophies.length}
              </span>
            </button>
          );
        })}
      </div>
      <p className="page-note">{t("trophy.consoleNote")}</p>
    </PageShell>
  );
}

const ORDERS = ["default", "earned", "grade"] as const;

function SetPage({ go, set: s, onBack }: { go: Go; set: TrophySet; onBack?: () => void }) {
  const { t, x, lang, earned } = useConsole();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLButtonElement>(null);
  const [order, setOrder] = useState<(typeof ORDERS)[number]>("default");
  const [sorting, setSorting] = useState(false);
  const list = [...s.trophies];
  if (order === "earned") list.sort((a, b) => (earned[b.id] ?? "").localeCompare(earned[a.id] ?? ""));
  if (order === "grade") list.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  const orderName = { default: x("Varsayılan", "Default"), earned: x("Kazanılma tarihi", "Date earned"), grade: x("Derece", "Grade") };
  const grid = useGrid([1, list.length], { r: 1, c: 0 });
  useScrollToFocus(scrollRef, grid.pos);
  const activate = ({ r }: Pos) => {
    if (r === 0) (sound.select(), setSorting(true));
  };
  usePageInput(grid, go, activate, !sorting, (a) => (a === "back" && onBack ? (onBack(), true) : false));
  const got = s.trophies.filter((q) => earned[q.id]);
  const counts = Object.fromEntries(s.trophies.map(({ tier }) => [tier, got.filter((q) => q.tier === tier).length])) as Partial<Record<Tier, number>>;
  const done = Math.round(setProgress(s.trophies, earned));
  return (
    <PageShell
      className="trophy-set"
      scrollRef={scrollRef}
      go={go}
      onBack={onBack}
      bg={<AmbientBg light />}
      icon={<SetArt set={s} />}
      title={setTitle(s, lang)}
      overlay={
        sorting && (
          <Picker title={x("Sırala", "Sort by")} at={sortRef.current} side="left" value={order} options={ORDERS.map((o) => ({ label: orderName[o], value: o }))} onClose={() => setSorting(false)} onPick={(v) => (setOrder(v as typeof order), setSorting(false), grid.focus(1, 0))} />
        )
      }
    >
      <dl className="tro-sum">
        <div>
          <dt>{x("İlerleme", "Progress")}</dt>
          <dd>{percent(done, lang)}</dd>
          <span className="thin-bar">
            <span style={{ width: `${done}%` }} />
          </span>
        </div>
        <div>
          <dt>{x("Kazanılan", "Earned")}</dt>
          <dd>
            {got.length}/{s.trophies.length}
          </dd>
        </div>
        <TierCounts counts={counts} />
      </dl>
      <div className="sort-by">
        {x("Sırala", "Sort by")}
        <button ref={sortRef} {...navProps(grid.pos, 0, 0, grid.focus, () => activate({ r: 0, c: 0 }))}>
          {orderName[order]}
          <Icon name="caret" />
        </button>
      </div>
      <div className="row-scroll" data-row-scroll aria-label={t("trophies")}>
        {list.map((q, i) => (
          <TrophyCard key={q.id} trophy={q} nav={navProps(grid.pos, 1, i, grid.focus, () => {})} />
        ))}
      </div>
    </PageShell>
  );
}
