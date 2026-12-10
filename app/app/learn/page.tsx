"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap, PlayCircle, Search } from "lucide-react";
import { LESSONS } from "@/lib/content";
import { useWorkspace } from "@/components/workspace-provider";
import { Badge, PageHeader } from "@/components/ui";

export default function LearnPage() {
  const { lessonProgress } = useWorkspace();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = ["all", ...new Set(LESSONS.map((l) => l.category))];
  const lessons = useMemo(() => LESSONS.filter((l) => l.published).filter((l) => category === "all" || l.category === category).filter((l) => `${l.title} ${l.summary} ${l.category}`.toLowerCase().includes(query.toLowerCase())), [query, category]);
  const completed = LESSONS.filter((l) => lessonProgress[l.id]?.completed).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Learning · demo content"
        title="A method you can explain."
        description="Short original lessons on participation, zone evidence and journal review. Progress is saved to this demo workspace. Sample content is labelled and no external videos are supplied."
        actions={<><Badge tone="accent"><GraduationCap size={11} /> {completed}/{LESSONS.length} complete</Badge></>}
      />
      <div className="market-summary" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        <div className="stat"><span className="stat-label">Lessons</span><span className="stat-value">{LESSONS.length}</span><span className="stat-hint">published originals</span></div>
        <div className="stat"><span className="stat-label">Completed</span><span className="stat-value bull">{completed}</span><span className="stat-hint">saved in this browser</span></div>
        <div className="stat"><span className="stat-label">Reading time</span><span className="stat-value">{LESSONS.reduce((sum, l) => sum + l.minutes, 0)}<span className="unit"> min</span></span><span className="stat-hint">across the course</span></div>
        <div className="stat"><span className="stat-label">Media</span><span className="stat-value" style={{ fontSize: 17 }}>Article</span><span className="stat-hint">video fallback shown, not fabricated</span></div>
      </div>
      <div className="terminal-toolbar">
        <div className="input-group search"><Search size={15} /><input className="input" placeholder="Search lessons…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search lessons" /></div>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 170 }} aria-label="Filter category">{categories.map((c) => <option key={c} value={c}>{c === "all" ? "All categories" : c}</option>)}</select>
        <span className="result-count">{lessons.length} lessons · demo articles</span>
      </div>
      <div className="lesson-grid">
        {lessons.map((lesson, index) => {
          const progress = lessonProgress[lesson.id];
          return (
            <Link className="lesson-card" href={`/app/learn/${lesson.id}`} key={lesson.id}>
              <div className="lesson-card-top"><Badge tone={progress?.completed ? "bull" : "accent"}>{progress?.completed ? <><CheckCircle2 size={10} /> complete</> : lesson.category}</Badge><span className="tiny faint">0{index + 1}</span></div>
              <h3>{lesson.title}</h3>
              <p>{lesson.summary}</p>
              {progress ? <div className="lesson-progress"><span style={{ width: `${progress.completed ? 100 : Math.max(8, progress.position)}%` }} /></div> : null}
              <div className="lesson-meta"><span className="flex" style={{ gap: 4 }}><Clock3 size={11} /> {lesson.minutes} min</span><span className="flex" style={{ gap: 4 }}><BookOpen size={11} /> Article</span><span className="grow" /><span className="flex" style={{ gap: 4 }}>{progress?.completed ? "Review" : progress ? "Resume" : "Start"} <ArrowRight size={11} /></span></div>
            </Link>
          );
        })}
        {!lessons.length ? <div className="empty-state" style={{ gridColumn: "1 / -1" }}><BookOpen size={20} /><h3>No lessons match</h3><p>Try another search or category.</p></div> : null}
      </div>
      <div className="disclaimer-note" style={{ marginTop: 16 }}>
        <PlayCircle size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        Demo lessons use original sample text. No learning videos are claimed or embedded; lesson media falls back to readable article content. Progress survives reload and logout in this browser profile.
      </div>
    </div>
  );
}
