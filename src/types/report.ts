export type ThemeId = 'cloud-blush' | 'deep-ocean' | 'emerald-gold' | 'minimal-mono';

export type ChartKind = 'column' | 'bar';

export type EditorSectionId = 'profile' | 'achievements' | 'metrics' | 'reflection';

export interface AchievementItem {
  id: string;
  title: string;
  challenge: string; // 困境
  breakthrough: string; // 破局
  outcome: string; // 战果
}

export interface MetricItem {
  id: string;
  label: string; // 指标名
  value: string; // 当前数值（可含小数/符号，如 142.8）
  unit: string; // 单位（如 % / 万 / 天）
  comparison: string; // 对比说明（如 同比 +38%）
  baseline?: string; // 可选：去年/目标基准数值，用于图表双柱对比
}

export interface ReflectionItem {
  id: string;
  issue: string; // 问题与短板
  action: string; // 归因与改进举措
}

export interface PlanItem {
  id: string;
  quarter: string; // 节点，如 Q1 / Q2 / H1
  goal: string; // 关键动作
  target: string; // 量化里程碑
}

export interface ReviewReport {
  name: string;
  department: string;
  role: string;
  year: string;
  headline: string; // 年度一句话定调
  achievements: AchievementItem[];
  metrics: MetricItem[];
  chartKind: ChartKind;
  chartTitle: string;
  reflections: ReflectionItem[];
  plans: PlanItem[];
  customNotes: Record<string, string>; // slideId -> user edited speaker notes override
  customTitles?: Record<string, string>; // slideId -> adopted conclusion title override
  isDemo: boolean;
}

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  bg: string; // Slide canvas hex without # for pptx, with # in helpers
  surface: string; // Card/panel fill
  surfaceAlt: string; // Subtle secondary card fill
  border: string; // Hairline border
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string; // Text on accent fill
  chartPrimary: string;
  chartSecondary: string;
  swatchColors: [string, string, string];
}

export type SlideKind =
  | 'cover'
  | 'keynote'
  | 'achievement'
  | 'achievement-cont'
  | 'kpi-cards'
  | 'chart'
  | 'reflection'
  | 'plan'
  | 'closing';

export interface SlideWarning {
  id: string;
  slideId: string;
  slideNumber: number;
  section: EditorSectionId;
  sourceLabel: string;
  reason: string;
  charCount: number;
  limit: number;
}

export interface AchievementSlidePayload {
  indexLabel: string;
  title: string;
  partLabel?: string; // e.g. "1/2"
  challenge?: string;
  breakthrough?: string;
  outcome?: string;
  extraTitle?: string;
  extraBody?: string;
  missingData?: boolean;
}

export interface KpiCardsSlidePayload {
  partLabel?: string;
  items: MetricItem[];
}

export interface ChartDatum {
  label: string;
  value: number;
  displayValue: string;
  unit: string;
  baseline?: number;
  baselineDisplay?: string;
  plotValue: number;
  plotBaseline?: number;
  comparison: string;
}

export interface ChartSlidePayload {
  chartKind: ChartKind;
  chartTitle: string;
  hasBaseline: boolean;
  isNormalized: boolean;
  scaleNote?: string;
  data: ChartDatum[];
}

export interface ReflectionSlidePayload {
  partLabel?: string;
  items: ReflectionItem[];
}

export interface PlanSlidePayload {
  partLabel?: string;
  items: PlanItem[];
}

export interface SlideQAItem {
  question: string;
  answer: string;
}

export interface SpeakerNotesMeta {
  transition: string;
  estimatedSeconds: number;
  qaList: SlideQAItem[];
}

export interface SlideModel {
  id: string;
  kind: SlideKind;
  shortLabel: string;
  kicker: string;
  title: string;
  originalTitle: string;
  conclusionSuggestion?: string;
  usingConclusionTitle?: boolean;
  subtitle?: string;
  speakerNotes: string;
  speakerMeta: SpeakerNotesMeta;
  hasOverflowSplit?: boolean;
  section: EditorSectionId;
  cover?: {
    name: string;
    department: string;
    role: string;
    year: string;
    headline: string;
    isDemo: boolean;
  };
  keynote?: {
    headline: string;
    summaryPoints: string[];
    year: string;
  };
  achievement?: AchievementSlidePayload;
  kpiCards?: KpiCardsSlidePayload;
  chart?: ChartSlidePayload;
  reflection?: ReflectionSlidePayload;
  plan?: PlanSlidePayload;
  closing?: {
    name: string;
    department: string;
    role: string;
    year: string;
    nextYear: string;
  };
}

export interface ByokConfig {
  endpoint: string;
  model: string;
  apiKey: string;
  rememberInBrowser: boolean;
}
