# Market Flow

Market Flow is a hackathon prototype for exploring the Indian equity market. It brings market breadth, directional stock rankings, chart evidence, and a trade journal into a single workspace.

The workspace now starts in **LIVE** mode using Yahoo Finance's public NSE chart endpoint for the 218-symbol NSE F&O universe, plus NSE's public futures-OI endpoint for liquidity signals. It keeps an explicit **DEMO** fallback. It is not a licensed exchange-data product, not a trading service, and not affiliated with OrderBlock.

## Run locally

You’ll need Git, Node.js 22.12 or later, and npm. The app runs without an API key, database, broker account, or `.env` file.

```bash
git clone https://github.com/rudrameher4545/Stock-data.git
cd Stock-data
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). If port 3000 is busy, use the local URL printed in the terminal.

## Quick demo for hackathon judges

1. Open [the demo login](http://localhost:3000/login?demo=1) and click **Continue with demo account**. The shortcut signs you in without an account.
2. Select **DEMO** in the workspace top bar. DEMO uses built-in sample data and works without a live market feed. The app starts in **LIVE** by default.
3. Open **Terminal** and click a ranked stock to inspect its chart and order-block levels. Then open **X-Ray** to compare how stocks moved through the session.
4. Open **Journal** to review the sample trades and their realised P&L, or use **Add trade** to try the workflow. Entries stay in your browser.

[Terminal screenshot](screenshots/final-demo-terminal.png) · [Market X-Ray screenshot](screenshots/final-demo-xray.png)

## Tests and production build

```bash
npm test
npm run typecheck
npm run build
npm start
```

`npm start` serves the production build. Stop the development server first if it’s using the same port.

## Data modes

| Mode | What it does |
|---|---|
| **LIVE** (default) | A Next.js server route fetches completed 1-minute NSE cash bars and three months of daily history for the 218-symbol F&O universe, plus one futures-OI snapshot. Quotes, strength, liquidity and OI refresh every 60 seconds. |
| **DEMO** | Deterministic local fixtures. The original demo dataset remains available for offline evaluation, screenshots and tests. |

The topbar exposes a `LIVE / DEMO` selector, feed health with coverage, as-of time, snapshot version and a manual refresh. A failed live request shows an explicit error gate and never silently substitutes demo data. The selection is stored in `localStorage` under `mf:data-mode`.

### Live source

- Prices: Yahoo Finance public `v8/finance/chart` endpoint (`RELIANCE.NS`, `M&M.NS`, …), queried server-side.
- Open interest: NSE public `live-analysis-oi-spurts-underlyings` endpoint, fetched after a cookie warm-up. It is futures-series OI, not option OI.
- API routes: `GET /api/market/live` (`?refresh=1` bypasses the 30-second server cache), `GET /api/market/bars/:instrumentId` for on-demand session bars, and `GET /api/market/xray` for full-session trail shapes.
- Refresh: client polls every 60 seconds while the regular session is open, pauses after the close, and resumes automatically at the next weekday open. Daily history is cached server-side for four hours; the snapshot carries the last 30 one-minute bars per stock for sparklines, while the full session loads on demand in the chart drawer.
- Calculations: completed 1-minute bars are aggregated to 5-minute bars for detection. The same strength, percentile, sector, candidate, order-block, level, VWAP and liquidity engine is used in both modes.
- Coverage: **218 / 218** instruments have a working Yahoo mapping in the current build. A missing symbol is reported as excluded, never forward-filled.
- OI coverage: **218 / 218** underlyings are matched from the NSE payload in the current build. A missing OI row is unavailable, never inferred from cash volume.
- Health: `PARTIAL` while excluded/missing symbols exist, `STALE` when the latest completed bar is older than 180 seconds during the session, `DISCONNECTED` with zero fresh coverage. After the close, the final close snapshot is retained and labelled CLOSED.

> **Rights and caveat:** Yahoo Finance is an unofficial public endpoint for personal evaluation. It is not a licensed NSE feed, has no uptime entitlement, and must not be redistributed or represented as a professional data product. A production release needs a provider/exchange arrangement appropriate for its distribution model.

## Demo authentication (intentional)

This build uses a deliberately simple local sign-in, not production authentication:

- Any **non-empty** username and any **non-empty** password are accepted.
- The password is never stored, checked or transmitted. The sign-in screen tells users not to enter a real password.
- The username is stored in `localStorage` as the local session. Refreshing retains it; Sign out clears it.
- `/app` and `/admin` routes are guarded client-side. This is **not** a server security boundary.

**Continue with demo account** enters immediately. `/login?demo=1` pre-fills a demo identity.

## Routes

| Route | Purpose |
|---|---|
| `/` | Marketing page, workflow, methodology, FAQ and demo CTA |
| `/features`, `/pricing`, `/updates` | Product detail, access configuration and release notes |
| `/login` | Any-credential demo sign-in |
| `/app` | Market context, breadth, sectors and highlighted candidates |
| `/app/terminal` | Bullish/bearish ranked boards, liquidity board, search, sector filter and chart drawer |
| `/app/xray` | Market X-Ray: stacked session trails, bull/bear spine and participation wall |
| `/app/market` | Dot market map and sector participation |
| `/app/stocks/:instrumentId` | Shareable stock detail route |
| `/app/journal` | Realised P&L calendar, filters, trade table and setup review |
| `/app/learn`, `/app/learn/:lessonId` | Lessons and saved progress |
| `/app/community`, `/app/community/:postId` | Local demo feed, replies, likes, reports and editing |
| `/app/account`, `/app/account/data` | Profile, theme, live/demo source status, export |
| `/admin` | Feed health, instruments, calendar overrides, content, moderation, entitlements and audit |
| `/legal/:slug` | About, contact, terms, privacy, disclaimer, disclosures and refunds |

`/about`, `/contact`, `/terms`, `/privacy`, `/disclaimer`, `/disclosures`, `/refunds` redirect to the corresponding legal page.

## Live calculation pipeline

`lib/live-server.ts` plus the shared universe in `lib/universe.ts`:

1. Fetch 1-minute current-session bars and daily 3-month history per mapped symbol, with retries, 5-way concurrency and server-side daily caching.
2. Discard the forming final 1-minute bar. Only completed bars enter calculations.
3. Build a 50-calendar-day baseline from valid completed daily sessions; fewer than 20 produces `strength: unavailable`.
4. Compute strength from the first regular-session open, running high/low and latest completed close. A positive score requires `C > O` and `U > 2D`; bearish is symmetric; otherwise zero.
5. Run the order-block engine on completed 5-minute bars (confirmed swings, structural break, opposite candle, ATR(14), break-bar body/range and true-range filters).
6. Freeze levels at detection, calculate bar-based session VWAP, rank by absolute strength, apply the candidate caps (3 per side, 2 per sector) and exclude stale/anomalous names.
7. Compute a 0–100 liquidity score from strength, futures OI change, 15-minute momentum and session traded value. Choppy moves (strength exactly zero) score zero; missing OI or momentum is renormalised, not counted as zero.
8. Publish one atomic `MarketSnapshot` with mode, source, as-of, snapshot version, coverage, OI coverage and health.
9. Keep the full-session bars in memory so `/api/market/xray` can serve 72-point trail shapes without refetching Yahoo for every chart.

Unavailable history or missing levels produce explicit `unavailable` states. No price is forward-filled across a gap.

## Demo calculation version

`mvp-1.1.0` in `lib/calculations.ts`, `lib/orderblocks.ts` and `lib/liquidity.ts`; live snapshots are labelled `mvp-1.1.0-live` because the baseline comes from live daily history. Tests cover:

- Positive, negative, choppy and unavailable strength fixtures.
- Tied percentiles and side-rank stability.
- VWAP coverage and unavailable R:R.
- Chronological swing confirmation, invalidation and duplicate-break protection.
- Live Yahoo OHLC parsing with null/invalid rows.
- Liquidity scoring: choppy zero, aligned OI build-up, bearish short build-up, renormalisation and unavailable states.
- X-Ray lane splitting, OI build-up classification and session sampling.
- NSE OI parsing, invalid rows and change-percent derivation.
- F&O universe size, unique ids and sector spread.
- Journal long/short math, costs, IST close-day attribution, validation and sample data.

## Persistence and privacy

There is no server database in this build. LocalStorage keys:

- `mf:session` — demo session
- `mf:theme` — light/dark/system
- `mf:data-mode` — LIVE/DEMO
- `mf:journal:<username>` — journal records, isolated per demo username
- `mf:lessons:<username>` — lesson progress
- `mf:provider:<username>` — demo provider connection state
- `mf:community:v2` — local community feed and moderation state
- `mf:calendar:v1`, `mf:audit:v1` — calendar overrides and local action log

Account → **Export my data** downloads a JSON copy of journal, lesson progress and provider state. Live requests send only public instrument symbols to Yahoo; no username, journal note or password is sent. The app server may expose its IP to Yahoo. No analytics service receives private notes.

## Verification

- `npm test`: **40 passed**.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- Browser end-to-end: any-credential login, live snapshot load, LIVE↔DEMO switch, X-Ray trails/paths/cards and sector/side filters, closed-session pause, drawer/Escape/focus restoration, command search, journal add/delete/undo, lesson completion, community post, provider screen, admin moderation/calendar/audit, mobile and tablet layouts. No page or console errors.

Screenshots are in `screenshots/` (`final-live-home.png`, `final-live-terminal.png`, `final-live-liquidity.png`, `final-live-liquidity-drawer.png`, `final-live-xray.png`, `final-live-stock.png`, `final-live-market.png`, `final-live-provider.png`, `final-live-mobile.png`, `final-demo-terminal.png`, `final-demo-liquidity.png`, `final-demo-xray.png`).

## Known limitations

- Live data uses unofficial public Yahoo and NSE endpoints with no SLA; either may rate-limit, delay or change. The first 218-symbol scan takes roughly 20–30 seconds; later snapshots reuse cached daily history and take about 15 seconds.
- LIVE polls over HTTP rather than an exchange WebSocket. It does not fetch exchange holidays, special sessions or a provider calendar; session phase uses regular weekday hours.
- OI is the futures series from NSE's public OI-spurts payload. Option OI, option-chain analytics and derivatives execution are not implemented. A missing OI row is shown as unavailable.
- No production identity/auth, server-enforced roles, database, SSE stream, billing checkout, trade execution, recommendations, options strategy builder, watchlists or alerts.
- Corporate-action adjustment handling is limited to what Yahoo daily history supplies; unexplained discontinuities are not fully quarantined.
- Corporate renames are handled by the current NSE F&O symbols (`GMRAIRPORT`, `LTM`, `TMPV`, `ETERNAL`); stale aliases are not carried forward.
- The X-Ray trail shape is normalised per stock for legibility; vertical lane order is presentation, not a price axis. The side, colour and bias use the actual previous-close return.
- The demo and community/journal content is local and labelled; administrative actions are not server-enforced or immutable in this build.
