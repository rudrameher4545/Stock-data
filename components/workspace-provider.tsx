"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SEED_POSTS, type CommunityPost } from "@/lib/content";
import { sampleTrades, type Trade } from "@/lib/journal";

export type Theme = "light" | "dark" | "system";
export interface User {
  username: string;
  name: string;
  joinedAt: string;
}

interface LessonProgress {
  position: number;
  completed: boolean;
  updatedAt: string;
}

interface ProviderConnectionState {
  connected: boolean;
  provider: string;
  lastSync: string | null;
  mode: "DEMO";
}

interface CalendarOverride {
  id: string;
  date: string;
  state: string;
  note: string;
  createdAt: string;
  actor: string;
}

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
}

interface ToastState {
  message: string;
  tone: "info" | "success" | "error";
  actionLabel?: string;
  onAction?: () => void;
}

interface WorkspaceValue {
  ready: boolean;
  user: User | null;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (name: string) => void;
  trades: Trade[];
  saveTrade: (trade: Trade) => void;
  deleteTrade: (id: string) => void;
  restoreTrade: (trade: Trade) => void;
  resetSampleTrades: () => void;
  lessonProgress: Record<string, LessonProgress>;
  saveLessonProgress: (lessonId: string, progress: LessonProgress) => void;
  posts: CommunityPost[];
  addPost: (body: string, symbol: string | null) => { ok: boolean; error?: string };
  updatePost: (id: string, body: string) => void;
  toggleLike: (id: string) => void;
  addReply: (postId: string, body: string) => { ok: boolean; error?: string };
  reportPost: (postId: string, reason: string) => void;
  moderatePost: (postId: string, hidden: boolean, reason: string) => void;
  provider: ProviderConnectionState;
  connectProvider: () => void;
  disconnectProvider: () => void;
  calendarOverrides: CalendarOverride[];
  addCalendarOverride: (date: string, state: string, note: string) => void;
  audit: AuditEntry[];
  logAudit: (action: string, target: string) => void;
  toast: ToastState | null;
  notify: (message: string, tone?: ToastState["tone"], actionLabel?: string, onAction?: () => void) => void;
  dismissToast: () => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);
const SESSION_KEY = "mf:session";
const THEME_KEY = "mf:theme";
const COMMUNITY_KEY = "mf:community:v2";
const CALENDAR_KEY = "mf:calendar:v1";
const AUDIT_KEY = "mf:audit:v1";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private modes; the UI remains usable for this session.
  }
}

function applyTheme(theme: Theme) {
  const resolved =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [theme, setThemeState] = useState<Theme>("dark");
  const [trades, setTrades] = useState<Trade[]>([]);
  const [journalReady, setJournalReady] = useState(false);
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgress>>({});
  const [posts, setPosts] = useState<CommunityPost[]>(SEED_POSTS);
  const [provider, setProvider] = useState<ProviderConnectionState>({
    connected: false,
    provider: "demo",
    lastSync: null,
    mode: "DEMO",
  });
  const [calendarOverrides, setCalendarOverrides] = useState<CalendarOverride[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const lastPostAt = useRef(0);
  const lastReplyAt = useRef(0);

  useEffect(() => {
    const savedTheme = (localStorage.getItem(THEME_KEY) as Theme | null) ?? "system";
    setThemeState(savedTheme);
    applyTheme(savedTheme);
    setUser(readJson<User | null>(SESSION_KEY, null));
    setPosts(readJson<CommunityPost[]>(COMMUNITY_KEY, SEED_POSTS));
    setCalendarOverrides(readJson<CalendarOverride[]>(CALENDAR_KEY, []));
    setAudit(readJson<AuditEntry[]>(AUDIT_KEY, []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (theme === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme, ready]);

  useEffect(() => {
    if (!user) {
      setJournalReady(false);
      setTrades([]);
      setLessonProgress({});
      return;
    }
    setJournalReady(false);
    const saved = localStorage.getItem(`mf:journal:${user.username}`);
    if (saved !== null) {
      try {
        setTrades(JSON.parse(saved) as Trade[]);
      } catch {
        setTrades(sampleTrades());
      }
    } else {
      setTrades(sampleTrades());
    }
    setLessonProgress(readJson(`mf:lessons:${user.username}`, {}));
    setProvider(
      readJson<ProviderConnectionState>(`mf:provider:${user.username}`, {
        connected: false,
        provider: "demo",
        lastSync: null,
        mode: "DEMO",
      }),
    );
    setJournalReady(true);
  }, [user]);

  useEffect(() => {
    if (!user || !journalReady) return;
    writeJson(`mf:journal:${user.username}`, trades);
  }, [trades, user, journalReady]);

  useEffect(() => {
    if (!ready) return;
    writeJson(COMMUNITY_KEY, posts);
  }, [posts, ready]);

  useEffect(() => {
    if (!ready) return;
    writeJson(CALENDAR_KEY, calendarOverrides);
  }, [calendarOverrides, ready]);

  useEffect(() => {
    if (!ready) return;
    writeJson(AUDIT_KEY, audit);
  }, [audit, ready]);

  useEffect(() => {
    if (!ready) return;
    writeJson(`mf:lessons:${user?.username ?? "guest"}`, lessonProgress);
  }, [lessonProgress, ready, user]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback(
    (message: string, tone: ToastState["tone"] = "info", actionLabel?: string, onAction?: () => void) => {
      setToast({ message, tone, actionLabel, onAction });
    },
    [],
  );

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }, []);

  const login = useCallback((username: string, password: string) => {
    const clean = username.trim();
    if (!clean) return { ok: false, error: "Enter a username. Any password is accepted in this demo." };
    if (!password) return { ok: false, error: "Enter any password — it is not checked." };
    const nextUser: User = {
      username: clean.toLowerCase().replace(/\s+/g, "."),
      name: clean,
      joinedAt: new Date().toISOString(),
    };
    setUser(nextUser);
    writeJson(SESSION_KEY, nextUser);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  }, []);

  const updateProfile = useCallback((name: string) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, name: name.trim() || current.name };
      writeJson(SESSION_KEY, next);
      return next;
    });
    notify("Profile updated in this browser.", "success");
  }, [notify]);

  const saveTrade = useCallback((trade: Trade) => {
    setTrades((current) => {
      const exists = current.some((t) => t.id === trade.id);
      return exists ? current.map((t) => (t.id === trade.id ? trade : t)) : [trade, ...current];
    });
    notify("Trade saved. Calendar and totals updated.", "success");
  }, [notify]);

  const deleteTrade = useCallback((id: string) => {
    let removed: Trade | undefined;
    setTrades((current) => {
      removed = current.find((t) => t.id === id);
      return current.filter((t) => t.id !== id);
    });
    notify(
      "Trade deleted.",
      "info",
      "Undo",
      () => {
        if (removed) setTrades((current) => [removed!, ...current]);
      },
    );
  }, [notify]);

  const restoreTrade = useCallback((trade: Trade) => {
    setTrades((current) => [trade, ...current]);
  }, []);

  const resetSampleTrades = useCallback(() => {
    setTrades(sampleTrades());
    notify("Sample trades restored. These are demo records.", "info");
  }, [notify]);

  const saveLessonProgress = useCallback((lessonId: string, progress: LessonProgress) => {
    setLessonProgress((current) => ({ ...current, [lessonId]: progress }));
  }, []);

  const addPost = useCallback((body: string, symbol: string | null) => {
    if (!user) return { ok: false, error: "Sign in to post." };
    const text = body.trim();
    if (text.length < 3) return { ok: false, error: "Write at least a few words." };
    if (text.length > 2000) return { ok: false, error: "Posts are limited to 2,000 characters." };
    const now = Date.now();
    if (now - lastPostAt.current < 30_000) return { ok: false, error: "Please wait 30 seconds between posts." };
    lastPostAt.current = now;
    const post: CommunityPost = {
      id: `post-${now}`,
      author: user.username,
      body: text,
      symbol,
      createdAt: new Date().toISOString(),
      likes: [],
      replies: [],
      reports: [],
      hidden: false,
    };
    setPosts((current) => [post, ...current]);
    return { ok: true };
  }, [user]);

  const updatePost = useCallback((id: string, body: string) => {
    setPosts((current) =>
      current.map((p) => (p.id === id ? { ...p, body: body.trim().slice(0, 2000), edited: true } : p)),
    );
  }, []);

  const toggleLike = useCallback((id: string) => {
    if (!user) return;
    setPosts((current) =>
      current.map((p) => {
        if (p.id !== id) return p;
        const liked = p.likes.includes(user.username);
        return { ...p, likes: liked ? p.likes.filter((u) => u !== user.username) : [...p.likes, user.username] };
      }),
    );
  }, [user]);

  const addReply = useCallback((postId: string, body: string) => {
    if (!user) return { ok: false, error: "Sign in to reply." };
    const text = body.trim();
    if (text.length < 2) return { ok: false, error: "Write a reply first." };
    const now = Date.now();
    if (now - lastReplyAt.current < 10_000) return { ok: false, error: "Please wait before replying again." };
    lastReplyAt.current = now;
    setPosts((current) =>
      current.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                { id: `reply-${now}`, author: user.username, body: text.slice(0, 1000), createdAt: new Date().toISOString() },
              ],
            }
          : p,
      ),
    );
    return { ok: true };
  }, [user]);

  const reportPost = useCallback((postId: string, reason: string) => {
    if (!user) return;
    setPosts((current) =>
      current.map((p) =>
        p.id === postId && !p.reports.some((r) => r.reporter === user.username)
          ? { ...p, reports: [...p.reports, { reporter: user.username, reason: reason.slice(0, 500), at: new Date().toISOString() }] }
          : p,
      ),
    );
    notify("Report sent to the demo moderation queue.", "info");
  }, [user, notify]);

  const logAudit = useCallback((action: string, target: string) => {
    setAudit((current) => [
      { id: `audit-${Date.now()}`, actor: user?.username ?? "local", action, target, at: new Date().toISOString() },
      ...current,
    ]);
  }, [user]);

  const moderatePost = useCallback((postId: string, hidden: boolean, reason: string) => {
    setPosts((current) =>
      current.map((p) => (p.id === postId ? { ...p, hidden, moderationReason: reason || undefined } : p)),
    );
    logAudit(hidden ? "community.hide" : "community.unhide", postId);
    notify(hidden ? "Post hidden from the feed." : "Post restored.", "success");
  }, [logAudit, notify]);

  const connectProvider = useCallback(() => {
    if (!user) return;
    const next: ProviderConnectionState = {
      connected: true,
      provider: "demo",
      lastSync: new Date().toISOString(),
      mode: "DEMO",
    };
    setProvider(next);
    writeJson(`mf:provider:${user.username}`, next);
    logAudit("provider.connect", "demo");
    notify("Demo provider connected. No broker credentials are stored.", "success");
  }, [user, logAudit, notify]);

  const disconnectProvider = useCallback(() => {
    if (!user) return;
    const next: ProviderConnectionState = { connected: false, provider: "demo", lastSync: null, mode: "DEMO" };
    setProvider(next);
    writeJson(`mf:provider:${user.username}`, next);
    logAudit("provider.disconnect", "demo");
    notify("Provider disconnected. Cached demo data remains labelled DEMO.", "info");
  }, [user, logAudit, notify]);

  const addCalendarOverride = useCallback((date: string, state: string, note: string) => {
    if (!date || !state) return;
    setCalendarOverrides((current) => [
      { id: `override-${Date.now()}`, date, state, note, createdAt: new Date().toISOString(), actor: user?.username ?? "local" },
      ...current,
    ]);
    logAudit("calendar.override.add", date);
    notify("Calendar override saved with an audit record.", "success");
  }, [user, logAudit, notify]);

  const value = useMemo<WorkspaceValue>(() => ({
    ready, user, theme, setTheme, login, logout, updateProfile,
    trades, saveTrade, deleteTrade, restoreTrade, resetSampleTrades,
    lessonProgress, saveLessonProgress,
    posts, addPost, updatePost, toggleLike, addReply, reportPost, moderatePost,
    provider, connectProvider, disconnectProvider,
    calendarOverrides, addCalendarOverride, audit, logAudit,
    toast, notify, dismissToast: () => setToast(null),
  }), [
    ready, user, theme, setTheme, login, logout, updateProfile, trades, saveTrade,
    deleteTrade, restoreTrade, resetSampleTrades, lessonProgress, saveLessonProgress,
    posts, addPost, updatePost, toggleLike, addReply, reportPost, moderatePost,
    provider, connectProvider, disconnectProvider, calendarOverrides, addCalendarOverride,
    audit, logAudit, toast, notify,
  ]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
