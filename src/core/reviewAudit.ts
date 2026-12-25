import type { AchievementItem, EditorSectionId, ReviewReport } from '../types/report';

export interface ExportChecklistItem {
  id: string;
  label: string;
  status: 'pass' | 'warn';
  detail: string;
  section: EditorSectionId;
  actionLabel?: string;
}

export interface NumberDiffReport {
  hasNumberDiff: boolean;
  beforeNumbers: string[];
  afterNumbers: string[];
  added: string[];
  removed: string[];
  changed: Array<{ from: string; to: string }>;
}

/**
 * Checks whether a Chinese/English text string contains real numeric evidence.
 * Never fabricates numbers; used strictly to flag missing quantitative support.
 */
export function hasQuantitativeNumber(text: string | undefined): boolean {
  if (!text) return false;
  return /\d/.test(text);
}

/**
 * Returns true if an achievement entry includes numeric evidence across challenge/breakthrough/outcome.
 */
export function achievementHasData(item: AchievementItem): boolean {
  const combined = `${item.challenge} ${item.breakthrough} ${item.outcome}`;
  return hasQuantitativeNumber(combined);
}

/**
 * Audits a review report before exporting .pptx.
 * Returns structured checklist items with status ('pass' | 'warn') and jump target section.
 */
export function auditReportForExport(report: ReviewReport): ExportChecklistItem[] {
  const items: ExportChecklistItem[] = [];

  // 1. Basic profile: 姓名 / 部门 / 岗位
  const missingProfile: string[] = [];
  if (!report.name.trim()) missingProfile.push('姓名');
  if (!report.department.trim()) missingProfile.push('部门');
  if (!report.role.trim()) missingProfile.push('岗位');

  items.push({
    id: 'check-profile',
    label: '基本信息（姓名 / 部门 / 岗位）',
    status: missingProfile.length === 0 ? 'pass' : 'warn',
    detail:
      missingProfile.length === 0
        ? `已完整填写：${report.name.trim()} · ${report.department.trim()} · ${report.role.trim()}`
        : `缺少：${missingProfile.join('、')}，封面页与页脚将显示默认占位`,
    section: 'profile',
    actionLabel: '去补充基本信息',
  });

  // 2. Achievements quantitative support
  const filledAchievements = report.achievements.filter(
    (a) => a.title.trim() || a.challenge.trim() || a.breakthrough.trim() || a.outcome.trim()
  );
  const noDataAchievements = filledAchievements
    .map((a, idx) => ({ a, idx }))
    .filter(({ a }) => !achievementHasData(a));

  if (filledAchievements.length === 0) {
    items.push({
      id: 'check-achievements-data',
      label: '核心成果数据支撑',
      status: 'warn',
      detail: '尚未填写任何核心成果条目，导出后将只包含空白占位页',
      section: 'achievements',
      actionLabel: '去填写成果',
    });
  } else if (noDataAchievements.length > 0) {
    const names = noDataAchievements
      .map(({ a, idx }) => `成果 ${String(idx + 1).padStart(2, '0')}${a.title.trim() ? `（${a.title.trim().slice(0, 10)}）` : ''}`)
      .join('、');
    items.push({
      id: 'check-achievements-data',
      label: '核心成果数据支撑',
      status: 'warn',
      detail: `${noDataAchievements.length} 项成果缺少量化数字：${names}（预览页已标「缺数据」占位，绝不编造）`,
      section: 'achievements',
      actionLabel: '去补充数据',
    });
  } else {
    items.push({
      id: 'check-achievements-data',
      label: '核心成果数据支撑',
      status: 'pass',
      detail: `全部 ${filledAchievements.length} 项核心成果均包含量化数字支撑`,
      section: 'achievements',
    });
  }

  // 3. Metrics numeric completeness
  const metricsMissingValue = report.metrics
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => !m.label.trim() || !m.value.trim() || !hasQuantitativeNumber(m.value));

  if (report.metrics.length === 0) {
    items.push({
      id: 'check-metrics',
      label: '数据亮点指标完整度',
      status: 'warn',
      detail: '当前没有数据亮点指标，将跳过大数字卡片页与图表页',
      section: 'metrics',
      actionLabel: '去添加指标',
    });
  } else if (metricsMissingValue.length > 0) {
    const missingNames = metricsMissingValue
      .map(({ m, idx }) => m.label.trim() || `指标 ${String(idx + 1).padStart(2, '0')}`)
      .join('、');
    items.push({
      id: 'check-metrics',
      label: '数据亮点指标完整度',
      status: 'warn',
      detail: `${metricsMissingValue.length} 项指标缺少名称或有效数值：${missingNames}`,
      section: 'metrics',
      actionLabel: '去补齐数值',
    });
  } else {
    items.push({
      id: 'check-metrics',
      label: '数据亮点指标完整度',
      status: 'pass',
      detail: `共 ${report.metrics.length} 项核心指标，名称与数值均完整可成图`,
      section: 'metrics',
    });
  }

  // 4. Next year plans: quantified targets & time nodes
  const filledPlans = report.plans.filter((p) => p.quarter.trim() || p.goal.trim() || p.target.trim());
  const weakPlans = filledPlans
    .map((p, idx) => {
      const lacksTime = !p.quarter.trim();
      const lacksQuant = !p.target.trim() || !hasQuantitativeNumber(p.target);
      return { p, idx, lacksTime, lacksQuant };
    })
    .filter((x) => x.lacksTime || x.lacksQuant);

  if (filledPlans.length === 0) {
    items.push({
      id: 'check-plans',
      label: '明年计划量化目标与时间节点',
      status: 'warn',
      detail: '尚未填写明年工作规划节点',
      section: 'reflection',
      actionLabel: '去填写计划',
    });
  } else if (weakPlans.length > 0) {
    const desc = weakPlans
      .map(({ p, idx, lacksTime, lacksQuant }) => {
        const tag = p.quarter.trim() || `第 ${idx + 1} 项`;
        const missingParts = [lacksTime ? '时间节点' : '', lacksQuant ? '量化数字目标' : ''].filter(Boolean);
        return `${tag}缺${missingParts.join('/')}`;
      })
      .join('；');
    items.push({
      id: 'check-plans',
      label: '明年计划量化目标与时间节点',
      status: 'warn',
      detail: desc,
      section: 'reflection',
      actionLabel: '去完善计划',
    });
  } else {
    items.push({
      id: 'check-plans',
      label: '明年计划量化目标与时间节点',
      status: 'pass',
      detail: `全部 ${filledPlans.length} 个规划节点均具备清晰时间节点与量化验收目标`,
      section: 'reflection',
    });
  }

  // 5. Demo data reminder
  if (report.isDemo) {
    items.push({
      id: 'check-demo',
      label: '演示示例数据提醒',
      status: 'warn',
      detail: '当前仍为内置演示示例（林知远），如用于正式述职请先替换为个人真实数据',
      section: 'profile',
      actionLabel: '去修改信息',
    });
  }

  return items;
}

const NUMBER_TOKEN_REGEX = /[+-]?\d+(?:,\d{3})*(?:\.\d+)?(?:%|pp|万|亿|倍|天|小时|分钟|家|套|名|项|年|个月|\+)?/g;

function normalizeNumToken(token: string): string {
  return token.replace(/,/g, '').trim();
}

/**
 * Extracts all quantitative number tokens from Chinese/English prose.
 */
export function extractNumbers(text: string): string[] {
  if (!text) return [];
  const matches = text.match(NUMBER_TOKEN_REGEX);
  return matches ? matches.map((m) => m.trim()) : [];
}

/**
 * Programmatically compares all numbers before and after copy polish.
 * Detects any added, removed, or modified numbers so the UI can flag them in red
 * and require explicit per-item user confirmation before applying.
 */
export function diffNumbers(before: string, after: string): NumberDiffReport {
  const beforeNumbers = extractNumbers(before);
  const afterNumbers = extractNumbers(after);

  const beforeMap = new Map<string, string[]>();
  for (const tok of beforeNumbers) {
    const key = normalizeNumToken(tok);
    const arr = beforeMap.get(key) ?? [];
    arr.push(tok);
    beforeMap.set(key, arr);
  }

  const remainingAfter: string[] = [];
  for (const tok of afterNumbers) {
    const key = normalizeNumToken(tok);
    const existing = beforeMap.get(key);
    if (existing && existing.length > 0) {
      existing.shift();
    } else {
      remainingAfter.push(tok);
    }
  }

  const remainingBefore: string[] = [];
  for (const arr of beforeMap.values()) {
    remainingBefore.push(...arr);
  }

  const changed: Array<{ from: string; to: string }> = [];
  const pairCount = Math.min(remainingBefore.length, remainingAfter.length);
  for (let i = 0; i < pairCount; i++) {
    changed.push({ from: remainingBefore[i], to: remainingAfter[i] });
  }

  const removed = remainingBefore.slice(pairCount);
  const added = remainingAfter.slice(pairCount);

  return {
    hasNumberDiff: changed.length > 0 || added.length > 0 || removed.length > 0,
    beforeNumbers,
    afterNumbers,
    added,
    removed,
    changed,
  };
}
