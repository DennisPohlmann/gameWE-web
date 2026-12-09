// What the FastDL download sends besides the address (src/lib/fastdl-access.ts,
// scripts/overviews/fastdl.ts). Run with `npm test`.
import assert from "node:assert/strict";
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { guardedGet } from "../scripts/overviews/fastdl.ts";
import { MAX_HEADERS, accessValueOk, fastdlHeaders, joinHeaders, parseHeader, parseHeaders } from "../src/lib/fastdl-access.ts";
import { fastdlQueue } from "../src/lib/overview-fastdl.ts";

test("the ranking's fields over the global ones, authentication as one", () => {
  const global = { agent: "GlobalAgent/1", referer: "hl2://203.0.113.5:27015", user: "dl", password: "pw", header: "X-Api-Key: k1" };
  assert.deepEqual(fastdlHeaders(global), { "User-Agent": "GlobalAgent/1", Referer: "hl2://203.0.113.5:27015", Authorization: `Basic ${Buffer.from("dl:pw").toString("base64")}`, "X-Api-Key": "k1" });
  // A ranking with its own token: Bearer, no Basic; the agent and the header stay global.
  const own = fastdlHeaders(global, { token: "abc.def", referer: "https://own.example.org/" });
  assert.equal(own.Authorization, "Bearer abc.def");
  assert.equal(own.Referer, "https://own.example.org/");
  assert.equal(own["User-Agent"], "GlobalAgent/1");
  assert.equal(own["X-Api-Key"], "k1");
  // A token wins over a user of the same level; the global password does not join the ranking's user.
  assert.equal(fastdlHeaders({ token: "t", user: "u" }).Authorization, "Bearer t");
  assert.equal(fastdlHeaders(global, { user: "other" }).Authorization, `Basic ${Buffer.from("other:").toString("base64")}`);
  assert.deepEqual(fastdlHeaders({}, {}), {});
});

test("a ranking with its own address never gets the global authentication or headers", () => {
  const global = { agent: "A/1", referer: "hl2://x", token: "GLOBALSECRET", user: "dl", password: "pw", header: "X-Key: GLOBALHDR" };
  assert.deepEqual(fastdlHeaders(global, {}, true), { "User-Agent": "A/1", Referer: "hl2://x" });
  assert.equal(fastdlHeaders(global, { token: "own" }, true).Authorization, "Bearer own");
  assert.equal(fastdlHeaders(global, { header: "X-Own: o" }, true)["X-Own"], "o");
});

test("only harmless values are stored", () => {
  assert.deepEqual(parseHeader("Cookie: a=1; b=2"), ["Cookie", "a=1; b=2"]);
  for (const bad of ["Host: evil.example.org", "authorization: Bearer x", "Transfer-Encoding: chunked", "NoColon", "Bad Name: x", "X-A: \u0007", "X-A:"]) assert.equal(parseHeader(bad), null, bad);
  assert.equal(accessValueOk("user", "a:b"), false);
  assert.equal(accessValueOk("agent", "a\r\nX-Injected: 1"), false);
  assert.equal(accessValueOk("token", "abc def"), false);
  assert.equal(accessValueOk("token", "eyJhbGciOi.J9-_x/+="), true);
  assert.equal(accessValueOk("agent", "x".repeat(256)), false);
  assert.equal(accessValueOk("password", ""), true);
});

test("several headers, one per line; a single old one still works", () => {
  // Stored before there were rows: one header, the first row now.
  assert.deepEqual(fastdlHeaders({ header: "X-Api-Key: k1" })["X-Api-Key"], "k1");
  const rows = joinHeaders([" X-Api-Key: k1 ", "", "Cookie: a=1; b=2"]);
  assert.equal(rows, "X-Api-Key: k1\nCookie: a=1; b=2");
  assert.deepEqual(fastdlHeaders({ header: rows }), { "X-Api-Key": "k1", Cookie: "a=1; b=2" });
  // The ranking's headers replace the global ones as a whole.
  assert.deepEqual(fastdlHeaders({ header: rows }, { header: "X-Other: o" }), { "X-Other": "o" });
  assert.equal(accessValueOk("header", rows), true);
  // A name twice, one bad row, too many, too long together, a smuggled line: refused.
  for (const bad of ["X-A: 1\nx-a: 2", "X-A: 1\nHost: evil", "X-A: 1\nNoColon", "X-A: 1\rX-B: 2", "X-A: 1\r\nX-B: \u0000"]) assert.equal(accessValueOk("header", bad), false, JSON.stringify(bad));
  const many = Array.from({ length: MAX_HEADERS + 1 }, (_, i) => `X-${i}: v`).join("\n");
  assert.equal(parseHeaders(many), null);
  assert.equal(parseHeaders(many.split("\n").slice(1).join("\n"))?.length, MAX_HEADERS);
  assert.equal(accessValueOk("header", `X-A: ${"v".repeat(260)}`), false);
});

test("the queue hands the headers to the download", () => {
  const seen: (Record<string, string> | undefined)[] = [];
  const ask = fastdlQueue((_b, _m, _d, _done, headers) => seen.push(headers), (g) => `/own/${g}`);
  assert.equal(ask("https://a.example.org/", "css", "de_a", undefined, { "User-Agent": "x" }), true);
  assert.deepEqual(seen, [{ "User-Agent": "x" }]);
});

test("the download sends them", async () => {
  let got: IncomingHttpHeaders = {};
  const server = createServer((req, res) => {
    got = req.headers;
    res.end("ok");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  try {
    const { port } = server.address() as AddressInfo;
    const res = await guardedGet(true, 5000, fastdlHeaders({ agent: "Agent/2", referer: "hl2://x", token: "t0k" }))(`http://127.0.0.1:${port}/maps/x.bsp`);
    await res.text();
    assert.equal(got["user-agent"], "Agent/2");
    assert.equal(got.referer, "hl2://x");
    assert.equal(got.authorization, "Bearer t0k");
  } finally {
    server.close();
  }
});
