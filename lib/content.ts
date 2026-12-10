export interface Lesson {
  id: string;
  title: string;
  summary: string;
  category: string;
  minutes: number;
  order: number;
  published: boolean;
  sample: boolean;
  sections: Array<{ heading: string; body: string }>;
}

export const LESSONS: Lesson[] = [
  {
    id: "reading-market-participation",
    title: "Reading market participation",
    summary: "Separate breadth, directional strength and sector participation before you shortlist a stock.",
    category: "Foundations",
    minutes: 8,
    order: 1,
    published: true,
    sample: true,
    sections: [
      { heading: "Breadth is not strength", body: "Breadth counts how many covered stocks are above or below the previous close. Strength measures directional movement from today's open against a stock's typical daily range. A stock can be up on the day and still neutral on strength if most of its move happened in the opening gap." },
      { heading: "Read the denominator", body: "Every breadth and sector number should tell you how many instruments contributed. A sector average built from three of six stocks is not the same as one built from all six. Market Flow labels low sector coverage rather than filling missing values with zero." },
      { heading: "Use one snapshot at a time", body: "Boards, breadth and candidate cards must refer to the same snapshot version. If you mix timestamps, two panels can disagree without either being wrong. Check the as-of label before acting on a comparison." },
    ],
  },
  {
    id: "order-blocks-without-mystique",
    title: "Order blocks without mystique",
    summary: "A practical reading of the zone, invalidation and the evidence that created the setup.",
    category: "Chart work",
    minutes: 11,
    order: 2,
    published: true,
    sample: true,
    sections: [
      { heading: "A zone is a record, not a promise", body: "In this build, an order-block box records a completed structural break and the opposite candle before it. It is a way to organise price evidence. It is not proof that institutional orders rest at that price." },
      { heading: "Detection is chronological", body: "Swing points are confirmed only after the second following bar closes. The zone appears after the break bar closes. When you replay a historical session, the app must never show a setup before its detection timestamp." },
      { heading: "Invalidation is separate from a wick", body: "A bullish zone is invalidated by a completed close below the zone low, not by a wick through it. A retest is a later bar that overlaps the zone. The two fields tell different stories and should not be collapsed into one status." },
    ],
  },
  {
    id: "risk-before-reward",
    title: "Risk before reward",
    summary: "How invalidation, level snapshots and R:R are displayed without turning a ratio into a probability.",
    category: "Execution",
    minutes: 9,
    order: 3,
    published: true,
    sample: true,
    sections: [
      { heading: "Start with the invalidation reference", body: "The published reference is one tick beyond the zone. It is a chart-planning level, not a stop order. Your position size and actual order handling remain your decisions." },
      { heading: "Frozen evidence", body: "Levels are captured when the setup is detected. If price later crosses one, the app marks it crossed and keeps the original price. Moving the target after the fact would make the historical plan unreadable." },
      { heading: "A ratio is not a probability", body: "R:R compares the distance from zone to reference with the distance from zone to a selected level. A 2:1 ratio does not mean a 67% chance. When the second level or the risk distance is missing, R:R is unavailable rather than invented." },
    ],
  },
  {
    id: "journal-as-a-feedback-loop",
    title: "The journal as a feedback loop",
    summary: "Record the setup, the invalidation and the costs so your review has something honest to measure.",
    category: "Review",
    minutes: 7,
    order: 4,
    published: true,
    sample: true,
    sections: [
      { heading: "Write the reason, not the outcome", body: "A useful note describes what you saw and which condition you were trading. A note that only says 'good trade' cannot help you review the decision later." },
      { heading: "Costs change the result", body: "Net P&L subtracts the costs you enter. Include them. A small gross gain can be a net loss, and a zero-net trade still counts in the win-rate denominator as a breakeven." },
      { heading: "Close day owns the P&L", body: "A multi-day trade is realised on its closing day in Asia/Kolkata. Open trades remain separate and do not enter realised totals." },
    ],
  },
];

export interface CommunityReply {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  sample?: boolean;
}

export interface CommunityPost {
  id: string;
  author: string;
  body: string;
  symbol: string | null;
  createdAt: string;
  likes: string[];
  replies: CommunityReply[];
  reports: Array<{ reporter: string; reason: string; at: string }>;
  hidden: boolean;
  moderationReason?: string;
  sample?: boolean;
  edited?: boolean;
}

export const SEED_POSTS: CommunityPost[] = [
  {
    id: "post-breadth-1",
    author: "demo.ananya",
    body: "Demo post — watching how banking participation improves while IT stays mixed. The useful part today is the coverage count, not the headline index.",
    symbol: "HDFCBANK",
    createdAt: "2026-11-05T10:12:00+05:30",
    likes: ["demo.rohan"],
    replies: [
      { id: "reply-1", author: "demo.rohan", body: "Agreed. The sector denominator makes the comparison much clearer.", createdAt: "2026-11-05T10:18:00+05:30", sample: true },
    ],
    reports: [],
    hidden: false,
    sample: true,
  },
  {
    id: "post-zone-2",
    author: "demo.rohan",
    body: "Demo post — the HAL zone is back at its origin after the retest. I am keeping the invalidation line on the chart and ignoring the intraday wick below it.",
    symbol: "HAL",
    createdAt: "2026-11-05T09:58:00+05:30",
    likes: ["demo.ananya", "demo.kabir"],
    replies: [],
    reports: [],
    hidden: false,
    sample: true,
  },
  {
    id: "post-journal-3",
    author: "demo.kabir",
    body: "Demo post — reviewing last week's journal. The losing trades were not bad setups; they were trades where I moved the invalidation reference after entry. Logging that rule now.",
    symbol: null,
    createdAt: "2026-11-04T18:22:00+05:30",
    likes: ["demo.ananya"],
    replies: [
      { id: "reply-2", author: "demo.ananya", body: "The setup tag review makes that pattern visible quickly.", createdAt: "2026-11-04T19:05:00+05:30", sample: true },
      { id: "reply-3", author: "demo.kabir", body: "Exactly — I added a note field rule too.", createdAt: "2026-11-04T19:24:00+05:30", sample: true },
    ],
    reports: [],
    hidden: false,
    sample: true,
  },
];

export const UPDATES = [
  {
    version: "0.7.0",
    date: "5 November 2026",
    title: "Market X-Ray",
    items: [
      "A new X-Ray page draws every covered stock as a session trail: bullish above the spine, bearish below, with lane intensity driven by the liquidity score.",
      "The participation wall ranks the top 20 names in the current filter and labels long build-up, short build-up, short covering or long unwinding from price and OI.",
      "Full-session trail data comes from the cached one-minute bars through /api/market/xray; DEMO falls back to local deterministic bars.",
      "Trail shape is normalised per stock for legibility. Side, colour and bias use the actual previous-close return; lane order is not a price axis.",
    ],
  },
  {
    version: "0.6.0",
    date: "5 November 2026",
    title: "F&O universe and liquidity signals",
    items: [
      "The live universe now covers the NSE F&O list: 218 cash underlyings, replacing the previous 58-name mapping.",
      "A 0–100 liquidity score combines directional strength, futures open-interest change, 15-minute momentum and session traded value; choppy names score zero.",
      "Futures OI is read from NSE's public OI-spurts endpoint. Missing OI is shown as unavailable, never inferred from cash volume or set to zero.",
      "The terminal adds a Liquidity board across both sides, and stock detail shows OI, momentum, traded value and the score components.",
      "Coverage, OI coverage and the as-of timestamp are published in every snapshot; the legal disclosures describe the public sources.",
    ],
  },
  {
    version: "0.5.0",
    date: "5 November 2026",
    title: "Live public data adapter",
    items: [
      "LIVE mode is now the workspace default and polls Yahoo Finance's public NSE chart endpoint every 60 seconds.",
      "Strength, order-block detection, VWAP, ranks and candidates are recalculated from completed live one-minute bars and three months of daily history.",
      "The topbar shows LIVE/DEMO, feed health, as-of time and snapshot version; switching to DEMO is explicit and a failed live request never silently falls back.",
      "Coverage is 55 of 58 instruments in the current mapping: LTIM, TATAMOTORS and HEXAWARE are reported as excluded rather than forward-filled.",
      "Production still requires a licensed provider adapter suitable for the intended distribution; the public endpoint is for personal evaluation only.",
    ],
  },
  {
    version: "0.4.0",
    date: "5 November 2026",
    title: "Demo terminal, journal and review flows",
    items: [
      "Deterministic demo snapshot covers 58 cash-equity F&O-eligible instruments across ten sectors.",
      "Bullish and bearish boards, market dot map, sector flow and chart drawer now share one snapshot version.",
      "Trading journal persists locally with a monthly P&L calendar, filters, setup breakdown and undo on delete.",
      "Learning progress and community interactions are stored per browser profile; all seed content is labelled demo.",
    ],
  },
  {
    version: "0.3.0",
    date: "24 October 2026",
    title: "Chronological setup engine",
    items: [
      "Five-minute swing confirmation now waits for both right-side bars.",
      "Zone lifecycle separates invalidation from retest and freezes levels at detection.",
      "Strength and percentile fixtures added for positive, negative, choppy, tied and unavailable cases.",
    ],
  },
  {
    version: "0.2.0",
    date: "10 October 2026",
    title: "Workspace shell and freshness states",
    items: [
      "Responsive sidebar, bottom navigation and chart drawer with focus restoration.",
      "Data mode, source and as-of time are visible in the persistent status bar.",
      "Feed health distinguishes stale and disconnected states instead of silently falling back.",
    ],
  },
];

export const LEGAL: Record<string, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }> = {
  about: {
    title: "About Market Flow",
    updated: "5 November 2026",
    sections: [
      { heading: "A working name", body: "Market Flow is the working name for this application. This build is an independent, private evaluation prototype. It is not affiliated with, endorsed by, or connected to OrderBlock." },
      { heading: "What this build does", body: "The app demonstrates a market-terminal workflow: understand market participation, shortlist strong directional stocks, inspect chart evidence, and record trades. Market views can use a live public adapter or a deterministic DEMO snapshot. Community seed content is demonstration content." },
      { heading: "What it does not do", body: "It does not execute trades, provide personalised recommendations, guarantee outcomes, or provide a licensed real-time exchange feed. Live mode uses unofficial public Yahoo and NSE endpoints; DEMO remains an explicit fallback." },
    ],
  },
  contact: {
    title: "Contact",
    updated: "5 November 2026",
    sections: [
      { heading: "This evaluation build", body: "Market Flow is currently a private prototype. There is no public support desk, sales team or customer count to contact. If you are evaluating the build, raise questions with the person or team who shared it with you." },
      { heading: "Data and privacy requests", body: "You can export or remove your local demo data from Account. This build stores workspace data in your browser rather than on a shared server." },
    ],
  },
  terms: {
    title: "Terms of use",
    updated: "5 November 2026",
    sections: [
      { heading: "Evaluation access", body: "This build is supplied for private evaluation. It is not a live trading service. You are responsible for verifying any market information independently before making a financial decision." },
      { heading: "No financial advice", body: "Scores, zones, level references, R:R values and journal summaries are analytical tools. They are not investment advice, a recommendation, or a promise of profit. No fiduciary relationship is created." },
      { heading: "Acceptable use", body: "Do not redistribute the public live feed, misrepresent its freshness or licensing, make fabricated performance claims, or enter another person's private records. Community and administrative features are demonstration surfaces." },
      { heading: "Changes", body: "Because this is an evaluation build, features, routes and data handling may change as the product is developed." },
    ],
  },
  privacy: {
    title: "Privacy",
    updated: "5 November 2026",
    sections: [
      { heading: "What this build stores", body: "Your demo username, theme, selected data mode, journal trades, lesson progress, community activity, provider status and audit records are stored in this browser's localStorage. No account password is stored, transmitted or checked." },
      { heading: "Demo authentication", body: "The sign-in screen accepts any non-empty username and password because this is a local demonstration. Do not enter a real password. The credential field is not used beyond the form." },
      { heading: "Live market requests", body: "When LIVE mode is selected, the app server requests public instrument symbols and OHLCV history from Yahoo Finance, and futures OI for the F&O list from NSE's public OI-spurts endpoint. No username, journal record, note or credential is sent to either source. Both providers may receive the server's IP address and request metadata. These are unofficial public endpoints for personal evaluation, not licensed market-data services." },
      { heading: "Isolation", body: "Journal records use a per-username local key. This is a demonstration of separation, not a server-enforced security boundary. Clearing browser storage removes all local data." },
      { heading: "Export and deletion", body: "Account provides a JSON export and a local data reset. No private journal notes are written to a remote analytics service by this build." },
    ],
  },
  disclaimer: {
    title: "Market disclaimer",
    updated: "5 November 2026",
    sections: [
      { heading: "Demo and live data", body: "In DEMO mode every instrument, price, candle, order block, rank and candidate reason is generated by deterministic fixtures. In LIVE mode, prices and OHLCV are requested from Yahoo Finance's unofficial public NSE chart endpoint; they are not a licensed exchange feed and may be delayed, incomplete or unavailable. Neither mode is investment advice or a guarantee of trading outcomes." },
      { heading: "Analytical limits", body: "Strength is a versioned calculation using a 50-calendar-day baseline. Order blocks are pattern rules, not evidence of institutional orders. R:R is a distance ratio and not a probability. Session VWAP is bar-based and not tick-accurate." },
      { heading: "Risk", body: "Trading cash equities, futures and options involves risk, including loss of capital. Past or simulated results do not indicate future outcomes. Consult a qualified professional where appropriate." },
    ],
  },
  disclosures: {
    title: "Methodology and disclosures",
    updated: "5 November 2026",
    sections: [
      { heading: "Calculation version", body: "This build publishes calculation version mvp-1.1.0 for demo mode and mvp-1.1.0-live for live mode. Strength normalises directional movement from the first regular-session open against the mean daily high-low range across completed sessions in the preceding 50 calendar days. Fewer than 20 valid sessions produces an unavailable score." },
      { heading: "Directional filter", body: "A positive score requires close above open with upward range more than twice the downward range. A negative score requires the symmetric bearish condition. Otherwise the score is zero. Up/down breadth uses the sign of the daily return, which is a separate measure." },
      { heading: "Zones and levels", body: "Setup detection uses completed five-minute bars only, confirmed two-sided swings, a structural break, an opposite candle, and ATR/body filters. Levels are frozen at detection; missing levels produce unavailable R:R. Zones invalidate on a completed close beyond the zone, not a wick." },
      { heading: "Liquidity score", body: "The 0–100 liquidity score weights directional strength (26), futures open-interest change (32), 15-minute momentum aligned with the move (24) and session traded value on a logarithmic scale (18). Rising OI confirms a build-up on either side — long buildup for an up move, short buildup for a down move — while falling OI is discounted. Missing OI or momentum is renormalised rather than treated as zero evidence. A choppy move — strength exactly zero — scores zero and is excluded from the liquidity board. The score is a mechanical participation filter, not a probability or recommendation." },
      { heading: "Open interest", body: "Futures OI, previous-session OI and the change are read from NSE's public OI-spurts-underlyings endpoint, refreshed at most once a minute and matched by NSE symbol. It is futures-series OI, not option OI, and the public endpoint may be delayed, stale or unavailable. A missing row stays unavailable and is never inferred from cash volume." },
      { heading: "Data sources and trademarks", body: "Prices, OHLCV and daily history come from Yahoo Finance's public NSE chart endpoint. Futures OI comes from NSE's public OI-spurts endpoint. Neither is a licensed data-vendor feed or a broker interface, and neither carries an uptime or redistribution entitlement. NSE, NIFTY, NIFTY BANK and all other index and company names are trademarks of their respective owners. Market Flow is not affiliated with, endorsed or sponsored by any exchange, broker, data vendor or SEBI." },
      { heading: "Data mode", body: "LIVE is the default in the workspace and polls public Yahoo Finance and NSE endpoints for personal evaluation over an F&O universe of 218 cash underlyings. DEMO is a deterministic local fallback selected explicitly. No broker credential or licensed feed entitlement is claimed. Production use requires a provider/exchange arrangement suitable for the intended distribution." },
      { heading: "Live calculation pipeline", body: "Live mode requests completed one-minute NSE cash bars and three months of daily history per mapped symbol, plus one futures-OI snapshot for the F&O list. It uses the same strength, percentile, sector, candidate, order-block, level, VWAP and liquidity code as demo mode, with calculation version mvp-1.1.0-live. Missing bars and unavailable symbols reduce coverage; they are not forward-filled. Exchange holidays and special sessions are not fetched by this adapter." },
    ],
  },
  refunds: {
    title: "Plans and refunds",
    updated: "5 November 2026",
    sections: [
      { heading: "No payments in this build", body: "Checkout is disabled. No plan in this evaluation build charges a fee, creates a subscription, or collects payment details. Prices shown on the pricing page are configuration examples, not an offer." },
      { heading: "Future paid release", body: "A paid release would require a hosted checkout, signed webhook verification, idempotent entitlement activation and a published refund policy. None of those integrations are enabled here." },
    ],
  },
};
