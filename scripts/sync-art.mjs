// Fills src/content/art.ts: the wide key art without a title and the transparent logo the console draws its home screen with.
// IGDB has neither, so they come from Steam's public store API (no key needed). Run it after sync:games: npm run sync:art
// Entries already in the file stay as they are, so what was chosen or framed by hand is safe; only new games are looked up.
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { art } from "../src/content/art.ts";
import { games } from "../src/content/games.ts";

const CDN = "https://shared.akamai.steamstatic.com/store_item_assets/";
const get = (url, init) => fetch(url, { signal: AbortSignal.timeout(15000), ...init });
const json = async (url) => {
  const res = await get(url);
  if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 90)}`);
  return res.json();
};
const roman = { ii: "2", iii: "3", iv: "4", v: "5", vi: "6" };
/** Same name, whatever the spelling: "Alan Wake II" / "Alan Wake 2", "…: Remastered", "… DIRECTOR'S CUT". */
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[™®©']/g, "")
    .replace(/\b(ii|iii|iv|v|vi)\b/g, (m) => roman[m])
    .replace(/\b(remastered|directors cut|complete edition|standard edition|enhanced)\b/g, "")
    .replace(/[^a-z0-9]/g, "");

/** The part of a transparent PNG that has something on it, as Art.mark wants it. Null for kinds of PNG Steam's logos don't use. */
function markOf(png) {
  const at = (o) => png.readUInt32BE(o);
  const [w, h, depth, color, interlace] = [at(16), at(20), png[24], png[25], png[28]];
  const idat = [];
  let alpha = null;
  for (let o = 8; o < png.length; o += at(o) + 12) {
    const type = png.toString("latin1", o + 4, o + 8);
    const body = png.subarray(o + 8, o + 8 + at(o));
    if (type === "IDAT") idat.push(body);
    if (type === "tRNS") alpha = body;
  }
  // Gray or color with see-through pixels, or a palette of them.
  const bpp = { 4: 2, 6: 4 }[color] ?? (color === 3 && alpha ? 1 : 0);
  if (depth !== 8 || interlace || !bpp) return null;
  const raw = inflateSync(Buffer.concat(idat));
  const line = w * bpp;
  let prev = new Uint8Array(line);
  let [x0, x1, y0, y1] = [w, -1, h, -1];
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (line + 1)];
    const row = Uint8Array.from(raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1)));
    for (let i = 0; i < line; i++) {
      const [a, b, c] = [i < bpp ? 0 : row[i - bpp], prev[i], i < bpp ? 0 : prev[i - bpp]];
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      row[i] += [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
    }
    for (let x = 0; x < w; x++) {
      if ((bpp > 1 ? row[(x + 1) * bpp - 1] : (alpha[row[x]] ?? 255)) < 40) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y0 === h) y0 = y;
      y1 = y;
    }
    prev = row;
  }
  if (x1 < 0) return null;
  const [mw, mh] = [x1 - x0 + 1, y1 - y0 + 1];
  return [mw / mh, x0 / w, y0 / h, mw / w, mh / h].map((n) => Math.round(n * 1e4) / 1e4);
}

const added = [];
for (const g of games.filter((g) => !art[g.id])) {
  const { items = [] } = await json(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(g.title)}&cc=us&l=en`);
  const hit = items.find((i) => norm(i.name) === norm(g.title));
  // An empty entry also keeps the next run from asking again.
  const entry = (art[g.id] = {});
  if (hit) {
    const q = { ids: [{ appid: hit.id }], context: { language: "english", country_code: "US" }, data_request: { include_assets: true } };
    const { response } = await json(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(q))}`);
    const a = response.store_items?.[0]?.assets;
    const url = (file) => CDN + a.asset_url_format.replace("${FILENAME}", file).replace(/\?.*/, "");
    if (a?.library_hero_2x) Object.assign(entry, { hero: url(a.library_hero_2x), at: 0.5 });
    // The API doesn't list logos; older games have one at a fixed address.
    if (a) for (const file of ["logo_2x.png", "logo.png"]) if (!entry.logo && (await get(url(file), { method: "HEAD" })).ok) entry.logo = url(file);
  }
  added.push(`${g.title}: ${entry.hero ? "key art" : "-"} ${entry.logo ? "logo" : "-"}`);
  await new Promise((r) => setTimeout(r, 400));
}

let measured = 0;
for (const a of Object.values(art).filter((a) => a.logo?.endsWith(".png") && !a.mark)) {
  const res = await get(a.logo);
  const mark = res.ok && markOf(Buffer.from(await res.arrayBuffer()));
  if (mark) {
    a.mark = mark;
    measured++;
  }
}

if (added.length || measured) {
  const file = "src/content/art.ts";
  const js = (v) => (Array.isArray(v) ? `[${v.map(js).join(", ")}]` : v && typeof v === "object" ? `{ ${Object.entries(v).map(([k, w]) => `${k}: ${js(w)}`).join(", ")} }`.replace("{  }", "{}") : JSON.stringify(v));
  const head = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("export const art")[0];
  writeFileSync(file, `${head}export const art: Record<string, Art> = {\n${Object.entries(art).map(([id, a]) => `  ${JSON.stringify(id)}: ${js(a)},`).join("\n")}\n};\n`);
}
console.log(added.length ? `Added ${added.length}:\n${added.join("\n")}` : "Every game has its art already.", measured ? `Measured ${measured} logos.` : "");
