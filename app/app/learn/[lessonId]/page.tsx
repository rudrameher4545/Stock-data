"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, Info, PlayCircle } from "lucide-react";
import { LESSONS } from "@/lib/content";
import { useWorkspace } from "@/components/workspace-provider";
import { Badge, EmptyState, PageHeader } from "@/components/ui";

export default function LessonPage() {
  const params = useParams<{ lessonId: string }>();
  const lesson = LESSONS.find((l) => l.id === params.lessonId);
  const { lessonProgress, saveLessonProgress, notify } = useWorkspace();
  const progress = lesson ? lessonProgress[lesson.id] : undefined;
  const ordered = useMemo(() => [...LESSONS].filter((l) => l.published).sort((a, b) => a.order - b.order), []);
  const index = lesson ? ordered.findIndex((l) => l.id === lesson.id) : -1;
  const prev = index > 0 ? ordered[index - 1] : null;
  const next = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;

  if (!lesson) {
    return <div className="page"><EmptyState title="Lesson not found" icon={<BookOpen size={20} />} action={<Link href="/app/learn" className="btn btn-primary">Back to lessons</Link>}>This lesson may be unpublished or unavailable in the demo.</EmptyState></div>;
  }

  const complete = () => {
    saveLessonProgress(lesson.id, { position: 100, completed: true, updatedAt: new Date().toISOString() });
    notify("Lesson marked complete. Progress saved to this workspace.", "success");
  };
  const reset = () => {
    saveLessonProgress(lesson.id, { position: 0, completed: false, updatedAt: new Date().toISOString() });
    notify("Lesson progress reset.", "info");
  };

  return (
    <div className="page" style={{ maxWidth: 1000 }}>
      <Link href="/app/learn" className="btn btn-sm btn-ghost" style={{ marginBottom: 14 }}><ArrowLeft size={14} /> All lessons</Link>
      <div className="lesson-reader">
        <div className="flex" style={{ gap: 6, flexWrap: "wrap" }}><Badge tone="accent">{lesson.category}</Badge><Badge tone="amber">DEMO CONTENT</Badge>{progress?.completed ? <Badge tone="bull"><CheckCircle2 size={10} /> completed</Badge> : null}</div>
        <h1>{lesson.title}</h1>
        <p className="page-description" style={{ fontSize: 14 }}>{lesson.summary}</p>
        <div className="lesson-reader-meta"><span className="flex" style={{ gap: 4 }}><Clock3 size={12} /> {lesson.minutes} minute read</span><span className="flex" style={{ gap: 4 }}><BookOpen size={12} /> {lesson.sections.length} sections</span><span>Lesson {index + 1} of {ordered.length}</span></div>

        <div className="lesson-video" style={{ marginTop: 26 }}>
          <PlayCircle size={24} />
          <span>No video is supplied for this demo lesson</span>
          <span className="tiny">Read the article sections below. The media state itself is part of the demonstration.</span>
        </div>

        <div className="lesson-body">
          {lesson.sections.map((section, i) => (
            <section className="lesson-section" key={section.heading} id={`section-${i}`}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </section>
          ))}
        </div>

        <div className="lesson-complete-row">
          <div className="flex" style={{ gap: 8 }}><Info size={14} className="faint" /><span className="small muted">{progress?.completed ? "Completed in this workspace." : progress ? "Progress saved." : "Not started."} Progress is local to this browser.</span></div>
          <div className="flex">
            {progress ? <button className="btn btn-sm btn-ghost" onClick={reset}>Reset progress</button> : null}
            <button className="btn btn-primary" onClick={complete} disabled={progress?.completed}><CheckCircle2 size={15} /> {progress?.completed ? "Completed" : "Mark complete"}</button>
          </div>
        </div>

        <div className="flex between" style={{ marginTop: 30, borderTop: "1px solid var(--border)", paddingTop: 18 }}>
          {prev ? <Link href={`/app/learn/${prev.id}`} className="btn btn-sm btn-outline"><ArrowLeft size={13} /> {prev.title}</Link> : <span />}
          {next ? <Link href={`/app/learn/${next.id}`} className="btn btn-sm btn-outline">{next.title} <ArrowRight size={13} /></Link> : <Link href="/app/learn" className="btn btn-sm btn-outline">Back to course <ArrowRight size={13} /></Link>}
        </div>
      </div>
    </div>
  );
}
