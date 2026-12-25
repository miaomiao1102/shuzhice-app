import type { ByokConfig, ReviewReport, ThemeId } from '../types/report';
import { createDemoReport } from './demoData';

const DRAFT_KEY = 'shuzhice_draft_v1';
const THEME_KEY = 'shuzhice_theme_v1';
const BYOK_KEY = 'shuzhice_byok_v1';

export interface StoredDraft {
  report: ReviewReport;
  savedAt: number;
}

export function loadDraft(): { report: ReviewReport; savedAt: number | null } {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return { report: createDemoReport(), savedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (parsed && parsed.report && typeof parsed.report === 'object') {
      const merged: ReviewReport = {
        ...createDemoReport(),
        ...parsed.report,
        achievements: Array.isArray(parsed.report.achievements) ? parsed.report.achievements : [],
        metrics: Array.isArray(parsed.report.metrics) ? parsed.report.metrics : [],
        reflections: Array.isArray(parsed.report.reflections) ? parsed.report.reflections : [],
        plans: Array.isArray(parsed.report.plans) ? parsed.report.plans : [],
        customNotes: parsed.report.customNotes && typeof parsed.report.customNotes === 'object' ? parsed.report.customNotes : {},
        customTitles: parsed.report.customTitles && typeof parsed.report.customTitles === 'object' ? parsed.report.customTitles : {},
      };
      return { report: merged, savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now() };
    }
  } catch {
    // Ignore storage corruption and fall back to demo draft
  }
  return { report: createDemoReport(), savedAt: null };
}

export function saveDraft(report: ReviewReport): number {
  const now = Date.now();
  try {
    const payload: StoredDraft = { report, savedAt: now };
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Quota exceeded or restricted storage
  }
  return now;
}

export function loadTheme(): ThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_KEY) as ThemeId | null;
    if (raw === 'cloud-blush' || raw === 'deep-ocean' || raw === 'emerald-gold' || raw === 'minimal-mono') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'cloud-blush';
}

export function saveTheme(themeId: ThemeId): void {
  try {
    window.localStorage.setItem(THEME_KEY, themeId);
  } catch {
    // Ignore
  }
}

export function loadByokConfig(): ByokConfig {
  const fallback: ByokConfig = {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    apiKey: '',
    rememberInBrowser: false,
  };
  try {
    const raw = window.localStorage.getItem(BYOK_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ByokConfig>;
    return {
      endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint : fallback.endpoint,
      model: typeof parsed.model === 'string' ? parsed.model : fallback.model,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      rememberInBrowser: Boolean(parsed.rememberInBrowser),
    };
  } catch {
    return fallback;
  }
}

export function saveByokConfig(config: ByokConfig): void {
  try {
    if (!config.rememberInBrowser) {
      window.localStorage.removeItem(BYOK_KEY);
      return;
    }
    window.localStorage.setItem(BYOK_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}
