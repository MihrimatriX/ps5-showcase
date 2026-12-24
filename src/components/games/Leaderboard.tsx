"use client";
/** High scores: the player among their (made-up) friends. */
import { friends } from "@/content/friends";
import { useConsole } from "@/lib/console";
import { Avatar } from "../ui";

export function Leaderboard({ game, limit = 7 }: { game: string; limit?: number }) {
  const { user, nameOf, progress, lang } = useConsole();
  const rows = [...friends.map((f) => ({ id: f.id, name: f.name, avatar: f.avatar, score: f.lumen, me: false })), { id: user.id, name: nameOf(user), avatar: user.avatar, score: progress.scores[game] ?? 0, me: true }]
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, place: i + 1 }));
  // The player's own row always shows, even below the cut.
  const shown = rows.filter((r) => r.place <= limit || r.me);
  return (
    <ol className="leaderboard">
      {shown.map((r) => (
        <li key={r.id} className={r.me ? "is-me" : ""}>
          <b>{r.place}</b>
          <Avatar id={r.avatar} size="sm" />
          <span>{r.name}</span>
          <strong>{r.score ? r.score.toLocaleString(lang) : "—"}</strong>
        </li>
      ))}
    </ol>
  );
}
