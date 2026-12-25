# gameWE - web: usage

What the website shows, where its data comes from, the admin area and the
health and monitoring endpoints. Installation: [INSTALLATION.md](INSTALLATION.md);
settings: [CONFIG.md](CONFIG.md).

## Contents

1. [Pages](#pages)
2. [What the data depends on](#what-the-data-depends-on)
3. [Admin area](#admin-area)
4. [Health and monitoring](#health-and-monitoring)

## Pages

Players online are shown as real players, the bots with the BOT tag (only
when there are any) and the slots, e.g. `1 (31 BOT) / 48` or `1 / 48`: in
the rankings on `/` and their total, in the server lists of a ranking and
on the server page. The collector counts bots in `act_players` and, with
collector schema version 6 (`gamewe db migrate`), the bots among them per server in
`hlstats_Servers.act_bots`; the web shows `act_players` minus `act_bots` as
real players (never below 0). Older databases without the column take the
bots from the live view (`hlstats_Livestats`, uniqueId `BOT:...`), which
misses bots during a map change and when servers of one ranking use the same
bot names (they share one live row per bot); the web looks for the column
again every 5 minutes. The heading on `/` ("Rankings (N players online)")
counts everyone on the servers, real players and bots.

| URL | Content |
|-----|---------|
| `/` | all rankings (the game's icon before each name, 24 x 24 here only, the name beside it in bold and the whole row in the name's size; a ranking without a known game keeps the space, so the names line up; on phones each ranking takes four lines of the same height: icon and name on top, below it, each with its label in a column of its own, the players online as a small pill in their colour (bots and slots as on wide screens), the best player and the best clan with its flag ("-" when there is none); a long name ends in "…"; the Players/Clans links as round icons one above the other at the right) with players online (with a total row when there are several), best player (Steam picture, flag) and clan (flag of its members' most common country), "General statistics" (all players of `hlstats_Players` and `hlstats_PlayersInactive`, also hidden and inactive ones, bots left out, and how many play now, bots included; all clans of `hlstats_Clans`, also those without active members, and in how many rankings; servers and how many have real players now (servers with only bots on them do not count), kills (of both player tables, also inactive players) and the time of the latest kill without a hidden player, headshots (likewise) and their share of the kills; each card with a faint line of the last 30 days behind it: players online and servers with players from `hlstats_server_load`, else active players per day, clans with an active member per day from `hlstats_Players_History`, whole days only while there are at least two (the day after a reset with today), kills and headshots per 15 minutes from `hlstats_Events_Frags` (all frags, bots included, like the load graph; the website keeps the quarter hours it has read and on each reload reads only the last half hour again, all 30 days once an hour; per day from the history when there are none), so the lines are back a few hours after a reset; each line runs from its lowest to its highest value (from 0 when it reaches 0), so bots that stay on the servers do not flatten it at the top; hovering or tapping the ⓘ in a card's corner shows what its number and its line count, hovering or tapping the line the time and value of that point: players and servers online as the average over its span (Ø), kills and headshots added up, clans per day), load of the last 30 days (while fewer days are recorded, the graph starts at the first one and its caption says since when). The best player and clan of each ranking are kept for five minutes, the general statistics (except the servers and the players online, which stay live, and the latest kill, kept for a minute) for ten; after that the old numbers are shown at once while one reload runs in the background |
| `/<game>` | a ranking: the line "Tracking N players (N new in 7 days) with N kills and N headshots on N servers" (all players of the ranking in `hlstats_Players` and `hlstats_PlayersInactive`, also hidden, banned and inactive ones, bots left out; kills and headshots of those players, so a reset of the player statistics sets them back to 0; new: first connect at most 7 days ago, as in the "New players" list; the API keeps `newPlayers24h`), servers (the game's icon before the name, the flag of the server's country before its address; on phones, where the address column is hidden, flag and address follow the name as a small second line; each server's load graph of the last 24 hours as on the server page, with the same line of averages above it; every ranking, also one with a single server, starts with the list of all servers and one graph of all of them (a total line and one line per server), which also has the ranking's kills and headshots per quarter hour as dashed lines on a right axis and the new players of the last 24 hours and the last hour above it; below that each server that has players online or a load graph; on wide screens also the server version with a Linux or Windows icon and the VAC state, from the collector's `features.server_info`: a green shield with a check mark and "VAC" for VAC-secured servers, a red shield with a cross and "VAC" for servers that are not; `-` while unknown; the same mark follows the server's name in the map's hover boxes), live players per server by team (while a server is empty, a bar "Nobody is playing right now" in the skin's colours in their place, as on the server page), daily awards, activity. The daily activity of the ranking is kept for a minute, the activity by hour and the active clans per day for five minutes; after that the old numbers are shown at once while one reload runs in the background |
| `/<game>/servers/<id>` | one server: live view with the game's icon before the name and the server's country flag before its address, bots and flags, load graph of the last 24 hours (players, maps, the server's FPS on the right axis when the collector gets them over RCON (a single sample far below both neighbours, as RCON "stats" reads once after a map change, takes the middle of the three; the database keeps the raw value), uptime; above it the average players of the 24 hours and the last hour, the average FPS of the last hour and the uptime), counters, latest events of the server (all kinds; setting "Latest events (ranking start page)", live via `/<game>/servers/<id>/events-feed`), chat |
| `/<game>/players` | ranking (sortable, search; when the ranking has career ranks, a "Rank" column shows the player's rank badge, sorted by kills like the ranks themselves; hover, tap or focus the badge for a box with the rank, the kills, the next rank and the kills still to go with a progress bar, a dash for players below the first rank; the clan members table has the same column), `?view=new` for new players (only those whose first connect was at most 7 days ago, newest first), `?view=inactive` for inactive players (`hlstats_PlayersInactive`: players the collector moved out of the ranking after a long time without playing; sorted by last seen, without rank numbers and place filters); country, state and city rankings with gameME's links: `?type=countryinfo` (all countries), `?type=countryinfo&valuecountry=de` (players of a country), `?type=stateinfo[&valuecountry=de]` (states: the GeoIP subdivision, e.g. German Bundesland or US state, counted per country; players whose location has no state name, such as the legacy region codes HLstatsX wrote, are left out until the collector looks them up again), `?type=stateinfo&valuecountry=de&valuestate=bavaria` (players of a state), `?type=cityinfo[&valuecountry=de]` (cities), `?type=cityinfo&valuecountry=de&valuecity=berlin` (players of a city; `valuecity` alone also works but joins cities of the same name). By points the order of the ranking is: most points, then most kills, then fewest deaths, then the lower player id (the older player); places run on, no two players share one (the order of the index `game_rank`, collector migration 31). Players without a kill and without a death have no place yet: they come after all others with "-" in the # column (and the place column of a country, state or city ranking) and are not counted in "of N". With other sorts players with the same value are listed newest first. Sorted by name (active or inactive list, without search and place filters) the page reads the names in order along the index `lastName` of `hlstats_Players_Data` (collector migration 30, MariaDB; the website checks every 10 minutes whether the index is there) when that reads few rows: the first pages of a large ranking come in milliseconds instead of seconds; a ranking with a small share of all players, a deep page, a search and a database without the index sort every player as before (also when the names of a ranking all sit far down the alphabet: the page stops after 40,000 examined rows and is sorted the old way). Players with the same name are ordered by player ID; a player without a row in `hlstats_Players_Data` (the collector always writes one) is not listed there. The players per country, state and city (selects and the Misc page) and the country, state and city rankings are counted once and kept for ten minutes, a page of the ranking (without search) for 30 seconds, the player map for two minutes; after that the old numbers are shown at once while one reload runs in the background: a long read over all players would otherwise hold back the collector's writes on MyISAM (InnoDB since collector 1.0) |
| `/<game>/players/<id>` | player profile: a head card (picture, the name in large letters, place in the ranking as its own tile with "of N in the ranking" (N: the players with a kill or a death; without either the tile shows "-"), places 1 to 3 as a gold, silver or bronze plaque with the card's edge and picture frame in the same colour, beside it points and activity), key figures and favourites; then Steam avatar and data (laid out like gameME's and as compact as HLstatsX's: rows of about 21px, the labels in a column of 30 %, the name across the full width, the avatar centred beside the rows from Clan to Steam name with the same gap on all four sides (the table cell is its frame) and the rows below across the full width; in every skin), summary (the radar as a block of its own, left in a wide box and above the list in a narrow one; all values in one list of labels and values with rows of the same height and the same trend pills; the "last 14 days" note on the line of the history links) with radar (K/D, kills per minute, assists per kill, survived and won rounds of the player over the last 14 days against the average of all ranked players of the game active in those 14 days, i.e. their pooled ratio; the average sits on the middle ring and the player relative to it, the outer ring is twice the average; the four core axes K/D (top), kills per minute (right), survived (bottom) and won rounds (left) are always drawn, assists only as a fifth axis when the game records them (CS:GO, CS2 and TF2 always, greyed without activity; other games when an active player or the player has an assist); axes without data for the player or the game (no rounds, no win triggers) stay greyed at the centre with "no data", and without activity in the last 14 days only the average is drawn with a note; the average is a dashed outline with hollow points and the player a solid filled shape with filled points (the legend shows the same line styles), the average drawn over the player's shape, so both stay visible when they are equal; hover, tap or focus an axis for its values in a box that never covers the axis label), assists (with the assisted kills only when the collector counted any) and trend pills, player trend (its "Overview" link opens the sessions page), rank and career (hover, tap or focus a career badge for a box with the rank's kill range, whether the player reached it, and for the current rank and the ranks not reached yet the player's kills and the kills still to go with a progress bar; Escape or a tap elsewhere closes it), ribbons, forum signature, hitbox (one card centred across the section; a rounded figure shaded like a 3D mannequin, light from the top left, a shadow under the feet; values and lines in the skin's text colour; the neck zone only when the player has neck hits, which only Counter-Strike 2 logs), weapons, maps, opponents, latest events of the player (live, see the admin setting). All parts are on the one page, one below the other; the buttons under the head card (overview, teams, maps, weapons, opponents, kill statistics) jump to their part (smoothly, unless the system asks for reduced motion). Opponents (victims and killers) and the kill statistics follow the rest of the page with grey placeholder lines while they load, so the page never waits for them. The maps and the opponents (victims, killers, kill statistics, from one pass over the player's frags) are kept for five minutes per player, the positions in the ranking stay live |
| `/<game>/hall-of-fame` | hall of fame ("Ruhmeshalle" in German) of a ranking with a scheduled reset: the star table (how often a player was on the podium of a period, after moving up: gold, silver and bronze stars, most gold first; the top 10, `?stars=all` all), the points of places 1 to 3 per period as a graph, and every period newest first (6 per page, `?page=`) with its podium: place, name, points, the rank reached (badge), kills, deaths, K/D, headshots %, accuracy, best kill streak, time played and favourite weapon, as the collector stored them at the end of the period. Each card shows the player's current Steam name and avatar (Steam profiles on, Admin → Settings → Steam; without them the current name in the ranking) and, if it differed, the name then ("then: X"); deleted players keep the stored name. Hidden players and entries an admin removed are left out, the next ones move up (the collector stores five per period, three before 0.20); with fewer the place stays empty. While the ranking has a scheduled reset (its own or the one for all rankings, not "Off", not a template), a small line at the end says when the running period ends, i.e. the date of the next reset (the end of the period from the collector, `gamewe_next_reset_<code>`; with an older collector the day from `gamewe_reset_last_<code>` and the schedule). The tab after "Clans" and the page exist only while the page is on for the ranking (see Admin → Rankings; by default only once the ranking has entries, i.e. from its first reset, and no longer when they are deleted); the player profile then shows the player's stars next to the name |
| `/<game>/clans`, `/<game>/clans/<id>` | clans (at least two active members) and members; a search box like the players list (`?q=`: clans whose tag or name holds the text, in both tabs; without rank numbers, not cached); `?view=inactive` for inactive clans: at least two members, of whom fewer than two are still active because the collector moved the others to `hlstats_PlayersInactive`, so every clan with two or more members is in exactly one of the two lists; their numbers are over all members, sorted by last seen, without rank numbers, the count kept for a minute. A clan page lists the inactive members in the same members table below the active ones, under their own heading, with the same columns and order (and a last seen column for all members); both clan lists show HS/kill as a bar like the player ranking; the page of an inactive clan shows the numbers of all its members. A clan page starts with a head (the flag of the members' most common country tilted in the top left corner, as high as the head wide (5:2) so all of it can be recognised, fading out to the right; tag and name in white with a dark outline in the middle, members and average points on the right, on a phone all centred), then the details (name, country, where the members come from as flags with their number of members, numbers; no homepage) and beside them the summary of the members laid out like the player's (left half: members and average points, below them the radar of the clan's last 14 days against all players; right half: kills, deaths, headshots and time played with the average per member, K/D and HS/kill with their last 30 days as a line, kills per minute, win ratio; below across the table survived rounds, accuracy and shots per kill; one above the other when the two do not fit side by side), then a world map of all members with a known city, the inactive ones faded (see Player maps below); in the members table the name takes a quarter of the width and the numbers are centred. Below the members, parts of the player profile for all members together: hitbox, weapons and maps of the members added up, and the latest events with a member on either side (all kinds; setting "Latest events (player page)", live via `/<game>/clans/<id>/events-feed` like the player page). A page of the clan list and its count are kept for a minute, the members' maps and weapons for five |
| `/<game>/awards` | daily awards with a calendar (`?date=YYYY-MM-DD`, `?month=YYYY-MM`); `?view=history`, `?view=ranks`, `?view=ribbons` (with most decorated players, `&class=N` filters a ribbon class) |
| `/<game>/weapons`, `/<game>/weapons/<code>` | weapons like gameME's ("From a total of X kills with Y headshots"; weapon code, name, modifier, kills, kills %, headshots, headshots % and Hpk as bars; kills % and headshots % are shares of all kills and headshots, Hpk is headshots per kill of the weapon; sortable: `?sort=code\|name\|modifier\|kills\|headshots\|hpk&dir=asc`), best players per weapon |
| `/<game>/actions`, `/<game>/actions/<id>` | actions like gameME's ("From a total of X actions"; action, skill bonus (the player reward, or the team reward of a team action), achieved and achieved % of all actions as a bar; sortable: `?sort=name\|bonus\|count&dir=asc`, paged with `?page=` and `?rows=`), best players per action |
| `/<game>/maps`, `/<game>/maps/<name>` | the map page's address carries the map's name (`/css/maps/de_dust2`, other characters URL-encoded); old addresses with the map's number (`/css/maps/17`) answer a 301 to the name. Map names link to these pages wherever the site shows them in text (server lists and server page, events, player and clan tables, the ranking's servers in the admin area; plain text when a map has no page; not in chart labels, map pin details and banner images). Maps (sortable, paged: 50 per page unless another number is picked, with a search box like the players list: `?q=` shows the maps whose name holds the text, any case; the shares stay those of all maps) with time, kills and headshots and their share of all maps of the ranking, the CT/T win ratio and headshots per kill; per map its details (time, CT/T win ratio, kills, kills per minute, headshots, accuracy), a kill heatmap with one dot per position as on gameME's map tracking (kills blue, headshots blue with a white centre, deaths red; the newest 3000 of each, `?pos=killer` only the kills, `?pos=victim` only the deaths; Source games only, GoldSrc logs carry no positions; drawn on the map's overview picture when `overviews/` or `/var/lib/gamewe/web/overviews` has one, see [overviews/README.md](../overviews/README.md); on Counter-Strike 2's de_nuke, de_train and de_vertigo, and maps whose calibration names a lower level, `?lv=upper` or `?lv=lower` shows one level alone, split at the height of the map's radar overview, `src/lib/map-levels.ts`) and every player with a kill on the map (all time, sortable, paged; with GG wins on GunGame rankings). The load times and win rates of the maps are kept for ten minutes, a page of the map's player table and its count for two (the positions stay live), the heatmap for ten (a map without positions for one); after that the old one is shown while one reload runs. The map's details come at once, the heatmap and the player table each follow behind a placeholder |
| `/<game>/teams` | teams and roles like gameME's: time, kills, deaths and K/D per team and role, each with its share of the table's total as a bar (teamkills not counted; teams without kills or deaths such as spectators show `-`); each table sorts on its own: `?tsort=name\|time\|kills\|deaths\|kpd&tdir=asc` for teams, `rsort`/`rdir` for roles; the sums are kept for ten minutes |
| `/<game>/players/<id>/events` | player history: connects, team and name changes, actions, kills and deaths (filter by type; with "Latest events (player page)" on "Sync" a "Live updates" switch, off on every visit, lets new events run in on the first page) |
| `/<game>/players/<id>/sessions` | player history per day, laid out like gameME: a statistics summary (player trend, kills and deaths per day), then one row per day with change, points, time, rounds, wins, kills, deaths, K/D, kill streak, headshots, HS/kill and accuracy; every column sortable (newest day first), paged with "Go to", "Show rows" and the number of entries and pages |
| `/<game>/players/<id>/awards` | awards the player won: summary and list by date |
| `/<game>/players/<id>/chat` | the player's chat messages |
| `/<game>/chat` | chat log with search; the count of all lines (without a search) is kept for a minute. Chat lines and events (here, on `/<game>/events`, in the latest events of the start, server, player and clan pages, and in the admin chat) show their time with seconds in the site's language (`13.11.2026, 20:13:01`, `Nov 13, 2026, 8:13:01 PM`); other dates keep hours and minutes |
| `/<game>/events` | all events of the ranking (the kinds of the "Latest events" box on the start page: connects, entries, leaves, team, role and name changes, actions, team bonuses, kills, suicides, teamkills; never chat or addresses) over the last hour, 24 hours (default) or 7 days (`?period=1h\|24h\|7d`): a chart of the events over time in five groups (kills, actions, joins and leaves, team/role/name changes, suicides and teamkills; per 5 minutes or per hour), the share of each type (count and percent; a click filters the list by it), and the list newest first with time, type, event, server and map, a type filter (`?type=`, "Action" includes actions on another player) and a pager (at most the newest 5,000 rows; a note says so when the period holds more). Rows with a hidden or banned player on either side are left out of the list and the counts alike. Follows the admin setting "Latest events (ranking start page)": "Sync" adds a "Live updates" switch (on by default, kept per browser) that lets new events run in on the first page, "Async" shows a plain list, "Off" removes the tab and the page (404). The "Events" tab sits between "Teams" and "Chat"; the "Overview" link in the heading of the start page's box opens the page |
| `/<game>/misc` | player countries, weekdays, connects per day, connect methods; the numbers are kept for ten minutes, then reloaded in the background |
| `/<game>/bans` | ban list like gameME's (with a search box like the players list: `?q=` keeps the players whose name or ban reason holds the text, any case, in both tabs): the running bans of the ranking's players from the collector's ban records (`hlstats_Players_Bans`: type, date, reason; `features.sourcebans` of the collector, which takes SourceBans-banned players out of the ranking while the ban runs), and the bans the collector's job bans-sync stores for every known player in `hlstats_Bans` (collector `features.bans_sync`): running SourceBans bans (reason, length, date, end; since collector 1.18.2 bans-sync also records them in `hlstats_Players_Bans`, so every player banned on the list is out of the ranking while the ban runs, also without a kick that names the list) and, with a Steam Web API key (Admin → Settings → Steam), VAC and game bans from Steam (both shown as the VAC badge; the player profile reads the same rows, so list and profile agree). The website asks neither Steam nor SourceBans for bans itself; without the tables (an older collector) the page shows only the bans from the server logs and says so; K/D, HS/kill and accuracy per player (no points: a banned player has none). 50 players per page (pager below, `?page=`, `?rows=`); sorting covers the whole list. The date column shows every ban in the site's language and sorts by its real time: SourceBans dates as the collector read them from the list (in every date format a SourceBans admin can set, in the collector's time zone), VAC and game bans to the day (Steam gives only the days since the ban); a ban without a known date sorts last. HS/kill and accuracy of a player without kills or shots sort as the 0 % they show. Behind each name, at the height of the flag, a "!" in the colour of the ban (yellow VAC, red SourceBans and server bans, split diagonally red/yellow when both run) shows every running ban with reason, date and length on hover or tap. The ban type column (centred) always shows VAC and SourceBans side by side (each only when the site checks it: Steam Web API key, SourceBans address), the one that does not apply as an outline (yellow VAC and red SourceBans badges otherwise); a server ban gets its own badge only when one runs; the details of each ban show on hover or tap. Players banned in the ranking (`hideranking = 2`) are listed, players hidden by an admin or by themselves are not. Expired and lifted bans are not shown; a SourceBans ban the collector recorded is listed once. Like `/<game>/players` the list has two tabs in its heading: "Ban list" with the banned players still in the ranking (`hlstats_Players`) and "Inactive players" (`?view=inactive`) with those the collector moved to `hlstats_PlayersInactive` (a banned player stops playing, the ban still runs), with the players page's hint and a "Last seen" column. Both tabs list every banned player (the collector checks all accounts, active and inactive). The SourceBans badge (here and on the profile) links to the player's bans on the SourceBans site (its ban list searched by the Steam ID).. The list is read once per ranking, at the server's start and then when a visitor asks for it, and kept for five minutes; after that the old list is shown at once while one reload runs in the background (the profile stays live) |
| `/search` | search players by name or Steam ID and clans by tag or name (`?q=...&st=names\|steam\|clans&game=<code>`); players are found in every ranking (or the chosen one), active and inactive ones (`hlstats_PlayersInactive`), new ones without stats too; hidden and banned players are not; a name needs at least 3 characters (a clan 2) |
| `/help` | help: how points are calculated (with the current settings), actions, weapon modifiers, chat commands |
| `/voice` | detail page of the TeamSpeak server from the voice server box (click its name): a lock when the server has a password (opens to show it only with "Allow showing the TeamSpeak password"), channel tree with the people online (country flag before the name; names can be hidden in the admin settings), server info (operating system with a small symbol, uptime, users, connections, security level, ping, version, host banner URL), traffic and the welcome message, and at the bottom the code of the TeamSpeak banner; live from the ServerQuery, kept for a minute; 404 unless TeamSpeak is the voice server |
| `/licenses` | licenses of the software, data, map tiles, flags and fonts gameWE uses, and every npm package of a production install with its license, and a link to `/vendor/LICENSES.txt` (the full license texts of the code and files the browser loads); no version numbers (they would only help an attacker look up known flaws; the admin area shows the gameWE versions) |
| `/privacy` | privacy policy: the operator's details (Admin → Settings → Website → Privacy), the visitor's consent settings (`#consent`, works without JavaScript), and lists the site builds itself from the settings: cookies and browser storage, the other hosts the browser loads from (with the consent category that gates them), the services only the server asks, the access log, the game statistics and the visitor's rights; see [CONFIG.md](CONFIG.md#privacy-and-cookie-consent) |
| `/consent` | `POST` only (the cookie banner's and the privacy page's forms): stores the choice in the cookie `gamewe_consent` and goes back to the page; `GET` leads to `/privacy#consent` |
| `/<game>/events-feed` | the latest 10 events of a ranking as JSON, all event types except chat, without hidden or banned players (live box on the start page; 404 unless the admin setting "Latest events" is "Sync"). With `?list=` (empty for all types, or a type of the events page's filter such as `kill`) and `&period=1h\|24h\|7d`: the latest 25 rows of the events page with that filter instead (live table of the events page; 60 requests per IP and minute, then `429`). With `?since=<unix seconds>&seen=<n>`: `204` without a body when no event is newer than `since` and no more than `n` events have that second |
| `/<game>/players/<id>/events-feed` | the latest 25 events of one player as JSON (kills and deaths, actions by and against the player, team bonuses), the same rows the profile shows (live box on the player page; 404 unless the admin setting "Latest events (player page)" is "Sync", for unknown players, players of another ranking and hidden rankings; 60 requests per IP and minute, then `429`). With `?list=` (empty for all types, or an event type such as `kill`): the latest 25 rows of the player's events page with that filter instead (live table of the events page). `?since=` as above |
| `/api` | documentation of the public JSON API: every endpoint with parameters, example answers and code for curl, PHP, Python and JavaScript (Scalar, self-hosted); the OpenAPI description is `/api/openapi.json` |
| `/api/v1/...` | public JSON API (by default only with an API token, see [CONFIG.md](CONFIG.md#public-api-without-a-token)), see [INTERFACE.md](INTERFACE.md) |
| `/banner/<game>/player/<playerId>.png` | player banner (forum signature, 400x100) with rank insignia, position and activity; in the banner of the active skin (game design or main template) by default, `/banner/<game>/player/<playerId>-<template>.png` in that of another template (old `-classic` URLs and unknown templates give the default, removed built-in templates such as `-blue` their replacement; a template without banner definition the Dark banner, see `templates/README.md`); `/banner/<game>/player/<lang>/<playerId>.png` gives the texts in that language (English without one), `?layout=` the layout (`a` clear, `b` card, `c` badge, `d` with the points of the last 30 days and their change, `e` side strip: the card with an accent strip on the left whose label runs from top to bottom) and `?bg=` a background pattern (`dots`, `grid`, `stripes`, `carbon`, `glow`; `plain` the default), `?size=` the size (`normal` the default; `small` 350x20 in two lines (name on top, address, players and map below), `tall` 160x400 upright, one design for all three banners, without layouts except `e`: the name from top to bottom in a strip on the left, beside it labelled sections, the server banner also with the map's thumbnail from `/var/lib/gamewe/web/map-images` or the built-in one (CS 1.6, CS:S, CS:CZ, CS:GO, CS2, DoD, DoD:S, FoF, HL2DM, L4D, L4D2, NMRiH, TF2 and ZPS stock maps), else a "no map image" box, and the 5 best players); `.html` instead of `.png` the banner as a live web page for an `<iframe>` (selectable text, the name links to the page) in the same sizes and layouts (`tall` without `?size=`; any site may frame it); the profile has a select for each (size, layout, colours, background) and offers the code, in the page's language, as BBCode (forums), HTML, Discord (a masked link to the profile, `<>` around its URL so Discord shows no page preview, and the image URL on its own line, which Discord shows as the picture), the bare image URL or an `<iframe>` of the HTML banner; 404 if the player is not in that ranking, for hidden rankings and for bots of rankings whose "Bots in the ranking" is off; hidden players get it without their position |
| `/banner/<game>/server/<serverId>.png` | server banner (560x95) with address, status, players, map and the last 24 hours; `-<template>`, the language folder, `?bg=`, `?size=` and `?layout=` (`a`, `b`, `c`, `e`, `f` map image: the map's thumbnail instead of the players graph, else a "no map image" box) as above; code on the server page; 404 if the server is not in that ranking |
| `/banner/teamspeak.png` | TeamSpeak banner (560x95, the server banner's look) with live data only, no history: name with flag, shown address, status, users online of the slots with a fill bar, channels and uptime, the address never shortened; offline banner when the query fails; never the server password, the query login or the query port; `-<template>`, `/banner/<lang>/teamspeak.png`, `?bg=`, `?size=` and `?layout=` (`a`, `b`, `c`, `e`) as above; code at the bottom of `/voice`; 404 unless TeamSpeak is the voice server |
| `/api/v1/players/<id>/banner`, `/api/v1/rankings/<game>/servers/<id>/banner`, `/api/v1/voice/teamspeak/banner` | the three banners in the public API (`?style=<template>`, `?size=`, `?layout=`, `?bg=`, `?lang=`), rate limited and documented on `/api` like the other endpoints; hidden players get none there |
| `/sig/<playerId>.png`, `/banner/<serverId>.png` | old URLs of the two banners (also with `-<template>`), kept as aliases that answer the same picture, so signatures already posted in forums keep working |
| `/robots.txt`, `/sitemap.xml` | for search engines, see [CONFIG.md](CONFIG.md#search-engines-and-sharing) |
| `/hlstats.php?mode=…`, `/ingame.php`, `/sig.php`, `/status.php` | old HLstatsX:CE addresses: a 301 to the page here, see [CONFIG.md](CONFIG.md#old-hlstatsx-links) |
| `/<game>/servers` | a 301 to `/<game>`, the ranking's start page with its servers |
| `/admin` | admin area |

Game icons: every ranking name on the start page and every server name in
the server lists (ranking page, server page, admin) has the icon of its
game before it, from
`public/games/<code>/icon.png` (one folder per game of `src/lib/games.ts`,
square, at least 32 x 32 px, shown at 16 px). Each folder names the
picture's source and license in `LICENSE.txt`. Most icons are the games'
own icons, supplied by the maintainer: Valve's are listed under the Steam
Subscriber Agreement, section 2.D "License to Use Valve Game Content in
Fan Art" (https://store.steampowered.com/agreement); Zombie Panic!
Source's to the Zombie Panic Team (All Rights Reserved,
https://zombiepanicsource.com/); the other mod games' icons belong to the
rights holder of each game. A folder with `icon.svg`
holds gameWE's own drawing (GPL-3.0-or-later); `npm run game-icons` makes
`icon.png` from it. Replace `icon.png` with another picture only together
with its source and license in `LICENSE.txt`.

A ranking is a row of `hlstats_Games` that you create in the admin area
(Rankings, e.g. "Assault"), optionally copying weapons, actions, teams, roles,
awards and ranks from an existing ranking. Servers are assigned on the
ranking's page (this sets `hlstats_Servers.game`), or created there right
away with "Add server"; the collector picks the change up within a minute. The start page lists every ranking that has servers;
the servers are listed on the ranking's page. The seeded rankings (one per
game, e.g. `css`, `tf`) serve as templates while they have no servers; a
ranking an admin created is never a template, also before its first server
(it is listed with the rankings as "No servers yet" and every server form
offers it). The ranking choices on the search and help pages and the
ranking filters of the admin chat, IP, players, clans and servers pages list
only rankings with at least one server or player; the ranking choice at the
top of the admin menu lists no templates (only the one whose definitions are
open); the definition lists (weapons, actions, awards, ranks …) and the new
ranking form keep the templates.

`<game>` is `hlstats_Games.code`, for example `css1`; the API documentation on
`/api` fills its examples with the first ranking of the site.

While a page loads after a click, the site shows it at once: the section links
of a ranking show grey placeholder lines in place of the page, the pages
outside a ranking (start page, search, help) a placeholder shaped like the
start page's list, a block heading and a table with a grey line in each cell
(`loading.tsx`; a section link fetches that state ahead
when the pointer reaches it, a finger touches it or it gets focus, other links
do not), a select that loads a new page dims its form with a busy
cursor, and the pager arrows show a small
spinning ring until the new page is there. The definitions of awards, ribbon
classes and career ranks are read once a minute, so a change to them in the
admin area shows on the pages within a minute.

### Sorting tables

Column heads are bold in every table and skin; in label/value tables
(overview of a server, map, clan, weapon or action, player summary, search
form) the label column is bold too. A click on the head of a column sorts
the table by it (a second click the other way round); the sorted head is
underlined, carries ▼ or ▲ and `aria-sort`. Numbers start with the highest
value, empty values come last. Columns that only repeat another one (the
rank `#`, share or progress bars next to their number, pictures, buttons)
do not sort; a bar that is a value of its own (HS/kill, accuracy, activity)
sorts by that value.

Paged tables end in a pager: "Go to" (page field), "Show rows" (10, 25,
50, 100 or 250; the first view uses Admin → Settings → General → Rows per
page, the same steps), the number of entries and pages, and the buttons
|◀ (first page), ◀ (previous), ▶ (next) and ▶| (last page); a button that does not apply on the current
page is greyed out. The admin lists use the same pager.

Paged tables sort on the server with `?sort=<key>&dir=asc` (without `dir`
descending); the pager, the rows choice and the filter forms keep the
order, a new order starts on page 1, and an unknown key gives the table's
default order. Tables with their own params, as a page shows more than one:

| Page | Params | Keys |
|------|--------|------|
| `/` (rankings) | `sort`, `dir` | `name`, `game`, `players`, `top`, `clan` (default: the order of the rankings) |
| `/<game>` server list | `sort`, `dir` | `name`, `map`, `time`, `players` (default: the configured order) |
| `/<game>` and `/<game>/awards` daily awards | `asort`, `adir` | `award`, `winner`, `leader` |
| `/<game>/awards?view=ranks\|ribbons` most decorated | `dsort`, `ddir` | `name`, `wins` |
| `/<game>/awards?view=ranks&rank=N` | `sort`, `dir` | `name`, `kills` (default), `skill`, `time`, `activity` |
| `/<game>/awards?view=ribbons&award=N` | `sort`, `dir` | `name`, `wins` (default), `last` |
| `/<game>/awards?view=history` | `sort`, `dir` | `award`, `winner` |
| `/<game>/clans` | `sort`, `dir` | `tag`, `members`, `skill` (default), `time`, `kills`, `deaths`, `kpd`, `hpk`; with `view=inactive` also `activity` (last seen, the default there) |
| `/<game>/clans/<id>` members | `sort`, `dir` (active and inactive members alike) | the keys of the player ranking (`skill` default, `name`, `activity`, `time`, `kills`, `career` (career rank, by kills), `deaths`, `kpd`, `hs`, `hpk`, `acc`) |
| `/<game>/maps/<name>`, `/<game>/weapons/<code>`, `/<game>/actions/<id>` best players | `sort`, `dir` | `name`, `kills`, `deaths`, `kpd`, `hpk` (map); `name`, `kills`, `hs`, `hpk`, `shots`, `acc` (weapon); `name`, `count`, `points` (action) |
| `/<game>/bans` | `sort`, `dir` | `name`, `type`, `reason`, `date`, `seen` (inactive tab), `kpd`, `hpk`, `acc` (default: running bans first, newest first) |
| `/<game>/chat`, `/<game>/events`, `/<game>/players/<id>/chat`, `/<game>/players/<id>/events`, admin chat | `sort`, `dir` | `date` only (newest first; `dir=asc` oldest first): chat and events can hold millions of rows, the time is the column with an index |
| `/<game>/players/<id>/sessions` | `sort`, `dir` | `date` (default), `change`, `points`, `time`, `rounds`, `wins`, `kills`, `deaths`, `kpd`, `streak`, `hs`, `hpk`, `acc`; another order than newest first reads up to 5000 days of the player |
| `/<game>/players/<id>/awards` | `sort`, `dir` | `date` (default), `award` |
| `/<game>/players/<id>/ips`, admin IP addresses | `sort`, `dir` | `ip`, `connects`, `first`, `last` (default), `host`; admin also `name`, `steam`, `game` |
| `/search` | `sort`, `dir` | players: `name`, `game`, `points`, `kills`, `kpd`; clans: `clan`, `game`, `members`, `points` |
| `/admin/<entity>` | `sort`, `dir` | every list column that is a column of the table (also kept when an edit page returns to the list) |

The player ranking and the country, state and city rankings on `/<game>/players`
sorted by their heads already (`sort`/`dir`), as does the weapons list.
Small tables that are shown whole sort in the browser without
reloading the page: on the player profile weapons, teams, actions, maps,
victims and killers, names and kill statistics; on `/help` actions and
weapon modifiers, on `/licenses` all lists, in the admin area the recent
reset jobs. Without JavaScript they keep the server's order. Feeds without
column heads (chat and awards on the profile and the server page, the
latest events), the live players grouped by team and the award calendar
keep their order.

## What the data depends on

The collector does not fill every gameME table (see DB-SEMANTICS.md). The
website therefore computes some things itself:

- **Daily awards** are the awards in `hlstats_Awards`. The collector stores each day's winners in `hlstats_Awards_History`; the
  website computes today's leaders, and yesterday's winners while nothing is
  stored, from the same sources (`hlstats_Events_Frags`,
  `hlstats_Events_PlayerActions`, `hlstats_Players_History`; the latency
  award from `hlstats_Events_Latency`: lowest average ping of players with
  at least 30 ping samples that day, as in the collector). A stored award
  without a winner that day (no winner, count 0) shows "Not awarded";
  "Today's leader" stays "-" while nobody has a value for it today (no
  events of that weapon or action yet, the latency award before 30 samples,
  the player awards before the player's first event of the day).
  The calendar under `?view=history` links the days up to the last day with
  stored winners (yesterday while none are stored); today and later days are
  greyed out, and a `?date=` after that day shows the last day instead.
- **Ribbons** count a player's wins per award in `hlstats_Awards_History`;
  the classes (bronze, silver, gold) come from
  `hlstats_Definition_Ribbons_Classes`.
- **Ranks** are the kill thresholds in `hlstats_Definition_Ranks_Ribbons`.
- **Steam data** in the profile (avatar, name, VAC status) is read from the
  public profile on steamcommunity.com and kept for a day. No API key is
  needed, but steamcommunity.com blocks many requests in a row, so they are
  throttled; with a Steam Web API key (Admin → Settings → Steam) the Steam
  Web API is used instead (100 players per call), which is recommended for
  the player maps. "Fetch Steam profiles" on the same page turns it off.
- **Events** (the `hlstats_Events_*` tables with a time: kills, chat,
  connects, actions, ...) are kept by the collector for
  `gamewe_event_keep_days` whole days (default 30, 0 = off; Admin → Settings
  → Services → Recording); it deletes older ones every night. Everything the
  website reads from them (the event lists, the profile's maps and opponents,
  the map and team pages, the heatmaps) covers at most the kept days; which
  pages that are is in the collector's
  [CONFIG.md](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/CONFIG.md#settings-in-hlstats_options).
  Collectors before 1.19.0 delete nothing on their own.
- **Activity chart** comes from `hlstats_Players_History`.
- **Counter-Strike 2** logs no shots (there is no weaponstats plugin), so
  the ranking, profile, sessions, weapon, map, live and ban pages of a CS2
  ranking leave out shots, accuracy and shots per kill, the profile's
  weapon table also hits and damage per hit, which the collector does not
  count for CS2 (the API returns `accuracy: null`). Damage and the hit zones
  come from the attacked lines; the neck zone (`hlstats_Players_Weapons.neck`, collector migration
  7) only exists there and reads as 0 in older databases.
- **Player trend** (profile and sessions page) shows the points at the end of
  each day of `hlstats_Players_History` (line, left axis; days without play
  keep the last value) and the points gained or lost that day (bars, right
  axis). The bars are the difference to the day before (the last history day
  before the range for the first one), so they always match the line; the
  stored `skill_change` can differ from it. The "Change" column of the
  sessions table and `pointsChange` (formerly `skillChange`) of
  `/api/v1/players/{id}/history` use the same difference (the oldest day of
  all: its recorded `skill_change`).
- **Today beside the points** (profile header, `pointsToday` of
  `/api/v1/players/{id}`): the same difference for today (the site's `TZ`
  day), with the tooltip "Points today so far" on hover, focus or tap.
  Nothing is shown (`null`) while the player has not played today.
- **Explanations in the profile header**: position, points, activity, the
  key figures except deaths (kills with the starred number below them, the
  kills of the last 14 days; K/D, HS/kill, kills per minute, longest kill
  streak) and the labels of the favourites show what they mean in a tooltip
  on hover, focus or tap (the same box as today's points; on a favourite only
  the label, the name beside it is a link). The activity text names the
  setting `MinActivity` in days.
- **Sessions table**: "Wins" are the rounds won that day (`wins`; gameWE
  records no GunGame wins), "-" when there are none; "Accuracy" is "-" on days
  without weapon statistics (`shots` = 0, e.g. games or servers that do not
  log them). The table reads up to 4000 days of the player and sorts them in
  the app, so every column (also the change) can be sorted.
- **Maps and teams in the player profile** come from `hlstats_Events_Frags`
  and `hlstats_Events_ChangeTeam`.
- **Teams and roles** come from the collector's counters in `hlstats_Teams`
  and `hlstats_Roles` (`time_played`, `kills`, `deaths` per game); they
  cover all players of the game, like the weapon, action and map totals.
- **Hidden players** (`hlstats_Players.hideranking` other than 0: hidden by
  an admin, hidden by the player with `!hide`, or marked as banned by the
  collector) appear nowhere on the public pages or in the public API: their
  profile, sessions, events, awards and chat pages, events feed, banner,
  forum signature and avatar answer 404, and every ranking, list and table
  leaves them out (opponents, events with them on the other side, award
  winners, clans, maps, weapons, actions, search, chat, the player
  maps and their lines). Exception for banned players (`hideranking = 2`):
  they are on the bans page (in the API `/api/v1/rankings/<game>/bans`),
  and their profile page (in the API `/api/v1/players/<id>` with `banned`
  and `bans`) (with its charts,
  avatar and the history pages events, awards, sessions and chat; not
  indexed by search engines, no forum signature; position "not listed" and
  no points) shows the ban: a "!" behind the name as on the bans page, and
  the "Bans" row with the VAC and SourceBans badges side by side (grey when
  that ban does not apply; VAC once the collector asked Steam) for the running bans
  (the collector's record, else its stored SourceBans ban, else "Server" for a
  player hidden as banned without details), their reason, date and length
  or end on hover or tap. Without a ban the row shows the VAC status from
  Steam when Steam answered; it is left out when there is neither. Only the live list of a server still shows them,
  with their in-game name and live values but without a link or player id;
  the server's player count is unchanged. Bots are not hidden players. The
  admin area shows them as before.
- **Players of a map** (map page) come from `hlstats_Events_Frags` over all
  time: kills and headshots as killer, deaths as victim, the position is the
  place in the whole ranking. Hidden players are left out of the list; their
  kills are counted in the line above it. GG wins count the `gg_win` actions
  of the listed players on that map (column only when the ranking logged a
  `gg_win`). Accuracy comes from `hlstats_Players_Maps` (shots and hits),
  which the collector does not fill: "–" without data. The map's time is
  the larger of `hlstats_Maps.play_time` (only filled by imported gameME
  data) and the time `hlstats_server_load` saw the map running with
  players (each row counts the time since the server's previous row, at
  most 10 minutes); kills per minute divide the kills by that time. The API
  `/maps/<id>/players` still returns the best players of the last days.
- **Map shares** (time %, kills %, headshots %) are the map's part of the
  sum over all maps of the ranking, with one decimal (`<0.1%` for a tiny
  share); the bars are filled relative to the largest share in the list.
- **Win ratio per map** (CT blue / T red) counts the won rounds in
  `hlstats_Events_TeamBonuses` by the side of the trigger's action
  (`hlstats_Actions.team` `CT` / `TERRORIST`): one round per map and time,
  only rounds whose trigger has a team reward, as long as the events are
  kept. Maps without such rounds, and games whose round actions have no
  side (TF2, DoD:S), show an even 50 % / 50 % bar whose tooltip says
  "no data"; the column appears
  for Counter-Strike rankings (CS:S, CS:GO, CS2, CS 1.6, Condition Zero) and
  wherever wins exist. The collector does
  not write `hlstats_Maps.teama_wins` / `teamb_wins`.
- **Countries** come from the collector's GeoIP lookup:
  `hlstats_Players_Data.location_id` and `hlstats_Livestats.cli_location_id`
  point to `hlstats_Players_Locations`. The footer shows the credit the
  GeoIP database requires (setting "GeoIP credit": `dbip`, `maxmind` or empty).
- **Bots** appear in the live view with a BOT tag. Per ranking (Admin →
  Rankings → ranking → Bots) they are ranked like players (the default) or
  hidden; while a ranking hides them, their names are plain text everywhere
  (no link to a profile) and a bot's profile pages and
  `/api/v1/players/<id>` answer 404.
- **Server load graph** reads `hlstats_server_load` (one row per server and
  10 minutes).
- **Player events** never read the IP address of `hlstats_Events_Connects`.
- Clans, countries, ranks and roles appear once they are set up (admin area)
  or imported from the old database. Sections without data are hidden.

- **Player maps** (world map above the ranking and of the members on a clan
  page, "online now" map on a ranking's page) can be turned off one by one
  under Settings → Player maps (the clan map goes with the ranking's map),
  which also sets the map style: matching the design (OpenStreetMap, dark
  on dark designs), OpenStreetMap or OpenStreetMap dark. The visitor's
  browser loads the tiles directly from OpenStreetMap; the credit is shown
  in the map. On a country, state or city ranking the map shows only the
  players of that place. Hovering a player shows name, city and country,
  rank (the same position as on the ranking and the player page: the order
  of the ranking, points, then kills, then fewer deaths, then the lower id;
  hidden players and players without a kill and a death not counted), points, kills, K/D
  and the server or last connect. Places 1, 2 and 3 of that ranking get a
  gold, silver or bronze edge with a glow in the same colour that
  pulses like the servers' (steady with reduced motion) and lie above
  the other pictures of their city, on every design and map style. Both maps also show the ranking's game
  servers as hexagons at the location the collector stores for their address
  (`hlstats_Servers` `lat`/`lng` from GeoIP: a city, or only the country's
  centre when GeoIP knows no city). The map always opens with all players and
  all servers in view; on the "who is playing now" map a thin line joins each
  player to the server they are playing on, and so does the players map's
  top 10 for those of them who are online right now (`hlstats_Livestats`;
  the map of all players shows no lines). Lines are green while the server
  is online, with a dot running slowly to and fro along them like packets
  between player and server, at the same speed on every line (about 40
  pixels per second, so a longer line takes longer; still, in the middle of the line, when the system asks
  for reduced motion). Servers at the same place (coordinates
  equal after rounding to 0.01°, about 1 km) share one hexagon that shows
  their number in the middle with one status light above it; hovering lists them all, each with a green or red status
  dot, and a click opens a box with a link to each server page. Hovering a
  single server shows name (with the VAC shield of the server list when the
  server is VAC-secured, also in the list of several), city and country, address (the public address
  if set, as in the server list), the current map and, while the server is
  online, its uptime (from the latest load sample, as on the server page);
  a click opens the server page. The status lights in the
  hexagon glow slowly like a lighthouse (fade on, stay lit a moment, fade
  off, stay dark; once every 4 s): green while a server there is online
  (load samples of the last 30 minutes, as on the server banner), red and
  every 5 s when not; a shared hexagon is green when all its servers are
  online, orange when only some are and red when none is; with reduced motion set in the system they stay lit
  without glowing on and off. Servers without a location
  (LAN address, no GeoIP database, rows imported without one) are left out.
- **SourceBans** (bans page): the collector reads the whole public ban
  list (`index.php?p=banlist&page=N`) of the address under Settings → Bans
  every `features.sourcebans.interval` (default 30 minutes; the classic
  SourceBans/SB++ 1.x list, the SB++ 1.8 default theme and the SB++ 2026
  one) and stores its running bans in `hlstats_Bans`; expired and lifted
  bans are deleted there. When it cannot read a list that shows Steam IDs
  (another template), the bans page says so. The website itself does not
  contact SourceBans; it only links to it. Whether SourceBans may be on the
  LAN is the collector's `features.sourcebans.allow_private`.
- **VAC and game bans** (bans page, profile) need the Steam Web API key;
  the collector asks Steam for every known player (100 per request, each
  player again after `features.bans_sync.steam_recheck`, default a day).
- **Block VAC-banned players** (Admin → Rankings → a ranking, card "VAC
  block", off by default; `hlstats_Options` `gamewe_block_vac_<game>`, also
  `gamewe game set CODE -block-vac=true` of the collector): the
  collector checks every connecting player with the Steam Web API; a
  player with a VAC ban on record is kicked ("VAC ban on record"), taken
  out of the ranking and listed only on the bans page (yellow VAC badge,
  type `vac` of the collector's ban records). The collector reads only the
  key stored under Settings → Steam, not `STEAM_API_KEY` of the website's
  environment: the card and the ranking's header say so when no key is
  stored. The servers need an RCON password for the kick. Without a key or
  when Steam does not answer nobody is blocked. Switched off again, the
  ranking's VAC blocks end and the players are back in the ranking.

## Admin area

1. Set `ADMIN_SECRET` to a random string of at least 32 characters
   (`openssl rand -hex 32`). Without it the admin area stays locked, and
   also with a placeholder (`change-me...`) or a repeated pattern (fewer
   than 8 different characters), since anyone who knows the value could
   sign a session.
2. Create the first user; the command prints a generated password
   (container and tar.gz: see [INSTALLATION.md](INSTALLATION.md)):

   ```bash
   npm run create-admin -- admin
   ```

3. Sign in at `/admin/login`.

Pictures of the admin area (dark look, demo data):

![Admin overview: rankings, servers, players, what needs attention](screenshots/admin-overview.png)

![Manage rankings](screenshots/admin-rankings.png)

![One ranking: status, servers, players, settings](screenshots/admin-ranking.png)

![Edit a server](screenshots/admin-server-edit.png)

![Settings: design and logo](screenshots/admin-settings-design.png)

<img src="screenshots/admin-phone-menu.png" alt="Admin menu on a phone (light look)" width="300">

Everything that deletes or resets asks first in a small dialog ("Delete
… for good?", Cancel / Delete): deleting a row (also right in the lists, next
to Edit), revoking an API token, deleting a passkey, removing a hall of fame
entry and saving a reset schedule. Deleting a row or a role and erasing a
player need the name shown in the dialog typed first (case does not matter),
resetting a ranking its code. An edit page has just the delete button at its
bottom. Once a
field of a form changes, a bar at the bottom says "Unsaved changes" and
carries the form's own save button (Discard loads the stored values again);
leaving the page then asks first. The settings pages mark their save bar the
same way. My account starts with its state at a glance (name and password,
passkeys, how you sign in, TOTP, API tokens, notifications); each part has its
own page (`/admin/account/<part>`), opened from its tile or from the side
menu, which lists the parts while you are in My account. Old links such as
`/admin/account#totp` and `/admin/totp` lead to the matching page. A passkey
just added is marked green with its name in a notice. My account is only in
the user menu at the top right. There each admin can set a display name (1 to 40
characters), shown in that menu and in the user list; they still sign in
with their user name, which never changes (stored as
`gamewe_name_<hash of the user name>`, hidden on the raw page, removed with
the user).

Two-factor sign-in with TOTP is optional. Each user can set it up under
My account (in the user menu top right), where the password
can be changed and passkeys added too, or `create-admin <name> --totp` prints a key
as text for the authenticator app (in the container:
`docker exec gamewe-web node scripts/create-admin.mjs admin --totp`). After
that the sign-in also needs the six-digit code. Turning TOTP on makes ten
backup codes (`abcde-fghjk`), shown once in a dialog to copy or save as a
text file (`create-admin --totp` prints them): each works once instead of the
code from the app, at the sign-in (the code step shows one field at a
time: "Use a backup code" switches to the backup code field, "Use
authenticator code" back), to remove TOTP and to confirm a new API token. My account shows how
many are left and makes ten new ones with the current code from the app
(the old ones stop working); with two or fewer left the overview says so.
`--no-totp` removes TOTP and the backup codes, for example when the phone
and the codes are lost. The key is stored encrypted with `ADMIN_SECRET` in
`hlstats_Options`, the backup codes only as an HMAC keyed with it (one row
each, `gamewe_totpb_...`, deleted when used), so changing `ADMIN_SECRET` locks
out users with TOTP until they are reset this way.

Passkeys sign in without password and TOTP code: the fingerprint, face or
PIN of the device (user verification is required, so a passkey stands for
both factors). Each user adds their own under My account → Passkeys, only
while signed in and confirmed with the password (and the TOTP code), and
can keep several (for example phone and laptop, at most 20), each with a
name, when it was added and last used, and a delete button. The sign-in
page offers "Sign in with a passkey" above the password form; the browser
shows the passkeys it has for the site, no user name is asked. Passkeys
need https and a domain name (browsers refuse them on an IP address; on
`localhost` plain http works), and a passkey only works at the address it
was made at. Under "Sign-in" on the same page each user chooses between
"with a passkey or with the password" (the default; password plus TOTP
code stay as the fallback) and "only with a passkey": then the password
and the TOTP code no longer sign in, though the password still confirms
new passkeys and API tokens. "Only with a passkey" needs one passkey,
and while it is on the last one cannot be deleted; a second passkey (for
example on the phone) keeps a lost device from locking the account out.
`create-admin <name>` turns it off again (and sets a new password), the
passkeys stay. Attestation is not
checked, any authenticator is accepted. The public keys are stored in
`hlstats_Options` (`gamewe_passkey_...`, split into rows, never listed on
the raw settings page) and do not depend on `ADMIN_SECRET`; deleting a user
deletes their passkeys.

Locked out (passkey, password, authenticator app and backup codes lost):
on the server, `create-admin <name> --no-totp` (in the container:
`docker exec gamewe-web node scripts/create-admin.mjs <name> --no-totp`)
prints a new password, removes TOTP and the backup codes, turns "only with
a passkey" off, ends all sessions of the user and deletes their API
tokens. The passkeys stay; delete lost ones under My account → Passkeys
after signing in. Without a shell on the server, the same works in the
database with the admin database user. The rows of a user carry the
first 32 hex digits of the SHA-256 of the exact user name
(`printf %s '<name>' | sha256sum | cut -c1-32`, below `<h>`):

```sql
-- "only with a passkey" off
DELETE FROM hlstats_Options WHERE keyname = 'gamewe_passkeyonly_<h>';
-- TOTP and its backup codes off
DELETE FROM hlstats_Options WHERE keyname IN ('gamewe_totp_<h>', 'gamewe_totpp_<h>');
DELETE FROM hlstats_Options WHERE keyname LIKE 'gamewe\_totpb\_<h>\_%';
-- a new password: the scrypt hash printed by the node line below
UPDATE hlstats_Users SET password = '<hash>' WHERE username = '<name>';
```

The hash, with Node.js on any computer (the same format as `create-admin`):

```sh
node -e 'const c=require("crypto"),s=c.randomBytes(16);console.log(`scrypt$${s.toString("base64")}$${c.scryptSync(process.argv[1],s,32,{N:16384,r:8,p:1}).toString("base64")}`)' '<new password>'
``` Change the password
under My account right after signing in.

API tokens let scripts use the admin API (`/api/v1/admin`, documented on
`/api`, see [INTERFACE.md](INTERFACE.md#admin-api)) with the rights of their
admin. A token with read also opens the public API `/api/v1`, which by
default answers only requests with a token ([CONFIG.md](CONFIG.md#public-api-without-a-token)). Each user creates and revokes their own under My account → API
tokens (name, what it may do, expiry; confirmed with the password and the
TOTP code). The token is shown only once. "May" offers read (`GET`), change
(everything else) and the MCP server: with MCP, an AI client (e.g. Claude
Code: `claude mcp add --transport http gamewe
https://<site>/api/v1/admin/mcp --header "Authorization: Bearer gwe_..."`)
uses the admin area through `/api/v1/admin/mcp`, with the reading tools if
read is ticked and the changing ones if change is ticked. Before every
change the server answers only what it would do and a confirmation code;
the AI client must ask you and call again with the code (valid 5 minutes,
once). A token with MCP must expire (7 to 365 days); the list marks older
MCP tokens without expiry, replace them with a new one.
A request the token may not make gets `403 insufficient_scope`; tokens from
before this choice can read and change, but not use MCP. Admin → Settings →
API → Turn the MCP server on (level 100) switches the MCP server off for all
tokens without touching the rest of the API; `/api/v1/admin/mcp` then
answers `404` `mcp_disabled`. With a token, the own password, TOTP, level and
account cannot be changed, and tokens cannot be managed; deleting a user or
lowering them below level 80 stops their tokens at once. A new password,
removing TOTP and `create-admin` delete the user's tokens too, so scripts need
a new token afterwards.

Users are the rows of `hlstats_Users`. Changing the address, port or public address of a server without entering the
RCON password again clears the stored one.

**Admin rights.** Level 100 (full admin) may do everything and is the only
one who manages the admins and their rights (Settings → Users). A level 80
admin may do only what is checked on their page under **Rights**; buttons for
presets (read only, moderator, ranking manager, as level 80 before) check a
set of boxes, which is saved with Save. The rights, with their names in the
admin API:

| Right | May |
|---|---|
| `rankings.view` / `rankings.edit` | see rankings / create, change and delete them, with bots, VAC block and FastDL |
| `servers.view` / `servers.edit` | see servers / create, change, delete and move them (RCON password included) |
| `players.view` / `players.edit` | see players and clans / change them |
| `players.erase` | erase a player for good (Delete player data) |
| `definitions.view` / `definitions.edit` | see weapons, actions, teams, roles, awards and ranks / change them |
| `resets` | reset rankings, set the reset schedules, edit the hall of fame |
| `chat.view` | the admin chat page, and the chat on the player pages while it is not public |
| `ips.view` | the IP address page, and the IP addresses on the player pages |
| `jobs.view` | the jobs and the collector's page |
| `settings.view` / `settings.edit` | see the settings, privacy and raw options / change them |
| `settings.protected` | change protected settings: credentials and keys (TeamSpeak query, Steam key, API, ...) and the raw rows of ranking rules (reset schedules, VAC block, bots, FastDL) |

Changing includes seeing (`rankings.edit` brings `rankings.view` along). The
overview and My account (password, TOTP, API tokens) are for every admin.
Menus and buttons show only what the rights allow, and every page, form, API
operation and MCP tool checks the right on the server (`403 forbidden` in the
API). A level 80 admin without stored rights (every admin from before
the rights existed) keeps what level 80 always had: see rankings, players, clans,
definitions, chat, IPs, jobs and settings, and change players, clans,
definitions and settings. The rights are stored in `hlstats_Options`
(`gamewe_perms_<hash of the user name>`, hidden on the raw page) and go
with the account: deleting the user removes them, a new user of the same
name starts with the old level 80 rights or those given when they are
created. At least one admin with level 100 always stays: the last one
cannot be demoted or deleted, and nobody changes their own level. In the
admin API, the users operations (level 100 only) return and take
`permissions`, e.g. `POST /api/v1/admin/users` with `{"username": "mod",
"password": "...", "acclevel": "80", "permissions": ["chat.view",
"ips.view"]}`, or `PATCH /api/v1/admin/users/mod` with only `permissions`;
`GET /api/v1/admin/me` shows the token owner's rights.

**Admin roles.** A role is a set of rights under one name, e.g. "Moderator"
or "Level 75" (Settings → Admin roles, level 100 only, up to 50 roles). On a
level 80 admin's page, **Set the rights by** chooses a role (the boxes then
show the role's rights, locked) or rights of their own (boxes to tick, as
before). An admin with a role has exactly the role's rights: changing the
role changes every admin who has it. Switching back to own rights starts
from the role's rights. A role that admins still have cannot be deleted.
Nobody hands out a role with a right they lack. Each role is a row
`gamewe_role_<id>` in `hlstats_Options` (`<rights>|<name>`, hidden on the raw
page); the admin's `gamewe_perms_<hash>` then holds `role:<id>`. Existing
admins keep their own rights unchanged; an older gameWE version reads a role
reference as no rights at all, never as more. A level 100 admin's page shows
every right checked and locked. In the admin API (and as MCP tools):
`GET`/`POST /api/v1/admin/admin-roles`, `GET`/`PATCH`/`DELETE
/api/v1/admin/admin-roles/{id}` (`409 duplicate`, `409 limit`, `409
role_in_use`), and `role` on the users operations (an id, or `null` for own
rights again; not together with `permissions`).

**Notifications.** The collector (a version with notifications) sends
messages by e-mail (SMTP), Telegram (a bot) or ntfy (push messages) when a
ranking is reset, when a scheduled reset stores a hall of fame and when a new
collector or web release is out. Every admin sets up their own under My
account → Notifications, without a right: the language of their messages
(without one, their language of the admin area, else the site's),
per channel the address and the events; Telegram with their own bot (bot token from @BotFather and their chat
ID; send `/start` to the bot once), ntfy with a server (empty: ntfy.sh), a
topic and, for a protected topic, an access token. E-mail goes through the
SMTP server of the site, the only part set up once for all: Settings →
Notifications (right `settings.edit`; the server fields and the password need
`settings.protected`) holds it. **Save and
send a test message**, under every channel the site has set up, queues a job
`notify-test` for the collector and shows its outcome (the page reloads
itself while the test waits). Settings → Notifications has no recipient and
so no test button: its note sends each admin to My account → Notifications,
where the test e-mail goes through the stored SMTP server to their own
address. Encryption: STARTTLS (port 587, required), TLS (port 465) or none
(port 25, e.g. a mail server on the same machine or on the Docker host); a
login is sent only over TLS or to localhost, so without encryption to another
machine leave the SMTP user empty and let the mail server accept the
collector without one. The ntfy servers the admins enter are only reached at a public
address. The tokens (`gamewe_notifyu_<hash>_telegram_token`,
`gamewe_notifyu_<hash>_ntfy_token`) and the SMTP password are stored in
`hlstats_gamewe_secrets`, never shown again and sent only with that admin's
messages; they are removed with the address or the admin. The collector writes
the outcome of the last message per admin and channel
(`gamewe_notifyu_<hash>_last_<channel>`). Admin API and MCP: `GET`/`PUT
/api/v1/admin/me/notifications` (with `token` for Telegram and ntfy, and `lang`) and `POST
/api/v1/admin/me/notifications/test` (every admin, their own).

**Webhooks.** Besides each admin's own messages, Settings → Notifications →
**Webhooks** (right `settings.protected`) holds webhooks for the whole site:
an address the collector calls when an event happens, for example so that
another service posts a new hall of fame. A webhook is for one or more
events (tick ranking reset, hall of fame stored, new version out, or **Select
all**) and runs with the same payload for each of them; it has its own name,
method (`POST`, `PUT`, `PATCH`, `GET` without a payload, `DELETE`), address
(`http` or `https`, no user in the link), headers (the **+** button adds a
row, e.g. `Authorization: Bearer …`, `Authorization: Basic …`,
`Content-Type: application/json`; at most 20), expected status code (100–599,
empty: any 2xx) and payload. Header values are never shown again: a header
left empty keeps its stored value. The payload's placeholders are filled by
the collector: for every event `{event}` (the one that happened: `reset`,
`hof` or `update`), `{event_label}` (its name in the site's default language,
e.g. "Hall of fame stored"), `{game}`, `{ranking}`, `{title}`
and `{body}` (the message in the site's default language), `{url}` (the
ranking's page or its hall of fame, with the site address), `{time}` and
`{test}`; a reset also `{by}`; a hall of fame `{from}`, `{to}`, `{places}`
and `{placeN_name}`, `{placeN_points}` for each stored place N; a new version
`{component}`, `{version}`, `{current}` and `{release_url}`. The placeholders
of another event are empty: a webhook for a hall of fame and a reset gets an
empty `{by}` on a hall of fame and empty `{from}`, `{places}`,
`{place1_name}` … on a reset (`{game}`, `{ranking}` and `{url}` are empty for
a new version), so `{"text": "{event_label}: {title}"}` fits every event. With a
`Content-Type` containing `json` the values are escaped for a JSON string
(write `"{title}"` in quotes), with `application/x-www-form-urlencoded` they
are URL-encoded, else inserted as they are. A scheduled reset with a hall of
fame calls the hall of fame webhooks and the reset ones. The collector calls
only public addresses unless **Allow internal addresses** is ticked (a service
on its machine or network), follows no redirect, waits at most 20 seconds and
sends and reads at most 64 KiB. **Send a test call** (or **Save and test**)
queues a job `webhook-test`, which sends the payload with sample values
(`{test}` is 1), once for each ticked event; the list and the webhook's page show the HTTP status of the
last call. The table `hlstats_gamewe_webhooks` (collector with database
version 32) cannot be read by the public web user. Admin API and MCP: `GET`/`POST
/api/v1/admin/webhooks`, `PUT`/`DELETE /api/v1/admin/webhooks/{id}` and `POST
/api/v1/admin/webhooks/{id}/test`; header values are never returned. The
events are `events` (e.g. `["hof", "reset"]`); `event` (one, from web 1.22)
is still read and returned as the first of them. Webhooks for several events
need collector 1.18.1 or newer: an older one calls only those with one event.

Example payload for a hall of fame (`Content-Type: application/json`):

```json
{"text": "{title}\n{places}\n{url}", "ranking": "{ranking}", "winner": "{place1_name}", "points": {place1_points}}
```

A new user gets a first password
when they are created; after that each user changes only their own password
(My account, with the current one), in the admin area and in the API, and
only the user sets up or removes their TOTP. On the server,
`create-admin <name>` still sets a new password (e.g. a forgotten one). Passwords are stored as scrypt
hashes. Old HLstatsX MD5 hashes no longer sign in (an MD5 check is a weak
password hash): such an account is refused like a wrong password and needs a
new one, with `create-admin <name>` or the SQL above. The accounts that still
have one: `SELECT username FROM hlstats_Users WHERE password NOT LIKE 'scrypt$%';`
After 10 failed sign-ins an IP address is blocked for 15 minutes. The session
cookie is `HttpOnly`, `SameSite=Strict` and `Secure` behind HTTPS (set
`ADMIN_COOKIE_SECURE=true` if the proxy does not send `X-Forwarded-Proto`).

The admin area signs out automatically after 10 minutes without activity
(mouse, keyboard, touch, scrolling); the sign-in page then says why. The
top bar of every admin page counts the time left down (m:ss, red in the
last minute) and starts again with each activity; at 0 the page asks the
server and signs out, unless another tab was active meanwhile (then the
countdown shows that tab's time).
Settings → Admin area (right `settings.protected`) turns it off or sets the time (1 to 1440
minutes, `gamewe_admin_auto_logout`, `gamewe_admin_logout_minutes` in
`hlstats_Options`). The session cookie carries the time of the last
activity; an open admin page renews it at most once a minute (every
quarter of the time for shorter settings, and once more shortly before the
time runs out if there was activity since; `/admin/session`), and the server refuses a session idle longer than the
setting, so the limit holds also without the page's script. Activity in
another tab of the same browser keeps the session alive. Public pages do not
count as activity in the admin area. The session still ends 12 hours after
the sign-in. Signing out, a new password, `create-admin` and deleting the user
end all sessions of that account in every browser (after a new password the
current browser stays signed in). Removing TOTP or making new backup codes
counts wrong codes like the sign-in: 10 per address or account block for 15
minutes.

The admin area has its own design, independent of the templates of the
public pages: light or dark (it follows the device; the user menu top right
switches it and the language). The language each admin picks there, or
under My account → Settings ("Language of the admin area"), is
stored for their account (`gamewe_adminlang_<hash of the user name>`, hidden
on the raw page, removed with the user) and wins in the admin area over the
language cookie and the browser, on every device and after signing out;
"Automatic" removes it. Picked on a public page, the language menu only sets
the cookie. "To the website" in the top bar opens the public pages in a
new tab (on phones the top bar shows only its icon). The top bar has three areas, on phones a bar
at the bottom; each area has its own side menu (on phones a drawer behind the
menu button), and lists turn into cards on narrow screens:

- The player counts of the admin pages (overview, rankings, a ranking's page and the numbers above the players list) are kept for a minute, as those counts read every inactive player; the lists themselves stay live. A page of the players list, also with a name search, reads only the best rows of each of the two player tables; filtered by state it still reads both tables whole (about 1.4 s with 500,000 players). Sorted by name, players with the same name are listed by player ID (in the direction of the name; before, by points); with the index `lastName` of `hlstats_Players_Data` (collector migration 30, MariaDB) the whole list up to offset 10,000 (page 200 with 50 rows) reads the names in order in each table (about 0.1 to 0.5 s with 500,000 players instead of 3.3 s; up to 1.1 s on page 200 from Z to A); a ranking, state or search filter, a deeper page and a database without the index sort every player as before. Links in the admin area do not fetch their pages ahead.
- **Overview** (`/admin`): active rankings, servers (and how many have
  players right now), players (every player of every ranking as in the
  Players column of Rankings, below: bots left out, and how many of
  `hlstats_Players` are hidden or banned), players active today (bots left
  out), whether the collector reports in (`gamewe_heartbeat`), the
  rankings with their state, what needs attention (own TOTP off, collector
  silent, active ranking without a game, no server yet, an update of the web
  or the collector) and quick links. The side menu ends with the running
  versions of the web and the collector and, when there is one, a link to
  the newer release.
- **Collector** (`/admin/collector`, in the menu under Overview, and the
  state shown at the bottom of every admin menu above the versions, a link
  to this page: green "Collector running", amber "Collector silent since
  …" after 5 minutes without a sign of life, grey "never seen"): the
  collector's state, its last sign of life (`gamewe_heartbeat`), version
  (link to its release), whether it runs in Docker, a container or directly
  on the server, a known update, the newest database schema version
  (`hlstats_gamewe_schema_migrations`, "not readable" without access; a
  red note when it is older than the schema this website needs, `MIN_SCHEMA`
  in `src/lib/collector-status.ts`, also on the overview: update the
  collector first) and
  the number of waiting or running jobs (link to Jobs). It reloads every 30
  seconds.
- **Jobs** (`/admin/jobs`, in the menu under Overview and Settings →
  Collector): what the collector does next, with the time and how long
  until then: the daily awards and the move of inactive players (time and
  time zone from its config.yaml, or "off"), the job bans-sync (Steam: how
  many accounts are checked, banned and due; the SourceBans list: its
  running bans; each with its interval and last error), and the scheduled reset of
  each ranking with a schedule (rankings with the same reset share one
  line). Below the queue (waiting and running jobs of
  `hlstats_gamewe_jobs`, with the progress of a running move) and the last
  30 finished jobs with state, duration and result; the page reloads
  every 5 seconds while a job waits or runs. Under each job "Started by"
  names the feature that queued it and why: the reset schedule
  (`features.scheduled_resets`) with the period that ended, the schedule
  (the ranking's own or the one for all rankings) and whether the collector
  queued it at its start (the period ended while it was stopped) or when
  the period ended; the daily awards (with the day) or the daily move of
  inactive players; the web admin (the admin), the admin API (token name
  and admin) or the console (the `gamewe` command). Other admins' names and
  token names only for level 100. The details need collector 1.4.0 or
  newer (schema version 22, columns `origin` and `origin_detail`); older
  jobs show only where they came from. The reset page's last jobs show the
  same. The times come from the
  collector (`gamewe_next_*` in `hlstats_Options`, written with its
  heartbeat; collector 0.27.0 or newer, an older one shows only the
  resets without a time). Read only; from the console `gamewe jobs`.
- **Update check**: the admin area asks GitHub (`api.github.com`, without a
  token, from the web server) for the latest release of gameWE-web and
  gameWE-collector and compares it with the running web (`APP_VERSION`) and
  the version the collector writes at its start (`gamewe_collector_version`,
  collector 0.17 and later; an older collector is just not compared). The
  answer is kept for an hour, after a failure the next request waits 10
  minutes; offline or after 4 seconds no update is shown, the menu says
  "Update check: GitHub not reachable" and the server log has a line
  `update check: ...`. Only the overview page asks GitHub, the other pages
  use the kept answer. An available update shows on the overview and below
  the menu; the versions below the menu ("gameWE Web v1.4.0 (Docker)",
  "gameWE Collector v1.5.0 (Container)": in brackets where the part runs,
  Docker or another container such as Kubernetes or Podman, nothing directly
  on the host; the collector's from collector 1.5 on) link to their release
  on GitHub. Nothing is downloaded or
  installed: the notice links to the release, the steps are under "Update" in
  [INSTALLATION.md](INSTALLATION.md). Admin → Settings → Monitoring, "Check
  for updates" (`gamewe_update_check`, default on) turns it off; then no
  request goes to GitHub.
- **Rankings** (`/admin/rankings`): the rankings or, chosen
  with the switch at the top ("Rankings" / "Templates", each
  with its count; `?view=templates`), the templates (seeded rankings
  without servers; a new ranking without servers yet stays under the
  rankings, marked "No servers yet"), each with one "Manage" button to its page. The Players column
  (also on the overview and at the top of a ranking's page) counts every
  player of the ranking: the inactive ones the collector moved to
  `hlstats_PlayersInactive` too, hidden and banned ones, only bots left
  out. "New ranking" (`/admin/games/new`) needs only the game (e.g.
  Counter-Strike: Source) and a code: the template (optional) defaults to
  the game's standard ranking (`css` for Counter-Strike: Source) and lists
  only rankings of the chosen game, an own ranking of that game passes on
  its adjusted weapons, awards and ranks; a template of another game is
  refused; an empty name takes the game's name. The ranking's page
  (`/admin/rankings/<code>`) is the one place to manage it: at the top its
  state (active, no servers yet, template or hidden), servers (how many have players now),
  players and scheduled reset, with links to the cards below; a jump bar
  "On this page" (Settings, Servers in this ranking, Values of this
  ranking, Bots, VAC block, Scheduled reset, Maintenance, each with an
  icon) stays below the top bar while scrolling and marks the card in view
  (on a phone one row that scrolls sideways); then the cards Settings (code, game, name, hidden, order; right `rankings.edit`), Servers
  (address, map and players now, edit, move a server into another ranking of
  the same game, move servers of other rankings of the same game in, only
  those are listed and every other is refused, also in the server form and
  the admin API (`409 mismatch`); a ranking without a game takes no server
  of a known game until its game is set, and "Add server", which
  opens the new-server form `/admin/servers/new?game=<code>` with the
  ranking preset and locked and returns to the ranking's page; a `game` that
  is not an existing ranking is ignored), Values (players counted as on the
  start page, active and inactive, without bots, with the rows of the players
  list below; clans with two members or more as in the public lists, with the
  clans the collector created below; the definitions as they are), and under "Rules" Bots, VAC block, Hall of fame & scheduled
  reset (not for rankings without servers) and Maintenance (the reset). The old edit address
  `/admin/games/<id>` leads to the ranking's page. The ranking chosen at the
  top of the side menu applies to everything below it: its page, servers,
  players, clans, weapons, actions, teams, roles, awards, ranks and the reset.
  "All rankings" in the same menu shows the lists without a filter.
- **Settings** (`/admin/settings/<page>`): one page per topic, each with its
  own save bar: Website (general, design & logo, header & links, maps &
  events, search engines, privacy), Services (voice server, SourceBans, Steam, monitoring,
  API, notifications, recording: server load, when a visit ends and how many days the
  collector keeps the events, `gamewe_event_keep_days`), Moderation (chat,
  IP addresses), Access (users, my account & 2FA) and Advanced (all options
  (raw)). The points and the in-game commands are in the Rankings area, under
  "Rankings" at the bottom of its menu (same addresses,
  `/admin/settings/points` and `/admin/settings/commands`). The settings have
  no Collector group of their own; the collector's state stays on
  `/admin/collector`. The save bar says who reads the page's values: the website at once
  after saving (website pages, voice server, monitoring, admin area), the
  collector within a minute (points, in-game commands, recording, SourceBans) or both (Steam,
  privacy, Advanced). Every admin page shows its path at the top (e.g. "Rankings ›
  Servers › name"), the parts before the current page are links; a part
  with the same name as the next one is shown once.

What the admin area edits:

- **Settings:** the website settings and the collector's `gamewe_*` options
  (points per kill, headshot bonus, penalties, win triggers, chat and IP
  storage, in-game commands, RCON timeout, the players' own stats reset, points
  in the console and actions in the chat, the days the events are kept). The collector picks them up within
  a minute. A page saves only its own settings. All other `hlstats_Options`
  rows (own, old HLstatsX and obsolete keys) are on Advanced → All options
  (raw), where they can be changed, deleted or added; TOTP secrets are never
  listed. The old address `/admin/options` redirects there.
- **Privacy** (`/admin/privacy`): the controller's name, postal address,
  contact e-mail and an optional free text (plain text; blank lines make
  paragraphs, `https://` addresses and e-mail addresses become links) for
  `/privacy`, stored in `hlstats_Options` (`gamewe_privacy_name`,
  `gamewe_privacy_address`, `gamewe_privacy_email`, the text split over
  `gamewe_privacy_text_1` … `_25`; not on the raw options page). The page
  also names pictures from the settings that are on other servers. The
  generated privacy policy is an aid, not legal advice. Below them, on the
  same page and saved with them, what the collector stores about players:
  chat, player IPs and kill and death positions (`gamewe_store_chat`,
  `gamewe_store_player_ip`, `gamewe_store_locations`; before, under
  Collector → Recording & privacy). Every privacy setting is on this one page.
- **Servers:** the collector only accepts logs from servers registered here
  (IP address, port, game, RCON password). Each IP address and port exists
  only once: saving a server with the IP and port of another one is refused
  with a link to the existing server, and the form keeps its input and the
  ranking preset by "Add server" (never the RCON password or log secret). The address is stored in the form the
  collector matches log packets by (IPv4 without leading zeros, IPv6
  compressed in lower case, IPv4-mapped IPv6 as IPv4), so `192.000.002.010` and
  `192.0.2.10` are the same server. The RCON password is masked in
  the form: below the field a badge says whether one
  is set ("Set" / "Not set"), an empty field keeps it, and the "Remove"
  switch deletes it on save (the API: `rcon_passwordSet`, `null` clears it).
  Every secret field (RCON password, log secret, the secrets on the
  settings pages) has an eye button at its right end that shows what was
  typed, or, when the field is empty and a value is stored, the stored
  value, and hides it again. The field is masked by default; the stored
  value is not in the page but loaded on that click (server action
  `revealSecretAction`), only for an admin allowed to change it (the
  right to change the entity or setting, FastDL access `rankings.edit`). A value set only
  in the environment is never shown. The admin API never returns secrets.
  Public pages never read it, and the
  read-only web user has no right to that column. The optional **log
  secret** (`sv_logsecret`, a number from 1 to 2147483647, empty by default)
  is handled the same way: masked, "Remove" clears it, and saving it also
  sets `log_secret_changed` to the current time. When a secret is set, the
  collector accepts only log packets with exactly this secret, so put the
  same value as `sv_logsecret` into the game server's `server.cfg`; without a
  secret it accepts all log packets of the server. On a Source server
  **Generate secret** fills in a random number and shows it, with **Copy**:
  copy it for `server.cfg` before saving (GoldSrc servers send no secret,
  so they have no button). The collector never sets
  or changes the secret itself (see the collector's CONFIG.md, "Log
  secret"). The field appears once the collector's database has schema
  version 4 (`gamewe db migrate`). On a Counter-Strike 2 server the same field
  is the server's **log token**, see below. **Slots (max players)** can be entered
  when creating or editing a server (0 to 255, 0 or empty: unknown), so a
  server that has never been online shows its slots on the public pages.
  Once the server answers, the collector overwrites the value with the real
  slots (RCON `status`, else `A2S_INFO` with `features.server_info`) and
  keeps it current; it does the same with the **name** (the hostname).
  Overwriting a value set by hand needs collector v1.6.0 or newer (older
  versions set the name only while it is empty and write the slots only
  when they change). IP address and port are never changed by the
  collector. The API takes `max_players` in a create and a change like the
  other fields.
- Games, players (points, hide from ranking, clan), clans, weapons (name,
  points modifier), actions (rewards), teams, roles, award definitions, ranks
  and users. The lists keep their filters (ranking, search, state, page,
  rows) in the address; "Back", saving and deleting on an edit page return
  to the list with the same filters. The player list shows hidden and banned
  players marked and filters them (All, Visible, Hidden, Banned), so they can
  be let back in; the public pages keep leaving them out.
- **Reset ranking** (right `resets`, needs collector 0.1.0 or newer): sets one ranking
  back, in one of three kinds (collector 0.2.0 or newer; an older collector
  refuses the job and changes nothing):
  - "Player statistics only" deletes the events, player histories, the
    players' weapon, action, map, role and team statistics, the award winners
    and the ranking totals made from them (weapons, actions, maps, teams,
    roles); the players stay and start again with the start points
    (Settings → Points). The server statistics stay.
  - "All statistics" also resets the server statistics: the counters of the
    servers (kills, players, rounds, headshots, bombs, wins, map values), the
    load history (`hlstats_server_load`). The players stay.
  - "Everything" also deletes the players, their names, Steam IDs and the
    clans of that ranking.

  The collector's `docs/USAGE.md` lists the tables of each kind. Games,
  servers, definitions, options and users stay. The website only places a
  job in `hlstats_gamewe_jobs` (created by the collector's init script); the running
  collector pauses that ranking's servers, does the reset and writes the
  result back, which the page shows. It need not be stopped; if it is not
  running (no `gamewe_heartbeat` in the last five minutes, the same limit as
  on the overview and the Jobs page) the job waits for its next start; the
  notice then shows the time of the last heartbeat and the web server's
  clock. One open job per ranking. The reset button opens a dialog
  that shows the ranking and what is deleted and what stays; the job is only
  placed after ticking "I understand that this data will be deleted
  irreversibly" and confirming there. It cannot be undone, so back up the
  database first. The admin database user needs `SELECT` and `INSERT` on
  `hlstats_gamewe_jobs` (the init script grants it). From the console:
  `gamewe reset CODE -mode player-stats|all-stats|all`. The job list
  ("Recent jobs", also the scheduled resets, by `schedule`) shows every reset
  job still stored, newest first. "From" and "To" (dates, both optional, both
  days included, in the web server's time zone like the times in the list)
  narrow it down. The list is paged (25 rows by default, "Show rows" 10 to
  250, "Go to" a page), and period, page and rows stay in the address
  (`?from=YYYY-MM-DD&to=YYYY-MM-DD&page=N&rows=N`). The server checks them: a
  date that is not `YYYY-MM-DD` or does not exist, or from after to, shows all
  jobs with a notice; a page past the end shows the last one. The collector
  deletes finished and failed jobs after 30 days (every hour, and `gamewe db
  purge` too), waiting and running ones stay, so the list reaches back about
  30 days.
- **Hall of fame & scheduled reset** (right `resets`, on the ranking's overview
  `/admin/rankings/<code>`, needs a collector with the table
  `hlstats_gamewe_hall_of_fame`): resets the ranking every N days, weeks,
  months, quarters or years, in one of the three kinds above. Schedule: "As
  for all rankings" (the default, see below), an own schedule, or "Off" (no
  scheduled reset for this ranking even with one for all). At the end of
  every period the collector stores the best five players in the hall of
  fame and then resets; the podium shows the first three. The periods follow
  the calendar in the collector's time zone: weeks from Monday, months from
  the 1st, quarters from January, April, July and October 1st, years from
  January 1st, unless a start day is set (day of the month 1-28, e.g. every
  15th, also for quarters; weekday; day and month of the year). Every 2
  months is always Jan–Feb, Mar–Apr, ... The time of day is set in the
  collector's config.yaml (`features.scheduled_resets.time`, default 00:00).
  A new or changed schedule starts with the period now running (the collector
  sets its start within a minute), so saving never resets at once; turning
  one on or changing it needs the tick "I understand that the statistics ...
  will be reset". The card shows since when the current period runs and the
  date of the next reset. "Hall of Fame" page: Automatic (shown once the
  ranking has entries, i.e. from the first reset, and hidden again when they
  are deleted or all removed), Always show, or Hide (the entries
  stay). Stored in `hlstats_Options` (`gamewe_reset_schedule_<code>`: the
  schedule, `off`, or missing for the one for all; `gamewe_reset_mode_<code>`,
  `gamewe_hof_<code>`; the collector writes `gamewe_reset_last_<code>`). From
  the console: `gamewe halloffame schedule CODE [EVERY|off|inherit] -mode
  MODE`.
- **Scheduled reset for all rankings** (right `resets`, on the reset page
  `/admin/reset`, below the manual reset; old links to
  `/admin/rankings#hall-of-fame` lead there): one schedule (with start day
  and kind of reset) for every ranking set to "As for all rankings", e.g.
  every quarter; the card lists those rankings. A switch at the top turns it on or off; the badge
  next to the title ("On" / "Off") and a line below the switch show the state
  (on: schedule, kind and next reset; off: the schedule kept for later).
  Switching it off keeps the schedule (`gamewe_reset_paused`), switching it
  on again restores it. Changing it or switching it on starts every
  following ranking with the period now running, none is reset at once, not
  even for the time it was off. Stored as `gamewe_reset_schedule` and
  `gamewe_reset_mode`; from the console `gamewe halloffame schedule -all
  [EVERY|off] -mode MODE`. Each field has its explanation below it on the
  card (the same on a ranking's own schedule):
  - "Reset for all rankings" (On / Off): on, every ranking that follows the
    schedule is reset at the end of each period, in the kind chosen below;
    off, none is, the schedule stays stored and applies again when switched
    on, starting with the period then running (nothing is made up).
  - "Reset every N days / weeks / months / quarters / years" (N 1 to 120): the
    periods follow fixed calendar dates, not the day of saving: every 2 months
    is January–February, March–April, ..., quarters start in January, April,
    July and October, every 2 years in even years; days and weeks count from
    fixed dates since 1970 (weeks from Monday 5 January 1970). Each period
    ends and the next one begins at the reset time.
  - "Start day of the month" (1 to 28, only for months and quarters): e.g.
    the 15th, each month then runs from the 15th to the 14th of the next one;
    for quarters it is the day in the quarter's first month. Weeks have a
    "Weekday" instead (Monday by default), years a "Start day of the year"
    (day and month, e.g. 1 July), days none.
  - "What to reset?": the three kinds of the manual reset above, each
    explained below the field with what it deletes and what stays ("Player
    statistics only", "All statistics", "Everything, players too"). It cannot
    be undone; games, servers, definitions and settings always stay, and the
    best of the period go into the hall of fame first.

  Below the list of following rankings the card names the reset time
  (`features.scheduled_resets.time` in the collector's config.yaml, default
  00:00, in its time zone) and the console command.
- **Edit the hall of fame** (right `resets`, `/admin/rankings/<code>/hall-of-fame`,
  "Hall of fame" in the menu of a ranking with servers and "Edit entries" on
  the card, both also before the first reset, when the page says that the
  first entries come with it; "View hall of fame" there and on the card is
  greyed out until then, with the reason as a tooltip; needs collector
  migration 16): every stored
  entry per period (place stored, place on the podium, name then and now,
  points, kills, removed / hidden / reserve). "Remove" (asks once more) takes
  one entry out, "Remove whole period" all of a period; both can be brought
  back. The players below move up: with five stored, removing the second puts
  the third on place 2, the fourth on place 3; with fewer entries (or periods
  stored by collector 0.19 with three) the places stay empty. A player hidden
  in the admin is left out the same way. Stars are counted from the podiums.
  Only the column `removed` is written; the admin database user may update
  nothing else in `hlstats_gamewe_hall_of_fame`.
- **Bots** (right `rankings.edit`, on the ranking's overview `/admin/rankings/<code>`):
  three switches per ranking, all on by default. "Bots in the ranking": bots
  are ranked like players (they can be number 1, win awards, have profile
  pages); off, they stay out of the ranking and the awards, their names are
  not linked and their profiles answer 404 (the live view and the server
  pages still show them). Switching also hides or shows the ranking's
  existing bots at once (`hideranking` 0 ↔ 1; banned bots stay hidden).
  "Points for bot kills": off, kills with bots (either side) still count as
  kills, deaths and for the kill-based ranks, but change nobody's points;
  with "Bot kills for the career rank" on, their headshots and kill streaks
  still show in the event lists, without points and outside the awards;
  the help page then says so for that ranking. "Bot kills count as kills":
  off, a kill of a bot is stored (events, weapons, maps) but not added to
  the player's kills and headshots, so it raises neither the kill ranking,
  K/D nor the career rank. Stored in `hlstats_Options`
  (`gamewe_rank_bots_<code>`, `gamewe_bot_points_<code>`,
  `gamewe_bot_kills_<code>`, read by the
  collector within a minute; the global "Rank bots" setting of web 0.25 and
  older is gone, collector migration 15 copies its value to every ranking).
  From the console: `gamewe game set CODE -rank-bots=true|false
  -bot-points=true|false -bot-kills=true|false`.
- **Players** (`/admin/players`): every player of every ranking, also the
  inactive ones the collector moved to `hlstats_PlayersInactive` (marked
  "Inactive"; a player in both tables after a crash counts once), so the
  list has as many players as the overview counts with bots. The state
  buttons show their counts for the chosen ranking and search: Visible,
  Hidden (by an admin, a bot, or by the player), Banned (`hideranking = 2`:
  a running ban the collector recorded from SourceBans or a VAC ban the VAC
  block kicked, or set by an admin; a VAC ban on record alone hides
  nobody) and Inactive. A change (hide, points, clan) is written to the row
  in both tables; for an inactive player the admin database user needs
  UPDATE on `hlstats_PlayersInactive` (`skill`, `hideranking`, `clan`),
  which the collector's grants do not give yet: without it the form says
  so and the player can be changed after their next connect. The overview's "hidden or banned" counts inactive players
  too.
  **Delete player data** on a player's page (right `players.erase`, for erasure requests)
  queues a job for the collector, which pauses the ranking's servers and deletes
  the player with names, Steam IDs, statistics, events, chat, connection data,
  bans and hall of fame entries; the job list shows the deleted rows. Events
  shared with another player (a kill) go too, that player's totals stay. If the
  person plays again, they are recorded as a new player. A player belongs to
  one ranking: whoever plays in three rankings has three players
  there and needs three requests, one on each player's page.
  On the collector host `gamewe delete-player GAME PLAYER-ID` does the same.
- **IP addresses** (`/admin/ips`): all stored connect addresses, for admins
  only, searchable by an IP or its start (`84.12.`), a Steam ID in any form
  (`STEAM_0:1:23`, `STEAM_1:1:23`, `1:23`, `[U:1:47]`, a SteamID64, also in
  lower case), part of a player name or host name, or a ranking (its name or
  code; inactive players count with their ranking too).
- **Chat** (`/admin/chat`): all stored chat messages, for admins only,
  searchable by text of the message, a player name, a Steam ID in any form
  or a server (its name, public address or IP:port).
- **Rankings and servers** show their game (Counter-Strike: Source, Counter-
  Strike: Condition Zero, Day of Defeat: Source ...). A server can only be moved into a ranking of the same
  game; rankings without a known game are not checked. The game tag has
  the colour of its engine (GoldSrc, Source, Source 2). The form of a
  Counter-Strike 2 server shows its `server.cfg` lines (`log on`,
  `logaddress_delall_http`,
  `logaddress_add_http "http://<collector IP>:41338/<log token>"`).
  The **log token** is this server's own, 16 to 64 letters, digits, `-` or
  `_`, write-only like the secret, and needed for its logs: the token picks
  the server, the logs must come from the server's IP (new servers and tokens
  within about a minute). Two servers cannot have the same token (the form
  says the field is invalid). **Generate token** fills the field with a
  random one and shows it, **Copy** puts it on the clipboard for
  `server.cfg`; after saving the field's eye button shows it again. With an RCON password the collector registers the URL itself
  (`logaddress_delall_http` removes old ones). It is not `sv_logsecret`. The
  old URL with the game port (`/<game port>`, collector 1.10 and older) is no
  longer accepted. The form also says that CS2 needs `-usercon`; 404 in the
  collector's log means a wrong path or token, the old URL, or no CS2 server
  with this token at the sender's IP.

## Health and monitoring

`GET /healthz` answers `{"status":"ok"}` when the database is reachable,
otherwise 503. Health endpoints after GitLab's:

| URL | Answer |
|-----|--------|
| `/-/health` | `gameWE OK` (the app answers; no database check) |
| `/-/liveness` | `{"status":"ok"}` (the process is alive) |
| `/-/readiness` | `{"status":"ok","checks":{"database":{"status":"ok"}}}`, 503 when the database does not answer within 3 s |
| `/-/metrics` | Prometheus text: version, process memory and uptime, database up and latency, servers, players online and ranked players per visible ranking |

`/-/metrics` is off (404) until a token of at least 16 characters is set,
in the admin settings (Monitoring → "Token for /-/metrics"; before that
`GAMEWE_METRICS_TOKEN`, which is still read while no token is stored).
Prometheus sends it as `Authorization: Bearer <token>`:

```yaml
scrape_configs:
  - job_name: gamewe-web
    metrics_path: /-/metrics
    authorization: { credentials: "<token>" }
    static_configs: [{ targets: ["stats.example.org"] }]
```
