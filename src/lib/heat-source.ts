// Which positions a heatmap takes (heatmap.ts): hlstats_Events_Frags has the
// headshot flag, hlstats_Events_Locations has none. The collector writes a
// location for every kill line and plugin location line, so Locations always
// has a few more rows than the frags (team kills, suicides, kills whose frag
// missed its position) and would win any plain "more rows" contest, which
// took the headshot dots off every map played with the collector. The frags
// win unless they have fewer than half of the dots the locations could show
// (older CS:S kills with locations only).
export function fragsWin(frags: number, locations: number, dots: number): boolean {
  return frags > 0 && frags * 2 >= Math.min(locations, dots);
}

// The source of one kind of dots: the frags first; the locations are only
// asked where the frags could lose (fewer than half of `dots`), so most
// maps skip their full scan of hlstats_Events_Locations.
export async function pickSource<T extends { n: number }>(frags: () => Promise<T | null>, locations: () => Promise<T | null>, dots: number): Promise<T | null> {
  const f = await frags();
  if (f && fragsWin(f.n, dots, dots)) return f;
  const l = await locations();
  return f && fragsWin(f.n, l?.n ?? 0, dots) ? f : l;
}
