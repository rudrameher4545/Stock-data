"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { PostCard } from "@/components/community";
import { Badge, EmptyState } from "@/components/ui";

export default function CommunityPostPage() {
  const params = useParams<{ postId: string }>();
  const { posts } = useWorkspace();
  const post = posts.find((p) => p.id === params.postId);
  if (!post) return <div className="page"><EmptyState title="Post not found" icon={<MessageSquare size={20} />} action={<Link href="/app/community" className="btn btn-primary">Back to community</Link>}>The post may have been removed or the link is incomplete.</EmptyState></div>;
  return (
    <div className="page" style={{ maxWidth: 900 }}>
      <Link href="/app/community" className="btn btn-sm btn-ghost" style={{ marginBottom: 14 }}><ArrowLeft size={14} /> Community</Link>
      <div className="flex between" style={{ marginBottom: 12 }}><h1 style={{ fontSize: 25 }}>Discussion</h1><Badge tone="muted">Demo thread</Badge></div>
      <PostCard post={post} detail />
      <div className="disclaimer-note"><strong>Moderation trail:</strong> {post.reports.length ? post.reports.map((r) => `${r.reporter} reported “${r.reason}”`).join(" · ") : "No reports on this post."}</div>
    </div>
  );
}
