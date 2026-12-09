# Google Search Console MCP Server

[![npm version](https://img.shields.io/npm/v/suganthan-gsc-mcp?style=flat-square&labelColor=24292f&logo=npm&logoColor=white&label=npm&color=305686)](https://www.npmjs.com/package/suganthan-gsc-mcp)
[![npm downloads](https://img.shields.io/npm/d18m/suganthan-gsc-mcp?style=flat-square&labelColor=24292f&label=downloads&color=305686)](https://www.npmjs.com/package/suganthan-gsc-mcp)
[![GitHub stars](https://img.shields.io/github/stars/Suganthan-Mohanadasan/Suganthans-GSC-MCP?style=flat-square&labelColor=24292f&logo=github&color=305686)](https://github.com/Suganthan-Mohanadasan/Suganthans-GSC-MCP)
[![Licence](https://img.shields.io/github/license/Suganthan-Mohanadasan/Suganthans-GSC-MCP?style=flat-square&labelColor=24292f&label=licence&color=305686)](LICENSE)
[![Node version](https://img.shields.io/node/v/suganthan-gsc-mcp?style=flat-square&labelColor=24292f&logo=nodedotjs&logoColor=white&color=305686)](https://nodejs.org/)

[![MCP server](https://img.shields.io/badge/MCP-server-305686?style=flat-square&labelColor=24292f&logo=modelcontextprotocol&logoColor=white)](https://modelcontextprotocol.io/)
[![Works with Claude Desktop and Claude Code](https://img.shields.io/badge/Claude-Desktop%20%2B%20Code-305686?style=flat-square&labelColor=24292f&logo=claude&logoColor=white)](#quick-start)
[![Google Search Console API](https://img.shields.io/badge/Google%20Search%20Console-API-305686?style=flat-square&labelColor=24292f&logo=googlesearchconsole&logoColor=white)](https://developers.google.com/webmaster-tools)
[![29 tools](https://img.shields.io/badge/tools-29-305686?style=flat-square&labelColor=24292f)](#all-29-tools)
[![Privacy: local first](https://img.shields.io/badge/privacy-local%20first-305686?style=flat-square&labelColor=24292f&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI%2BPHJlY3Qgd2lkdGg9IjE4IiBoZWlnaHQ9IjExIiB4PSIzIiB5PSIxMSIgcng9IjIiIHJ5PSIyIi8%2BPHBhdGggZD0iTTcgMTFWN2E1IDUgMCAwIDEgMTAgMHY0Ii8%2BPC9zdmc%2BCg%3D%3D)](#what-makes-this-different-from-other-google-search-console-mcp-servers)

An MCP server for Google Search Console that lets you ask Claude questions about your search data and get real answers. Not raw API rows. Actual analysis.

37 tools. OAuth or service account. Free and open source. Runs on your machine: your data goes straight from this computer to Google, and nothing passes through anyone else's servers.

> **This is a fork.** It tracks [Suganthan-Mohanadasan/Suganthans-GSC-MCP](https://github.com/Suganthan-Mohanadasan/Suganthans-GSC-MCP) and currently sits on upstream v2.5.1. On top of that it adds four tools (`discover_analysis`, `image_analysis`, `search_appearance`, `query_count`), a dimension guard that rejects illegal search-type/dimension combinations before the API returns an opaque 400, optional device and country filters on the core analysis tools, CTR benchmarking against the property's own measured click curve instead of a third-party study table, and service-account keys read from a secret manager rather than a file on disk. Fork version 2.6.0. Everything below that is not marked as fork-only comes from upstream.

https://github.com/user-attachments/assets/ef131907-4461-4c6a-8080-770f8162dbf2

Also on [YouTube](https://www.youtube.com/watch?v=U0FGD6SXQt8).

> **Full setup guide with screenshots:** [suganthan.com/blog/google-search-console-mcp-server/](https://suganthan.com/blog/google-search-console-mcp-server/)

> **v2.5.0 update (August 2026):** new tool `image_page_audit` closes the image SEO loop. The v2.3 suite tells you which pages fail in image search; this one fetches those pages from your own site and tells you why: alt text, filenames, dimension attributes, lazy loading on the LCP image, formats and weights, the ~250x200 indexing minimum, ImageObject/licensable schema, max-image-preview, and the metadata inside the image files (camera EXIF to strip, IPTC to keep, DigitalSourceType on AI images). It only ever fetches the URLs you give it. Launch post with the whole 8-tool workflow on real client data: ["One Page Earned 102,657 Image Impressions and 2 Clicks"](https://suganthan.com/blog/gsc-mcp-image-seo-tools/).

> **v2.4.0 update (August 2026):** new tool `genai_conversation_queries` finds the AI conversations leaking into your query report. People reply to Google's AI with things like "yes, go on", Google logs every follow-up as a new query, and this tool sorts all of it into seven classified buckets with landing pages and a monthly timeline. Full method and findings: ["Yes, Go On": The AI Conversations Leaking Into Your Search Console](https://suganthan.com/blog/ai-mode-queries-search-console/).

## See it in action

**"Audit the images on these pages"**

![Per-image findings from image_page_audit: alt status, filename, loading, weight and metadata per image, with an ordered fix list per page](screenshots/image-page-audit.jpg)

**"Which of my queries are actually AI conversations?"**

![Reply artefacts like yes and sure classified with impressions, clicks and landing pages](screenshots/genai-conversation-queries.jpg)

**"How is my site doing?"**

![Site snapshot with period comparison](screenshots/snapshot.jpg)

**"What are my quick win keywords?"**

![Quick wins analysis showing positions 4-15 with opportunity scores](screenshots/quick%20wins2.jpg)

**"Which pages are cannibalising each other?"**

![Cannibalisation detection across the site](screenshots/canni.jpg)

**"What content is slowly dying?"**

![Content decay detection over three consecutive periods](screenshots/dying.jpg)

**"Which pages lost traffic and why?"**

![Traffic drop diagnosis: ranking loss vs CTR collapse vs demand decline](screenshots/lost.jpg)

**"How does my CTR compare to benchmarks?"**

![CTR vs industry benchmarks by position](screenshots/CTR.jpg)

**"How is my blog cluster performing?"**

![Topic cluster performance for a URL path pattern](screenshots/topics.jpg)

## What you can ask

```
"What are my quick win keywords?"
"Which pages lost traffic this month and why?"
"What content is decaying?"
"Which pages are cannibalising each other?"
"Check for any SEO alerts in the last 7 days"
"Give me content recommendations"
"How does my CTR compare to benchmarks?"
"How is my /blog/ cluster performing?"
"Show me US mobile traffic for the last 90 days"
"Is /blog/my-post/ indexed? If not, why?"
"Generate a full performance report and save it"
"Show me a dashboard across all my sites"
"Submit this URL for indexing: https://mysite.com/new-post/"
"Batch submit all my new blog posts for indexing"
"List my sitemaps and their status"
"Verify that claim about my homepage clicks"
```

## Quick start

### One command setup (new in v2.3)

```bash
npx -y suganthan-gsc-mcp setup
```

The wizard signs you in with Google, verifies the connection with a live API call, lets you pick your property from a list, and writes the config for Claude Desktop and Claude Code. No config files to edit.

Read only by default: the standard consent screen asks for a single view permission. Choose full access during setup if you want the sitemap and URL submission tools.

For now you still need your own Google OAuth client JSON one time (steps 1 to 3 under Manual OAuth below); the wizard takes it from there. Built in Google sign in, with no Google Cloud steps at all, ships the moment Google finishes verifying the shared client.

Useful flags: `--client desktop|code|both|print`, `--scopes readonly|full`, `--site <property>`, `--secrets <path>`, `--reauth`, `--force`, `--dry-run`, `--help`.

### One click desktop install

Prefer no terminal at all? Download the `.mcpb` bundle from the [releases page](https://github.com/Suganthan-Mohanadasan/Suganthans-GSC-MCP/releases) and double click it. Claude Desktop installs the server with a small settings screen.

### Option A: OAuth (manual)

1. Create a Google Cloud project and enable the **Search Console API**
2. Go to **Credentials > Create Credentials > OAuth client ID**, choose **Desktop app**
3. Download the client secrets JSON
4. Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "gsc": {
      "command": "npx",
      "args": ["-y", "suganthan-gsc-mcp"],
      "env": {
        "GSC_AUTH_MODE": "oauth",
        "GSC_OAUTH_SECRETS_FILE": "/path/to/client_secrets.json",
        "GSC_SITE_URL": "sc-domain:yoursite.com",
        "GSC_SCOPES": "readonly"
      }
    }
  }
}
```

First use opens a browser for Google sign in. Token is cached after that (locally, at `~/.gsc-mcp/`). Set `GSC_SCOPES` to `full` if you want the submission tools; omit it and you get full access, matching pre 2.3 behaviour. Running from a git checkout instead of npm? Use `"command": "node", "args": ["/path/to/Suganthans-GSC-MCP/dist/index.js"]`.

### Option B: Service Account

1. Create a Google Cloud project and enable the **Search Console API**
2. Go to **IAM & Admin > Service Accounts**, create one, download the JSON key
3. Add the service account email to your GSC property (Settings > Users and permissions > Full access)
4. Add to your Claude Desktop config:

```json
{
  "mcpServers": {
    "gsc": {
      "command": "node",
      "args": ["/path/to/Suganthans-GSC-MCP/dist/index.js"],
      "env": {
        "GSC_KEY_FILE": "/path/to/service-account.json",
        "GSC_SITE_URL": "sc-domain:yoursite.com"
      }
    }
  }
}
```

### Generative AI (v2.4)

Google's Generative AI performance report has no API, no BigQuery export, and no searchAppearance value. But Google counts every AI Mode follow-up as a brand-new query and folds AI Mode and AI Overviews into the web search type, so AI-conversation exhaust leaks into the regular query dimension with real impressions, positions and clicks. This tool mines it.

| Tool | What it answers |
|---|---|
| `genai_conversation_queries` | Which of your queries are actually AI-conversation exhaust: bare replies to the AI ("yes", "go on"), "what about X" pivot follow-ups, conversational questions, AI-visibility tracker probes, and full agent prompts logged as queries. Seven classified buckets with landing pages, plus a monthly timeline showing when reply-artefacts first appeared on your property |

### Indexing API (optional)

To use `submit_url`, `submit_batch`, and `submit_sitemap`:

1. Enable the **Web Search Indexing API** in your [Google Cloud console](https://console.cloud.google.com/apis/library/indexing.googleapis.com)
2. Your service account (or OAuth credentials) need owner-level access in Search Console

Note: Google officially says the Indexing API is for JobPosting and BroadcastEvent schema types. In practice, it processes requests for all page types.

### Multi-site

For multiple properties, add `GSC_SITE_URLS`:

```json
"env": {
  "GSC_SITE_URL": "sc-domain:primarysite.com",
  "GSC_SITE_URLS": "sc-domain:primarysite.com,sc-domain:secondsite.com"
}
```

You can also point a single call at any property your credentials can see without touching the config: every tool that queries a property takes an optional `site_url` parameter (fork change in v2.7.0 — upstream only offers it on `advanced_search_analytics`, `genai_conversation_queries` and the image-search tools). That covers `quick_wins`, `inspect_url`, `list_sitemaps`, `generate_report` and the rest. Only `submit_url` and `submit_batch` (the Indexing API is URL-based), `image_page_audit` (fetches pages directly) and `multi_site_dashboard` (takes `site_urls`) go without it. Every result names the property it ran against in `_meta.site_url`. "Which pages get image impressions but no clicks on sc-domain:secondsite.com?" just works.

Exact windows and long lists (fork change): `advanced_search_analytics` and `query_count` take an optional `start_date`/`end_date` pair (YYYY-MM-DD, both inclusive) that replaces `days`, so a calendar month is one call instead of "the last N days". `advanced_search_analytics` returns at most 500 rows per call but no longer drops the rest: the response carries `totalRows`, `hasMore` and `nextStartRow`, and calling again with `start_row` reads the next page of the same sorted list (ties are broken on the row keys, so pages never overlap). It also takes `data_state` (`all`, the default, or `final`). Example, the top 1,000 non-brand queries of October: `start_date: 2026-10-01, end_date: 2026-10-31, dimensions: [query], filters: [{dimension: query, operator: excludingRegex, expression: "brand|brnd"}], row_limit: 500`, then the same call with `start_row: 500`.

## All 37 tools

### Only in this fork (8)

| Tool | What it answers |
|---|---|
| `discover_analysis` | How is Google Discover performing? Runs `type=discover` in isolation. Discover is feed-based, not query-based, so this returns top pages, a country split and a prior-period comparison — never a query breakdown, because the API has none to give |
| `image_analysis` | How is image search performing as a surface? Runs `type=image` in isolation and returns top image queries, top pages and a prior-period comparison. Complements the per-tool image suite below by answering the surface-level question first |
| `search_appearance` | Which rich-result types does the site win, and what do they earn? Breaks performance down by `searchAppearance`, which the API only allows as the sole grouping dimension — the guard enforces that instead of letting the call fail |
| `query_count` | How many distinct keywords does the site rank for, and is that number growing? Counts unique queries, optionally scoped to a URL, sliced over time, or bucketed by position band |
| `branded_analysis` | How much search traffic comes from people who already know the brand? Splits clicks, impressions, CTR and position into branded and non-branded using Google's own `brandedClassification` (API update 2026-11; data from 2026-02-21, eligible top-level properties only), with shares, the unclassified remainder, a prior-period change, an optional day/week/month series and the top queries per side |
| `genai_performance` | How much traffic comes from Google's generative AI features? Reads the Search Analytics `scope=generativeAi` (API update 2026-12; data from 2026-05-18): clicks, impressions and CTR from AI Overviews, AI Mode and Discover's AI features, set against the overall figures of the same surface (AI share), with a prior-period change, an optional day/week/month series and splits by page, country and device. No query breakdown and no position, because the API has none for this scope. `advanced_search_analytics` takes the same `scope` for raw cuts |
| `indexing_status` | Has this URL been notified through the Indexing API, and when? Read-only (`urlNotifications.getMetadata`); it also proves, without submitting anything, that a configured account owns a property covering the URL and the Indexing API is enabled |
| `list_properties` | Which properties can each configured service account see, with which permission level, and in which order are the accounts tried? Client e-mails only, never key data. The first stop when a property answers with a permission error |

### Analysis

| Tool | What it answers |
|---|---|
| `site_snapshot` | How is the site doing overall? Clicks, impressions, CTR, position with period comparison |
| `quick_wins` | Keywords at positions 4-15 with high impressions, scored by opportunity |
| `ctr_opportunities` | Pages with high impressions but CTR below expected for their position |
| `traffic_drops` | What lost traffic, and whether it's a ranking loss, CTR collapse, or demand decline |
| `content_gaps` | Topics with search demand but no real content targeting them |
| `cannibalization_check` | Keywords where multiple pages compete against each other |
| `content_decay` | Pages declining across three consecutive 30-day periods |
| `topic_cluster_performance` | Aggregated performance for all pages matching a URL path pattern |
| `ctr_vs_benchmark` | Your actual CTR per position vs what this property itself earns at that position. Fork change: the baseline is the click curve built from the rows already fetched, not the industry study table — measured against a content property, position 1 runs around 3.5% where the study claims 28.5%, so the table stamps almost every page as underperforming. The study values survive only as a fallback for ranks with too little volume to measure |
| `inspect_url` | Is this URL indexed? Last crawl date, canonical, robots/noindex issues |
| `check_alerts` | Position drops, CTR collapses, click losses, disappeared pages. Severity-rated |
| `content_recommendations` | Prioritised actions: pages to update, content to create, pages to consolidate |
| `advanced_search_analytics` | Custom queries with flexible dimensions and filters |
| `generate_report` | Full markdown report saved to disk |
| `multi_site_dashboard` | Health check across all properties in one command |

### Image SEO (v2.3 + v2.5)

These tools pass `type=image` to the GSC Search Analytics API, which most third-party tools never expose. They cover the visual-search surface end-to-end.

| Tool | What it answers |
|---|---|
| `image_keyword_overview` | Top image-search queries on the site, sorted by impressions, clicks, or position |
| `image_search_quick_wins` | Image queries at positions 4-15 with high impressions, scored by image-CTR opportunity. The CTR baseline is calibrated for image search, which runs roughly 5-6x lower than web at equivalent positions |
| `compare_web_vs_image` | Same query, side-by-side performance across web and image surfaces, with an impressions ratio that surfaces where image search carries disproportionate volume |
| `image_pages_overview` | Pages on the site ranked by image-search performance. Pairs with `image_keyword_overview` to map queries back to the pages carrying them |
| `image_keyword_trends` | Period-over-period deltas for image-search queries. Impressions delta and position delta (negative position delta means the query improved its average rank) |
| `image_impressions_no_clicks` | Query and page pairs earning meaningful image impressions but near-zero clicks. The textbook thumbnail-not-converting pattern |
| `image_content_decay` | Image-search version of `content_decay`. Pages losing image-search traffic across 3 consecutive 30-day periods, sorted by total click loss |
| `image_page_audit` | Fetches pages from your own site and audits every image on them: alt text, filenames, width/height attributes, lazy loading on the LCP candidate, srcset, format and weight, intrinsic dimensions vs the ~250x200 indexing minimum, ImageObject and licensable schema, max-image-preview, and in-file metadata (camera EXIF, IPTC editorial fields, XMP DigitalSourceType). The bridge from "which pages fail" to "why they fail" (v2.5) |

### Indexing

| Tool | What it does |
|---|---|
| `submit_url` | Submit a URL to Google's Indexing API for crawling |
| `submit_batch` | Batch submit up to 200 URLs (daily quota) |
| `submit_sitemap` | Notify Google of a new or updated sitemap |
| `list_sitemaps` | All submitted sitemaps with status, errors, and indexed counts |

### Safety

| Tool | What it does |
|---|---|
| `verify_claim` | Self-check: re-queries GSC data to verify a numeric claim before presenting it |

**Fetch and file limits.** Two tools touch more than the Search Console API, and both are bounded so an agent steered by prompt-injected content cannot turn them against the machine they run on:

- `image_page_audit` only audits pages on a Search Console property this account can see (plus any set in `GSC_SITE_URL` / `GSC_SITE_URLS`). Images may come from any host, but no request and no redirect hop may go to a private, loopback, link-local or otherwise non-public address, and page and image bodies are size-capped. Refused URLs come back as `fetch_refused` with the reason.
- `generate_report` takes a file name, not a path. Reports go into `GSC_REPORT_DIR` (or the server's working directory) and never overwrite an existing file.

## What makes this different from other Google Search Console MCP servers

**Analysis, not just API access.** Most Google Search Console MCP servers wrap the raw API. This one ships with pre-built analysis: opportunity scoring, cannibalisation detection, decay tracking, CTR benchmarking, traffic drop diagnosis. You ask a question, it runs the analysis and tells you what to do.

**Local and private.** No hosted middleman, no account, no plan. The server runs on your machine, tokens are cached on your machine, and your Search Console data travels directly between your machine and Google. The developer operates no servers and receives nothing. Read only scope by default.

**Hallucination guardrails.** Every tool instructs Claude to base analysis only on returned data. Provenance metadata in every response. The `verify_claim` tool lets Claude fact-check its own numbers. Credit to [Krinal Mehta](https://www.linkedin.com/in/krinal/) for pushing this.

**Visual dashboards.** Results render as rich, interactive visualisations in Claude Desktop. Summary cards, colour coded indicators, bar charts, and tabbed sections. Not plain text dumps.

**Fresh data.** Uses `dataState: 'all'` so data matches the GSC dashboard, not 2-3 days stale.

**Proactive, not reactive.** Alerting, content recommendations, and scheduled reports catch problems before you think to look.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GSC_AUTH_MODE` | No | `oauth` or `service_account` (default: `service_account`) |
| `GSC_KEY_FILE` | Service account mode | Path to service account JSON key |
| `GSC_SERVICE_ACCOUNT_JSON` | Service account mode (alt) | The complete service account key as a string, e.g. injected by a secret manager. Takes precedence over `GSC_KEY_FILE` (fork) |
| `GSC_SERVICE_ACCOUNT_JSON_<NAME>` | No | Further service accounts, one key per variable. Each call uses the preferred account whose `sites.list` contains the property and retries with the next one when Google answers 403; the error then names every account tried (fork) |
| `GSC_ACCOUNT_ORDER` | No | Preference order of the accounts, comma-separated client e-mails or their part before the `@`, e.g. `new-account,old-account`. Default: `GSC_SERVICE_ACCOUNT_JSON` first, then the named variables alphabetically (fork) |
| `GSC_OAUTH_SECRETS_FILE` | OAuth mode | Path to OAuth client secrets JSON |
| `GSC_OAUTH_CLIENT_ID` | OAuth mode (alt) | OAuth client ID |
| `GSC_OAUTH_CLIENT_SECRET` | OAuth mode (alt) | OAuth client secret |
| `GSC_SITE_URL` | Yes | Primary GSC property URL |
| `GSC_SITE_URLS` | No | Comma-separated list for multi-site |
| `GSC_REPORT_DIR` | No | Folder `generate_report` writes into (default: the server's working directory) |
| `GSC_SCOPES` | No | `readonly` or `full` (default: `full`). Read only keeps the Google consent to a single view permission; submission tools then explain how to upgrade |

## Full guide

Step-by-step setup with screenshots, use cases, and examples:

**[suganthan.com/blog/google-search-console-mcp-server/](https://suganthan.com/blog/google-search-console-mcp-server/)**

## Changelog

**v2.11.0 (fork)** Search Analytics API update 2026-12. New tool `genai_performance` and a `scope` parameter on `advanced_search_analytics` (`overall` default, `generativeAi`): clicks, impressions and CTR from AI Overviews, AI Mode and Discover's AI features, from 2026-05-18, on the surfaces web, webMultimodal and discover. A guard rejects what the scope cannot answer (query, searchAppearance, brandedClassification, position, other surfaces) before the request. Platform properties (YouTube, Instagram, TikTok, X; site URLs `sc-creator-profile:…`): `list_properties` shows their platform and handle, and `site_url` accepts the exact URL or a handle such as `youtube:@channel`.

**v2.10.0 (fork)** Automatic property choice. `site_url` no longer has to match Google's spelling: a short form such as `example.com/nl` or `example.org` is mapped to the exact property the credentials can see (`https://www.example.com/nl/`, `sc-domain:example.org`), and an inaccessible URL-prefix spelling falls back to the domain property that covers it. Without `site_url`, a page URL in the call (`url`, a `page` filter, `url_contains` with a host) selects the property it belongs to; the most specific one wins (URL-prefix before domain, longer prefix before shorter). Anything that cannot be matched behaves as before: an unknown `site_url` goes to Google unchanged, no hint means the instance default. The property list is every property any configured service account sees (`sites.list`, cached per account for ten minutes); which account then queries it is decided as before. `_meta.site_url_resolved` says when the server chose (`shorthand` or `url`, with the input it used). `multi_site_dashboard` maps short forms in `site_urls` the same way.

**v2.9.1 (fork)** The Indexing API (`submit_url`, `submit_batch`) now uses the same keys as every other tool. Before, it read only `GSC_KEY_FILE`, so any instance fed through `GSC_SERVICE_ACCOUNT_JSON` failed every submission with "GSC_KEY_FILE is required". Each URL goes to the account that is Owner of a property covering it, falling back to the next account on 403; the error names the accounts tried and the two preconditions (Owner, not Full user; Web Search Indexing API enabled in the Cloud project). New read-only tool `indexing_status` checks a URL without submitting it.

**v2.9.0 (fork)** Several service accounts in one instance. Every `GSC_SERVICE_ACCOUNT_JSON_<NAME>` variable adds an account; `GSC_ACCOUNT_ORDER` sets the preference. Each call picks the preferred account that lists the property in `sites.list` and repeats the whole call with the next account when Google refuses with 403 ("insufficient permission", "you do not own this site"), so a property shared with only one of the accounts just works. The sitemap tools try every account on the exact property before falling back to the URL-prefix variants. When all accounts are refused, the error names each account tried and Google's reason, never key data. Clients are now built per account instead of through the global `google.options()`. New tool `list_properties` shows what each account can see.

**v2.8.0 (fork)** Search Analytics API update of November 2026. New tool `branded_analysis` for the branded / non-branded split. `advanced_search_analytics` accepts `brandedClassification` as a dimension and a filter (plus a `branded` shortcut), several devices or countries in one call (`devices`, `countries`, sent as the new `filterLists`, e.g. DACH), and the `webMultimodal` surface (Google Lens, Circle to Search, image uploads). The API rules fail early with a clear message: brand filter only with `equals`, never together with a query filter, and no dimension both as filter and list. An empty branded result is flagged, because ineligible properties return no rows rather than zero.

**v2.7.0 (fork)** `site_url` on every property tool. Before, only 14 of 33 tools accepted a per-call property; the other 19, including `quick_wins` and `inspect_url`, always ran against `GSC_SITE_URL`. The override now lives in an `AsyncLocalStorage` that `getConfig()` reads, so nested calls (`generate_report`, `inspectUrl`, `fetchAllRows`) pick it up without each tool threading it through; the per-tool `siteUrl` parameters the 14 older tools carried, and the override argument on `fetchAllRows`, are gone. `_meta.site_url` in every result names the property used.

**v2.5.1** Three fixes from the issue queue. The sitemaps tools now call `sc-domain:` properties as-is, which the Sitemaps API supports and always has; the old URL-prefix rewrite manufactured a 403, blamed the API for it, and on some accounts silently returned a stale URL-prefix property's sitemap list instead of the domain property's. The rewrite survives only as a fallback for accounts whose permission genuinely lives on a URL-prefix property. Credit to [pauljlange](https://github.com/pauljlange) for proving the premise wrong with raw API calls. Service-account mode now requests the same scope set as the OAuth flow, so `submit_url` and `submit_batch` work with service accounts and the `GSC_SCOPES=readonly` tier applies there too; the OAuth half of this shipped earlier via [tomschmidty12-sys](https://github.com/tomschmidty12-sys)'s PR, after [stuli1989](https://github.com/stuli1989) reported it and sent the first fix for both modes in [#3](https://github.com/Suganthan-Mohanadasan/Suganthans-GSC-MCP/pull/3). And the Google client libraries are bumped (googleapis 144 to 176, google-auth-library 10, gaxios 7) so token fetches use Node's native fetch; the old node-fetch path failed to decompress Google's gzip token responses on Node 22 and newer, which broke service accounts, most visibly on Windows. Credit to [wilotas](https://github.com/wilotas) for the full diagnosis and the verified fix. Also fixed: the one-click desktop bundle. Every previous `.mcpb` shipped without the googleapis package internals (the packer silently pruned them), so the extension could never start, and "Unable to connect to extension server" was this bug, not your config. The v2.5.1 bundle carries the complete production dependency tree and was runtime-tested against the live API before upload, which is why it is bigger. Credit to [VeloWulf](https://github.com/VeloWulf) for the report.

**v2.5.0** Image page audit. `image_page_audit` fetches up to 5 pages from your own site and audits every image on them against the on-page factors that decide image-search performance: missing, empty, generic, filename-as-alt or duplicate alt text, camera-default and stock-agency-default filenames (shutterstock_524347192.jpg tells Google nothing), missing width/height attributes, lazy loading on the LCP candidate, srcset coverage, file format and weight (flags photos shipped as PNG and anything over 500KB), intrinsic dimensions against Google's ~250x200 indexing minimum, ImageObject and licensable-field schema, primaryImageOfPage, max-image-preview, inline background images, and the metadata inside the image files via exifr: camera EXIF and GPS that should be stripped, IPTC Creator/Copyright/Caption that should survive your CMS, and XMP DigitalSourceType on AI-generated images. Returns per-image findings, page-level checks, and an ordered top_fixes list. Pairs with `image_impressions_no_clicks` and `image_search_quick_wins`: those name the pages, this names the reasons. Fetches only the URLs it is given, so the privacy model is unchanged: your data goes to Google and your own site and nowhere else. New dependencies: node-html-parser, image-size, exifr (all pure JS, no native builds). The 7 image-search analysis tools also gain the optional `site_url` override that `advanced_search_analytics` already had, so any of them can be pointed at any property your credentials can see without editing the config. Launch post with the full workflow on real client data: ["One Page Earned 102,657 Image Impressions and 2 Clicks"](https://suganthan.com/blog/gsc-mcp-image-seo-tools/).

![Per-image findings from image_page_audit](screenshots/image-page-audit.jpg)

**v2.4.0** Generative AI conversation queries. `genai_conversation_queries` finds the AI conversation fragments hiding in your regular query data and sorts them into seven kinds: reply artefacts ("yes", "go on"), pivot follow-ups ("what about resend?"), conversational questions, tracker probes, agent harnesses, pasted strings, and a review pile. Google counts every AI Mode follow-up as a brand new query, so these rows carry real impressions, positions and clicks, and the dedicated Generative AI report has no query view, which makes this the only query-level AI evidence available anywhere. One call classifies sixteen months of your queries, attaches landing pages via query and page grouping, and returns a monthly reply-artefact timeline. Plain Search Analytics API, no BigQuery, no new permissions. Full method and findings: [the launch post](https://suganthan.com/blog/ai-mode-queries-search-console/). Sparked by [Anastasia Kourou surfacing the queries](https://www.linkedin.com/posts/anastasia-kourou-4b393034_hi-john-mueller-i-am-noticing-some-unusual-share-7489988919229353984-FJ0m/) with John Mueller confirming the mechanism, and by [Ross Tavendale asking](https://x.com/rtavs/status/2084710985298780579) how to reverse engineer it.

![Reply artefact queries classified by the new tool](screenshots/genai-conversation-queries.jpg)

**v2.3.0** Image SEO suite and one command setup. 7 new tools that pass `type=image` to the GSC Search Analytics API, plus a `type` parameter on `advanced_search_analytics` covering all 6 GSC search surfaces (web, image, video, news, discover, googleNews). The image-search surface was invisible to most third-party SEO tools because they default to `type=web` and never expose the others; v2.3 makes it queryable end-to-end. Also new: `npx suganthan-gsc-mcp setup`, a wizard that signs you in, verifies the connection with a live call, and writes your Claude Desktop and Claude Code configs; a read only scope tier (`GSC_SCOPES=readonly`, now the setup default) so the standard consent asks for one view permission; and a one click Claude Desktop bundle (`.mcpb`) on the releases page.

**v2.2.2** Published to npm as `suganthan-gsc-mcp`. Config can now use `npx` instead of a local checkout path.

**v2.2.1** Fixed OAuth EADDRINUSE crash when multiple tool calls triggered concurrent authentication flows. The server now reuses the active auth session instead of spawning duplicate listeners. Thanks to [Rushabh Rathod](https://github.com/rushabhhh) for finding and reporting this.

**v2.2.0** Visual dashboard rendering. All analysis tools now produce rich, interactive visualisations in Claude Desktop with summary cards, colour coded indicators, bar charts, and tabbed sections instead of plain text output. No reinstall needed, just restart Claude Desktop.

![Visual dashboard rendering in Claude Desktop](screenshots/visual-dashboard.jpg)

**v2.1.0** Added Indexing API tools: submit\_url, submit\_batch, submit\_sitemap, list\_sitemaps. Request Google to crawl and index pages directly from Claude.

**v2.0.0** Added OAuth authentication, advanced search analytics, check\_alerts, content\_recommendations, generate\_report, multi\_site\_dashboard, verify\_claim. Server grew from 10 to 16 tools.

**v1.1.0** Added hallucination guardrails: explicit prompts in tool descriptions, data provenance metadata in responses, and verify\_claim self-checking tool. Thanks to [Krinal Mehta](https://www.linkedin.com/in/krinal/) for the feedback.

**v1.0.0** Initial release with 10 analysis tools and service account authentication.

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE) for details. Use it, fork it, build on it. Just keep the attribution.

---

## Built by Suganthan Mohanadasan

I write about organic search, AI, and the tools I build on [suganthan.com](https://suganthan.com/).

### Posts about this server

| Post | What it covers |
|---|---|
| [Google Search Console MCP setup guide](https://suganthan.com/blog/google-search-console-mcp-server/) | Step by step setup with screenshots, for OAuth and service accounts |
| ["Yes, Go On": The AI Conversations Leaking Into Your Search Console](https://suganthan.com/blog/ai-mode-queries-search-console/) | The research behind `genai_conversation_queries` (v2.4) |
| [One Page Earned 102,657 Image Impressions and 2 Clicks](https://suganthan.com/blog/gsc-mcp-image-seo-tools/) | The image SEO tools on real client data (v2.3 and v2.5) |
| [How my MCP calculates average position](https://suganthan.com/notes/gsc-average-position/) | The maths behind every position figure, and how to make Claude prove a number |

### Outgrowing the Search Console API?

The [BigQuery MCP Server](https://github.com/Suganthan-Mohanadasan/Suganthans-BigQuery-MCP-Server) reads your Search Console bulk export instead of the API, so large sites keep the rows the API cuts and you can see how much of your traffic sits behind anonymised queries. It has 33 tools, including ML forecasting, anomaly detection, and GA4 revenue per keyword. [Setup guide](https://suganthan.com/blog/bigquery-mcp-server/).

### Follow along

[![suganthan.com](https://img.shields.io/badge/suganthan.com-305686?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI%2BPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cGF0aCBkPSJNMTIgMmExNC41IDE0LjUgMCAwIDAgMCAyMCAxNC41IDE0LjUgMCAwIDAgMC0yMCIvPjxwYXRoIGQ9Ik0yIDEyaDIwIi8%2BPC9zdmc%2BCg%3D%3D)](https://suganthan.com/)
[![Newsletter](https://img.shields.io/badge/Newsletter-305686?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI%2BPHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjE2IiB4PSIyIiB5PSI0IiByeD0iMiIvPjxwYXRoIGQ9Im0yMiA3LTguOTcgNS43YTEuOTQgMS45NCAwIDAgMS0yLjA2IDBMMiA3Ii8%2BPC9zdmc%2BCg%3D%3D)](https://suganthan.com/newsletter/)
[![Suganthan Mohanadasan on LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZD0iTTIwLjQ0NyAyMC40NTJoLTMuNTU0di01LjU2OWMwLTEuMzI4LS4wMjctMy4wMzctMS44NTItMy4wMzctMS44NTMgMC0yLjEzNiAxLjQ0NS0yLjEzNiAyLjkzOXY1LjY2N0g5LjM1MVY5aDMuNDE0djEuNTYxaC4wNDZjLjQ3Ny0uOSAxLjYzNy0xLjg1IDMuMzctMS44NSAzLjYwMSAwIDQuMjY3IDIuMzcgNC4yNjcgNS40NTV2Ni4yODZ6TTUuMzM3IDcuNDMzYTIuMDYyIDIuMDYyIDAgMDEtMi4wNjMtMi4wNjUgMi4wNjQgMi4wNjQgMCAxMTIuMDYzIDIuMDY1em0xLjc4MiAxMy4wMTlIMy41NTVWOWgzLjU2NHYxMS40NTJ6TTIyLjIyNSAwSDEuNzcxQy43OTIgMCAwIC43NzQgMCAxLjcyOXYyMC41NDJDMCAyMy4yMjcuNzkyIDI0IDEuNzcxIDI0aDIwLjQ1MUMyMy4yIDI0IDI0IDIzLjIyNyAyNCAyMi4yNzFWMS43MjlDMjQgLjc3NCAyMy4yIDAgMjIuMjIyIDBoLjAwM3oiLz48L3N2Zz4K)](https://www.linkedin.com/in/suganthan-mohanadasan/)
[![Follow @suganthan on X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/suganthan)
[![Suganthan Mohanadasan on GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Suganthan-Mohanadasan)
[![Follow Suganthan on Google](https://img.shields.io/badge/Google-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://profile.google.com/cp/Cg0vZy8xMXExX2pkY3Fi)

If you find it useful, star it.
