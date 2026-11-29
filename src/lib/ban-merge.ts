// One entry per banned player on the bans page and in the profile: a
// player with several running bans (a VAC ban from Steam and a SourceBans
// ban, ...) is shown once with one badge per ban. No imports, so the tests
// can load it directly.

export type BanKind = "vac" | "sourcebans" | "sourcemod" | "amx" | "engine";

// One running ban: at in Unix seconds (null when the source gives no usable
// date, dateText then holds its own text), length as shown, until the end
// (Unix seconds) when known.
export type BanEntry = { kind: BanKind; at: number | null; dateText: string; reason: string; length: string; until: number | null };

// The order of the badges: VAC (yellow) first, then the others (red).
const ORDER: BanKind[] = ["vac", "sourcebans", "sourcemod", "amx", "engine"];

export function banKind(v: string | null | undefined): BanKind {
  return ORDER.find((k) => k === v) ?? "engine";
}

// The "VAC" ban of a player from Steam's ban list (GetPlayerBans): VAC and
// game bans both count, as Steam marks both on the profile; the date is to
// the day (Steam gives the days since the last ban). Null without a ban.
// The bans page and the profile both use it, so they always agree.
export function steamBanEntry(b: { vac: number; game: number; days: number }, now: number): BanEntry | null {
  if (b.vac <= 0 && b.game <= 0) return null;
  return { kind: "vac", at: now - b.days * 86400, dateText: "", reason: b.vac ? `${b.vac}× VAC` : `${b.game}× Game Ban`, length: "", until: null };
}

// The colour of the "!" behind the name: yellow for VAC alone, red for the
// other bans (SourceBans, server bans), "both" (split red/yellow) when a
// VAC ban and another one run.
export function markKind(bans: BanEntry[]): "vac" | "red" | "both" {
  const vac = bans.some((b) => b.kind === "vac");
  const red = bans.some((b) => b.kind !== "vac");
  return vac && red ? "both" : vac ? "vac" : "red";
}

// The badges of a banned player: VAC and SourceBans always side by side
// (those in `always`, i.e. the sources the site checks; ban null = does not
// apply, shown grey), server bans only when one runs; in badge order.
export function banSlots(bans: BanEntry[], always: BanKind[]): { kind: BanKind; ban: BanEntry | null }[] {
  return ORDER.flatMap((kind) => {
    const ban = bans.find((b) => b.kind === kind) ?? null;
    return ban || always.includes(kind) ? [{ kind, ban }] : [];
  });
}

// The bans of each player (by key) in badge order, one ban per kind (the
// newest), with the newest date as the row's date. Players keep the order
// of their first ban in rows.
export function mergeBans<P>(rows: { player: P; ban: BanEntry }[], key: (p: P) => number): { player: P; bans: BanEntry[]; at: number | null; dateText: string }[] {
  const by = new Map<number, { player: P; bans: BanEntry[] }>();
  for (const r of rows) {
    const k = key(r.player);
    const e = by.get(k) ?? { player: r.player, bans: [] };
    const same = e.bans.findIndex((b) => b.kind === r.ban.kind);
    if (same < 0) e.bans.push(r.ban);
    else if ((r.ban.at ?? 0) > (e.bans[same].at ?? 0)) e.bans[same] = r.ban;
    by.set(k, e);
  }
  return [...by.values()].map((e) => {
    const bans = [...e.bans].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
    const newest = bans.reduce<BanEntry | null>((n, b) => (!n || (b.at ?? 0) > (n.at ?? 0) ? b : n), null);
    return { player: e.player, bans, at: newest?.at ?? null, dateText: newest?.at ? "" : (bans.find((b) => b.dateText)?.dateText ?? "") };
  });
}

// The reason shown in the row: that of the newest ban other than VAC, else
// the VAC one.
export function mainReason(bans: BanEntry[]): string {
  const red = bans.filter((b) => b.kind !== "vac").sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  return (red[0] ?? bans[0])?.reason ?? "";
}

// Stands in for the language's "permanent" in the lists shared between
// requests (bans.ts), so one list serves every language; banRowsIn puts the
// text in for the rows shown.
export const BAN_PERMANENT = "\0permanent";

export function banRowsIn<R extends { bans: BanEntry[] }>(rows: R[], permanent: string): R[] {
  return rows.map((r) => ({ ...r, bans: r.bans.map((b) => (b.length === BAN_PERMANENT ? { ...b, length: permanent } : b)) }));
}

// Sorting tens of thousands of rows costs more than a page view should, so a
// list keeps its sorted copies until it is replaced (key: what the order
// depends on).
const sortedLists = new WeakMap<object[], Map<string, object[]>>();

export function sortedBans<R extends object>(rows: R[], key: string, sort: () => R[]): R[] {
  const byKey = sortedLists.get(rows) ?? new Map<string, object[]>();
  sortedLists.set(rows, byKey);
  const hit = byKey.get(key);
  if (hit) return hit as R[];
  const sorted = sort();
  byKey.set(key, sorted);
  return sorted;
}

// The bans page's search (?q): rows whose player name or one of whose ban
// reasons holds the text, any case.
export function banMatches(r: { player: { name: string | null }; reason: string; bans: { reason: string }[] }, q: string): boolean {
  const s = q.trim().toLocaleLowerCase();
  return [r.player.name ?? "", r.reason, ...r.bans.map((b) => b.reason)].some((v) => v.toLocaleLowerCase().includes(s));
}
