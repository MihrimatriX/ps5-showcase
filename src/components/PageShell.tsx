"use client";
/** The frame of a full-screen page (background, back button, clock, scrolling body, button hints) and its input. */
import type { ReactNode } from "react";
import { useConsole } from "@/lib/console";
import { useLayer, type Action, type TextInput } from "@/lib/input";
import type { Pos, useGrid } from "@/lib/nav";
import type { Go } from "@/lib/routes";
import { sound } from "@/lib/sound";
import { Icon } from "./Icons";
import { Hints } from "./ui";

type Shell = {
  className: string;
  bg: ReactNode;
  children: ReactNode;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  go: Go;
  title?: string;
  /** The app's tile in the corner; pages without one get the larger Settings-style title. */
  icon?: ReactNode;
  /** Tabs under the title. They stay put while the page scrolls. */
  tabs?: ReactNode;
  hint?: string;
  onBack?: () => void;
  /** Dialogs: they cover the header too, which nothing inside the scrolling body can. */
  overlay?: ReactNode;
};

export function PageShell({ className, bg, children, scrollRef, go, title, icon, tabs, hint, onBack, overlay }: Shell) {
  return (
    <div className={`screen page ${icon ? "has-icon" : ""} ${tabs ? "has-tabs" : ""} ${className}`}>
      <div className="page-bg">{bg}</div>
      <PageTop title={title} icon={icon} onBack={onBack ?? (() => (sound.back(), go({ to: "back" })))}>
        {tabs}
      </PageTop>
      <div className="page-scroll" ref={scrollRef} onScroll={(e) => e.currentTarget.parentElement!.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 60)}>
        {children}
      </div>
      <Hints options={hint} />
      {overlay}
    </div>
  );
}

/** A page's title. The app tile, or the arrow where there is none, goes back when clicked. */
export function PageTop({ title, icon, onBack, children }: { title?: string; icon?: ReactNode; onBack: () => void; children?: ReactNode }) {
  const { t } = useConsole();
  return (
    <header className="page-top">
      <button className={`back-btn ${icon ? "has-tile" : ""}`} onClick={onBack} aria-label={t("hint.back")}>
        {typeof icon === "string" ? <Icon name={icon} /> : icon}
        <Icon name="chevronLeft" className="back-arrow" />
      </button>
      {title && <h1>{title}</h1>}
      {children}
    </header>
  );
}

export function PageTabs<T extends string>({ tabs, tab, nav }: { tabs: { id: T; label: string }[]; tab: T; /** Navigation props of the n-th tab. */ nav: (i: number) => object }) {
  return (
    <nav className="page-tabs">
      {tabs.map((q, i) => (
        <button key={q.id} className={q.id === tab ? "is-active" : ""} aria-current={q.id === tab ? "page" : undefined} {...nav(i)}>
          {q.label}
        </button>
      ))}
    </nav>
  );
}

/** Arrows move the grid, ✕ activates, ○ goes back, PS opens the control center. `extra` sees every action first and returns true to keep it; `text` gets what a keyboard types. */
export function usePageInput(grid: ReturnType<typeof useGrid>, go: Go, activate: (p: Pos) => void, enabled = true, extra?: (a: Action) => boolean, text?: (e: TextInput) => void) {
  useLayer(
    (a) => {
      if (a === "home") return go({ to: "cc" });
      if (extra?.(a)) return;
      if (a === "back") {
        sound.back();
        return go({ to: "back" });
      }
      // Pages without an options menu treat the Options button like PS, as useLayer does elsewhere.
      if (a === "options") return go({ to: "cc" });
      if (grid.move(a)) return;
      if (a === "confirm") activate(grid.pos);
    },
    enabled,
    { options: true, text },
  );
}
