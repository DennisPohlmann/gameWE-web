// Which positions the heatmap takes: the frags (with headshots) must win
// over the locations, which always have a few rows more. Run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fragsWin, pickSource } from "../src/lib/heat-source.ts";

test("frags win over a few more locations (headshot dots stay)", () => {
  assert.equal(fragsWin(1000, 1000, 3000), true);
  assert.equal(fragsWin(1000, 1012, 3000), true); // team kills, suicides
  assert.equal(fragsWin(2900, 40000, 3000), true); // the newest 3000 are frags anyway
});

test("locations win where the frags have few or no positions", () => {
  assert.equal(fragsWin(0, 50, 3000), false);
  assert.equal(fragsWin(100, 5000, 3000), false); // older CS:S kills
});

test("enough frags: the locations are not asked", async () => {
  let asked = 0;
  const f = { n: 1500 };
  const got = await pickSource(async () => f, async () => (asked++, { n: 99999 }), 3000);
  assert.equal(got, f);
  assert.equal(asked, 0);
});

test("few frags: the locations are asked and the choice stays fragsWin's", async () => {
  const few = { n: 100 };
  const locs = { n: 5000 };
  assert.equal(await pickSource(async () => few, async () => locs, 3000), locs);
  assert.equal(await pickSource(async () => few, async () => ({ n: 150 }), 3000), few);
  assert.equal(await pickSource(async () => null, async () => locs, 3000), locs);
  assert.equal(await pickSource(async () => null, async () => null, 3000), null);
});
