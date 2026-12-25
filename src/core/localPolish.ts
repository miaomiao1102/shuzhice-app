import type { ByokConfig, ReviewReport } from '../types/report';
import { diffNumbers, type NumberDiffReport } from './reviewAudit';
import { countChars } from './slideEngine';

export type PolishFieldTarget =
  | { kind: 'headline' }
  | { kind: 'achievement'; itemId: string; field: 'title' | 'challenge' | 'breakthrough' | 'outcome' }
  | { kind: 'reflection'; itemId: string; field: 'issue' | 'action' }
  | { kind: 'plan'; itemId: string; field: 'goal' | 'target' };

export interface PolishChange {
  id: string;
  target: PolishFieldTarget;
  fieldLabel: string;
  before: string;
  after: string;
  reason: string;
  numberDiff: NumberDiffReport;
}

export interface PolishResult {
  updatedReport: ReviewReport;
  changes: PolishChange[];
  engine: 'local' | 'byok';
}

const FILLER_PATTERNS: Array<[RegExp, string]> = [
  [/其实(呢)?[，,]?/g, ''],
  [/大概(就是|有)?/g, '约'],
  [/我觉得[，,]?/g, ''],
  [/个人认为[，,]?/g, ''],
  [/基本上(就是|可以)?/g, ''],
  [/就是说[，,]?/g, ''],
  [/[，,]?然后(?:就是|我们就|我们)?[，,]?/g, '，同时'],
  [/做了很多/g, '系统推进多项'],
  [/非常多/g, '显著'],
  [/特别多/g, '大幅'],
  [/比较明显/g, '显著'],
  [/还不错/g, '表现稳健'],
  [/有点慢/g, '效率偏低'],
  [/不太好/g, '亟待优化'],
  [/老是/g, '频繁'],
  [/经常出现/g, '高频出现'],
];

const VERB_UPGRADES: Array<[RegExp, string]> = [
  [/做完了/g, '高质量交付'],
  [/做完/g, '按期交付'],
  [/搞定了/g, '攻克落地'],
  [/搞定/g, '攻克落地'],
  [/帮忙/g, '协同推进'],
  [/帮着/g, '协同'],
  [/变好了/g, '显著改善'],
  [/变快了/g, '效率大幅提升'],
  [/提高了/g, '拉升'],
  [/降低了/g, '压降'],
  [/减少了/g, '缩减'],
  [/写了一个/g, '沉淀了一套'],
  [/做了一个/g, '搭建了一套'],
  [/改了一下/g, '系统重构'],
  [/看了一下/g, '深度复盘'],
  [/跟进了一下/g, '闭环推进'],
];

/**
 * Rule-based local Chinese executive rhetoric polisher (zero API key, works 100% offline).
 * Cleans spoken filler words, strengthens business verbs, normalizes punctuation,
 * and optionally condenses text to stay within single-slide character limits.
 */
export function polishTextLocal(raw: string, maxChars?: number): { text: string; reasons: string[] } {
  const trimmed = raw.trim();
  if (!trimmed) return { text: '', reasons: [] };

  let text = trimmed;
  const reasons: string[] = [];

  let removedFiller = false;
  for (const [pattern, replacement] of FILLER_PATTERNS) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      removedFiller = true;
    }
  }
  if (removedFiller) reasons.push('剔除口语冗余词');

  let upgradedVerb = false;
  for (const [pattern, replacement] of VERB_UPGRADES) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      upgradedVerb = true;
    }
  }
  if (upgradedVerb) reasons.push('强化述职业务动词');

  // Normalize punctuation & duplicate commas/spaces while preserving numeric thousands commas (e.g. 1,480)
  const beforePunct = text;
  text = text
    .replace(/(?<!\d),(?!\d)/g, '，')
    .replace(/[;]+/g, '；')
    .replace(/，{2,}/g, '，')
    .replace(/^，+/, '')
    .replace(/，。/g, '。')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (text !== beforePunct && reasons.length === 0) {
    reasons.push('规范中文标点与间距');
  }

  // Condense to fit slide budget if requested and still over limit
  if (maxChars && countChars(text) > maxChars) {
    const sentences = text.split(/(?<=[。！？；])/).filter(Boolean);
    let condensed = '';
    for (const s of sentences) {
      if (countChars(condensed + s) <= maxChars) {
        condensed += s;
      } else {
        break;
      }
    }
    if (condensed && countChars(condensed) >= Math.floor(maxChars * 0.45)) {
      text = condensed;
    } else {
      const sliced = text.slice(0, maxChars);
      const lastBreak = Math.max(sliced.lastIndexOf('，'), sliced.lastIndexOf('；'), sliced.lastIndexOf('。'));
      text = lastBreak > maxChars * 0.55 ? `${sliced.slice(0, lastBreak)}。` : `${sliced.replace(/[，、；]$/, '')}。`;
    }
    reasons.push(`精简至 ${maxChars} 字单页安全线内`);
  }

  return { text, reasons };
}

/**
 * Applies ONLY the user-confirmed subset of polish changes to a report.
 * Any unconfirmed item (including red-flagged numeric diffs) is strictly NOT written.
 */
export function applySelectedPolishChanges(
  report: ReviewReport,
  changes: PolishChange[],
  confirmedIds: ReadonlySet<string>
): ReviewReport {
  const next: ReviewReport = structuredClone(report);

  for (const change of changes) {
    if (!confirmedIds.has(change.id)) continue;
    const { target, after } = change;
    if (target.kind === 'headline') {
      next.headline = after;
    } else if (target.kind === 'achievement') {
      next.achievements = next.achievements.map((a) =>
        a.id === target.itemId ? { ...a, [target.field]: after } : a
      );
    } else if (target.kind === 'reflection') {
      next.reflections = next.reflections.map((r) =>
        r.id === target.itemId ? { ...r, [target.field]: after } : r
      );
    } else if (target.kind === 'plan') {
      next.plans = next.plans.map((p) =>
        p.id === target.itemId ? { ...p, [target.field]: after } : p
      );
    }
  }

  return next;
}

export function polishReportLocal(report: ReviewReport, condenseOverflow: boolean): PolishResult {
  const changes: PolishChange[] = [];

  const pushChange = (
    id: string,
    target: PolishFieldTarget,
    fieldLabel: string,
    before: string,
    after: string,
    reason: string
  ) => {
    changes.push({
      id,
      target,
      fieldLabel,
      before,
      after,
      reason,
      numberDiff: diffNumbers(before, after),
    });
  };

  const headlineRes = polishTextLocal(report.headline, condenseOverflow ? 38 : undefined);
  if (headlineRes.text !== report.headline.trim() && headlineRes.text) {
    pushChange(
      'chg-headline',
      { kind: 'headline' },
      '年度一句话定调',
      report.headline,
      headlineRes.text,
      headlineRes.reasons.join(' · ') || '精炼表达'
    );
  }

  report.achievements.forEach((ach, idx) => {
    const labelPrefix = `核心成果 0${idx + 1}`;
    const fields: Array<{ key: 'title' | 'challenge' | 'breakthrough' | 'outcome'; name: string; limit?: number }> = [
      { key: 'title', name: '标题', limit: condenseOverflow ? 22 : undefined },
      { key: 'challenge', name: '困境', limit: condenseOverflow ? 60 : undefined },
      { key: 'breakthrough', name: '破局', limit: condenseOverflow ? 62 : undefined },
      { key: 'outcome', name: '战果', limit: condenseOverflow ? 60 : undefined },
    ];

    for (const f of fields) {
      const res = polishTextLocal(ach[f.key], f.limit);
      if (res.text && res.text !== ach[f.key].trim()) {
        pushChange(
          `chg-ach-${ach.id}-${f.key}`,
          { kind: 'achievement', itemId: ach.id, field: f.key },
          `${labelPrefix} · ${f.name}`,
          ach[f.key],
          res.text,
          res.reasons.join(' · ') || '精炼表达'
        );
      }
    }
  });

  report.reflections.forEach((ref, idx) => {
    const issueRes = polishTextLocal(ref.issue, condenseOverflow ? 42 : undefined);
    if (issueRes.text && issueRes.text !== ref.issue.trim()) {
      pushChange(
        `chg-ref-${ref.id}-issue`,
        { kind: 'reflection', itemId: ref.id, field: 'issue' },
        `反思复盘 0${idx + 1} · 问题`,
        ref.issue,
        issueRes.text,
        issueRes.reasons.join(' · ') || '精炼表达'
      );
    }
    const actionRes = polishTextLocal(ref.action, condenseOverflow ? 46 : undefined);
    if (actionRes.text && actionRes.text !== ref.action.trim()) {
      pushChange(
        `chg-ref-${ref.id}-action`,
        { kind: 'reflection', itemId: ref.id, field: 'action' },
        `反思复盘 0${idx + 1} · 改进`,
        ref.action,
        actionRes.text,
        actionRes.reasons.join(' · ') || '精炼表达'
      );
    }
  });

  report.plans.forEach((plan, idx) => {
    const goalRes = polishTextLocal(plan.goal, condenseOverflow ? 28 : undefined);
    if (goalRes.text && goalRes.text !== plan.goal.trim()) {
      pushChange(
        `chg-plan-${plan.id}-goal`,
        { kind: 'plan', itemId: plan.id, field: 'goal' },
        `明年计划 ${plan.quarter || idx + 1} · 目标`,
        plan.goal,
        goalRes.text,
        goalRes.reasons.join(' · ') || '精炼表达'
      );
    }
    const targetRes = polishTextLocal(plan.target, condenseOverflow ? 32 : undefined);
    if (targetRes.text && targetRes.text !== plan.target.trim()) {
      pushChange(
        `chg-plan-${plan.id}-target`,
        { kind: 'plan', itemId: plan.id, field: 'target' },
        `明年计划 ${plan.quarter || idx + 1} · 量化指标`,
        plan.target,
        targetRes.text,
        targetRes.reasons.join(' · ') || '精炼表达'
      );
    }
  });

  const allIds = new Set(changes.map((c) => c.id));
  return {
    updatedReport: applySelectedPolishChanges(report, changes, allIds),
    changes,
    engine: 'local',
  };
}

/**
 * Optional client-side BYOK OpenAI-compatible polish call.
 * Runs directly from the user's browser to their chosen endpoint; zero server proxy and zero hardcoded keys.
 */
export async function polishReportWithByok(
  report: ReviewReport,
  config: ByokConfig,
  condenseOverflow: boolean
): Promise<PolishResult> {
  const endpoint = config.endpoint.trim();
  const apiKey = config.apiKey.trim();
  const model = config.model.trim() || 'gpt-4o-mini';

  if (!endpoint || !apiKey) {
    throw new Error('请填写完整的 API Endpoint 与 API Key，或切换为本地规则润色。');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(endpoint);
  } catch {
    throw new Error('API Endpoint 格式不正确，请输入以 https:// 开头的完整地址。');
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost' && parsedUrl.hostname !== '127.0.0.1') {
    throw new Error('出于安全考虑，自定义接口仅支持 HTTPS 或本机 localhost 地址。');
  }

  const payloadForModel = {
    headline: report.headline,
    achievements: report.achievements.map((a) => ({
      id: a.id,
      title: a.title,
      challenge: a.challenge,
      breakthrough: a.breakthrough,
      outcome: a.outcome,
    })),
    reflections: report.reflections.map((r) => ({
      id: r.id,
      issue: r.issue,
      action: r.action,
    })),
    plans: report.plans.map((p) => ({
      id: p.id,
      quarter: p.quarter,
      goal: p.goal,
      target: p.target,
    })),
  };

  const systemPrompt = [
    '你是一位资深互联网与企业管理顾问，擅长将员工草稿润色为克制、高密度的中文年终述职 PPT 文案。',
    '规则：',
    '1. 保留所有真实数字与业务事实，严禁编造、篡改或删除数字。',
    '2. 去除口语化和空洞废话，用精准的业务动词和结果导向表达。',
    condenseOverflow
      ? '3. 严格控制字数避免 PPT 拆页：headline <= 36字，每项 achievement 的 challenge/breakthrough/outcome 各 <= 60字，reflection 每项 <= 45字。'
      : '3. 保持简洁克制，适合大屏 PPT 呈现。',
    '4. 仅返回与输入 JSON 结构完全一致的合法 JSON 对象，不要输出 Markdown 代码块或任何额外解释。',
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(payloadForModel) },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`接口返回状态码 ${response.status}，请检查 Key、模型名或跨域（CORS）配置，也可直接使用本地规则润色。`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('模型未返回有效内容，请重试或改用本地规则润色。');
  }

  const cleanedJson = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleanedJson) as Partial<typeof payloadForModel>;

  const changes: PolishChange[] = [];
  const fieldNameMap: Record<'title' | 'challenge' | 'breakthrough' | 'outcome', string> = {
    title: '标题',
    challenge: '困境',
    breakthrough: '破局',
    outcome: '战果',
  };

  if (typeof parsed.headline === 'string' && parsed.headline.trim() && parsed.headline.trim() !== report.headline.trim()) {
    const after = parsed.headline.trim();
    changes.push({
      id: 'chg-byok-headline',
      target: { kind: 'headline' },
      fieldLabel: '年度一句话定调',
      before: report.headline,
      after,
      reason: '自定义模型润色',
      numberDiff: diffNumbers(report.headline, after),
    });
  }

  if (Array.isArray(parsed.achievements)) {
    report.achievements.forEach((orig, idx) => {
      const match = parsed.achievements?.find((p) => p.id === orig.id) ?? parsed.achievements?.[idx];
      if (!match) return;
      (['title', 'challenge', 'breakthrough', 'outcome'] as const).forEach((k) => {
        const val = match[k];
        if (typeof val === 'string' && val.trim() && val.trim() !== orig[k].trim()) {
          const after = val.trim();
          changes.push({
            id: `chg-byok-ach-${orig.id}-${k}`,
            target: { kind: 'achievement', itemId: orig.id, field: k },
            fieldLabel: `核心成果 0${idx + 1} · ${fieldNameMap[k]}`,
            before: orig[k],
            after,
            reason: '自定义模型润色',
            numberDiff: diffNumbers(orig[k], after),
          });
        }
      });
    });
  }

  if (Array.isArray(parsed.reflections)) {
    report.reflections.forEach((orig, idx) => {
      const match = parsed.reflections?.find((p) => p.id === orig.id) ?? parsed.reflections?.[idx];
      if (!match) return;
      (['issue', 'action'] as const).forEach((k) => {
        const val = match[k];
        if (typeof val === 'string' && val.trim() && val.trim() !== orig[k].trim()) {
          const after = val.trim();
          changes.push({
            id: `chg-byok-ref-${orig.id}-${k}`,
            target: { kind: 'reflection', itemId: orig.id, field: k },
            fieldLabel: `反思复盘 0${idx + 1} · ${k === 'issue' ? '问题' : '改进'}`,
            before: orig[k],
            after,
            reason: '自定义模型润色',
            numberDiff: diffNumbers(orig[k], after),
          });
        }
      });
    });
  }

  if (Array.isArray(parsed.plans)) {
    report.plans.forEach((orig, idx) => {
      const match = parsed.plans?.find((p) => p.id === orig.id) ?? parsed.plans?.[idx];
      if (!match) return;
      (['goal', 'target'] as const).forEach((k) => {
        const val = match[k];
        if (typeof val === 'string' && val.trim() && val.trim() !== orig[k].trim()) {
          const after = val.trim();
          changes.push({
            id: `chg-byok-plan-${orig.id}-${k}`,
            target: { kind: 'plan', itemId: orig.id, field: k },
            fieldLabel: `明年计划 ${orig.quarter || idx + 1} · ${k === 'goal' ? '目标' : '量化指标'}`,
            before: orig[k],
            after,
            reason: '自定义模型润色',
            numberDiff: diffNumbers(orig[k], after),
          });
        }
      });
    });
  }

  const allIds = new Set(changes.map((c) => c.id));
  return {
    updatedReport: applySelectedPolishChanges(report, changes, allIds),
    changes,
    engine: 'byok',
  };
}
