import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getPlayer, noProfile } from "@/lib/data";
import { getPlayerAwardWins, getPlayerChatCount } from "@/lib/history";
import type { Dict } from "@/lib/i18n";
import { currentAdmin } from "@/lib/auth";
import { allowed } from "@/lib/admin-perms";
import { getSettings } from "@/lib/settings";
import { rankingShown } from "@/lib/ranking-access";

export type HistoryTab = "events" | "awards" | "sessions" | "chat" | "ips";

// Chat is public when the setting says so, IPs never; a signed-in admin sees
// what their rights allow (chat.view, ips.view).
export async function historyAccess() {
  const [{ chatPublic }, admin] = await Promise.all([getSettings(), currentAdmin()]);
  return { chat: chatPublic || (!!admin && allowed(admin, "chat.view")), ips: !!admin && allowed(admin, "ips.view") };
}

// The history pages follow the profile: a player banned in the ranking
// (profile with the ban notice) stays out of search engines there too.
// Otherwise no robots key, so the site's setting (layout) still applies.
export async function historyRobots(raw: string): Promise<Pick<Metadata, "robots">> {
  const id = Number.parseInt(raw, 10);
  const p = Number.isSafeInteger(id) && id > 0 ? await getPlayer(id) : undefined;
  return p?.hideranking ? { robots: { index: false, follow: false } } : {};
}

// Loads the player of a history page; wrong ranking -> the right URL. A
// player banned in the ranking has a profile (with the ban notice), so
// their history pages exist too.
export async function loadHistoryPlayer(game: string, raw: string, tab: HistoryTab) {
  const id = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const p = await getPlayer(id);
  if (!p || (await noProfile(p, true)) || !(await rankingShown(p.game))) notFound();
  if (tab === "chat" || tab === "ips") {
    const access = await historyAccess();
    if (!access[tab]) notFound();
  }
  if (p.game !== game) redirect(`/${p.game}/players/${id}/${tab}`);
  return p;
}

// gameME's link bar of a player: Events, Awards (n), Sessions, Chat (the
// search is in the header).
export async function PlayerLinks({ game, id, t, active }: { game: string; id: number; name: string | null; t: Dict; active?: HistoryTab }) {
  const { chat: showChat, ips } = await historyAccess();
  const [awards, chat] = await Promise.all([getPlayerAwardWins(id, 0, 0), showChat ? getPlayerChatCount(id) : Promise.resolve(0)]);
  const base = `/${game}/players/${id}`;
  const tabs: [HistoryTab, string][] = [
    ["events", t.histEvents],
    ["awards", `${t.histAwards} (${awards.total})`],
    ["sessions", t.histSessions],
    ...(showChat ? [["chat", `${t.histChat} (${chat})`] as [HistoryTab, string]] : []),
    ...(ips ? [["ips", t.histIps] as [HistoryTab, string]] : []),
  ];
  return (
    <nav className="player-links">
      {tabs.map(([k, label]) => (
        <Link prefetch={false} key={k} href={`${base}/${k}`} className={active === k ? "active" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export async function HistoryFrame({
  game,
  id,
  name,
  t,
  tab,
  back = true,
  children,
}: {
  game: string;
  id: number;
  name: string | null;
  t: Dict;
  tab: HistoryTab;
  // false: the page puts its own BackToPlayer lines (the sessions page).
  back?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="section">
      <header className="section-head">
        <h2>
          {t.playerHistory}: {name ?? `#${id}`}
        </h2>
      </header>
      {back ? (
        <p className="history-back">
          <Link prefetch={false} href={`/${game}/players/${id}`}>← {t.backToPlayer}</Link>
        </p>
      ) : null}
      <PlayerLinks game={game} id={id} name={name} t={t} active={tab} />
      {children}
    </section>
  );
}

// gameME's "Back to Player Information", right-aligned above a box.
export function BackToPlayer({ game, id, t }: { game: string; id: number; t: Pick<Dict, "backTo" | "playerInfo"> }) {
  return (
    <p className="back-to">
      {t.backTo} <Link prefetch={false} href={`/${game}/players/${id}`}>{t.playerInfo}</Link>
    </p>
  );
}
