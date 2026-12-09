"use strict";
// Automatische Property-Wahl je Aufruf.
//
// Ohne diese Stufe musste der Aufrufer die GSC-Property exakt so angeben, wie Google sie fuehrt
// (`sc-domain:example.com` oder `https://www.example.com/nl/`). Jetzt reicht eine Kurzform in
// `site_url` ("example.com/nl", "www.example.com", "example.org") - oder gar nichts, wenn der
// Aufruf eine Seiten-URL traegt (`url`, ein Seiten-Filter, `url_contains` mit Host). Der Server
// gleicht das gegen die Properties ab, die die Zugangsdaten sehen (sites.list), und nimmt die
// spezifischste passende: URL-Praefix-Property vor Domain-Property, laengeres Praefix vor kuerzerem.
//
// Was nicht eindeutig zuzuordnen ist, bleibt wie vorher: eine unbekannte Angabe geht unveraendert an
// Google (dessen Fehler nennt die Ursache), ohne jeden Hinweis gilt die Vorgabe GSC_SITE_URL.
Object.defineProperty(exports, "__esModule", { value: true });
exports.withResolution = withResolution;
exports.currentResolution = currentResolution;
exports.parseTarget = parseTarget;
exports.pickProperty = pickProperty;
exports.urlHintsFromArgs = urlHintsFromArgs;
exports.listPropertySites = listPropertySites;
exports.listPropertyUrls = listPropertyUrls;
exports.setPropertyCacheForTests = setPropertyCacheForTests;
exports.pickPlatformProperty = pickPlatformProperty;
exports.resolveProperty = resolveProperty;
const node_async_hooks_1 = require("node:async_hooks");
const auth_js_1 = require("./auth.js");
// Wie die Property dieses Aufrufs zustande kam - withMeta() schreibt es in _meta, damit der
// Aufrufer sieht, wenn der Server aus einer Kurzform oder URL gewaehlt hat.
const resolutionContext = new node_async_hooks_1.AsyncLocalStorage();
function withResolution(res, fn) {
    return resolutionContext.run(res, fn);
}
function currentResolution() {
    return resolutionContext.getStore();
}
const stripWww = (host) => host.replace(/^www\./, "");
/**
 * Zerlegt eine URL oder Kurzform ("example.com/nl", "https://www.example.com/nl/x", "example.org")
 * in Host und Pfad. Liefert undefined fuer alles, was keinen Host enthaelt (z. B. "/ratgeber/").
 */
function parseTarget(raw) {
    const s = raw.trim();
    if (!s)
        return undefined;
    if (s.toLowerCase().startsWith("sc-domain:")) {
        const host = stripWww(s.slice("sc-domain:".length).trim().toLowerCase().replace(/\/.*$/, ""));
        return host ? { host, path: "/" } : undefined;
    }
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
    let u;
    try {
        u = new URL(withScheme);
    }
    catch {
        return undefined;
    }
    // Ein Host braucht einen Punkt - sonst war es ein Pfadfragment wie "ratgeber".
    if (!u.hostname.includes("."))
        return undefined;
    return { host: stripWww(u.hostname.toLowerCase()), path: (u.pathname || "/").toLowerCase() };
}
/** Pfad mit abschliessendem "/" fuer den Praefixvergleich ("/nl" passt so nicht auf "/nlx"). */
const dirPath = (p) => (p.endsWith("/") ? p : `${p}/`);
/**
 * Waehlt aus `properties` die spezifischste Property fuer `target`.
 * - URL-Praefix-Property: gleicher Host (www egal, Schema egal), Pfad des Ziels beginnt mit ihrem Pfad.
 *   Eine Kurzform ohne abschliessenden Schraegstrich ("example.com/nl") passt auf "/nl/".
 * - Domain-Property: Host gleich oder Subdomain.
 * Praefix schlaegt Domain, laengerer Pfad schlaegt kuerzeren. Mit `hostFallback` (nur fuer Kurzformen
 * in site_url): passt nichts, aber gibt es auf demselben Host genau eine Property, wird diese genommen
 * ("example.net" -> "https://www.example.net/nl/"). Fuer Seiten-URLs nicht - eine URL ausserhalb der
 * Property liefert dort keine Daten.
 */
function pickProperty(target, properties, hostFallback = false) {
    const t = parseTarget(target);
    if (!t)
        return undefined;
    let best;
    const sameHost = [];
    for (const site of properties) {
        const p = parseTarget(site);
        if (!p)
            continue;
        const isDomain = site.toLowerCase().startsWith("sc-domain:");
        let score = -1;
        if (isDomain) {
            if (t.host === p.host || t.host.endsWith(`.${p.host}`))
                score = p.host.length;
        }
        else if (t.host === p.host) {
            sameHost.push(site);
            const propPath = dirPath(p.path);
            if (dirPath(t.path).startsWith(propPath))
                score = 100_000 + propPath.length;
        }
        if (score >= 0 && (!best || score > best.score))
            best = { site, score };
    }
    if (best)
        return best.site;
    return hostFallback && sameHost.length === 1 ? sameHost[0] : undefined;
}
/**
 * Sucht in den Argumenten eines Werkzeugs nach einer Seiten-URL mit Host:
 * `url`, `page_url`, `url_contains`, `urls[0]` und Seiten-Filter (`filters[].dimension === "page"`).
 * Reine Pfade ("/ratgeber/") zaehlen nicht - sie sagen nichts ueber die Property.
 */
function urlHintsFromArgs(args) {
    if (!args || typeof args !== "object")
        return [];
    const a = args;
    const candidates = [a.url, a.page_url, a.url_contains];
    if (Array.isArray(a.urls))
        candidates.push(a.urls[0]);
    if (Array.isArray(a.filters)) {
        for (const f of a.filters) {
            if (f && typeof f === "object" && f.dimension === "page") {
                candidates.push(f.expression);
            }
        }
    }
    return candidates.filter((c) => typeof c === "string" && parseTarget(c) !== undefined);
}
// Property-Liste: alle Properties, die irgendein konfigurierter Account sieht
// (allAccessibleSiteUrls, je Account 10 min zwischengespeichert in accounts.ts). Welcher Account
// die gewaehlte Property dann abfragt, entscheidet wie bisher runForProperty().
let testSites;
async function listPropertySites() {
    if (testSites)
        return testSites;
    return (0, auth_js_1.allAccessibleSites)();
}
async function listPropertyUrls() {
    return (await listPropertySites()).map((s) => s.siteUrl);
}
/** Nur fuer Tests: Property-Liste vorgeben (siteUrls oder ganze Eintraege) bzw. Zwischenspeicher leeren. */
function setPropertyCacheForTests(sites) {
    testSites = sites?.map((x) => (typeof x === "string" ? { siteUrl: x, permissionLevel: null } : x));
}
const PLATFORM_ALIASES = {
    youtube: "YOUTUBE", yt: "YOUTUBE",
    instagram: "INSTAGRAM", insta: "INSTAGRAM", ig: "INSTAGRAM",
    tiktok: "TIKTOK",
    x: "X", twitter: "X",
};
/**
 * Plattform-Properties (API-Update 2026-12, siteUrl "sc-creator-profile:..."): Kurzformen
 * "youtube:@kanal", "youtube @kanal", "instagram/kanal" oder nur "@kanal" auf die Property
 * abbilden, deren platformProperty.handle passt (gross/klein und "@" egal). Mit Plattform muss
 * auch sie passen; nur "@kanal" muss eindeutig sein. Ohne "@" und ohne Plattform kein Treffer,
 * damit eine Domain-Kurzform nie auf ein Profil faellt.
 */
function pickPlatformProperty(given, sites) {
    const m = given.trim().match(/^(?:([a-z]+)\s*[:/ ]\s*)?(@?)([^\s:/]+)$/i);
    if (!m)
        return undefined;
    const [, platRaw, at, handleRaw] = m;
    const platform = platRaw ? PLATFORM_ALIASES[platRaw.toLowerCase()] : undefined;
    if (platRaw && !platform)
        return undefined;
    if (!platform && !at)
        return undefined;
    const handle = handleRaw.replace(/^@/, "").toLowerCase();
    const hits = sites.filter((s) => s.platform &&
        (s.handle ?? "").replace(/^@/, "").toLowerCase() === handle &&
        (!platform || s.platform === platform));
    return hits.length === 1 ? hits[0].siteUrl : undefined;
}
/**
 * Bestimmt die Property eines Aufrufs. Wirft nie: Kann die Liste nicht geladen werden, geht
 * `site_url` unveraendert weiter und ohne `site_url` gilt die Vorgabe - wie vor dieser Stufe.
 */
async function resolveProperty(siteUrl, args) {
    const given = siteUrl?.trim();
    const hints = given ? [] : urlHintsFromArgs(args);
    if (!given && hints.length === 0)
        return { siteUrl: undefined, source: "default" };
    let entries;
    try {
        entries = await listPropertySites();
    }
    catch {
        return given ? { siteUrl: given, source: "passthrough", from: given } : { siteUrl: undefined, source: "default" };
    }
    const sites = entries.map((e) => e.siteUrl);
    if (given) {
        if (sites.includes(given))
            return { siteUrl: given, source: "explicit" };
        const platformPick = pickPlatformProperty(given, entries);
        if (platformPick)
            return { siteUrl: platformPick, source: "shorthand", from: given };
        const picked = pickProperty(given, sites, true);
        return picked
            ? { siteUrl: picked, source: "shorthand", from: given }
            : { siteUrl: given, source: "passthrough", from: given };
    }
    for (const hint of hints) {
        const picked = pickProperty(hint, sites);
        if (picked)
            return { siteUrl: picked, source: "url", from: hint };
    }
    return { siteUrl: undefined, source: "default" };
}
