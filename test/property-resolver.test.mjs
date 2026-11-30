// Offline tests for the automatic property choice (src/property-resolver.ts).
// Run with `npm test`. No credentials needed: the property list is injected.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  parseTarget,
  pickProperty,
  urlHintsFromArgs,
  resolveProperty,
  setPropertyCacheForTests,
} from "../dist/property-resolver.js";

const SITES = [
  "sc-domain:example.org",
  "https://www.example.net/nl/",
  "https://www.other.test/",
  "https://www.other.test/blog/",
];

test("parseTarget: hosts and paths, no host for bare paths", () => {
  assert.deepEqual(parseTarget("example.net/nl"), { host: "example.net", path: "/nl" });
  assert.deepEqual(parseTarget("https://WWW.Example.net/NL/x"), { host: "example.net", path: "/nl/x" });
  assert.deepEqual(parseTarget("sc-domain:example.org"), { host: "example.org", path: "/" });
  assert.equal(parseTarget("/ratgeber/"), undefined);
  assert.equal(parseTarget("ratgeber"), undefined);
  assert.equal(parseTarget(""), undefined);
});

test("pickProperty: short forms map to the exact property", () => {
  assert.equal(pickProperty("example.net/nl", SITES), "https://www.example.net/nl/");
  assert.equal(pickProperty("example.net/nl/", SITES), "https://www.example.net/nl/");
  assert.equal(pickProperty("www.example.net/nl", SITES), "https://www.example.net/nl/");
  assert.equal(pickProperty("example.org", SITES), "sc-domain:example.org");
  assert.equal(pickProperty("https://www.example.org/", SITES), "sc-domain:example.org");
});

test("pickProperty: page URLs go to the most specific property", () => {
  assert.equal(pickProperty("https://www.example.net/nl/slimme-thermostaat/", SITES), "https://www.example.net/nl/");
  assert.equal(pickProperty("https://shop.example.org/a", SITES), "sc-domain:example.org");
  assert.equal(pickProperty("https://www.other.test/blog/post", SITES), "https://www.other.test/blog/");
  assert.equal(pickProperty("https://www.other.test/about", SITES), "https://www.other.test/");
});

test("pickProperty: /nl does not match /nlx; host fallback only when asked (short forms)", () => {
  assert.equal(pickProperty("https://www.example.net/nlx/", SITES), undefined);
  assert.equal(pickProperty("example.net", SITES), undefined);
  assert.equal(pickProperty("example.net", SITES, true), "https://www.example.net/nl/");
  assert.equal(pickProperty("unknown.invalid", SITES, true), undefined);
  assert.equal(pickProperty("other.test/x", ["https://www.other.test/a/", "https://www.other.test/b/"], true), undefined);
});

test("urlHintsFromArgs: url, url_contains with host, page filters; bare paths ignored", () => {
  assert.deepEqual(urlHintsFromArgs({ url: "https://www.example.net/nl/x" }), ["https://www.example.net/nl/x"]);
  assert.deepEqual(urlHintsFromArgs({ url_contains: "/ratgeber/" }), []);
  assert.deepEqual(urlHintsFromArgs({ url_contains: "example.net/nl/" }), ["example.net/nl/"]);
  assert.deepEqual(
    urlHintsFromArgs({ filters: [
      { dimension: "query", operator: "contains", expression: "example.org" },
      { dimension: "page", operator: "contains", expression: "https://www.example.net/nl/" },
    ] }),
    ["https://www.example.net/nl/"],
  );
  assert.deepEqual(urlHintsFromArgs(undefined), []);
});

test("resolveProperty: explicit, shorthand, url, passthrough, default", async () => {
  setPropertyCacheForTests(SITES);
  try {
    assert.deepEqual(await resolveProperty("sc-domain:example.org", {}), { siteUrl: "sc-domain:example.org", source: "explicit" });
    assert.deepEqual(await resolveProperty("example.net/nl", {}),
      { siteUrl: "https://www.example.net/nl/", source: "shorthand", from: "example.net/nl" });
    assert.deepEqual(await resolveProperty(undefined, { url: "https://www.example.net/nl/x" }),
      { siteUrl: "https://www.example.net/nl/", source: "url", from: "https://www.example.net/nl/x" });
    assert.equal((await resolveProperty("example.net", {})).siteUrl, "https://www.example.net/nl/");
    assert.deepEqual(await resolveProperty(undefined, { url: "https://www.example.net/nlx/" }), { siteUrl: undefined, source: "default" });
    assert.deepEqual(await resolveProperty("unknown.invalid", {}), { siteUrl: "unknown.invalid", source: "passthrough", from: "unknown.invalid" });
    assert.deepEqual(await resolveProperty(undefined, { days: 28 }), { siteUrl: undefined, source: "default" });
    assert.deepEqual(await resolveProperty(undefined, { url: "https://unknown.invalid/x" }), { siteUrl: undefined, source: "default" });
    // explicit site_url wins over a URL in the arguments
    assert.equal((await resolveProperty("example.org", { url: "https://www.example.net/nl/x" })).siteUrl, "sc-domain:example.org");
  } finally {
    setPropertyCacheForTests(undefined);
  }
});
