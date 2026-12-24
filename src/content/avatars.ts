/** Profile pictures a player can pick: a gradient and one of the line icons (src/components/Icons.tsx). */
export const avatars: { id: string; icon: string; colors: [string, string, string] }[] = [
  { id: "smile", icon: "smile", colors: ["#6aa5ff", "#1d5fd6", "#0b2a78"] },
  { id: "rocket", icon: "rocket", colors: ["#fdba74", "#ea580c", "#7c2d12"] },
  { id: "planet", icon: "planet", colors: ["#c4b5fd", "#7c3aed", "#2e1065"] },
  { id: "bolt", icon: "bolt", colors: ["#fef08a", "#ca8a04", "#422006"] },
  { id: "ghost", icon: "ghost", colors: ["#e2e8f0", "#64748b", "#1e293b"] },
  { id: "flame", icon: "flame", colors: ["#fda4af", "#e11d48", "#4c0519"] },
  { id: "leaf", icon: "leaf", colors: ["#bbf7d0", "#16a34a", "#052e16"] },
  { id: "crown", icon: "crown", colors: ["#fde68a", "#b45309", "#451a03"] },
  { id: "cat", icon: "cat", colors: ["#fbcfe8", "#db2777", "#500724"] },
  { id: "diamond", icon: "diamond", colors: ["#a5f3fc", "#0891b2", "#083344"] },
  { id: "moon", icon: "moon", colors: ["#c7d2fe", "#4338ca", "#1e1b4b"] },
  { id: "heart", icon: "heart", colors: ["#fecaca", "#dc2626", "#450a0a"] },
];

/** The guest's grey picture; not offered in the picker. */
export const guestAvatar = { id: "guest", icon: "users", colors: ["#9ca3af", "#4b5563", "#262a36"] as [string, string, string] };

export const findAvatar = (id: string) => (id === "guest" ? guestAvatar : (avatars.find((a) => a.id === id) ?? avatars[0]));
