/**
 * The pictures the console's home screen is made of and IGDB doesn't have: wide key art without a title on it, and the game's logo
 * on a transparent background. From Steam's image server; the logos Steam lacks are from Wikimedia Commons.
 * New games are added by scripts/sync-art.mjs (`npm run sync:art`); the framing (at, cover, tone) can be edited by hand.
 */
import type { Logo } from "@/lib/types";

export type Art = {
  hero?: string;
  /** Where the hero's subject stands, 0 (left) to 1 (right). Only for the extra wide pictures, which lose their sides on a screen. */
  at?: number;
  logo?: string;
  /** The part of the logo's picture that isn't see-through: its width / height, then left, top, width and height as shares of the picture. */
  mark?: [number, number, number, number, number];
  /** The logo was drawn for a light page: paint it white, or flip light and dark and keep the colors. */
  tone?: "white" | "flip";
  /** Which part of the tall box art a square tile shows, 0 (top) to 100 (bottom): wherever the title is. */
  cover?: number;
  /** The lettering to use while there's no logo. */
  type?: Logo;
};

export const art: Record<string, Art> = {
  "marvels-spider-man-2": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2651280/064f792bf6582163f276aa5a648107830f858d5e/library_hero_2x.jpg", at: 0.69, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2651280/logo_2x.png", cover: 0, mark: [3.132, 0.018, 0.2264, 0.9641, 0.5472] },
  "god-of-war-ragnarok": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2322010/8886984a9a1da221a8e043908c6e4918205ef784/library_hero_2x.jpg", at: 0.62, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2322010/logo_2x.png", cover: 0, mark: [3.6784, 0.0102, 0.2611, 0.9828, 0.475] },
  "astro-bot": { hero: "https://images.igdb.com/igdb/image/upload/t_1080p/scsiqg.jpg", logo: "https://upload.wikimedia.org/wikipedia/commons/c/c0/Astro_Bot_Logo.svg", tone: "white", cover: 50, mark: [1.497, 0, 0, 1, 1] },
  "ghost-of-tsushima": { logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/logo_2x.png", tone: "flip", cover: 25, mark: [2.4822, 0.0906, 0.1889, 0.8164, 0.5847] },
  "horizon-forbidden-west": { logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2420110/logo_2x.png", cover: 40, mark: [2.8863, 0.0148, 0.1958, 0.9719, 0.5986] },
  "elden-ring": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/logo_2x.png", cover: 0, mark: [6.4975, 0, 0, 1, 1] },
  "ratchet-and-clank-rift-apart": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1895880/library_hero_2x.jpg", at: 0.53, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1895880/logo_2x.png", cover: 8, mark: [2.3421, 0.0828, 0.2111, 0.8344, 0.6333] },
  "returnal": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1649240/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1649240/logo.png", cover: 30, mark: [7.1325, 0.0438, 0.3917, 0.925, 0.2306] },
  "gran-turismo-7": { logo: "https://upload.wikimedia.org/wikipedia/commons/5/5b/Gran_Turismo_7_logo.svg", tone: "white", cover: 50, mark: [1.593, 0, 0, 1, 1] },
  "final-fantasy-vii-rebirth": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2909400/38c7084026055fdf0e23c789645a70855da77d58/library_hero_2x.jpg", at: 0.55, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2909400/logo_2x.png", tone: "flip", cover: 0, mark: [1.7967, 0.0719, 0.0486, 0.8563, 0.8472] },
  "baldurs-gate-iii": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/library_hero_2x.jpg", at: 0.3, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/logo_2x.png", cover: 0, mark: [1.7048, 0.0563, 0.0236, 0.8844, 0.9222] },
  "god-of-war--1": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/library_hero_2x.jpg", at: 0.53, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/logo_2x.png", cover: 0, mark: [4.5969, 0.0344, 0.2778, 0.9266, 0.3583] },
  "kingdom-come-deliverance-ii": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1771300/3152bf3b89c2a63caded5d64d07729cf7b190683/library_hero_2x.jpg", at: 0.65, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1771300/logo_2x.png", cover: 75, mark: [2.5364, 0.0227, 0.1708, 0.9531, 0.6681] },
  "the-witcher-3-wild-hunt": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/2dbca4868f3a9912aad6966bb0b6ab2d270f6da6/library_hero_2x.jpg", at: 0.58, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/logo_2x.png", tone: "flip", cover: 60, mark: [2.0166, 0.0289, 0.0736, 0.9484, 0.8361] },
  "the-last-of-us-part-ii": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/0010af00e1172d4a047e0711abed2c27755f6760/library_hero_2x.jpg", at: 0.53, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/logo_2x.png", cover: 0, mark: [2.6834, 0, 0.1667, 1, 0.6625] },
  "hollow-knight": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/0daf3933d392d7bb7c5a890917e20c917fcc458e/library_hero_2x.jpg", at: 0.7, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/logo_2x.png", cover: 85, mark: [2.7143, 0.0422, 0.2583, 0.9203, 0.6028] },
  "hades--1": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/library_hero_2x.jpg", at: 0.51, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/logo_2x.png", cover: 30, mark: [2.4289, 0.0641, 0.2056, 0.907, 0.6639] },
  "hollow-knight-silksong": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1030300/76b04e3e326ddf123c44996fc01c53feb2ecfd03/library_hero_2x.jpg", at: 0.6, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1030300/logo.png", cover: 80, mark: [1.9653, 0.0125, 0.0269, 0.9734, 0.9491] },
  "death-stranding-2-on-the-beach": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3280350/c50235a4c6b641e0132b40a8788aa12a6c9d3932/library_hero_2x.jpg", at: 0.62, logo: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Death_Stranding_2_On_the_Beach_2024_vector_logo.svg", tone: "flip", cover: 40, mark: [2.398, 0, 0, 1, 1] },
  "hades-ii": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/2d2e4115cc8ef9a9f64164714a6f18112dd4831a/library_hero_2x.jpg", at: 0.63, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/logo_2x.png", cover: 80, mark: [2.0844, 0.1234, 0.1708, 0.7523, 0.6417] },
  "split-fiction": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/a8332cc05ec2fd0210ba39d19b7e2dc0ba93f135/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/logo_2x.png", cover: 0, mark: [4.82, 0.0586, 0.3278, 0.9414, 0.3472] },
  "metaphor-refantazio": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/library_hero_2x.jpg", at: 0.68, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2679460/logo_2x.png", tone: "flip", cover: 40, mark: [2.3935, 0.0656, 0.1806, 0.8695, 0.6458] },
  "alan-wake-ii": { logo: "https://upload.wikimedia.org/wikipedia/commons/2/2b/Alan_Wake_II_logo.svg", cover: 40, mark: [4.807, 0, 0, 1, 1] },
  "resident-evil-requiem": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/90d7401b621e98bd61b2f66616ffafcb58d75fd7/library_hero_2x.jpg", at: 0.64, logo: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Resident_Evil_Requiem_logo.svg", tone: "white", cover: 100, mark: [2.599, 0, 0, 1, 1] },
  "clair-obscur-expedition-33": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1903340/library_hero_2x.jpg", at: 0.62, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1903340/logo_2x.png", cover: 0, mark: [1.7055, 0.043, 0.0181, 0.9141, 0.9528] },
  "it-takes-two": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1426210/library_hero_2x.jpg", at: 0.52, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1426210/logo_2x.png", cover: 0, mark: [1.4264, 0.1031, 0.0042, 0.7945, 0.9903] },
  "forza-horizon-5": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1551360/library_hero_2x.jpg", at: 0.65, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1551360/logo_2x.png", tone: "flip", cover: 10, mark: [4.9083, 0.0406, 0.3333, 0.9203, 0.3333] },
  "grand-theft-auto-v": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/156530620aa0b27bc9c73f78c3ca64f7d8fed03d/library_hero_2x.jpg", at: 0.63, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/logo_2x.png", cover: 30, mark: [0.9857, 0.2758, 0.0625, 0.4852, 0.875] },
  "blue-prince": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1569580/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1569580/logo_2x.png", cover: 0, mark: [4.73, 0.0156, 0.3681, 0.9719, 0.3653] },
  "balatro": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2379780/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2379780/logo_2x.png", cover: 75, mark: [2.6963, 0.0477, 0.0918, 0.9016, 0.8359] },
  "grand-theft-auto-vi": { hero: "https://images.igdb.com/igdb/image/upload/t_1080p/sc10vlj.jpg", logo: "https://upload.wikimedia.org/wikipedia/commons/d/d6/Grand_Theft_Auto_VI_logo_%28with_gradient%29.svg", cover: 40, mark: [1.32, 0, 0, 1, 1] },
  "fable--1": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2769570/931fc30f2a8f28552526b27483d3fed877452ea4/library_hero_2x.jpg", at: 0.5, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2769570/logo_2x.png", cover: 0, mark: [3.6733, 0.0664, 0.2986, 0.8609, 0.4167] },
  "the-witcher-iv": { type: { font: "playfair", caps: true, gradient: ["#d8fff6", "#5fb8a8"] }, hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/5660540/fda3d6b071da7935ecbf7dad4fdf64aa163f962d/library_hero_2x.jpg", at: 0.47, cover: 30 },
  "phantom-blade-zero": { type: { font: "playfair", caps: true }, hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4115450/1cd52ca84a3d974c4206e9cb90231956324c5999/library_hero_2x.jpg", at: 0.57, cover: 0 },
  "exodus--5": { type: { font: "orbitron", caps: true, gradient: ["#8ff5ea", "#2fb7c9"] }, hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3230960/e66520f618fb33399b1e6a0641f24c5c935f85f3/library_hero_2x.jpg", at: 0.68, cover: 40 },
  "the-wolf-among-us-2": { type: { font: "bebas", gradient: ["#e9c8ff", "#8b3dff"] }, cover: 90 },
  "intergalactic-the-heretic-prophet": { type: { font: "orbitron", caps: true, gradient: ["#ff6a52", "#e01e24"] }, cover: 0 },
  "ill": { hero: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1757350/ea576a6f6d457c020a8ae93bea33619be4447d55/library_hero_2x.jpg", at: 0.63, logo: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1757350/logo_2x.png", cover: 100, mark: [1.0433, 0.218, 0.0181, 0.5648, 0.9625] },
};
