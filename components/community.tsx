"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, Heart, MessageCircle, Pencil, Shield, Trash2, X } from "lucide-react";
import type { CommunityPost } from "@/lib/content";
import { useWorkspace } from "./workspace-provider";
import { useMarketData } from "./market-data-provider";
import { timeAgo } from "@/lib/format";
import { Badge, Modal } from "./ui";

export function PostComposer() {
  const { user, addPost, notify } = useWorkspace();
  const { market } = useMarketData();
  const [body, setBody] = useState("");
  const [symbol, setSymbol] = useState("");
  const [error, setError] = useState("");
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const result = addPost(body, symbol || null);
    if (!result.ok) { setError(result.error ?? "Could not post."); return; }
    setBody("");
    setSymbol("");
    notify("Post published to the demo feed.", "success");
  };
  return (
    <section className="panel">
      <div className="panel-head"><div><h2 className="panel-title">Share an observation</h2><p className="panel-subtitle">Text only. User text renders without executable HTML. Keep it factual and free of personal information.</p></div></div>
      <form onSubmit={submit}>
        <div className="composer">
          <div className="flex" style={{ gap: 8 }}>
            <span className="avatar">{user?.name.slice(0, 2)}</span>
            <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} placeholder="What are you seeing? Add context, not a recommendation." maxLength={2000} aria-label="Post body" />
          </div>
          <div className="composer-foot">
            <div className="flex" style={{ gap: 8 }}>
              <select className="select" value={symbol} onChange={(e) => setSymbol(e.target.value)} aria-label="Optional instrument reference" style={{ width: 190, minHeight: 34 }}><option value="">No instrument reference</option>{market.stocks.map((s) => <option key={s.instrument.id} value={s.instrument.symbol}>{s.instrument.symbol}</option>)}</select>
              <span className="tiny faint">{body.length}/2000</span>
            </div>
            <div className="flex" style={{ gap: 8 }}>{error ? <span className="form-error" style={{ padding: "4px 8px" }}>{error}</span> : null}<button type="submit" className="btn btn-sm btn-primary" disabled={!body.trim()}>Publish</button></div>
          </div>
        </div>
      </form>
      <div className="panel-foot"><span>Rate limit: one post per 30 seconds in this demo</span><span>New-member moderation queue is configurable in production</span></div>
    </section>
  );
}

export function PostCard({ post, detail = false }: { post: CommunityPost; detail?: boolean }) {
  const { user, updatePost, toggleLike, addReply, reportPost, notify } = useWorkspace();
  const { market } = useMarketData();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.body);
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("Off-topic or spam");
  const liked = user ? post.likes.includes(user.username) : false;
  const own = user?.username === post.author;
  const saved = () => { updatePost(post.id, draft); setEditing(false); notify("Post updated.", "success"); };
  const sendReply = (event: React.FormEvent) => {
    event.preventDefault();
    setReplyError("");
    const result = addReply(post.id, reply);
    if (!result.ok) { setReplyError(result.error ?? "Could not reply."); return; }
    setReply("");
  };
  return (
    <article className="post-card">
      {post.hidden ? <div className="hidden-banner"><Shield size={13} /> Hidden by a moderator{post.moderationReason ? `: ${post.moderationReason}` : "."} This direct link still shows the retained record.</div> : null}
      <div className="post-head">
        <div className="post-author">
          <span className="avatar">{post.author.slice(0, 2)}</span>
          <div><b>{post.author}</b><span>{timeAgo(post.createdAt)}{post.edited ? " · edited" : ""}</span></div>
        </div>
        <div className="flex" style={{ gap: 5 }}>
          {post.sample ? <Badge tone="amber">DEMO</Badge> : null}
          {post.symbol ? <Link href={`/app/stocks/${market.stocks.find((s) => s.instrument.symbol === post.symbol)?.instrument.id ?? ""}`} className="badge badge-accent">{post.symbol}</Link> : null}
        </div>
      </div>
      {editing ? (
        <div style={{ margin: "12px 0" }}>
          <textarea className="textarea" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} />
          <div className="flex" style={{ marginTop: 8, justifyContent: "flex-end" }}><button className="btn btn-sm btn-ghost" onClick={() => { setEditing(false); setDraft(post.body); }}>Cancel</button><button className="btn btn-sm btn-primary" onClick={saved} disabled={!draft.trim()}>Save</button></div>
        </div>
      ) : <p className="post-body">{post.body}</p>}
      {!detail ? <Link href={`/app/community/${post.id}`} className="tiny muted">Open discussion →</Link> : null}
      {(detail || post.replies.length > 0) ? (
        <div className="replies">
          {post.replies.map((r) => <div className="reply" key={r.id}><b>{r.author}</b> {r.body}<span className="tiny faint" style={{ display: "block" }}>{timeAgo(r.createdAt)}</span></div>)}
        </div>
      ) : null}
      <div className="post-actions">
        <button className={`post-action ${liked ? "liked" : ""}`} onClick={() => toggleLike(post.id)} aria-pressed={liked} aria-label={liked ? "Unlike post" : "Like post"}><Heart size={13} fill={liked ? "currentColor" : "none"} /> {post.likes.length}</button>
        {detail ? <span className="post-action"><MessageCircle size={13} /> {post.replies.length}</span> : <Link href={`/app/community/${post.id}`} className="post-action"><MessageCircle size={13} /> {post.replies.length}</Link>}
        <button className="post-action" onClick={() => setReportOpen(true)}><AlertTriangle size={13} /> Report</button>
        {own ? <button className="post-action" onClick={() => { setDraft(post.body); setEditing(true); }}><Pencil size={13} /> Edit</button> : null}
        <span className="grow" />
        <span className="tiny faint">{post.reports.length ? `${post.reports.length} report${post.reports.length === 1 ? "" : "s"}` : ""}</span>
      </div>
      <form className="reply-form" onSubmit={sendReply}>
        <input className="input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply without personal information…" aria-label="Write a reply" maxLength={1000} />
        <button className="btn btn-sm btn-outline" type="submit">Reply</button>
      </form>
      {replyError ? <div className="form-error" style={{ marginTop: 8 }}>{replyError}</div> : null}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this post">
        <p className="small muted" style={{ marginBottom: 12 }}>Reports enter the demo moderation queue with your username and reason. Duplicate reports from the same account are prevented.</p>
        <div className="stack-sm">
          {["Off-topic or spam", "Harassment or abuse", "Misleading market claim", "Personal information", "Other"].map((option) => (
            <label className="checkbox-row" key={option}><input type="radio" name={`reason-${post.id}`} checked={reason === option} onChange={() => setReason(option)} /> {option}</label>
          ))}
        </div>
        <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button><button className="btn btn-danger" onClick={() => { reportPost(post.id, reason); setReportOpen(false); }}>Submit report</button></div>
      </Modal>
    </article>
  );
}
