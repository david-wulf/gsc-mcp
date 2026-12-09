"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinByKey = joinByKey;
exports.buildGenaiSeries = buildGenaiSeries;
exports.genaiPerformance = genaiPerformance;
const analytics_js_1 = require("../analytics.js");
const branded_analysis_js_1 = require("./branded-analysis.js");
const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;
const share = (part, whole) => (whole > 0 ? round((part / whole) * 100, 2) : 0);
const pct = (a, b) => (b > 0 ? round(((a - b) / b) * 100, 1) : null);
function sum(rows) {
    let clicks = 0;
    let impressions = 0;
    for (const r of rows) {
        clicks += r.clicks;
        impressions += r.impressions;
    }
    return { clicks, impressions, ctr: impressions > 0 ? round((clicks / impressions) * 100, 2) : 0 };
}
function withShare(ai, overall) {
    return {
        ...ai,
        clickShare: share(ai.clicks, overall.clicks),
        impressionShare: share(ai.impressions, overall.impressions),
    };
}
/** Joins AI rows with overall rows on the first key; sorted by AI clicks, then AI impressions. */
function joinByKey(ai, overall, limit) {
    const overallByKey = new Map();
    for (const r of overall) {
        const k = r.keys[0];
        overallByKey.set(k, [...(overallByKey.get(k) ?? []), r]);
    }
    const aiByKey = new Map();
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
function buildGenaiSeries(ai, overall, granularity) {
    const buckets = new Map();
    const add = (r, side) => {
        const date = r.keys[0];
        const key = (0, branded_analysis_js_1.bucketOf)(date, granularity);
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
async function genaiPerformance(options = {}) {
    const { days = 28, startDate, endDate, surface = "web", comparePrevious = true, granularity = "none", topPages = 20, urlContains, devices = [], countries = [], dataState = "all", } = options;
    const filterDims = [
        ...(urlContains ? ["page"] : []),
        ...(devices.length ? ["device"] : []),
        ...(countries.length ? ["country"] : []),
    ];
    (0, analytics_js_1.assertGenaiRequest)(surface, [], filterDims);
    const period = (0, analytics_js_1.resolveDateRange)(days, startDate, endDate);
    const filterLists = (0, analytics_js_1.deviceCountryLists)(devices, countries, surface);
    const filters = (0, analytics_js_1.normaliseFilters)(urlContains ? [{ dimension: "page", operator: "contains", expression: urlContains }] : [], filterLists, surface);
    const dimensionFilterGroups = filters.length > 0 || filterLists.length > 0
        ? [{ filters, ...(filterLists.length > 0 ? { filterLists } : {}) }]
        : undefined;
    const q = (range, dimensions, ai) => {
        const params = {
            startDate: range.startDate,
            endDate: range.endDate,
            dimensions,
            type: surface,
            dimensionFilterGroups,
            dataState,
            ...(ai ? { scope: "generativeAi" } : {}),
        };
        return (0, analytics_js_1.fetchAllRows)(params);
    };
    const totals = async (range) => {
        const [ai, overall] = await Promise.all([q(range, [], true), q(range, [], false)]);
        const o = sum(overall);
        return { overall: o, generativeAi: withShare(sum(ai), o) };
    };
    const hasDevice = analytics_js_1.ALLOWED_DIMENSIONS[surface].includes("device");
    const prevRange = comparePrevious ? (0, analytics_js_1.precedingDateRange)(period) : null;
    const [current, previousTotals, aiPages, allPages, aiCountries, allCountries, aiDevices, allDevices, aiDates, allDates] = await Promise.all([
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
    const notes = [analytics_js_1.GENAI_CAVEAT];
    const windowNote = (0, analytics_js_1.genaiWindowNote)(period.startDate);
    if (windowNote)
        notes.push(windowNote);
    if (prevRange && prevRange.endDate < analytics_js_1.GENAI_DATA_START) {
        notes.push(`The previous window ends before ${analytics_js_1.GENAI_DATA_START}; its AI figures are zero by construction, so no change is computed.`);
    }
    else if (prevRange && prevRange.startDate < analytics_js_1.GENAI_DATA_START) {
        notes.push(`The previous window starts before ${analytics_js_1.GENAI_DATA_START}; its AI figures cover only part of it.`);
    }
    if (current.generativeAi.impressions === 0) {
        notes.push("No generative AI impressions in this window for this surface and filter.");
    }
    if (surface === "discover") {
        notes.push("Discover has no device dimension; the device split is omitted.");
    }
    const prevUsable = previousTotals && prevRange && prevRange.endDate >= analytics_js_1.GENAI_DATA_START;
    const prevAi = previousTotals?.generativeAi;
    return {
        period,
        surface,
        current,
        previous: previousTotals && prevRange ? { period: prevRange, totals: previousTotals } : null,
        change: prevUsable && prevAi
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
