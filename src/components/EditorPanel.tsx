import React from 'react';
import {
  Plus,
  Trash2,
  BarChart3,
  AlignLeft,
  AlertTriangle,
  ArrowRight,
  DatabaseZap,
} from 'lucide-react';
import type {
  AchievementItem,
  EditorSectionId,
  MetricItem,
  PlanItem,
  ReflectionItem,
  ReviewReport,
  SlideWarning,
} from '../types/report';
import { countChars, SLIDE_LIMITS } from '../core/slideEngine';
import { achievementHasData } from '../core/reviewAudit';
import { PWAInstallButton } from './PWAInstallButton';

interface EditorPanelProps {
  report: ReviewReport;
  activeSection: EditorSectionId;
  onSelectSection: (section: EditorSectionId) => void;
  onChangeReport: (updater: (prev: ReviewReport) => ReviewReport) => void;
  warnings: SlideWarning[];
  onOpenPolish: () => void;
  onFillDemo: () => void;
  onRequestClear: () => void;
  confirmingClear: boolean;
  onCancelClear: () => void;
  onConfirmClear: () => void;
  savedLabel: string;
}

const SECTIONS: Array<{ id: EditorSectionId; label: string }> = [
  { id: 'profile', label: '基础定调' },
  { id: 'achievements', label: '核心成果' },
  { id: 'metrics', label: '数据亮点' },
  { id: 'reflection', label: '复盘计划' },
];

export const EditorPanel: React.FC<EditorPanelProps> = ({
  report,
  activeSection,
  onSelectSection,
  onChangeReport,
  warnings,
  onOpenPolish,
  onFillDemo,
  onRequestClear,
  confirmingClear,
  onCancelClear,
  onConfirmClear,
  savedLabel,
}) => {
  const headlineChars = countChars(report.headline);
  const headlineOver = headlineChars > SLIDE_LIMITS.headlineMaxChars;

  const updateAchievement = (id: string, patch: Partial<AchievementItem>) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      achievements: prev.achievements.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const addAchievement = () => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      achievements: [
        ...prev.achievements,
        { id: `ach-${Date.now()}`, title: '', challenge: '', breakthrough: '', outcome: '' },
      ],
    }));
  };

  const removeAchievement = (id: string) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      achievements: prev.achievements.filter((a) => a.id !== id),
    }));
  };

  const updateMetric = (id: string, patch: Partial<MetricItem>) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      metrics: prev.metrics.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const addMetric = () => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      metrics: [
        ...prev.metrics,
        { id: `met-${Date.now()}`, label: '', value: '', unit: '%', comparison: '', baseline: '' },
      ],
    }));
  };

  const removeMetric = (id: string) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      metrics: prev.metrics.filter((m) => m.id !== id),
    }));
  };

  const updateReflection = (id: string, patch: Partial<ReflectionItem>) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      reflections: prev.reflections.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const addReflection = () => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      reflections: [...prev.reflections, { id: `ref-${Date.now()}`, issue: '', action: '' }],
    }));
  };

  const removeReflection = (id: string) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      reflections: prev.reflections.filter((r) => r.id !== id),
    }));
  };

  const updatePlan = (id: string, patch: Partial<PlanItem>) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const addPlan = () => {
    const nextIdx = report.plans.length + 1;
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      plans: [
        ...prev.plans,
        { id: `plan-${Date.now()}`, quarter: nextIdx <= 4 ? `Q${nextIdx}` : `阶段${nextIdx}`, goal: '', target: '' },
      ],
    }));
  };

  const removePlan = (id: string) => {
    onChangeReport((prev) => ({
      ...prev,
      isDemo: false,
      plans: prev.plans.filter((p) => p.id !== id),
    }));
  };

  const nextSectionMap: Record<EditorSectionId, { id: EditorSectionId; label: string } | null> = {
    profile: { id: 'achievements', label: '下一步：填写核心成果' },
    achievements: { id: 'metrics', label: '下一步：填写数据亮点' },
    metrics: { id: 'reflection', label: '下一步：填写复盘与计划' },
    reflection: null,
  };

  return (
    <section aria-label="述职内容编辑区" className="flex flex-col h-full">
      {/* Liquid-Glass Utility Toolbar */}
      <div className="liquid-glass-bar mx-4 sm:mx-6 mt-4 rounded-[28px] px-5 py-4 space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[12px] text-slate-500 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500/80" aria-hidden="true" />
            <span>{savedLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onFillDemo}
              className="liquid-glass-control min-h-[34px] px-3 py-1.5 text-[12.5px] font-medium text-slate-800 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              填入演示示例
            </button>
            <button
              type="button"
              onClick={onOpenPolish}
              className="liquid-glass-control min-h-[34px] px-3 py-1.5 text-[12.5px] font-medium text-slate-800 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              文案润色
            </button>
            <PWAInstallButton />
            {!confirmingClear ? (
              <button
                type="button"
                onClick={onRequestClear}
                className="min-h-[34px] px-2.5 py-1.5 text-[12.5px] font-medium text-slate-500 hover:text-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                清空
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onConfirmClear}
                  className="min-h-[34px] px-2.5 py-1 text-[12px] font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer whitespace-nowrap"
                >
                  确认清空
                </button>
                <button
                  type="button"
                  onClick={onCancelClear}
                  className="min-h-[34px] px-2 py-1 text-[12px] text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Explicit Demo Data Notice */}
        {report.isDemo && (
          <div
            role="status"
            className="px-4 py-2.5 rounded-full bg-white/55 backdrop-blur-md backdrop-saturate-150 border border-white/70 flex items-center justify-between gap-3 text-[12px] text-slate-700"
          >
            <span>当前为演示示例（林知远），直接改写即可自动切换为你的个人草稿。</span>
            <button
              type="button"
              onClick={onConfirmClear}
              className="font-semibold text-slate-900 underline underline-offset-2 shrink-0 whitespace-nowrap cursor-pointer"
            >
              清空重填
            </button>
          </div>
        )}

        {/* Mobile-only Section Segmented Tabs (Hidden on Desktop to eliminate duplicate nav labels) */}
        <div
          role="tablist"
          aria-label="移动端编辑模块切换"
          className="lg:hidden grid grid-cols-4 gap-1 p-1 rounded-full liquid-glass-tray"
        >
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            const hasSectionWarn = warnings.some((w) => w.section === sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectSection(sec.id)}
                className={`min-h-[38px] px-2 py-1.5 rounded-xl text-[12.5px] font-medium transition-all whitespace-nowrap truncate flex items-center justify-center gap-1 cursor-pointer ${
                  active ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{sec.label}</span>
                {hasSectionWarn && (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-label="该栏目存在超限拆页提示" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Form Content — pure crisp Soft UI cards & modern sans-serif typography */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-5 sm:px-7 py-7 space-y-7">
        {activeSection === 'profile' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                基本信息与年度定调
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                决定封面页与开场定调页基调，用一句话概括全年最具说服力的转向与结果。
              </p>
            </div>

            <div className="soft-card rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="field-name" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                    姓名
                  </label>
                  <input
                    id="field-name"
                    type="text"
                    value={report.name}
                    onChange={(e) =>
                      onChangeReport((prev) => ({ ...prev, isDemo: false, name: e.target.value }))
                    }
                    placeholder="例如：陈明远"
                    className="soft-input"
                  />
                </div>
                <div>
                  <label htmlFor="field-year" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                    述职年份
                  </label>
                  <input
                    id="field-year"
                    type="text"
                    value={report.year}
                    onChange={(e) =>
                      onChangeReport((prev) => ({ ...prev, isDemo: false, year: e.target.value }))
                    }
                    placeholder="2026"
                    className="soft-input font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="field-dept" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                    所属部门
                  </label>
                  <input
                    id="field-dept"
                    type="text"
                    value={report.department}
                    onChange={(e) =>
                      onChangeReport((prev) => ({ ...prev, isDemo: false, department: e.target.value }))
                    }
                    placeholder="例如：商业增长产品部"
                    className="soft-input"
                  />
                </div>
                <div>
                  <label htmlFor="field-role" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                    当前岗位
                  </label>
                  <input
                    id="field-role"
                    type="text"
                    value={report.role}
                    onChange={(e) =>
                      onChangeReport((prev) => ({ ...prev, isDemo: false, role: e.target.value }))
                    }
                    placeholder="例如：高级产品经理"
                    className="soft-input"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="field-headline" className="text-[12.5px] font-medium text-slate-700">
                    年度一句话定调
                  </label>
                  <span
                    className={`font-mono-num text-[12px] ${
                      headlineOver ? 'text-amber-700 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {headlineChars} / {SLIDE_LIMITS.headlineMaxChars} 字{headlineOver ? ' · 建议精简' : ''}
                  </span>
                </div>
                <textarea
                  id="field-headline"
                  rows={3}
                  value={report.headline}
                  onChange={(e) =>
                    onChangeReport((prev) => ({ ...prev, isDemo: false, headline: e.target.value }))
                  }
                  placeholder="用一句话定调全年：做了什么核心转向，拿到了什么关键结果"
                  className="soft-input resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'achievements' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                核心成果（困境 — 破局 — 战果）
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                单页超 {SLIDE_LIMITS.achievementTotalMaxChars} 字或单栏超 {SLIDE_LIMITS.achievementBlockMaxChars} 字将自动拆页；缺少数字的条目会标「缺数据」，绝不自动编造。
              </p>
            </div>

            <div className="space-y-4">
              {report.achievements.map((item, idx) => {
                const cLen = countChars(item.challenge);
                const bLen = countChars(item.breakthrough);
                const oLen = countChars(item.outcome);
                const total = cLen + bLen + oLen;
                const hasContent = Boolean(
                  item.title.trim() || item.challenge.trim() || item.breakthrough.trim() || item.outcome.trim()
                );
                const missingData = hasContent && !achievementHasData(item);
                const willSplit =
                  total > SLIDE_LIMITS.achievementTotalMaxChars ||
                  cLen > SLIDE_LIMITS.achievementBlockMaxChars ||
                  bLen > SLIDE_LIMITS.achievementBlockMaxChars ||
                  oLen > SLIDE_LIMITS.achievementBlockMaxChars;

                return (
                  <div
                    key={item.id}
                    className={`soft-card rounded-2xl p-4 sm:p-5 space-y-3.5 ${
                      missingData ? 'ring-1 ring-amber-300/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-[13px] flex-wrap">
                        <span className="font-mono-num font-semibold text-slate-900">
                          成果 {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={`font-mono-num text-[12px] ${
                            willSplit ? 'text-amber-700 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {total} 字{willSplit ? '（已自动拆页）' : ''}
                        </span>
                        {missingData && (
                          <span
                            data-testid="missing-data-badge"
                            title="本条成果暂无量化数字，预览页已显示占位提示，绝不编造数字"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-semibold"
                          >
                            <DatabaseZap className="w-3 h-3" />
                            <span>缺数据</span>
                          </span>
                        )}
                      </div>
                      {report.achievements.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeAchievement(item.id)}
                          aria-label={`删除成果 ${idx + 1}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {missingData && (
                      <div className="px-3 py-2 rounded-xl bg-amber-50/90 border border-amber-200/80 text-[12px] text-amber-900">
                        未检测到量化数字，建议补充真实数据（如转化率、金额、时长变化）；系统绝不自动编造数字。
                      </div>
                    )}

                    <div>
                      <label htmlFor={`ach-title-${item.id}`} className="block text-[12px] font-medium text-slate-600 mb-1">
                        本页核心观点标题
                      </label>
                      <input
                        id={`ach-title-${item.id}`}
                        type="text"
                        value={item.title}
                        onChange={(e) => updateAchievement(item.id, { title: e.target.value })}
                        placeholder="例如：重构核心转化漏斗，打通高价值线索闭环"
                        className="soft-input"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor={`ach-challenge-${item.id}`} className="text-[12px] font-medium text-slate-600">
                          01. 困境（原状与卡点）
                        </label>
                        <span
                          className={`font-mono-num text-[11.5px] ${
                            cLen > SLIDE_LIMITS.achievementBlockMaxChars ? 'text-amber-700 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {cLen}/{SLIDE_LIMITS.achievementBlockMaxChars}
                        </span>
                      </div>
                      <textarea
                        id={`ach-challenge-${item.id}`}
                        rows={2}
                        value={item.challenge}
                        onChange={(e) => updateAchievement(item.id, { challenge: e.target.value })}
                        placeholder="当时面临什么具体瓶颈或指标痛点？"
                        className="soft-input resize-none leading-relaxed"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor={`ach-break-${item.id}`} className="text-[12px] font-medium text-slate-600">
                          02. 破局（关键策略与动作）
                        </label>
                        <span
                          className={`font-mono-num text-[11.5px] ${
                            bLen > SLIDE_LIMITS.achievementBlockMaxChars ? 'text-amber-700 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {bLen}/{SLIDE_LIMITS.achievementBlockMaxChars}
                        </span>
                      </div>
                      <textarea
                        id={`ach-break-${item.id}`}
                        rows={2}
                        value={item.breakthrough}
                        onChange={(e) => updateAchievement(item.id, { breakthrough: e.target.value })}
                        placeholder="你主导了什么差异化解法或机制建设？"
                        className="soft-input resize-none leading-relaxed"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor={`ach-outcome-${item.id}`} className="text-[12px] font-medium text-slate-600">
                          03. 战果（量化业务产出）
                        </label>
                        <span
                          className={`font-mono-num text-[11.5px] ${
                            oLen > SLIDE_LIMITS.achievementBlockMaxChars ? 'text-amber-700 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {oLen}/{SLIDE_LIMITS.achievementBlockMaxChars}
                        </span>
                      </div>
                      <textarea
                        id={`ach-outcome-${item.id}`}
                        rows={2}
                        value={item.outcome}
                        onChange={(e) => updateAchievement(item.id, { outcome: e.target.value })}
                        placeholder="最终拿到了什么可验证的数据与商业结果？"
                        className="soft-input resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addAchievement}
              className="liquid-glass-control w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-[13.5px] font-medium text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>新增一项核心成果</span>
            </button>
          </div>
        )}

        {activeSection === 'metrics' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                数据亮点与可视化图表
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                自动生成「大数字卡片页」与「对比图表页」（导出 PPTX 为原生可编辑图表）。填写基准值即开启双柱对比。
              </p>
            </div>

            {/* Chart Settings */}
            <div className="soft-card rounded-2xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-slate-700">图表呈现形式</span>
                <div className="flex items-center gap-1 p-1 rounded-xl liquid-glass-tray">
                  <button
                    type="button"
                    onClick={() => onChangeReport((prev) => ({ ...prev, chartKind: 'column' }))}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-[12.5px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      report.chartKind === 'column' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>柱状图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeReport((prev) => ({ ...prev, chartKind: 'bar' }))}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-[12.5px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      report.chartKind === 'bar' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                    <span>条形图</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="field-chart-title" className="block text-[12px] font-medium text-slate-600 mb-1">
                  图表页标题
                </label>
                <input
                  id="field-chart-title"
                  type="text"
                  value={report.chartTitle}
                  onChange={(e) =>
                    onChangeReport((prev) => ({ ...prev, isDemo: false, chartTitle: e.target.value }))
                  }
                  placeholder="例如：核心业务指标年度达成与基准对比"
                  className="soft-input"
                />
              </div>
            </div>

            {/* Metric Cards Input */}
            <div className="space-y-3.5">
              {report.metrics.map((m, idx) => (
                <div key={m.id} className="soft-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[12.5px] font-semibold text-slate-900">
                      指标 {String(idx + 1).padStart(2, '0')}
                    </span>
                    {report.metrics.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMetric(m.id)}
                        aria-label={`删除指标 ${m.label || idx + 1}`}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="col-span-12 sm:col-span-5">
                      <label htmlFor={`met-label-${m.id}`} className="block text-[11.5px] font-medium text-slate-500 mb-1">
                        指标名称
                      </label>
                      <input
                        id={`met-label-${m.id}`}
                        type="text"
                        value={m.label}
                        onChange={(e) => updateMetric(m.id, { label: e.target.value })}
                        placeholder="如：付费转化率"
                        className="soft-input"
                      />
                    </div>
                    <div className="col-span-7 sm:col-span-4">
                      <label htmlFor={`met-val-${m.id}`} className="block text-[11.5px] font-medium text-slate-500 mb-1">
                        当前数值
                      </label>
                      <input
                        id={`met-val-${m.id}`}
                        type="text"
                        value={m.value}
                        onChange={(e) => updateMetric(m.id, { value: e.target.value })}
                        placeholder="11.4"
                        className="soft-input font-mono-num"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-3">
                      <label htmlFor={`met-unit-${m.id}`} className="block text-[11.5px] font-medium text-slate-500 mb-1">
                        单位
                      </label>
                      <input
                        id={`met-unit-${m.id}`}
                        type="text"
                        value={m.unit}
                        onChange={(e) => updateMetric(m.id, { unit: e.target.value })}
                        placeholder="%"
                        className="soft-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="col-span-7">
                      <label htmlFor={`met-comp-${m.id}`} className="block text-[11.5px] font-medium text-slate-500 mb-1">
                        对比说明（显示在卡片底部）
                      </label>
                      <input
                        id={`met-comp-${m.id}`}
                        type="text"
                        value={m.comparison}
                        onChange={(e) => updateMetric(m.id, { comparison: e.target.value })}
                        placeholder="如：同比 +5.2pp"
                        className="soft-input"
                      />
                    </div>
                    <div className="col-span-5">
                      <label htmlFor={`met-base-${m.id}`} className="block text-[11.5px] font-medium text-slate-500 mb-1">
                        基准值（可选·对比）
                      </label>
                      <input
                        id={`met-base-${m.id}`}
                        type="text"
                        value={m.baseline ?? ''}
                        onChange={(e) => updateMetric(m.id, { baseline: e.target.value })}
                        placeholder="如：6.2"
                        className="soft-input font-mono-num"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addMetric}
              className="liquid-glass-control w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-[13.5px] font-medium text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>新增一项数据指标</span>
            </button>
          </div>
        )}

        {activeSection === 'reflection' && (
          <div className="space-y-7">
            {/* Reflections */}
            <div className="space-y-4">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                  反思复盘
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  用“问题洞察 + 归因与改进举措”体现高阶思考，避免空泛自我批评。
                </p>
              </div>

              <div className="space-y-3.5">
                {report.reflections.map((r, idx) => (
                  <div key={r.id} className="soft-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-[12.5px] font-semibold text-slate-900">
                        复盘 {String(idx + 1).padStart(2, '0')}
                      </span>
                      {report.reflections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeReflection(r.id)}
                          aria-label={`删除复盘 ${idx + 1}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div>
                      <label htmlFor={`ref-issue-${r.id}`} className="block text-[12px] font-medium text-slate-600 mb-1">
                        问题与短板
                      </label>
                      <textarea
                        id={`ref-issue-${r.id}`}
                        rows={2}
                        value={r.issue}
                        onChange={(e) => updateReflection(r.id, { issue: e.target.value })}
                        placeholder="客观描述一个真实暴露的不足或判断偏差"
                        className="soft-input resize-none leading-relaxed"
                      />
                    </div>
                    <div>
                      <label htmlFor={`ref-action-${r.id}`} className="block text-[12px] font-medium text-slate-600 mb-1">
                        归因与改进举措
                      </label>
                      <textarea
                        id={`ref-action-${r.id}`}
                        rows={2}
                        value={r.action}
                        onChange={(e) => updateReflection(r.id, { action: e.target.value })}
                        placeholder="明年通过什么具体机制或习惯避免重演？"
                        className="soft-input resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addReflection}
                className="liquid-glass-control w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-[13.5px] font-medium text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>新增一条复盘</span>
              </button>
            </div>

            <div className="h-[1px] bg-slate-200/70" />

            {/* Next Year Plan */}
            <div className="space-y-4">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                  明年计划（量化节点）
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  按季度或阶段拆解核心目标与可验收的量化里程碑。
                </p>
              </div>

              <div className="space-y-3.5">
                {report.plans.map((p, idx) => (
                  <div key={p.id} className="soft-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-24">
                        <label htmlFor={`plan-q-${p.id}`} className="sr-only">
                          时间节点
                        </label>
                        <input
                          id={`plan-q-${p.id}`}
                          type="text"
                          value={p.quarter}
                          onChange={(e) => updatePlan(p.id, { quarter: e.target.value })}
                          placeholder="Q1"
                          className="soft-input py-1.5 px-2.5 text-[13px] font-mono-num font-semibold"
                        />
                      </div>
                      {report.plans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePlan(p.id)}
                          aria-label={`删除计划节点 ${p.quarter || idx + 1}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div>
                      <label htmlFor={`plan-goal-${p.id}`} className="block text-[12px] font-medium text-slate-600 mb-1">
                        阶段核心动作
                      </label>
                      <input
                        id={`plan-goal-${p.id}`}
                        type="text"
                        value={p.goal}
                        onChange={(e) => updatePlan(p.id, { goal: e.target.value })}
                        placeholder="例如：上线自助增购与阶梯定价引擎"
                        className="soft-input"
                      />
                    </div>
                    <div>
                      <label htmlFor={`plan-target-${p.id}`} className="block text-[12px] font-medium text-slate-600 mb-1">
                        量化验收指标
                      </label>
                      <input
                        id={`plan-target-${p.id}`}
                        type="text"
                        value={p.target}
                        onChange={(e) => updatePlan(p.id, { target: e.target.value })}
                        placeholder="例如：老客自助增购占比达 25%，增收 350 万"
                        className="soft-input"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addPlan}
                className="liquid-glass-control w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-[13.5px] font-medium text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>新增一个规划节点</span>
              </button>
            </div>
          </div>
        )}

        {/* Section Flow Next Step Button */}
        {nextSectionMap[activeSection] && (
          <div className="pt-1 pb-6">
            <button
              type="button"
              onClick={() => onSelectSection(nextSectionMap[activeSection]!.id)}
              className="liquid-glass-control w-full min-h-[44px] px-4 py-2.5 rounded-2xl text-slate-900 text-[13.5px] font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{nextSectionMap[activeSection]!.label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
