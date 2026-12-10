"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Info, MessageSquare, ShieldCheck, Users } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { PostCard, PostComposer } from "@/components/community";
import { Badge, PageHeader } from "@/components/ui";

export default function CommunityPage() {
  const { posts, user } = useWorkspace();
  const [sort, setSort] = useState<"latest" | "liked">("latest");
  const visible = useMemo(() => posts.filter((p) => !p.hidden).sort((a, b) => sort === "liked" ? b.likes.length - a.likes.length || Date.parse(b.createdAt) - Date.parse(a.createdAt) : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
  const reports = posts.reduce((sum, p) => sum + p.reports.length, 0);
  return (
    <div className="page">
      <PageHeader
        eyebrow="Community · demo feed"
        title="Observations, not signals."
        description="Share what you are seeing, reference an instrument and discuss the evidence. Posts are demonstration content; moderation actions are retained in the local audit log."
        actions={<Badge tone="amber"><Users size={11} /> {visible.length} posts</Badge>}
      />
      <div className="community-layout">
        <div>
          <PostComposer />
          <div className="section-title-row"><div><h2>Discussion</h2><p>Latest by default · text renders safely</p></div><div className="segmented"><button className={sort === "latest" ? "active" : ""} onClick={() => setSort("latest")} aria-pressed={sort === "latest"}>Latest</button><button className={sort === "liked" ? "active" : ""} onClick={() => setSort("liked")} aria-pressed={sort === "liked"}>Most liked</button></div></div>
          <div>
            {visible.map((post) => <PostCard post={post} key={post.id} />)}
            {!visible.length ? <div className="panel"><div className="empty-state"><MessageSquare size={20} /><h3>No posts in the demo feed</h3><p>Create the first observation. All seed content here is labelled demo.</p></div></div> : null}
          </div>
        </div>
        <aside className="community-side">
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Community boundaries</h2></div>
            <div className="panel-body stack-sm">
              <p className="community-rule">No buy/sell calls, performance claims or personalised advice. Discuss process and evidence.</p>
              <p className="community-rule">Text only in this build. No image attachments are uploaded. User text is rendered as plain text, never HTML.</p>
              <p className="community-rule">Posts can be reported; moderators can hide content with a recorded reason. Reported records retain their trail.</p>
              <p className="community-rule">Rate limits apply to posting and replying in this demo.</p>
            </div>
            <div className="panel-foot"><span><ShieldCheck size={11} style={{ display: "inline", verticalAlign: "-2px" }} /> Moderation demo</span><Link href="/admin" className="tiny">Admin queue</Link></div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Your account</h2></div>
            <div className="panel-body">
              <div className="flex"><span className="avatar">{user?.name.slice(0, 2)}</span><div><b className="small">{user?.name}</b><span className="tiny faint" style={{ display: "block" }}>@{user?.username}</span></div></div>
              <div className="grid-2" style={{ marginTop: 14 }}><div className="mini-stat"><span>Posts</span><b>{posts.filter((p) => p.author === user?.username).length}</b></div><div className="mini-stat"><span>Open reports</span><b>{reports}</b></div></div>
            </div>
          </section>
          <section className="panel"><div className="panel-body"><div className="flex" style={{ alignItems: "flex-start", gap: 8 }}><Info size={14} className="faint" style={{ flex: "none", marginTop: 2 }} /><p className="community-rule">This feed is local to your browser. It is not a public social network and no other members are real users in this evaluation build.</p></div></div></section>
        </aside>
      </div>
    </div>
  );
}
