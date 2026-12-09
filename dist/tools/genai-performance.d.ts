import { SearchAnalyticsRow, DataState, DateRange, FilterList, GenaiSurface } from "../analytics.js";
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
    previous: {
        period: DateRange;
        totals: Totals;
    } | null;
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
    scope: {
        urlContains: string | null;
        filterLists: FilterList[];
        dataState: DataState;
    };
    notes: string[];
}
/** Joins AI rows with overall rows on the first key; sorted by AI clicks, then AI impressions. */
export declare function joinByKey(ai: SearchAnalyticsRow[], overall: SearchAnalyticsRow[], limit: number): KeyedRow[];
/** Series from rows keyed by date, AI against overall, clipped to the window. */
export declare function buildGenaiSeries(ai: SearchAnalyticsRow[], overall: SearchAnalyticsRow[], granularity: Exclude<GenaiGranularity, "none">): SeriesPoint[];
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
export declare function genaiPerformance(options?: GenaiPerformanceOptions): Promise<GenaiPerformanceResult>;
export {};
