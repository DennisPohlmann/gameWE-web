// The folders overviews/, map-images/ and templates/ are joined with names known only at
// run time; traced, that pulls the whole project (src, tests, docs ...) into
// .next/standalone and so into the image and the package. Their roots carry
// turbopackIgnore; Dockerfile and Makefile copy the folders themselves.
// Run with `npm test`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the overviews, map-images and templates roots are not traced", () => {
  for (const [file, dir] of [["src/lib/overviews.ts", "overviews"], ["src/lib/map-images.ts", "map-images"], ["src/lib/templates.ts", "templates"]]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes(`path.join(/* turbopackIgnore: true */ process.cwd(), "${dir}")`), file);
    assert.ok(!src.includes(`path.join(process.cwd(), "${dir}")`), file);
  }
  for (const file of ["Dockerfile", "Makefile"]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /\boverviews\b.*\boverviews\b/, file);
    assert.match(src, /\bmap-images\b.*\bmap-images\b/, file);
    assert.match(src, /\btemplates\b.*\btemplates\b/, file);
  }
});
