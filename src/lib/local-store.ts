export type ThemeMode = "light" | "dark";

export interface LocalScheduleDraft {
  id: string;
  title: string;
  rw: "RW 08" | "RW 09" | "RW 10" | "RW 11" | "Semua RW";
  dayTime: string;
  location: string;
  pic: string;
}

const THEME_KEY = "kkn-theme";
const DRAFT_KEY = "kkn-schedule-drafts";

const listeners = new Set<() => void>();
let cachedDrafts: LocalScheduleDraft[] | null = null;
const EMPTY_DRAFTS: LocalScheduleDraft[] = [];

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export function getThemeServerSnapshot(): ThemeMode {
  return "light";
}

export function toggleThemeMode(): ThemeMode {
  const current = getThemeSnapshot();
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage may be disabled in private browsing; DOM attribute still updates.
  }
  document.documentElement.setAttribute("data-theme", next);
  notifyListeners();
  return next;
}

export function getDraftsSnapshot(): LocalScheduleDraft[] {
  if (typeof window === "undefined") return EMPTY_DRAFTS;
  if (cachedDrafts !== null) return cachedDrafts;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      cachedDrafts = EMPTY_DRAFTS;
      return cachedDrafts;
    }
    const parsed = JSON.parse(raw);
    cachedDrafts = Array.isArray(parsed) ? parsed : EMPTY_DRAFTS;
  } catch {
    cachedDrafts = EMPTY_DRAFTS;
  }
  return cachedDrafts;
}

export function getDraftsServerSnapshot(): LocalScheduleDraft[] {
  return EMPTY_DRAFTS;
}

export function addScheduleDraft(draft: LocalScheduleDraft) {
  const next = [draft, ...getDraftsSnapshot()];
  cachedDrafts = next;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    // Keep in-memory state if quota or storage access fails.
  }
  notifyListeners();
}

export function removeScheduleDraft(id: string) {
  const next = getDraftsSnapshot().filter((item) => item.id !== id);
  cachedDrafts = next;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    // Keep in-memory state if storage fails.
  }
  notifyListeners();
}
