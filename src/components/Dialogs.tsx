"use client";
/** Small windows over any screen: a yes/no question, a list to pick from, and the profile picture picker. */
import { useState, type CSSProperties } from "react";
import { avatars } from "@/content/avatars";
import { useConsole } from "@/lib/console";
import { useLayer } from "@/lib/input";
import { sound } from "@/lib/sound";
import { Icon } from "./Icons";
import { Avatar } from "./ui";

/** Starts on "no", so a stray press never confirms. */
export function ConfirmDialog({ text, yes, no, onYes, onNo }: { text: string; yes?: string; no?: string; onYes: () => void; onNo: () => void }) {
  const { x } = useConsole();
  const [idx, setIdx] = useState(0);
  const cancel = () => (sound.back(), onNo());
  const accept = () => (sound.select(), onYes());
  useLayer((a) => {
    if (a === "left" || a === "up") (sound.move(), setIdx(0));
    else if (a === "right" || a === "down") (sound.move(), setIdx(1));
    else if (a === "confirm") (idx === 0 ? cancel : accept)();
    else if (a === "back" || a === "home") cancel();
  });
  return (
    <div className="set-modal" onClick={(e) => e.target === e.currentTarget && cancel()}>
      <div className="set-confirm" role="alertdialog" aria-modal="true" aria-label={text}>
        <p>{text}</p>
        <div>
          <button className={`btn-pill ${idx === 0 ? "is-focus" : ""}`} onMouseEnter={() => setIdx(0)} onClick={cancel}>
            {no ?? x("Vazgeç", "Cancel")}
          </button>
          <button className={`btn-play ${idx === 1 ? "is-focus" : ""}`} onMouseEnter={() => setIdx(1)} onClick={accept}>
            {yes ?? x("Evet", "Yes")}
          </button>
        </div>
      </div>
    </div>
  );
}

export type Option = { label: string; value: string | number; swatch?: string; icon?: string; danger?: boolean };

/**
 * A list to pick one thing from: a setting's values, or what to do with a game.
 * With `at` it drops down over that element, the current value lying on top of it; without, it sits in the middle.
 */
export function Picker({ title, options, value, onPick, onClose, at, side = "right" }: { title: string; options: Option[]; value?: string | number; onPick: (v: string | number) => void; onClose: () => void; at?: Element | null; /** The edge of `at` it lines up with. */ side?: "left" | "right" }) {
  const [idx, setIdx] = useState(Math.max(0, options.findIndex((o) => o.value === value)));
  const [place] = useState(() => {
    const r = at?.getBoundingClientRect();
    return r && ({ "--x": `${side === "left" ? r.left : window.innerWidth - r.right}px`, "--y": `${r.top}px`, "--n": options.length, "--at": idx } as CSSProperties);
  });
  const close = () => (sound.back(), onClose());
  const choose = (o: Option) => (sound.select(), onPick(o.value));
  useLayer(
    (a) => {
      if (a === "up" && idx > 0) (sound.move(), setIdx(idx - 1));
      else if (a === "down" && idx < options.length - 1) (sound.move(), setIdx(idx + 1));
      else if (a === "confirm") choose(options[idx]);
      else if (a === "back" || a === "left" || a === "home" || a === "options") close();
    },
    true,
    { options: true },
  );
  return (
    <div className={`set-modal ${place ? `is-drop from-${side}` : ""}`} style={place} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="set-picker" role="listbox" aria-label={title}>
        <h3>{title}</h3>
        {options.map((o, i) => (
          <button key={String(o.value)} role="option" aria-selected={o.value === value} className={`${i === idx ? "is-focus" : ""} ${o.value === value ? "is-active" : ""} ${o.danger ? "is-danger" : ""}`} onMouseEnter={() => setIdx(i)} onClick={() => choose(o)}>
            {o.swatch && <i className={`swatch-dot swatch-${o.swatch}`} />}
            {o.icon && <Icon name={o.icon} />}
            <span>{o.label}</span>
            {value !== undefined && o.value === value && <Icon name="check" />}
          </button>
        ))}
      </div>
    </div>
  );
}

const COLS = 6;

export function AvatarPicker({ value, onPick, onClose }: { value?: string; onPick: (id: string) => void; onClose: () => void }) {
  const { x } = useConsole();
  const [idx, setIdx] = useState(Math.max(0, avatars.findIndex((a) => a.id === value)));
  const step = (d: number) => {
    const n = idx + d;
    if (n < 0 || n >= avatars.length) return;
    sound.move();
    setIdx(n);
  };
  const choose = (i: number) => (sound.select(), onPick(avatars[i].id));
  useLayer((a) => {
    if (a === "left") step(-1);
    else if (a === "right") step(1);
    else if (a === "up") step(-COLS);
    else if (a === "down") step(COLS);
    else if (a === "confirm") choose(idx);
    else if (a === "back" || a === "home") (sound.back(), onClose());
  });
  return (
    <div className="set-modal" onClick={(e) => e.target === e.currentTarget && (sound.back(), onClose())}>
      <div className="avatar-picker" role="listbox" aria-label={x("Profil resmi", "Profile picture")}>
        <h3>{x("Profil resmini seç", "Choose a profile picture")}</h3>
        <div>
          {avatars.map((a, i) => (
            <button key={a.id} role="option" aria-selected={a.id === value} aria-label={a.id} className={i === idx ? "is-focus" : ""} onMouseEnter={() => setIdx(i)} onClick={() => choose(i)}>
              <Avatar id={a.id} size="lg" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
