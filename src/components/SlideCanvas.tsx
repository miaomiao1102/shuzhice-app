import React, { useEffect, useRef, useState } from 'react';
import type { ChartSlidePayload, ReviewReport, SlideModel, ThemeSpec } from '../types/report';

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

interface SlideSvgChartProps {
  chart: ChartSlidePayload;
  theme: ThemeSpec;
}

const SlideSvgChart: React.FC<SlideSvgChartProps> = ({ chart, theme }) => {
  const { data, chartKind, hasBaseline, isNormalized, scaleNote } = chart;
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => (d.plotBaseline !== undefined ? [d.plotValue, d.plotBaseline] : [d.plotValue]))
  );
  const niceMax = Math.ceil((maxVal * 1.18) / 10) * 10 || maxVal * 1.2;

  if (chartKind === 'bar') {
    const svgW = 790;
    const svgH = 268;
    const labelW = 164;
    const rightPad = 82;
    const topPad = hasBaseline ? 30 : 12;
    const bottomPad = scaleNote ? 24 : 14;
    const plotW = svgW - labelW - rightPad;
    const plotH = svgH - topPad - bottomPad;
    const rowH = plotH / Math.max(1, data.length);

    return (
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible" role="img" aria-label={chart.chartTitle}>
        {hasBaseline && (
          <g transform={`translate(${labelW}, 6)`}>
            <rect x={0} y={0} width={12} height={10} rx={2} fill={theme.chartSecondary} />
            <text x={18} y={9} fontSize={11} fill={theme.textMuted}>
              {isNormalized ? '基准 / 去年 (指数 100)' : '基准 / 去年'}
            </text>
            <rect x={isNormalized ? 158 : 106} y={0} width={12} height={10} rx={2} fill={theme.chartPrimary} />
            <text x={isNormalized ? 176 : 124} y={9} fontSize={11} fill={theme.textSecondary} fontWeight={600}>
              本年达成
            </text>
          </g>
        )}

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const x = labelW + plotW * t;
          return (
            <line
              key={t}
              x1={x}
              y1={topPad}
              x2={x}
              y2={svgH - bottomPad}
              stroke={theme.border}
              strokeWidth={1}
              strokeDasharray={t === 0 ? undefined : '3 3'}
            />
          );
        })}

        {data.map((d, idx) => {
          const yCenter = topPad + idx * rowH + rowH / 2;
          const curW = Math.max(6, (Math.max(0, d.plotValue) / niceMax) * plotW);
          const baseW =
            d.plotBaseline !== undefined ? Math.max(6, (Math.max(0, d.plotBaseline) / niceMax) * plotW) : 0;
          const barH = hasBaseline ? Math.min(15, rowH * 0.3) : Math.min(24, rowH * 0.46);

          return (
            <g key={`${d.label}-${idx}`}>
              <text
                x={labelW - 14}
                y={yCenter + 4}
                textAnchor="end"
                fontSize={12.5}
                fontWeight={500}
                fill={theme.textPrimary}
              >
                {d.label.length > 11 ? `${d.label.slice(0, 11)}…` : d.label}
              </text>

              {hasBaseline && d.plotBaseline !== undefined ? (
                <>
                  <rect
                    x={labelW}
                    y={yCenter - barH - 2}
                    width={baseW}
                    height={barH}
                    rx={3}
                    fill={theme.chartSecondary}
                  />
                  <text
                    x={labelW + baseW + 6}
                    y={yCenter - 4}
                    fontSize={10.5}
                    fill={theme.textMuted}
                    className="font-mono-num"
                  >
                    {d.baselineDisplay ?? d.baseline}
                  </text>
                  <rect
                    x={labelW}
                    y={yCenter + 2}
                    width={curW}
                    height={barH}
                    rx={3}
                    fill={theme.chartPrimary}
                  />
                  <text
                    x={labelW + curW + 8}
                    y={yCenter + barH}
                    fontSize={12}
                    fontWeight={700}
                    fill={theme.textPrimary}
                    className="font-mono-num"
                  >
                    {d.displayValue}
                  </text>
                </>
              ) : (
                <>
                  <rect
                    x={labelW}
                    y={yCenter - barH / 2}
                    width={curW}
                    height={barH}
                    rx={4}
                    fill={theme.chartPrimary}
                  />
                  <text
                    x={labelW + curW + 10}
                    y={yCenter + 4}
                    fontSize={12.5}
                    fontWeight={700}
                    fill={theme.textPrimary}
                    className="font-mono-num"
                  >
                    {d.displayValue}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {scaleNote && (
          <text x={svgW - 8} y={svgH - 4} textAnchor="end" fontSize={10} fill={theme.textMuted}>
            {scaleNote}
          </text>
        )}
      </svg>
    );
  }

  // Column (Vertical Bar) Chart
  const svgW = 790;
  const svgH = 268;
  const leftPad = 48;
  const rightPad = 24;
  const topPad = hasBaseline ? 34 : 20;
  const bottomPad = scaleNote ? 54 : 42;
  const plotW = svgW - leftPad - rightPad;
  const plotH = svgH - topPad - bottomPad;
  const groupW = plotW / Math.max(1, data.length);

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible" role="img" aria-label={chart.chartTitle}>
      {hasBaseline && (
        <g transform={`translate(${leftPad}, 4)`}>
          <rect x={0} y={0} width={12} height={10} rx={2} fill={theme.chartSecondary} />
          <text x={18} y={9} fontSize={11} fill={theme.textMuted}>
            {isNormalized ? '基准 / 去年 (指数 100)' : '基准 / 去年'}
          </text>
          <rect x={isNormalized ? 158 : 106} y={0} width={12} height={10} rx={2} fill={theme.chartPrimary} />
          <text x={isNormalized ? 176 : 124} y={9} fontSize={11} fill={theme.textSecondary} fontWeight={600}>
            本年达成
          </text>
        </g>
      )}

      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = topPad + plotH * (1 - t);
        const tickVal = Math.round(niceMax * t);
        return (
          <g key={t}>
            <line
              x1={leftPad}
              y1={y}
              x2={svgW - rightPad}
              y2={y}
              stroke={theme.border}
              strokeWidth={1}
              strokeDasharray={t === 0 ? undefined : '3 3'}
            />
            <text
              x={leftPad - 10}
              y={y + 3.5}
              textAnchor="end"
              fontSize={10}
              fill={theme.textMuted}
              className="font-mono-num"
            >
              {tickVal}
            </text>
          </g>
        );
      })}

      {data.map((d, idx) => {
        const centerX = leftPad + idx * groupW + groupW / 2;
        const barW = hasBaseline ? Math.min(34, groupW * 0.28) : Math.min(48, groupW * 0.42);
        const curH = Math.max(6, (Math.max(0, d.plotValue) / niceMax) * plotH);
        const baseH =
          d.plotBaseline !== undefined ? Math.max(6, (Math.max(0, d.plotBaseline) / niceMax) * plotH) : 0;
        const baseY = topPad + plotH;

        return (
          <g key={`${d.label}-${idx}`}>
            {hasBaseline && d.plotBaseline !== undefined ? (
              <>
                <rect
                  x={centerX - barW - 3}
                  y={baseY - baseH}
                  width={barW}
                  height={baseH}
                  rx={3}
                  fill={theme.chartSecondary}
                />
                <text
                  x={centerX - barW / 2 - 3}
                  y={baseY - baseH - 6}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill={theme.textMuted}
                  className="font-mono-num"
                >
                  {d.baselineDisplay ?? d.baseline}
                </text>

                <rect
                  x={centerX + 3}
                  y={baseY - curH}
                  width={barW}
                  height={curH}
                  rx={3}
                  fill={theme.chartPrimary}
                />
                <text
                  x={centerX + barW / 2 + 3}
                  y={baseY - curH - 6}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight={700}
                  fill={theme.textPrimary}
                  className="font-mono-num"
                >
                  {d.displayValue}
                </text>
              </>
            ) : (
              <>
                <rect
                  x={centerX - barW / 2}
                  y={baseY - curH}
                  width={barW}
                  height={curH}
                  rx={4}
                  fill={theme.chartPrimary}
                />
                <text
                  x={centerX}
                  y={baseY - curH - 7}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  fill={theme.textPrimary}
                  className="font-mono-num"
                >
                  {d.displayValue}
                </text>
              </>
            )}

            <text
              x={centerX}
              y={baseY + 19}
              textAnchor="middle"
              fontSize={12}
              fontWeight={500}
              fill={theme.textPrimary}
            >
              {d.label.length > 11 ? `${d.label.slice(0, 11)}…` : d.label}
            </text>
            {d.comparison && (
              <text
                x={centerX}
                y={baseY + 34}
                textAnchor="middle"
                fontSize={10}
                fill={theme.textMuted}
              >
                {d.comparison.length > 12 ? `${d.comparison.slice(0, 12)}…` : d.comparison}
              </text>
            )}
          </g>
        );
      })}

      {scaleNote && (
        <text x={svgW - rightPad} y={svgH - 2} textAnchor="end" fontSize={10} fill={theme.textMuted}>
          {scaleNote}
        </text>
      )}
    </svg>
  );
};

interface SlideSurfaceProps {
  slide: SlideModel;
  theme: ThemeSpec;
  report: ReviewReport;
  pageIndex: number;
  totalPages: number;
}

const SlideSurface: React.FC<SlideSurfaceProps> = ({ slide, theme, report, pageIndex, totalPages }) => {
  const footerMeta = [report.year ? `${report.year} 年度述职` : '年度述职', report.department, report.name]
    .filter(Boolean)
    .join('  ·  ');

  if (slide.kind === 'cover' && slide.cover) {
    const topMetrics = report.metrics.filter((m) => m.label.trim() && m.value.trim()).slice(0, 2);
    const chapters = ['01 年度定调', '02 核心成果', '03 数据亮点', '04 复盘与规划'];

    return (
      <div
        className="relative w-[960px] h-[540px] overflow-hidden select-none flex items-stretch"
        style={{ backgroundColor: theme.bg, color: theme.textPrimary }}
      >
        {/* Subtle luminous atmospheric light aura (adds soft depth without heavy decoration) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 w-[480px] h-[480px] rounded-full blur-3xl"
          style={{
            background: theme.isDark
              ? `radial-gradient(circle, ${theme.accentSoft} 0%, transparent 72%)`
              : `radial-gradient(circle, ${theme.accentSoft} 0%, transparent 72%)`,
            opacity: theme.isDark ? 0.55 : 0.9,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-16 w-[360px] h-[360px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${theme.surfaceAlt} 0%, transparent 72%)`,
            opacity: theme.isDark ? 0.4 : 0.75,
          }}
        />

        {/* Left Main Editorial Column — crisp hierarchy, zero redundant year/title repeats */}
        <div className="relative z-10 flex-1 flex flex-col justify-between pl-[64px] pr-[36px] py-[56px]">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <span className="inline-block w-[40px] h-[4px] rounded-full" style={{ backgroundColor: theme.accent }} />
              <span className="text-[13px] font-semibold tracking-wide" style={{ color: theme.accent }}>
                {slide.cover.department} · {slide.cover.role}
              </span>
            </div>

            <h2
              className="font-serif-editorial text-[46px] font-bold leading-[1.18] tracking-[-0.02em] mb-6"
              style={{ color: theme.textPrimary }}
            >
              {slide.cover.year} 年度工作述职
            </h2>

            <p
              className="text-[17.5px] leading-[1.7] max-w-[500px] font-normal"
              style={{ color: theme.textSecondary }}
            >
              {slide.cover.headline}
            </p>
          </div>

          <div>
            <div className="w-full h-[1px] mb-5" style={{ backgroundColor: theme.border }} />
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="text-[22px] font-semibold tracking-[-0.02em]" style={{ color: theme.textPrimary }}>
                  {slide.cover.name}
                </div>
                <div className="text-[13px] mt-1" style={{ color: theme.textMuted }}>
                  {slide.cover.isDemo ? '演示示例数据 · 可直接改写或清空' : `共 ${totalPages} 页 · 年度工作复盘与规划`}
                </div>
              </div>
              <div className="font-mono-num text-[12px]" style={{ color: theme.textMuted }}>
                01 / {String(totalPages).padStart(2, '0')}
              </div>
            </div>
          </div>
        </div>

        {/* Right Floating Glass-Layered Snapshot Card (eliminates dull empty flat slab) */}
        <div className="relative z-10 w-[328px] py-[44px] pr-[48px] pl-[12px] flex items-stretch">
          <div
            className="w-full rounded-2xl border p-6 flex flex-col justify-between"
            style={{
              backgroundColor: theme.isDark ? theme.surface : 'rgba(255, 255, 255, 0.78)',
              borderColor: theme.border,
              boxShadow: theme.isDark
                ? '0 20px 42px -20px rgba(0,0,0,0.55)'
                : '0 20px 42px -24px rgba(15,23,42,0.14), inset 0 1px 0 rgba(255,255,255,0.95)',
            }}
          >
            <div>
              <div className="flex items-baseline justify-between">
                <span
                  className="font-mono-num text-[44px] font-semibold leading-none tracking-[-0.03em]"
                  style={{ color: theme.accent }}
                >
                  {slide.cover.year}
                </span>
                <span className="font-mono-num text-[10px] tracking-[0.2em]" style={{ color: theme.textMuted }}>
                  ANNUAL
                </span>
              </div>
              <div className="w-full h-[1px] my-4" style={{ backgroundColor: theme.border }} />
            </div>

            {topMetrics.length > 0 ? (
              <div className="space-y-3 my-auto">
                <div className="text-[11px] font-semibold tracking-wider" style={{ color: theme.textMuted }}>
                  年度核心速览
                </div>
                {topMetrics.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl px-4 py-3 border"
                    style={{
                      backgroundColor: theme.surfaceAlt,
                      borderColor: theme.border,
                    }}
                  >
                    <div className="flex items-baseline gap-1">
                      <span
                        className="font-mono-num text-[24px] font-semibold leading-tight tracking-tight"
                        style={{ color: theme.textPrimary }}
                      >
                        {m.value}
                      </span>
                      {m.unit && (
                        <span className="text-[13px] font-semibold" style={{ color: theme.accent }}>
                          {m.unit}
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] mt-1 truncate" style={{ color: theme.textSecondary }}>
                      {m.label}
                      {m.comparison ? ` · ${m.comparison}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 my-auto">
                <div className="text-[11px] font-semibold tracking-wider mb-1" style={{ color: theme.textMuted }}>
                  汇报目录
                </div>
                {chapters.map((ch, idx) => (
                  <div
                    key={ch}
                    className="rounded-lg px-3.5 py-2 text-[13px] font-medium border"
                    style={{
                      backgroundColor: idx === 0 ? theme.accentSoft : theme.surfaceAlt,
                      borderColor: theme.border,
                      color: idx === 0 ? theme.accent : theme.textSecondary,
                    }}
                  >
                    {ch}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 mt-2 border-t flex items-center justify-between text-[11.5px]" style={{ borderColor: theme.border, color: theme.textMuted }}>
              <span>关键战役 × {report.achievements.filter((a) => a.title.trim() || a.outcome.trim()).length || 1}</span>
              <span>规划节点 × {report.plans.filter((p) => p.goal.trim() || p.target.trim()).length || 1}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slide.kind === 'closing' && slide.closing) {
    return (
      <div
        className="relative w-[960px] h-[540px] overflow-hidden select-none flex flex-col justify-between px-[76px] py-[68px]"
        style={{ backgroundColor: theme.bg, color: theme.textPrimary }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${theme.accentSoft} 0%, transparent 72%)`, opacity: theme.isDark ? 0.45 : 0.8 }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="w-[48px] h-[4px] rounded-full" style={{ backgroundColor: theme.accent }} />
          <div className="font-mono-num text-[12px]" style={{ color: theme.textMuted }}>
            {String(pageIndex + 1).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
          </div>
        </div>

        <div className="relative z-10">
          <div className="text-[14px] font-semibold tracking-[0.14em] mb-4" style={{ color: theme.accent }}>
            感谢聆听 · 敬请指正
          </div>
          <h2 className="font-serif-editorial text-[52px] font-bold tracking-[-0.02em] mb-5" style={{ color: theme.textPrimary }}>
            谢谢各位
          </h2>
          <p className="text-[18px] leading-relaxed" style={{ color: theme.textSecondary }}>
            期待在 {slide.closing.nextYear} 年与团队携手并进，共创更高价值
          </p>
        </div>

        <div className="relative z-10">
          <div className="w-full h-[1px] mb-5" style={{ backgroundColor: theme.border }} />
          <div className="text-[14px] flex items-center gap-3" style={{ color: theme.textMuted }}>
            <span className="font-semibold" style={{ color: theme.textPrimary }}>
              {slide.closing.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{slide.closing.department}</span>
            <span aria-hidden="true">·</span>
            <span>{slide.closing.role}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-[960px] h-[540px] overflow-hidden select-none flex flex-col px-[60px] pt-[38px] pb-[26px]"
      style={{ backgroundColor: theme.bg, color: theme.textPrimary }}
    >
      {/* Top Header — clean modern sans-serif heading */}
      <header className="shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <span className="inline-block w-[28px] h-[3px] rounded-full" style={{ backgroundColor: theme.accent }} />
            <span className="text-[12.5px] font-semibold tracking-wide" style={{ color: theme.accent }}>
              {slide.kicker}
            </span>
          </div>
          <span className="font-mono-num text-[12px]" style={{ color: theme.textMuted }}>
            {String(pageIndex + 1).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
          </span>
        </div>
        <h2 className="text-[26px] font-bold tracking-[-0.02em] leading-snug truncate" style={{ color: theme.textPrimary }}>
          {slide.title}
        </h2>
        <div className="w-full h-[1px] mt-3" style={{ backgroundColor: theme.border }} />
      </header>

      {/* Main Content Stage */}
      <div className="flex-1 py-[22px] flex flex-col justify-center min-h-0">
        {slide.kind === 'keynote' && slide.keynote && (
          <div className="flex flex-col gap-5 h-full justify-center">
            <div
              className="rounded-2xl px-8 py-7 border"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <p
                className="font-serif-editorial text-[24px] font-semibold leading-[1.55]"
                style={{ color: theme.textPrimary }}
              >
                “{slide.keynote.headline}”
              </p>
            </div>
            <div
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${slide.keynote.summaryPoints.length}, minmax(0, 1fr))` }}
            >
              {slide.keynote.summaryPoints.map((pt, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl p-5 border flex flex-col justify-between min-h-[138px]"
                  style={{ backgroundColor: theme.surfaceAlt, borderColor: theme.border }}
                >
                  <div className="font-mono-num text-[14px] font-semibold" style={{ color: theme.accent }}>
                    0{idx + 1}
                  </div>
                  <div className="text-[14.5px] font-medium leading-[1.5] mt-3" style={{ color: theme.textPrimary }}>
                    {pt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide.kind === 'achievement' && slide.achievement && (
          <div className="grid grid-cols-3 gap-5 h-full">
            {[
              { tag: '01 · 困境', body: slide.achievement.challenge, highlight: false },
              { tag: '02 · 破局', body: slide.achievement.breakthrough, highlight: false },
              { tag: '03 · 战果', body: slide.achievement.outcome, highlight: true },
            ].map((col) => (
              <div
                key={col.tag}
                className="rounded-2xl p-6 border flex flex-col justify-between"
                style={{
                  backgroundColor: col.highlight ? theme.surfaceAlt : theme.surface,
                  borderColor: col.highlight ? theme.accent : theme.border,
                }}
              >
                <div>
                  <div className="text-[13.5px] font-semibold tracking-wide mb-3" style={{ color: theme.accent }}>
                    {col.tag}
                  </div>
                  <div className="w-full h-[1px] mb-4" style={{ backgroundColor: theme.border }} />
                  <p
                    className="text-[14.5px] leading-[1.72] whitespace-pre-wrap"
                    style={{ color: col.highlight ? theme.textPrimary : theme.textSecondary }}
                  >
                    {col.body}
                  </p>
                </div>

                {col.highlight && slide.achievement?.missingData && (
                  <div
                    data-testid="slide-missing-data-placeholder"
                    className="mt-4 rounded-xl px-3.5 py-2.5 border border-dashed text-[11.5px] leading-snug"
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: theme.accent,
                      color: theme.accent,
                    }}
                  >
                    <div className="font-semibold">缺数据占位提示</div>
                    <div className="opacity-85 mt-0.5">建议补充具体量化结果（如转化/耗时/收入变化），绝不自动编造</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {slide.kind === 'achievement-cont' && slide.achievement && (
          <div className="h-full flex flex-col justify-center">
            {slide.achievement.challenge && slide.achievement.breakthrough ? (
              <div className="grid grid-cols-2 gap-6 h-full">
                {[
                  { tag: '01 · 业务困境', body: slide.achievement.challenge, alt: false },
                  { tag: '02 · 核心破局', body: slide.achievement.breakthrough, alt: true },
                ].map((col) => (
                  <div
                    key={col.tag}
                    className="rounded-2xl p-7 border flex flex-col"
                    style={{
                      backgroundColor: col.alt ? theme.surfaceAlt : theme.surface,
                      borderColor: theme.border,
                    }}
                  >
                    <div className="text-[14px] font-semibold mb-3" style={{ color: theme.accent }}>
                      {col.tag}
                    </div>
                    <div className="w-full h-[1px] mb-4" style={{ backgroundColor: theme.border }} />
                    <p className="text-[15.5px] leading-[1.78] whitespace-pre-wrap" style={{ color: theme.textSecondary }}>
                      {col.body}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="rounded-2xl px-9 py-8 border h-full flex flex-col justify-between"
                style={{ backgroundColor: theme.surfaceAlt, borderColor: theme.accent }}
              >
                <div className="my-auto">
                  <div className="text-[15px] font-semibold mb-4" style={{ color: theme.accent }}>
                    {slide.achievement.outcome ? '03 · 核心量化战果' : slide.achievement.extraTitle || '补充说明'}
                  </div>
                  <p className="text-[19px] leading-[1.8] whitespace-pre-wrap" style={{ color: theme.textPrimary }}>
                    {slide.achievement.outcome || slide.achievement.extraBody}
                  </p>
                </div>

                {slide.achievement.outcome && slide.achievement.missingData && (
                  <div
                    data-testid="slide-missing-data-placeholder"
                    className="mt-4 rounded-xl px-4 py-2.5 border border-dashed text-[12.5px] font-medium"
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: theme.accent,
                      color: theme.accent,
                    }}
                  >
                    缺数据占位提示：当前成果缺少数字支撑，建议补充可验证的真实量化指标（系统绝不自动编造）
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {slide.kind === 'kpi-cards' && slide.kpiCards && (
          <div
            className="grid gap-5 h-full items-stretch"
            style={{
              gridTemplateColumns:
                slide.kpiCards.items.length === 1
                  ? '1fr'
                  : 'repeat(2, minmax(0, 1fr))',
            }}
          >
            {slide.kpiCards.items.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl px-7 py-6 border flex flex-col justify-between"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div className="text-[14px] font-medium" style={{ color: theme.textMuted }}>
                  {m.label || '核心指标'}
                </div>
                <div className="flex items-baseline gap-1.5 my-2">
                  <span
                    className="font-mono-num font-semibold tracking-tight leading-none"
                    style={{
                      color: theme.accent,
                      fontSize: slide.kpiCards!.items.length <= 2 ? '56px' : '44px',
                    }}
                  >
                    {m.value || '-'}
                  </span>
                  {m.unit && (
                    <span className="text-[20px] font-medium" style={{ color: theme.accent }}>
                      {m.unit}
                    </span>
                  )}
                </div>
                <div className="text-[13.5px] font-medium" style={{ color: theme.textSecondary }}>
                  {m.comparison || '年度关键成果'}
                </div>
              </div>
            ))}
          </div>
        )}

        {slide.kind === 'chart' && slide.chart && (
          <div
            className="rounded-2xl px-6 py-5 border h-full flex items-center justify-center"
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          >
            <SlideSvgChart chart={slide.chart} theme={theme} />
          </div>
        )}

        {slide.kind === 'reflection' && slide.reflection && (
          <div className="flex flex-col gap-3.5 h-full justify-center">
            {slide.reflection.items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl px-6 py-4 border grid grid-cols-[1fr_1px_1.05fr] gap-6 items-start"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div>
                  <div className="text-[11.5px] font-semibold mb-1.5" style={{ color: theme.textMuted }}>
                    问题洞察 0{idx + 1}
                  </div>
                  <p className="text-[13.5px] leading-[1.6]" style={{ color: theme.textPrimary }}>
                    {item.issue || '待补充问题洞察'}
                  </p>
                </div>
                <div className="h-full min-h-[54px]" style={{ backgroundColor: theme.border }} />
                <div>
                  <div className="text-[11.5px] font-semibold mb-1.5" style={{ color: theme.accent }}>
                    归因与改进举措
                  </div>
                  <p className="text-[13.5px] leading-[1.6]" style={{ color: theme.textSecondary }}>
                    {item.action || '待补充改进举措'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {slide.kind === 'plan' && slide.plan && (
          <div className="relative h-full flex flex-col justify-center">
            <div
              className="grid gap-4 h-full items-stretch"
              style={{ gridTemplateColumns: `repeat(${slide.plan.items.length}, minmax(0, 1fr))` }}
            >
              {slide.plan.items.map((p, idx) => (
                <div key={p.id} className="flex flex-col">
                  <div className="flex items-center gap-3 mb-3.5">
                    <span
                      className="font-mono-num text-[13px] font-semibold px-3 py-1 rounded-lg border"
                      style={{
                        backgroundColor: theme.accentSoft,
                        borderColor: theme.accent,
                        color: theme.accent,
                      }}
                    >
                      {p.quarter || `阶段${idx + 1}`}
                    </span>
                    <div className="flex-1 h-[1px]" style={{ backgroundColor: theme.border }} />
                  </div>
                  <div
                    className="flex-1 rounded-2xl p-5 border flex flex-col justify-between"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  >
                    <p className="text-[14.5px] font-semibold leading-[1.55]" style={{ color: theme.textPrimary }}>
                      {p.goal || '待补充关键动作'}
                    </p>
                    <div className="mt-4 pt-3 border-t" style={{ borderColor: theme.border }}>
                      <div className="text-[11px] font-semibold mb-1" style={{ color: theme.accent }}>
                        量化交付
                      </div>
                      <p className="text-[12.5px] leading-[1.55]" style={{ color: theme.textSecondary }}>
                        {p.target || '待补充量化指标'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Clean Footer without redundant template name */}
      <footer className="shrink-0 flex items-center justify-between text-[11px]" style={{ color: theme.textMuted }}>
        <span>{footerMeta}</span>
        {report.isDemo && <span>演示示例</span>}
      </footer>
    </div>
  );
};

interface ScaledSlideFrameProps {
  slide: SlideModel;
  theme: ThemeSpec;
  report: ReviewReport;
  pageIndex: number;
  totalPages: number;
  className?: string;
}

/**
 * Renders the 960x540 logical slide canvas scaled seamlessly to fit any container width
 * (from 120px thumbnails to 390px mobile to 1000px desktop) without awkward text reflow.
 */
export const ScaledSlideFrame: React.FC<ScaledSlideFrameProps> = ({
  slide,
  theme,
  report,
  pageIndex,
  totalPages,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / LOGICAL_WIDTH);
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[16/9] overflow-hidden ${className}`}
      style={{ backgroundColor: theme.bg }}
    >
      <div
        className="origin-top-left"
        style={{
          width: `${LOGICAL_WIDTH}px`,
          height: `${LOGICAL_HEIGHT}px`,
          transform: `scale(${scale})`,
        }}
      >
        <SlideSurface
          slide={slide}
          theme={theme}
          report={report}
          pageIndex={pageIndex}
          totalPages={totalPages}
        />
      </div>
    </div>
  );
};
