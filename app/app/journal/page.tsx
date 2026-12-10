"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays, ChevronLeft, ChevronRight, Download, Info, Pencil, Plus, RotateCcw, Search, Trash2, Wallet,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { inr, num, pct } from "@/lib/format";
import {
  SETUP_TAGS, calendarMap, grossPnl, isClosed, journalSummary, netPnl, setupBreakdown, validateTrade, type Trade,
} from "@/lib/journal";
import { Badge, EmptyState, Modal, PageHeader } from "@/components/ui";
import { useMarketData } from "@/components/market-data-provider";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoToInput(iso: string | null): string {
  return iso ? iso.slice(0, 16) : "";
}
function inputToIso(value: string): string {
  if (!value) return "";
  return value.length === 16 ? `${value}:00+05:30` : `${value}+05:30`;
}
function fmtDay(iso: string): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

function downloadCsv(trades: Trade[]) {
  const header = ["symbol", "instrument_type", "side", "quantity", "entry_price", "exit_price", "entry_at", "exit_at", "fees", "setup_tag", "notes", "gross_pnl", "net_pnl"];
  const rows = trades.map((t) => [t.symbol, t.instrumentType, t.side, t.quantity, t.entryPrice, t.exitPrice ?? "", t.entryAt, t.exitAt ?? "", t.fees, t.setupTag, `"${t.notes.replace(/"/g, '""')}"`, grossPnl(t) === null ? "" : grossPnl(t), netPnl(t) === null ? "" : netPnl(t)]);
  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "market-flow-journal.csv"; a.click(); URL.revokeObjectURL(url);
}

function TradeForm({ trade, onClose }: { trade: Trade | null; onClose: () => void }) {
  const { market } = useMarketData();
  const { saveTrade, notify } = useWorkspace();
  const [symbol, setSymbol] = useState(trade?.symbol ?? "HDFCBANK");
  const [instrumentType, setInstrumentType] = useState<"CASH" | "FUTURES">(trade?.instrumentType ?? "CASH");
  const [side, setSide] = useState<"LONG" | "SHORT">(trade?.side ?? "LONG");
  const [quantity, setQuantity] = useState(trade ? String(trade.quantity) : "10");
  const [entryPrice, setEntryPrice] = useState(trade ? String(trade.entryPrice) : String(market.stocks[0]?.last ?? ""));
  const [exitPrice, setExitPrice] = useState(trade?.exitPrice ? String(trade.exitPrice) : "");
  const [entryAt, setEntryAt] = useState(isoToInput(trade?.entryAt ?? "2026-11-05T10:15:00+05:30"));
  const [exitAt, setExitAt] = useState(isoToInput(trade?.exitAt ?? ""));
  const [fees, setFees] = useState(trade ? String(trade.fees) : "0");
  const [setupTag, setSetupTag] = useState(trade?.setupTag ?? SETUP_TAGS[0]);
  const [notes, setNotes] = useState(trade?.notes ?? "");
  const [lots, setLots] = useState(trade?.lots ? String(trade.lots) : "");
  const [lotSize, setLotSize] = useState(trade?.lotSize ? String(trade.lotSize) : "");
  const [error, setError] = useState("");

  const chooseSymbol = (value: string) => {
    setSymbol(value);
    const stock = market.stocks.find((s) => s.instrument.symbol === value);
    if (stock && !trade) setEntryPrice(String(stock.last));
  };

  const computedQuantity = instrumentType === "FUTURES" && Number(lots) > 0 && Number(lotSize) > 0 ? Number(lots) * Number(lotSize) : Number(quantity);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const qty = instrumentType === "FUTURES" && Number(lots) > 0 && Number(lotSize) > 0 ? Number(lots) * Number(lotSize) : Number(quantity);
    const payload: Omit<Trade, "id" | "sample"> = {
      symbol,
      instrumentType,
      side,
      quantity: qty,
      entryPrice: Number(entryPrice),
      exitPrice: exitPrice === "" ? null : Number(exitPrice),
      entryAt: inputToIso(entryAt),
      exitAt: exitAt === "" ? null : inputToIso(exitAt),
      fees: Number(fees || 0),
      setupTag,
      notes,
      lots: instrumentType === "FUTURES" && lots ? Number(lots) : null,
      lotSize: instrumentType === "FUTURES" && lotSize ? Number(lotSize) : null,
    };
    const problem = validateTrade(payload);
    if (problem) { setError(problem); return; }
    saveTrade({ ...payload, id: trade?.id ?? `trade-${Date.now()}`, sample: trade?.sample });
    onClose();
  };

  return (
    <form className="journal-form" onSubmit={submit}>
      <div className="form-grid">
        <div className="field"><label htmlFor="trade-symbol">Instrument</label><select id="trade-symbol" className="select" value={symbol} onChange={(e) => chooseSymbol(e.target.value)}>{market.stocks.map((s) => <option key={s.instrument.id} value={s.instrument.symbol}>{s.instrument.symbol} — {s.instrument.sector}</option>)}</select></div>
        <div className="field"><label htmlFor="trade-type">Instrument type</label><select id="trade-type" className="select" value={instrumentType} onChange={(e) => setInstrumentType(e.target.value as "CASH" | "FUTURES")}><option value="CASH">Cash equity</option><option value="FUTURES">Futures — units</option></select><span className="field-hint">Cash and futures are separate instruments; prices are not interchangeable.</span></div>
        <div className="field"><label htmlFor="trade-side">Side</label><select id="trade-side" className="select" value={side} onChange={(e) => setSide(e.target.value as "LONG" | "SHORT")}><option value="LONG">Long</option><option value="SHORT">Short</option></select></div>
        <div className="field"><label htmlFor="trade-qty">Quantity (units)</label><input id="trade-qty" className="input" type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} /><span className="field-hint">Positive units. For futures, lots × lot size override this field.</span></div>
      </div>
      {instrumentType === "FUTURES" ? (
        <div className="journal-form-section">
          <h3>Futures contract</h3>
          <div className="form-grid">
            <div className="field"><label htmlFor="trade-lots">Lots</label><input id="trade-lots" className="input" type="number" min="0" step="1" value={lots} onChange={(e) => setLots(e.target.value)} placeholder="e.g. 4" /></div>
            <div className="field"><label htmlFor="trade-lot-size">Lot size</label><input id="trade-lot-size" className="input" type="number" min="0" step="1" value={lotSize} onChange={(e) => setLotSize(e.target.value)} placeholder="e.g. 50" /><span className="field-hint">Recorded quantity: {computedQuantity || 0} units</span></div>
          </div>
        </div>
      ) : null}
      <div className="journal-form-section">
        <h3>Prices &amp; timestamps (IST)</h3>
        <div className="form-grid">
          <div className="field"><label htmlFor="trade-entry-price">Entry price</label><input id="trade-entry-price" className="input" type="number" min="0" step="0.05" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} /></div>
          <div className="field"><label htmlFor="trade-exit-price">Exit price</label><input id="trade-exit-price" className="input" type="number" min="0" step="0.05" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} placeholder="Leave empty while open" /></div>
          <div className="field"><label htmlFor="trade-entry-at">Opened at</label><input id="trade-entry-at" className="input" type="datetime-local" value={entryAt} onChange={(e) => setEntryAt(e.target.value)} /></div>
          <div className="field"><label htmlFor="trade-exit-at">Closed at</label><input id="trade-exit-at" className="input" type="datetime-local" value={exitAt} onChange={(e) => setExitAt(e.target.value)} /><span className="field-hint">Closing date in Asia/Kolkata owns realised P&amp;L.</span></div>
          <div className="field"><label htmlFor="trade-fees">Total costs (₹)</label><input id="trade-fees" className="input" type="number" min="0" step="0.01" value={fees} onChange={(e) => setFees(e.target.value)} /><span className="field-hint">Brokerage, exchange, taxes and other entered costs. Not estimated.</span></div>
          <div className="field"><label htmlFor="trade-tag">Setup tag</label><select id="trade-tag" className="select" value={setupTag} onChange={(e) => setSetupTag(e.target.value)}>{SETUP_TAGS.map((tag) => <option key={tag}>{tag}</option>)}</select></div>
        </div>
      </div>
      <div className="field" style={{ marginTop: 12 }}><label htmlFor="trade-notes">Notes</label><textarea id="trade-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did you see? Which condition were you trading? Keep it factual." /><span className="field-hint">Private to this demo workspace. Avoid entering sensitive personal data.</span></div>
      {error ? <div className="form-error" style={{ marginTop: 12 }} role="alert">{error}</div> : null}
      <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary">{trade ? "Save changes" : "Add trade"}</button></div>
    </form>
  );
}

export default function JournalPage() {
  const { trades, deleteTrade, resetSampleTrades, notify } = useWorkspace();
  const [month, setMonth] = useState("2026-11");
  const [status, setStatus] = useState("all");
  const [side, setSide] = useState("all");
  const [tag, setTag] = useState("all");
  const [query, setQuery] = useState("");
  const [dayFilter, setDayFilter] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trade | null>(null);
  const [deleting, setDeleting] = useState<Trade | null>(null);

  const filtered = useMemo(() => trades.filter((t) => {
    if (status === "open" && isClosed(t)) return false;
    if (status === "closed" && !isClosed(t)) return false;
    if (side !== "all" && t.side !== side) return false;
    if (tag !== "all" && t.setupTag !== tag) return false;
    if (query && !`${t.symbol} ${t.notes} ${t.setupTag}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (dayFilter && (!isClosed(t) || t.exitAt?.slice(0, 10) !== dayFilter)) return false;
    return true;
  }), [trades, status, side, tag, query, dayFilter]);

  const summary = journalSummary(filtered);
  const calendar = useMemo(() => calendarMap(filtered), [filtered]);
  const breakdown = setupBreakdown(filtered);
  const [year, monthIndex] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthIndex - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const cells = Array.from({ length: 42 }, (_, i) => {
    const day = i - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;
    return `${year}-${String(monthIndex).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  });
  const changeMonth = (delta: number) => {
    const next = new Date(Date.UTC(year, monthIndex - 1 + delta, 1));
    setMonth(next.toISOString().slice(0, 7));
    setDayFilter(null);
  };
  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (trade: Trade) => { setEditing(trade); setFormOpen(true); };
  const hasSamples = trades.some((t) => t.sample);
  const today = "2026-11-05";

  return (
    <div className="page">
      <PageHeader
        eyebrow="Private journal · Asia/Kolkata"
        title="Your trades. Your evidence."
        description="Write the decision, not just the outcome. Realised calendar uses the closing day in IST; open trades stay out of realised totals. Sample trades are editable demo records."
        actions={<><button className="btn btn-sm btn-outline" onClick={() => downloadCsv(filtered)}><Download size={13} /> Export CSV</button><button className="btn btn-sm btn-primary" onClick={openNew}><Plus size={14} /> Add trade</button></>}
      />

      {hasSamples ? (
        <div className="hidden-banner" style={{ marginBottom: 14 }}>
          <Info size={13} />
          <span className="grow">This workspace contains labelled sample trades so the calendar and review tools are visible. Edit or delete them freely.</span>
          <button className="btn btn-sm btn-ghost" onClick={resetSampleTrades}><RotateCcw size={12} /> Reset samples</button>
        </div>
      ) : null}

      <div className="journal-summary">
        <div className="stat"><span className="stat-label">Net realised P&amp;L</span><span className={`stat-value ${summary.totalNet >= 0 ? "bull" : "bear"}`}>{inr(summary.totalNet)}</span><span className="stat-hint">{filtered.length !== trades.length ? "filtered view" : "all sample trades"} · costs included</span></div>
        <div className="stat"><span className="stat-label">Completed</span><span className="stat-value">{summary.completed}<span className="unit"> / {filtered.length}</span></span><span className="stat-hint">{summary.open} open · excluded from realised</span></div>
        <div className="stat"><span className="stat-label">Win rate</span><span className="stat-value">{summary.winRate === null ? "—" : `${num(summary.winRate, 0)}%`}</span><span className="stat-hint">{summary.completed ? `${summary.wins} wins · ${summary.losses} losses · ${summary.breakeven} breakeven` : "No completed trades"}</span></div>
        <div className="stat"><span className="stat-label">Avg win / loss</span><span className="stat-value" style={{ fontSize: 18 }}><span className="bull">{summary.avgWin === null ? "—" : inr(summary.avgWin, 0)}</span> <span className="faint">/</span> <span className="bear">{summary.avgLoss === null ? "—" : inr(summary.avgLoss, 0)}</span></span><span className="stat-hint">Costs {inr(summary.totalFees)} · zero net counts as breakeven</span></div>
      </div>

      <div className="journal-layout">
        <section className="panel">
          <div className="calendar-head">
            <div className="flex"><button className="icon-btn" onClick={() => changeMonth(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button><h3>{MONTHS[monthIndex - 1]} {year}</h3><button className="icon-btn" onClick={() => changeMonth(1)} aria-label="Next month"><ChevronRight size={15} /></button></div>
            <span className="tiny faint"><CalendarDays size={12} style={{ display: "inline", verticalAlign: "-2px" }} /> {month} · INR</span>
          </div>
          <div className="calendar-grid" role="grid" aria-label={`${MONTHS[monthIndex - 1]} realised P&L calendar`}>
            {DOW.map((d) => <div className="calendar-dow" key={d} role="columnheader">{d.slice(0, 2)}</div>)}
            {cells.map((day, index) => {
              if (!day) return <div className="calendar-cell other" key={`empty-${index}`} />;
              const result = calendar.get(day);
              const isToday = day === today;
              return (
                <button
                  type="button"
                  key={day}
                  className={`calendar-cell ${isToday ? "today" : ""} ${result ? "has-trade" : ""}`}
                  onClick={() => { setDayFilter((current) => current === day ? null : day); }}
                  aria-label={`${day}${result ? `, ${result.count} closed trades, net ${inr(result.net)}` : ", no closed trades"}`}
                  style={{ textAlign: "left", border: 0 }}
                >
                  <span className="calendar-day">{Number(day.slice(-2))}</span>
                  {result ? <><span className={`calendar-pnl ${result.net > 0 ? "pnl-positive" : result.net < 0 ? "pnl-negative" : "pnl-zero"}`}>{result.net > 0 ? "+" : ""}{inr(result.net, 0)}</span><span className="calendar-count">{result.count}</span></> : null}
                </button>
              );
            })}
          </div>
          <div className="panel-foot"><span>{dayFilter ? `Showing ${dayFilter} — click again to clear` : "Click a day with trades to filter the table"}</span><span>close-day attribution · IST</span></div>
        </section>

        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Review snapshot</h2><p className="panel-subtitle">Same filters as the trade table. Means use valid contributors only.</p></div><Badge tone={summary.totalNet >= 0 ? "bull" : "bear"}>{summary.completed} closed</Badge></div>
          <div className="panel-body">
            {breakdown.length ? (
              <div className="sector-bars">
                {breakdown.map((row) => (
                  <div className="setup-breakdown-row" key={row.tag}>
                    <span>{row.tag}<span className="tiny faint" style={{ display: "block" }}>{row.trades} trade{row.trades === 1 ? "" : "s"} · {row.winRate === null ? "—" : `${num(row.winRate, 0)}% win`}</span></span>
                    <span className="val faint">{row.trades}</span>
                    <span className={`val ${row.net >= 0 ? "bull" : "bear"}`}>{inr(row.net, 0)}</span>
                  </div>
                ))}
              </div>
            ) : <EmptyState compact title="No completed trades in this view" icon={<Wallet size={18} />}>Change the filters, close a trade, or add a completed trade to build the review.</EmptyState>}
          </div>
          <div className="panel-foot"><span>Long: (exit − entry) × qty · Short: (entry − exit) × qty</span><span>Net = gross − costs</span></div>
        </section>
      </div>

      <div className="section-title-row"><div><h2>Trade record</h2><p>{filtered.length} of {trades.length} trades · private local records</p></div>{dayFilter ? <button className="btn btn-sm btn-ghost" onClick={() => setDayFilter(null)}>Clear {dayFilter}</button> : null}</div>
      <div className="journal-filters">
        <div className="input-group search"><Search size={15} /><input className="input" placeholder="Search symbol, note or tag…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search journal" /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status" style={{ width: 130 }}><option value="all">All status</option><option value="open">Open</option><option value="closed">Closed</option></select>
        <select className="select" value={side} onChange={(e) => setSide(e.target.value)} aria-label="Filter side" style={{ width: 120 }}><option value="all">All sides</option><option value="LONG">Long</option><option value="SHORT">Short</option></select>
        <select className="select" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter setup tag" style={{ width: 180 }}><option value="all">All setups</option>{SETUP_TAGS.map((t) => <option key={t}>{t}</option>)}</select>
        <button className="btn btn-sm btn-ghost" onClick={() => { setStatus("all"); setSide("all"); setTag("all"); setQuery(""); setDayFilter(null); }}>Reset filters</button>
        <span className="grow" />
        <span className="tiny faint">{filtered.filter((t) => !isClosed(t)).length} open · {filtered.filter(isClosed).length} completed</span>
      </div>
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Instrument</th><th>Side</th><th className="num">Qty</th><th className="num">Entry</th><th className="num">Exit</th><th>Opened (IST)</th><th>Closed (IST)</th><th className="num">Costs</th><th className="num">Net P&amp;L</th><th>Setup</th><th></th></tr></thead>
            <tbody>
              {filtered.map((trade) => {
                const net = netPnl(trade);
                return (
                  <tr key={trade.id}>
                    <td><div className="sym-cell"><span className="sym-badge">{trade.symbol.slice(0, 3)}</span><span className="sym-name"><b>{trade.symbol}</b><span>{trade.instrumentType}{trade.lots && trade.lotSize ? ` · ${trade.lots}L × ${trade.lotSize}` : ""}</span></span></div></td>
                    <td><span className={`trade-side ${trade.side === "LONG" ? "trade-long" : "trade-short"}`}>{trade.side}</span></td>
                    <td className="num">{trade.quantity}</td>
                    <td className="num mono">{inr(trade.entryPrice)}</td>
                    <td className="num mono">{trade.exitPrice === null ? <span className="trade-open">open</span> : inr(trade.exitPrice)}</td>
                    <td className="nowrap small">{fmtDay(trade.entryAt)}</td>
                    <td className="nowrap small">{trade.exitAt ? fmtDay(trade.exitAt) : "—"}</td>
                    <td className="num mono">{inr(trade.fees)}</td>
                    <td className={`num mono strong ${net === null ? "faint" : net > 0 ? "bull" : net < 0 ? "bear" : "faint"}`}>{net === null ? "—" : inr(net)}</td>
                    <td><span className="badge badge-muted">{trade.setupTag}</span></td>
                    <td><div className="flex" style={{ gap: 0 }}><button className="icon-btn" onClick={() => openEdit(trade)} aria-label={`Edit ${trade.symbol} trade`}><Pencil size={13} /></button><button className="icon-btn" onClick={() => setDeleting(trade)} aria-label={`Delete ${trade.symbol} trade`}><Trash2 size={13} /></button></div></td>
                  </tr>
                );
              })}
              {!filtered.length ? (
                <tr><td colSpan={11}><EmptyState title={trades.length ? "No trades match these filters" : "Your journal is empty"} icon={<Wallet size={20} />} action={<div className="flex"><button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={13} /> Add trade</button>{trades.length === 0 ? <button className="btn btn-outline btn-sm" onClick={resetSampleTrades}>Load samples</button> : null}</div>}>{trades.length ? "Reset filters or choose another calendar day." : "Add a completed or open trade. Totals and the calendar update from the same records."}</EmptyState></td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="panel-foot"><span>Private to your demo username · browser localStorage · IST close-day attribution</span><span>Decimal money · costs entered by you · no tax estimate</span></div>
      </section>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.symbol} trade` : "Add a trade"} wide>
        <TradeForm trade={editing} onClose={() => setFormOpen(false)} />
      </Modal>
      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this trade?">
        <p className="small muted">This removes {deleting?.symbol} from your journal and recalculates the calendar and all totals. You can undo immediately after deleting.</p>
        <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setDeleting(null)}>Cancel</button><button className="btn btn-danger" onClick={() => { if (deleting) { deleteTrade(deleting.id); setDeleting(null); } }}><Trash2 size={14} /> Delete trade</button></div>
      </Modal>
    </div>
  );
}
