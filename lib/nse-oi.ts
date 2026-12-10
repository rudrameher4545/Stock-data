export interface OiRow {
  symbol: string;
  latest: number;
  previous: number;
  change: number;
  changePct: number | null;
  volume: number;
  underlyingPrice: number | null;
}

export interface OiPayload {
  asOf: string;
  rows: Map<string, OiRow>;
}

interface RawRow {
  symbol?: unknown;
  latestOI?: unknown;
  prevOI?: unknown;
  changeInOI?: unknown;
  volume?: unknown;
  underlyingValue?: unknown;
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Pure parser for NSE's OI-spurts-underlyings payload. Invalid rows are skipped. */
export function parseNseOi(payload: unknown): OiPayload | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as { data?: unknown; timestamp?: unknown };
  if (!Array.isArray(record.data)) return null;
  const rows = new Map<string, OiRow>();
  for (const item of record.data as RawRow[]) {
    const symbol = typeof item.symbol === "string" ? item.symbol.trim().toUpperCase() : "";
    const latest = finite(item.latestOI);
    const previous = finite(item.prevOI);
    if (!symbol || latest === null || previous === null || latest < 0 || previous < 0) continue;
    const change = finite(item.changeInOI) ?? latest - previous;
    rows.set(symbol, {
      symbol,
      latest,
      previous,
      change,
      changePct: previous > 0 ? Math.round((change / previous) * 1000) / 10 : null,
      volume: finite(item.volume) ?? 0,
      underlyingPrice: finite(item.underlyingValue),
    });
  }
  return {
    asOf: typeof record.timestamp === "string" ? record.timestamp : "",
    rows,
  };
}

const NSE_HOME = "https://www.nseindia.com/option-chain";
const OI_URL = "https://www.nseindia.com/api/live-analysis-oi-spurts-underlyings";
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const COOKIE_TTL = 10 * 60_000;
const OI_TTL = 55_000;

let cookies: Record<string, string> = {};
let cookieAt = 0;
let cached: { payload: OiPayload; at: number } | null = null;
let inflight: Promise<OiPayload | null> | null = null;

function cookieHeader(): string {
  return Object.entries(cookies).map(([key, value]) => `${key}=${value}`).join("; ");
}

function absorbCookies(response: Response) {
  const list = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") ?? ""];
  for (const entry of list) {
    const pair = entry.split(";")[0];
    const index = pair.indexOf("=");
    if (index > 0) cookies[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
  }
  cookieAt = Date.now();
}

async function ensureCookies(): Promise<void> {
  if (Object.keys(cookies).length && Date.now() - cookieAt < COOKIE_TTL) return;
  cookies = {};
  const response = await fetch(NSE_HOME, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`NSE session HTTP ${response.status}`);
  absorbCookies(response);
  await response.arrayBuffer().catch(() => undefined);
}

async function requestOi(): Promise<OiPayload> {
  await ensureCookies();
  let response = await fetch(OI_URL, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json, text/plain, */*",
      Referer: "https://www.nseindia.com/",
      "Accept-Language": "en-US,en;q=0.9",
      Cookie: cookieHeader(),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401 || response.status === 403) {
    cookies = {};
    await ensureCookies();
    response = await fetch(OI_URL, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json", Referer: "https://www.nseindia.com/", Cookie: cookieHeader() },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  }
  if (!response.ok) throw new Error(`NSE OI HTTP ${response.status}`);
  absorbCookies(response);
  const payload = parseNseOi(await response.json());
  if (!payload || payload.rows.size === 0) throw new Error("NSE OI payload was empty");
  return payload;
}

/** Server-only OI snapshot with cookie warm-up and a short cache. Returns null on failure. */
export async function getNseOi(force = false): Promise<OiPayload | null> {
  if (!force && cached && Date.now() - cached.at < OI_TTL) return cached.payload;
  if (!inflight) {
    inflight = requestOi()
      .then((payload) => {
        cached = { payload, at: Date.now() };
        return payload;
      })
      .catch(() => null)
      .finally(() => { inflight = null; });
  }
  return inflight;
}
