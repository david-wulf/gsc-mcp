import { getSearchConsoleClient, getConfig } from "./auth.js";

/**
 * GSC search types. The API defaults to "web" when type is omitted, which is
 * why every legacy tool only ever sees web data. Set this explicitly to query
 * Discover, Image, Video or News surfaces in isolation.
 */
export type SearchType =
  | "web"
  | "image"
  | "video"
  | "news"
  | "discover"
  | "googleNews"
  | "webMultimodal";

/**
 * Dimensions the API actually allows per surface. Used for a friendly guard so
 * an invalid combination fails with a clear message instead of an opaque 400.
 * (searchAppearance is special: it must be the ONLY grouping dimension.)
 *
 * webMultimodal (API update 2026-11): Google Lens, Circle to Search and image
 * uploads in Search. brandedClassification (same update) splits query-based
 * surfaces into BRANDED / NON_BRANDED; Discover and Google News carry no
 * queries, so they have no brand split either.
 */
export const ALLOWED_DIMENSIONS: Record<SearchType, string[]> = {
  web: ["query", "page", "country", "device", "date", "searchAppearance", "brandedClassification"],
  image: ["query", "page", "country", "device", "date", "searchAppearance", "brandedClassification"],
  video: ["query", "page", "country", "device", "date", "searchAppearance", "brandedClassification"],
  news: ["query", "page", "country", "device", "date", "brandedClassification"],
  webMultimodal: ["query", "page", "country", "device", "date", "searchAppearance", "brandedClassification"],
  // Discover is not query-based: no "query", no "device".
  discover: ["page", "country", "date", "searchAppearance"],
  googleNews: ["page", "country", "date"],
};

/**
 * Branded / non-branded classification (Search Analytics API update, 2026-11).
 * Google classifies each query itself; the values are BRANDED and NON_BRANDED.
 * Data exists from this day on, and only for eligible properties (top-level
 * properties with enough query volume). Other properties get no rows at all —
 * an empty answer there means "not classified", never "no brand traffic".
 */
export const BRANDED_DATA_START = "2026-02-21";
export const BRANDED_VALUES = ["BRANDED", "NON_BRANDED"] as const;
export type BrandedValue = (typeof BRANDED_VALUES)[number];
export type BrandedChoice = "branded" | "non_branded";

export const BRANDED_CAVEAT =
  `brandedClassification is Google's own classification, available from ${BRANDED_DATA_START} ` +
  "and only for eligible properties (top-level, enough query volume). Ineligible properties return " +
  "no rows: zero rows means not classified, not zero brand traffic. Queries hidden for privacy " +
  "(anonymized) are not in the query rows, so branded + non-branded can be lower than the property total.";

export interface SearchAnalyticsRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface QueryParams {
  startDate: string;
  endDate: string;
  dimensions: string[];
  /** Surface to query. Omit for "web" (the API default). */
  searchType?: SearchType;
  dimensionFilterGroups?: Array<{
    filters: Array<{
      dimension: string;
      operator: string;
      expression: string;
    }>;
    /**
     * Exact-match lists (API update 2026-11): several countries or devices in
     * one request, e.g. DACH = [deu, aut, che]. Only country and device.
     */
    filterLists?: FilterList[];
  }>;
  rowLimit?: number;
  /** Hard cap on rows fetched across all pages. Omit for no cap. */
  maxRows?: number;
  /**
   * Upstream's spelling of the same surface filter. `searchType` above is this
   * fork's older name for it; fetchAllRows reads whichever is set, so upstream
   * tools (the image suite, genai) merge without touching their call sites.
   */
  type?: SearchType;
  /**
   * "all" (default) includes fresh, not yet finalised days and matches the GSC
   * dashboard; "final" returns finalised data only.
   */
  dataState?: DataState;
  /**
   * Performance scope (API update 2026-12): "overall" (API default) or
   * "generativeAi" = only AI Overviews, AI Mode and Discover's generative AI
   * features. Only on GENAI_SURFACES, without query/searchAppearance/
   * brandedClassification, and the API returns no position.
   */
  scope?: PerformanceScope;
}

export type DataState = "final" | "all";

/**
 * Generative AI scope (Search Analytics API update 2026-12, parameter `scope`).
 * Matches the "Search / Discover generative AI performance" reports: clicks,
 * impressions and CTR from AI Overviews, AI Mode and Discover's AI features.
 * No query-level rows and no average position. Data from 2026-05-18.
 */
export type PerformanceScope = "overall" | "generativeAi";
export const GENAI_DATA_START = "2026-05-18";
export const GENAI_SURFACES = ["web", "webMultimodal", "discover"] as const;
export type GenaiSurface = (typeof GENAI_SURFACES)[number];
/** Dimensions the generative AI report offers; the surface's own limits apply on top (Discover: no device). */
export const GENAI_DIMENSIONS = ["page", "country", "device", "date"];

export const GENAI_CAVEAT =
  `scope=generativeAi counts only clicks and impressions from generative AI features (AI Overviews, AI Mode, ` +
  `Discover's AI features), from ${GENAI_DATA_START}. There is no query breakdown and no average position. ` +
  "A property or window without AI impressions returns no rows: zero rows means no AI impressions, not an error.";

export function genaiWindowNote(startDate: string): string | null {
  return startDate < GENAI_DATA_START
    ? `The window starts ${startDate}, before generative AI data exists (${GENAI_DATA_START}). ` +
        `Days before ${GENAI_DATA_START} count as zero in the AI figures, so AI shares over this window are understated.`
    : null;
}

/**
 * Validates a generative AI request before it reaches the API: surface, dimensions
 * and filter dimensions. Throws a descriptive error instead of an opaque 400.
 */
export function assertGenaiRequest(
  searchType: SearchType,
  dimensions: string[],
  filterDimensions: string[] = []
): void {
  if (!(GENAI_SURFACES as readonly string[]).includes(searchType)) {
    throw new Error(
      `scope "generativeAi" exists only for surfaces [${GENAI_SURFACES.join(", ")}], not "${searchType}".`
    );
  }
  const allowed = GENAI_DIMENSIONS.filter((d) => ALLOWED_DIMENSIONS[searchType].includes(d));
  const bad = [...new Set([...dimensions, ...filterDimensions])].filter((d) => !allowed.includes(d));
  if (bad.length > 0) {
    throw new Error(
      `scope "generativeAi" on "${searchType}" supports only [${allowed.join(", ")}] as dimensions and filters; ` +
        `not [${bad.join(", ")}]. Google offers no query-level generative AI data.`
    );
  }
}

export interface DimensionFilter {
  dimension: string;
  operator: string;
  expression: string;
}

export interface FilterList {
  dimension: "country" | "device";
  expressions: string[];
}

/** Filter for one side of the brand split; undefined means both sides. */
export function brandedFilter(branded?: BrandedChoice): DimensionFilter[] {
  if (!branded) return [];
  return [
    {
      dimension: "brandedClassification",
      operator: "equals",
      expression: branded === "branded" ? "BRANDED" : "NON_BRANDED",
    },
  ];
}

/**
 * Normalises and checks filters before they reach the API, so the rules of the
 * 2026-11 update fail with a clear message instead of an opaque 400:
 * - brandedClassification takes only `equals` with BRANDED or NON_BRANDED,
 * - it cannot be combined with a query filter in the same request,
 * - the same dimension may not appear in both filters and filterLists.
 * Returns the filters with brandedClassification values upper-cased.
 */
export function normaliseFilters(
  filters: DimensionFilter[],
  filterLists: FilterList[] = [],
  searchType: SearchType = "web"
): DimensionFilter[] {
  const out = filters.map((f) => {
    if (f.dimension !== "brandedClassification") return f;
    if (!ALLOWED_DIMENSIONS[searchType].includes("brandedClassification")) {
      throw new Error(
        `searchType "${searchType}" has no queries and therefore no brandedClassification.`
      );
    }
    if (f.operator !== "equals") {
      throw new Error(
        `brandedClassification only supports the operator "equals" (got "${f.operator}"). ` +
          `For the other side of the split, filter on the other value.`
      );
    }
    const value = f.expression.toUpperCase().replace(/[\s-]/g, "_");
    if (!(BRANDED_VALUES as readonly string[]).includes(value)) {
      throw new Error(
        `brandedClassification must be BRANDED or NON_BRANDED, got "${f.expression}".`
      );
    }
    return { ...f, expression: value };
  });

  const hasBranded = out.some((f) => f.dimension === "brandedClassification");
  const hasQueryFilter = out.some((f) => f.dimension === "query");
  if (hasBranded && hasQueryFilter) {
    throw new Error(
      "The API does not allow a brandedClassification filter together with a query filter. " +
        "Group by query instead and filter the rows, or drop one of the two filters."
    );
  }

  for (const list of filterLists) {
    if (out.some((f) => f.dimension === list.dimension)) {
      throw new Error(
        `"${list.dimension}" is used both as a filter and as a list. Use one of the two.`
      );
    }
  }
  return out;
}

/**
 * Builds filterLists for several devices and/or countries (API update
 * 2026-11). A single value works too; it is the same as an equals filter.
 */
export function deviceCountryLists(
  devices: string[] = [],
  countries: string[] = [],
  searchType: SearchType = "web"
): FilterList[] {
  const lists: FilterList[] = [];
  if (devices.length > 0) {
    if (!ALLOWED_DIMENSIONS[searchType].includes("device")) {
      throw new Error(`searchType "${searchType}" has no device dimension, so it cannot be filtered by device.`);
    }
    const upper = [...new Set(devices.map((d) => d.toUpperCase()))];
    const bad = upper.filter((d) => !(DEVICES as readonly string[]).includes(d));
    if (bad.length > 0) {
      throw new Error(`Unknown device(s) ${bad.join(", ")}. Allowed: ${DEVICES.join(", ")}.`);
    }
    lists.push({ dimension: "device", expressions: upper });
  }
  if (countries.length > 0) {
    const lower = [...new Set(countries.map((c) => c.toLowerCase()))];
    const bad = lower.filter((c) => !/^[a-z]{3}$/.test(c));
    if (bad.length > 0) {
      throw new Error(
        `Countries must be ISO-3166-1 alpha-3 codes such as deu, aut, che - got ${bad.join(", ")}.`
      );
    }
    lists.push({ dimension: "country", expressions: lower });
  }
  return lists;
}

/** Note for a response whose window starts before brand data exists. */
export function brandedWindowNote(startDate: string): string | null {
  return startDate < BRANDED_DATA_START
    ? `The window starts ${startDate}, before brand data exists (${BRANDED_DATA_START}). ` +
        `Days before ${BRANDED_DATA_START} carry no brandedClassification, so they are missing from branded/non-branded figures.`
    : null;
}

/**
 * Validates that the requested dimensions are legal for the chosen surface.
 * Throws a descriptive error instead of letting the API return a generic 400.
 */
export function assertValidDimensions(searchType: SearchType, dimensions: string[]): void {
  const allowed = ALLOWED_DIMENSIONS[searchType];
  const invalid = dimensions.filter((d) => !allowed.includes(d));
  if (invalid.length > 0) {
    throw new Error(
      `Dimension(s) [${invalid.join(", ")}] are not supported for searchType "${searchType}". ` +
        `Allowed: [${allowed.join(", ")}].`
    );
  }
  if (dimensions.includes("searchAppearance") && dimensions.length > 1) {
    throw new Error(
      `"searchAppearance" must be the only grouping dimension. ` +
        `To break a single appearance down by page/query, filter on searchAppearance instead.`
    );
  }
}

/**
 * CTR-Erwartung pro Position.
 *
 * Die Studientabelle unten stammt aus einer branchenweiten Auswertung fremder
 * Seiten. Sie ist nur der Rueckfall: gemessen an einer Content-Property liegt die
 * echte CTR auf Position 1 bei 3,5 % gegen die 28,5 % der Tabelle - Faktor 8. Wer
 * dagegen bewertet, stempelt fast jede Seite als unterdurchschnittlich und sagt
 * damit etwas ueber die Studie, nicht ueber die Seite.
 *
 * Deshalb bauen die Tools ihre Kurve aus den Zeilen, die sie ohnehin schon geholt
 * haben, und greifen nur dann auf die Tabelle zurueck, wenn ein Rang zu wenig
 * Volumen fuer eine belastbare Messung hat.
 */
export const STUDY_CTR_BY_POSITION = [
  0.285, 0.157, 0.11, 0.08, 0.072, 0.051, 0.04, 0.032, 0.028, 0.025,
];

export function studyCtrAt(position: number): number {
  if (position <= 0) return STUDY_CTR_BY_POSITION[0];
  if (position <= 10) return STUDY_CTR_BY_POSITION[Math.floor(position) - 1];
  return Math.max(0.005, 0.025 - (position - 10) * 0.002);
}

export type CtrSource = "measured" | "study";

export interface ClickCurve {
  /** Rang -> gemessene CTR als Anteil (0-1). */
  byRank: Map<number, number>;
  /** Woraus die Kurve gebaut wurde, damit das Ergebnis einordbar bleibt. */
  basis: string;
  ranksMeasured: number;
  impressionsConsidered: number;
}

/**
 * Baut die CTR-pro-Rang-Kurve aus bereits geholten Zeilen.
 *
 * CTR je Rang ist Summe der Klicks durch Summe der Impressionen, nie ein Mittel
 * aus Verhaeltnissen - sonst zaehlt eine Zeile mit drei Impressionen so viel wie
 * eine mit dreissigtausend. Auf ungefilterten Zeilen aufrufen: baut man die Kurve
 * erst nach einem Impressionsfilter, ist sie nach oben verzerrt.
 */
export function buildClickCurve(
  rows: SearchAnalyticsRow[],
  basis: string,
  minImpressionsPerRank: number = 100
): ClickCurve {
  const buckets = new Map<number, { clicks: number; impressions: number }>();
  let impressionsConsidered = 0;

  for (const row of rows) {
    if (!row.impressions) continue;
    const rank = Math.max(1, Math.round(row.position));
    const bucket = buckets.get(rank) || { clicks: 0, impressions: 0 };
    bucket.clicks += row.clicks;
    bucket.impressions += row.impressions;
    buckets.set(rank, bucket);
    impressionsConsidered += row.impressions;
  }

  const byRank = new Map<number, number>();
  for (const [rank, bucket] of buckets) {
    if (bucket.impressions < minImpressionsPerRank) continue;
    byRank.set(rank, bucket.clicks / bucket.impressions);
  }

  return { byRank, basis, ranksMeasured: byRank.size, impressionsConsidered };
}

/** Gemessene CTR fuer diesen Rang, sonst die Studientabelle. */
export function expectedCtr(
  position: number,
  curve?: ClickCurve
): { ctr: number; source: CtrSource } {
  const rank = Math.max(1, Math.round(position));
  const measured = curve?.byRank.get(rank);
  if (measured !== undefined) return { ctr: measured, source: "measured" };
  return { ctr: studyCtrAt(position), source: "study" };
}

/** Devices as the API spells them in dimension filters. */
export const DEVICES = ["MOBILE", "DESKTOP", "TABLET"] as const;
export type Device = (typeof DEVICES)[number];

/**
 * Dimension filters for device and country.
 *
 * Both are optional, and unset means unfiltered - every tool keeps returning
 * all devices and all countries unless asked otherwise.
 *
 * Discover has no device dimension (see ALLOWED_DIMENSIONS), so filtering by
 * device there is impossible rather than merely empty. That fails loudly.
 */
export function deviceCountryFilters(
  device?: string,
  country?: string,
  searchType: SearchType = "web"
): Array<{ dimension: string; operator: string; expression: string }> {
  const filters: Array<{ dimension: string; operator: string; expression: string }> = [];

  if (device) {
    if (!ALLOWED_DIMENSIONS[searchType].includes("device")) {
      throw new Error(
        `searchType "${searchType}" has no device dimension, so it cannot be filtered by device. ` +
          `Allowed dimensions: [${ALLOWED_DIMENSIONS[searchType].join(", ")}].`
      );
    }
    const upper = device.toUpperCase() as Device;
    if (!DEVICES.includes(upper)) {
      throw new Error(`Unknown device "${device}". Allowed: ${DEVICES.join(", ")}.`);
    }
    filters.push({ dimension: "device", operator: "equals", expression: upper });
  }

  if (country) {
    const lower = country.toLowerCase();
    if (!/^[a-z]{3}$/.test(lower)) {
      throw new Error(
        `Country must be an ISO-3166-1 alpha-3 code such as deu, aut, che or usa - got "${country}".`
      );
    }
    filters.push({ dimension: "country", operator: "equals", expression: lower });
  }

  return filters;
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function getDateRange(days: number): { startDate: string; endDate: string } {
  const end = new Date();
  end.setDate(end.getDate() - 1); // yesterday (latest available)
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  return {
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
}

export interface DateRange {
  startDate: string;
  endDate: string;
  /** Inclusive length of the range in days. */
  days: number;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseIsoDate(value: string, label: string): Date {
  if (!ISO_DATE.test(value)) {
    throw new Error(`${label} must be a date in YYYY-MM-DD format, got "${value}".`);
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Date.UTC silently rolls 2026-02-30 over to March; reject that instead.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new Error(`${label} "${value}" is not a valid calendar date.`);
  }
  return date;
}

/**
 * Resolves the reporting window of a tool call. An explicit start_date/end_date
 * pair (YYYY-MM-DD, both inclusive) wins over `days`, so a calendar month can be
 * queried exactly; without it the window is the last `days` days ending
 * yesterday, as before. Both dates must be given together.
 */
export function resolveDateRange(days: number, startDate?: string, endDate?: string): DateRange {
  const hasStart = startDate !== undefined && startDate !== "";
  const hasEnd = endDate !== undefined && endDate !== "";
  if (hasStart !== hasEnd) {
    throw new Error(
      "start_date and end_date must be given together (YYYY-MM-DD, both inclusive). " +
        "Omit both to use days instead."
    );
  }
  if (!hasStart) {
    return { ...getDateRange(days), days };
  }
  const start = parseIsoDate(startDate!, "start_date");
  const end = parseIsoDate(endDate!, "end_date");
  if (start > end) {
    throw new Error(`start_date ${startDate} lies after end_date ${endDate}.`);
  }
  return {
    startDate: startDate!,
    endDate: endDate!,
    days: Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1,
  };
}

/** The range of the same length that ends the day before `range` starts. */
export function precedingDateRange(range: DateRange): DateRange {
  const start = parseIsoDate(range.startDate, "startDate");
  const priorEnd = new Date(start.getTime() - DAY_MS);
  const priorStart = new Date(priorEnd.getTime() - (range.days - 1) * DAY_MS);
  return {
    startDate: priorStart.toISOString().split("T")[0],
    endDate: priorEnd.toISOString().split("T")[0],
    days: range.days,
  };
}

export function getPriorDateRange(days: number): { startDate: string; endDate: string } {
  const currentEnd = new Date();
  currentEnd.setDate(currentEnd.getDate() - 1);
  const currentStart = new Date(currentEnd);
  currentStart.setDate(currentStart.getDate() - days + 1);

  const priorEnd = new Date(currentStart);
  priorEnd.setDate(priorEnd.getDate() - 1);
  const priorStart = new Date(priorEnd);
  priorStart.setDate(priorStart.getDate() - days + 1);

  return {
    startDate: formatDate(priorStart),
    endDate: formatDate(priorEnd),
  };
}

/**
 * Fetches all rows from the Search Analytics API with automatic pagination.
 * Uses dataState: 'all' so data matches the GSC dashboard exactly.
 */
export async function fetchAllRows(params: QueryParams): Promise<SearchAnalyticsRow[]> {
  const client = await getSearchConsoleClient();
  const { siteUrl } = getConfig();
  const allRows: SearchAnalyticsRow[] = [];
  const pageSize = params.rowLimit || 25000;
  let startRow = 0;

  while (true) {
    const response = await client.searchanalytics.query({
      siteUrl,
      requestBody: {
        startDate: params.startDate,
        endDate: params.endDate,
        dimensions: params.dimensions,
        // Both spellings of the surface filter feed one API field. Undefined
        // means the API default, "web".
        type: params.type ?? params.searchType,
        // googleapis 176 predates filterLists (API update 2026-11); the field
        // goes through as-is, so the group type is widened here only.
        dimensionFilterGroups: params.dimensionFilterGroups as
          | Array<{ filters: DimensionFilter[] }>
          | undefined,
        rowLimit: pageSize,
        startRow,
        dataState: params.dataState ?? "all",
        // googleapis 176 predates `scope` (API update 2026-12). Sent only for
        // generativeAi, so every other request stays byte-identical.
        ...(params.scope === "generativeAi" ? { scope: "generativeAi" } : {}),
      } as Record<string, unknown>,
    });

    const rows = response.data.rows;
    if (!rows || rows.length === 0) break;

    for (const row of rows) {
      allRows.push({
        keys: row.keys || [],
        clicks: row.clicks || 0,
        impressions: row.impressions || 0,
        ctr: row.ctr || 0,
        position: row.position || 0,
      });
    }

    if (rows.length < pageSize) break;
    if (params.maxRows && allRows.length >= params.maxRows) break;
    startRow += pageSize;
  }

  return params.maxRows ? allRows.slice(0, params.maxRows) : allRows;
}
