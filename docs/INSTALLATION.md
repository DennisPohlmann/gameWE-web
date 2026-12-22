# Installing gameWE - web

The website shows the statistics that the gameWE collector writes to the
database, and has an admin area for settings, rankings, servers and users.
There are two ways to run it, and both read the same settings:

- **A: container** (Docker, Docker Compose or [Podman](#with-podman)), the image
  `ghcr.io/dennispohlmann/gamewe-web`
- **B: tar.gz with systemd**, the archive
  `gamewe-web-<version>-linux-<cpu>.tar.gz` from the GitHub release

Platforms (64-bit Linux only; no 32-bit builds, no Windows or macOS). The
image is one multi-platform image, so `docker pull` takes the one for your
machine:

| System | CPU | Package | Container image |
|--------|-----|---------|-----------------|
| Linux | x86_64 (amd64) | `gamewe-web-<version>-linux-amd64.tar.gz` | `linux/amd64` |
| Linux | ARM64 (arm64) | `gamewe-web-<version>-linux-arm64.tar.gz` | `linux/arm64` |
| Linux | RISC-V 64 (riscv64) | `gamewe-web-<version>-linux-riscv64.tar.gz` | `linux/riscv64` |

The JavaScript is the same in all of them; only sharp (the map pictures of
the banners) is built for the CPU. On riscv64 the container uses sharp's
WebAssembly build (there is none for Alpine on riscv64), which is slower but
gives the same pictures. The examples below use `amd64`; put in your CPU
(`uname -m`: `x86_64` is `amd64`, `aarch64` is `arm64`).

Both run the same server. Pick the container if Docker already runs on the
machine, and the tar.gz if you prefer a plain service next to the collector.

## 1. Before you start

| What | Notes |
|------|-------|
| The gameWE collector | Installed, with its database set up (section 1.2). Its full guide: [collector INSTALLATION.md](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/INSTALLATION.md). |
| Database | **MariaDB 11.4 or 12.3**, **PostgreSQL 17 or 18** or **Microsoft SQL Server 2022** (tested on every release; SQL Server notes: [collector DATABASE.md](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/DATABASE.md#sql-server)). MySQL 8 is not supported by the collector's schema scripts. |
| Node.js 22 or newer | Only for the tar.gz (Node.js 26 LTS recommended; on riscv64 the distribution's package). The container brings its own Node.js 26. |
| Reverse proxy with TLS | nginx, Caddy, Apache or similar in front of port 3000 (see [section 6](#6-reverse-proxy)). |
| A secret | At least 32 characters for the admin session: `openssl rand -hex 32`. |

### 1.1 Linux user and folders

The website uses the same system user as the collector. The collector's
installation creates it; on a machine without the collector, create it yourself:

```bash
useradd --system --no-create-home --shell /usr/sbin/nologin gamewe
```

Layout of a complete installation (collector and website on one machine):

| Path | Owner, mode | What |
|------|-------------|------|
| `/etc/gamewe/collector/` | root:gamewe 0750 | collector settings |
| `/etc/gamewe/collector/config.yaml` | root:gamewe 0640 | collector config (database, listen port, GeoIP) |
| `/opt/gamewe/collector/bin/gamewe` | root 0755 | collector program |
| `/var/lib/gamewe/collector/` | gamewe:gamewe 0755 | collector data (GeoIP database) |
| `/etc/gamewe/web/` | root:gamewe 0750 | website settings |
| `/etc/gamewe/web/web.env` | root:gamewe 0640 | website settings file (section 2) |
| `/var/lib/gamewe/web/templates/` | root:gamewe 0750 | optional own designs ([section 5](#5-own-templates-and-map-pictures)) |
| `/var/lib/gamewe/web/overviews/` | root:gamewe 0750 | optional map pictures for the heatmap ([section 5](#5-own-templates-and-map-pictures)) |
| `/var/lib/gamewe/web/map-images/` | root:gamewe 0750 | optional map pictures for the banners ([section 5](#5-own-templates-and-map-pictures)) |
| `/opt/gamewe/web/` | root | website program (tar.gz) |
| `/etc/systemd/system/gamewe-collector.service`, `gamewe-web.service` | root 0644 | systemd units |

```bash
install -d -o root -g gamewe -m 0750 /etc/gamewe/web
# tar.gz: the archive brings web.env; container: create it (section 2)
```

The website keeps no data of its own; everything is in the database.

### 1.2 Create the database

The collector's repository has the scripts; the website only needs the
database they create. Short version (details and the alternatives by hand in
the [collector INSTALLATION.md](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/INSTALLATION.md)):

**MariaDB** (`schema/init/`):

| File | What |
|------|------|
| `00_create_database.sql` | database `gamewe` with `utf8mb4` / `utf8mb4_unicode_ci`, and the users |
| `01_schema.sql` | the tables |
| `02_seed.sql` | reference data: games, weapons, actions, awards, ranks, ribbons |
| `03_grants.sql` | the rights |

```bash
cd schema/init
COLLECTOR_PASSWORD='...' WEB_PASSWORD='...' WEB_ADMIN_PASSWORD='...' ./init-db.sh -u root -p
```

**PostgreSQL** (`schema/postgres/init/`, same four files; the database gets
`ENCODING 'UTF8'`):

```bash
cd schema/postgres/init
COLLECTOR_PASSWORD='...' WEB_PASSWORD='...' WEB_ADMIN_PASSWORD='...' ./init-db.sh -U postgres
```

**SQL Server** (`schema/mssql/init/`, run with `sqlcmd` as sysadmin; the sa
password in `SQLCMDPASSWORD`; then `gamewe db init` creates the tables):

```bash
cd schema/mssql/init
COLLECTOR_PASSWORD='...' WEB_PASSWORD='...' WEB_ADMIN_PASSWORD='...' ./init-db.sh -S db.example.org -U sa
```

The script stops if the database already has tables, so it never overwrites
data. There are no migration scripts: the init script is the only way to
create the database, and an older database (also an old HLstatsX one) is
not upgraded. Create a new database with the current init script instead,
and copy old statistics into it with the migration guides of the collector:
[from HLstatsX:CE](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/MIGRATION-HLSTATSX.md),
[from gameME](https://github.com/DennisPohlmann/gameWE-collector/blob/main/docs/MIGRATION-GAMEME.md).
Afterwards `gamewe check` shows `schema: ok` or lists what is missing.

### 1.3 Database users

The init scripts create three users. The website uses the two `gamewe_web*`
users:

| User | Used by | Rights |
|------|---------|--------|
| `gamewe` | collector | `SELECT, INSERT, UPDATE, DELETE` on all tables (PostgreSQL also the sequences; SQL Server: `db_owner` of the database) |
| `gamewe_web` | website `DB_USER` | `SELECT` on all tables except `hlstats_Users`, `hlstats_Events_Rcon` and `hlstats_Events_Chat`; on `hlstats_Servers` without `rcon_password`, `log_secret` and `log_secret_changed` and on `hlstats_Events_Connects` without `ipAddress` (column rights, so `SELECT *` fails there); `SELECT` on `hlstats_gamewe_jobs` |
| `gamewe_web_admin` | website `DB_ADMIN_USER` | `SELECT` on all tables; `INSERT, UPDATE, DELETE` on Options, Games, Servers, Clans, Weapons, Actions, Teams, Roles, Awards, Definition_Ranks_Ribbons, Definition_Ribbons_Classes (collector 1.5.2 or newer; older ones cannot copy the ribbon classes of a template into a new ranking) and Users; on Players only `UPDATE` of `skill`, `hideranking` and `clan`; `INSERT` on `hlstats_gamewe_jobs` |

So the public pages can never read passwords, chat or IP addresses; chat and
IPs in the admin area are read with `gamewe_web_admin`. The exact statements
are in `03_grants.sql` (MariaDB) and `schema/postgres/init/03_grants.sql`;
the collector prints them with `gamewe db grants -print` (also for SQL Server,
where `DB_USER` must name columns on `hlstats_Servers` and
`hlstats_Events_Connects`: `COUNT(*)` and `SELECT *` are refused there).

## 2. The settings file

Both ways read `/etc/gamewe/web/web.env`, a plain `NAME=value` file. Write
comments on their own lines: `docker --env-file` takes everything after the
`=` as the value, including a `# comment` behind it. Quotes around values are
removed by the website, so both `X=a` and `X="a"` work.

The tar.gz brings a commented copy of all settings (`.env.example` in this
repository). The two examples below are complete and ready to adapt; only the
database address differs.

### Example: tar.gz (systemd), database on the same machine

```ini
# /etc/gamewe/web/web.env - gameWE web, tar.gz / systemd

# ---- Database: the one the gameWE collector writes ----
# mariadb (also for MySQL), postgres or mssql
DB_TYPE=mariadb
DB_HOST=127.0.0.1
# 3306 for mariadb, 5432 for postgres, 1433 for mssql
DB_PORT=3306
DB_NAME=gamewe
# Only if the tables have another prefix than hlstats_ (the collector's
# database.table_prefix, see CONFIG.md)
#DB_TABLE_PREFIX=hlstats
# Read-only user for the public pages
DB_USER=gamewe_web
DB_PASSWORD=change-me
# User for the admin area (settings, rankings, servers, users)
DB_ADMIN_USER=gamewe_web_admin
DB_ADMIN_PASSWORD=change-me
# TLS to the database: off, required (verify) or skip-verify
DB_TLS=off
#DB_TLS_CA=/etc/gamewe/web/ca.pem

# ---- Admin area ----
# Signs the admin cookie, at least 32 characters: openssl rand -hex 32
# Without it the admin area stays locked.
ADMIN_SECRET=

# ---- Address ----
# The unit listens on 127.0.0.1:3000; change it here if needed.
#HOSTNAME=127.0.0.1
#PORT=3000
# Sub path behind the reverse proxy, e.g. /stats for https://example.org/stats.
# Empty: the site runs at the root of its domain.
BASE_PATH=

# ---- Display ----
TZ=Europe/Berlin

# ---- Optional ----
# Own templates and map pictures: no setting, see section 5.
# Access log on stdout: on, off or all
#ACCESS_LOG=on
```

### Example: container, database on the Docker host

```ini
# /etc/gamewe/web/web.env - gameWE web, Docker / Docker Compose

# ---- Database ----
DB_TYPE=mariadb
# With --network host (or network_mode: host) the host's database is 127.0.0.1.
# Without it, use the host's address in the Docker network, e.g. 172.17.0.1,
# and let the database listen there.
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=gamewe
DB_USER=gamewe_web
DB_PASSWORD=change-me
DB_ADMIN_USER=gamewe_web_admin
DB_ADMIN_PASSWORD=change-me
DB_TLS=off

# ---- Admin area ----
ADMIN_SECRET=

# ---- Address ----
# The container listens on 0.0.0.0:3000. With the host network, pick a free
# port here and bind it to 127.0.0.1 so only the reverse proxy reaches it.
#HOSTNAME=127.0.0.1
#PORT=3000
BASE_PATH=

# ---- Display ----
# The container is UTC without TZ.
TZ=Europe/Berlin

# ---- Optional ----
# Own templates and map pictures: no setting, mount the folders (section 5).
#ACCESS_LOG=on
```

The site settings (title, default language, activity days, rows per page,
logo, favicon, design, header links, voice server, SourceBans, Steam
profiles and the Steam Web API key, the /-/metrics token, the API switch) are set later in
the admin area and stored in the database. An older `web.env` with
`SITE_NAME`, `DEFAULT_LANG`, `ACTIVITY_DAYS`, `PAGE_SIZE`, `STEAM_PROFILES`,
`STEAM_API_KEY`, `GAMEWE_METRICS_TOKEN` or `API_ENABLED` keeps working: each one is used
while the setting is not stored, and saving its settings page moves the
value into the database (see [CONFIG.md](CONFIG.md#settings-that-moved-into-the-database)).



Protect the file, it holds passwords:

```bash
mkdir -p /etc/gamewe/web
chown -R root:gamewe /etc/gamewe/web    # tar.gz: the service runs as gamewe
chmod 750 /etc/gamewe/web && chmod 640 /etc/gamewe/web/web.env
```

For the container, `root:root` and `600` are enough, since Docker reads the
file as root.

## 3. A: Container (Docker / Docker Compose)

The shortest way, with a MariaDB container and the collector on the same
host (`docker run` commands and `docker-compose.quickstart.yml`):
[Quick start with Docker](../README.md#quick-start-with-docker). The rest of
this section uses a settings file and fits an existing database.

The image tags are `latest` (the newest release), `<version>` (e.g.
`0.1.0`), `<major>.<minor>` (e.g. `0.1`) and `edge`. Every commit on `main`
is built and checked and published as `edge`; only a release (made by
semantic-release from `feat`/`fix` commits on `main`) publishes `<version>`,
`<major>.<minor>` and `latest` and creates the GitHub release with the tar.gz
and its `.sha256`. Use `latest` or a version for
production. If the package on GHCR is private, log in first:
`echo <token> | docker login ghcr.io -u <github-user> --password-stdin`
(a token with `read:packages`).

### With docker run

```bash
docker run -d --name gamewe-web --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  --env-file /etc/gamewe/web/web.env \
  ghcr.io/dennispohlmann/gamewe-web:latest
```

With your own templates and map pictures
([section 5](#5-own-templates-and-map-pictures)), mount their folders at the
same paths in the container, read-only:

```bash
docker run -d --name gamewe-web --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  --env-file /etc/gamewe/web/web.env \
  -v /var/lib/gamewe/web/templates:/var/lib/gamewe/web/templates:ro \
  -v /var/lib/gamewe/web/overviews:/var/lib/gamewe/web/overviews:ro \
  -v /var/lib/gamewe/web/map-images:/var/lib/gamewe/web/map-images:ro \
  ghcr.io/dennispohlmann/gamewe-web:latest
```

If the database runs on the same host and only listens on 127.0.0.1, use the
host network instead of `-p` (set `PORT` in `web.env` if 3000 is taken):

```bash
docker run -d --name gamewe-web --restart unless-stopped \
  --network host \
  --env-file /etc/gamewe/web/web.env \
  ghcr.io/dennispohlmann/gamewe-web:latest
```

### With Docker Compose

`/opt/gamewe/web/compose.yaml`:

```yaml
services:
  web:
    image: ghcr.io/dennispohlmann/gamewe-web:latest
    container_name: gamewe-web
    restart: unless-stopped
    env_file: /etc/gamewe/web/web.env
    ports:
      - "127.0.0.1:3000:3000"
    # Database on this host, listening on 127.0.0.1 only: use the host
    # network instead of ports.
    # network_mode: host
    # Own design templates and map pictures (section 5), at these fixed
    # paths in the container:
    # volumes:
    #   - /var/lib/gamewe/web/templates:/var/lib/gamewe/web/templates:ro
    #   - /var/lib/gamewe/web/overviews:/var/lib/gamewe/web/overviews:ro
    #   - /var/lib/gamewe/web/map-images:/var/lib/gamewe/web/map-images:ro
```

```bash
cd /opt/gamewe/web && docker compose up -d
```

### First admin user

```bash
docker exec gamewe-web node scripts/create-admin.mjs admin
# with a TOTP key for the authenticator app:
docker exec gamewe-web node scripts/create-admin.mjs admin --totp
```

It creates the user with full rights and prints a generated password once
(with `--totp` also the TOTP key and ten backup codes, each usable once
instead of the code from the app). The same command sets a new password for
an existing user and turns "only with a passkey" off for it (its passkeys
stay); `--no-totp` also removes the TOTP key and the backup codes.

### Update

```bash
docker pull ghcr.io/dennispohlmann/gamewe-web:latest
docker rm -f gamewe-web && docker run ...           # same command as above
# or with Compose:
docker compose pull && docker compose up -d
```

Coming from 1.7: read [Update to 1.8](#update-to-18) first. The container keeps no data, so it can be replaced at any time. It runs as
user `node` (uid 1000) and has a health check on `/healthz`
(`docker ps` shows `healthy`).

### With Podman

The commands above and `docker-compose.quickstart.yml` also run with Podman,
rootless as well (tested with Podman 5.7): write `podman` for `docker`. What
is different:

- **Compose:** use Docker Compose against the Podman socket, not
  podman-compose. podman-compose (1.5) leaves out `configs:` with `content:`
  without a warning, so in `docker-compose.quickstart.yml` the database
  users and the collector's config are missing.

  ```bash
  systemctl --user enable --now podman.socket
  export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/podman/podman.sock
  podman compose -f docker-compose.quickstart.yml up -d   # runs docker-compose if installed
  ```

- **Short image names:** `podman run` and `podman pull` can pull
  `mariadb:12.3` only if `/etc/containers/registries.conf` names a search
  registry. Write `docker.io/library/mariadb:12.3`. Through the socket
  (Compose) Podman takes Docker Hub itself.
- **Health check:** Podman does not take the `HEALTHCHECK` of the published
  image (OCI format), so `podman ps` shows no `healthy` for the web. Check it
  with `curl -f http://127.0.0.1:3000/healthz`. The health check of the
  database in the Compose file works, and so does
  `depends_on: condition: service_healthy`.
- **Start after a reboot:** there is no daemon. Rootless containers come back
  only through `podman-restart.service`, and only those with the restart
  policy `always` (not `unless-stopped`):
  `systemctl --user enable podman-restart.service` and
  `loginctl enable-linger <user>` (user services without a login).
- **Rootless files:** `--env-file` is read by your user, so the file must be
  readable by that user (owner or group), `root:root` is not enough (section 2). A bind-mounted folder is
  read by uid 1000 of the container, which is a different uid on the host
  (writing: section 5). On hosts with SELinux (Fedora, RHEL) add `:Z` to the
  bind mounts, e.g. `...templates:ro,Z`.
- **Ports:** rootless Podman cannot bind ports below 1024
  (`net.ipv4.ip_unprivileged_port_start`, default 1024). gameWE uses 3000,
  41337 and 41338 only.

### On Kubernetes (Helm)

The chart `charts/gamewe-web` runs the same image; every release publishes
it in the same version as the web (semantic-release sets `version` and
`appVersion` of `Chart.yaml`), as `oci://ghcr.io/dennispohlmann/charts/gamewe-web`
and as a `.tgz` in the GitHub release. The collector has its own chart in
gameWE-collector; the database is yours (or any chart for MariaDB,
PostgreSQL or SQL Server), with the users of [section 1.3](#13-database-users).

```bash
kubectl create namespace gamewe
kubectl -n gamewe create secret generic gamewe-web \
  --from-literal=DB_PASSWORD='...' \
  --from-literal=ADMIN_SECRET="$(openssl rand -hex 32)"
helm install web oci://ghcr.io/dennispohlmann/charts/gamewe-web --version <version> -n gamewe \
  --set existingSecret=gamewe-web \
  --set env.DB_HOST=<database host> --set env.DB_TYPE=mariadb \
  --set ingress.enabled=true --set 'ingress.hosts[0].host=stats.example.org' \
  --set 'ingress.hosts[0].paths[0].path=/' --set 'ingress.hosts[0].paths[0].pathType=Prefix'
kubectl -n gamewe exec deploy/web-gamewe-web -- node scripts/create-admin.mjs admin
```

All settings of [section 2](#2-the-settings-file) go under `env` (without
secrets) or into the Secret (`DB_PASSWORD`, `DB_ADMIN_PASSWORD`,
`ADMIN_SECRET`); `secretEnv` in the values creates the Secret instead, for
tests. `persistence.enabled` mounts a volume at `/var/lib/gamewe/web` for
own templates and map pictures ([section 5](#5-own-templates-and-map-pictures)).
Instead of the ingress, `httpRoute.enabled` creates an `HTTPRoute` of the
Gateway API (`gateway.networking.k8s.io/v1`, its CRDs and a Gateway must be
in the cluster): `httpRoute.parentRefs` names the Gateway (and its namespace
or `sectionName`), `httpRoute.hostnames` the host names, `httpRoute.matches`
the paths (default `PathPrefix /`); TLS is set on the Gateway's listener,
e.g. `--set httpRoute.enabled=true --set 'httpRoute.parentRefs[0].name=<gateway>'
--set 'httpRoute.parentRefs[0].namespace=<its namespace>' --set
'httpRoute.hostnames[0]=stats.example.org'`.
Readiness and liveness use `/healthz` below `BASE_PATH`. The root file
system is read-only: the init container `base-path` copies `server.js` and
`.next` into an `emptyDir` and writes `BASE_PATH` into them, which the web
container mounts over the image's; `/tmp` is an `emptyDir` too. One replica: rate
limits and caches live in the process. Update: `helm upgrade web
oci://ghcr.io/dennispohlmann/charts/gamewe-web --version <new version> -n
gamewe --reuse-values`. If the package on GHCR is private, `helm registry
login ghcr.io` first (a token with `read:packages`). All values:
[charts/gamewe-web/values.yaml](../charts/gamewe-web/values.yaml).

## 4. B: tar.gz with systemd

### Install

Download `gamewe-web-<version>-linux-<cpu>.tar.gz` (`amd64`, `arm64` or
`riscv64`) and its `.sha256` from the GitHub release, then:

```bash
sha256sum -c gamewe-web-<version>-linux-amd64.tar.gz.sha256
node --version                      # 22 or newer
tar -xzf gamewe-web-<version>-linux-amd64.tar.gz -C /
chown -R root:gamewe /etc/gamewe/web && chmod 750 /etc/gamewe/web && chmod 640 /etc/gamewe/web/web.env
# edit /etc/gamewe/web/web.env (section 2)
systemctl daemon-reload
systemctl enable --now gamewe-web
systemctl status gamewe-web
```

The archive contains:

```
/opt/gamewe/web/                        the server (server.js), scripts, templates, overviews
/etc/gamewe/web/web.env                 commented settings
/etc/systemd/system/gamewe-web.service  systemd unit
```

The `gamewe` system user comes from the collector (section 1.1).

The service runs as `gamewe`, listens on `127.0.0.1:3000` (`HOSTNAME` and
`PORT` in `web.env` change that) and is hardened (`ProtectSystem=strict`,
`NoNewPrivileges`, only `/opt/gamewe/web/.next/cache` writable). The unit
puts `BASE_PATH` into the prebuilt files at every start.

### First admin user

```bash
cd /opt/gamewe/web && set -a && . /etc/gamewe/web/web.env && set +a && node scripts/create-admin.mjs admin
# add --totp for a TOTP key, --no-totp to remove it
```

It prints a generated password once.

### Update

Keep your settings by leaving `web.env` out:

```bash
tar -xzf gamewe-web-<version>-linux-amd64.tar.gz -C / --exclude=./etc/gamewe/web/web.env
systemctl daemon-reload && systemctl restart gamewe-web
```

The admin overview shows when a newer release is out
([USAGE.md](USAGE.md), update check). Read the [CHANGELOG](../CHANGELOG.md) for new settings; new entries in
`.env.example` are optional unless the changelog says otherwise.

### Logs

```bash
journalctl -u gamewe-web -f
```

### Collector and website versions

The website reads the tables the collector creates and migrates, so update
both together and in this order: stop both, update the collector first (it
migrates the database at start), then the website. Use the same kind of tag
for both: `latest` or versions released together, or `edge` for both; an
`edge` website on a `latest` collector can expect columns the database does
not have yet. A website that is newer than the database shows a red note on
the admin overview and on Admin → Collector ("The database is older than this
website", with the schema version the database has and the one it needs);
until the collector is updated, pages may show errors. An older collector on
a newer database only warns in `gamewe db status` (update it).

### Update to the release with API tokens for the public API

The public API `/api/v1` now answers only requests with an API token (scope
read) by default. Scripts and sites that read it need a token from Admin → My
account → API tokens (`Authorization: Bearer gwe_...`), or an admin with level
100 turns on Admin → Settings → API → Public API without a token to keep it
open as before ([CONFIG.md](CONFIG.md#public-api-without-a-token)). The
documentation `/api` stays open.

### Update to 1.8

Update together with the collector 1.7: stop both, update the collector first
(it migrates the database at start), then the website.

- **`DB_ADMIN_USER`:** the Steam Web API key, the metrics token and the TeamSpeak
  passwords move to `hlstats_gamewe_secrets`, which the public user cannot read.
  The site reads them with the admin user. Without it, only the environment
  counts ([CONFIG.md](CONFIG.md)).
- **`TRUSTED_PROXIES`:** `X-Forwarded-For`, `-Host`, `-Proto` and `X-Real-IP` now
  count only from a listed proxy, by default this host. With a proxy on another
  host or in another container (also nginx on the Docker host in front of a
  bridged container), set it first, or all clients share one login brake and API
  limit and the admin cookie loses `Secure`
  ([CONFIG.md](CONFIG.md#client-address-and-proxies)).
- **nginx:** add `proxy_set_header X-Forwarded-Host $http_host;` ([section 6](#6-reverse-proxy)).
- **API switch:** now under Admin → Settings → API. An old `API_ENABLED=off` keeps
  the API off until that page is saved.
- **Sign-ins:** a sign-out ends all sessions of the account; a new password or
  removing TOTP also deletes its API tokens, so scripts need a new token.
- **Servers:** a new address without entering the RCON password again clears it.

## 5. Own templates and map pictures

Next to the built-in design templates and map pictures the site reads three
folders of your own. They have fixed paths, the same for the tar.gz and in
the container; there is no setting for them:

| Folder | What | Container |
|---|---|---|
| `/var/lib/gamewe/web/templates/` | own design templates, one subfolder each ([templates/README.md](../templates/README.md)) | mount point, e.g. `-v /var/lib/gamewe/web/templates:/var/lib/gamewe/web/templates:ro` |
| `/var/lib/gamewe/web/overviews/` | own map pictures for the heatmap, one subfolder per game, named by its short form such as `css` or `cs2` (table in [overviews/README.md](../overviews/README.md#layout)) | mount point, e.g. `-v /var/lib/gamewe/web/overviews:/var/lib/gamewe/web/overviews:ro` |
| `/var/lib/gamewe/web/map-images/` | own map pictures for the banners (the map box of the upright side strip banner): `<game>/<map>.png` (or `.webp`, `.jpg`), the game by the ranking's code such as `css2` or its base game such as `css`, the map name in lower case as in the logs (`css/de_dust2.png`); any size up to 8 MB, the banner cuts it to 248x92 (wide pictures fit best). Without one the banner takes the built-in thumbnail (the stock maps of CS 1.6, CS:S, CS:CZ, CS:GO, CS2, DoD, DoD:S, FoF, HL2DM, L4D, L4D2, NMRiH, TF2 and ZPS, `map-images/` next to the server), else it shows a "no map image" box (never the radar picture of the heatmap). The game's own map thumbnails can be put there with a script, see below | mount point, e.g. `-v /var/lib/gamewe/web/map-images:/var/lib/gamewe/web/map-images:ro` |

They add to the built-in `templates/` and `overviews/`, which stay as they
are. A name in both (a template folder, a map picture or calibration file)
uses yours. New or changed files show up within a minute, without a
restart; updates of the website never touch these folders. A folder that is
missing or not mounted is simply left out.

The release archives of
[gameWE-web-content](https://github.com/DennisPohlmann/gameWE-web-content)
unpack straight into them: `gamewe-web-template-<name>-<version>.tar.gz`
holds the single folder `<name>/`, `gamewe-web-maps-<game>-<version>.tar.gz`
the single folder `<game>/` (e.g. `css/`).

```bash
VERSION=1.2.2
BASE=https://github.com/DennisPohlmann/gameWE-web-content/releases/download/v$VERSION
for f in "gamewe-web-template-blue-$VERSION.tar.gz" "gamewe-web-maps-css-$VERSION.tar.gz"; do
  curl -fLO "$BASE/$f"
  curl -fLO "$BASE/$f.sha256"
  sha256sum --check "$f.sha256"   # must print ": OK"
done

install -d -o root -g gamewe -m 0750 /var/lib/gamewe/web/templates /var/lib/gamewe/web/overviews
tar -xzf "gamewe-web-template-blue-$VERSION.tar.gz" -C /var/lib/gamewe/web/templates
tar -xzf "gamewe-web-maps-css-$VERSION.tar.gz" -C /var/lib/gamewe/web/overviews
```

The tar.gz service (user `gamewe`) reads them through the group; the
container runs as uid 1000 (`node`), so there make them world-readable
(`chmod -R o+rX /var/lib/gamewe/web/templates /var/lib/gamewe/web/overviews`,
the folders hold nothing secret) or give uid 1000 read access.

For radar pictures fetched by FastDL (off by default) the service must be able
to write to the overviews folder, see "Fetching maps by FastDL" in
[overviews/README.md](../overviews/README.md). With rootless Podman, uid 1000
in the container is a different uid on the host, so a plain `chown 1000` does
not help: run `podman unshare chown -R 1000:1000 /var/lib/gamewe/web/overviews`
once, or mount the folder with the option `:U`
(`-v /var/lib/gamewe/web/overviews:/var/lib/gamewe/web/overviews:U`).

**Map thumbnails from your game installation.** Source games keep a small
menu picture of each stock map (`materials/vgui/maps/menu_thumb_<map>.vtf`,
in CS:S for its 18 maps). gameWE comes with those of CS 1.6, CS:S, CS:CZ, CS:GO,
CS2, DoD, DoD:S, FoF, HL2DM, L4D, L4D2, NMRiH, TF2 and ZPS (`map-images/css/`, `map-images/csgo/`,
`map-images/cs2/`, `map-images/cstrike/`, `map-images/czero/`, `map-images/dod/`,
`map-images/dods/`, `map-images/fof/`, `map-images/hl2mp/`, `map-images/l4d/`,
`map-images/l4d2/`, `map-images/nmrih/`, `map-images/tf/`, `map-images/zps/`, property of Valve, the Fistful of Frags Team, the No More Room
in Hell Team and the Zombie Panic! Team, see the `LICENSE.txt` in each); for other games, or
to make them yourself, the script below writes them from your own
installation into the map-images folder as `<game>/<map>.webp`; pictures
already there stay:

```bash
# tar.gz: the game folder (the one with the *_dir.vpk files) and the ranking's game code
cd /opt/gamewe/web && node scripts/overviews/build/thumbs.js "/path/to/Counter-Strike Source/cstrike" css
# container: game folder read-only in, map-images folder writable (as root for
# this one run, the folder belongs to root:gamewe)
docker run --rm --user 0 --entrypoint node \
  -v "/path/to/Counter-Strike Source/cstrike:/game:ro" \
  -v /var/lib/gamewe/web/map-images:/var/lib/gamewe/web/map-images \
  ghcr.io/dennispohlmann/gamewe-web:latest scripts/overviews/build/thumbs.js /game css
```

A third argument writes somewhere else than `/var/lib/gamewe/web/map-images`.
Maps of other games or custom maps without such a menu picture: put your own
picture there (e.g. a screenshot, any size; wide ones fit best).

**Coming from v0.35 or older:** the environment variables `TEMPLATES_DIR` and
`OVERVIEWS_DIR` are no longer read. Move the folders to the paths above (the
earlier examples used `/etc/gamewe/web/templates` and
`/etc/gamewe/web/overviews`; in the container, mount them there instead of at
`/app/custom-templates` and `/app/custom-overviews`) and remove both
variables from `web.env`. While
one is still set, the site logs a warning once after the start that names
the folder to move or mount.

## 6. Reverse proxy

Put nginx (or another proxy with TLS) in front of port 3000 and pass
`X-Forwarded-Proto`, so the admin cookie is marked `Secure`. The website takes
the client address (access log, brake against password guessing) from the
last `X-Forwarded-For` entry, which is the one nginx adds. This header counts
only from a proxy in `TRUSTED_PROXIES` (default: this host): for a proxy on
another host or in a container, set it to that address or network
([CONFIG.md](CONFIG.md#client-address-and-proxies)). With a second
proxy in front (e.g. a CDN), restore the real address with `real_ip_header`
first.

The website sets `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy:
frame-ancestors 'self'` (no framing by other sites), `X-Content-Type-Options:
nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` itself. Only
the HTML banners (`/banner/...html`) may be framed by any site
(`frame-ancestors *` in their `Content-Security-Policy`). Browsers ignore
`X-Frame-Options` when that header has `frame-ancestors`, so the
`SAMEORIGIN` the website and a proxy's `add_header X-Frame-Options` send
there do no harm. A proxy must not replace or hide the website's
`Content-Security-Policy` for these addresses (its own
`Content-Security-Policy`, `proxy_hide_header`), else their `<iframe>` code
stays empty on other sites. Check it with
`curl -sI https://<site>/banner/<game>/player/<id>.html`: the answer must
contain `frame-ancestors *`. HSTS
belongs to the proxy that terminates TLS (`add_header Strict-Transport-Security`
in the example below).

At the root of a domain:

```nginx
server {
    listen 443 ssl;
    http2 on;
    server_name stats.example.org;
    # ssl_certificate / ssl_certificate_key ...
    # Browsers only use HTTPS for this host from now on.
    add_header Strict-Transport-Security "max-age=31536000" always;

    # Compress the pages and JSON feeds (the website only gzips itself).
    gzip on;
    gzip_types text/html text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    # Everything, static files included, comes from the website; it sets
    # the cache headers itself.
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        # The pages are streamed: the frame comes first, the slower parts
        # follow. Pass them on as they arrive instead of collecting the
        # whole page first.
        proxy_buffering off;
        # $http_host keeps a port (https://example.org:8443): with $host it
        # is lost, and every admin form (sign-in too) fails with "Invalid
        # Server Actions request".
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Host $http_host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

With the Brotli module (`ngx_brotli`, in many distributions a package of
its own) add `brotli on; brotli_types text/html text/css application/javascript application/json image/svg+xml;`
next to the gzip lines; the pages get 15 to 20 per cent smaller than with gzip.

Under a sub path, e.g. `https://example.org/stats`: set `BASE_PATH=/stats` in
`web.env`, restart, and proxy the path as it is, without rewriting it and
without a trailing slash in the location (with `location /stats/` nginx and
the website redirect each other in a loop):

```nginx
location /stats {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Host $http_host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

All links, the admin cookie and the health endpoints then live under
`/stats`.
Search engines read `robots.txt` only at the root of the domain: point it at
the sitemap ([CONFIG.md](CONFIG.md#search-engines-and-sharing)).

## 7. Check it

```bash
curl -s http://127.0.0.1:3000/healthz          # {"status":"ok"}, 503 without database
curl -s http://127.0.0.1:3000/-/readiness      # database check with details
```

(add the `BASE_PATH` in front, e.g. `/stats/healthz`). Then open the site,
sign in at `/admin` with the user from above and go through
**Admin → Settings**: site title, logo, favicon, voice server, SourceBans
address and design. Under **Admin → Rankings** each ranking gets its game
(e.g. Counter-Strike: Source) and its servers.

For monitoring, `/-/metrics` gives Prometheus metrics once a token is set
(see [USAGE.md](USAGE.md#health-and-monitoring)).

## 8. Troubleshooting

| Symptom | Cause |
|---------|-------|
| `/healthz` answers 503 | The database is not reachable: check `DB_HOST`, `DB_PORT`, user and password; in the container, 127.0.0.1 is the container itself (use `--network host` or the host's address). |
| Admin area says it is locked | `ADMIN_SECRET` is missing, shorter than 32 characters, a placeholder (`change-me...`) or a repeated pattern; the log says which. Set a random one: `openssl rand -hex 32`. |
| Admin cookie is not kept, login loops | The proxy does not pass `X-Forwarded-Proto https`, or the site is opened over plain http. |
| Redirect loop under a sub path | `location /stats/` with a trailing slash; use `location /stats`. |
| Times are off by hours, or the date (awards, "yesterday") changes only at 01:00/02:00 | `TZ` is not set (the container is UTC otherwise). Web and collector need the same `TZ`. |
| A ranking shows no game, or the game cannot be chosen | The database was not created with the current collector init script (column `hlstats_Games.realgame` missing). Create it again with the init script, then set the game under Admin → Rankings. Servers take the game of their ranking. |
| An own template or map picture does not show up | It is not under `/var/lib/gamewe/web/templates` or `/var/lib/gamewe/web/overviews` (in the container: not mounted at exactly these paths), the service user cannot read it (container: uid 1000), or it breaks a rule of [templates/README.md](../templates/README.md) / [overviews/README.md](../overviews/README.md) (symbolic link, upper-case name, too large). A log line `TEMPLATES_DIR=... is ignored` means the folder still sits at the old place. |
| "Reset ranking" shows a hint | It needs collector 0.1.0 or newer and a database created with its init script (table `hlstats_gamewe_jobs`). |
| Ranking pages, the player list or the latest events take seconds with a large database (e.g. imported HLstatsX players and events) | The tables lack the indexes by ranking: update the collector, its migrations `event-indexes` (event tables) and `player-indexes` (`hlstats_Players` by points and by last seen) add them (`gamewe db status` shows them). Collector 1.0 (migration `innodb`) moves the MariaDB tables to InnoDB, so reads and the collector's writes no longer block each other; then check `innodb_buffer_pool_size` (collector docs/DATABASE.md, "Large databases"). |

## 9. Uninstall

Container: `docker rm -f gamewe-web` and `docker image rm ghcr.io/dennispohlmann/gamewe-web`.

tar.gz:

```bash
systemctl disable --now gamewe-web
rm -rf /opt/gamewe/web /etc/systemd/system/gamewe-web.service
systemctl daemon-reload
# settings: /etc/gamewe/web (remove only if no longer needed)
# own templates and map pictures: /var/lib/gamewe/web (the same)
```

The database and its data stay untouched in both cases.
