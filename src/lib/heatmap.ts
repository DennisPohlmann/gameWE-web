import "server-only";
import { query, queryOne } from "./db";
import { pickSource } from "./heat-source";
import { onLevel, type MapLevel } from "./map-levels";
import { ttlCache } from "./ttl-cache";

// Kill and death positions of a map, drawn as dots like gameME's map
// tracking: from the positions the collector stores with each frag
// (hlstats_Events_Frags.pos_x/pos_y for the killer, with the headshot flag,
// pos_victim_x/pos_victim_y for the victim; Source games, collector 1.7) or,
// where those are too few (heat-source.ts), from hlstats_Events_Locations (loc_1/loc_2;
// type 1 = where a killer stood, type 2 = where a player died; no headshot
// flag), which the collector fills as well. At most DOTS of the newest per
// kind. Fresh for ten minutes per map, a missing one for one minute; then
// the old one is shown while one reload runs (up to a day, ttl-cache.ts).

export type HeatWho = "victim" | "killer";

export type Heatmap = {
  // Game units covered by both kinds (x to the right, y up).
  minX: number;
  minY: number;
  width: number;
  height: number;
  // Positions stored per kind; the dots are the newest DOTS of them.
  kills: number;
  deaths: number;
  // [x, y, headshot 0/1] where killers stood.
  killDots: [number, number, number][];
  // [x, y] where players died.
  deathDots: [number, number][];
  // Height of each dot (pos_z, pos_victim_z), null where unknown; for maps
  // with two levels (map-levels.ts).
  killZ: (number | null)[];
  deathZ: (number | null)[];
};

export const DOTS = 3000;

// Where the positions come from: table, x, y, headshot, order and the extra
// condition.
type Source = { table: string; x: string; y: string; z: string; hs: string; order: string; where: string };

const FRAGS: Record<HeatWho, Source> = {
  killer: { table: "hlstats_Events_Frags", x: "pos_x", y: "pos_y", z: "pos_z", hs: "headshot", order: "timestamp_id", where: "1 = 1" },
  victim: { table: "hlstats_Events_Frags", x: "pos_victim_x", y: "pos_victim_y", z: "pos_victim_z", hs: "0", order: "timestamp_id", where: "1 = 1" },
};

const LOCATIONS: Record<HeatWho, Source> = {
  killer: { table: "hlstats_Events_Locations", x: "loc_1", y: "loc_2", z: "NULL", hs: "0", order: "day", where: "type = 1" },
  victim: { table: "hlstats_Events_Locations", x: "loc_1", y: "loc_2", z: "NULL", hs: "0", order: "day", where: "type = 2" },
};

type Dots = { n: number; dots: [number, number, number][]; z: (number | null)[] };

const heatCache = ttlCache<Heatmap | null>(600_000, 86_400_000, 500, (h) => (h ? 600_000 : 60_000));

export function getHeatmap(mapId: number): Promise<Heatmap | null> {
  return heatCache(String(mapId), () => load(mapId));
}

async function load(mapId: number): Promise<Heatmap | null> {
  const [kills, deaths] = await Promise.all([best(mapId, "killer"), best(mapId, "victim")]);
  if (!kills && !deaths) return null;
  const all = [...(kills?.dots ?? []), ...(deaths?.dots ?? [])];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of all) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return {
    minX: x0,
    minY: y0,
    width: Math.max(1, x1 - x0),
    height: Math.max(1, y1 - y0),
    kills: kills?.n ?? 0,
    deaths: deaths?.n ?? 0,
    killDots: kills?.dots ?? [],
    deathDots: (deaths?.dots ?? []).map(([x, y]) => [x, y]),
    killZ: kills?.z ?? [],
    deathZ: deaths?.z ?? [],
  };
}

// One level of a map with two (map-levels.ts): the dots on it, in the frame
// of the whole map so both levels line up. The counts are the dots shown.
export function heatLevel(heat: Heatmap, split: number, level: MapLevel): Heatmap {
  const killDots = heat.killDots.filter((_, i) => onLevel(heat.killZ[i] ?? null, split, level));
  const deathDots = heat.deathDots.filter((_, i) => onLevel(heat.deathZ[i] ?? null, split, level));
  return {
    ...heat,
    kills: killDots.length,
    deaths: deathDots.length,
    killDots,
    deathDots,
    killZ: heat.killZ.filter((z) => onLevel(z, split, level)),
    deathZ: heat.deathZ.filter((z) => onLevel(z, split, level)),
  };
}

// The frags win (they have the headshot flag), see heat-source.ts: older
// kills (CS:S before collector 1.7.3) only have locations, newer ones both.
function best(mapId: number, who: HeatWho): Promise<Dots | null> {
  return pickSource(() => dots(mapId, FRAGS[who]).catch(() => null), () => dots(mapId, LOCATIONS[who]).catch(() => null), DOTS);
}

async function dots(mapId: number, src: Source): Promise<Dots | null> {
  const { table, x, y, z, hs, order, where } = src;
  const cond = `map = ? AND ${where} AND ${x} IS NOT NULL AND ${y} IS NOT NULL`;
  const rows = await query<{ x: number; y: number; z: number | null; hs: number }>(
    `SELECT ${x} AS x, ${y} AS y, ${z} AS z, ${hs} AS hs FROM ${table} WHERE ${cond} ORDER BY ${order} DESC LIMIT ?`,
    [mapId, DOTS],
  );
  if (!rows.length) return null;
  // Fewer rows than the limit are all of them: the full count only for big maps.
  const n = rows.length < DOTS ? rows.length : Number((await queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE ${cond}`, [mapId]))?.n ?? 0);
  return {
    n,
    dots: rows.map((r) => [Math.round(Number(r.x)), Math.round(Number(r.y)), Number(r.hs) ? 1 : 0]),
    z: rows.map((r) => (r.z === null || r.z === undefined ? null : Number(r.z))),
  };
}
