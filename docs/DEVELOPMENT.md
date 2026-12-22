# gameWE - web: development

Running the website locally, building and releasing it.

## Local development

```bash
cp .env.example .env.local     # set the database
npm install
npm run dev                    # http://localhost:3000
```

Translations: [src/translations/README.md](../src/translations/README.md);
design templates: [templates/README.md](../templates/README.md).
The `modern-*` templates are generated: change
`scripts/modern-templates/layout.css` or `scripts/modern-templates.mjs`,
then run `npm run templates` (see "Modern templates" there); with
`--variants FILE.json --out DIR` it builds other colour variants with the same
layout (gameWE-web-content uses this, `make modern` there).
The flags are shown out of one picture, `public/flags/sprite.png`, with
their order in `src/lib/flag-sprite.ts`: after a change in `public/flags/`
run `npm run flags` (devDependency `sharp`) and commit both.

## Screenshots of the skins

Visual checks use the six built-in skins (`dark`, `light`, `orange`,
`modern-dark`, `modern-light`, `modern-orange`), desktop (1440) and phone
(390), on the same demo data every time.

Demo data, once per test database (collector `gamewe`, config of the test
database; everything is invented, see the head of `scripts/demo-data.mjs`):

```bash
node scripts/demo-data.mjs log > demo.log
node scripts/demo-data.mjs sql > demo.sql
gamewe db init -f
gamewe simulate -file demo.log -f
gamewe simulate -file demo.log -server 127.0.0.1:27016 -f   # a second server
psql ... < demo.sql            # or mariadb ... < demo.sql, sqlcmd ... -i demo.sql: places of the players
```

Keep a dump of that database (`pg_dump` / `mariadb-dump` / `BACKUP DATABASE`) and load it for the
next check instead of seeding again.

Screenshots: start the site with `SKIN_PREVIEW=on` (`SKIN_PREVIEW=on npm start`
after a build, or `npm run dev`) and run `scripts/skin-shots.mjs` (needs
Playwright with Chromium, not a dependency: `npm i --no-save playwright`).
Every skin and device is its own browser context with the preview cookie,
so all twelve run side by side on one server; nothing in the database
changes. Only the pages change skin: banner pictures and the admin area keep
their own design.

```bash
npm run shots -- -out shots/before                  # the fixed page list, 12 pages x 12
npm run shots -- -pages player,server -out shots/after -baseline shots/before -sheet
```

`-pages` takes names of the list (`home`, `ranking`, `players`, `player`,
`server`, `clans`, `clan`, `maps`, `map`, `weapons`, `awards`, `misc`) or own
paths. `report.txt` lists HTTP errors, pages wider than the screen and browser
errors; with `-baseline` only the shots that changed (and `diff/` shows
where), so a second run needs a look at those only. `-sheet` adds one picture
per page and device with all six skins side by side (`sheet/`). All options
are at the head of the script.

## Build and check

```bash
npm ci
npm run lint    # type check (tsc)
npm test        # unit tests in tests/ (compiled to out/tests, node --test)
npm run build
```

`npm run dev` and `npm run build` first run `scripts/vendor.mjs`: it copies
the Scalar browser bundle (devDependency `@scalar/api-reference`) to
`public/vendor/scalar/` (git-ignored) for the `/api` page, writes
`public/vendor/LICENSES.txt` (the full license texts of the code and files
the browser loads, linked on `/licenses`; add a package there when new code
reaches the browser) and stops when a
route under `src/app/api/v1` is missing in `src/lib/openapi.ts`. Then
`scripts/licenses.mjs` writes `src/lib/npm-licenses.json` (every package of
a production install with version and license, from `package-lock.json`;
the `/licenses` page shows name and license only, never the version).
After a dependency change run `node scripts/licenses.mjs` and commit the
file together with the lock file; `npm test` fails while it is stale, while a license is not
GPL-compatible or while `THIRD-PARTY-LICENSES.md` lacks a package or names
another version.

```bash
make package    # dist/gamewe-web-<version>-linux-amd64.tar.gz + .sha256
make package ARCH=arm64     # or riscv64: the same build with sharp for that CPU
make image      # local Docker image gamewe-web:<version> (the build machine's platform)
```

`make package` runs the same build for every `ARCH`: the output is JavaScript, only
sharp, the one native module (map pictures of the banners,
`src/lib/map-images.ts`), is swapped by `tools/sharp-target.sh` for the
glibc and musl builds of that CPU from `package-lock.json` (npm checks the
hashes); where none exists (musl on riscv64) it puts in sharp's WebAssembly
build. The Dockerfile does the same for musl: its build stage runs on the
build machine's platform (SWC has no riscv64 build), the runtime stage is
`alpine:3.25` with Alpine's `nodejs` package (the node image has no
riscv64). An image for another platform needs QEMU (binfmt) for the
runtime stage's `apk`:

```bash
docker buildx build --platform linux/arm64 -t gamewe-web:arm64 .
```

The version comes from a `v*` git tag on HEAD, otherwise from `VERSION`.

GitHub Actions (`.github/workflows/build.yml`) builds and checks every push
(any branch) and every pull request the way a release is built (type check,
tests, build, Helm chart, one tar.gz per CPU as workflow artifacts for 7
days, the container image for linux/amd64, linux/arm64 and linux/riscv64
with a Trivy scan of each). Only a push to `main` (and the weekly run) publishes
the image `ghcr.io/dennispohlmann/gamewe-web` with the tag `edge`; nothing
else is published without a release run. The image's runtime stage is always built
without the build cache, so its `apk upgrade` takes in the newest Alpine
fixes on every build, the weekly one included.

### Working with the collector

The website depends on the collector's database. Two things keep them in step:

- A new `gamewe_*` key in `hlstats_Options` goes into `WebKeys` in the
  collector's `internal/settings/settings.go` in the same push pair, or the
  collector's CI (`TestWebSourceKeys`, which reads this repository's `main`)
  fails and `gamewe check` reports the key as a typo.
- Code that needs a new collector migration raises `MIN_SCHEMA` in
  `src/lib/collector-status.ts` to that migration's version. The admin area
  then warns while the database is older.

## Releases

Releases are made by [semantic-release](https://semantic-release.gitbook.io/)
(`.releaserc.json`) in the same workflow; nobody tags by hand. The workflow
runs its engine `@semantic-release/core` with the plugins of `.releaserc.json`
through `tools/release/release.mjs` (node >= 26.13; outside CI it only does a
dry run: `npm ci --prefix tools/release && node tools/release/release.mjs`). Pushing to
`main` does not release: a release is started by hand on `main`, in GitHub
under Actions → build → Run workflow with `release` ticked, or with
`gh workflow run build.yml --ref main -f release=true`. Run the `release-security-gate` skill
first. The run builds and tests everything again; only
when that passed does semantic-release read the
[Conventional Commits](https://www.conventionalcommits.org/) since the last
tag and decide the next version:

| Commit | Release |
|---|---|
| `feat: ...` | minor (0.1.0 → 0.2.0) |
| `fix: ...` (also `fix(security): ...`), `perf: ...` | patch (0.1.0 → 0.1.1) |
| `feat!: ...`, `fix!: ...` or a `BREAKING CHANGE:` footer | major (0.1.0 → 1.0.0) |
| `docs`, `chore`, `ci`, `build`, `test`, `refactor`, `style` | no release |

A run with `release` ticked that makes no release (no such commit since the
last tag, or `main` moved on while the run was checking) fails at the step
`stop if nothing was released`; start it again once there is something to
release.

For a release it writes `VERSION`, `package.json`, `package-lock.json`, the
`version` and `appVersion` of the Helm chart (`charts/gamewe-web/Chart.yaml`)
and `CHANGELOG.md`, commits them as `chore(release): vX.Y.Z [skip ci]`, tags
`vX.Y.Z` and creates the GitHub release as a draft. The workflow then builds that tag,
uploads the tar.gz and its `.sha256` checksum to the release and publishes
the image as `<version>`, `<major>.<minor>` and `latest` (for `v0.1.0`:
`0.1.0`, `0.1` and `latest`); the job `chart` publishes the Helm chart as
`oci://ghcr.io/<owner>/charts/gamewe-web` and as a `.tgz` in the release
(every build lints it, `npm test` checks that its version is the web's);
the job `publish` then makes the release public. The release stays a draft until all files are in it, so it never shows up
incomplete; if a job fails, re-run the failed jobs of that run.
Never edit the version files, `Chart.yaml`'s versions or `CHANGELOG.md` by
hand.

The image goes to the GitHub Container Registry of the repository owner with the
built-in `GITHUB_TOKEN`; no secrets need to be set. New packages on GHCR are
private; make it public under the package settings if servers should pull it
without logging in.
