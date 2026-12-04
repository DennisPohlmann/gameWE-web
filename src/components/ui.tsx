import Link from "next/link";
import type { ReactNode } from "react";
import { AutoForm } from "@/components/auto-form";
import { LinkPending } from "@/components/pending";
import { noAutofill } from "@/lib/autofill";
import { PAGE_SIZES } from "@/lib/page-size";
import { FLAG_CODES, flagPos } from "@/lib/flag-codes";
import { gameIconSrc } from "@/lib/game-icons";
import { gameKind } from "@/lib/games";
import type { Lang } from "@/translations/languages";
import { localeOf, numbersOnly } from "@/lib/format";
import { shareText, winBarSplit } from "@/lib/shares";

// flag: the player's country (getPlayerFlags), shown before the name; without
// one the neutral placeholder keeps the names in line.
// plain (or flag.nolink): a bot without a profile, the name without a link.
export function PlayerLink({
  game,
  id,
  name,
  flag,
  plain = false,
}: {
  game: string;
  id: number;
  name: string | null;
  flag?: { flag: string | null; country: string | null; nolink?: boolean } | null;
  plain?: boolean;
}) {
  return (
    <>
      <Flag code={flag?.flag} title={flag?.country} />{" "}
      {plain || flag?.nolink ? (
        <bdi className="player">{name || `#${id}`}</bdi>
      ) : (
        <Link prefetch={false} className="player" href={`/${game}/players/${id}`}>
          <bdi>{name || `#${id}`}</bdi>
        </Link>
      )}
    </>
  );
}

// Flat country flag (out of the sprite of public/flags) with a light gloss,
// the same look as the language flags. An empty or unknown code (no GeoIP
// data yet) gets the neutral placeholder of the same size, so names stay in
// line.
export function Flag({ code, title }: { code: string | null | undefined; title?: string | null }) {
  const c = (code ?? "").trim().toLowerCase();
  if (c === "bot") return <span className="bot-tag" title="Bot">BOT</span>;
  const known = FLAG_CODES.has(c);
  const label = title || (known ? c.toUpperCase() : undefined);
  return (
    <span
      className={known ? "flag flag-svg" : "flag flag-svg flag-unknown"}
      role={label ? "img" : undefined}
      title={label}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ backgroundPosition: flagPos(known ? c : "unknown") }}
    />
  );
}

// Small tag with the ranking's base game, e.g. "CS:GO"; long shows the full name.
export function GameTag({ realgame, long = false }: { realgame: string | null | undefined; long?: boolean }) {
  const k = gameKind(realgame);
  return k ? (
    <span className={`game-tag ${k.engine}`} title={k.name}>
      {long ? k.name : k.short}
    </span>
  ) : null;
}

// The game's icon (public/games/<code>/icon.png) before a server name, with
// the game's name as tooltip; nothing for an unknown game.
// size 24: the start page's rankings (the pictures are 32 x 32).
export function GameIcon({ realgame, size = 16 }: { realgame: string | null | undefined; size?: 16 | 24 }) {
  const src = gameIconSrc(realgame);
  if (!src) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={size === 24 ? "game-icon game-icon-24" : "game-icon"} src={src} width={size} height={size} alt="" title={gameKind(realgame)?.name} loading="lazy" decoding="async" />{" "}
    </>
  );
}

// Horizontal bar for a share 0..1.
// label: the value as text, in a fixed-width right-aligned slot after the
// bar, so bars line up whatever the number is (98 % vs. 100 %).
export function Bar({
  value,
  green = false,
  wide = false,
  activity = false,
  label,
}: {
  value: number | null;
  green?: boolean;
  wide?: boolean;
  // Red to green by value (player activity).
  activity?: boolean;
  label?: ReactNode;
}) {
  const v = value !== null && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const bar = (
    <span className={`bar${green ? " green" : ""}${wide ? " wide" : ""}`} aria-hidden="true">
      <span style={{ width: `${(v * 100).toFixed(1)}%`, background: activity ? activityColor(v) : undefined }} />
    </span>
  );
  return label === undefined ? (
    bar
  ) : (
    <span className="meter">
      {bar}
      <span className="meter-val">{ltrNumbers(label)}</span>
    </span>
  );
}

// Percentage as gameME shows it in tables: a bar with the rounded value in
// it, the exact value (one decimal) on hover. Green from 30 %, yellow below.
// tone "share": a blue bar for a share of a total (kills %, headshots %),
// with one decimal ("0.5%", "<0.1%"), since a share of many entries is
// mostly below 1 %. fill: the bar width 0..1 when it should differ from the
// value, e.g. relative to the largest share of the table (relativeFill).
// Activity colour: red at 0 %, through yellow, to green at 100 %.
export function activityColor(v: number): string {
  const h = Math.round(120 * Math.max(0, Math.min(1, v)));
  return `linear-gradient(rgba(255, 255, 255, 0.35), rgba(0, 0, 0, 0.15)), hsl(${h} 80% 45%)`;
}

export function PctBar({ value, lang, tone, fill }: { value: number | null; lang: Lang; tone?: "share" | "activity"; fill?: number }) {
  // No basis (e.g. no kills, no shots): an empty bar at 0 %, not a blank cell.
  const n = value !== null && Number.isFinite(value) ? value : 0;
  const v = Math.max(0, Math.min(1, n));
  const w = fill !== undefined && Number.isFinite(fill) ? Math.max(0, Math.min(1, fill)) : v;
  const pct = n * 100;
  const exact = tone === "share" ? shareText(n, localeOf(lang)) : `${pct.toLocaleString(localeOf(lang), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
  return (
    <span className={`pbar${tone ? ` ${tone}` : v >= 0.3 ? " good" : v > 0 ? " low" : ""}`} title={exact}>
      <span className="pbar-fill" style={{ width: `${(w * 100).toFixed(1)}%`, background: tone === "activity" ? activityColor(v) : undefined }} />
      <span className="pbar-text">{ltrNumbers(tone === "share" ? exact : `${Math.round(pct)}%`)}</span>
    </span>
  );
}

// Round wins of the two sides as one bar, CT (blue) left, T (red) right,
// with both percentages (winBarSplit: whole numbers, together 100). Without
// any win both sides get half, the tooltip says there is no data.
export function WinRatioBar({ ct, t, labels }: { ct: number; t: number; labels: { ct: string; t: string; noData: string } }) {
  const split = winBarSplit(ct, t);
  const title = split.data
    ? `${labels.ct} ${split.ct}% (${ct}) | ${labels.t} ${split.t}% (${t})`
    : `${labels.ct} ${split.ct}% | ${labels.t} ${split.t}% (${labels.noData})`;
  return (
    <span className="winbar" title={title} role="img" aria-label={title}>
      <span className="winbar-ct" style={{ width: `${split.ct}%` }}>
        {split.ct >= 20 ? ltrNumbers(`${split.ct}%`) : ""}
      </span>
      <span className="winbar-t" style={{ width: `${split.t}%` }}>
        {split.t >= 20 ? ltrNumbers(`${split.t}%`) : ""}
      </span>
    </span>
  );
}

export function Section({ id, title, aside, children, className }: { id?: string; title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className ? `section ${className}` : "section"} id={id}>
      <header className="section-head">
        <h2>{title}</h2>
        {aside ? <div className="section-aside">{aside}</div> : null}
      </header>
      {children}
    </section>
  );
}

// Placeholder of a part of the page that is still loading (Suspense
// fallback): a box with a few grey lines, a chart's height (chart) or the
// given class (e.g. the map's). Decorative only; aria-busy marks the wait.
export function Skeleton({ rows = 4, chart = false, className }: { rows?: number; chart?: boolean; className?: string }) {
  return (
    <div className={`skeleton${className ? ` ${className}` : chart ? " skeleton-chart" : " box"}`} aria-busy="true" aria-hidden="true">
      {className || chart ? null : Array.from({ length: rows }, (_, i) => <span key={i} className="skel-line" />)}
    </div>
  );
}

// A loading table like the real lists: the skin's head row and cell
// borders, a grey line in each cell (not free lines over the whole page).
export function SkeletonTable({ rows, cols }: { rows: number; cols: number }) {
  const cells = (tag: "th" | "td") => Array.from({ length: cols }, (_, i) => (tag === "th" ? <th key={i}>&nbsp;</th> : <td key={i}><span className="skel-line" /></td>));
  return (
    <table className="skeleton" aria-busy="true" aria-hidden="true">
      <thead>
        <tr>{cells("th")}</tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, i) => (
          <tr key={i}>{cells("td")}</tr>
        ))}
      </tbody>
    </table>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="table-wrap">{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

// A value of numbers only reads left to right, also on right-to-left pages
// (else "5,081 (27 %)" showed as "(% 27) 5,081"). Text keeps the page's direction.
export function ltrNumbers(v: ReactNode): ReactNode {
  return numbersOnly(v) ? <bdi dir="ltr">{v}</bdi> : v;
}

// Label/value table as on gameME's info pages, with an optional title row.
export function Stats({ items, title }: { items: [ReactNode, ReactNode][]; title?: ReactNode }) {
  return (
    <table className="stats">
      {title ? (
        <thead>
          <tr>
            <th colSpan={2}>{title}</th>
          </tr>
        </thead>
      ) : null}
      <tbody>
        {items.map(([k, v], i) => (
          <tr key={i}>
            <td className="stats-key">{k}{k ? ":" : ""}</td>
            <td>{ltrNumbers(v)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Builds a URL to the current page with some query params replaced.
export function withParams(base: string, params: Record<string, string | number | undefined>, change: Record<string, string | number | undefined>) {
  const merged = { ...params, ...change };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== "" && v !== null) qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}

export function SortTh({
  label,
  sortKey,
  current,
  asc,
  base,
  params,
  className,
  sortParam = "sort",
  dirParam = "dir",
}: {
  label: ReactNode;
  sortKey: string;
  current: string;
  asc: boolean;
  base: string;
  params: Record<string, string | number | undefined>;
  className?: string;
  // Query param names; two sortable tables on one page use their own, so
  // sorting one keeps the order of the other.
  sortParam?: string;
  dirParam?: string;
}) {
  const active = current === sortKey;
  const href = withParams(base, params, { [sortParam]: sortKey, [dirParam]: active && !asc ? "asc" : undefined, page: undefined });
  return (
    <th className={className} aria-sort={active ? (asc ? "ascending" : "descending") : undefined}>
      <Link prefetch={false} href={href} className={active ? "sort active" : "sort"}>
        {label}
        {active ? (asc ? " ▲" : " ▼") : ""}
      </Link>
    </th>
  );
}

// |◀, ◀, ▶ and ▶| drawn as SVG: the text glyphs for them (⏮ ◀ ▶ ⏭) differ
// too much between fonts and become emoji on phones.
function PagerEdge({ last }: { last: boolean }) {
  return (
    <svg className="pager-edge" viewBox="0 0 12 12" aria-hidden="true">
      <path fill="currentColor" d={last ? "M9 1.5h2v9H9zM1 1.5v9L8.5 6z" : "M1 1.5h2v9H1zM11 1.5v9L3.5 6z"} />
    </svg>
  );
}

function PagerStep({ next }: { next: boolean }) {
  return (
    <svg className="pager-edge" viewBox="0 0 12 12" aria-hidden="true">
      <path fill="currentColor" d={next ? "M2.5 1.5v9L10 6z" : "M9.5 1.5v9L2 6z"} />
    </svg>
  );
}

// Paging below a table. With `total` it is the full bar: a page field, the
// rows per page (when `rows` is given), the number of entries and pages,
// and first/back/forward/last.
export function Pager({
  base,
  params,
  page,
  pages,
  hasNext,
  total,
  rows,
  locale,
  labels,
}: {
  base: string;
  params: Record<string, string | number | undefined>;
  page: number;
  pages?: number;
  hasNext?: boolean;
  total?: number;
  rows?: { value: number; options: number[] };
  locale?: string;
  labels: { prev: string; next: string; firstPage: string; lastPage: string; page: string; goTo?: string; showRows?: string; entriesOnPages?: string };
}) {
  const next = pages !== undefined ? page < pages : !!hasNext;
  if (total !== undefined && pages !== undefined && labels.goTo && labels.entriesOnPages) {
    const hidden = Object.entries(params).filter(([k, v]) => v !== undefined && v !== "" && k !== "page" && k !== "rows");
    return (
      <nav className="pager pager-full" aria-label={labels.page}>
        <AutoForm action={base} className="pager-form">
          {hidden.map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={String(v)} />
          ))}
          <label>
            {labels.goTo} <input {...noAutofill} type="number" name="page" min={1} max={pages} defaultValue={page} className="pager-page" />
          </label>
          {rows ? (
            <label>
              {labels.showRows}{" "}
              <select {...noAutofill} name="rows" defaultValue={String(rows.value)}>
                {rows.options.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <noscript>
            <button type="submit">OK</button>
          </noscript>
        </AutoForm>
        <span className="pager-count">{labels.entriesOnPages.replace("{n}", total.toLocaleString(locale)).replace("{p}", pages.toLocaleString(locale))}</span>
        <span className="pager-arrows">
          {page > 1 ? (
            <Link prefetch={false} href={withParams(base, params, { page: undefined })} aria-label={labels.firstPage} title={labels.firstPage}>
              <PagerEdge last={false} />
              <LinkPending />
            </Link>
          ) : (
            <span className="disabled" aria-hidden="true">
              <PagerEdge last={false} />
            </span>
          )}
          {page > 1 ? (
            <Link prefetch={false} href={withParams(base, params, { page: page - 1 > 1 ? page - 1 : undefined })} aria-label={labels.prev} title={labels.prev}>
              <PagerStep next={false} />
              <LinkPending />
            </Link>
          ) : (
            <span className="disabled" aria-hidden="true">
              <PagerStep next={false} />
            </span>
          )}
          {next ? (
            <Link prefetch={false} href={withParams(base, params, { page: page + 1 })} aria-label={labels.next} title={labels.next}>
              <PagerStep next />
              <LinkPending />
            </Link>
          ) : (
            <span className="disabled" aria-hidden="true">
              <PagerStep next />
            </span>
          )}
          {next ? (
            <Link prefetch={false} href={withParams(base, params, { page: pages })} aria-label={labels.lastPage} title={labels.lastPage}>
              <PagerEdge last />
              <LinkPending />
            </Link>
          ) : (
            <span className="disabled" aria-hidden="true">
              <PagerEdge last />
            </span>
          )}
        </span>
      </nav>
    );
  }
  if (page <= 1 && !next) return null;
  return (
    <nav className="pager" aria-label={labels.page}>
      {page > 1 ? (
        <Link prefetch={false} href={withParams(base, params, { page: undefined })}>« {labels.firstPage}<LinkPending /></Link>
      ) : (
        <span className="disabled">« {labels.firstPage}</span>
      )}
      {page > 1 ? (
        <Link prefetch={false} href={withParams(base, params, { page: page - 1 > 1 ? page - 1 : undefined })}>← {labels.prev}<LinkPending /></Link>
      ) : (
        <span className="disabled">← {labels.prev}</span>
      )}
      <span>
        {labels.page} {page}
        {pages !== undefined ? ` / ${pages}` : ""}
      </span>
      {next ? (
        <Link prefetch={false} href={withParams(base, params, { page: page + 1 })}>{labels.next} →<LinkPending /></Link>
      ) : (
        <span className="disabled">{labels.next} →</span>
      )}
      {pages !== undefined ? (
        next ? (
          <Link prefetch={false} href={withParams(base, params, { page: pages })}>{labels.lastPage} »<LinkPending /></Link>
        ) : (
          <span className="disabled">{labels.lastPage} »</span>
        )
      ) : null}
    </nav>
  );
}

// Rows per page a visitor can pick; the configured page size is one of them.
export const ROW_OPTIONS: number[] = [...PAGE_SIZES];

export function rowsParam(v: string | string[] | undefined, fallback: number): number {
  const n = Number.parseInt(Array.isArray(v) ? v[0] : (v ?? ""), 10);
  return ROW_OPTIONS.includes(n) ? n : fallback;
}

export function pageParam(v: string | string[] | undefined): number {
  const n = Number.parseInt(Array.isArray(v) ? v[0] : (v ?? ""), 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

export function strParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v ?? "").trim().slice(0, 64);
}

// The "!" behind a banned player's name (as gameME), at the height of the
// flag: yellow for VAC, red for the other bans, split diagonally (red at the
// top left, yellow at the bottom right) when both run; the text (bans and
// reason) shows on hover and, focusable, on a tap.
export function BanMark({ kind, text }: { kind: "vac" | "red" | "both"; text: string }) {
  return (
    // The "!" sits in an inner box, so the mark lines up with the flag
    // (an inline box without text sits on its bottom edge, like the flag).
    <span className={`ban-mark ban-mark-${kind}`} tabIndex={0} role="img" aria-label={text} data-tip={text}>
      <span aria-hidden="true">!</span>
    </span>
  );
}

// A ban type badge (yellow VAC, red SourceBans and server bans; grey when
// the ban does not apply) whose details (reason, date, length) show on
// hover and, focusable, on a tap.
// With href the badge is a link (the player's bans on the SourceBans site).
export function BanBadge({ kind, label, text, off = false, href }: { kind: string; label: string; text: string; off?: boolean; href?: string }) {
  const className = `ban-type ban-${kind === "vac" ? "vac" : kind === "sourcebans" ? "sourcebans" : "engine"}${off ? " ban-off" : ""}`;
  if (href) {
    return (
      <a className={className} href={href} target="_blank" rel="noopener noreferrer nofollow" aria-label={text} data-tip={text}>
        {label}
      </a>
    );
  }
  return (
    <span className={className} tabIndex={0} aria-label={text} data-tip={text}>
      {label}
    </span>
  );
}
