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

import { AsyncLocalStorage } from "node:async_hooks";
import { allAccessibleSites } from "./auth.js";
import type { SiteEntry } from "./accounts.js";

export type ResolutionSource =
  | "explicit" // site_url stimmte exakt mit einer Property ueberein
  | "shorthand" // site_url war eine Kurzform und wurde einer Property zugeordnet
  | "url" // kein site_url, Property aus einer URL im Aufruf abgeleitet
  | "passthrough" // site_url passte zu keiner bekannten Property, unveraendert weitergegeben
  | "default"; // weder site_url noch zuordenbare URL: Vorgabe der Instanz

export interface Resolution {
  siteUrl: string | undefined;
  source: ResolutionSource;
  /** Die Angabe, aus der aufgeloest wurde (site_url oder URL aus den Argumenten). */
  from?: string;
}

interface ParsedTarget {
  host: string; // ohne "www.", klein
  path: string; // beginnt mit "/", klein
}

// Wie die Property dieses Aufrufs zustande kam - withMeta() schreibt es in _meta, damit der
// Aufrufer sieht, wenn der Server aus einer Kurzform oder URL gewaehlt hat.
const resolutionContext = new AsyncLocalStorage<Resolution>();

export function withResolution<T>(res: Resolution, fn: () => T): T {
  return resolutionContext.run(res, fn);
}

export function currentResolution(): Resolution | undefined {
  return resolutionContext.getStore();
}

const stripWww = (host: string) => host.replace(/^www\./, "");

/**
 * Zerlegt eine URL oder Kurzform ("example.com/nl", "https://www.example.com/nl/x", "example.org")
 * in Host und Pfad. Liefert undefined fuer alles, was keinen Host enthaelt (z. B. "/ratgeber/").
 */
export function parseTarget(raw: string): ParsedTarget | undefined {
  const s = raw.trim();
  if (!s) return undefined;
  if (s.toLowerCase().startsWith("sc-domain:")) {
    const host = stripWww(s.slice("sc-domain:".length).trim().toLowerCase().replace(/\/.*$/, ""));
    return host ? { host, path: "/" } : undefined;
  }
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
  let u: URL;
  try {
    u = new URL(withScheme);
  } catch {
    return undefined;
  }
  // Ein Host braucht einen Punkt - sonst war es ein Pfadfragment wie "ratgeber".
  if (!u.hostname.includes(".")) return undefined;
  return { host: stripWww(u.hostname.toLowerCase()), path: (u.pathname || "/").toLowerCase() };
}

/** Pfad mit abschliessendem "/" fuer den Praefixvergleich ("/nl" passt so nicht auf "/nlx"). */
const dirPath = (p: string) => (p.endsWith("/") ? p : `${p}/`);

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
export function pickProperty(target: string, properties: string[], hostFallback = false): string | undefined {
  const t = parseTarget(target);
  if (!t) return undefined;

  let best: { site: string; score: number } | undefined;
  const sameHost: string[] = [];

  for (const site of properties) {
    const p = parseTarget(site);
    if (!p) continue;
    const isDomain = site.toLowerCase().startsWith("sc-domain:");
    let score = -1;
    if (isDomain) {
      if (t.host === p.host || t.host.endsWith(`.${p.host}`)) score = p.host.length;
    } else if (t.host === p.host) {
      sameHost.push(site);
      const propPath = dirPath(p.path);
      if (dirPath(t.path).startsWith(propPath)) score = 100_000 + propPath.length;
    }
    if (score >= 0 && (!best || score > best.score)) best = { site, score };
  }

  if (best) return best.site;
  return hostFallback && sameHost.length === 1 ? sameHost[0] : undefined;
}

/**
 * Sucht in den Argumenten eines Werkzeugs nach einer Seiten-URL mit Host:
 * `url`, `page_url`, `url_contains`, `urls[0]` und Seiten-Filter (`filters[].dimension === "page"`).
 * Reine Pfade ("/ratgeber/") zaehlen nicht - sie sagen nichts ueber die Property.
 */
export function urlHintsFromArgs(args: unknown): string[] {
  if (!args || typeof args !== "object") return [];
  const a = args as Record<string, unknown>;
  const candidates: unknown[] = [a.url, a.page_url, a.url_contains];
  if (Array.isArray(a.urls)) candidates.push(a.urls[0]);
  if (Array.isArray(a.filters)) {
    for (const f of a.filters) {
      if (f && typeof f === "object" && (f as Record<string, unknown>).dimension === "page") {
        candidates.push((f as Record<string, unknown>).expression);
      }
    }
  }
  return candidates.filter((c): c is string => typeof c === "string" && parseTarget(c) !== undefined);
}

// Property-Liste: alle Properties, die irgendein konfigurierter Account sieht
// (allAccessibleSiteUrls, je Account 10 min zwischengespeichert in accounts.ts). Welcher Account
// die gewaehlte Property dann abfragt, entscheidet wie bisher runForProperty().
let testSites: SiteEntry[] | undefined;

export async function listPropertySites(): Promise<SiteEntry[]> {
  if (testSites) return testSites;
  return allAccessibleSites();
}

export async function listPropertyUrls(): Promise<string[]> {
  return (await listPropertySites()).map((s) => s.siteUrl);
}

/** Nur fuer Tests: Property-Liste vorgeben (siteUrls oder ganze Eintraege) bzw. Zwischenspeicher leeren. */
export function setPropertyCacheForTests(sites: Array<string | SiteEntry> | undefined): void {
  testSites = sites?.map((x) => (typeof x === "string" ? { siteUrl: x, permissionLevel: null } : x));
}

const PLATFORM_ALIASES: Record<string, string> = {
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
export function pickPlatformProperty(given: string, sites: SiteEntry[]): string | undefined {
  const m = given.trim().match(/^(?:([a-z]+)\s*[:/ ]\s*)?(@?)([^\s:/]+)$/i);
  if (!m) return undefined;
  const [, platRaw, at, handleRaw] = m;
  const platform = platRaw ? PLATFORM_ALIASES[platRaw.toLowerCase()] : undefined;
  if (platRaw && !platform) return undefined;
  if (!platform && !at) return undefined;
  const handle = handleRaw.replace(/^@/, "").toLowerCase();
  const hits = sites.filter(
    (s) =>
      s.platform &&
      (s.handle ?? "").replace(/^@/, "").toLowerCase() === handle &&
      (!platform || s.platform === platform)
  );
  return hits.length === 1 ? hits[0].siteUrl : undefined;
}

/**
 * Bestimmt die Property eines Aufrufs. Wirft nie: Kann die Liste nicht geladen werden, geht
 * `site_url` unveraendert weiter und ohne `site_url` gilt die Vorgabe - wie vor dieser Stufe.
 */
export async function resolveProperty(siteUrl: string | undefined, args: unknown): Promise<Resolution> {
  const given = siteUrl?.trim();
  const hints = given ? [] : urlHintsFromArgs(args);
  if (!given && hints.length === 0) return { siteUrl: undefined, source: "default" };

  let entries: SiteEntry[];
  try {
    entries = await listPropertySites();
  } catch {
    return given ? { siteUrl: given, source: "passthrough", from: given } : { siteUrl: undefined, source: "default" };
  }

  const sites = entries.map((e) => e.siteUrl);
  if (given) {
    if (sites.includes(given)) return { siteUrl: given, source: "explicit" };
    const platformPick = pickPlatformProperty(given, entries);
    if (platformPick) return { siteUrl: platformPick, source: "shorthand", from: given };
    const picked = pickProperty(given, sites, true);
    return picked
      ? { siteUrl: picked, source: "shorthand", from: given }
      : { siteUrl: given, source: "passthrough", from: given };
  }

  for (const hint of hints) {
    const picked = pickProperty(hint, sites);
    if (picked) return { siteUrl: picked, source: "url", from: hint };
  }
  return { siteUrl: undefined, source: "default" };
}
