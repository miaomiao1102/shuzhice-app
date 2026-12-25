import PptxGenJS from 'pptxgenjs';
import type { ReviewReport, SlideModel, ThemeSpec } from '../types/report';
import { buildFullPptxNotes } from './slideEngine';
import { stripHash } from './themes';

const CN_FONT = 'Microsoft YaHei';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  theme: ThemeSpec,
  kicker: string,
  title: string,
  pageIndex: number,
  totalPages: number
) {
  const accent = stripHash(theme.accent);
  const textPrimary = stripHash(theme.textPrimary);
  const textMuted = stripHash(theme.textMuted);
  const border = stripHash(theme.border);

  // Subtle top accent bar
  slide.addShape('rect', {
    x: 0.65,
    y: 0.42,
    w: 0.42,
    h: 0.04,
    fill: { color: accent },
    line: { color: accent, width: 0 },
  });

  // Kicker
  slide.addText(kicker, {
    x: 1.18,
    y: 0.3,
    w: 6.8,
    h: 0.3,
    fontFace: CN_FONT,
    fontSize: 10.5,
    bold: true,
    color: accent,
    valign: 'middle',
  });

  // Slide page index top-right
  slide.addText(`${String(pageIndex + 1).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}`, {
    x: 8.1,
    y: 0.3,
    w: 1.25,
    h: 0.3,
    fontFace: 'Consolas',
    fontSize: 10,
    color: textMuted,
    align: 'right',
    valign: 'middle',
  });

  // Main title
  slide.addText(title, {
    x: 0.65,
    y: 0.66,
    w: 8.7,
    h: 0.56,
    fontFace: CN_FONT,
    fontSize: 22,
    bold: true,
    color: textPrimary,
    valign: 'middle',
  });

  // Hairline rule under header
  slide.addShape('line', {
    x: 0.65,
    y: 1.28,
    w: 8.7,
    h: 0,
    line: { color: border, width: 0.75 },
  });
}

function addSlideFooter(slide: PptxGenJS.Slide, theme: ThemeSpec, report: ReviewReport) {
  const textMuted = stripHash(theme.textMuted);
  const meta = [report.year ? `${report.year} 年度述职` : '年度述职', report.department, report.name]
    .filter(Boolean)
    .join('  ·  ');

  slide.addText(meta, {
    x: 0.65,
    y: 5.22,
    w: 8.7,
    h: 0.25,
    fontFace: CN_FONT,
    fontSize: 8.5,
    color: textMuted,
  });
}

export async function exportDeckToPptx(
  slides: SlideModel[],
  report: ReviewReport,
  theme: ThemeSpec
): Promise<string> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = report.name || '述职人';
  pptx.title = `${report.year || ''} 年度述职报告 - ${report.name || ''}`.trim();
  pptx.subject = report.headline || '年度工作述职';

  const bg = stripHash(theme.bg);
  const surface = stripHash(theme.surface);
  const surfaceAlt = stripHash(theme.surfaceAlt);
  const border = stripHash(theme.border);
  const textPrimary = stripHash(theme.textPrimary);
  const textSecondary = stripHash(theme.textSecondary);
  const textMuted = stripHash(theme.textMuted);
  const accent = stripHash(theme.accent);
  const accentSoft = stripHash(theme.accentSoft);
  const chartPrimary = stripHash(theme.chartPrimary);
  const chartSecondary = stripHash(theme.chartSecondary);

  const totalPages = slides.length;

  slides.forEach((model, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: bg };

    // Always attach enhanced Chinese speaker notes (duration + script + transition + Q&A)
    const fullNotes = buildFullPptxNotes(model);
    if (fullNotes) {
      slide.addNotes(fullNotes);
    }

    if (model.kind === 'cover' && model.cover) {
      // Soft atmospheric right floating overview card (replaces dull full-height empty block)
      slide.addShape('roundRect', {
        x: 6.45,
        y: 0.52,
        w: 2.95,
        h: 4.58,
        rectRadius: 0.12,
        fill: { color: surfaceAlt },
        line: { color: border, width: 0.85 },
      });

      // Left column hierarchy: Accent rule + Department/Role kicker (no redundant year/title repeats)
      slide.addShape('rect', {
        x: 0.68,
        y: 0.78,
        w: 0.56,
        h: 0.055,
        fill: { color: accent },
        line: { color: accent, width: 0 },
      });

      slide.addText(`${model.cover.department}  ·  ${model.cover.role}`, {
        x: 0.68,
        y: 0.98,
        w: 5.4,
        h: 0.34,
        fontFace: CN_FONT,
        fontSize: 11.5,
        bold: true,
        color: accent,
      });

      slide.addText(`${model.cover.year} 年度工作述职`, {
        x: 0.68,
        y: 1.44,
        w: 5.5,
        h: 0.84,
        fontFace: CN_FONT,
        fontSize: 33,
        bold: true,
        color: textPrimary,
      });

      slide.addText(model.cover.headline, {
        x: 0.68,
        y: 2.42,
        w: 5.35,
        h: 1.12,
        fontFace: CN_FONT,
        fontSize: 14.5,
        color: textSecondary,
        lineSpacingMultiple: 1.42,
      });

      slide.addShape('line', {
        x: 0.68,
        y: 4.02,
        w: 5.2,
        h: 0,
        line: { color: border, width: 0.75 },
      });

      slide.addText(model.cover.name, {
        x: 0.68,
        y: 4.2,
        w: 3.0,
        h: 0.42,
        fontFace: CN_FONT,
        fontSize: 18,
        bold: true,
        color: textPrimary,
      });

      slide.addText(model.cover.isDemo ? '演示示例数据 · 可自由编辑' : `共 ${totalPages} 页 · 年度述职报告`, {
        x: 0.68,
        y: 4.64,
        w: 4.8,
        h: 0.3,
        fontFace: CN_FONT,
        fontSize: 10.5,
        color: textMuted,
      });

      // Right floating overview card content: Year display + Top 2 live metrics or agenda chapters
      slide.addText(model.cover.year, {
        x: 6.72,
        y: 0.78,
        w: 2.4,
        h: 0.72,
        fontFace: 'Consolas',
        fontSize: 38,
        bold: true,
        color: accent,
      });

      slide.addText('ANNUAL REVIEW', {
        x: 6.72,
        y: 1.46,
        w: 2.4,
        h: 0.26,
        fontFace: 'Consolas',
        fontSize: 9,
        bold: true,
        color: textMuted,
        charSpacing: 2.5,
      });

      slide.addShape('line', {
        x: 6.72,
        y: 1.84,
        w: 2.4,
        h: 0,
        line: { color: border, width: 0.7 },
      });

      const topMetrics = report.metrics
        .filter((m) => m.label.trim() && m.value.trim())
        .slice(0, 2);

      if (topMetrics.length > 0) {
        topMetrics.forEach((m, mIdx) => {
          const boxY = 2.04 + mIdx * 1.18;
          slide.addShape('roundRect', {
            x: 6.72,
            y: boxY,
            w: 2.4,
            h: 1.0,
            rectRadius: 0.08,
            fill: { color: surface },
            line: { color: border, width: 0.6 },
          });
          slide.addText(`${m.value}${m.unit}`, {
            x: 6.88,
            y: boxY + 0.14,
            w: 2.08,
            h: 0.42,
            fontFace: 'Consolas',
            fontSize: 20,
            bold: true,
            color: textPrimary,
          });
          slide.addText(`${m.label}${m.comparison ? ` · ${m.comparison}` : ''}`, {
            x: 6.88,
            y: boxY + 0.58,
            w: 2.08,
            h: 0.3,
            fontFace: CN_FONT,
            fontSize: 9.5,
            color: textMuted,
          });
        });
      } else {
        const chapters = ['01 年度定调', '02 核心成果', '03 数据亮点', '04 复盘与规划'];
        chapters.forEach((ch, cIdx) => {
          slide.addText(ch, {
            x: 6.72,
            y: 2.08 + cIdx * 0.56,
            w: 2.4,
            h: 0.38,
            fontFace: CN_FONT,
            fontSize: 11.5,
            bold: cIdx === 0,
            color: cIdx === 0 ? textPrimary : textSecondary,
          });
        });
      }

      slide.addText(`01 / ${String(totalPages).padStart(2, '0')}`, {
        x: 6.72,
        y: 4.56,
        w: 2.4,
        h: 0.28,
        fontFace: 'Consolas',
        fontSize: 9.5,
        color: textMuted,
        align: 'right',
      });
      return;
    }

    if (model.kind === 'closing' && model.closing) {
      slide.addShape('rect', {
        x: 0.75,
        y: 1.52,
        w: 0.64,
        h: 0.06,
        fill: { color: accent },
        line: { color: accent, width: 0 },
      });

      slide.addText('感谢聆听 · 敬请指正', {
        x: 0.75,
        y: 1.72,
        w: 8.5,
        h: 0.4,
        fontFace: CN_FONT,
        fontSize: 13,
        bold: true,
        color: accent,
      });

      slide.addText('谢谢各位', {
        x: 0.75,
        y: 2.2,
        w: 8.5,
        h: 0.9,
        fontFace: CN_FONT,
        fontSize: 38,
        bold: true,
        color: textPrimary,
      });

      slide.addText(`期待在 ${model.closing.nextYear} 年与团队携手再攀新高`, {
        x: 0.75,
        y: 3.16,
        w: 8.5,
        h: 0.48,
        fontFace: CN_FONT,
        fontSize: 15,
        color: textSecondary,
      });

      slide.addShape('line', {
        x: 0.75,
        y: 4.15,
        w: 8.5,
        h: 0,
        line: { color: border, width: 0.75 },
      });

      slide.addText(`${model.closing.name}  ·  ${model.closing.department}  ·  ${model.closing.role}`, {
        x: 0.75,
        y: 4.35,
        w: 8.5,
        h: 0.38,
        fontFace: CN_FONT,
        fontSize: 12,
        color: textMuted,
      });
      return;
    }

    // Standard framed content slides
    addSlideHeader(slide, theme, model.kicker, model.title, idx, totalPages);
    addSlideFooter(slide, theme, report);

    if (model.kind === 'keynote' && model.keynote) {
      slide.addShape('roundRect', {
        x: 0.65,
        y: 1.56,
        w: 8.7,
        h: 1.48,
        rectRadius: 0.08,
        fill: { color: surface },
        line: { color: border, width: 0.8 },
      });

      slide.addText(`“${model.keynote.headline}”`, {
        x: 0.95,
        y: 1.74,
        w: 8.1,
        h: 1.12,
        fontFace: CN_FONT,
        fontSize: 20,
        bold: true,
        color: textPrimary,
        valign: 'middle',
        lineSpacingMultiple: 1.35,
      });

      const count = model.keynote.summaryPoints.length;
      const colGap = 0.24;
      const cardW = (8.7 - colGap * (count - 1)) / count;

      model.keynote.summaryPoints.forEach((pt, pIdx) => {
        const x = 0.65 + pIdx * (cardW + colGap);
        slide.addShape('roundRect', {
          x,
          y: 3.3,
          w: cardW,
          h: 1.62,
          rectRadius: 0.06,
          fill: { color: surfaceAlt },
          line: { color: border, width: 0.6 },
        });
        slide.addText(`0${pIdx + 1}`, {
          x: x + 0.18,
          y: 3.44,
          w: cardW - 0.36,
          h: 0.32,
          fontFace: 'Consolas',
          fontSize: 13,
          bold: true,
          color: accent,
        });
        slide.addText(pt, {
          x: x + 0.18,
          y: 3.82,
          w: cardW - 0.36,
          h: 0.96,
          fontFace: CN_FONT,
          fontSize: 12.5,
          bold: true,
          color: textPrimary,
          valign: 'top',
          lineSpacingMultiple: 1.3,
        });
      });
      return;
    }

    if (model.kind === 'achievement' && model.achievement) {
      const cols = [
        { tag: '01 · 困境', body: model.achievement.challenge || '', fill: surface },
        { tag: '02 · 破局', body: model.achievement.breakthrough || '', fill: surface },
        { tag: '03 · 战果', body: model.achievement.outcome || '', fill: surfaceAlt },
      ];
      const gap = 0.24;
      const cardW = (8.7 - gap * 2) / 3;

      cols.forEach((col, cIdx) => {
        const x = 0.65 + cIdx * (cardW + gap);
        slide.addShape('roundRect', {
          x,
          y: 1.58,
          w: cardW,
          h: 3.34,
          rectRadius: 0.08,
          fill: { color: col.fill },
          line: { color: cIdx === 2 ? accent : border, width: cIdx === 2 ? 1.1 : 0.75 },
        });
        slide.addText(col.tag, {
          x: x + 0.22,
          y: 1.78,
          w: cardW - 0.44,
          h: 0.34,
          fontFace: CN_FONT,
          fontSize: 12,
          bold: true,
          color: accent,
        });
        slide.addShape('line', {
          x: x + 0.22,
          y: 2.18,
          w: cardW - 0.44,
          h: 0,
          line: { color: border, width: 0.6 },
        });
        slide.addText(col.body, {
          x: x + 0.22,
          y: 2.34,
          w: cardW - 0.44,
          h: cIdx === 2 && model.achievement?.missingData ? 1.82 : 2.4,
          fontFace: CN_FONT,
          fontSize: 12.5,
          color: cIdx === 2 ? textPrimary : textSecondary,
          valign: 'top',
          lineSpacingMultiple: 1.4,
        });
        if (cIdx === 2 && model.achievement?.missingData) {
          slide.addShape('roundRect', {
            x: x + 0.2,
            y: 4.24,
            w: cardW - 0.4,
            h: 0.52,
            rectRadius: 0.05,
            fill: { color: bg },
            line: { color: accent, width: 0.75, dashType: 'dash' },
          });
          slide.addText('缺数据：建议补充具体量化结果', {
            x: x + 0.26,
            y: 4.28,
            w: cardW - 0.52,
            h: 0.44,
            fontFace: CN_FONT,
            fontSize: 9.5,
            bold: true,
            color: accent,
            valign: 'middle',
          });
        }
      });
      return;
    }

    if (model.kind === 'achievement-cont' && model.achievement) {
      const ach = model.achievement;
      if (ach.challenge && ach.breakthrough) {
        const cols = [
          { tag: '01 · 业务困境', body: ach.challenge, fill: surface },
          { tag: '02 · 核心破局', body: ach.breakthrough, fill: surfaceAlt },
        ];
        const gap = 0.3;
        const cardW = (8.7 - gap) / 2;
        cols.forEach((col, cIdx) => {
          const x = 0.65 + cIdx * (cardW + gap);
          slide.addShape('roundRect', {
            x,
            y: 1.58,
            w: cardW,
            h: 3.34,
            rectRadius: 0.08,
            fill: { color: col.fill },
            line: { color: border, width: 0.8 },
          });
          slide.addText(col.tag, {
            x: x + 0.26,
            y: 1.8,
            w: cardW - 0.52,
            h: 0.34,
            fontFace: CN_FONT,
            fontSize: 13,
            bold: true,
            color: accent,
          });
          slide.addText(col.body, {
            x: x + 0.26,
            y: 2.28,
            w: cardW - 0.52,
            h: 2.45,
            fontFace: CN_FONT,
            fontSize: 13.5,
            color: textSecondary,
            valign: 'top',
            lineSpacingMultiple: 1.45,
          });
        });
      } else {
        const heading = ach.outcome ? '03 · 核心量化战果' : ach.extraTitle || '补充说明';
        const body = ach.outcome || ach.extraBody || '';
        slide.addShape('roundRect', {
          x: 0.65,
          y: 1.62,
          w: 8.7,
          h: 3.24,
          rectRadius: 0.08,
          fill: { color: surfaceAlt },
          line: { color: accent, width: 1.0 },
        });
        slide.addText(heading, {
          x: 1.0,
          y: 1.9,
          w: 8.0,
          h: 0.38,
          fontFace: CN_FONT,
          fontSize: 14,
          bold: true,
          color: accent,
        });
        slide.addText(body, {
          x: 1.0,
          y: 2.42,
          w: 8.0,
          h: ach.missingData && ach.outcome ? 1.68 : 2.2,
          fontFace: CN_FONT,
          fontSize: 16,
          color: textPrimary,
          valign: 'top',
          lineSpacingMultiple: 1.5,
        });
        if (ach.missingData && ach.outcome) {
          slide.addShape('roundRect', {
            x: 1.0,
            y: 4.18,
            w: 8.0,
            h: 0.5,
            rectRadius: 0.05,
            fill: { color: bg },
            line: { color: accent, width: 0.75, dashType: 'dash' },
          });
          slide.addText('缺数据占位提示：当前成果缺少数字支撑，建议补充真实量化指标（绝不自动编造）', {
            x: 1.16,
            y: 4.22,
            w: 7.68,
            h: 0.42,
            fontFace: CN_FONT,
            fontSize: 10.5,
            bold: true,
            color: accent,
            valign: 'middle',
          });
        }
      }
      return;
    }

    if (model.kind === 'kpi-cards' && model.kpiCards) {
      const items = model.kpiCards.items;
      const count = items.length;
      const isGrid2x2 = count >= 3;
      const cols = isGrid2x2 ? 2 : count;
      const rows = isGrid2x2 ? Math.ceil(count / 2) : 1;
      const gapX = 0.28;
      const gapY = 0.26;
      const cardW = (8.7 - gapX * (cols - 1)) / cols;
      const cardH = isGrid2x2 ? (3.32 - gapY * (rows - 1)) / rows : 2.95;
      const startY = isGrid2x2 ? 1.58 : 1.78;

      items.forEach((m, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = 0.65 + c * (cardW + gapX);
        const y = startY + r * (cardH + gapY);

        slide.addShape('roundRect', {
          x,
          y,
          w: cardW,
          h: cardH,
          rectRadius: 0.08,
          fill: { color: surface },
          line: { color: border, width: 0.8 },
        });

        slide.addText(m.label || '核心指标', {
          x: x + 0.24,
          y: y + 0.2,
          w: cardW - 0.48,
          h: 0.3,
          fontFace: CN_FONT,
          fontSize: 12,
          color: textMuted,
        });

        slide.addText(`${m.value || '-'}${m.unit || ''}`, {
          x: x + 0.24,
          y: y + 0.52,
          w: cardW - 0.48,
          h: 0.66,
          fontFace: 'Consolas',
          fontSize: isGrid2x2 ? 30 : 38,
          bold: true,
          color: accent,
          valign: 'middle',
        });

        if (m.comparison) {
          slide.addText(m.comparison, {
            x: x + 0.24,
            y: y + cardH - 0.42,
            w: cardW - 0.48,
            h: 0.28,
            fontFace: CN_FONT,
            fontSize: 11,
            bold: true,
            color: textSecondary,
          });
        }
      });
      return;
    }

    if (model.kind === 'chart' && model.chart) {
      const { data, chartKind, hasBaseline, isNormalized, scaleNote } = model.chart;
      const labels = data.map((d) => (isNormalized ? `${d.label}\n(${d.displayValue})` : d.label));
      const currentValues = data.map((d) => d.plotValue);
      const chartSeries: PptxGenJS.OptsChartData[] = [];

      if (hasBaseline) {
        chartSeries.push({
          name: isNormalized ? '基准指数 (100)' : '基准 / 去年',
          labels,
          values: data.map((d) => d.plotBaseline ?? 0),
        });
      }
      chartSeries.push({
        name: isNormalized ? '本年相对指数' : '本年达成',
        labels,
        values: currentValues,
      });

      slide.addShape('roundRect', {
        x: 0.65,
        y: 1.52,
        w: 8.7,
        h: 3.48,
        rectRadius: 0.08,
        fill: { color: surface },
        line: { color: border, width: 0.8 },
      });

      slide.addChart(pptx.ChartType.bar, chartSeries, {
        x: 0.88,
        y: 1.64,
        w: 8.24,
        h: scaleNote ? 2.94 : 3.2,
        barDir: chartKind === 'bar' ? 'bar' : 'col',
        barGrouping: 'clustered',
        chartColors: hasBaseline ? [chartSecondary, chartPrimary] : [chartPrimary],
        showLegend: hasBaseline,
        legendPos: 't',
        legendColor: textSecondary,
        legendFontSize: 10,
        showValue: true,
        dataLabelColor: textPrimary,
        dataLabelFontSize: 10,
        catAxisLabelColor: textSecondary,
        catAxisLabelFontSize: 10,
        valAxisLabelColor: textMuted,
        valAxisLabelFontSize: 9.5,
        valGridLine: { color: border, style: 'dash', size: 0.5 },
        catGridLine: { style: 'none' },
      });

      if (scaleNote) {
        slide.addText(scaleNote, {
          x: 0.88,
          y: 4.66,
          w: 8.24,
          h: 0.24,
          fontFace: CN_FONT,
          fontSize: 8.5,
          color: textMuted,
          align: 'right',
        });
      }
      return;
    }

    if (model.kind === 'reflection' && model.reflection) {
      const items = model.reflection.items;
      const gap = 0.2;
      const totalH = 3.36;
      const rowH = Math.min(1.38, (totalH - gap * (items.length - 1)) / items.length);

      items.forEach((item, rIdx) => {
        const y = 1.56 + rIdx * (rowH + gap);
        slide.addShape('roundRect', {
          x: 0.65,
          y,
          w: 8.7,
          h: rowH,
          rectRadius: 0.07,
          fill: { color: surface },
          line: { color: border, width: 0.75 },
        });

        // Left: Issue
        slide.addText(`问题洞察 0${rIdx + 1}`, {
          x: 0.88,
          y: y + 0.14,
          w: 3.85,
          h: 0.24,
          fontFace: CN_FONT,
          fontSize: 10,
          bold: true,
          color: textMuted,
        });
        slide.addText(item.issue || '待补充问题洞察', {
          x: 0.88,
          y: y + 0.4,
          w: 3.85,
          h: rowH - 0.5,
          fontFace: CN_FONT,
          fontSize: 11.5,
          color: textPrimary,
          valign: 'top',
          lineSpacingMultiple: 1.3,
        });

        // Vertical hairline divider
        slide.addShape('line', {
          x: 4.92,
          y: y + 0.16,
          w: 0,
          h: rowH - 0.32,
          line: { color: border, width: 0.75 },
        });

        // Right: Action
        slide.addText('归因与改进举措', {
          x: 5.14,
          y: y + 0.14,
          w: 4.0,
          h: 0.24,
          fontFace: CN_FONT,
          fontSize: 10,
          bold: true,
          color: accent,
        });
        slide.addText(item.action || '待补充改进举措', {
          x: 5.14,
          y: y + 0.4,
          w: 4.0,
          h: rowH - 0.5,
          fontFace: CN_FONT,
          fontSize: 11.5,
          color: textSecondary,
          valign: 'top',
          lineSpacingMultiple: 1.3,
        });
      });
      return;
    }

    if (model.kind === 'plan' && model.plan) {
      const items = model.plan.items;
      const gap = 0.22;
      const cardW = (8.7 - gap * (items.length - 1)) / items.length;

      // Timeline connector line
      slide.addShape('line', {
        x: 0.9,
        y: 1.88,
        w: 8.2,
        h: 0,
        line: { color: border, width: 1.2 },
      });

      items.forEach((p, pIdx) => {
        const x = 0.65 + pIdx * (cardW + gap);

        slide.addShape('roundRect', {
          x,
          y: 1.66,
          w: 0.92,
          h: 0.42,
          rectRadius: 0.06,
          fill: { color: accentSoft },
          line: { color: accent, width: 0.8 },
        });
        slide.addText(p.quarter || `阶段${pIdx + 1}`, {
          x,
          y: 1.66,
          w: 0.92,
          h: 0.42,
          fontFace: 'Consolas',
          fontSize: 12,
          bold: true,
          color: accent,
          align: 'center',
          valign: 'middle',
        });

        slide.addShape('roundRect', {
          x,
          y: 2.26,
          w: cardW,
          h: 2.66,
          rectRadius: 0.07,
          fill: { color: surface },
          line: { color: border, width: 0.75 },
        });

        slide.addText(p.goal || '关键动作', {
          x: x + 0.18,
          y: 2.44,
          w: cardW - 0.36,
          h: 1.0,
          fontFace: CN_FONT,
          fontSize: 12.5,
          bold: true,
          color: textPrimary,
          valign: 'top',
          lineSpacingMultiple: 1.3,
        });

        slide.addShape('line', {
          x: x + 0.18,
          y: 3.55,
          w: cardW - 0.36,
          h: 0,
          line: { color: border, width: 0.6 },
        });

        slide.addText('量化交付', {
          x: x + 0.18,
          y: 3.66,
          w: cardW - 0.36,
          h: 0.24,
          fontFace: CN_FONT,
          fontSize: 9.5,
          bold: true,
          color: accent,
        });

        slide.addText(p.target || '待补充量化指标', {
          x: x + 0.18,
          y: 3.92,
          w: cardW - 0.36,
          h: 0.88,
          fontFace: CN_FONT,
          fontSize: 11,
          color: textSecondary,
          valign: 'top',
          lineSpacingMultiple: 1.3,
        });
      });
    }
  });

  const safeName = (report.name || '未命名').replace(/[\\/:*?"<>|]/g, '').trim() || '未命名';
  const safeYear = (report.year || '年度').replace(/[\\/:*?"<>|]/g, '').trim() || '年度';
  const fileName = `${safeYear}年终述职_${safeName}_${theme.name}.pptx`;

  await pptx.writeFile({ fileName });
  return fileName;
}
