// Runs before `next dev` and `next build`:
// 1. copies the Scalar API reference (MIT, a devDependency) to
//    public/vendor/scalar/, so /api serves it from this site, no CDN;
//    and the license texts of the self-hosted fonts to public/vendor/fonts/;
//    and writes public/vendor/LICENSES.txt, the full license texts of all
//    code and files the browser loads (linked on /licenses; no versions);
// 2. fails when a route under src/app/api/v1 has no entry in
//    src/lib/openapi.ts, so the documentation on /api stays complete.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const scalar = join(root, "node_modules/@scalar/api-reference");
const out = join(root, "public/vendor/scalar");
mkdirSync(out, { recursive: true });
// Without the source map comment: the map is not shipped.
const bundle = readFileSync(join(scalar, "dist/browser/standalone.js"), "utf8").replace(/\n\/\/# sourceMappingURL=\S+\s*$/, "\n");
writeFileSync(join(out, "standalone.js"), bundle);
// api-reference has no LICENSE file of its own; its @scalar packages carry the same MIT text.
writeFileSync(join(out, "LICENSE.txt"), readFileSync(join(root, "node_modules/@scalar/components/LICENSE")));

// The fonts (OFL-1.1) are bundled by Next into .next/static/media without
// their license; the OFL wants it shipped with them.
const fonts = join(root, "public/vendor/fonts");
const BANNER_SUBSETS = ["latin", "latin-ext", "cyrillic", "greek"];
mkdirSync(fonts, { recursive: true });
for (const name of ["inter", "noto-sans"]) {
  writeFileSync(join(fonts, `${name}-LICENSE.txt`), readFileSync(join(root, `node_modules/@fontsource/${name}/LICENSE`)));
  // The banner pictures (lib/banners/fonts.ts) render with these; Satori reads woff, not woff2.
  for (const subset of BANNER_SUBSETS) for (const weight of [400, 700]) {
    const file = `${name}-${subset}-${weight}-normal.woff`;
    writeFileSync(join(fonts, file), readFileSync(join(root, `node_modules/@fontsource/${name}/files/${file}`)));
  }
}

// MIT, BSD and Apache want the copyright and license text with every copy;
// the minified chunks lose the comments, so /licenses links this file.
// [what, used for, license file]
const BROWSER = [
  ["Next.js", "client runtime", "node_modules/next/license.md"],
  ["React", "user interface", "node_modules/react/LICENSE"],
  ["React DOM", "user interface", "node_modules/react-dom/LICENSE"],
  ["scheduler", "part of React", "node_modules/scheduler/LICENSE"],
  ["@swc/helpers", "part of the Next.js client runtime", "node_modules/@swc/helpers/LICENSE"],
  ["Leaflet", "world map of the players", "node_modules/leaflet/LICENSE"],
  ["Scalar API Reference", "API documentation on /api", "node_modules/@scalar/components/LICENSE"],
  ["Inter", "font", "node_modules/@fontsource/inter/LICENSE"],
  ["Noto Sans", "font", "node_modules/@fontsource/noto-sans/LICENSE"],
  ["flag-icons", "country flags", "public/flags/LICENSE.txt"],
  ["Twemoji graphics (Copyright Twitter, Inc and other contributors)", "pictures instead of emoji", "public/emoji/LICENSE.txt"],
  ["Feather Icons", "icons in the admin area", "src/components/admin/FEATHER-LICENSE.txt"],
];
writeFileSync(
  join(root, "public/vendor/LICENSES.txt"),
  "Third-party code and files your browser loads from this site, with their license texts.\n" +
    BROWSER.map(([name, use, file]) => `\n${"=".repeat(72)}\n${name} (${use})\n${"=".repeat(72)}\n\n${readFileSync(join(root, file), "utf8").trim()}\n`).join(""),
);

const v1 = join(root, "src/app/api/v1");
const routes = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name === "route.ts") routes.push(relative(v1, dir).split(sep).filter(Boolean));
  }
})(v1);
const documented = new Set([...readFileSync(join(root, "src/lib/openapi.ts"), "utf8").matchAll(/^\s+path: "([^"]+)",$/gm)].map((m) => m[1]));
// [id] -> {id}; the index (/api/v1 itself) is documented separately.
// The catch-all [...path] (JSON 404 for unknown paths) is no endpoint.
const missing = routes
  .filter((parts) => parts.length > 0 && !parts.some((s) => s.startsWith("[...")))
  .map((parts) => "/" + parts.map((s) => s.replace(/^\[(\w+)\]$/, "{$1}")).join("/"))
  .filter((p) => !documented.has(p));
if (missing.length) {
  console.error(`API routes without documentation in src/lib/openapi.ts: ${missing.join(", ")}`);
  process.exit(1);
}
