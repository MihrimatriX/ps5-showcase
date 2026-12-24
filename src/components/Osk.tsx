"use client";
/** The on-screen keyboard, for typing with a controller. Used by the search screen and by the text prompt. */
import { useMemo, useState } from "react";
import { useConsole } from "@/lib/console";
import { useLayer, type Action, type TextInput } from "@/lib/input";
import { sound } from "@/lib/sound";
import { Icon } from "./Icons";

const letters = {
  tr: ["1234567890", "qwertyuıopğü", "asdfghjklşi", "zxcvbnmöç.?"],
  en: ["1234567890", "qwertyuiop", "asdfghjkl'", "zxcvbnm,.?"],
};
type Key = { id: string; label: string; ch?: string; icon?: string; wide?: number };

/** The keyboard's state: which key has the focus, moving it, and pressing it. `type` gets the text, `done` the Done key. */
export function useOsk(type: (t: TextInput | { type: "clear" }) => void, done: () => void) {
  const { lang, x } = useConsole();
  const [at, setAt] = useState({ r: 2, c: 0 });
  const [upper, setUpper] = useState(false);
  const keys: Key[][] = useMemo(
    () => [
      ...letters[lang].map((row) =>
        row.split("").map((k) => {
          const ch = upper ? k.toLocaleUpperCase(lang) : k;
          return { id: k, label: ch, ch };
        }),
      ),
      [
        { id: "shift", label: x("Büyük harf", "Shift"), icon: "shift", wide: 1.5 },
        { id: "space", label: x("Boşluk", "Space"), ch: " ", icon: "space", wide: 4 },
        { id: "delete", label: x("Sil", "Delete"), icon: "backspace", wide: 1.5 },
        { id: "clear", label: x("Temizle", "Clear"), wide: 2 },
        { id: "done", label: x("Bitti", "Done"), wide: 2 },
      ],
    ],
    [lang, upper, x],
  );

  const press = (k: Key) => {
    if (k.id === "done") return done();
    sound.move();
    if (k.ch) {
      type({ type: "char", ch: k.ch });
      if (upper && k.ch !== " ") setUpper(false);
    } else if (k.id === "shift") setUpper(!upper);
    else if (k.id === "delete") type({ type: "backspace" });
    else type({ type: "clear" });
  };

  /** Rows are uneven, so up and down go by horizontal position, not by index. */
  const vertical = (d: number) => {
    const width = (row: Key[]) => row.reduce((s, k) => s + (k.wide ?? 1), 0);
    const from = keys[at.r];
    const row = keys[at.r + d];
    const target = ((width(from.slice(0, at.c)) + (from[at.c].wide ?? 1) / 2) / width(from)) * width(row);
    let acc = 0;
    const c = row.findIndex((k) => (acc += k.wide ?? 1) >= target);
    setAt({ r: at.r + d, c: c < 0 ? row.length - 1 : c });
  };

  /** Handles an action; false when the focus would leave the keyboard. */
  const act = (a: Action) => {
    if (a === "confirm") return press(keys[at.r][at.c]), true;
    const next = { left: at.c > 0, right: at.c < keys[at.r].length - 1, up: at.r > 0, down: at.r < keys.length - 1 }[a as "left"];
    if (!next) return a === "left" || a === "right";
    sound.move();
    if (a === "left" || a === "right") setAt({ r: at.r, c: at.c + (a === "left" ? -1 : 1) });
    else vertical(a === "up" ? -1 : 1);
    return true;
  };

  return { keys, at, setAt, press, act, upper };
}

export function Osk({ osk, active = true, onHover }: { osk: ReturnType<typeof useOsk>; active?: boolean; onHover?: () => void }) {
  const { x } = useConsole();
  return (
    <div className={`osk ${active ? "is-active" : ""}`} role="group" aria-label={x("Ekran klavyesi", "On-screen keyboard")}>
      {osk.keys.map((row, r) => (
        <div key={r} className="osk-row">
          {row.map((k, c) => (
            <button
              key={k.id}
              className={`osk-key ${active && osk.at.r === r && osk.at.c === c ? "is-focus" : ""} ${k.ch && k.ch !== " " ? "" : "osk-fn"} ${k.id === "shift" && osk.upper ? "is-on" : ""}`}
              style={{ flexGrow: k.wide ?? 1 }}
              onMouseEnter={() => document.documentElement.dataset.input === "pointer" && (onHover?.(), osk.setAt({ r, c }))}
              onClick={() => (onHover?.(), osk.setAt({ r, c }), osk.press(k))}
              aria-label={k.label}
            >
              {k.icon ? <Icon name={k.icon} /> : k.ch ? k.label : <span className="osk-word">{k.label}</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Ask for a line of text: a name, a message. A physical keyboard types straight into it; phones use their own. */
export function TextPrompt({ title, initial = "", max, onDone, onClose }: { title: string; initial?: string; max: number; onDone: (text: string) => void; onClose: () => void }) {
  const { x } = useConsole();
  const [text, setText] = useState(initial);
  const [touch] = useState(() => document.documentElement.dataset.input === "touch");
  const done = () => {
    if (!text.trim()) return sound.error();
    sound.select();
    onDone(text.trim());
  };
  const type = (t: TextInput | { type: "clear" }) => setText((v) => (t.type === "clear" ? "" : t.type === "backspace" ? v.slice(0, -1) : (v + t.ch).slice(0, max)));
  const osk = useOsk(type, done);
  const [typed, setTyped] = useState(false);
  useLayer(
    (a) => {
      if (a === "back" || a === "home") return sound.back(), onClose();
      // Right after typing on a real keyboard, Enter means "done", not the key that happens to have the focus.
      if (a === "confirm" && typed) return done();
      setTyped(false);
      osk.act(a);
    },
    true,
    { text: (t) => (setTyped(true), type(t)) },
  );
  return (
    <div className="set-modal prompt" onClick={(e) => e.target === e.currentTarget && (sound.back(), onClose())}>
      <form className="prompt-box" role="dialog" aria-modal="true" aria-label={title} onSubmit={(e) => (e.preventDefault(), done())}>
        <h3>{title}</h3>
        <label className="search-field is-active">
          <input value={text} onChange={(e) => setText(e.target.value.slice(0, max))} autoFocus={touch} readOnly={!touch} aria-label={title} enterKeyHint="done" />
          <small className="muted">
            {text.length}/{max}
          </small>
        </label>
        {touch ? (
          <button className="btn-play" type="submit">
            {x("Tamam", "Done")}
          </button>
        ) : (
          <Osk osk={osk} />
        )}
      </form>
    </div>
  );
}
