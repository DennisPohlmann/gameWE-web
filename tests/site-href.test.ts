// Absolute addresses for the canonical link and the sitemap, at the root and
// under a sub path. Run with `npm test`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { siteHref } from "../src/lib/canonical.ts";

test("at the root the start page keeps its slash", () => {
  assert.equal(siteHref("https://example.org", "/"), "https://example.org/");
  assert.equal(siteHref("https://example.org", "/?view=x"), "https://example.org/?view=x");
  assert.equal(siteHref("https://example.org", "/css/players"), "https://example.org/css/players");
});

test("under a sub path the start page has no trailing slash", () => {
  assert.equal(siteHref("https://example.org/stats", "/"), "https://example.org/stats");
  assert.equal(siteHref("http://127.0.0.1:8089/stats", "/?view=x"), "http://127.0.0.1:8089/stats?view=x");
  assert.equal(siteHref("https://example.org/stats", "/css"), "https://example.org/stats/css");
});
