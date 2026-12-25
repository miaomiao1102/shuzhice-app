import type {
  AchievementItem,
  ChartDatum,
  MetricItem,
  PlanItem,
  ReflectionItem,
  ReviewReport,
  SlideModel,
  SlideQAItem,
  SlideWarning,
} from '../types/report';
import {
  suggestAchievementConclusionTitle,
  suggestPlanConclusionTitle,
  suggestReflectionConclusionTitle,
} from './conclusionTitles';
import { achievementHasData } from './reviewAudit';

export const SLIDE_LIMITS = {
  headlineMaxChars: 42,
  achievementBlockMaxChars: 85,
  achievementTotalMaxChars: 190,
  kpiCardsPerSlide: 4,
  reflectionItemsPerSlide: 3,
  reflectionSlideMaxChars: 220,
  planItemsPerSlide: 4,
  planSlideMaxChars: 220,
} as const;

export function countChars(text: string | undefined): number {
  if (!text) return 0;
  return text.replace(/\s+/g, '').length;
}

/**
 * Estimates spoken Chinese presentation duration in seconds (~216 chars/min = 3.6 chars/sec).
 */
export function estimateSpeechDurationSec(text: string): number {
  const chars = countChars(text);
  if (chars <= 0) return 15;
  return Math.max(15, Math.round(chars / 3.6));
}

export function formatDurationZh(seconds: number): string {
  if (seconds < 60) return `约 ${seconds} 秒`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `约 ${mins} 分钟` : `约 ${mins} 分 ${rem} 秒`;
}

/**
 * Composes the complete structured presenter notes written into exported .pptx slide notes.
 */
export function buildFullPptxNotes(slide: SlideModel): string {
  const durationText = formatDurationZh(slide.speakerMeta.estimatedSeconds);
  const lines: string[] = [
    `【预计讲述时长】${durationText}`,
    '',
    '【主讲词】',
    slide.speakerNotes.trim(),
  ];

  if (slide.speakerMeta.transition.trim()) {
    lines.push('', '【转场过渡句】', slide.speakerMeta.transition.trim());
  }

  if (slide.speakerMeta.qaList.length > 0) {
    lines.push('', '【预判提问与回答要点 Q&A】');
    slide.speakerMeta.qaList.forEach((qa, idx) => {
      lines.push(`Q${idx + 1}：${qa.question}`, `要点：${qa.answer}`);
    });
  }

  return lines.join('\n');
}

/**
 * Parse a Chinese/English numeric string like "1,480", "11.4%", "3.6倍" into a finite number.
 */
export function parseNumericValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[,，\s]/g, '');
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Split long Chinese prose cleanly at sentence boundaries without breaking mid-sentence if possible.
 */
export function splitTextByLimit(text: string, limit: number): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (countChars(trimmed) <= limit) return [trimmed];

  const segments = trimmed
    .split(/(?<=[。！？；\n])/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const seg of segments) {
    if (countChars(seg) > limit) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const subParts = seg.split(/(?<=[，、,])/).filter(Boolean);
      let subBuf = '';
      for (const part of subParts) {
        if (countChars(subBuf + part) > limit && subBuf) {
          chunks.push(subBuf.trim());
          subBuf = part;
        } else {
          subBuf += part;
        }
      }
      if (subBuf.trim()) {
        let rem = subBuf.trim();
        while (countChars(rem) > limit) {
          chunks.push(rem.slice(0, limit));
          rem = rem.slice(limit);
        }
        if (rem) chunks.push(rem);
      }
      continue;
    }

    if (current && countChars(current + seg) > limit) {
      chunks.push(current);
      current = seg;
    } else {
      current += seg;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function getNextYear(yearStr: string): string {
  const parsed = parseInt(yearStr, 10);
  if (Number.isFinite(parsed) && parsed > 1990 && parsed < 2100) {
    return String(parsed + 1);
  }
  return '新一年';
}

function buildSlideQA(slide: Pick<SlideModel, 'kind' | 'title' | 'achievement' | 'kpiCards' | 'chart' | 'reflection' | 'plan' | 'cover' | 'keynote' | 'closing'>, year: string, nextYear: string): SlideQAItem[] {
  if (slide.kind === 'cover') {
    return [
      {
        question: `今年最值得记住的一件事是什么？`,
        answer: `直接紧扣封面定调「${slide.cover?.headline || '核心业务突破'}」，用 20 秒讲清业务转向与最硬核的一组结果。`,
      },
      {
        question: '本次述职大概讲多久？重点在哪几部分？',
        answer: '整体控制在 8–10 分钟，重点讲清关键战役的破局方法、量化结果及明年落地节奏。',
      },
    ];
  }

  if (slide.kind === 'keynote') {
    return [
      {
        question: '为什么今年把精力优先投向这几条主线，而不是其他方向？',
        answer: '说明年初基于业务核心瓶颈（转化/留存/人效）做的 ROI 优先级排序，体现主动取舍而非被动接需求。',
      },
      {
        question: '这些方向与部门年度大目标的对应关系是什么？',
        answer: '点明每个子方向直接承接了部门哪项关键指标，并量化了个人主责贡献占比。',
      },
    ];
  }

  if (slide.kind === 'achievement' || slide.kind === 'achievement-cont') {
    const title = slide.achievement?.title || slide.title;
    const missingData = slide.achievement?.missingData;
    return [
      {
        question: `在「${title}」项目中，你个人最不可替代的贡献是什么？`,
        answer: '清晰区分“团队共创”与“个人主导”：强调你在方案定调、关键卡点拍板或跨团队机制推进中的核心角色。',
      },
      {
        question: missingData
          ? '这项成果的业务收益如何量化验证？'
          : '这组战果数据是短期脉冲，还是具备可持续复用的机制？',
        answer: missingData
          ? '建议现场补充至少 1 个真实可核验的前后对比数据（如耗时、转化或覆盖规模），避免只谈过程不谈结果。'
          : '说明已沉淀为标准化流程/工具或监控机制，并给出最近一个月的稳定表现作为佐证。',
      },
      {
        question: '推进过程中最大的阻力是什么？当时怎么破局的？',
        answer: '举一个具体的跨部门分歧或资源受限案例，展示你用小步灰度验证或数据共识推动落地的过程。',
      },
    ];
  }

  if (slide.kind === 'kpi-cards' || slide.kind === 'chart') {
    return [
      {
        question: '这些核心指标的统计口径和基线是怎么对齐的？',
        answer: '明确数据来源（财务/BI 看板/CRM）、统计时间区间，以及与去年同期或年初目标的一致口径。',
      },
      {
        question: '除了你的动作，大盘环境或其他团队贡献占了多少？',
        answer: '坦诚拆解外部大盘影响与自身策略的净增量（如灰度对照组、前后窗口对比），体现客观严谨。',
      },
      {
        question: '如果某项指标明年继续拉高，天花板和边际成本在哪里？',
        answer: '提前指出下一阶段的瓶颈点，并自然引出后面规划页的新增长杠杆。',
      },
    ];
  }

  if (slide.kind === 'reflection') {
    return [
      {
        question: '复盘出的这些问题，目前改进举措已经落地到哪一步了？',
        answer: '区分“已在 Q4 试运行并见效”和“纳入明年 Q1 制度”两类，用具体动作证明不是口头反思。',
      },
      {
        question: '如果时间回到年初，哪个决策你会最早调整？',
        answer: '聚焦最高成本的一次弯路，讲清判断依据的变化和现在建立的前置止损门槛。',
      },
    ];
  }

  if (slide.kind === 'plan') {
    return [
      {
        question: `${nextYear} 年这几个季度目标，哪一个风险最大？需要什么资源支持？`,
        answer: '直截了当点出最依赖跨部门排期或预算的关键节点，给出备选方案（Plan B）及期望上级协调的事项。',
      },
      {
        question: 'Q1 的第一个里程碑怎么确保开局即见效？',
        answer: '展示已经梳理好的首批抓手与 1 月份排期，体现目标不是空想而是可立即启动。',
      },
      {
        question: '这些目标的挑战度够吗？和今年基线相比增量来自哪里？',
        answer: '对照今年基线说明增长拆解逻辑（存量提效 vs 新增场景），展现既务实又有野心的思考。',
      },
    ];
  }

  return [
    {
      question: `回顾 ${year} 年，你对自己下一阶段的职级或能力成长有什么期待？`,
      answer: '围绕“从单点交付走向系统方法论与团队赋能”表达清晰诉求，并虚心听取评委反馈。',
    },
    {
      question: '对团队或部门明年协作机制有什么建议？',
      answer: '提 1 条建设性、可执行的小建议（如立项评审前置或数据看板打通），避免单纯抱怨。',
    },
  ];
}

function buildTransitionSentence(current: SlideModel, next: SlideModel | undefined): string {
  if (!next) {
    return '汇报至此全部结束，感谢大家耐心聆听，接下来请各位领导和评委提问指正。';
  }
  switch (next.kind) {
    case 'keynote':
      return '接下来，我先用一页概括全年的核心工作主线与整体布局。';
    case 'achievement':
    case 'achievement-cont':
      if (current.kind === 'achievement-cont' && next.kind === 'achievement-cont' && current.achievement?.indexLabel === next.achievement?.indexLabel) {
        return `讲完前半部分背景与破局，下一页我们直接看「${next.title}」最终落地的核心战果。`;
      }
      return `下面进入具体实战部分，我们看「${next.title}」是如何从困境走向突破的。`;
    case 'kpi-cards':
      return '说完具体的业务动作，接下来我用一页核心数字浓缩全年可验证的量化产出。';
    case 'chart':
      return '为了让涨幅与基线对比更直观，下一页通过可视化图表展示核心指标的达成幅度。';
    case 'reflection':
      return '成绩之外，更值得沉淀的是踩过的坑；接下来我坦诚复盘今年的不足与改进机制。';
    case 'plan':
      return `基于今年的实践与复盘，最后向大家汇报下一年度的分阶段规划与量化交付节点。`;
    case 'closing':
      return '以上就是我全年的工作复盘与明年规划，进入致谢页，欢迎大家批评指正。';
    default:
      return `接下来我们看下一页：${next.title}。`;
  }
}

function resolveSlideTitle(
  slideId: string,
  originalTitle: string,
  conclusionSuggestion: string | undefined,
  customTitles: Record<string, string>
): { title: string; usingConclusionTitle: boolean } {
  const custom = customTitles[slideId]?.trim();
  if (custom) {
    return { title: custom, usingConclusionTitle: true };
  }
  return {
    title: originalTitle,
    usingConclusionTitle: false,
  };
}

function buildAchievementSlides(
  item: AchievementItem,
  idx: number,
  slides: SlideModel[],
  warnings: SlideWarning[],
  customNotes: Record<string, string>,
  customTitles: Record<string, string>
) {
  const indexLabel = String(idx + 1).padStart(2, '0');
  const originalTitle = item.title.trim() || `核心成果 ${indexLabel}`;
  const challenge = item.challenge.trim();
  const breakthrough = item.breakthrough.trim();
  const outcome = item.outcome.trim();
  const missingData = !achievementHasData(item);
  const conclusionSuggestion = suggestAchievementConclusionTitle(item);

  const cLen = countChars(challenge);
  const bLen = countChars(breakthrough);
  const oLen = countChars(outcome);
  const totalLen = cLen + bLen + oLen;

  const isOverflow =
    totalLen > SLIDE_LIMITS.achievementTotalMaxChars ||
    cLen > SLIDE_LIMITS.achievementBlockMaxChars ||
    bLen > SLIDE_LIMITS.achievementBlockMaxChars ||
    oLen > SLIDE_LIMITS.achievementBlockMaxChars;

  if (!isOverflow) {
    const id = `ach-${item.id}-1`;
    const resolved = resolveSlideTitle(id, originalTitle, conclusionSuggestion, customTitles);
    const defaultNote =
      `这一页汇报第 ${idx + 1} 项核心成果「${resolved.title}」。` +
      (challenge ? `首先我们面临的业务困境是：${challenge}` : '') +
      (breakthrough ? ` 针对这一卡点，我采取的破局动作是：${breakthrough}` : '') +
      (outcome ? ` 最终取得的战果是：${outcome}` : '') +
      (missingData ? '（提示：本项暂缺量化数字，建议口头补充可核验的数据依据。）' : '');

    slides.push({
      id,
      kind: 'achievement',
      shortLabel: `成果 ${indexLabel}`,
      kicker: `核心成果 ${indexLabel}`,
      title: resolved.title,
      originalTitle,
      conclusionSuggestion,
      usingConclusionTitle: resolved.usingConclusionTitle,
      section: 'achievements',
      speakerNotes: customNotes[id] ?? defaultNote,
      speakerMeta: { transition: '', estimatedSeconds: 30, qaList: [] },
      achievement: {
        indexLabel,
        title: resolved.title,
        challenge: challenge || '待补充核心背景与业务卡点',
        breakthrough: breakthrough || '待补充关键破局策略与落地动作',
        outcome: outcome || '待补充可验证的最终业务战果',
        missingData,
      },
    });
    return;
  }

  // Overflow: split cleanly into 2+ focused slides (One Slide One Idea)
  const challengeChunks = splitTextByLimit(challenge || '待补充核心困境', 120);
  const breakthroughChunks = splitTextByLimit(breakthrough || '待补充破局动作', 120);
  const outcomeChunks = splitTextByLimit(outcome || '待补充最终战果', 140);

  const extraChunks: Array<{ heading: string; text: string }> = [];
  if (challengeChunks.length > 1) {
    challengeChunks.slice(1).forEach((t) => extraChunks.push({ heading: '困境背景补充', text: t }));
  }
  if (breakthroughChunks.length > 1) {
    breakthroughChunks.slice(1).forEach((t) => extraChunks.push({ heading: '破局举措深化', text: t }));
  }
  if (outcomeChunks.length > 1) {
    outcomeChunks.slice(1).forEach((t) => extraChunks.push({ heading: '战果数据延伸', text: t }));
  }

  const totalParts = 2 + extraChunks.length;
  const slide1Id = `ach-${item.id}-p1`;
  const slide2Id = `ach-${item.id}-p2`;

  const slide1Num = slides.length + 1;
  warnings.push({
    id: `warn-${item.id}`,
    slideId: slide1Id,
    slideNumber: slide1Num,
    section: 'achievements',
    sourceLabel: `核心成果 ${indexLabel} · ${originalTitle}`,
    reason: `正文共 ${totalLen} 字（单页上限 ${SLIDE_LIMITS.achievementTotalMaxChars} 字，单栏上限 ${SLIDE_LIMITS.achievementBlockMaxChars} 字），已按“一页一观点”自动拆分为 ${totalParts} 页。`,
    charCount: totalLen,
    limit: SLIDE_LIMITS.achievementTotalMaxChars,
  });

  const resolved1 = resolveSlideTitle(slide1Id, originalTitle, conclusionSuggestion, customTitles);
  const note1 = `由于「${resolved1.title}」内容信息密度较高，我拆分为 ${totalParts} 页呈现。本页先聚焦困境与破局：${challengeChunks[0]} 为此我们推进了关键破局：${breakthroughChunks[0]}`;
  slides.push({
    id: slide1Id,
    kind: 'achievement-cont',
    shortLabel: `成果 ${indexLabel} (1/${totalParts})`,
    kicker: `核心成果 ${indexLabel} · 困境与破局`,
    title: resolved1.title,
    originalTitle,
    conclusionSuggestion,
    usingConclusionTitle: resolved1.usingConclusionTitle,
    section: 'achievements',
    hasOverflowSplit: true,
    speakerNotes: customNotes[slide1Id] ?? note1,
    speakerMeta: { transition: '', estimatedSeconds: 30, qaList: [] },
    achievement: {
      indexLabel,
      title: resolved1.title,
      partLabel: `1/${totalParts}`,
      challenge: challengeChunks[0],
      breakthrough: breakthroughChunks[0],
      missingData,
    },
  });

  const resolved2 = resolveSlideTitle(slide2Id, originalTitle, conclusionSuggestion, customTitles);
  const note2 = `承接上一页的破局动作，这一页重点展示「${resolved2.title}」最终落地的核心战果：${outcomeChunks[0]}`;
  slides.push({
    id: slide2Id,
    kind: 'achievement-cont',
    shortLabel: `成果 ${indexLabel} (2/${totalParts})`,
    kicker: `核心成果 ${indexLabel} · 核心战果`,
    title: resolved2.title,
    originalTitle,
    conclusionSuggestion,
    usingConclusionTitle: resolved2.usingConclusionTitle,
    section: 'achievements',
    hasOverflowSplit: true,
    speakerNotes: customNotes[slide2Id] ?? note2,
    speakerMeta: { transition: '', estimatedSeconds: 30, qaList: [] },
    achievement: {
      indexLabel,
      title: resolved2.title,
      partLabel: `2/${totalParts}`,
      outcome: outcomeChunks[0],
      missingData,
    },
  });

  extraChunks.forEach((extra, eIdx) => {
    const extraId = `ach-${item.id}-p${eIdx + 3}`;
    slides.push({
      id: extraId,
      kind: 'achievement-cont',
      shortLabel: `成果 ${indexLabel} (${eIdx + 3}/${totalParts})`,
      kicker: `核心成果 ${indexLabel} · ${extra.heading}`,
      title: originalTitle,
      originalTitle,
      section: 'achievements',
      hasOverflowSplit: true,
      speakerNotes: customNotes[extraId] ?? `补充说明「${originalTitle}」的${extra.heading}：${extra.text}`,
      speakerMeta: { transition: '', estimatedSeconds: 25, qaList: [] },
      achievement: {
        indexLabel,
        title: originalTitle,
        partLabel: `${eIdx + 3}/${totalParts}`,
        extraTitle: extra.heading,
        extraBody: extra.text,
        missingData,
      },
    });
  });
}

function chunkMetrics(items: MetricItem[]): MetricItem[][] {
  const chunks: MetricItem[][] = [];
  for (let i = 0; i < items.length; i += SLIDE_LIMITS.kpiCardsPerSlide) {
    chunks.push(items.slice(i, i + SLIDE_LIMITS.kpiCardsPerSlide));
  }
  return chunks;
}

function packReflections(items: ReflectionItem[]): { pages: ReflectionItem[][]; overflowed: boolean; totalChars: number } {
  const pages: ReflectionItem[][] = [];
  let current: ReflectionItem[] = [];
  let currentChars = 0;
  let totalChars = 0;

  for (const item of items) {
    const itemChars = countChars(item.issue) + countChars(item.action);
    totalChars += itemChars;

    if (itemChars > SLIDE_LIMITS.reflectionSlideMaxChars) {
      if (current.length > 0) {
        pages.push(current);
        current = [];
        currentChars = 0;
      }
      const actionChunks = splitTextByLimit(item.action, 95);
      const issueChunks = splitTextByLimit(item.issue, 85);
      pages.push([
        {
          id: `${item.id}-a`,
          issue: issueChunks[0] || item.issue,
          action: actionChunks[0] || item.action,
        },
      ]);
      const remainIssue = issueChunks.slice(1).join('');
      const remainAction = actionChunks.slice(1).join('');
      if (remainIssue || remainAction) {
        pages.push([
          {
            id: `${item.id}-b`,
            issue: remainIssue || `（续）${item.issue.slice(0, 26)}…`,
            action: remainAction || '持续推进落地复盘机制',
          },
        ]);
      }
      continue;
    }

    if (
      current.length >= SLIDE_LIMITS.reflectionItemsPerSlide ||
      (current.length > 0 && currentChars + itemChars > SLIDE_LIMITS.reflectionSlideMaxChars)
    ) {
      pages.push(current);
      current = [item];
      currentChars = itemChars;
    } else {
      current.push(item);
      currentChars += itemChars;
    }
  }

  if (current.length > 0) pages.push(current);
  return { pages, overflowed: pages.length > 1, totalChars };
}

function packPlans(items: PlanItem[]): { pages: PlanItem[][]; overflowed: boolean; totalChars: number } {
  const pages: PlanItem[][] = [];
  let current: PlanItem[] = [];
  let currentChars = 0;
  let totalChars = 0;

  for (const item of items) {
    const itemChars = countChars(item.quarter) + countChars(item.goal) + countChars(item.target);
    totalChars += itemChars;

    if (
      current.length >= SLIDE_LIMITS.planItemsPerSlide ||
      (current.length > 0 && currentChars + itemChars > SLIDE_LIMITS.planSlideMaxChars)
    ) {
      pages.push(current);
      current = [item];
      currentChars = itemChars;
    } else {
      current.push(item);
      currentChars += itemChars;
    }
  }

  if (current.length > 0) pages.push(current);
  return { pages, overflowed: pages.length > 1, totalChars };
}

export interface GeneratedDeck {
  slides: SlideModel[];
  warnings: SlideWarning[];
}

export function generateDeck(report: ReviewReport): GeneratedDeck {
  const slides: SlideModel[] = [];
  const warnings: SlideWarning[] = [];
  const customNotes = report.customNotes ?? {};
  const customTitles = report.customTitles ?? {};

  const year = report.year.trim() || String(new Date().getFullYear());
  const nextYear = getNextYear(year);
  const name = report.name.trim() || '述职人';
  const department = report.department.trim() || '所属部门';
  const role = report.role.trim() || '岗位职责';
  const headline = report.headline.trim() || '围绕核心业务目标持续突破，夯实长期增长能力';

  // 1. Cover Slide
  const coverId = 'slide-cover';
  const coverNote = `各位领导、同事大家好，我是来自${department}的${name}，目前担任${role}。今天向大家汇报我的 ${year} 年度工作述职。我今年工作的核心主线是：${headline}。`;
  slides.push({
    id: coverId,
    kind: 'cover',
    shortLabel: '封面',
    kicker: `${year} 年度述职报告`,
    title: `${year} 年度工作述职`,
    originalTitle: `${year} 年度工作述职`,
    subtitle: headline,
    section: 'profile',
    speakerNotes: customNotes[coverId] ?? coverNote,
    speakerMeta: { transition: '', estimatedSeconds: 20, qaList: [] },
    cover: {
      name,
      department,
      role,
      year,
      headline,
      isDemo: report.isDemo,
    },
  });

  const headlineLen = countChars(report.headline);
  if (headlineLen > SLIDE_LIMITS.headlineMaxChars) {
    warnings.push({
      id: 'warn-headline',
      slideId: 'slide-keynote',
      slideNumber: 2,
      section: 'profile',
      sourceLabel: '年度一句话定调',
      reason: `当前定调 ${headlineLen} 字，建议精简至 ${SLIDE_LIMITS.headlineMaxChars} 字以内，确保开场金句一眼可读。`,
      charCount: headlineLen,
      limit: SLIDE_LIMITS.headlineMaxChars,
    });
  }

  // 2. Keynote Slide
  const validAchievements = report.achievements.filter(
    (a) => a.title.trim() || a.challenge.trim() || a.breakthrough.trim() || a.outcome.trim()
  );
  const summaryPoints =
    validAchievements.length > 0
      ? validAchievements.slice(0, 4).map((a, idx) => a.title.trim() || `核心战役 0${idx + 1}`)
      : ['核心业务攻坚与交付', '关键数据指标突破', '团队协同与复盘沉淀'];

  const keynoteId = 'slide-keynote';
  const keynoteNote = `回顾 ${year} 年，我用一句话总结全年的工作重心：${headline}。接下来我将围绕${summaryPoints.join('、')}这几个关键方向，用真实数据和复盘向大家展开汇报。`;
  slides.push({
    id: keynoteId,
    kind: 'keynote',
    shortLabel: '年度定调',
    kicker: '01 · 年度定调',
    title: '年度核心主线',
    originalTitle: '年度核心主线',
    section: 'profile',
    speakerNotes: customNotes[keynoteId] ?? keynoteNote,
    speakerMeta: { transition: '', estimatedSeconds: 25, qaList: [] },
    keynote: {
      headline,
      summaryPoints,
      year,
    },
  });

  // 3. Achievement Slides
  if (validAchievements.length > 0) {
    validAchievements.forEach((item, idx) => {
      buildAchievementSlides(item, idx, slides, warnings, customNotes, customTitles);
    });
  } else {
    const emptyAchId = 'ach-placeholder';
    slides.push({
      id: emptyAchId,
      kind: 'achievement',
      shortLabel: '核心成果 01',
      kicker: '核心成果 01',
      title: '填写你的第一个关键战役',
      originalTitle: '填写你的第一个关键战役',
      section: 'achievements',
      speakerNotes: customNotes[emptyAchId] ?? '请在左侧“核心成果”栏目中按“困境—破局—战果”结构填写你的年度关键成果。',
      speakerMeta: { transition: '', estimatedSeconds: 20, qaList: [] },
      achievement: {
        indexLabel: '01',
        title: '填写你的第一个关键战役',
        challenge: '描述年初或项目启动时面临的真实瓶颈、指标卡点或资源限制。',
        breakthrough: '说明你采取的关键策略、机制创新或跨团队协同解法。',
        outcome: '呈现可量化、可归因的业务结果与长期沉淀价值。',
        missingData: true,
      },
    });
  }

  // 4. Data Highlights: Big Number Cards + Chart Slide
  const validMetrics = report.metrics.filter((m) => m.label.trim() || m.value.trim());
  if (validMetrics.length > 0) {
    const metricPages = chunkMetrics(validMetrics);
    if (metricPages.length > 1) {
      warnings.push({
        id: 'warn-metrics-split',
        slideId: 'kpi-cards-1',
        slideNumber: slides.length + 1,
        section: 'metrics',
        sourceLabel: '数据亮点卡片',
        reason: `共填写 ${validMetrics.length} 项核心指标（单页上限 ${SLIDE_LIMITS.kpiCardsPerSlide} 张大数字卡片），已自动拆分为 ${metricPages.length} 页呈现。`,
        charCount: validMetrics.length,
        limit: SLIDE_LIMITS.kpiCardsPerSlide,
      });
    }

    metricPages.forEach((pageItems, pIdx) => {
      const id = `kpi-cards-${pIdx + 1}`;
      const partLabel = metricPages.length > 1 ? `${pIdx + 1}/${metricPages.length}` : undefined;
      const metricsReadout = pageItems
        .map((m) => `${m.label || '指标'}达到 ${m.value || '-'}${m.unit || ''}${m.comparison ? `（${m.comparison}）` : ''}`)
        .join('；');
      const note = `这一页浓缩了本年度最关键的量化结果：${metricsReadout}。每一个数字背后都对应着前面汇报的核心破局动作。`;

      slides.push({
        id,
        kind: 'kpi-cards',
        shortLabel: partLabel ? `数据卡片 (${partLabel})` : '数据卡片',
        kicker: partLabel ? `数据亮点 · 核心指标 (${partLabel})` : '数据亮点 · 核心指标',
        title: '年度关键量化成果',
        originalTitle: '年度关键量化成果',
        section: 'metrics',
        hasOverflowSplit: metricPages.length > 1,
        speakerNotes: customNotes[id] ?? note,
        speakerMeta: { transition: '', estimatedSeconds: 30, qaList: [] },
        kpiCards: {
          partLabel,
          items: pageItems,
        },
      });
    });

    const rawChartEntries = validMetrics
      .map((m) => {
        const val = parseNumericValue(m.value);
        if (val === null) return null;
        const base = parseNumericValue(m.baseline);
        const unit = m.unit.trim();
        return {
          label: m.label.trim() || '指标',
          value: val,
          displayValue: `${m.value.trim()}${unit}`,
          unit,
          baseline: base !== null ? base : undefined,
          baselineDisplay: base !== null ? `${m.baseline?.trim()}${unit}` : undefined,
          comparison: m.comparison.trim(),
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .slice(0, 6);

    if (rawChartEntries.length > 0) {
      const hasBaseline = rawChartEntries.some((d) => d.baseline !== undefined);
      const uniqueUnits = new Set(rawChartEntries.map((d) => d.unit || ''));
      const positiveVals = rawChartEntries.map((d) => Math.abs(d.value)).filter((v) => v > 0);
      const maxRaw = positiveVals.length > 0 ? Math.max(...positiveVals) : 1;
      const minRaw = positiveVals.length > 0 ? Math.min(...positiveVals) : 1;
      const hasMixedScale = (uniqueUnits.size > 1 || maxRaw / minRaw >= 6) && rawChartEntries.length > 1;
      const allHavePositiveBaseline =
        hasBaseline && rawChartEntries.every((d) => d.baseline !== undefined && d.baseline > 0);

      let isNormalized = false;
      let scaleNote: string | undefined;

      const chartData: ChartDatum[] = rawChartEntries.map((d) => {
        if (hasMixedScale && allHavePositiveBaseline && d.baseline) {
          isNormalized = true;
          return {
            ...d,
            plotBaseline: 100,
            plotValue: Math.round((d.value / d.baseline) * 100),
          };
        }
        if (hasMixedScale) {
          isNormalized = true;
          const itemMax = Math.max(Math.abs(d.value), Math.abs(d.baseline ?? 0), 1);
          return {
            ...d,
            plotValue: Math.round((d.value / itemMax) * 100),
            plotBaseline: d.baseline !== undefined ? Math.round((d.baseline / itemMax) * 100) : undefined,
          };
        }
        return {
          ...d,
          plotValue: d.value,
          plotBaseline: d.baseline,
        };
      });

      if (isNormalized) {
        scaleNote = allHavePositiveBaseline
          ? '多量纲指标已按基准=100 换算指数对比，标签为真实数值'
          : '多量纲指标已按单项比例自适应归一化展示，标签为真实数值';
      }

      const chartId = 'slide-chart';
      const chartTypeLabel = report.chartKind === 'column' ? '柱状图' : '条形图';
      const chartTitle = report.chartTitle.trim() || '核心业务指标年度对比';
      const chartNote = `通过这张${chartTypeLabel}可以直观看到各项核心指标的达成幅度：${chartData
        .map((d) => `${d.label} ${d.displayValue}${d.comparison ? `，${d.comparison}` : ''}`)
        .join('；')}。`;

      slides.push({
        id: chartId,
        kind: 'chart',
        shortLabel: `数据${chartTypeLabel}`,
        kicker: `数据可视化 · ${chartTypeLabel}`,
        title: chartTitle,
        originalTitle: chartTitle,
        section: 'metrics',
        speakerNotes: customNotes[chartId] ?? chartNote,
        speakerMeta: { transition: '', estimatedSeconds: 30, qaList: [] },
        chart: {
          chartKind: report.chartKind,
          chartTitle,
          hasBaseline,
          isNormalized,
          scaleNote,
          data: chartData,
        },
      });
    }
  }

  // 5. Reflection Slides
  const validReflections = report.reflections.filter((r) => r.issue.trim() || r.action.trim());
  if (validReflections.length > 0) {
    const { pages, overflowed, totalChars } = packReflections(validReflections);
    if (overflowed) {
      warnings.push({
        id: 'warn-reflection-split',
        slideId: 'reflection-1',
        slideNumber: slides.length + 1,
        section: 'reflection',
        sourceLabel: '反思复盘',
        reason: `复盘内容共 ${totalChars} 字（单页上限 ${SLIDE_LIMITS.reflectionSlideMaxChars} 字或 ${SLIDE_LIMITS.reflectionItemsPerSlide} 条），已自动拆分为 ${pages.length} 页。`,
        charCount: totalChars,
        limit: SLIDE_LIMITS.reflectionSlideMaxChars,
      });
    }

    pages.forEach((pageItems, pIdx) => {
      const id = `reflection-${pIdx + 1}`;
      const partLabel = pages.length > 1 ? `${pIdx + 1}/${pages.length}` : undefined;
      const originalTitle = '不足洞察与改进机制';
      const conclusionSuggestion = suggestReflectionConclusionTitle(pageItems);
      const resolved = resolveSlideTitle(id, originalTitle, conclusionSuggestion, customTitles);
      const summary = pageItems
        .map((r, i) => `第${i + 1}点，面对「${r.issue}」，我的改进方案是：${r.action}`)
        .join(' ');
      slides.push({
        id,
        kind: 'reflection',
        shortLabel: partLabel ? `反思复盘 (${partLabel})` : '反思复盘',
        kicker: partLabel ? `反思复盘 (${partLabel})` : '反思复盘',
        title: resolved.title,
        originalTitle,
        conclusionSuggestion,
        usingConclusionTitle: resolved.usingConclusionTitle,
        section: 'reflection',
        hasOverflowSplit: overflowed,
        speakerNotes: customNotes[id] ?? `坦诚复盘今年的短板与成长空间。${summary}`,
        speakerMeta: { transition: '', estimatedSeconds: 35, qaList: [] },
        reflection: {
          partLabel,
          items: pageItems,
        },
      });
    });
  }

  // 6. Next Year Plan Slides
  const validPlans = report.plans.filter((p) => p.goal.trim() || p.target.trim());
  if (validPlans.length > 0) {
    const { pages, overflowed, totalChars } = packPlans(validPlans);
    if (overflowed) {
      warnings.push({
        id: 'warn-plan-split',
        slideId: 'plan-1',
        slideNumber: slides.length + 1,
        section: 'reflection',
        sourceLabel: `${nextYear} 年度计划`,
        reason: `明年计划共 ${totalChars} 字（单页上限 ${SLIDE_LIMITS.planSlideMaxChars} 字或 ${SLIDE_LIMITS.planItemsPerSlide} 个节点），已自动拆分为 ${pages.length} 页。`,
        charCount: totalChars,
        limit: SLIDE_LIMITS.planSlideMaxChars,
      });
    }

    pages.forEach((pageItems, pIdx) => {
      const id = `plan-${pIdx + 1}`;
      const partLabel = pages.length > 1 ? `${pIdx + 1}/${pages.length}` : undefined;
      const originalTitle = `${nextYear} 年关键目标与量化节点`;
      const conclusionSuggestion = suggestPlanConclusionTitle(pageItems, nextYear);
      const resolved = resolveSlideTitle(id, originalTitle, conclusionSuggestion, customTitles);
      const planReadout = pageItems
        .map((p) => `${p.quarter || '阶段'}重点推进「${p.goal}」，量化目标是${p.target}`)
        .join('；');
      slides.push({
        id,
        kind: 'plan',
        shortLabel: partLabel ? `${nextYear} 规划 (${partLabel})` : `${nextYear} 规划`,
        kicker: partLabel ? `${nextYear} 规划路线 (${partLabel})` : `${nextYear} 规划路线`,
        title: resolved.title,
        originalTitle,
        conclusionSuggestion,
        usingConclusionTitle: resolved.usingConclusionTitle,
        section: 'reflection',
        hasOverflowSplit: overflowed,
        speakerNotes: customNotes[id] ?? `展望 ${nextYear} 年，我已将全年目标拆解为清晰的季度量化节点：${planReadout}。`,
        speakerMeta: { transition: '', estimatedSeconds: 35, qaList: [] },
        plan: {
          partLabel,
          items: pageItems,
        },
      });
    });
  }

  // 7. Closing Slide
  const closingId = 'slide-closing';
  const closingNote = `以上是我 ${year} 年度的全部述职汇报，感谢各位领导和伙伴一年来的支持与指导，欢迎批评指正，也期待在 ${nextYear} 年共同创造更大价值。谢谢大家！`;
  slides.push({
    id: closingId,
    kind: 'closing',
    shortLabel: '致谢',
    kicker: '感谢聆听 · 敬请指正',
    title: '谢谢各位',
    originalTitle: '谢谢各位',
    section: 'profile',
    speakerNotes: customNotes[closingId] ?? closingNote,
    speakerMeta: { transition: '', estimatedSeconds: 18, qaList: [] },
    closing: {
      name,
      department,
      role,
      year,
      nextYear,
    },
  });

  // Final pass: attach contextual transition sentences, accurate speech durations, and 2-3 tailored Q&As
  for (let i = 0; i < slides.length; i++) {
    const current = slides[i];
    const next = slides[i + 1];
    const transition = buildTransitionSentence(current, next);
    const estimatedSeconds = estimateSpeechDurationSec(`${current.speakerNotes} ${transition}`);
    const qaList = buildSlideQA(current, year, nextYear);
    current.speakerMeta = {
      transition,
      estimatedSeconds,
      qaList,
    };
  }

  return { slides, warnings };
}
