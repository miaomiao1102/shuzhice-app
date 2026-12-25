import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoReport } from './demoData';
import { polishReportLocal, polishTextLocal } from './localPolish';
import { countChars } from './slideEngine';

test('polishTextLocal removes spoken fillers and upgrades business verbs while preserving numbers and commas', () => {
  const input = '其实我觉得上半年我们做完了核心改版，然后就是把转化率提高了 35%，新增签约 1,480 万，还不错。';
  const { text, reasons } = polishTextLocal(input);

  assert.ok(!text.includes('其实'), 'Should strip filler 其实');
  assert.ok(!text.includes('我觉得'), 'Should strip filler 我觉得');
  assert.ok(text.includes('35%'), 'Must preserve quantitative number');
  assert.ok(text.includes('1,480'), 'Must preserve numeric thousands comma in 1,480');
  assert.ok(text.includes('高质量交付') || text.includes('拉升'), 'Should upgrade weak verbs');
  assert.ok(reasons.length > 0);
});

test('polishTextLocal condenses overlong copy cleanly within requested char limit', () => {
  const longCopy =
    '上半年我们面临获客成本大幅上涨的严峻挑战，注册后流失率持续走高。我们搭建了全新的用户分层触达体系与自动路由机制，大幅压缩响应时长。最终付费转化率提升至11.4%，季度新增签约额1480万元。';
  const { text } = polishTextLocal(longCopy, 55);
  assert.ok(countChars(text) <= 56, `Expected condensed text <= 56 chars, got ${countChars(text)}: ${text}`);
});

test('polishReportLocal detects and reports structured changes across report fields', () => {
  const report = createDemoReport();
  report.headline = '其实我觉得今年做了很多改版，然后把留存提高了很多';
  const res = polishReportLocal(report, false);

  assert.equal(res.engine, 'local');
  assert.ok(res.changes.length >= 1);
  assert.notEqual(res.updatedReport.headline, report.headline);
});
