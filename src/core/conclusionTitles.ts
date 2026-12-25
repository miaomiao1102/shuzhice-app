import type { AchievementItem, PlanItem, ReflectionItem } from '../types/report';
import { extractNumbers } from './reviewAudit';

function trimHeadline(text: string, maxLen = 28): string {
  const clean = text.replace(/[。；！？]+$/g, '').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

/**
 * Generates an executive "conclusion-first" (结论先行) Chinese slide title for an Achievement slide
 * purely via local deterministic rules — never fabricates numbers and requires zero API key.
 */
export function suggestAchievementConclusionTitle(item: AchievementItem): string {
  const outcome = item.outcome.trim();
  const title = item.title.trim();
  const breakthrough = item.breakthrough.trim();

  // Extract the strongest lead clause from outcome (prefer clause with numbers)
  const outcomeClauses = outcome
    .split(/[，,。；;！!]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const numericClause = outcomeClauses.find((c) => extractNumbers(c).length > 0);
  const secondNumericClause = outcomeClauses.find((c) => c !== numericClause && extractNumbers(c).length > 0);

  if (numericClause) {
    // Extract concise action phrase from title or breakthrough
    const actionBase = (title || breakthrough)
      .split(/[，,。；;]/)[0]
      ?.replace(/^(通过|通过搭建|围绕|针对)/, '')
      .trim();

    if (actionBase && actionBase.length <= 12 && !numericClause.includes(actionBase)) {
      const candidate = `${actionBase}：${numericClause}`;
      if (candidate.length <= 28) return candidate;
    }

    if (secondNumericClause && `${numericClause}，${secondNumericClause}`.length <= 28) {
      return `${numericClause}，${secondNumericClause}`;
    }

    return trimHeadline(`达成${numericClause.startsWith('核心') || numericClause.startsWith('重点') || numericClause.startsWith('平均') ? '' : '：'}${numericClause}`.replace(/^达成：/, ''), 28);
  }

  // No numbers present — sharpen conclusion phrasing without inventing any figures
  if (outcomeClauses[0]) {
    return trimHeadline(`落地见效：${outcomeClauses[0]}`, 28);
  }
  if (title) {
    return trimHeadline(`关键突破：${title}`, 28);
  }
  return '明确破局路径，推动核心业务提质增效';
}

/**
 * Generates a conclusion-first slide title for a Reflection slide purely via local rules.
 */
export function suggestReflectionConclusionTitle(items: ReflectionItem[]): string {
  const valid = items.filter((r) => r.issue.trim() || r.action.trim());
  if (valid.length === 0) return '直面短板根因，建立可落地的改进闭环';

  const keywords: string[] = [];
  const allText = valid.map((r) => `${r.issue} ${r.action}`).join(' ');

  if (/验证|灰度|测试|渗透/.test(allText)) keywords.push('前置验证');
  if (/协同|沟通|周会|跨部门|对齐/.test(allText)) keywords.push('跨部协同');
  if (/复盘|方法论|沉淀|标杆|研究/.test(allText)) keywords.push('体系沉淀');
  if (/效率|周期|节奏|排期|交付/.test(allText)) keywords.push('交付节奏');
  if (/质量|稳定|故障|风控|预警/.test(allText)) keywords.push('风险前置');

  const picked = keywords.slice(0, 2);
  if (picked.length >= 2) {
    return trimHeadline(`围绕${picked[0]}与${picked[1]}，以 ${valid.length} 项机制闭环补齐短板`, 28);
  }
  if (picked.length === 1) {
    return trimHeadline(`聚焦${picked[0]}升级，落地 ${valid.length} 项常态化改进机制`, 28);
  }
  return trimHeadline(`直面 ${valid.length} 项关键短板，用制度化机制防范问题复发`, 28);
}

/**
 * Generates a conclusion-first slide title for a Next-Year Plan slide purely via local rules.
 */
export function suggestPlanConclusionTitle(items: PlanItem[], nextYear: string): string {
  const valid = items.filter((p) => p.goal.trim() || p.target.trim());
  if (valid.length === 0) return `${nextYear} 年分阶段推进核心目标与量化交付`;

  // Pick the most compelling numeric target from plans (prefer last/annual or first quantified target)
  const quantifiedTargets = valid
    .map((p) => p.target.trim())
    .filter((t) => extractNumbers(t).length > 0);

  const anchorTarget = quantifiedTargets[quantifiedTargets.length - 1] || quantifiedTargets[0];
  if (anchorTarget) {
    const shortClause = anchorTarget.split(/[，,；;]/)[0].trim();
    const candidate = `${nextYear} 分 ${valid.length} 阶段攻坚，锚定${shortClause}`;
    if (candidate.length <= 28) return candidate;
    return trimHeadline(`${nextYear} 分 ${valid.length} 节点推进：${shortClause}`, 28);
  }

  return trimHeadline(`${nextYear} 分 ${valid.length} 阶段推进核心战役，按节点闭环验收`, 28);
}
