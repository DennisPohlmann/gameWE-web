import { cache, Suspense, type ReactNode } from "react";
import { rankingGate, rankingShown } from "@/lib/ranking-access";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoForm } from "@/components/auto-form";
import { HeatmapView, type HeatShow } from "@/components/heatmap";
import { mapHref } from "@/components/map-link";
import { MiniAvatar } from "@/components/mini-avatar";
import { externalImage } from "@/lib/consent";
import { getConsent } from "@/lib/consent-server";
import { Rich } from "@/components/rich";
import { SortInputs } from "@/components/sort-head";
import { Empty, Pager, PctBar, PlayerLink, ROW_OPTIONS, Section, Skeleton, SkeletonTable, SortTh, Stats, TableWrap, WinRatioBar, pageParam, rowsParam, strParam } from "@/components/ui";
import { noAutofill } from "@/lib/autofill";
import { basePath } from "@/lib/base-path";
import { countMapKillers, gameHasShots, getGame, getMapByName, getMapAccuracy, getMapGgWins, getMapLoadTime, getMapPlayerTable, getMapWins, getPlayerFlags } from "@/lib/data";
import { fmtDuration, fmtNum, fmtPct, kpd, localeOf, ratio } from "@/lib/format";
import { DOTS, getHeatmap, heatLevel } from "@/lib/heatmap";
import { levelParam, levelSplit } from "@/lib/map-levels";
import { insideShare, shiftFrame } from "@/lib/overview-format";
import { requestOverview } from "@/lib/overview-fastdl";
import { forgetOverviewIndex, getOverview, noteMismatch } from "@/lib/overviews";
import { fill, getDict, type Dict, type Lang } from "@/lib/i18n";
import { kpm, mapPlayTime, mapSort, type MapSort } from "@/lib/map-table";
import { fastdlRequestOf, getSettings } from "@/lib/settings";

type Props = {
  params: Promise<{ game: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Once per request: metadata and page both need it. The address names the
// map (/css/maps/de_dust2); old ones with its number (/css/maps/17) are
// moved to the name before (src/proxy.ts). A map of a hidden ranking is a
// 404 like a missing one: no metadata names it.
const load = cache(async (game: string, raw: string) => {
  let name = raw;
  try {
    name = decodeURIComponent(raw);
  } catch {}
  return (await rankingShown(game)) ? getMapByName(game, name) : undefined;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game, id } = await params;
  const m = await load(game, id);
  if (!m) return {};
  return { title: `${(await getDict()).t.maps}: ${m.map}` };
}

// gameME's map page: the map's details (time, CT/T win ratio, kills, kills
// per minute, headshots, accuracy; time also from the server load rows,
// accuracy only from per-map player stats, which the collector does not
// write), the heatmap, then every player with a
// kill on the map (all time, hidden players only counted), sortable and
// paged. Heatmap and players scan every frag of the map: each streams in
// behind its own placeholder, the details come at once.
export default async function MapPage({ params, searchParams }: Props) {
  await rankingGate((await params).game);
  const { game, id } = await params;
  const m = await load(game, id);
  if (!m) notFound();
  const sp = await searchParams;
  const { lang, t } = await getDict();
  // Heatmap of kills and deaths (default), only where the killers stood or
  // only where players died.
  const pos = strParam(sp.pos);
  const show: HeatShow = pos === "killer" || pos === "victim" ? pos : "all";
  const { sort, flipped, desc } = mapSort(strParam(sp.sort), strParam(sp.dir));
  const page = pageParam(sp.page);
  const { pageSize } = await getSettings();
  const limit = rowsParam(sp.rows, pageSize);
  const [wins, accuracy, loadTime, shots] = await Promise.all([
    getMapWins(game).catch(() => new Map<number, { ct: number; t: number }>()),
    getMapAccuracy(m.id).catch(() => null),
    getMapLoadTime(m.id).catch(() => 0),
    // Counter-Strike 2 logs no shots: no accuracy.
    gameHasShots(game),
  ]);
  const w = wins.get(m.id);
  const time = mapPlayTime(m.play_time, loadTime);
  const perMin = kpm(m.kills, time);
  const base = mapHref(game, m.map);
  const back = (
    <Link prefetch={false} href={`/${game}/maps`}>
      {t.backTo} {t.maps}
    </Link>
  );
  const levelRaw = strParam(sp.lv);
  // Sorting and paging keep the heatmap choice and the rows per page.
  // The level (lv) is only read on maps with two levels (HeatSection).
  const keep = { pos: show !== "all" ? show : undefined, lv: levelParam(levelRaw) ?? undefined, rows: limit !== pageSize ? limit : undefined, sort: sort !== "kills" ? sort : undefined, dir: flipped ? "asc" : undefined };
  return (
    <>
      <Section title={t.mapDetails} aside={back}>
        <div className="box map-details">
          {/* No map pictures yet: a placeholder, at the left, close to the facts. */}
          <div className="map-image-cell">
            <div className="map-image" role="img" aria-label={m.map}>
              ?
            </div>
          </div>
          <div className="map-facts">
            <h3><bdi>{m.map}</bdi></h3>
            <Stats
              items={[
                [t.time, time ? fmtDuration(time) : "–"],
                [t.winRatio, <WinRatioBar key="w" ct={w?.ct ?? 0} t={w?.t ?? 0} labels={{ ct: t.sideCt, t: t.sideT, noData: t.winNoData }} />],
                [t.kills, fmtNum(m.kills, lang)],
                [t.kpm, perMin === null ? "–" : fmtNum(perMin, lang, 2)],
                [t.headshotsLabel, `${fmtNum(m.headshots, lang)} (${t.hpk}: ${fmtPct(ratio(m.headshots, m.kills), lang)})`],
                ...(shots ? [[t.acc, accuracy === null ? "–" : fmtPct(accuracy, lang)] as [string, string]] : []),
              ]}
            />
          </div>
        </div>
      </Section>
      <Suspense
        fallback={
          <Section title={t.heatmap}>
            {/* As big as the finished heatmap box, so the page does not jump. */}
            <div className="box heat-box skeleton" aria-busy="true" aria-hidden="true">
              <div className="heat-head">
                <span className="skel-line" />
              </div>
              <div className="heat-skel" />
            </div>
          </Section>
        }
      >
        <HeatSection game={game} m={m} show={show} levelRaw={levelRaw} base={base} keep={keep} t={t} lang={lang} />
      </Suspense>
      <Suspense
        fallback={
          <Section title={t.players} aside={back}>
            <Skeleton rows={1} />
            <TableWrap>
              <SkeletonTable rows={Math.min(limit, 20)} cols={8} />
            </TableWrap>
          </Section>
        }
      >
        <PlayersSection game={game} m={m} sort={sort} flipped={flipped} desc={desc} page={page} limit={limit} base={base} back={back} keep={keep} t={t} lang={lang} />
      </Suspense>
    </>
  );
}

type MapOf = NonNullable<Awaited<ReturnType<typeof load>>>;
type Keep = { pos?: string; lv?: string; rows?: number; sort?: string; dir?: string };

// The heatmap of the map, with its overview picture and level choice.
async function HeatSection({ game, m, show, levelRaw, base, keep, t, lang }: { game: string; m: MapOf; show: HeatShow; levelRaw: string; base: string; keep: Keep; t: Dict; lang: Lang }) {
  const [fullHeat, g] = await Promise.all([getHeatmap(m.id), getGame(game, true)]);
  // The map's overview picture under the dots, from the overview folders
  // (src/lib/overviews.ts); its calibration may name a lower level too.
  const overview = fullHeat ? await getOverview(game, g?.realgame, m.map).catch(() => null) : null;
  // No picture: drawn in the background from the map on FastDL, if set up,
  // into the base game's folder (css, cs2 ...), shared by all its rankings.
  if (fullHeat && !overview && g?.realgame) {
    const { base, headers } = await fastdlRequestOf(game).catch(() => ({ base: "", headers: {} }));
    requestOverview(base, g.realgame, m.map.trim().toLowerCase(), forgetOverviewIndex, headers);
  }
  // Maps with two levels (Counter-Strike 2's de_nuke, de_vertigo): the
  // heatmap shows the upper or the lower level alone on request.
  const split = levelSplit(g?.realgame, m.map) ?? overview?.lowerSplit ?? null;
  const level = split === null ? null : levelParam(levelRaw);
  const heat = fullHeat && split !== null && level ? heatLevel(fullHeat, split, level) : fullHeat;
  // A calibration of another version of the map leaves most dots off the
  // picture: then the dots alone, as without a picture.
  const fits = overview && fullHeat ? insideShare(overview.frame, [...fullHeat.killDots, ...fullHeat.deathDots]) >= 0.5 : false;
  if (overview && !fits) noteMismatch(overview, m.map);
  // The lower level: its own picture, else where the main picture draws it.
  const lower = level === "lower" && overview ? (overview.lowerHref ? { frame: overview.frame, href: overview.lowerHref } : { frame: overview.lowerShift ? shiftFrame(overview.frame, overview.lowerShift) : overview.frame, href: overview.href }) : null;
  const picture = overview && fits ? (lower ? { ...lower.frame, href: lower.href } : { ...overview.frame, href: overview.href }) : null;
  return (
    <Section title={t.heatmap}>
      {/* One box: the hint and the deaths/kills choice on top, the map below. */}
      <div className="box heat-box">
        <div className="heat-head">
          <p className="lead">
            {heat
              ? fill(show === "victim" ? t.heatHintDeaths : show === "killer" ? t.heatHintKills : t.heatHint, {
                  kills: fmtNum(heat.kills, lang),
                  deaths: fmtNum(heat.deaths, lang),
                })
              : t.heatNone}
            {heat && ((show !== "victim" && heat.kills > DOTS) || (show !== "killer" && heat.deaths > DOTS)) ? ` ${fill(t.heatLatest, { n: fmtNum(DOTS, lang) })}` : null}
          </p>
          <AutoForm action={base} className="search" keepScroll>
            <select {...noAutofill} name="pos" defaultValue={show === "all" ? "" : show} aria-label={t.heatmap}>
              <option value="">{t.heatAll}</option>
              <option value="killer">{t.heatKills}</option>
              <option value="victim">{t.heatDeaths}</option>
            </select>
            {split !== null ? (
              <select {...noAutofill} name="lv" defaultValue={level ?? ""} aria-label={t.heatLevel}>
                <option value="">{t.heatLevelAll}</option>
                <option value="upper">{t.heatLevelUpper}</option>
                <option value="lower">{t.heatLevelLower}</option>
              </select>
            ) : null}
            {/* Switching the heatmap keeps the table's order and rows. */}
            <SortInputs keep={{ sort: keep.sort, dir: keep.dir, rows: keep.rows ? String(keep.rows) : undefined }} />
            <noscript>
              <button type="submit">{t.show}</button>
            </noscript>
          </AutoForm>
        </div>
        {heat ? (
          <HeatmapView heat={heat} show={show} overview={picture} label={`${t.heatmap} ${m.map}`} title={m.map} labels={{ kills: t.heatKills, headshots: t.headshotsLabel, deaths: t.heatDeaths }} />
        ) : null}
      </div>
    </Section>
  );
}

// Every player with a kill on the map, sortable and paged.
async function PlayersSection(p: { game: string; m: MapOf; sort: MapSort; flipped: boolean; desc: boolean; page: number; limit: number; base: string; back: ReactNode; keep: Keep; t: Dict; lang: Lang }) {
  const { game, m, sort, flipped, desc, page, limit, base, back, keep, t, lang } = p;
  const [players, counts, consent] = await Promise.all([
    getMapPlayerTable(game, m.id, sort, desc, limit, (page - 1) * limit),
    countMapKillers(game, m.id),
    getConsent(),
  ]);
  const ids = players.map((r) => r.playerId);
  const [flags, gg] = await Promise.all([getPlayerFlags(ids), getMapGgWins(game, m.id, ids)]);
  const sortProps = { current: sort, asc: flipped, base, params: { pos: keep.pos, lv: keep.lv, rows: keep.rows } };
  const th = (label: string, k: string, cls = "num") => <SortTh label={label} sortKey={k} className={cls} {...sortProps} />;
  const pages = Math.max(1, Math.ceil(counts.players / limit));
  return (
    <Section title={t.players} aside={back}>
      <p className="lead">
        {m.map}:{" "}
        <Rich text={fill(t.mapTotal, { kills: fmtNum(m.kills, lang), hidden: fmtNum(counts.hiddenKills, lang), hs: fmtNum(m.headshots, lang) })} />
      </p>
      {players.length ? (
        <>
          <TableWrap>
            <table>
              <thead>
                <tr>
                  <th className="num">#</th>
                  {th(t.player, "name", "")}
                  {th(t.position, "position", "num hide-sm")}
                  {gg ? <th className="num hide-sm">{t.ggWins}</th> : null}
                  {th(t.kills, "kills")}
                  {th(t.deaths, "deaths", "num hide-sm")}
                  {th(t.kpd, "kpd")}
                  {th(t.hs, "hs", "num hide-sm")}
                  {th(t.hpk, "hpk", "barcell")}
                </tr>
              </thead>
              <tbody>
                {players.map((r, i) => {
                  const flag = flags.get(r.playerId);
                  return (
                    <tr key={r.playerId}>
                      <td className="rank">{fmtNum((page - 1) * limit + i + 1, lang)}</td>
                      <td>
                        <MiniAvatar src={flag?.flag === "bot" ? null : externalImage(consent, `${basePath}/avatar/${r.playerId}`)} fallback={`${basePath}/avatar-unknown.svg`} />{" "}
                        <PlayerLink game={game} id={r.playerId} name={r.name} flag={flag} />
                      </td>
                      <td className="num hide-sm">{r.rank ? fmtNum(r.rank, lang) : "–"}</td>
                      {gg ? <td className="num hide-sm">{fmtNum(gg.get(r.playerId) ?? 0, lang)}</td> : null}
                      <td className="num">{fmtNum(r.kills, lang)}</td>
                      <td className="num hide-sm">{fmtNum(r.deaths, lang)}</td>
                      <td className="num">{fmtNum(kpd(r.kills, r.deaths), lang, 2)}</td>
                      <td className="num hide-sm">{fmtNum(r.headshots, lang)}</td>
                      <td className="barcell">
                        <PctBar value={ratio(r.headshots, r.kills)} lang={lang} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
          <Pager base={base} params={keep} page={page} pages={pages} total={counts.players} rows={{ value: limit, options: ROW_OPTIONS }} locale={localeOf(lang)} labels={t} />
        </>
      ) : (
        <Empty>{t.noData}</Empty>
      )}
    </Section>
  );
}
