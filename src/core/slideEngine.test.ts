import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoReport } from './demoData';
import { countChars, generateDeck, parseNumericValue, splitTextByLimit } from './slideEngine';

test('parseNumericValue extracts clean numbers from Chinese metric formats', () => {
  assert.equal(parseNumericValue('11.4'), 11.4);
  assert.equal(parseNumericValue('1,480万'), 1480);
  assert.equal(parseNumericValue('68%'), 68);
  assert.equal(parseNumericValue('同比 +32.5%'), 32.5);
  assert.equal(parseNumericValue('无数据'), null);
});

test('generateDeck builds complete slides for demo report including KPI cards, chart, and speaker notes', () => {
  const report = createDemoReport();
  const { slides, warnings } = generateDeck(report);

  assert.ok(slides.length >= 8, `Expected at least 8 slides, got ${slides.length}`);
  assert.equal(slides[0].kind, 'cover');
  assert.equal(slides[1].kind, 'keynote');
  assert.ok(slides.some((s) => s.kind === 'kpi-cards'), 'Should generate KPI big number cards slide');
  assert.ok(slides.some((s) => s.kind === 'chart'), 'Should generate chart slide');
  assert.ok(slides.some((s) => s.kind === 'reflection'), 'Should generate reflection slide');
  assert.ok(slides.some((s) => s.kind === 'plan'), 'Should generate next-year plan slide');
  assert.equal(slides[slides.length - 1].kind, 'closing');

  // Every slide must carry non-empty Chinese speaker notes and clean shortLabel
  for (const slide of slides) {
    assert.ok(slide.speakerNotes.trim().length > 10, `Slide ${slide.id} missing speaker notes`);
    assert.ok(slide.shortLabel.trim().length >= 2, `Slide ${slide.id} missing clean shortLabel`);
    assert.notEqual(slide.shortLabel, '01');
  }

  const chartSlide = slides.find((s) => s.kind === 'chart');
  assert.ok(chartSlide?.chart, 'Chart slide should exist');
  assert.equal(chartSlide.chart.isNormalized, true, 'Mixed-unit demo metrics should normalize cleanly');
  assert.equal(chartSlide.chart.data[0].plotBaseline, 100);
  assert.ok(chartSlide.chart.data[0].plotValue > 100);

  // Demo data should be tuned to have zero overflow warnings by default
  assert.equal(warnings.length, 0, `Expected 0 warnings on clean demo data, got ${warnings.length}`);
});

test('generateDeck auto-splits overly long achievement and emits overflow warning', () => {
  const report = createDemoReport();
  report.achievements[0].challenge =
    '上半年核心获客渠道成本飙升超过百分之四十，同时新用户注册后前三天激活率持续下滑，导致漏斗底部有效商机严重不足，区域销售团队反馈跟进转化效率低下，且缺乏统一数据看板支撑决策。';
  report.achievements[0].breakthrough =
    '联合算法与前端团队重构全链路新客激活流程，建立实时意图识别模型与分级触达策略，同步优化首屏交互体验并推动销售线索分配规则全面升级落地。';

  const { slides, warnings } = generateDeck(report);
  const splitSlides = slides.filter((s) => s.id.startsWith(`ach-${report.achievements[0].id}-p`));
  assert.ok(splitSlides.length >= 2, `Expected achievement to auto-split into >= 2 slides, got ${splitSlides.length}`);
  assert.ok(
    warnings.some((w) => w.section === 'achievements'),
    'Expected an overflow warning for achievements'
  );
});

test('generateDeck auto-splits more than 4 KPI metrics into multiple KPI slides', () => {
  const report = createDemoReport();
  report.metrics.push({
    id: 'met-5',
    label: '客户满意度 NPS',
    value: '74',
    unit: '分',
    comparison: '同比 +11分',
    baseline: '63',
  });

  const { slides, warnings } = generateDeck(report);
  const kpiSlides = slides.filter((s) => s.kind === 'kpi-cards');
  assert.equal(kpiSlides.length, 2);
  assert.ok(warnings.some((w) => w.section === 'metrics'));
});

test('splitTextByLimit respects Chinese sentence boundaries and char limits', () => {
  const longText =
    '第一句话说明背景痛点与核心问题所在。第二句话说明我们采取的破局举措和跨团队联动。第三句话总结最终达成的显著量化业务成果。';
  const chunks = splitTextByLimit(longText, 30);
  assert.ok(chunks.length >= 2);
  for (const c of chunks) {
    assert.ok(countChars(c) <= 30, `Chunk exceeded limit: ${c}`);
  }
});
