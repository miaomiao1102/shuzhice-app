import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoReport, createEmptyReport } from './demoData';
import {
  achievementHasData,
  auditReportForExport,
  diffNumbers,
  extractNumbers,
} from './reviewAudit';
import {
  suggestAchievementConclusionTitle,
  suggestPlanConclusionTitle,
  suggestReflectionConclusionTitle,
} from './conclusionTitles';
import { applySelectedPolishChanges, polishReportLocal, type PolishChange } from './localPolish';
import { buildFullPptxNotes, estimateSpeechDurationSec, generateDeck } from './slideEngine';

test('auditReportForExport flags missing profile, missing achievement digits, missing metric values, and weak plans', () => {
  const empty = createEmptyReport();
  empty.achievements[0] = {
    id: 'a1',
    title: '优化产品体验',
    challenge: '之前用户反馈界面卡顿',
    breakthrough: '重构了前端渲染管线',
    outcome: '体验变得流畅很多',
  };
  empty.metrics[0] = {
    id: 'm1',
    label: '付费转化率',
    value: '',
    unit: '%',
    comparison: '',
    baseline: '',
  };
  empty.plans[0] = {
    id: 'p1',
    quarter: '',
    goal: '继续做好增长',
    target: '提升团队影响力',
  };

  const items = auditReportForExport(empty);
  const byId = new Map(items.map((i) => [i.id, i]));

  assert.equal(byId.get('check-profile')?.status, 'warn');
  assert.equal(byId.get('check-achievements-data')?.status, 'warn');
  assert.equal(byId.get('check-metrics')?.status, 'warn');
  assert.equal(byId.get('check-plans')?.status, 'warn');
});

test('auditReportForExport passes all core checks on complete non-demo report', () => {
  const report = createDemoReport();
  report.isDemo = false;

  const items = auditReportForExport(report);
  assert.equal(items.length, 4);
  for (const item of items) {
    assert.equal(item.status, 'pass', `Expected ${item.id} to pass, got: ${item.detail}`);
  }
});

test('achievementHasData detects presence or absence of numbers accurately', () => {
  assert.equal(
    achievementHasData({
      id: 'a1',
      title: '提升 50%（仅标题含数字不算正文证据）',
      challenge: '链路复杂',
      breakthrough: '简化流程',
      outcome: '客户反馈更好',
    }),
    false
  );
  assert.equal(
    achievementHasData({
      id: 'a2',
      title: '链路提效',
      challenge: '流程耗时长',
      breakthrough: '引入自动化审批',
      outcome: '平均审批耗时压缩 42%',
    }),
    true
  );
});

test('diffNumbers detects changed, added, and removed numbers while keeping formatted thousands identical', () => {
  const unchanged = diffNumbers('年度净增 1,480 万，转化率达 11.4%', '实现年度净增 1480 万，付费转化率 11.4%');
  assert.equal(unchanged.hasNumberDiff, false);

  const changed = diffNumbers('转化率由 6.2% 提升至 11.4%', '转化率由 6.2% 提升至 15.0%');
  assert.equal(changed.hasNumberDiff, true);
  assert.deepEqual(changed.changed, [{ from: '11.4%', to: '15.0%' }]);

  const addedAndRemoved = diffNumbers('压降成本 36%，节省人力', '实现增收 200万，节省人力');
  assert.equal(addedAndRemoved.hasNumberDiff, true);
  assert.equal(addedAndRemoved.changed.length, 1);

  const onlyRemoved = diffNumbers('响应耗时降低 45%，覆盖 120 家客户', '响应耗时显著降低，覆盖 120 家客户');
  assert.equal(onlyRemoved.hasNumberDiff, true);
  assert.deepEqual(onlyRemoved.removed, ['45%']);
  assert.deepEqual(onlyRemoved.added, []);
});

test('applySelectedPolishChanges writes ONLY confirmed changes and never mutates unconfirmed items', () => {
  const report = createDemoReport();
  report.headline = '其实我觉得今年做了很多关键动作，推动增长 20%';
  report.achievements[0].outcome = '其实我们搞定了漏斗，转化率达到 11.4%';

  const fakeRiskyChange: PolishChange = {
    id: 'chg-risky',
    target: { kind: 'achievement', itemId: report.achievements[0].id, field: 'outcome' },
    fieldLabel: '核心成果 01 · 战果',
    before: report.achievements[0].outcome,
    after: '攻克漏斗重构，转化率达到 28.0%',
    reason: '模拟数字变动',
    numberDiff: diffNumbers(report.achievements[0].outcome, '攻克漏斗重构，转化率达到 28.0%'),
  };
  assert.equal(fakeRiskyChange.numberDiff.hasNumberDiff, true);

  const localRes = polishReportLocal(report, false);
  const headlineChange = localRes.changes.find((c) => c.target.kind === 'headline');
  assert.ok(headlineChange, 'Expected headline local polish change');

  // Confirm ONLY the safe headline change, leave risky numeric change unconfirmed
  const confirmed = new Set<string>([headlineChange.id]);
  const applied = applySelectedPolishChanges(report, [headlineChange, fakeRiskyChange], confirmed);

  assert.equal(applied.headline, headlineChange.after);
  assert.equal(applied.achievements[0].outcome, report.achievements[0].outcome);
});

test('offline conclusion title suggestions work without API key and never invent numbers', () => {
  const noNumAch = {
    id: 'a-nonum',
    title: '重构协作机制',
    challenge: '跨部门沟通成本高',
    breakthrough: '搭建统一需求评审规范',
    outcome: '需求返工明显减少，交付节奏更稳健',
  };
  const titleNoNum = suggestAchievementConclusionTitle(noNumAch);
  assert.ok(titleNoNum.length > 0 && titleNoNum.length <= 28);
  assert.equal(extractNumbers(titleNoNum).length, 0, 'Must not fabricate numbers in conclusion title');

  const demo = createDemoReport();
  const achTitle = suggestAchievementConclusionTitle(demo.achievements[0]);
  assert.ok(achTitle.length > 0 && achTitle.length <= 28);
  assert.ok(extractNumbers(achTitle).length > 0);

  const refTitle = suggestReflectionConclusionTitle(demo.reflections);
  assert.ok(refTitle.length > 0 && refTitle.length <= 28);

  const planTitle = suggestPlanConclusionTitle(demo.plans, '2027');
  assert.ok(planTitle.includes('2027'));
  assert.ok(planTitle.length <= 28);
});

test('enhanced speaker notes include duration, transition sentence, and 2-3 Q&As for every slide', () => {
  const report = createDemoReport();
  const deck = generateDeck(report);

  for (const slide of deck.slides) {
    assert.ok(slide.speakerMeta.estimatedSeconds >= 15);
    assert.ok(slide.speakerMeta.transition.trim().length > 8);
    assert.ok(
      slide.speakerMeta.qaList.length >= 2 && slide.speakerMeta.qaList.length <= 3,
      `Slide ${slide.id} should have 2-3 Q&As, got ${slide.speakerMeta.qaList.length}`
    );

    const fullNotes = buildFullPptxNotes(slide);
    assert.ok(fullNotes.includes('【预计讲述时长】'));
    assert.ok(fullNotes.includes('【转场过渡句】'));
    assert.ok(fullNotes.includes('【预判提问与回答要点 Q&A】'));
  }

  // Test adopting conclusion title via report.customTitles
  const achSlide = deck.slides.find((s) => s.kind === 'achievement');
  assert.ok(achSlide && achSlide.conclusionSuggestion);
  report.customTitles = {
    ...(report.customTitles ?? {}),
    [achSlide.id]: achSlide.conclusionSuggestion,
  };
  const updatedDeck = generateDeck(report);
  const updatedAch = updatedDeck.slides.find((s) => s.id === achSlide.id);
  assert.equal(updatedAch?.title, achSlide.conclusionSuggestion);
  assert.equal(updatedAch?.usingConclusionTitle, true);
  assert.ok(estimateSpeechDurationSec('这是一段约三十六个字的测试述职讲稿内容用于验证时长估算逻辑准确') >= 15);
});
