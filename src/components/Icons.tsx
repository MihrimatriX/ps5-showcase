/** Original icons, drawn on a 24px grid. The "-solid" ones are for the top bar, the control center and the home row, where the console uses filled icons. */
import type { ReactElement } from "react";
import type { Tier } from "@/lib/types";

const solid = (d: string) => <path d={d} fill="currentColor" stroke="none" fillRule="evenodd" />;

const paths: Record<string, ReactElement> = {
  "search-solid": solid("M10 3a7 7 0 1 0 4.1 12.7l4.9 4.9a1.4 1.4 0 0 0 2-2l-4.9-4.9A7 7 0 0 0 10 3zM10 5.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8z"),
  "gear-solid": solid("M10.1 5.2 10.4 2.6h3.2l.3 2.6 1.6.6 2-1.6 2.3 2.3-1.6 2 .6 1.6 2.6.3v3.2l-2.6.3-.6 1.6 1.6 2-2.3 2.3-2-1.6-1.6.6-.3 2.6h-3.2l-.3-2.6-1.6-.6-2 1.6-2.3-2.3 1.6-2-.6-1.6-2.6-.3v-3.2l2.6-.3.6-1.6-1.6-2 2.3-2.3 2 1.6zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"),
  "home-solid": solid("M12 3 2.6 11.6h2.7V20h4.9v-5.4h3.6V20h4.9v-8.4h2.7z"),
  "bell-solid": solid("M12 2.8c-.9 0-1.5.6-1.5 1.5A6 6 0 0 0 6 10.2v4.5l-1.9 2.7v1h15.8v-1L18 14.7v-4.5a6 6 0 0 0-4.5-5.9c0-.9-.6-1.5-1.5-1.5zM9.7 19.7a2.3 2.3 0 0 0 4.6 0z"),
  /** Two smiling faces: friends and Game Base. */
  "faces-solid": solid("M11 3h7.5A2.5 2.5 0 0 1 21 5.5V11a2.5 2.5 0 0 1-2.5 2.5h-1.7V11A3.8 3.8 0 0 0 13 7.2H8.5V5.5A2.5 2.5 0 0 1 11 3zM5.5 8.7H13a2.3 2.3 0 0 1 2.3 2.3v7.3a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 18.3v-7a2.5 2.5 0 0 1 2.5-2.6zM6.9 11.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM11.4 11.8a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM6 15.4a3.2 3.2 0 0 0 6.3 0z"),
  smile: solid("M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM8.4 7.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM15.6 7.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM6.8 13.2a5.3 5.3 0 0 0 10.4 0z"),
  "music-solid": solid("M9 5 20.4 2.8v12.8a3.1 3.1 0 1 1-2.2-3V7.7l-7 1.4v8.5a3.1 3.1 0 1 1-2.2-3z"),
  "volume-solid": (
    <>
      {solid("M3 8.8h3.8L12 4.4v15.2l-5.2-4.4H3z")}
      <path d="M15.4 9a4.2 4.2 0 0 1 0 6M18 6.2a8.2 8.2 0 0 1 0 11.6" strokeWidth="2.1" />
    </>
  ),
  "mute-solid": (
    <>
      {solid("M3 8.8h3.8L12 4.4v15.2l-5.2-4.4H3z")}
      <path d="m15.6 9.4 5.2 5.2M20.8 9.4l-5.2 5.2" strokeWidth="2.1" />
    </>
  ),
  "download-solid": <path d="M12 4v10.5M7.2 10.2 12 15l4.8-4.8M5 19.8h14" strokeWidth="2.3" />,
  "power-solid": <path d="M12 3v8.5M7 6.2a7.5 7.5 0 1 0 10 0" strokeWidth="2.2" />,
  "access-solid": (
    <>
      <circle cx="12" cy="12" r="9.2" strokeWidth="1.9" />
      {solid("M12 5.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z")}
      <path d="M7.6 10.2c3 .8 5.8.8 8.8 0M12 10.8v3M12 13.6l-2.2 4M12 13.6l2.2 4" strokeWidth="1.9" />
    </>
  ),
  "trophy-solid": solid("M7 3h10v1.8h3.4v2.4a4.2 4.2 0 0 1-3.9 4.2 5 5 0 0 1-3.4 2.4v3h2.4a1.4 1.4 0 0 1 1.4 1.4V21H7.1v-2.8a1.4 1.4 0 0 1 1.4-1.4h2.4v-3a5 5 0 0 1-3.4-2.4 4.2 4.2 0 0 1-3.9-4.2V4.8H7zM7 6.6H5.4v.6c0 1 .7 1.9 1.6 2.2zM17 6.6v2.8c.9-.3 1.6-1.2 1.6-2.2v-.6z"),
  "film-solid": solid("M4 4.5h16A1.5 1.5 0 0 1 21.5 6v12a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V6A1.5 1.5 0 0 1 4 4.5zM4.6 6.6v2h2v-2zM4.6 11v2h2v-2zM4.6 15.4v2h2v-2zM17.4 6.6v2h2v-2zM17.4 11v2h2v-2zM17.4 15.4v2h2v-2zM10 8.6v6.8l5.4-3.4z"),
  "star-solid": solid("m12 2.8 2.8 5.8 6.4.9-4.6 4.4 1.1 6.3-5.7-3-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z"),
  "pad-solid": solid("M7.2 6.4h9.6a4 4 0 0 1 3.9 3l1.5 6a2.6 2.6 0 0 1-4.7 2.1L15.7 15H8.3l-1.8 2.5a2.6 2.6 0 0 1-4.7-2.1l1.5-6a4 4 0 0 1 3.9-3z"),
  "guide-solid": solid("M4.5 3h9A1.5 1.5 0 0 1 15 4.5v2.2a5.6 5.6 0 0 0-3.9 8.1H4.5A1.5 1.5 0 0 1 3 13.3V4.5A1.5 1.5 0 0 1 4.5 3zM5.4 6v1.6h7.2V6zM5.4 9.2v1.6h4.8V9.2zM3 16.4h8.9a5.6 5.6 0 0 0 1.7 1.6v1.6A1.4 1.4 0 0 1 12.2 21H4.4A1.4 1.4 0 0 1 3 19.6zM16.4 8.2a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zM15.7 10v1.5h1.5V10zM15.7 12.2v3h1.5v-3z"),
  "globe-solid": (
    <g strokeWidth="1.9">
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3.4 9.2h17.2M3.4 14.8h17.2" />
    </g>
  ),
  "cube-solid": solid("M12 2.4 20.6 6.6 12 10.9 3.4 6.6zM2.8 8.3 11.1 12.4v9.2L2.8 17.3zM21.2 8.3v9L12.9 21.6v-9.2z"),
  "disk-solid": solid("M12 3c4.7 0 8.2 1.4 8.2 3.3S16.7 9.6 12 9.6 3.8 8.2 3.8 6.3 7.3 3 12 3zM3.8 9.1c1.6 1.5 4.7 2.3 8.2 2.3s6.6-.8 8.2-2.3v8.5c0 1.9-3.5 3.4-8.2 3.4s-8.2-1.5-8.2-3.4z"),
  "screen-solid": <rect x="2.9" y="5.6" width="18.2" height="12.8" rx=".8" strokeWidth="2.4" />,
  "save-solid": solid("M6 2.8h8.8L20 8v11.7a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V4.3A1.5 1.5 0 0 1 6 2.8zM11 9.2v4H8l4.2 4.4 4.2-4.4h-3v-4z"),
  "camera-solid": solid("M9 4.6h6l1.5 2.3h3A1.5 1.5 0 0 1 21 8.4v9.3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.7V8.4a1.5 1.5 0 0 1 1.5-1.5h3zM12 8.9a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2zM12 11a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"),
  "chat-solid": solid("M5.5 3.5h9A2.5 2.5 0 0 1 17 6v4.5a2.5 2.5 0 0 1-2.5 2.5H9.2L5.5 16v-3A2.5 2.5 0 0 1 3 10.5V6a2.5 2.5 0 0 1 2.5-2.5zM18.6 8.6A2.5 2.5 0 0 1 21 11.1v4.2a2.5 2.5 0 0 1-2.5 2.5v3l-3.7-3h-3.3a2.5 2.5 0 0 1-2.3-1.5l1-.8h4.3a4.1 4.1 0 0 0 4.1-4.1z"),
  "lock-solid": solid("M12 2.8a4.7 4.7 0 0 0-4.7 4.7v2.3H6.4A1.4 1.4 0 0 0 5 11.2v8.4A1.4 1.4 0 0 0 6.4 21h11.2a1.4 1.4 0 0 0 1.4-1.4v-8.4a1.4 1.4 0 0 0-1.4-1.4h-.9V7.5A4.7 4.7 0 0 0 12 2.8zM12 5a2.5 2.5 0 0 1 2.5 2.5v2.3h-5V7.5A2.5 2.5 0 0 1 12 5zM12 13.3a1.5 1.5 0 0 1 .8 2.8v1.5h-1.6v-1.5a1.5 1.5 0 0 1 .8-2.8z"),
  caret: solid("M5 8.5h14L12 16z"),
  /** The four face buttons: the welcome tile and the boot screen. */
  shapes: (
    <g strokeWidth="1.9">
      <rect x="3.2" y="3.2" width="6.6" height="6.6" rx=".6" />
      <path d="M17.5 2.6 21.6 9.8h-8.2z" />
      <path d="m3.4 14.2 6.4 6.4M9.8 14.2l-6.4 6.4" />
      <circle cx="17.5" cy="17.4" r="3.7" />
    </g>
  ),
  /** The game library: a grid of tiles with a controller in the corner. */
  "library-solid": (
    <>
      {solid("M2.6 3.4h4.9v4.9H2.6zM9 3.4h4.9v4.9H9zM15.4 3.4h4.9v4.9h-4.9zM2.6 9.8h4.9v4.9H2.6zM9 9.8h4.9v1.7a4 4 0 0 0-2.6 2.6l-.2.6H9zM2.6 16.2h4.9v4.9H2.6zM15.4 9.8h4.9v1.4h-4.9z")}
      {solid("M14 12.8h6a2.4 2.4 0 0 1 2.3 1.8l.8 3.4a1.6 1.6 0 0 1-2.9 1.3l-1.1-1.5h-4.2l-1.1 1.5a1.6 1.6 0 0 1-2.9-1.3l.8-3.4a2.4 2.4 0 0 1 2.3-1.8z")}
    </>
  ),
  /** The store's shopping bag. It keeps its own colours. */
  "bag-solid": (
    <g stroke="none">
      <path d="M8.6 8.6V7a3.4 3.4 0 0 1 6.8 0v1.6" fill="none" stroke="#f0a35e" strokeWidth="1.4" />
      <path d="M4.6 8h14.8l1 11.4a1.6 1.6 0 0 1-1.6 1.7H5.2a1.6 1.6 0 0 1-1.6-1.7z" fill="#0f8de0" />
      <path d="M12 8h7.4l1 11.4a1.6 1.6 0 0 1-1.6 1.7H12z" fill="#0a74c4" />
      <g fill="none" stroke="#fff" strokeWidth=".95" strokeLinejoin="round">
        <rect x="8.2" y="10.9" width="2.8" height="2.8" />
        <path d="m14.4 10.7 1.7 3h-3.4zM8.2 15.7l2.8 2.8M11 15.7l-2.8 2.8" />
        <circle cx="14.4" cy="17.1" r="1.5" />
      </g>
    </g>
  ),
  bag: (
    <>
      <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </>
  ),
  star: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
      <circle cx="12" cy="12" r="6.6" />
    </>
  ),
  home: <path d="M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <circle cx="17" cy="9.5" r="2.6" />
      <path d="M17.5 14.6c2.3.3 3.7 1.9 4 4.4" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3.5M8.5 20.5h7M9.5 17.5h5" />
    </>
  ),
  music: (
    <>
      <path d="M9 17.5V5.5l11-2v12" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="17.5" cy="15.5" r="2.5" />
    </>
  ),
  volume: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  mute: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5" />,
  power: <path d="M12 3v8.5M7 6.2a7.5 7.5 0 1 0 10 0" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10.5 5-3v9l-5-3" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  dots: (
    <>
      <circle cx="6" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevronRight: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  chevronLeft: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  external: <path d="M13.5 4H20v6.5M20 4l-9 9M18 14v5.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1h5.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  restart: <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9" />,
  gamepad: (
    <>
      <path d="M7 7.5h10a4.5 4.5 0 0 1 4.3 3.2l1 3.8a2.8 2.8 0 0 1-4.8 2.6L15.8 15H8.2l-1.7 2.1a2.8 2.8 0 0 1-4.8-2.6l1-3.8A4.5 4.5 0 0 1 7 7.5z" />
      <path d="M7.5 10v3M6 11.5h3" />
      <circle cx="16" cy="10.5" r=".6" fill="currentColor" />
      <circle cx="17.5" cy="12.5" r=".6" fill="currentColor" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.5-1.8-.4-1.2.3-2.2 1.6-2.2h2a3.4 3.4 0 0 0 3.4-3.4c0-5.3-3.8-9.6-8.5-9.6z" />
      <circle cx="7.5" cy="11" r="1" fill="currentColor" />
      <circle cx="10" cy="7.3" r="1" fill="currentColor" />
      <circle cx="14.5" cy="7.3" r="1" fill="currentColor" />
    </>
  ),
  language: <path d="M3.5 5.5h9M8 3.5v2c0 4-2 7-4.5 8.5M5.5 9.5c1.2 2 3 3.5 5.5 4.3M12.5 20.5l4-10 4 10M14 17h5" />,
  motion: <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />,
  accessibility: (
    <>
      <circle cx="12" cy="4.8" r="1.8" />
      <path d="M4.5 8.5c2.5.8 5 1.2 7.5 1.2s5-.4 7.5-1.2M12 9.7v4.5M12 14.2l-3 6.3M12 14.2l3 6.3" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="12.5" rx="1.8" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>
  ),
  storage: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="1.8" />
      <rect x="3" y="13" width="18" height="7" rx="1.8" />
      <path d="M7 7.5h.1M7 16.5h.1M11 7.5h6M11 16.5h6" />
    </>
  ),
  chip: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
    </>
  ),
  sort: <path d="M7 5v14M3.5 15.5 7 19l3.5-3.5M13.5 7H21M13.5 12h5.5M13.5 17h3" />,
  shift: <path d="M12 4 4.5 12H9v7h6v-7h4.5z" />,
  backspace: <path d="M8.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H8.5L2.5 12zM11.5 9.5l5 5M16.5 9.5l-5 5" />,
  space: <path d="M4 10.5v3.5h16v-3.5" />,
  switcher: (
    <>
      <rect x="3" y="7" width="12" height="12" rx="2" />
      <path d="M7 4h12a2 2 0 0 1 2 2v10" />
    </>
  ),
  share: <path d="M12 3.5v11M7.5 8 12 3.5 16.5 8M5.5 12.5v6a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-6" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3.2-3.2a4 4 0 0 0-5.7-5.7L11.8 6.5M14 10a4 4 0 0 0-5.7 0l-3.2 3.2a4 4 0 0 0 5.7 5.7l1.4-1.4" />,
  battery: (
    <>
      <rect x="2.5" y="7.5" width="17" height="9" rx="2" />
      <path d="M21.5 10.5v3" />
    </>
  ),
  pause: <path d="M8 5.5v13M16 5.5v13" strokeWidth="2.6" />,
  next: <path d="M6 5.5v13l9-6.5zM18 5.5v13" />,
  prev: <path d="M18 5.5v13l-9-6.5zM6 5.5v13" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.1" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7.5h3l1.8-2.5h6.4L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z" />
      <circle cx="12" cy="13" r="3.6" />
    </>
  ),
  chat: <path d="M4 5.5h16v11h-9L6.5 20v-3.5H4zM8 9.5h8M8 12.5h5" />,
  send: <path d="M4 12 20 4.5 15.5 20l-3.8-6.2zM11.7 13.8 20 4.5" />,
  image: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.6" />
      <path d="m4 17.5 5-4.5 3.5 3 3.5-4 4.5 5" />
    </>
  ),
  record: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.6" fill="currentColor" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 10.5v6M14 10.5v6" />,
  edit: <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5.2l3.4 2" />
    </>
  ),
  headphones: <path d="M4 15v-2.5a8 8 0 0 1 16 0V15M4 14.5h3v5.5H5.5A1.5 1.5 0 0 1 4 18.5zM20 14.5h-3v5.5h1.5a1.5 1.5 0 0 0 1.5-1.5z" />,
  heart: <path d="M12 20S4 15 4 9.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15 12 20 12 20z" />,
  "heart-full": <path d="M12 20S4 15 4 9.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15 12 20 12 20z" fill="currentColor" />,
  save: <path d="M5 4h11l3 3v13H5zM8.5 4v5h6V4M8 20v-6h8v6" />,
  rocket: <path d="M9 15c-.5-5 1.5-10 7.5-11.5C18 9.5 13.5 13.5 9 15zM9 15l-2.5-2.5L3.5 14l2-4h3.5M9 15l2.5 2.5-1.5 3 4-2v-3.5M6 17.5 4 19.5M14 8.2v.1" />,
  planet: (
    <>
      <circle cx="12" cy="12" r="5.2" />
      <path d="M7.5 14.6C4.5 16.5 2.6 18 3 18.7c.7 1.2 6-1 11-4s8.5-6.2 7.8-7.4c-.4-.7-2.7-.1-5.9 1.4" />
    </>
  ),
  bolt: <path d="M13 3 5.5 13.5H11L10 21l8-11h-5.5z" />,
  ghost: <path d="M5.5 20V11a6.5 6.5 0 0 1 13 0v9l-2.2-1.8L14.2 20 12 18.2 9.8 20l-2.1-1.8zM9.5 10.5v.8M14.5 10.5v.8" />,
  flame: <path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.3-4 2.3-5.2.3 1.7 1 2.5 1.9 2.9C10.5 8.5 10.5 5.5 12 3z" />,
  leaf: <path d="M5 19c0-9 5-14 15-14 0 10-5 14.5-13 13M5 19c2-4.5 5-7.5 9.5-9.5" />,
  crown: <path d="M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10zM4.5 20.5h15" />,
  cat: <path d="M5 4.5 8.5 7.5a9 9 0 0 1 7 0L19 4.5V13a7 7 0 0 1-14 0zM9.2 11.5v.8M14.8 11.5v.8M12 14.5v1M10.5 16.5c.8.6 2.2.6 3 0" />,
  diamond: <path d="M7 4.5h10l4 5.5-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5.5z" />,
  fullscreen: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, className }: { name: IconName | string; className?: string }) {
  return (
    <svg className={`icon ${className ?? ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.globe}
    </svg>
  );
}

const tierColors: Record<Tier, [string, string]> = {
  bronze: ["#f0b27a", "#9a5b2b"],
  silver: ["#f1f5f9", "#8a96a8"],
  gold: ["#fde68a", "#c08a1e"],
  platinum: ["#e0f2fe", "#7aa7d6"],
};

/** Original trophy cup, colored by tier. */
export function TrophyIcon({ tier, className }: { tier: Tier; className?: string }) {
  const [a, b] = tierColors[tier];
  const gid = `tg-${tier}`;
  return (
    <svg className={`trophy-icon ${className ?? ""}`} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <path d="M7 3.5h10v5.2a5 5 0 0 1-10 0z" fill={`url(#${gid})`} />
      <path d="M7 5.5H4.3v1.2A3.6 3.6 0 0 0 7.6 10.3M17 5.5h2.7v1.2a3.6 3.6 0 0 1-3.3 3.6" fill="none" stroke={b} strokeWidth="1.3" />
      <rect x="11" y="13.2" width="2" height="3.8" fill={b} />
      <rect x="8" y="17" width="8" height="3.5" rx="0.8" fill={`url(#${gid})`} />
      <path d="M9 5.2c.3 2.2 1 3.4 2 4" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </svg>
  );
}
