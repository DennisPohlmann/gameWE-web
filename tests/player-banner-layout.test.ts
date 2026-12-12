// Layout a of the player banner: insignia and progress, no rank name. Run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const src = readFileSync("src/lib/banners/player-banner.tsx", "utf8");
const drawA = src.slice(src.indexOf("function drawA("), src.indexOf("function drawB("));

test("layout a shows the rank insignia and its progress, but not the rank name", () => {
  assert.ok(drawA.length > 0);
  assert.match(drawA, /<RankBadge name=\{d\.rank\.name\} size=\{56\}/);
  assert.match(drawA, /<Meter v=\{d\.rank\.progress\}/);
  assert.doesNotMatch(drawA, /rank\??\.title/);
});
