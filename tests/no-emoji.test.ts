// No emoji in the pages: they look different on every system or are
// missing, so the site shows pictures instead (src/components/icons.tsx,
// src/lib/server-icons.ts). Names and chat that players write stay as they are.
// Run with `npm test`.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(tsx?|css)$/.test(e.name) ? [join(dir, e.name)] : []));
// Pictographs (👤 🏆 🖥 …), anything drawn as emoji by default, emoji
// variation selectors and the media triangles that phones draw as emoji.
const EMOJI = /[\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}|️|[▶◀⏭⏮]/u;

test("no emoji in the code of the pages", () => {
  for (const f of [...files("src"), ...files("templates")]) {
    readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        assert.doesNotMatch(line, EMOJI, `${f}:${i + 1}`);
      });
  }
});
