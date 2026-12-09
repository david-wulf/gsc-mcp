// Offline tests for the API update 2026-12: the generative AI scope and platform properties.
// Run with `npm test`. No credentials needed.
import { test } from "node:test";
import assert from "node:assert/strict";

import { assertGenaiRequest, genaiWindowNote, GENAI_DATA_START } from "../dist/analytics.js";
import { joinByKey, buildGenaiSeries } from "../dist/tools/genai-performance.js";
import { toSiteEntry } from "../dist/accounts.js";
import { pickPlatformProperty, resolveProperty, setPropertyCacheForTests } from "../dist/property-resolver.js";

const row = (key, clicks, impressions) => ({ keys: [key], clicks, impressions, ctr: 0, position: 0 });

test("assertGenaiRequest: only web, webMultimodal, discover", () => {
  assert.doesNotThrow(() => assertGenaiRequest("web", ["page"]));
  assert.doesNotThrow(() => assertGenaiRequest("webMultimodal", ["country", "device", "date"]));
  assert.doesNotThrow(() => assertGenaiRequest("discover", ["page", "date"]));
  assert.throws(() => assertGenaiRequest("image", ["page"]), /only for surfaces/);
  assert.throws(() => assertGenaiRequest("news", []), /only for surfaces/);
});

test("assertGenaiRequest: no query, searchAppearance, brandedClassification; Discover has no device", () => {
  assert.throws(() => assertGenaiRequest("web", ["query"]), /query/);
  assert.throws(() => assertGenaiRequest("web", ["searchAppearance"]), /searchAppearance/);
  assert.throws(() => assertGenaiRequest("web", ["page"], ["brandedClassification"]), /brandedClassification/);
  assert.throws(() => assertGenaiRequest("discover", ["device"]), /device/);
  assert.throws(() => assertGenaiRequest("discover", [], ["device"]), /device/);
});

test("genaiWindowNote: only before the data start", () => {
  assert.equal(genaiWindowNote(GENAI_DATA_START), null);
  assert.match(genaiWindowNote("2026-05-01"), /before generative AI data exists/);
});

test("joinByKey: AI against overall per key, sorted by AI clicks, limited", () => {
  const ai = [row("/a", 5, 100), row("/b", 9, 50), row("/c", 0, 10)];
  const overall = [row("/a", 50, 1000), row("/b", 30, 200), row("/d", 99, 999)];
  const out = joinByKey(ai, overall, 2);
  assert.equal(out.length, 2);
  assert.equal(out[0].key, "/b");
  assert.equal(out[0].clickShare, 30);
  assert.equal(out[0].impressionShare, 25);
  assert.deepEqual(out[0].overall, { clicks: 30, impressions: 200, ctr: 15 });
  assert.equal(out[1].key, "/a");
  assert.equal(out[1].ctr, 5);
});

test("joinByKey: AI key without overall row gets share 0, not a division error", () => {
  const out = joinByKey([row("/x", 1, 10)], [], 5);
  assert.equal(out[0].clickShare, 0);
  assert.equal(out[0].overall.impressions, 0);
});

test("buildGenaiSeries: month buckets, clipped dates, shares", () => {
  const ai = [row("2026-06-29", 1, 10), row("2026-07-01", 2, 20)];
  const overall = [row("2026-06-29", 10, 100), row("2026-06-30", 10, 100), row("2026-07-01", 4, 80)];
  const s = buildGenaiSeries(ai, overall, "month");
  assert.equal(s.length, 2);
  assert.equal(s[0].bucket, "2026-06");
  assert.equal(s[0].startDate, "2026-06-29");
  assert.equal(s[0].endDate, "2026-06-30");
  assert.equal(s[0].generativeAi.impressionShare, 5);
  assert.equal(s[1].generativeAi.clickShare, 50);
});

test("toSiteEntry: platform property carries platform and handle; websites stay unchanged", () => {
  const p = toSiteEntry({
    siteUrl: "sc-creator-profile:abc123",
    permissionLevel: "siteOwner",
    platformProperty: { platform: "YOUTUBE", handle: "@MeinKanal" },
  });
  assert.deepEqual(p, { siteUrl: "sc-creator-profile:abc123", permissionLevel: "siteOwner", platform: "YOUTUBE", handle: "@MeinKanal" });
  const w = toSiteEntry({ siteUrl: "sc-domain:example.org", permissionLevel: "siteFullUser" });
  assert.deepEqual(w, { siteUrl: "sc-domain:example.org", permissionLevel: "siteFullUser" });
  const noInfo = toSiteEntry({ siteUrl: "sc-creator-profile:zzz", permissionLevel: "siteOwner" });
  assert.equal(noInfo.platform, null);
});

const SITES = [
  { siteUrl: "sc-domain:example.org", permissionLevel: "siteOwner" },
  { siteUrl: "sc-creator-profile:yt1", permissionLevel: "siteOwner", platform: "YOUTUBE", handle: "@MeinKanal" },
  { siteUrl: "sc-creator-profile:ig1", permissionLevel: "siteOwner", platform: "INSTAGRAM", handle: "meinkanal" },
  { siteUrl: "sc-creator-profile:tt1", permissionLevel: "siteOwner", platform: "TIKTOK", handle: "@solo" },
];

test("pickPlatformProperty: platform plus handle, case and @ ignored", () => {
  assert.equal(pickPlatformProperty("youtube:@meinkanal", SITES), "sc-creator-profile:yt1");
  assert.equal(pickPlatformProperty("YouTube @MeinKanal", SITES), "sc-creator-profile:yt1");
  assert.equal(pickPlatformProperty("ig/meinkanal", SITES), "sc-creator-profile:ig1");
  assert.equal(pickPlatformProperty("instagram:@MeinKanal", SITES), "sc-creator-profile:ig1");
});

test("pickPlatformProperty: bare @handle only when unique; domains never match", () => {
  assert.equal(pickPlatformProperty("@solo", SITES), "sc-creator-profile:tt1");
  assert.equal(pickPlatformProperty("@meinkanal", SITES), undefined); // YouTube and Instagram
  assert.equal(pickPlatformProperty("example.org", SITES), undefined);
  assert.equal(pickPlatformProperty("sc-domain:example.org", SITES), undefined);
  assert.equal(pickPlatformProperty("x:@unbekannt", SITES), undefined);
  assert.equal(pickPlatformProperty("blog/meinkanal", SITES), undefined);
});

test("resolveProperty: handle short form and exact sc-creator-profile URL", async () => {
  setPropertyCacheForTests(SITES);
  try {
    assert.deepEqual(await resolveProperty("youtube:@meinkanal", {}), {
      siteUrl: "sc-creator-profile:yt1",
      source: "shorthand",
      from: "youtube:@meinkanal",
    });
    assert.deepEqual(await resolveProperty("sc-creator-profile:ig1", {}), { siteUrl: "sc-creator-profile:ig1", source: "explicit" });
    assert.equal((await resolveProperty("example.org", {})).siteUrl, "sc-domain:example.org");
  } finally {
    setPropertyCacheForTests(undefined);
  }
});
