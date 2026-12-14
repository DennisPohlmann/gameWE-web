# gameWE - web: configuration

The environment (`/etc/gamewe/web/web.env` for the tar.gz, the container's
`--env-file`) holds only what the website needs before it can reach the
database or what must not be changeable from the browser: database access,
`ADMIN_SECRET`, `BASE_PATH`, `TZ`, `ACCESS_LOG`,
`ADMIN_COOKIE_SECURE`, `SKIN_PREVIEW` (only for
screenshot runs, see [DEVELOPMENT.md](DEVELOPMENT.md#screenshots-of-the-skins))
and the runtime variables (`PORT`, `HOSTNAME`, `NODE_ENV`). Every variable is listed with a comment in
[`.env.example`](../.env.example), and
[INSTALLATION.md](INSTALLATION.md#2-the-settings-file) has complete examples.
Everything else is set in the admin area (Admin → Settings) and stored in
`hlstats_Options`.

## Contents

1. [Database, time zone and designs](#database-time-zone-and-designs)
2. [Settings that moved into the database](#settings-that-moved-into-the-database)
3. [Header links](#header-links)
4. [Languages](#languages)
5. [Search engines and sharing](#search-engines-and-sharing), [Old HLstatsX links](#old-hlstatsx-links)
6. [Voice server](#voice-server)
7. [Client address and proxies](#client-address-and-proxies), [Access log](#access-log)
8. [Turning the API off](#turning-the-api-off)
9. [Privacy and cookie consent](#privacy-and-cookie-consent)

## Database, time zone and designs

The environment variables are listed in `.env.example`. `TZ` (e.g.
`Europe/Berlin`) sets the time zone of all times on the site and when a day
starts (awards, daily charts); without it the Docker image uses UTC. Set the
collector to the same zone. Your own design templates, map overviews and banner map pictures
come from three fixed folders, in addition to the built-in `templates/` and
`overviews/` (a name in both: yours wins); in the container they are mount
points:

| Folder | Content |
|---|---|
| `/var/lib/gamewe/web/templates` | own design templates, one subfolder each ([templates/README.md](../templates/README.md)); a template's optional `chart.json` sets the colours of its charts (section "Charts" there) |
| `/var/lib/gamewe/web/overviews` | own map overviews: radar pictures with their calibration, which the heatmap of a map draws its dots on ([overviews/README.md](../overviews/README.md)); also where pictures fetched by FastDL go, into the folder of the game, e.g. `overviews/css/` (off by default, then the folder must be writable) |
| `/var/lib/gamewe/web/map-images` | own map pictures for the banners, `<game>/<map>.png`, `.webp` or `.jpg` (e.g. `css/de_dust2.png`); without one the built-in thumbnail (CS 1.6, CS:S, CS:CZ, CS:GO, CS2, DoD, DoD:S, FoF, HL2DM, L4D, L4D2, NMRiH, TF2 and ZPS stock maps) or a "no map image" box ([INSTALLATION.md](INSTALLATION.md#5-own-templates-and-map-pictures)) |

The release archives of
[gameWE-web-content](https://github.com/DennisPohlmann/gameWE-web-content)
unpack straight into them ([INSTALLATION.md](INSTALLATION.md#5-own-templates-and-map-pictures)).
The environment variables `TEMPLATES_DIR` and `OVERVIEWS_DIR` (up to v0.35)
are no longer read; still set, the site logs a warning once after the start
that names the folder to move or mount.

`DB_TYPE` selects the database: `mariadb` (default,
also for MySQL), `postgres` or `mssql` (Microsoft SQL Server 2022 or newer;
also `sqlserver`). `DB_PORT` defaults to 3306, 5432 or 1433 accordingly. All
use the same table and column names; on PostgreSQL they are unquoted, so they
are stored in lower case. On SQL Server the website writes its queries as
T-SQL on the fly (`src/lib/mssql-sql.ts`: `LIMIT` becomes `OFFSET ... FETCH`,
an upsert a `MERGE`); a query of your own on `hlstats_Servers` or
`hlstats_Events_Connects` as `DB_USER` must name its columns (SQL Server also
refuses `COUNT(*)` and `SELECT 1` there, because `DB_USER` may read only some
of their columns).
`DB_TABLE_PREFIX` is the prefix of the table names (default `hlstats`:
`hlstats_Players`; `gw` or `gw_`: `gw_Players`), for a database created
with another prefix (HLstatsX:CE `DB_PREFIX`) or several installations in
one database. It must be the same as `database.table_prefix` of the
collector (a letter, then letters, digits and `_`, at most 16 characters).
The documentation names the tables `hlstats_*`; read your prefix instead. The
admin area sets the site name, default language, browser title format,
header logo, favicon, site URL, banner, header links, activity days and page
size through `hlstats_Options`. Logo and favicon are given as a path (`/images/logo.png`,
relative to the domain) or an http(s) URL, there is no upload; the logo is
scaled to the header's height, a PNG with a transparent background fits
best. The default design is "dark"; the built-in designs are `dark`,
`light`, `orange`, `modern-dark`, `modern-light` and `modern-orange` (a
setting that names a removed one gets its replacement, see
[templates/README.md](../templates/README.md)).

The website uses two database users: `DB_USER` (read-only, for the public
pages) and `DB_ADMIN_USER` (for the admin area). The collector creates both;
the rights and how to create them by hand are in
[INSTALLATION.md](INSTALLATION.md#13-database-users).

On MariaDB the connection uses `utf8mb4`; a PostgreSQL database should be
created with `ENCODING 'UTF8'`. On SQL Server the text columns are
`nvarchar` (Unicode); the collector's init script creates the database with
a case-insensitive collation. With `DB_TLS=off` the SQL Server connection
encrypts only the login (the certificate is not checked then); use
`required` for a database on another host.

TLS to the database is off by default (`DB_TLS=off`, `disable` works too).
With `DB_TLS=required` the server certificate is verified (CA file in
`DB_TLS_CA` for a private CA) and the connection never falls back to
plaintext; `skip-verify` encrypts without checking the certificate.

## Settings that moved into the database

These settings were environment variables in older versions. They are now
set in the admin area and stored in `hlstats_Options`; each is read from the
database first, then from its old variable (so an existing `web.env` keeps
working), then the default. An invalid value counts as not set. While a
field's value still comes from the environment, the settings page says so;
saving the page writes it into the database, after which the variable can be
removed from `web.env`.

| Admin → Settings | `hlstats_Options` key | Old variable | Default | Values |
|---|---|---|---|---|
| General → Site title | `sitename` | `SITE_NAME` | `gameWE` | text |
| General → Default language | `gamewe_default_lang` | `DEFAULT_LANG` | `de` | a language code from [Languages](#languages) |
| General → Days until 0 % activity | `MinActivity` | `ACTIVITY_DAYS` | `28` | 1-3650 |
| General → Rows per page | `gamewe_page_size` | `PAGE_SIZE` | `50` | `10`, `25`, `50`, `100` or `250` (other values use the next lower step) |
| Steam → Fetch Steam profiles | `gamewe_steam_profiles` | `STEAM_PROFILES` (`on`/`off`) | on | `1` / `0` |
| Steam → Steam Web API key | `gamewe_steam_api_key` | `STEAM_API_KEY` | - | 32 hex characters |
| Monitoring → Token for /-/metrics | `gamewe_metrics_token` | `GAMEWE_METRICS_TOKEN` | - | at least 16 characters |
| API → Turn the API on | `gamewe_api_enabled` | `API_ENABLED` (`on`/`off`) | on | `1` / `0` |
| API → Public API without a token | `gamewe_api_open` | - | off | `1` / `0` |
| API → Turn the MCP server on | `gamewe_mcp_enabled` | - | on | `1` / `0` |

The Steam Web API key (https://steamcommunity.com/dev/apikey) and the
metrics token are write-only: the form shows only whether they are set (also
when set in the environment), an empty field keeps them and "clear" removes
the stored value. Only admins with level 100 can change the Steam key. They
are never sent to the browser or listed under the raw options. They and the
TeamSpeak passwords are stored in `hlstats_gamewe_secrets`, not in
`hlstats_Options`: the read-only database user cannot read that table, the site
reads it with `DB_ADMIN_USER`. Without an admin user only the environment
counts. The table comes with the collector's migration 25; update the website
together with the collector, an older website no longer finds these values.

`FASTDL_ALLOW_PRIVATE=1` lets the FastDL download reach private addresses, for
a FastDL in your own network; see "Fetching maps by FastDL" in
[overviews/README.md](../overviews/README.md).

`ADMIN_COOKIE_SECURE` stays in the environment on purpose: a wrong cookie
setting set from the browser could lock every admin out.
`SOURCEBANS_ALLOW_PRIVATE` is gone: the website no longer reads the
SourceBans list (the collector does, see its `features.sourcebans.allow_private`);
the variable is ignored.

## Header links

Admin → Settings → Header & links shows all tabs at the top of the site as one
numbered list in the order the header uses. Move an entry with its arrows or
drag it by its handle; the order is saved with the settings. On phones
(700 px wide and less) the tabs sit behind a "Menu" button on the right of the
header and open as a list in the same order; the page being shown is marked,
and a tap outside, Esc or a link closes the list.

- **Home**: name and address can be changed; both are optional (empty name:
  the translated "Home", empty address: the start page of the statistics).
- **Search, Help, Licenses, Privacy**: built in, can only be moved. Privacy
  (`/privacy`) came later: a stored order without it gets it right after
  Licenses.
- **SourceBans**: listed only while an address is set under Settings → Bans,
  can only be moved. It is left out of the header when an own link already
  points to that address or is called "SourceBans".
- **Own links** (up to 6): name and address; `https://…` (or just
  `www.example.org`) opens in a new tab, a path such as `/forum` in the same
  tab. "Add own link" puts a new one at the end, ✕ removes it on saving.

Stored in `hlstats_Options`: `gamewe_header_order` (comma-separated ids
`home`, `search`, `help`, `licenses`, `privacy`, `sourcebans`, `link1` … `link6`),
`gamewe_header_home` (`Name|URL`, both parts optional) and `gamewe_link_1` …
`gamewe_link_6` (`Name|URL`). Without `gamewe_header_order`, as on older
installations, the order is Home, Search, Help, Licenses, Privacy, SourceBans, then
the own links by number; ids missing from a stored order are added in that
order, unknown ones are ignored. Existing links keep their number and data.

Every section of the settings page has its own Save button. All of them save
the whole page, so changes in other sections are never lost; the page then
returns to the section whose button was pressed.

## Languages

The site comes in 25 languages: en, de, ru, es, fr, pt, pt-br, nl, da, pl,
sr, zh-tw, zh-cn, ja, ko, ar, tr, it, uk, cs and sv, plus the German dialects
bar (Bavarian), gsw (Swiss German), swg (Swabian) and nds (Low German). The texts are in
`src/translations/` (see its README); missing texts fall back to English, in
the dialects to German. The dialects' privacy and license pages and their
admin area are in German. Arabic turns the pages right to left; names from the game
(players, clans, servers, maps, weapons, chat) keep their own direction and show
exactly as typed. Visitors pick a language with the flags
in the footer; without a choice the browser's language is used, then the
default language (Admin → Settings → General, before that `DEFAULT_LANG`).
The admin area has the same languages (the user menu top right switches
it, the same `gamewe_lang` cookie as the footer flags).

## Search engines and sharing

Admin → Settings → Search engines sets the description, keywords, preview
picture (Open Graph / X), the X account and whether search engines may index
the site. `/robots.txt` and `/sitemap.xml` are served under the base path
(e.g. `/new/robots.txt`); search engines read `robots.txt` only at the root of
the host, so with a base path either point the root's `robots.txt` at the
sitemap (`Sitemap: https://example.org/new/sitemap.xml`) or proxy it. Every
page has a share button with plain share links (no third-party scripts).

Every page names its address as `<link rel="canonical">`: the path, plus
only the query parameters that choose what the page shows (`page` from 2,
`view`, `tab`, `type`, `award`, `rank`, `class`, `date`, `month`, `period`,
`valuecountry`, `valuestate`, `valuecity`). Sorting, rows per page, search
words and display toggles are left out, so search engines see one page and
not one per sort order (`src/lib/canonical.ts`). The sitemap lists only these
addresses: the rankings with servers or players, their sections (hall of fame,
events and chat when switched on), their servers, their maps and their best 200 players.
The language comes from the visitor (flag menu, else the browser), not from
the address, so there are no `hreflang` alternatives: every page has one
address in all languages.

### Old HLstatsX links

Links of an HLstatsX:CE site (forums, bookmarks, search engines) keep
working: `hlstats.php?mode=…` (and `index.php`), the in-game pages
`ingame.php?mode=…`, the forum signatures `sig.php?player_id=N` and the
server banners `status.php?server_id=N` answer a 301 to the page or picture
here, also below an old folder (`/hlstats/hlstats.php`). The modes and
parameters are those of HLstatsX:CE's `web/hlstats.php`, `web/ingame.php`
and `web/pages/*.php`. Players, clans and servers keep their number, so
`mode=playerinfo&player=12` lands on that player's profile in its ranking;
a number that does not exist answers 404. Ranks, ribbons and daily awards
land on the awards page (`?view=ranks`, `?view=ribbons`), roles on the
teams page, TeamSpeak and Ventrilo on `/voice`; an unknown mode goes to the
ranking (`game=`) or the start page. The mapping is in
`src/lib/legacy-urls.ts`.

When the old site ran on another host or folder, send its PHP addresses to
gameWE unchanged, e.g. in nginx on the old host:

```nginx
location ~ \.php$ { return 301 https://stats.example.org$request_uri; }
```

## Latest events

Two choices under Admin → Settings → Maps & events decide how the "Latest events" boxes
behave: "Latest events (ranking start page)" (`gamewe_game_events`: every
event on all servers of the ranking: connects, entries, leaves, team, role
and name changes, actions, team bonuses, kills, suicides and teamkills;
never chat or addresses; also the box on a server's page with the events
of that server) and "Latest events (player page)" (`gamewe_player_events`:
the same kinds, only those with that player on either side, also the box
of a clan's members).
There is no setting per event type. Rows with a hidden or banned player as
actor, victim or target are left out in both boxes. Connects, role and name
changes have a server from collector schema 28 (migration `event-servers`)
on; older rows and an older collector show "-" there, and the server page
then lists them only from that version on.
Each is "Sync" (`live`, default: new events flow in while the page is
open), "Async" (`static`: only the latest ones as of loading the page) or
"Off" (`off`: the section is not shown). Both boxes show time, event,
server and map the same way; a victim or target no longer in the player
table is shown as "?". In "Sync" the heading says "(Live data)" and a switch
top right pauses the updates (no requests while paused; the choice is kept
per browser and box). The live boxes ask `/<game>/events-feed` and
`/<game>/players/<id>/events-feed`, `/<game>/clans/<id>/events-feed` and
`/<game>/servers/<id>/events-feed` every 4 seconds while the tab is
visible, with `?since=<unix seconds>` of the newest row they show and
`&seen=<n>` rows of that second; the feeds answer `204` without a body
when nothing newer has happened (the usual case), so the browser has nothing to download or draw. Both answer
404 unless their setting is "Sync". Both are kept for 3 seconds per
ranking or player; the player feed allows 60 requests per client IP and
minute. The heading of the player page's box links to the
player's events page ("(Overview)"), the heading of the start page's box
to the ranking's events page (`/<game>/events`, "(Overview)").

"Latest events (ranking start page)" also decides about the ranking's
events page (the "Events" tab): all events of the ranking over the last
hour, 24 hours or 7 days with a chart over time, the share of each type and
a list with type filter and pager. "Sync": a "Live updates" switch (on by
default, kept per browser) lets new events run in on its first page, sorted
newest first; "Async": a plain list; "Off": no tab and the page is 404.

With "Latest events (player page)" on "Sync" the player's events page
(`/<game>/players/<id>/events`) gets a "Live updates" switch next to the
type filter, on its first page and sorted newest first. It is off on every
visit (the list holds still) and not shared with the box on the player
page; switched on, new events of the chosen type (or all types) run in at
the top, from `/<game>/players/<id>/events-feed?list=<type>`. "Async" and
"Off" leave the events page a plain list.

## Voice server

Under Admin → Settings → Voice server choose None, TeamSpeak, Discord or Ventrilo;
only the fields of that kind are shown. TeamSpeak 3: address, port, password
to show, ServerQuery port and login, and optionally an address shown
instead of address:port (e.g. a DNS name with an SRV record) and a connect
link that replaces the generated `ts3server://host?port=...` link (only
`ts3server://`, `teamspeak://` and `https://` with a host name are
accepted). The query always uses the real address and ports. A flag
before the name shows the server's country, chosen in "Flag of the
TeamSpeak server": "No flag" (default: neither a flag nor a placeholder),
"Automatic" (the GeoIP country the collector found for a game server on
the same IP, else a neutral flag), or a country from the list. Discord:
invite and server ID. Ventrilo: address, port (default 3784) and
optionally a display name. A box at the top of the start page and of every
ranking page (`/<game>` and its subpages) then shows the TeamSpeak address
with a connect link, the type (e.g. `TeamSpeak 3`, from the server version), a lock when the server has a password,
the channel count and the players online, or the Discord
link with its online count, or the Ventrilo address with a
`ventrilo://host:port/` link, the type (e.g. `Ventrilo 3`), a lock when the
server needs a password, the channel count and the people online. Ventrilo
is read over UDP on the server's own port every 60 seconds (the status
request of Ventrilo 3, as GameQ and node-gamedig send it, without a status
password); the web server must reach that port. Ventrilo has no detail page
and no banner. Without a choice, a configured TeamSpeak is
used, else Discord; Ventrilo only when chosen. The players are read via
ServerQuery (`serverinfo`, every 60 seconds); without a query login the guest
group needs the permission to see server info. The Discord count comes from
the server widget, which must be enabled in the Discord server settings
(every 5 minutes). The ServerQuery password is masked (its eye button shows it to level 100 only), and only level 100 may change it or the host, query port and query user it is sent to. The server
password is shown only with "Allow showing the TeamSpeak password" (default
no): then a click or tap on the lock in the box and on `/voice` shows it and
`/api/v1/voice` returns it; otherwise visitors see only the lock and the
password is not in the page, its data or the API. The banners never show it.

Clicking the TeamSpeak name in the box opens `/voice` with the channel
tree, the people online, server data, traffic and the welcome message. It
runs `serverinfo`, `channellist -topic -flags` and
`clientlist -away -voice -country` in one query connection, at most once a
minute, so a query login (or a guest group) needs these permissions too.
"Show the names of the people online" (default yes) can hide the nicknames;
they are personal data, so mention them in your privacy policy.

The TeamSpeak banner `/banner/teamspeak.png` (code at the bottom of `/voice`)
uses the same `serverinfo` answer as the box: name, the shown address (the
display address when set), users of the slots, channels, uptime and type.
The server password, the query login and the query port are never in it.

## Client address and proxies

The login brake, the API limits and the access log use the client address:
the last `X-Forwarded-For` entry from a proxy listed in `TRUSTED_PROXIES`
(addresses or networks, comma-separated; default `127.0.0.1,::1`, a proxy on
the same host), otherwise the address of the connection. From anyone else
`X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto` and `X-Real-IP` are
removed, so a client reaching the port directly cannot choose its address or
the host shown in banners. The proxy must set `X-Forwarded-Host` itself, as in
the nginx example, so that a client's value does not pass through it. If the proxy runs on another host or in
another container, set `TRUSTED_PROXIES` to its address or network, or all
clients count as one and share one limit. The chart sets the private networks
for its ingress or Gateway API route (`env` in `values.yaml`).

## Access log

The server writes one line per request to stdout in the combined log format
plus the response time, with the client address from the last
`X-Forwarded-For` entry, the one your reverse proxy adds (Docker:
`docker logs gamewe-web`, systemd: `journalctl -u gamewe-web`).
`ACCESS_LOG=off` turns it off, `ACCESS_LOG=all` also logs the health checks
(`/healthz`), which are left out by default.

## Turning the API off

Admin → Settings → API (default on, only admins with level 100 change it)
switches the whole API. While it is off:

- every path under `/api/v1` (the public API, the banner pictures there and
  the admin API `/api/v1/admin/...`) and `/api/openapi.json` answer `404`
  with `{"error":"api_disabled","message":"..."}`; the admin API does not
  look at the `Authorization` header at all, so no token works;
- the documentation page `/api` is the site's normal 404 page and the
  footer has no API link;
- Admin → My account shows a notice instead of the API tokens, and creating
  or revoking a token is refused. Existing tokens stay stored and work again
  once the API is on.

The website itself, `/sig/...`, `/banner/...`, the event feeds and `/-/metrics`
are not part of the API and keep working. A change takes effect without a
restart, within 30 seconds. While the database cannot be reached the API counts
as off too, because the switch cannot be read.

## Public API without a token

Admin → Settings → API → Public API without a token (`gamewe_api_open`,
default off, level 100, shown only while the API is on). While it is off,
every path of the public API under `/api/v1` (the banner pictures there
too) gives data only with an API token that has the scope read, sent as
`Authorization: Bearer gwe_...` (tokens: Admin → My account → API tokens,
see [USAGE.md](USAGE.md#admin-area)): without a token or with an unknown,
revoked or expired one the answer is `401`
`{"error":"a valid API token is required ..."}` with `WWW-Authenticate`, a
token without read gets `403`. Twenty failed tokens from one address in 15
minutes block it for 15 minutes (`429`), counted together with the admin
API. Answers with a token are sent `Cache-Control: private`, so no shared
cache keeps them. The documentation `/api` and `/api/openapi.json` stay
readable for everyone; `openapi.json` then marks every operation with the
bearer token. Set to yes, anyone may read the public API without a token, as
before this setting existed.

This applies to existing installations too: after the update the public API
needs a token until an admin turns this setting on. `/sig/...`, `/banner/...`,
the event feeds and the website itself are not part of the API and stay
open. A change takes effect within 30 seconds.

Below it, Admin → Settings → API → Turn the MCP server on (default on, also
level 100, shown only while the API is on) switches only the MCP server
`/api/v1/admin/mcp`. While it is off, that path answers `404` with
`{"error":"mcp_disabled","message":"..."}` before any token is looked at; the
public API, the rest of the admin API, `/api` and the API tokens keep working,
and tokens with `mcp` stay stored. With the API off, MCP is off too, whatever
this switch says. Installations from before the switch keep MCP on until it is
turned off; it takes effect within 30 seconds as well.

The environment no longer switches the API. An older `API_ENABLED=off` keeps
the API off after an update until the settings page is saved once (an unknown
value counts as `off`, so a typo never opens an API that was meant to be
closed); from then on only the setting counts and the variable can go.

## Privacy and cookie consent

The public pages ask on the first visit with a banner fixed at the bottom
("Necessary only", "Accept all", "Settings"), in the style of the German
TTDSG § 25 and the GDPR. Without consent the browser loads nothing from other
hosts; with it the optional categories are:

| Category | What the browser then loads | Without consent |
|---|---|---|
| Maps (`maps`) | map tiles of the player maps from OpenStreetMap | a box of the map's size with "Load map" (this time only, needs JavaScript) and "Always allow" |
| Steam pictures (`steam`) | the players' profile pictures from Steam's image servers (profile, start page, map pages, avatars on the maps via `/avatar/<id>`) | the local placeholder; `/avatar/<id>` answers 404 |

The choice is kept in the cookie `gamewe_consent` (`<version>.<categories>`,
e.g. `1.maps-steam`, `1.` for necessary only; 12 months, `HttpOnly`,
`SameSite=Lax` so it is also sent when a visitor follows a link from a forum,
`Secure` behind HTTPS) and can be changed at any time with "Cookie settings"
in the footer or on `/privacy#consent`. A new consent version
(`CONSENT_VERSION` in `src/lib/consent.ts`) asks everybody again. The forms
post to `/consent` and work without JavaScript; requests from other sites
(`Sec-Fetch-Site`/`Origin`) are refused. The admin area shows no banner.

Not behind consent, because they are settings the visitor makes or are
needed: the language cookie `gamewe_lang`, the live switches in
`localStorage` (`gamewe-live-events`, `gamewe-live-player-events`), and the
admin cookies. Steam profile data (names, the
addresses of the pictures, VAC status), the Discord widget and TeamSpeak
are fetched by the server (bans are read by the collector, not the site),
so the visitor's IP address does not reach them. Pictures entered in the settings with an address on another
server (logo, header logo, icons) load without consent; `/privacy` names
their hosts and Admin → Settings → Website → Privacy warns about them, so
better put them on this server.

The page `/privacy` lists all of this itself, from the settings
(`src/lib/privacy-inventory.ts`; a new cookie, storage key or outside host
belongs there), together with the operator's part from Admin → Settings →
Website → Privacy. It is an aid, not legal advice.
