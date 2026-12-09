# Map overviews (radar pictures) for the heatmap

The heatmap of a map (`/<game>/maps/<id>`) draws its kill and death dots on
the map's overview picture when there is one, so you can see where on the
map they are. The site reads two folders, like the design templates:

- `overviews/` next to the server (this folder): built in, all in one style
  (height-shaded floor, white outline):
  - `cs2/`: de_ancient, de_anubis, de_cache, de_dust2, de_inferno,
    de_mirage, de_nuke, de_overpass, de_train, de_vertigo, redrawn from the
    radar pictures of [Boltobserv](https://github.com/boltgolt/boltobserv)
    (GPL-3.0, made with simpleradar; license text in
    `cs2/LICENSE-boltobserv.txt`), with Boltobserv's calibration; and the
    calibration of cs_italy, cs_office and de_dust from the game's own
    overview files (no picture);
  - `csgo/`: de_cache, de_canals, de_cbble, de_dust2, de_inferno, de_mirage,
    de_nuke (with the lower level), de_overpass, de_train, redrawn from the
    game's radar pictures, with the game's calibration;
  - `css/`: the 18 stock maps of Counter-Strike: Source (de_nuke with the
    lower level), drawn from the map files themselves by
    `scripts/overviews/radar.ts`;
  - `tf/` (Team Fortress 2, 228 maps), `dods/` (Day of Defeat: Source, 9),
    `hl2mp/` (Half-Life 2 Deathmatch, 7), `nmrih/`
    (No More Room in Hell, 34), `fof/` (Fistful of Frags, 34) and `zps/`
    (Zombie Panic! Source, 27): the stock maps of the games' dedicated
    servers, drawn the same way (test, training and background maps left
    out).
- `/var/lib/gamewe/web/overviews/`: your own folder, read in addition, at a
  fixed path without a setting (in Docker mount your folder there, e.g.
  `-v /var/lib/gamewe/web/overviews:/var/lib/gamewe/web/overviews:ro`, see
  [INSTALLATION.md](../docs/INSTALLATION.md#5-own-templates-and-map-pictures)).
  A file with the same name as a built-in one wins. The map archives of
  [gameWE-web-content](https://github.com/DennisPohlmann/gameWE-web-content)
  (e.g. `gamewe-web-maps-css-<version>.tar.gz`, folder `css/`) unpack
  straight into it. `OVERVIEWS_DIR` of v0.35 and older is no longer read.

New or changed files show up within a minute, without a restart.

## Layout

```
overviews/
  cs2/                   # one folder per game: the game's short form (table below)
    de_dust2.png         # the picture
    de_dust2.json        # its calibration (or Valve's de_dust2.txt)
    de_nuke.png
    de_nuke_lower.png    # optional: the lower level (?lv=lower)
  de_mymap.png           # directly in the folder: for every game
  de_mymap.txt
```

The folder of a game is named after its short form, the ranking's base game
(Admin → Rankings → the ranking → Game, `hlstats_Games.realgame`), not after
the ranking: all rankings and servers of one game share its pictures, e.g.
the rankings `css` and `css2` of Counter-Strike: Source both use `css/`.

| Folder | Game |
|---|---|
| `css` | Counter-Strike: Source |
| `csgo` | Counter-Strike: Global Offensive |
| `cs2` | Counter-Strike 2 |
| `cstrike` | Counter-Strike 1.6 |
| `czero` | Counter-Strike: Condition Zero |
| `tf` | Team Fortress 2 |
| `hl2mp` | Half-Life 2 Deathmatch |
| `valve` | Half-Life Deathmatch |
| `dods` | Day of Defeat: Source |
| `dod` | Day of Defeat |
| `l4d` | Left 4 Dead |
| `l4d2` | Left 4 Dead 2 |
| `zps` | Zombie Panic! Source |
| `fof` | Fistful of Frags |
| `nmrih` | No More Room in Hell |
| `tfc`, `ns`, `insurgency`, `ff`, `csp` | retired games (Team Fortress Classic, Natural Selection, Insurgency, Fortress Forever, CSPromod) |

GoldSrc games (`cstrike`, `czero`, `valve`, `dod`) log no positions, so they
have no heatmap and need no pictures.

For a map the site looks in a folder named after the ranking's code first
(e.g. `cs2comp`, only for a picture of one ranking alone), then in the
folder of the game (`cs2`), then directly in the folder. Picture
and calibration are looked up separately: a `de_dust2.png` of your own in
`/var/lib/gamewe/web/overviews/cs2/` uses the built-in `cs2/de_dust2.json`. A picture from
the game itself is framed differently from the built-in `cs2` and `css`
pictures: copy the game's `<map>.txt` next to it, then its calibration is
used too.

Names are in lower case, as the map name (`de_dust2`); folders and files
must be plain files, not symbolic links.

- Picture: `<map>.png`, `<map>.webp` or `<map>.jpg` (also Valve's names
  `<map>_radar.png` and `<map>_radar_psd.png`), at most 8 MB. The lower
  level of a two-level map: `<map>_lower.png` (or `<map>_lower_radar.png`).
  Without it the lower level uses the main picture.
- Calibration: `<map>.json` or Valve's HLTV overview file `<map>.txt`.

## Calibration

The dots are in game units; the calibration says where the picture lies:

```json
{ "pos_x": -2476, "pos_y": 3239, "scale": 4.4 }
```

- `pos_x`, `pos_y`: the game coordinates of the picture's upper left corner.
- `scale`: game units per pixel of a picture 1024 pixels wide (Valve's radar
  pictures). A larger or smaller export of the same picture covers the same
  area, so the value stays the same. Set `ref` to another width if your
  scale refers to one (e.g. `"ref": 2048`).
- `lower_split` (optional): the height (`pos_z`) where the lower level ends;
  then the heatmap offers "upper level" and "lower level".
- `lower_offset` (optional, `{"x": 0, "y": -46}`): where a picture that
  shows both levels draws the lower one, in percent of the picture (as
  Boltobserv's map splits; y -46 = 46% further down). Without a
  `<map>_lower` picture the lower level then uses that part of the picture.

Valve's `resource/overviews/<map>.txt` (CS:GO, CS2, and the files of
community maps) has the same values (`pos_x`, `pos_y`, `scale`, the lower
level in `verticalsections`) and can be copied as it is. Older Source games
(CS:S) use `zoom` instead of `scale`; for them write a `.json` with values
you measured (see "Checking" below).

## Getting the pictures

For a Source map (also community maps) `scripts/overviews/radar.ts` draws
the picture and its calibration from the map file, see
[scripts/overviews/README.md](../scripts/overviews/README.md);
`scripts/overviews/restyle.py` redraws another radar picture in the same
style. With a switch (Settings → Maps & events, off by default) the site does
it by itself, see "Fetching maps by FastDL" below. The games' own radar pictures:

- **Counter-Strike 2:** the pictures are in `game/csgo/pak01_dir.vpk` under
  `panorama/images/overheadmaps/` (`de_dust2_radar_psd.vtex_c`, ...). Open
  the VPK with Source 2 Viewer, export the picture as PNG and save it as
  `cs2/de_dust2.png` (or keep the name `de_dust2_radar_psd.png`).
- **CS:GO:** `csgo/resource/overviews/<map>_radar.dds`; convert it to PNG,
  e.g. `magick de_dust2_radar.dds de_dust2.png`, and copy `<map>.txt` from
  the same folder.
- **Community maps:** most come with `resource/overviews/<map>.txt` and a
  radar picture; convert and copy both.

## Checking

Open the map's page. When most of the dots lie outside the picture, the
calibration belongs to another version of the map: the heatmap is shown
without the picture and the server log says
`overview <map>: most positions lie outside the picture`. A picture or
calibration that cannot be read is noted in the log too.

## Fetching maps by FastDL

With **Fetch radar pictures by FastDL** on and the **FastDL address** set
(Settings → Maps & events; the folder above `maps/`, as in `sv_downloadurl`),
a game server changing to a map without a picture (the site looks at the
servers' current maps every 10 seconds), or opening the page of such a map,
starts a download of
`maps/<map>.bsp.bz2`, or else `maps/<map>.bsp`. The picture and its calibration
appear in `/var/lib/gamewe/web/overviews/<game>/`, `<game>` being the
ranking's game (`css`, `cs2`, ... as in the table under "Layout"), so a map
is drawn once for all rankings of that game; the next visit shows them
(after a minute at most). Pictures that exist are never replaced, so this does
nothing for the built-in maps. Only Source maps work, and only for a ranking
whose game is set.

That address applies to all rankings. A ranking whose maps are on another
FastDL sets its own under Rankings → the ranking → **FastDL**; left empty, it
uses the global one. The switch and all the rules below apply to both.

When the FastDL wants more than a plain request (a block on the browser in
`.htaccess`, a login), the same settings page sets what every download sends:
**User-Agent**, **Referer** (game clients send e.g. `hl2://203.0.113.5:27015`),
a **bearer token** (`Authorization: Bearer ...`), a **user and password** for
basic auth, and **more headers**, up to 8, each as `Name: value` in a row of
its own (the plus button adds one, the bin removes it; e.g. `X-Api-Key: ...` or
`Cookie: ...`; each name once, at most 255 characters together; not Host,
Authorization, User-Agent, Referer or connection headers). A header saved
before there were rows is the first row. They apply to all rankings; a
ranking sets any of them again on its **FastDL** card, and an empty field there
takes the global value. The authentication goes as one: a ranking with its own
token or user uses only its own, and a token wins over a user; a ranking's own
headers replace the global ones as a whole. A ranking with its own address
never takes the global token, user, password or headers, so they only ever go
to the global FastDL. Token, password and the headers are
stored in `hlstats_gamewe_secrets`, which the public database user cannot read, are
never shown again or logged, and reach the download process only through its
environment. Over `http://` they cross the network unencrypted: prefer
`https://`.

- Only admins with level 100 can change these settings. The address must be
  public: private, loopback and link-local addresses are refused, also when a
  name resolves to one. For a FastDL in your own network, set
  `FASTDL_ALLOW_PRIVATE=1` in the site's environment.
- That folder must be writable for the site. tar.gz:
  `chown -R gamewe:gamewe /var/lib/gamewe/web/overviews`; container: mount it
  without `:ro`, owned by uid 1000. The game folders in it (`css/`, `cs2/`
  ...) are made by the site. Without the folder (in Docker: not mounted) or
  without write access nothing is downloaded, and the site's log says once
  `overviews: /var/lib/gamewe/web/overviews is missing or not writable`.
- The download and the drawing run in a process of their own without the
  site's environment, one map at a time, for 15 minutes at most, and a map
  takes up to about 1 GB of memory while it is drawn.
- Limits: map names with `[a-z0-9_.+-]` only, no redirects, 512 MB download,
  1 GB unpacked, 5 minutes per download. A map that fails is tried again after
  a day at the earliest (or a restart, or at once from a new address); the reason is in the site's log.
- The server gets requests only for names of maps your game servers logged,
  from the site's address. Set an address you trust: there is no check against
  private addresses, as this setting is for admins only.
