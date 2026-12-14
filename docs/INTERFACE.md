# gameWE - web: interfaces

The website has three interfaces: it reads the database that the
[gameWE collector](https://github.com/DennisPohlmann/gameWE-collector) fills,
it offers a read-only public JSON API, and an admin API that does what the
admin area does.

## Database

The website reads the HLstatsX/gameME schema on MariaDB/MySQL, PostgreSQL or SQL Server
that the collector creates (`schema/` in the collector repository). What the
collector writes into which table is in the collector's
[DB-SEMANTICS.md](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/DB-SEMANTICS.md).
The website uses two database users: `gamewe_web` (`DB_USER`, SELECT only, for
the public pages) and `gamewe_web_admin` (`DB_ADMIN_USER`, for the admin
area); their rights are in [INSTALLATION.md](INSTALLATION.md#13-database-users).
Some values the collector does not store are computed by the website, see
[USAGE.md](USAGE.md#what-the-data-depends-on).

## Public API

With the API turned off in Admin → Settings → API, the whole API (public and admin, and the
documentation) answers `404` `{"error":"api_disabled"}`, see
[CONFIG.md](CONFIG.md#turning-the-api-off).

By default the public API needs an API token with the scope read
(`Authorization: Bearer gwe_...`, otherwise `401`); an admin can open it to
everyone, see [CONFIG.md](CONFIG.md#public-api-without-a-token). The
documentation (`/api`, `/api/openapi.json`) is always readable.

Read-only JSON under `/api/v1`, with `Access-Control-Allow-Origin: *`. Each
IP address may make 120 requests a minute (then `429` with `Retry-After`);
answers may be cached for 30 seconds. It shows only what the website shows
to everyone: hidden players, bots without a profile and hidden rankings
(with their servers) are left out or answer `404`. Players banned in the
ranking are shown where the website shows them: on the bans list and their
profile (with `banned` and `bans`), not in the other lists. The API never returns chat, IP addresses, Steam IDs, RCON passwords, log
secrets or other admin data; the TeamSpeak password only when the admin allows
showing it.
Parts of the site an admin turned off (live map, player map, events, hall of
fame, TeamSpeak) answer `404` there too. The three banners
(`/players/<id>/banner`, `/rankings/<game>/servers/<id>/banner`,
`/voice/teamspeak/banner`) answer `image/png` (errors as JSON) and are the
same pictures as the `/banner/...png` addresses below.

**Lists** are paged the same way everywhere: `limit` (1-100, default 25) and
`page` (from 1) or `offset` (not both). The answer is
`{"data": [...], "pagination": {...}, "links": {...}}`; `pagination` has
`page`, `limit`, `offset`, `total` and `totalPages`, `links` has `self`,
`first`, `prev`, `next` and `last` (`null` at the ends). Lists with `sort`
take one of their documented fields and `order=asc|desc`. An invalid
parameter (`limit=0`, `limit=101`, `limit=abc`, an unknown `sort`, a bad
country code, ...) gives `400` with a message that names it; unknown
parameters are ignored. Equal values keep the order of their IDs, so pages
do not overlap.

The values match the website's tables one to one and are computed by the
same code: points are `points` (and `avgPoints`, `totalPoints`,
`pointsChange`; the older names `skill`, `avgSkill` and `skillChange` carry
the same values and stay as deprecated aliases), `kpd` is kills per death
(the kills without deaths), `hpk`, `accuracy` and the shares (`killShare`,
`timeShare`, ...) are fractions with four decimals, `activity` uses the
site's activity setting. Player lists give `position` (the row number, the
website's # column) and `rank` (the place in the whole ranking). The order
of the ranking is the same everywhere (website, banner, API, collector hall
of fame): most points, then most kills, then fewest deaths, then the lower
player id (the older player); places run on, no two players share one. A
player without a kill and without a death has no place (`rank` null, in the
list by points after all others) and is not counted in `rankedPlayers`;
`sort=points` works wherever `sort=skill` does.

| URL | Content |
|-----|---------|
| `/api` | documentation page (Scalar) with code examples in curl, PHP, Python and JavaScript |
| `/api/openapi.json` | OpenAPI 3.1 description of `/api/v1`; `info.version` is the API's version (`1`), not the gameWE version |
| `/api/v1` | list of the endpoints and the link to the documentation |
| `/api/v1/rankings` | all rankings with servers, players online (`players`, bots included, and `bots`), best player and clan |
| `/api/v1/rankings/<game>?limit=10&offset=0` | one ranking: totals and the best players by points (limit 1-100, offset 0-1000000; anything else `400`) |
| `/api/v1/rankings/<game>/players` | the ranking as a paged list; filters `country`, `state`, `city`, `clan`, `q` (name); `sort` by points, name, activity, time, kills, career rank (`career`, by kills), deaths, K:D, headshots, HS/kill, accuracy or first seen; `view=inactive`: the inactive players (no place, `rank` null) |
| `/api/v1/rankings/<game>/stats?days=30` | totals and activity per day (players, kills, headshots) |
| `/api/v1/rankings/<game>/countries` | country ranking (players, points, kills summed per country), by total points by default (`?sort=players` for the number of players) |
| `/api/v1/rankings/<game>/countries/<code>` | one country with its place in the country ranking by total points |
| `/api/v1/rankings/<game>/states?country=de` | state ranking (GeoIP subdivision: German Bundesland, US state, ...), optionally of one country, by total points by default; states are counted per country |
| `/api/v1/rankings/<game>/cities?country=de` | city ranking, optionally of one country, by total points by default |
| `/api/v1/rankings/<game>/clans` | clan ranking (clans with at least two ranked members); `view=inactive`: the inactive clans |
| `/api/v1/rankings/<game>/clans/<id>` | one clan, where its members come from, whether it is inactive |
| `/api/v1/rankings/<game>/clans/<id>/members` | its ranked members (`view=inactive`: the inactive ones) |
| `/api/v1/rankings/<game>/clans/<id>/history?days=30` | the members' days added up (1-90 days) |
| `/api/v1/rankings/<game>/clans/<id>/radar` | the clan page's radar: the members' last 14 days against the average |
| `/api/v1/rankings/<game>/clans/<id>/weapons` | the members' weapons with hitboxes |
| `/api/v1/rankings/<game>/clans/<id>/maps` | the members' 15 maps with the most kills |
| `/api/v1/rankings/<game>/clans/<id>/map` | the clan map: members at their GeoIP city point (404 while the player map is off) |
| `/api/v1/rankings/<game>/clans/<id>/events` | latest events of the members (404 while the player event boxes are off) |
| `/api/v1/rankings/<game>/weapons` | weapons with modifier, kills and headshots and their share of all, HS/kill |
| `/api/v1/rankings/<game>/weapons/<code>` | one weapon |
| `/api/v1/rankings/<game>/weapons/<code>/players` | best players with that weapon |
| `/api/v1/rankings/<game>/maps` | maps with times played, time, rounds, kills and headshots (each with its share of all maps) and CT/T round wins |
| `/api/v1/rankings/<game>/maps/<id>` | one map as on its page: play time, CT/T win ratio, kills per minute, accuracy, kills of hidden players |
| `/api/v1/rankings/<game>/maps/<id>/heatmap` | kill and death positions of the map page (game units; `level=upper\|lower` on Counter-Strike 2 maps with two levels) |
| `/api/v1/rankings/<game>/maps/<id>/players` | the players with a kill on that map, all time, with place in the ranking and GunGame wins (`?days=1..90`: only the last days) |
| `/api/v1/rankings/<game>/awards` | daily awards: yesterday's winners and today's leaders, or `?day=YYYY-MM-DD` (last 365 days) |
| `/api/v1/rankings/<game>/ribbons` | ribbons: holders per award and class, most decorated players |
| `/api/v1/rankings/<game>/ranks` | ranks (kill thresholds) with the number of players in each |
| `/api/v1/rankings/<game>/ranks/<index>/players` | the players of one rank with progress to the next rank, points, time and activity |
| `/api/v1/rankings/<game>/actions` | actions (bomb planted, ...) by count, with points bonus and share |
| `/api/v1/rankings/<game>/actions/<id>` | one action with its best players (count, points) |
| `/api/v1/rankings/<game>/teams` | teams and roles with time, kills and deaths and their share of the table |
| `/api/v1/rankings/<game>/servers` | servers of a ranking (`players` online with bots, `bots` among them; `version`, `os` (`linux`, `windows`, `mac`) and `vac` (true / false), each null while unknown) with the players online (name, team, points, kills; bots without an id) |
| `/api/v1/rankings/<game>/servers/<id>` | one server of that ranking (also suicides, CT/T wins, bombs planted and defused), with the players online (a hidden player with `id: null`, like a bot; HS/kill, accuracy, ping, points and their change, place) |
| `/api/v1/rankings/<game>/servers/<id>/load?hours=24` | players on that server per 10 minutes (1-168 hours), with the uptime in seconds |
| `/api/v1/rankings/<game>/servers/<id>/banner` | the server banner as PNG (`?style=<template>`, `?size=`, `?layout=`, `?bg=`, `?lang=`; an unknown value is `400`) |
| `/api/v1/rankings/<game>/load?hours=24` | the load of all servers of the ranking in one answer |
| `/api/v1/rankings/<game>/activity?days=14` | players online, servers with players, kills and headshots per 15 minutes (`days` 1, 7, 14 or 30) |
| `/api/v1/rankings/<game>/map/live` | the live map: players online and the servers at their GeoIP city point (404 while the live map is off) |
| `/api/v1/rankings/<game>/map/players` | the player map of the players page (`show=top\|all`, `country`, `state`, `city`; 404 while the player map is off) |
| `/api/v1/rankings/<game>/events` | the events page: `period=1h\|24h\|7d`, `type`, `order`, paged, at most 5000 (404 while the events page is off) |
| `/api/v1/rankings/<game>/events/stats` | the events page's chart and share table |
| `/api/v1/rankings/<game>/hall-of-fame` | the hall of fame periods with their podium (404 while the ranking shows none) |
| `/api/v1/rankings/<game>/hall-of-fame/stars` | the hall of fame's star table |
| `/api/v1/rankings/<game>/misc` | the misc page: player countries, weekdays, connect methods, connects per day |
| `/api/v1/servers` | all servers |
| `/api/v1/stats?days=30` | totals over all rankings, the start page's general statistics and the activity per day (with the clans active that day) |
| `/api/v1/activity?days=30` | the start page's load chart and card lines: players online, servers with players, kills and headshots per 15 minutes |
| `/api/v1/search/players?q=<text>` | the search over all rankings (`in=names\|steamid`, `game`; a name at least 3 characters); at most 100 hits, active and inactive players (`hlstats_PlayersInactive`), hidden and banned players are not found |
| `/api/v1/search/clans?q=<text>` | clan search by tag or name |
| `/api/v1/points` | the help page's point rules and the bot settings per ranking |
| `/api/v1/voice` | the voice server box (TeamSpeak, Ventrilo or Discord) |
| `/api/v1/voice/teamspeak` | the TeamSpeak page: server info, channel tree, people online (names only while shown); `passwordProtected`, and `password` only while "Allow showing the TeamSpeak password" is on (404 unless TeamSpeak is the voice server) |
| `/api/v1/voice/teamspeak/banner` | the TeamSpeak banner as PNG (`?style=<template>`, `?size=`, `?layout=`, `?bg=`, `?lang=`; an unknown value is `400`) |
| `/api/v1/banners/styles` | the styles (design templates) the banners take |
| `/api/v1/players/<id>` | the values of a player's profile: place (`rank`, null for a hidden, banned or inactive player and for one without a kill and a death), points, last change and today's change (`pointsToday`, null without play today), kills, K:D, HS/kill, kills per minute, assists, accuracy, shots per kill, rounds, win ratio, survived, connections, ping, location, career rank, favourite weapon, hall of fame stars, `banned` and the running `bans` (source, reason, date, length, end) |
| `/api/v1/rankings/<game>/bans` | the bans page: every banned player with the running bans (server logs; SourceBans and VAC/game bans from Steam as the collector stores them in `hlstats_Bans`), newest first, paged; `?view=inactive` the "Inactive players" tab |
| `/api/v1/players/<id>/weapons` | the player's weapons with K:D, accuracy, damage per hit, shots per kill and hits per body zone |
| `/api/v1/players/<id>/hitboxes` | hits per body zone over all weapons (`neck` only from Counter-Strike 2, else 0) |
| `/api/v1/players/<id>/maps` | kills and deaths per map |
| `/api/v1/players/<id>/teams` | how often the player joined each team |
| `/api/v1/players/<id>/actions` | the player's actions with count and points |
| `/api/v1/players/<id>/opponents` | the ten favourite victims and the ten worst killers |
| `/api/v1/players/<id>/kills` | kill statistics: opponents killed at least five times with kills, deaths and their place |
| `/api/v1/players/<id>/names` | the names the player used |
| `/api/v1/players/<id>/history` | points and their change, kills, accuracy and time per day, newest first (`sort` as the sessions table) |
| `/api/v1/players/<id>/awards` | daily awards won (`sort=date\|award`) |
| `/api/v1/players/<id>/events` | the player's events page (`type`, `order`), at most 10000 deep |
| `/api/v1/players/<id>/radar` | the profile's radar: last 14 days against the average |
| `/api/v1/players/<id>/banner` | the player banner as PNG (`?style=<template>`, `?size=`, `?layout=`, `?bg=`, `?lang=`; an unknown value is `400`) |
| `/api/v1/players/<id>/ribbons` | rank by kills and ribbons per award |

Unknown rankings, servers, players and other ids, and unknown paths under
`/api/v1`, give `404` with `{"error":"not found"}`; for `/api/v1/players/<id>/...` also hidden
players, players of hidden rankings and bots of rankings whose "Bots in the ranking" is off
(a player banned in the ranking keeps them, as the profile; the player banner stays `404`).

The OpenAPI description is written in `src/lib/openapi.ts` (one entry per
route, with schema and a made-up example answer); `/api/v1` lists the same
entries. Its examples and the "try it" requests on `/api` use the site's
first ranking (the first public ranking with servers or players in the
order of the ranking list, else the first public one, else `css`), read
when the description is requested. `npm run build` fails when a route under `src/app/api/v1` has no
entry there, so new endpoints have to be documented.

## Admin API

JSON under `/api/v1/admin/...` for scripts and programs: everything the admin
area does (rankings with their bots, VAC block and reset schedule, servers
and their ranking, players, clans, weapons, actions, teams, roles, awards,
ranks, users, settings, the privacy page, ranking resets and jobs, chat and
IP addresses). Documented with the public API on `/api` (tags *Admin: ...*,
with request and answer schemas) and in `/api/openapi.json`; the operations
are listed once in `src/lib/openapi-admin.ts`, and the router
(`src/lib/admin-api.ts`) serves exactly those.

- **Token:** an admin creates it under Admin → My account → API tokens:
  name, expiry (never, 7, 30, 90 or 365 days), confirmed with the password
  and, with TOTP, the current code. The token (`gwe_` and 43 characters) is
  shown once; only an HMAC-SHA-256 of it under a key from `ADMIN_SECRET` is
  stored, in `hlstats_Options` (`gamewe_apitoken_<hash>`, never listed or
  written as a raw option; no new table). The list shows name, the first
  characters, created, last used (updated at most every 5 minutes) and
  expiry. Up to 20 tokens per admin. Revoking works at once; a new
  `ADMIN_SECRET` makes all tokens unusable.
- **Scopes:** chosen when the token is made, shown in the list, at least
  one of `read` (`GET`) and `write` (`POST`, `PUT`, `PATCH`, `DELETE`), plus
  optionally `mcp` (the MCP server below, with the tools of the other two). A
  request outside the token's scopes gets `403 insufficient_scope`, checked
  before the admin level; the level stays the limit. Tokens made before
  scopes existed have `read` and `write`, no `mcp`. `GET /admin/me` returns
  the scopes.
- **MCP server:** `POST /api/v1/admin/mcp` speaks the Model Context
  Protocol (Streamable HTTP, stateless: one JSON-RPC message per request,
  the answer as JSON, no sessions and no event stream, so `GET` gets `405`;
  protocol versions 2025-11-25, 2025-06-18 and 2025-03-26) for AI clients.
  Only tokens with `mcp`; authentication, rate limit and errors are those
  of the admin API. Admin → Settings → API can turn the MCP server off on
  its own: it then answers `404` `{"error":"mcp_disabled"}` and the rest of
  the API keeps working (see
  [CONFIG.md](CONFIG.md#turning-the-api-off)). The tools are the operations of the admin API, one per
  operation with its `operationId` as name, its parameters as arguments and
  its JSON body as `body`: the `GET` operations with `read`, the others with
  `write`, each up to the token's admin level (`tools/list` shows only
  those). A call runs the same code and returns the same JSON as text
  (`isError` with the API's `{ error, message }`). **A changing tool never
  acts on its first call:** it answers `confirmationRequired` with the
  operation, its arguments and a `confirmation` code, valid 5 minutes for
  exactly this token, tool and arguments (an HMAC under `ADMIN_SECRET`);
  only the same call again with that code makes the change. A code works
  once: used again it gets `isError` with `confirmation_used` (the server
  keeps used codes in memory until they expire). Changing tools are marked
  `destructiveHint`, so clients ask before each call as well. A request with
  an `Origin` header gets `403 forbidden_origin`: MCP clients are programs,
  and no web page may reach the server (also not through DNS rebinding).
  A message that is no valid JSON-RPC request (e.g. `"id": null`, code
  `-32600`) or no JSON (`-32700`) gets HTTP `400`, other JSON-RPC errors
  `200`. Every MCP request is logged as one JSON line, reads too:
  `{"time":"2026-11-17T16:00:00.000Z","event":"gameWE admin MCP","admin":"<admin>","token":"<name>","prefix":"gwe_AbCdEfGh","ip":"203.0.113.7","protocol":"2025-11-25","method":"tools/call","id":7,"tool":"adminUpdateServer","operation":"PATCH /api/v1/admin/servers/3","confirmation":"ok","result":200,"isError":false,"status":200}`
  (`client` with name and version on `initialize`, `confirmation` `asked`,
  `invalid`, `used` or `ok`, `rpcError` with the JSON-RPC code). Tokens
  with `mcp` always expire (7 to 365 days); older ones without expiry keep
  working and are marked in the list. Example client configuration:
  `{"type": "http", "url": "https://stats.example.org/api/v1/admin/mcp",
  "headers": {"Authorization": "Bearer gwe_..."}}`.
- **Authentication:** only `Authorization: Bearer gwe_...`. Cookies and
  query parameters are never read, so there is no CSRF; answers have
  `Cache-Control: no-store` and no CORS header. A missing, wrong, expired or
  revoked token, or one whose admin was deleted or is below level 80, gets
  `401` without details and is logged (`gameWE: admin API authentication
  failed from <address> for MCP (token gwe_AbCdEfGh)`, never the whole
  token); 20 failed authentications from one address in 15 minutes block it
  for 15 minutes (`429`), and every address and every token may make 300
  requests a minute.
- **Rights:** the token acts as its admin with their level and rights,
  re-read on every request: level 100 may do everything, level 80 only
  what its rights allow (`rankings.view`, `servers.edit`, `resets`, ...;
  see USAGE.md, Admin rights), as in the admin area; otherwise `403
  forbidden`. The MCP server lists only the tools the rights allow. Admins
  and their rights (`permissions` and `role` of the users operations, the
  admin roles under `/admin/admin-roles`) are managed by
  level 100 only. Every change is logged
  (`gameWE: admin API PATCH /admin/servers/3 -> 200 by <admin> via token "<name>"`).
- **Never with a token** (`403 self_security_forbidden`): the password,
  level, TOTP and deletion of the token's own account (also under another
  spelling of the user name the database takes for the same, e.g. other
  case or trailing spaces), and creating, listing or revoking tokens (there
  is no API for that). Other admins can be created (with a first
  password), changed (level) and deleted as in the admin area; the password
  of an existing admin is never set (`403 password_own_only`): each admin
  changes only their own, on My account.
- **Bodies** are JSON (`Content-Type: application/json`, at most 64 KB);
  unknown, read-only or wrongly typed fields and unknown query parameters
  give `400` naming the field. `PATCH` changes only the fields sent. The
  checks and writes are the same functions as the admin pages
  (`src/lib/admin-ops.ts`), with the admin database user. Destructive
  operations need `"confirm": true` (ranking reset, deleting a player's data,
  switching on a reset schedule, removing hall of fame entries). Errors are
  `{"error": "<code>", "message": "...", "field"?: "..."}`.

```bash
curl -H "Authorization: Bearer $GAMEWE_TOKEN" https://stats.example.org/api/v1/admin/me
curl -X PATCH -H "Authorization: Bearer $GAMEWE_TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Example Server #1","display_id":2}' https://stats.example.org/api/v1/admin/servers/1
```

## Banner pictures

PNG pictures for forums and other sites, under the base path like every
page (with `BASE_PATH=/stats`: `/stats/banner/...`). `<game>` is the ranking
code (e.g. `css1`); `-<template>` before `.png` picks a design template's
colours. A language folder right before the file gives the texts in that
language (`/banner/<game>/player/de/12.png`, `/sig/de/12.png`,
`/banner/de/teamspeak.png`; the codes of the site's languages, Chinese,
Japanese, Korean and Arabic get English texts); without one they are English. `?layout=` picks the layout
(`a` clear, the default, `b` card, `c` badge, the player banner also `d`
with the points of the last 30 days, and `e` side strip, the card with an
accent strip on the left whose label runs from top to bottom; the server
banner also `f` map image, layout `a` with the map's thumbnail instead of
the players graph, same pictures as below, else a "no map image" box) and `?bg=` a background pattern
(`plain`, the default, `dots`, `grid`, `stripes`, `carbon`, `glow`).
`?size=` picks the size: `normal` (the default, the layouts above: player
400x100, server and TeamSpeak 560x95), `small` (350x20, two lines) or `tall`
(160x400, upright); `small` and `tall` have one design for all three
banners; `tall` also takes `?layout=e`: the name from top to bottom in a
strip on the left, beside it labelled sections (status, the big number,
the values; the server banner also the map with its thumbnail from
`/var/lib/gamewe/web/map-images` or the built-in one (CS 1.6, CS:S, CS:CZ, CS:GO, CS2, DoD, DoD:S, FoF, HL2DM, L4D, L4D2, NMRiH, TF2 and ZPS stock maps), else a "no map image" box, the players of the last 24 hours and the 5 best players
of the ranking). Unknown values give the defaults. The same
address with `.html` instead of `.png` (`/banner/<game>/player/12-dark.html`,
`/banner/de/teamspeak.html`) is the banner as a web page for an
`<iframe>` (real text that can be selected and copied, the name links to
the profile, server or `/voice` page, reloads itself; `?size=`, `?layout=` and `?bg=` apply, without
`?size=` it is the tall one, 160x400), which any site may frame. The codes on the profile, server, Misc
and `/voice` pages use these URLs, in the page's language.

| URL | Content |
|-----|---------|
| `/banner/<game>/player/<playerId>.png` | player banner (forum signature), 400x100, cached 15 minutes |
| `/banner/<game>/server/<serverId>.png` | server banner, 560x95, cached 5 minutes |
| `/banner/teamspeak.png` | TeamSpeak banner, 560x95, live ServerQuery data (no history), cached 1 minute; offline banner when the query fails |
| `/banner/<game>/player/<lang>/<playerId>.png`, `/banner/<game>/server/<lang>/<serverId>.png`, `/banner/<lang>/teamspeak.png` | the same in a language |
| `/sig/<playerId>.png`, `/sig/<lang>/<playerId>.png`, `/banner/<serverId>.png` | old URLs, aliases of the two above (same picture, no redirect) |

A player or server that does not belong to `<game>`, a hidden ranking and a
bot of a ranking whose "Bots in the ranking" is off give `404`, and so do players hidden from the
ranking or banned (as their profile). The TeamSpeak
banner gives `404` unless TeamSpeak is the voice server (Admin → Settings →
Voice server).
