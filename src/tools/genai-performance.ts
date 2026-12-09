import {
  fetchAllRows,
  resolveDateRange,
  precedingDateRange,
  SearchAnalyticsRow,
  DataState,
  DateRange,
  DimensionFilter,
  FilterList,
  deviceCountryLists,
  normaliseFilters,
  assertGenaiRequest,
  GenaiSurface,
  GENAI_CAVEAT,
  GENAI_DATA_START,
  genaiWindowNote,
  ALLOWED_DIMENSIONS,
  QueryParams,
} from "../analytics.js";
import { bucketOf } from "./branded-analysis.js";

/**
 * Generative AI performance (Search Analytics API update 2026-12, scope=generativeAi).
 *
 * Reads the same numbers as Search Console's "Search / Discover generative AI performance"
 * reports - clicks, impressions and CTR from AI Overviews, AI Mode and Discover's AI features -
 * and sets them against the overall figures of the same surface and window, so the AI share is
 * visible. The API has no query dimension and no average position for this scope; this tool does
 * not invent either. Page shares compare each page's AI figures with its overall figures.
 */

export type GenaiGranularity = "none" | "day" | "week" | "month";

interface Metrics {
  clicks: number;
  impressions: number;
  /** Percent, two decimals. */
  ctr: number;
}

interface WithShare extends Metrics {
  /** AI clicks as percent of overall clicks. */
  clickShare: number;
  /** AI impressions as percent of overall impressions. */
  impressionShare: number;
}

interface Totals {
  overall: Metrics;
  generativeAi: WithShare;
}

interface SeriesPoint {
  bucket: string;
  startDate: string;
  endDate: string;
  overall: Metrics;
  generativeAi: WithShare;
}

interface KeyedRow extends WithShare {
  key: string;
  overall: Metrics;
}

export interface GenaiPerformanceResult {
  period: DateRange;
  surface: GenaiSurface;
  current: Totals;
  previous: { period: DateRange; totals: Totals } | null;
  change: {
    aiClicks: number;
    aiClicksPercent: number | null;
    aiImpressions: number;
    aiImpressionsPercent: number | null;
    aiImpressionSharePoints: number;
  } | null;
  series: SeriesPoint[] | null;
  topPages: KeyedRow[];
  countries: KeyedRow[];
  devices: KeyedRow[] | null;
  scope: { urlContains: string | null; filterLists: FilterList[]; dataState: DataState };
  notes: string[];
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;
const share = (part: number, whole: number) => (whole > 0 ? round((part / whole) * 100, 2) : 0);
const pct = (a: number, b: number) => (b > 0 ? round(((a - b) / b) * 100, 1) : null);

function sum(rows: SearchAnalyticsRow[]): Metrics {
  let clicks = 0;
  let impressions = 0;
  for (const r of rows) {
    clicks += r.clicks;
    impressions += r.impressions;
  }
  return { clicks, impressions, ctr: impressions > 0 ? round((clicks / impressions) * 100, 2) : 0 };
}

function withShare(ai: Metrics, overall: Metrics): WithShare {
  return {
    ...ai,
    clickShare: share(ai.clicks, overall.clicks),
    impressionShare: share(ai.impressions, overall.impressions),
  };
}

/** Joins AI rows with overall rows on the first key; sorted by AI clicks, then AI impressions. */
export function joinByKey(ai: SearchAnalyticsRow[], overall: SearchAnalyticsRow[], limit: number): KeyedRow[] {
  const overallByKey = new Map<string, SearchAnalyticsRow[]>();
  for (const r of overall) {
    const k = r.keys[0];
    overallByKey.set(k, [...(overallByKey.get(k) ?? []), r]);
  }
  const aiByKey = new Map<string, SearchAnalyticsRow[]>();
  for (const r of ai) {
    const k = r.keys[0];
    aiByKey.set(k, [...(aiByKey.get(k) ?? []), r]);
  }
  return [...aiByKey.entries()]
    .map(([key, rows]) => {
      const a = sum(rows);
      const o = sum(overallByKey.get(key) ?? []);
      return { key, ...withShare(a, o), overall: o };
    })
    .sort((x, y) => y.clicks - x.clicks || y.impressions - x.impressions)
    .slice(0, limit);
}

/** Series from rows keyed by date, AI against overall, clipped to the window. */
export function buildGenaiSeries(
  ai: SearchAnalyticsRow[],
  overall: SearchAnalyticsRow[],
  granularity: Exclude<GenaiGranularity, "none">
): SeriesPoint[] {
  type Bucket = { dates: string[]; ai: SearchAnalyticsRow[]; overall: SearchAnalyticsRow[] };
  const buckets = new Map<string, Bucket>();
  const add = (r: SearchAnalyticsRow, side: "ai" | "overall") => {
    const date = r.keys[0];
    const key = bucketOf(date, granularity);
    const b = buckets.get(key) ?? { dates: [], ai: [], overall: [] };
    b.dates.push(date);
    b[side].push(r);
    buckets.set(key, b);
  };
  ai.forEach((r) => add(r, "ai"));
  overall.forEach((r) => add(r, "overall"));
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, b]) => {
      const dates = [...b.dates].sort();
      const o = sum(b.overall);
      return {
        bucket,
        startDate: dates[0],
        endDate: dates[dates.length - 1],
        overall: o,
        generativeAi: withShare(sum(b.ai), o),
      };
    });
}

export interface GenaiPerformanceOptions {
  days?: number;
  startDate?: string;
  endDate?: string;
  surface?: GenaiSurface;
  comparePrevious?: boolean;
  granularity?: GenaiGranularity;
  topPages?: number;
  urlContains?: string;
  devices?: string[];
  countries?: string[];
  dataState?: DataState;
}

export async function genaiPerformance(options: GenaiPerformanceOptions = {}): Promise<GenaiPerformanceResult> {
  const {
    days = 28,
    startDate,
    endDate,
    surface = "web",
    comparePrevious = true,
    granularity = "none",
    topPages = 20,
    urlContains,
    devices = [],
    countries = [],
    dataState = "all",
  } = options;

  const filterDims = [
    ...(urlContains ? ["page"] : []),
    ...(devices.length ? ["device"] : []),
    ...(countries.length ? ["country"] : []),
  ];
  assertGenaiRequest(surface, [], filterDims);

  const period = resolveDateRange(days, startDate, endDate);
  const filterLists = deviceCountryLists(devices, countries, surface);
  const filters: DimensionFilter[] = normaliseFilters(
    urlContains ? [{ dimension: "page", operator: "contains", expression: urlContains }] : [],
    filterLists,
    surface
  );
  const dimensionFilterGroups =
    filters.length > 0 || filterLists.length > 0
      ? [{ filters, ...(filterLists.length > 0 ? { filterLists } : {}) }]
      : undefined;

  const q = (range: DateRange, dimensions: string[], ai: boolean): Promise<SearchAnalyticsRow[]> => {
    const params: QueryParams = {
      startDate: range.startDate,
      endDate: range.endDate,
      dimensions,
      type: surface,
      dimensionFilterGroups,
      dataState,
      ...(ai ? { scope: "generativeAi" as const } : {}),
    };
    return fetchAllRows(params);
  };

  const totals = async (range: DateRange): Promise<Totals> => {
    const [ai, overall] = await Promise.all([q(range, [], true), q(range, [], false)]);
    const o = sum(overall);
    return { overall: o, generativeAi: withShare(sum(ai), o) };
  };

  const hasDevice = ALLOWED_DIMENSIONS[surface].includes("device");
  const prevRange = comparePrevious ? precedingDateRange(period) : null;

  const [current, previousTotals, aiPages, allPages, aiCountries, allCountries, aiDevices, allDevices, aiDates, allDates] =
    await Promise.all([
      totals(period),
      prevRange ? totals(prevRange) : Promise.resolve(null),
      topPages > 0 ? q(period, ["page"], true) : Promise.resolve([]),
      topPages > 0 ? q(period, ["page"], false) : Promise.resolve([]),
      q(period, ["country"], true),
      q(period, ["country"], false),
      hasDevice ? q(period, ["device"], true) : Promise.resolve([]),
      hasDevice ? q(period, ["device"], false) : Promise.resolve([]),
      granularity !== "none" ? q(period, ["date"], true) : Promise.resolve([]),
      granularity !== "none" ? q(period, ["date"], false) : Promise.resolve([]),
    ]);

  const notes: string[] = [GENAI_CAVEAT];
  const windowNote = genaiWindowNote(period.startDate);
  if (windowNote) notes.push(windowNote);
  if (prevRange && prevRange.endDate < GENAI_DATA_START) {
    notes.push(`The previous window ends before ${GENAI_DATA_START}; its AI figures are zero by construction, so no change is computed.`);
  } else if (prevRange && prevRange.startDate < GENAI_DATA_START) {
    notes.push(`The previous window starts before ${GENAI_DATA_START}; its AI figures cover only part of it.`);
  }
  if (current.generativeAi.impressions === 0) {
    notes.push("No generative AI impressions in this window for this surface and filter.");
  }
  if (surface === "discover") {
    notes.push("Discover has no device dimension; the device split is omitted.");
  }

  const prevUsable = previousTotals && prevRange && prevRange.endDate >= GENAI_DATA_START;
  const prevAi = previousTotals?.generativeAi;

  return {
    period,
    surface,
    current,
    previous: previousTotals && prevRange ? { period: prevRange, totals: previousTotals } : null,
    change:
      prevUsable && prevAi
        ? {
            aiClicks: current.generativeAi.clicks - prevAi.clicks,
            aiClicksPercent: pct(current.generativeAi.clicks, prevAi.clicks),
            aiImpressions: current.generativeAi.impressions - prevAi.impressions,
            aiImpressionsPercent: pct(current.generativeAi.impressions, prevAi.impressions),
            aiImpressionSharePoints: round(current.generativeAi.impressionShare - prevAi.impressionShare, 2),
          }
        : null,
    series: granularity !== "none" ? buildGenaiSeries(aiDates, allDates, granularity) : null,
    topPages: joinByKey(aiPages, allPages, topPages),
    countries: joinByKey(aiCountries, allCountries, 15),
    devices: hasDevice ? joinByKey(aiDevices, allDevices, 3) : null,
    scope: { urlContains: urlContains ?? null, filterLists, dataState },
    notes,
  };
}
