import type { SiteEntry } from "./accounts.js";
export type ResolutionSource = "explicit" | "shorthand" | "url" | "passthrough" | "default";
export interface Resolution {
    siteUrl: string | undefined;
    source: ResolutionSource;
    /** Die Angabe, aus der aufgeloest wurde (site_url oder URL aus den Argumenten). */
    from?: string;
}
interface ParsedTarget {
    host: string;
    path: string;
}
export declare function withResolution<T>(res: Resolution, fn: () => T): T;
export declare function currentResolution(): Resolution | undefined;
/**
 * Zerlegt eine URL oder Kurzform ("example.com/nl", "https://www.example.com/nl/x", "example.org")
 * in Host und Pfad. Liefert undefined fuer alles, was keinen Host enthaelt (z. B. "/ratgeber/").
 */
export declare function parseTarget(raw: string): ParsedTarget | undefined;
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
export declare function pickProperty(target: string, properties: string[], hostFallback?: boolean): string | undefined;
/**
 * Sucht in den Argumenten eines Werkzeugs nach einer Seiten-URL mit Host:
 * `url`, `page_url`, `url_contains`, `urls[0]` und Seiten-Filter (`filters[].dimension === "page"`).
 * Reine Pfade ("/ratgeber/") zaehlen nicht - sie sagen nichts ueber die Property.
 */
export declare function urlHintsFromArgs(args: unknown): string[];
export declare function listPropertySites(): Promise<SiteEntry[]>;
export declare function listPropertyUrls(): Promise<string[]>;
/** Nur fuer Tests: Property-Liste vorgeben (siteUrls oder ganze Eintraege) bzw. Zwischenspeicher leeren. */
export declare function setPropertyCacheForTests(sites: Array<string | SiteEntry> | undefined): void;
/**
 * Plattform-Properties (API-Update 2026-12, siteUrl "sc-creator-profile:..."): Kurzformen
 * "youtube:@kanal", "youtube @kanal", "instagram/kanal" oder nur "@kanal" auf die Property
 * abbilden, deren platformProperty.handle passt (gross/klein und "@" egal). Mit Plattform muss
 * auch sie passen; nur "@kanal" muss eindeutig sein. Ohne "@" und ohne Plattform kein Treffer,
 * damit eine Domain-Kurzform nie auf ein Profil faellt.
 */
export declare function pickPlatformProperty(given: string, sites: SiteEntry[]): string | undefined;
/**
 * Bestimmt die Property eines Aufrufs. Wirft nie: Kann die Liste nicht geladen werden, geht
 * `site_url` unveraendert weiter und ohne `site_url` gilt die Vorgabe - wie vor dieser Stufe.
 */
export declare function resolveProperty(siteUrl: string | undefined, args: unknown): Promise<Resolution>;
export {};
