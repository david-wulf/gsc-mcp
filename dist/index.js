#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const zod_1 = require("zod");
const guardrails_js_1 = require("./guardrails.js");
const tool_hints_js_1 = require("./tool-hints.js");
const auth_js_1 = require("./auth.js");
const property_resolver_js_1 = require("./property-resolver.js");
const quick_wins_js_1 = require("./tools/quick-wins.js");
const ctr_opportunities_js_1 = require("./tools/ctr-opportunities.js");
const traffic_drops_js_1 = require("./tools/traffic-drops.js");
const content_gaps_js_1 = require("./tools/content-gaps.js");
const site_snapshot_js_1 = require("./tools/site-snapshot.js");
const inspect_url_js_1 = require("./tools/inspect-url.js");
const cannibalization_check_js_1 = require("./tools/cannibalization-check.js");
const content_decay_js_1 = require("./tools/content-decay.js");
const topic_cluster_performance_js_1 = require("./tools/topic-cluster-performance.js");
const ctr_vs_benchmark_js_1 = require("./tools/ctr-vs-benchmark.js");
const verify_claim_js_1 = require("./tools/verify-claim.js");
const advanced_search_analytics_js_1 = require("./tools/advanced-search-analytics.js");
const check_alerts_js_1 = require("./tools/check-alerts.js");
const content_recommendations_js_1 = require("./tools/content-recommendations.js");
const generate_report_js_1 = require("./tools/generate-report.js");
const multi_site_dashboard_js_1 = require("./tools/multi-site-dashboard.js");
const submit_url_js_1 = require("./tools/submit-url.js");
const submit_sitemap_js_1 = require("./tools/submit-sitemap.js");
// Fork tools: surfaces the upstream image suite does not cover.
const discover_analysis_js_1 = require("./tools/discover-analysis.js");
const image_analysis_js_1 = require("./tools/image-analysis.js");
const search_appearance_js_1 = require("./tools/search-appearance.js");
const query_count_js_1 = require("./tools/query-count.js");
const branded_analysis_js_1 = require("./tools/branded-analysis.js");
const genai_performance_js_1 = require("./tools/genai-performance.js");
const analytics_js_1 = require("./analytics.js");
// v2.3 image SEO tools — paired with the Image SEO post on suganthan.com.
const image_keyword_overview_js_1 = require("./tools/image-keyword-overview.js");
const image_search_quick_wins_js_1 = require("./tools/image-search-quick-wins.js");
const compare_web_vs_image_js_1 = require("./tools/compare-web-vs-image.js");
const image_pages_overview_js_1 = require("./tools/image-pages-overview.js");
const image_keyword_trends_js_1 = require("./tools/image-keyword-trends.js");
const image_impressions_no_clicks_js_1 = require("./tools/image-impressions-no-clicks.js");
const image_content_decay_js_1 = require("./tools/image-content-decay.js");
// v2.4 generative AI tools — the Generative AI report has no API, but AI Mode
// conversation exhaust leaks into the regular query dimension. See the tool
// file for the mechanism and sources.
const genai_conversation_queries_js_1 = require("./tools/genai-conversation-queries.js");
// v2.5: the bridge from "which pages fail in image search" to "why". Fetches
// the user's own pages and audits the on-page image factors.
const image_page_audit_js_1 = require("./tools/image-page-audit.js");
const server = new mcp_js_1.McpServer({
    name: "gsc-mcp",
    version: "2.11.0",
});
// Property pro Aufruf: Jedes Tool, das eine GSC-Property abfragt, bekommt den
// optionalen Parameter `site_url`. Der Wrapper setzt ihn per withSiteUrl() fuer
// die Dauer des Aufrufs, getConfig() liefert ihn dann ueberall als siteUrl.
// Ausgenommen sind Tools ohne Property-Bezug: Indexing API (URL-basiert),
// image_page_audit (holt Seiten direkt) und multi_site_dashboard (site_urls).
// Seit v2.10.0 loest resolveProperty() Kurzformen und URLs aus den Argumenten selbst auf
// (src/property-resolver.ts): "example.com/nl" -> "https://www.example.com/nl/", eine Seiten-URL
// in url/filters ohne site_url -> die Property, zu der sie gehoert.
const SITE_URL_PARAM = zod_1.z
    .string()
    .optional()
    .describe("GSC property for this call. Usually leave it out: if the call carries a page URL (url, a page filter, " +
    "url_contains with a host), the server picks the matching property itself. A short form is enough, e.g. " +
    "example.com/nl or example.org - the server maps it to the exact property (URL-prefix or sc-domain) one of " +
    "the configured service accounts can see. Platform properties (YouTube, Instagram, TikTok, X) take their exact sc-creator-profile: URL or a handle such as youtube:@channel (list_properties shows both). Without any of this, the instance default (GSC_SITE_URL) applies. " +
    "_meta.site_url names the property used.");
const NO_PROPERTY_TOOLS = new Set([
    "multi_site_dashboard", "submit_url", "submit_batch", "indexing_status", "image_page_audit", "list_properties",
]);
// Mehrere Service-Accounts: runForProperty() nimmt den bevorzugten Account mit Zugriff
// auf die Property und wiederholt den ganzen Aufruf mit dem naechsten, wenn Google 403
// meldet (accounts.ts). Ein 403 heisst, dass nichts gelesen oder geschrieben wurde.
const registerToolOriginal = server.registerTool.bind(server);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
server.registerTool = (name, config, handler) => {
    if (NO_PROPERTY_TOOLS.has(name))
        return registerToolOriginal(name, config, handler);
    const inputSchema = { ...(config.inputSchema ?? {}), site_url: SITE_URL_PARAM };
    const wrapped = async (args, extra) => {
        const res = await (0, property_resolver_js_1.resolveProperty)(args?.site_url, args);
        return (0, property_resolver_js_1.withResolution)(res, () => (0, auth_js_1.withSiteUrl)(res.siteUrl, () => (0, auth_js_1.runForProperty)((0, auth_js_1.currentSiteUrl)(), async () => handler(args, extra))));
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return registerToolOriginal(name, { ...config, inputSchema }, wrapped);
};
// Shared GSC surface (search type) parameter. "web" is the API default and keeps
// every tool backwards-compatible. Page-based tools also accept "discover";
// query-based tools accept image/video/news but not discover (no query dimension).
const SURFACES = ["web", "image", "video", "news", "discover", "googleNews"];
const surfaceParam = (note) => zod_1.z.enum(SURFACES).default("web").describe(note);
// webMultimodal (API update 2026-11: Lens, Circle to Search, image uploads) is
// offered only where the tool passes the surface straight to the API.
const SURFACES_EXT = [...SURFACES, "webMultimodal"];
const QUERY_SURFACES = ["web", "image", "video", "news", "webMultimodal"];
// Several devices / countries in one request (filterLists, API update 2026-11).
const devicesParam = zod_1.z
    .array(zod_1.z.enum(["MOBILE", "DESKTOP", "TABLET"]))
    .optional()
    .describe("Restrict to these devices, e.g. [\"MOBILE\", \"TABLET\"]. Omit for all devices.");
const countriesParam = zod_1.z
    .array(zod_1.z.string())
    .optional()
    .describe("Restrict to these countries as ISO-3166-1 alpha-3 codes, e.g. [\"deu\", \"aut\", \"che\"] for DACH. Omit for all countries.");
const brandedParam = zod_1.z
    .enum(["branded", "non_branded"])
    .optional()
    .describe("Only branded or only non-branded queries, as classified by Google (brandedClassification; data from 2026-02-21, eligible properties only). Cannot be combined with a query filter.");
// Optional calendar date. Validity (real date, start before end, both given)
// is checked in resolveDateRange(), which every date-range tool goes through.
const isoDateParam = (note) => zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().describe(note);
// 1. Quick Wins
server.registerTool("quick_wins", {
    description: (0, tool_hints_js_1.describe)("quick_wins", "Find keywords you're almost ranking for that could be pushed to page one. Returns queries at positions 4-15 with high impressions, sorted by traffic opportunity."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(100).describe("Minimum impressions threshold"),
        max_position: zod_1.z.number().default(15).describe("Maximum position to include"),
        surface: surfaceParam("Surface to query: web (default), image, video, news. Discover is NOT supported here (no query dimension)."),
        device: zod_1.z.enum(["MOBILE", "DESKTOP", "TABLET"]).optional().describe("Restrict to one device. Omit for all devices, which is the default. Not available on Discover, which carries no device dimension."),
        country: zod_1.z.string().optional().describe("Restrict to one country as an ISO-3166-1 alpha-3 code, e.g. deu, aut, che. Omit for all countries, which is the default."),
    },
}, async ({ days, min_impressions, max_position, surface, device, country }) => {
    const results = await (0, quick_wins_js_1.quickWins)(days, min_impressions, max_position, surface, device, country);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "quick_wins", { days, min_impressions, max_position, surface, device, country });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 2. CTR Opportunities
server.registerTool("ctr_opportunities", {
    description: (0, tool_hints_js_1.describe)("ctr_opportunities", "Find pages with high impressions but CTR significantly below expected for their position. These are title/meta description optimisation candidates."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(500).describe("Minimum impressions threshold"),
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. Discover is page-based and supported."),
        device: zod_1.z.enum(["MOBILE", "DESKTOP", "TABLET"]).optional().describe("Restrict to one device. Omit for all devices, which is the default. Not available on Discover, which carries no device dimension."),
        country: zod_1.z.string().optional().describe("Restrict to one country as an ISO-3166-1 alpha-3 code, e.g. deu, aut, che. Omit for all countries, which is the default."),
    },
}, async ({ days, min_impressions, surface, device, country }) => {
    const results = await (0, ctr_opportunities_js_1.ctrOpportunities)(days, min_impressions, surface, device, country);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "ctr_opportunities", { days, min_impressions, surface, device, country });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 3. Traffic Drops
server.registerTool("traffic_drops", {
    description: (0, tool_hints_js_1.describe)("traffic_drops", "Find pages that lost the most traffic recently. Compares current period vs prior period and diagnoses whether each drop is a ranking loss, CTR collapse, or demand decline."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days per period to compare"),
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. Discover is page-based and supported."),
    },
}, async ({ days, surface }) => {
    const results = await (0, traffic_drops_js_1.trafficDrops)(days, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "traffic_drops", { days, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 4. Content Gaps
server.registerTool("content_gaps", {
    description: (0, tool_hints_js_1.describe)("content_gaps", "Find topics you should create content for. Returns queries where you get impressions but rank beyond position 20, meaning there is search demand but no real content targeting it."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(50).describe("Minimum impressions threshold"),
        min_position: zod_1.z.number().default(20).describe("Minimum position (queries ranking worse than this)"),
        surface: surfaceParam("Surface to query: web (default), image, video, news. Discover is NOT supported here (no query dimension)."),
    },
}, async ({ days, min_impressions, min_position, surface }) => {
    const results = await (0, content_gaps_js_1.contentGaps)(days, min_impressions, min_position, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "content_gaps", { days, min_impressions, min_position, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 5. Site Snapshot
server.registerTool("site_snapshot", {
    description: (0, tool_hints_js_1.describe)("site_snapshot", "Get a quick overview of how the site is performing. Returns total clicks, impressions, CTR, and position with a comparison to the prior period."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days per period"),
    },
}, async ({ days }) => {
    const results = await (0, site_snapshot_js_1.siteSnapshot)(days);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "site_snapshot", { days });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 6. Inspect URL
server.registerTool("inspect_url", {
    description: (0, tool_hints_js_1.describe)("inspect_url", "Check if a URL is indexed and why or why not. Returns everything the URL Inspection API reports: verdict, coverage state, last crawl date, crawled as (mobile/desktop), Google vs. declared canonical, robots/noindex, page fetch state, sitemaps and referring URLs Google knows, detected rich results with issues, AMP status and a link to the report in Search Console. Set include_raw for the unmodified API response. Quota: 2,000 inspections per day and 600 per minute per property."),
    inputSchema: {
        url: zod_1.z.string().describe("The full URL to inspect"),
        include_raw: zod_1.z.boolean().optional().describe("Also return the unmodified inspectionResult from the API (default false)"),
    },
}, async ({ url, include_raw }) => {
    const results = await (0, inspect_url_js_1.inspectUrlTool)(url, include_raw ?? false);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "inspect_url", { url, include_raw: include_raw ?? false });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 7. Cannibalization Check
server.registerTool("cannibalization_check", {
    description: (0, tool_hints_js_1.describe)("cannibalization_check", "Find keywords where multiple pages from your site compete against each other. Shows which page ranks higher, the position gap, and combined impressions being split."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(50).describe("Minimum combined impressions for a query"),
        surface: surfaceParam("Surface to query: web (default), image, video, news. Discover is NOT supported here (no query dimension)."),
    },
}, async ({ days, min_impressions, surface }) => {
    const results = await (0, cannibalization_check_js_1.cannibalizationCheck)(days, min_impressions, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "cannibalization_check", { days, min_impressions, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 8. Content Decay
server.registerTool("content_decay", {
    description: (0, tool_hints_js_1.describe)("content_decay", "Find pages that are slowly dying with consistent traffic decline over three consecutive 30-day periods. One bad month is noise; three consecutive bad months is a problem."),
    inputSchema: {
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. Discover is page-based and supported."),
        device: zod_1.z.enum(["MOBILE", "DESKTOP", "TABLET"]).optional().describe("Restrict to one device. Omit for all devices, which is the default. Not available on Discover, which carries no device dimension."),
        country: zod_1.z.string().optional().describe("Restrict to one country as an ISO-3166-1 alpha-3 code, e.g. deu, aut, che. Omit for all countries, which is the default."),
    },
}, async ({ surface, device, country }) => {
    const results = await (0, content_decay_js_1.contentDecay)(surface, device, country);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "content_decay", { surface, device, country });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 9. Topic Cluster Performance
server.registerTool("topic_cluster_performance", {
    description: (0, tool_hints_js_1.describe)("topic_cluster_performance", "See how a group of pages performs as a whole. Aggregates clicks, impressions, CTR, and position for all pages matching a URL path pattern, plus top 5 pages and queries."),
    inputSchema: {
        path_pattern: zod_1.z.string().describe("URL path pattern to match (e.g. /blog/seo)"),
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. On Discover only page-level data is returned (no queries)."),
    },
}, async ({ path_pattern, days, surface }) => {
    const results = await (0, topic_cluster_performance_js_1.topicClusterPerformance)(path_pattern, days, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "topic_cluster_performance", { path_pattern, days, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 10. CTR vs Benchmark
server.registerTool("ctr_vs_benchmark", {
    description: (0, tool_hints_js_1.describe)("ctr_vs_benchmark", "Compare your actual CTR per page against industry benchmarks by position. Flags pages significantly underperforming for their ranking position."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(200).describe("Minimum impressions threshold"),
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. Discover is page-based and supported."),
    },
}, async ({ days, min_impressions, surface }) => {
    const results = await (0, ctr_vs_benchmark_js_1.ctrVsBenchmark)(days, min_impressions, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "ctr_vs_benchmark", { days, min_impressions, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 11. Verify Claim
server.registerTool("verify_claim", {
    description: (0, tool_hints_js_1.describe)("verify_claim", "Verify a specific numeric claim against live GSC data. Use this to self-check your analysis before presenting findings. Pass the claim text, the metric to check, the expected value, and optionally a URL or query to filter by. Returns whether the claim is verified and any discrepancy found."),
    inputSchema: {
        claim: zod_1.z.string().describe("The claim to verify, e.g. 'Homepage gets 500 clicks per month'"),
        metric: zod_1.z.enum(["clicks", "impressions", "ctr", "position"]).describe("Which metric to check"),
        expected_value: zod_1.z.number().describe("The numeric value you claimed"),
        url: zod_1.z.string().optional().describe("Filter to a specific URL"),
        query: zod_1.z.string().optional().describe("Filter to a specific search query"),
        days: zod_1.z.number().default(28).describe("Number of days to check"),
        surface: surfaceParam("Surface to query: web (default), image, video, news, discover. On Discover only page-level data is returned (no queries)."),
    },
}, async ({ claim, metric, expected_value, url, query, days, surface }) => {
    const results = await (0, verify_claim_js_1.verifyClaim)(claim, metric, expected_value, url, query, days, surface);
    return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
});
// 12. Advanced Search Analytics
server.registerTool("advanced_search_analytics", {
    description: (0, tool_hints_js_1.describe)("advanced_search_analytics", "Run a custom search analytics query with flexible dimensions and filters. Supports country, device, query, page and brandedClassification (branded vs non-branded) filtering, several countries or devices at once, plus search type (web/image/video/news/discover/googleNews/webMultimodal). For power users who need specific data cuts. Use start_date/end_date for an exact window such as a calendar month (they replace days). Returns at most 500 rows per call, sorted by order_by; the response carries totalRows, hasMore and nextStartRow, so a longer list is read page by page by calling again with start_row = nextStartRow."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse, ending yesterday. Ignored when start_date/end_date are given."),
        start_date: isoDateParam("First day of the window, YYYY-MM-DD (inclusive). Give together with end_date; replaces days. Example: 2026-10-01"),
        end_date: isoDateParam("Last day of the window, YYYY-MM-DD (inclusive). Give together with start_date. Example: 2026-10-31"),
        dimensions: zod_1.z.array(zod_1.z.string()).default(["query"]).describe("Dimensions to group by: query, page, country, device, date, searchAppearance, brandedClassification (rows keyed BRANDED / NON_BRANDED)"),
        filters: zod_1.z.array(zod_1.z.object({
            dimension: zod_1.z.string().describe("Dimension to filter: query, page, country, device, searchAppearance, brandedClassification"),
            operator: zod_1.z.string().describe("Operator: contains, notContains, equals, notEquals, includingRegex, excludingRegex (brandedClassification: equals only)"),
            expression: zod_1.z.string().describe("Filter value (brandedClassification: BRANDED or NON_BRANDED)"),
        })).default([]).describe("Dimension filters to apply"),
        branded: brandedParam,
        devices: devicesParam,
        countries: countriesParam,
        row_limit: zod_1.z.number().default(100).describe("Rows to return in this call (max 500; higher values are lowered to 500)"),
        start_row: zod_1.z.number().int().min(0).default(0).describe("Zero-based offset into the sorted result, for paging: 0 for the first page, then the nextStartRow of the previous response"),
        order_by: zod_1.z.string().default("clicks").describe("Sort by: clicks, impressions, ctr, position"),
        order_direction: zod_1.z.string().default("descending").describe("Sort direction: ascending, descending"),
        data_state: zod_1.z.enum(["all", "final"]).default("all").describe("all (default): includes fresh, not yet final days, matching the GSC dashboard. final: finalised data only."),
        surface: zod_1.z.enum(SURFACES_EXT).default("web").describe("Surface to query: web (default), image, video, news, discover, googleNews, webMultimodal (Google Lens, Circle to Search, image uploads). Dimensions must be valid for the chosen surface."),
        scope: zod_1.z.enum(["overall", "generativeAi"]).default("overall").describe("overall (default): all performance. generativeAi: only clicks/impressions from AI Overviews, AI Mode and Discover's AI features (from 2026-05-18; surfaces web, webMultimodal, discover; dimensions page, country, device, date only; no position)."),
    },
}, async ({ days, start_date, end_date, dimensions, filters, branded, devices, countries, row_limit, start_row, order_by, order_direction, data_state, surface, scope }) => {
    const results = await (0, advanced_search_analytics_js_1.advancedSearchAnalytics)({
        days,
        startDate: start_date,
        endDate: end_date,
        dimensions,
        filters,
        branded,
        devices,
        countries,
        rowLimit: row_limit,
        startRow: start_row,
        orderBy: order_by,
        orderDirection: order_direction,
        searchType: surface,
        dataState: data_state,
        scope,
    });
    const wrapped = (0, guardrails_js_1.withMeta)(results, "advanced_search_analytics", { days, start_date, end_date, dimensions, filters, branded, devices, countries, row_limit, start_row, order_by, order_direction, data_state, surface, scope });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 13. Check Alerts
server.registerTool("check_alerts", {
    description: (0, tool_hints_js_1.describe)("check_alerts", "Check for SEO alerts: position drops, CTR collapses, click losses, and pages that disappeared from search results. Returns severity-rated alerts so you know what needs attention first."),
    inputSchema: {
        days: zod_1.z.number().default(7).describe("Number of days per period to compare"),
        position_drop_threshold: zod_1.z.number().default(20).describe("Alert if position drops more than this many spots"),
        ctr_drop_threshold: zod_1.z.number().default(50).describe("Alert if CTR drops more than this percentage"),
        click_drop_threshold: zod_1.z.number().default(30).describe("Alert if clicks drop more than this percentage"),
        surface: surfaceParam("Surface to query: web (default), image, video, news. Discover is NOT supported here (no query dimension)."),
    },
}, async ({ days, position_drop_threshold, ctr_drop_threshold, click_drop_threshold, surface }) => {
    const results = await (0, check_alerts_js_1.checkAlerts)(days, position_drop_threshold, ctr_drop_threshold, click_drop_threshold, surface);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "check_alerts", { days, position_drop_threshold, ctr_drop_threshold, click_drop_threshold, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 14. Content Recommendations
server.registerTool("content_recommendations", {
    description: (0, tool_hints_js_1.describe)("content_recommendations", "Get actionable content recommendations by cross-referencing quick wins, content gaps, and cannibalisation data. Returns prioritised actions: pages to update, content to create, and pages to consolidate."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        max_recommendations: zod_1.z.number().default(10).describe("Maximum number of recommendations"),
    },
}, async ({ days, max_recommendations }) => {
    const results = await (0, content_recommendations_js_1.contentRecommendations)(days, max_recommendations);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "content_recommendations", { days, max_recommendations });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 15. Generate Report
server.registerTool("generate_report", {
    description: (0, tool_hints_js_1.describe)("generate_report", "Generate a comprehensive markdown performance report. Covers site snapshot, alerts, quick wins, traffic drops, content decay, and recommendations. Saves to disk for weekly reviews or scheduled reporting."),
    inputSchema: {
        output_path: zod_1.z.string().optional().describe("File name for the report, no folders (default: gsc-report-{date}.md). Saved in GSC_REPORT_DIR or the server's working directory; an existing file is never overwritten."),
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        include_sections: zod_1.z.array(zod_1.z.string()).optional().describe("Sections: snapshot, alerts, quick_wins, traffic_drops, content_decay, recommendations"),
    },
}, async ({ output_path, days, include_sections }) => {
    const results = await (0, generate_report_js_1.generateReport)(output_path, days, include_sections);
    return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
});
// 16. Multi-Site Dashboard
server.registerTool("multi_site_dashboard", {
    description: (0, tool_hints_js_1.describe)("multi_site_dashboard", "Health check across multiple GSC properties in one view. Shows clicks, impressions, CTR, and position for each site with period comparison and health status. Agency essential."),
    inputSchema: {
        site_urls: zod_1.z.array(zod_1.z.string()).optional().describe("Array of GSC properties; short forms like example.com/nl are mapped to the exact property. Falls back to GSC_SITE_URLS env var."),
        days: zod_1.z.number().default(28).describe("Number of days per period"),
    },
}, async ({ site_urls, days }) => {
    const resolved = site_urls
        ? await Promise.all(site_urls.map(async (s) => (await (0, property_resolver_js_1.resolveProperty)(s, undefined)).siteUrl ?? s))
        : undefined;
    const results = await (0, multi_site_dashboard_js_1.multiSiteDashboard)(resolved, days);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "multi_site_dashboard", { site_urls, days });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 17. Submit URL for Indexing
server.registerTool("submit_url", {
    description: (0, tool_hints_js_1.describe)("submit_url", "Submit a URL to Google's Indexing API to request crawling and indexing. Works for notifying Google of new or updated content. Note: Google officially supports this for JobPosting/BroadcastEvent schema but processes all page types."),
    inputSchema: {
        url: zod_1.z.string().describe("The full URL to submit for indexing"),
        action: zod_1.z.enum(["URL_UPDATED", "URL_DELETED"]).default("URL_UPDATED").describe("URL_UPDATED for new/changed content, URL_DELETED for removed pages"),
    },
}, async ({ url, action }) => {
    const results = await (0, submit_url_js_1.submitUrl)(url, action);
    return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
});
// 18. Batch Submit URLs
server.registerTool("submit_batch", {
    description: (0, tool_hints_js_1.describe)("submit_batch", "Submit up to 200 URLs to Google's Indexing API in one go. Daily quota is 200 URL notifications. Use for bulk indexing requests after publishing multiple pages or a site-wide update."),
    inputSchema: {
        urls: zod_1.z.array(zod_1.z.string()).describe("Array of URLs to submit (max 200)"),
        action: zod_1.z.enum(["URL_UPDATED", "URL_DELETED"]).default("URL_UPDATED").describe("URL_UPDATED for new/changed content, URL_DELETED for removed pages"),
    },
}, async ({ urls, action }) => {
    const results = await (0, submit_url_js_1.submitBatch)(urls, action);
    return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
});
// 18b. Indexing status (read-only)
server.registerTool("indexing_status", {
    description: (0, tool_hints_js_1.describe)("indexing_status", "Read-only: the last notifications Google has on record for a URL via the Indexing API (urlNotifications.getMetadata). Also checks, without submitting anything, that a configured service account is Owner of a property covering the URL and the Indexing API is enabled."),
    inputSchema: {
        url: zod_1.z.string().describe("The full URL to look up"),
    },
}, async ({ url }) => {
    const results = await (0, submit_url_js_1.indexingStatus)(url);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "indexing_status", { url }, "Google Indexing API (live data)");
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 19. Submit Sitemap
server.registerTool("submit_sitemap", {
    description: (0, tool_hints_js_1.describe)("submit_sitemap", "Notify Google of a new or updated sitemap. Triggers Google to recrawl the sitemap and discover new pages."),
    inputSchema: {
        sitemap_url: zod_1.z.string().optional().describe("Full sitemap URL (defaults to {site_url}/sitemap.xml)"),
    },
}, async ({ sitemap_url }) => {
    const results = await (0, submit_sitemap_js_1.submitSitemap)(sitemap_url);
    return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
    };
});
// 20. List Sitemaps
server.registerTool("list_sitemaps", {
    description: (0, tool_hints_js_1.describe)("list_sitemaps", "List all sitemaps submitted for the site, with status, errors, warnings, and indexed page counts."),
    inputSchema: {},
}, async () => {
    const results = await (0, submit_sitemap_js_1.listSitemaps)();
    const wrapped = (0, guardrails_js_1.withMeta)(results, "list_sitemaps", {});
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 20b. List Properties (per account, diagnosis)
server.registerTool("list_properties", {
    description: (0, tool_hints_js_1.describe)("list_properties", "List every Search Console property each configured service account can see (sites.list), with its permission level, in the order the accounts are tried; platform properties (sc-creator-profile:, YouTube/Instagram/TikTok/X) also carry platform and handle. Shows client_email only, never key data. Use it when a property returns a permission error or to find a platform property's site_url."),
    inputSchema: {},
}, async () => {
    const results = await (0, auth_js_1.listPropertiesPerAccount)();
    const wrapped = (0, guardrails_js_1.withMeta)(results, "list_properties", {});
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 21. Discover Analysis (isolated)
server.registerTool("discover_analysis", {
    description: (0, tool_hints_js_1.describe)("discover_analysis", "Analyse Google Discover performance in isolation (type=discover). Discover is feed-based, not query-based, so this returns top pages, country split and a daily clicks/impressions trend with a prior-period comparison. No query-level data or position exists for Discover."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days per period to compare"),
        row_limit: zod_1.z.number().default(50).describe("Max number of top pages to return"),
    },
}, async ({ days, row_limit }) => {
    const results = await (0, discover_analysis_js_1.discoverAnalysis)(days, row_limit);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "discover_analysis", { days, row_limit });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 22. Image Analysis (isolated)
server.registerTool("image_analysis", {
    description: (0, tool_hints_js_1.describe)("image_analysis", "Analyse Google Image search performance in isolation (type=image). Returns top image queries, top pages and a prior-period comparison. Separate from web search data."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days per period to compare"),
        row_limit: zod_1.z.number().default(50).describe("Max number of top queries/pages to return"),
    },
}, async ({ days, row_limit }) => {
    const results = await (0, image_analysis_js_1.imageAnalysis)(days, row_limit);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_analysis", { days, row_limit });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 23. Search Appearance / Merchant Listings (isolated)
server.registerTool("search_appearance", {
    description: (0, tool_hints_js_1.describe)("search_appearance", "Break down performance by search-appearance / rich-result type (the searchAppearance dimension), e.g. MERCHANT_LISTINGS (Händlereinträge), PRODUCT_SNIPPETS, REVIEW_SNIPPET, RECIPE_FEATURE. Without an appearance argument it lists all appearance types with their metrics. Pass an appearance value to drill into the pages or queries driving that specific type."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse"),
        appearance: zod_1.z.string().optional().describe("Appearance type to drill into, e.g. MERCHANT_LISTINGS. Omit for the full breakdown."),
        drill_dimension: zod_1.z.enum(["page", "query"]).default("page").describe("When drilling into an appearance, group by page or query"),
        search_type: zod_1.z.enum(["web", "image", "video", "news", "discover", "googleNews"]).default("web").describe("Surface to query the appearance breakdown for"),
        row_limit: zod_1.z.number().default(50).describe("Max number of drilldown rows to return"),
    },
}, async ({ days, appearance, drill_dimension, search_type, row_limit }) => {
    const results = await (0, search_appearance_js_1.searchAppearance)(days, appearance, drill_dimension, search_type, row_limit);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "search_appearance", { days, appearance, drill_dimension, search_type, row_limit });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 24. Query Counting
server.registerTool("query_count", {
    description: (0, tool_hints_js_1.describe)("query_count", "Count how many distinct queries a property, a section or a single URL is visible for, split by position group (1-3, 4-10, 11-20, 21-50, 51+). Scope it with url (one page) or url_contains (a path), turn it into a time series with granularity (day/week/month), and narrow it with min_position/max_position. Also reports the anonymized-click gap: clicks the totals contain but no query row explains, because those queries fall below Google's privacy threshold. The query count is a floor, never the complete keyword set."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse, ending yesterday. Ignored when start_date/end_date are given."),
        start_date: isoDateParam("First day of the window, YYYY-MM-DD (inclusive). Give together with end_date; replaces days. With granularity month and whole months (e.g. 2026-09-01 to 2026-10-31) every bucket is one calendar month."),
        end_date: isoDateParam("Last day of the window, YYYY-MM-DD (inclusive). Give together with start_date. compare_previous then counts the preceding window of the same length in days, not the previous calendar month."),
        url: zod_1.z.string().optional().describe("Count only queries for this exact URL"),
        url_contains: zod_1.z.string().optional().describe("Count only queries for URLs containing this string, e.g. /ratgeber/"),
        granularity: zod_1.z.enum(["none", "day", "week", "month"]).default("none").describe("Return a time series of query counts. One API request per bucket, so day-level is capped at 90 days."),
        min_position: zod_1.z.number().optional().describe("Only count queries at this average position or worse (e.g. 4)"),
        max_position: zod_1.z.number().optional().describe("Only count queries at this average position or better (e.g. 10)"),
        compare_previous: zod_1.z.boolean().default(true).describe("Also count the immediately preceding period of the same length"),
        include_pages: zod_1.z.boolean().default(false).describe("Also rank pages by query count. Expensive: needs the page+query dimension pair, capped at 100k rows."),
        top_pages: zod_1.z.number().default(25).describe("How many pages to return when include_pages is true"),
        surface: surfaceParam("Surface to query: web (default), image, video, news. Discover is NOT supported here (no query dimension)."),
        device: zod_1.z.enum(["MOBILE", "DESKTOP", "TABLET"]).optional().describe("Restrict to one device. Omit for all devices, which is the default. Not available on Discover, which carries no device dimension."),
        country: zod_1.z.string().optional().describe("Restrict to one country as an ISO-3166-1 alpha-3 code, e.g. deu, aut, che. Omit for all countries, which is the default."),
    },
}, async ({ days, start_date, end_date, url, url_contains, granularity, min_position, max_position, compare_previous, include_pages, top_pages, surface, device, country }) => {
    const results = await (0, query_count_js_1.queryCount)(days, compare_previous, include_pages, top_pages, surface, url, url_contains, granularity, min_position, max_position, device, country, start_date, end_date);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "query_count", { days, start_date, end_date, url, url_contains, granularity, min_position, max_position, compare_previous, include_pages, top_pages, surface, device, country });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 25. Branded vs non-branded
server.registerTool("branded_analysis", {
    description: (0, tool_hints_js_1.describe)("branded_analysis", "Split search traffic into branded and non-branded queries using Google's own brandedClassification (Search Analytics API, data from 2026-02-21, eligible top-level properties only). Returns clicks, impressions, CTR and position per side with shares, the property total and the unclassified (anonymized) remainder, the change against the preceding window, an optional day/week/month series of the branded share, and the top queries on each side. Scope it with url_contains, devices and countries (several at once, e.g. DACH)."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse, ending yesterday. Ignored when start_date/end_date are given."),
        start_date: isoDateParam("First day of the window, YYYY-MM-DD (inclusive). Give together with end_date; replaces days. Brand data starts 2026-02-21."),
        end_date: isoDateParam("Last day of the window, YYYY-MM-DD (inclusive). Give together with start_date."),
        compare_previous: zod_1.z.boolean().default(true).describe("Also compute the preceding window of the same length in days"),
        granularity: zod_1.z.enum(["none", "day", "week", "month"]).default("none").describe("Add a time series of branded vs non-branded per day, ISO week or calendar month (one API request)"),
        top_queries: zod_1.z.number().int().min(0).max(500).default(10).describe("Top queries by clicks per side; 0 for none"),
        url_contains: zod_1.z.string().optional().describe("Only pages whose URL contains this string, e.g. /ratgeber/"),
        devices: devicesParam,
        countries: countriesParam,
        data_state: zod_1.z.enum(["all", "final"]).default("all").describe("all (default): includes fresh, not yet final days. final: finalised data only."),
        surface: zod_1.z.enum(QUERY_SURFACES).default("web").describe("Surface: web (default), image, video, news, webMultimodal. Discover and Google News have no queries and no brand split."),
    },
}, async ({ days, start_date, end_date, compare_previous, granularity, top_queries, url_contains, devices, countries, data_state, surface }) => {
    const results = await (0, branded_analysis_js_1.brandedAnalysis)({
        days,
        startDate: start_date,
        endDate: end_date,
        comparePrevious: compare_previous,
        granularity,
        topQueries: top_queries,
        urlContains: url_contains,
        devices,
        countries,
        dataState: data_state,
        searchType: surface,
    });
    const wrapped = (0, guardrails_js_1.withMeta)(results, "branded_analysis", { days, start_date, end_date, compare_previous, granularity, top_queries, url_contains, devices, countries, data_state, surface });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 26. Generative AI performance (scope=generativeAi, API update 2026-12)
server.registerTool("genai_performance", {
    description: (0, tool_hints_js_1.describe)("genai_performance", "Clicks, impressions and CTR from Google's generative AI features (AI Overviews, AI Mode, Discover's AI features) via the Search Analytics scope generativeAi - the same data as Search Console's generative AI performance reports, from 2026-05-18. Sets AI figures against the overall figures of the same surface and window (AI share of clicks and impressions), compares with the preceding window, and splits by page, country and device, with an optional day/week/month series. Surfaces: web, webMultimodal, discover. Google provides no query breakdown and no position for this scope. Works for platform properties (sc-creator-profile:) too."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Number of days to analyse, ending yesterday. Ignored when start_date/end_date are given."),
        start_date: isoDateParam("First day of the window, YYYY-MM-DD (inclusive). Give together with end_date. AI data starts 2026-05-18."),
        end_date: isoDateParam("Last day of the window, YYYY-MM-DD (inclusive). Give together with start_date."),
        surface: zod_1.z.enum(analytics_js_1.GENAI_SURFACES).default("web").describe("web (default: AI Overviews and AI Mode in Search), webMultimodal (Lens, Circle to Search), discover (Discover's AI features)"),
        compare_previous: zod_1.z.boolean().default(true).describe("Also compute the preceding window of the same length"),
        granularity: zod_1.z.enum(["none", "day", "week", "month"]).default("none").describe("Add a time series of AI vs overall per day, ISO week or calendar month"),
        top_pages: zod_1.z.number().int().min(0).max(500).default(20).describe("Top pages by AI clicks, each with its overall figures and AI share; 0 for none"),
        url_contains: zod_1.z.string().optional().describe("Only pages whose URL contains this string, e.g. /ratgeber/"),
        devices: devicesParam,
        countries: countriesParam,
        data_state: zod_1.z.enum(["all", "final"]).default("all").describe("all (default): includes fresh, not yet final days. final: finalised data only."),
    },
}, async ({ days, start_date, end_date, surface, compare_previous, granularity, top_pages, url_contains, devices, countries, data_state }) => {
    const results = await (0, genai_performance_js_1.genaiPerformance)({
        days,
        startDate: start_date,
        endDate: end_date,
        surface,
        comparePrevious: compare_previous,
        granularity,
        topPages: top_pages,
        urlContains: url_contains,
        devices,
        countries,
        dataState: data_state,
    });
    const wrapped = (0, guardrails_js_1.withMeta)(results, "genai_performance", { days, start_date, end_date, surface, compare_previous, granularity, top_pages, url_contains, devices, countries, data_state });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// ---------------------------------------------------------------------------
// v2.3 IMAGE SEO TOOLS
//
// These tools all pass type=image to the GSC Search Analytics API, which most
// third-party tools never expose. Paired with the Image SEO technical guide
// on suganthan.com (link in README). All 7 reuse the existing fetchAllRows
// plumbing; the only meaningfully new logic is the join in compare_web_vs_image.
// ---------------------------------------------------------------------------
// 21. Image Keyword Overview
server.registerTool("image_keyword_overview", {
    description: (0, tool_hints_js_1.describe)("image_keyword_overview", "Top image-search keywords for the site, sorted by impressions, clicks, or position. Filtered to type=image so it returns only what surfaces in Google Images, not web search."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse (image search is lower volume, default 90)"),
        min_impressions: zod_1.z.number().default(50).describe("Minimum impressions threshold"),
        row_limit: zod_1.z.number().default(50).describe("Maximum rows to return"),
        order_by: zod_1.z.enum(["impressions", "clicks", "position"]).default("impressions").describe("Sort field"),
    },
}, async ({ days, min_impressions, row_limit, order_by }) => {
    const results = await (0, image_keyword_overview_js_1.imageKeywordOverview)(days, min_impressions, row_limit, order_by);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_keyword_overview", { days, min_impressions, row_limit, order_by });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 22. Image Search Quick Wins
server.registerTool("image_search_quick_wins", {
    description: (0, tool_hints_js_1.describe)("image_search_quick_wins", "Find image-search queries ranking at positions 4-15 with high impressions, sorted by estimated traffic gain if they reach position 3. Uses an image-search CTR baseline calibrated to the lower CTRs typical of Google Images."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(500).describe("Minimum impressions threshold"),
        max_position: zod_1.z.number().default(15).describe("Maximum position to include"),
    },
}, async ({ days, min_impressions, max_position }) => {
    const results = await (0, image_search_quick_wins_js_1.imageSearchQuickWins)(days, min_impressions, max_position);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_search_quick_wins", { days, min_impressions, max_position });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 23. Compare Web vs Image
server.registerTool("compare_web_vs_image", {
    description: (0, tool_hints_js_1.describe)("compare_web_vs_image", "For each query, returns side-by-side performance across web and image search. Two GSC API calls joined on query, with an impressions ratio that surfaces where image search carries disproportionate volume relative to web."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse"),
        min_combined_impressions: zod_1.z.number().default(100).describe("Minimum combined (web + image) impressions to include the query"),
        row_limit: zod_1.z.number().default(50).describe("Maximum rows to return"),
    },
}, async ({ days, min_combined_impressions, row_limit }) => {
    const results = await (0, compare_web_vs_image_js_1.compareWebVsImage)(days, min_combined_impressions, row_limit);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "compare_web_vs_image", { days, min_combined_impressions, row_limit });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 24. Image Pages Overview
server.registerTool("image_pages_overview", {
    description: (0, tool_hints_js_1.describe)("image_pages_overview", "Pages on the site ranked by image-search performance. Tells you which pages are actually surfacing in Google Images and which are not. Pairs with image_keyword_overview to map ranking queries back to the pages carrying them."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(100).describe("Minimum impressions threshold"),
        row_limit: zod_1.z.number().default(50).describe("Maximum rows to return"),
        order_by: zod_1.z.enum(["impressions", "clicks", "position"]).default("clicks").describe("Sort field"),
    },
}, async ({ days, min_impressions, row_limit, order_by }) => {
    const results = await (0, image_pages_overview_js_1.imagePagesOverview)(days, min_impressions, row_limit, order_by);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_pages_overview", { days, min_impressions, row_limit, order_by });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 25. Image Keyword Trends
server.registerTool("image_keyword_trends", {
    description: (0, tool_hints_js_1.describe)("image_keyword_trends", "Period-over-period trend for image-search queries. Two equal-length windows joined on query, with impressions and position deltas. Negative position delta means the query improved its average rank."),
    inputSchema: {
        days: zod_1.z.number().default(28).describe("Length in days of each comparison window (current + prior)"),
        min_combined_impressions: zod_1.z.number().default(100).describe("Minimum combined impressions across both windows"),
        row_limit: zod_1.z.number().default(50).describe("Maximum rows to return"),
        order_by: zod_1.z.enum(["impressions_delta", "position_delta"]).default("impressions_delta").describe("Sort field"),
    },
}, async ({ days, min_combined_impressions, row_limit, order_by }) => {
    const results = await (0, image_keyword_trends_js_1.imageKeywordTrends)(days, min_combined_impressions, row_limit, order_by);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_keyword_trends", { days, min_combined_impressions, row_limit, order_by });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 26. Image Impressions No Clicks
server.registerTool("image_impressions_no_clicks", {
    description: (0, tool_hints_js_1.describe)("image_impressions_no_clicks", "Surfaces query and page pairs that earn meaningful image-search impressions but effectively zero clicks. The textbook 'thumbnail is not converting' pattern. Defaults tuned for image search, which runs at much higher impression volumes per page than web."),
    inputSchema: {
        days: zod_1.z.number().default(90).describe("Number of days to analyse"),
        min_impressions: zod_1.z.number().default(500).describe("Minimum impressions threshold"),
        max_clicks: zod_1.z.number().default(2).describe("Maximum clicks (filter to pages stuck in the impressions-no-clicks pattern)"),
        row_limit: zod_1.z.number().default(50).describe("Maximum rows to return"),
    },
}, async ({ days, min_impressions, max_clicks, row_limit }) => {
    const results = await (0, image_impressions_no_clicks_js_1.imageImpressionsNoClicks)(days, min_impressions, max_clicks, row_limit);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_impressions_no_clicks", { days, min_impressions, max_clicks, row_limit });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 27. Image Content Decay
server.registerTool("image_content_decay", {
    description: (0, tool_hints_js_1.describe)("image_content_decay", "Image-search version of content_decay. Three 30-day windows, flags pages with a consistent decline across all three. Defaults to a lower minimum click threshold than the web equivalent because image search produces lower click volumes overall."),
    inputSchema: {
        min_period3_clicks: zod_1.z.number().default(5).describe("Minimum image-search clicks in the oldest 30-day window required for a page to be considered"),
    },
}, async ({ min_period3_clicks }) => {
    const results = await (0, image_content_decay_js_1.imageContentDecay)(min_period3_clicks);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_content_decay", { min_period3_clicks });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 28. Generative AI Conversation Queries
server.registerTool("genai_conversation_queries", {
    description: (0, tool_hints_js_1.describe)("genai_conversation_queries", "Surface AI-conversation exhaust hiding in your regular query data: bare replies to Google's AI ('yes', 'go on'), 'what about X' pivot follow-ups, conversational questions, AI-visibility tracker probes, and full agent prompts logged as queries. Google counts every AI Mode follow-up as a new query and folds AI Mode/AI Overviews into the web search type, so these fragments carry real impressions, positions and clicks. The dedicated Generative AI report has no query dimension; this is the only query-level AI evidence available anywhere. Classifies every match into seven buckets with landing pages, plus a monthly timeline showing when reply-artefacts first appeared on your site. Treat probe and harness buckets as machine traffic, not demand."),
    inputSchema: {
        days: zod_1.z.number().default(480).describe("Days to analyse (default 480, the full 16 months GSC retains)"),
        min_impressions: zod_1.z.number().default(1).describe("Minimum impressions for a query to be listed (single-impression rows are evidence, not noise, so the default keeps them)"),
        max_rows_per_bucket: zod_1.z.number().default(50).describe("Maximum rows returned per bucket; totals always cover everything"),
        include_timeline: zod_1.z.boolean().default(true).describe("Include the monthly artefact timeline (one extra API call)"),
    },
}, async ({ days, min_impressions, max_rows_per_bucket, include_timeline }) => {
    const results = await (0, genai_conversation_queries_js_1.genaiConversationQueries)(days, min_impressions, max_rows_per_bucket, include_timeline);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "genai_conversation_queries", { days, min_impressions, max_rows_per_bucket, include_timeline });
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
// 29. Image Page Audit
server.registerTool("image_page_audit", {
    description: (0, tool_hints_js_1.describe)("image_page_audit", "Fetches pages from YOUR OWN site and audits every image on them for the on-page factors that drive image-search performance: missing/empty/generic/duplicate alt text, non-descriptive filenames, missing width/height attributes, lazy loading on the LCP candidate, srcset coverage, file format and weight, intrinsic dimensions vs Google's ~250x200 indexing minimum, ImageObject and licensable schema, max-image-preview, inline background images, and the metadata inside the image files (camera EXIF and GPS that should be stripped, IPTC Creator/Copyright/Caption that should survive, XMP DigitalSourceType on AI-generated images). Feed it URLs straight from image_impressions_no_clicks or image_search_quick_wins to turn 'which pages fail' into 'why they fail'. Only fetches the URLs given; no third-party service involved. Returns a per-image findings table, page-level checks, and an ordered top_fixes list."),
    inputSchema: {
        urls: zod_1.z.array(zod_1.z.string()).min(1).max(5).describe("Page URLs to audit (1-5, from your own site)"),
        fetch_metadata: zod_1.z.boolean().default(true).describe("Also read EXIF/IPTC/XMP metadata from the image files"),
        max_images_per_page: zod_1.z.number().default(12).describe("Maximum images fetched and weighed per page (HTML checks still cover all images)"),
        max_images_reported: zod_1.z.number().default(20).describe("Maximum per-image rows returned per page"),
    },
}, async ({ urls, fetch_metadata, max_images_per_page, max_images_reported }) => {
    const results = await (0, image_page_audit_js_1.imagePageAudit)(urls, fetch_metadata, max_images_per_page, max_images_reported);
    const wrapped = (0, guardrails_js_1.withMeta)(results, "image_page_audit", { urls, fetch_metadata, max_images_per_page, max_images_reported }, "Live fetch of the audited pages (the user's own site)", "All findings come from fetching and parsing the listed pages and image files at call time. Alt text, attributes, bytes, and dimensions are read values, not estimates. Base your analysis only on this data. An empty alt (alt=\"\") is correct for decorative images; do not report it as a defect.");
    return {
        content: [{ type: "text", text: JSON.stringify(wrapped, null, 2) }],
    };
});
async function main() {
    const cmd = process.argv[2];
    if (cmd === "setup") {
        const { runSetup } = await import("./setup.js");
        const code = await runSetup(process.argv.slice(3));
        process.exit(code);
    }
    if (cmd === "--version" || cmd === "-v") {
        console.log("2.7.0");
        process.exit(0);
    }
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("GSC MCP server v2.11.0 running on stdio (37 tools)");
}
main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
