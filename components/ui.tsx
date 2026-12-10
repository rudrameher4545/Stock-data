"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Activity, Check, ChevronDown, Moon, Sun, X } from "lucide-react";
import { useWorkspace } from "./workspace-provider";

export function Logo({ compact = false }: { compact?: boolean }) {
  const gradientId = `mf-logo-${useId().replace(/:/g, "")}`;
  return (
    <span className="logo">
      <span className="logo-mark" aria-hidden>
        <svg viewBox="0 0 28 28" width="28" height="28" fill="none">
          <rect x="1" y="1" width="26" height="26" rx="8" fill={`url(#${gradientId})`} />
          <path d="M7 18.5 11.2 14l3.1 2.8L21 9.5" stroke="#06121A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="21" cy="9.5" r="2" fill="#06121A" />
          <defs>
            <linearGradient id={gradientId} x1="1" y1="1" x2="27" y2="27">
              <stop stopColor="#45E3C0" />
              <stop offset="1" stopColor="#18A88D" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      {!compact ? <span className="logo-word">Market <b>Flow</b></span> : null}
    </span>
  );
}

export function ModeBadge({ mode = "DEMO" }: { mode?: string }) {
  return (
    <span className={`mode-badge mode-${mode.toLowerCase()}`} title="Data mode. All values in this build are demonstration data.">
      <span className="mode-dot" />
      {mode}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: "neutral" | "bull" | "bear" | "amber" | "accent" | "muted";
  dot?: boolean;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot ? <span className="badge-dot" /> : null}
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "neutral" | "bull" | "bear" | "amber";
}) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h1>{title}</h1>
        {description ? <p className="page-description">{description}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function Panel({
  children,
  className = "",
  title,
  subtitle,
  action,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className={`panel ${className}`}>
      {title || action ? (
        <div className="panel-head">
          <div>
            {title ? <h2 className="panel-title">{title}</h2> : null}
            {subtitle ? <p className="panel-subtitle">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  compact = false,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? "empty-compact" : ""}`}>
      <span className="empty-icon">{icon ?? <Activity size={20} />}</span>
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useWorkspace();
  const options = [
    { value: "light" as const, label: "Light", icon: <Sun size={14} /> },
    { value: "dark" as const, label: "Dark", icon: <Moon size={14} /> },
    { value: "system" as const, label: "System", icon: <span className="system-dot" /> },
  ];
  return (
    <div className="theme-toggle" role="group" aria-label="Theme">
      {options.map((option) => (
        <button
          key={option.value}
          className={theme === option.value ? "active" : ""}
          onClick={() => setTheme(option.value)}
          aria-pressed={theme === option.value}
          title={`${option.label} theme`}
        >
          {option.icon}
          <span className="sr-only">{option.label} theme</span>
        </button>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusables = () =>
      Array.from(node?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []).filter(
        (el) => !el.hasAttribute("disabled"),
      );
    const preferred = node?.querySelector<HTMLElement>("[data-autofocus]");
    (preferred ?? focusables()[0])?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const list = focusables();
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: T; label: ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          className={value === option.value ? "active" : ""}
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Accordion({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="accordion">
      {items.map((item) => (
        <details key={item.q} className="accordion-item">
          <summary>
            <span>{item.q}</span>
            <ChevronDown size={18} />
          </summary>
          <p>{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function CheckBullet({ children }: { children: ReactNode }) {
  return (
    <li className="check-bullet">
      <span className="check-icon"><Check size={13} /></span>
      <span>{children}</span>
    </li>
  );
}

export function CtaLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "outline" | "ghost" }) {
  return <Link href={href} className={`btn btn-${variant}`}>{children}</Link>;
}
