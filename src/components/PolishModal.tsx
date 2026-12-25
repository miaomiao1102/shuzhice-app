import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Check,
  AlertCircle,
  AlertTriangle,
  Loader2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import type { ByokConfig, ReviewReport } from '../types/report';
import {
  applySelectedPolishChanges,
  polishReportLocal,
  polishReportWithByok,
  type PolishChange,
  type PolishResult,
} from '../core/localPolish';

interface PolishModalProps {
  open: boolean;
  onClose: () => void;
  report: ReviewReport;
  byokConfig: ByokConfig;
  onChangeByokConfig: (config: ByokConfig) => void;
  onApplyReport: (updated: ReviewReport) => void;
  initialCondense?: boolean;
}

const NUMBER_SPLIT_REGEX = /([+-]?\d+(?:,\d{3})*(?:\.\d+)?(?:%|pp|万|亿|倍|天|小时|分钟|家|套|名|项|年|个月|\+)?)/g;

function normalizeToken(tok: string): string {
  return tok.replace(/,/g, '').trim();
}

/**
 * Highlights added/removed/changed numeric tokens in crimson red inside before/after prose.
 */
function renderWithRedNumbers(text: string, flaggedTokens: string[], isBefore: boolean): React.ReactNode {
  if (!text || flaggedTokens.length === 0) return text;
  const flaggedSet = new Set(flaggedTokens.map(normalizeToken));
  const parts = text.split(NUMBER_SPLIT_REGEX);
  return parts.map((part, i) => {
    if (i % 2 === 1 && flaggedSet.has(normalizeToken(part))) {
      return (
        <mark
          key={i}
          className={`px-1 py-0.5 rounded font-mono-num font-semibold not-italic ${
            isBefore
              ? 'bg-red-100 text-red-700 ring-1 ring-red-300'
              : 'bg-red-600 text-white'
          }`}
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const PolishModal: React.FC<PolishModalProps> = ({
  open,
  onClose,
  report,
  byokConfig,
  onChangeByokConfig,
  onApplyReport,
  initialCondense = false,
}) => {
  const [mode, setMode] = useState<'local' | 'byok'>('local');
  const [condenseOverflow, setCondenseOverflow] = useState(initialCondense);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<PolishResult | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      setCondenseOverflow(initialCondense);
      setPreviewResult(null);
      setConfirmedIds(new Set());
      setErrorMsg(null);
    }
  }, [open, initialCondense]);

  const initConfirmationState = (res: PolishResult) => {
    setPreviewResult(res);
    // Strict safety rule: ALL changes start unchecked so the user explicitly confirms each item,
    // especially any change with numeric diffs.
    setConfirmedIds(new Set());
  };

  const numberDiffCount = useMemo(
    () => (previewResult ? previewResult.changes.filter((c) => c.numberDiff.hasNumberDiff).length : 0),
    [previewResult]
  );

  const safeChangeIds = useMemo(
    () => (previewResult ? previewResult.changes.filter((c) => !c.numberDiff.hasNumberDiff).map((c) => c.id) : []),
    [previewResult]
  );

  if (!open) return null;

  const runLocalPolish = () => {
    setErrorMsg(null);
    const res = polishReportLocal(report, condenseOverflow);
    initConfirmationState(res);
  };

  const runByokPolish = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await polishReportWithByok(report, byokConfig, condenseOverflow);
      initConfirmationState(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '自定义接口调用失败，请检查配置或改用本地规则润色。');
    } finally {
      setLoading(false);
    }
  };

  const toggleConfirm = (id: string) => {
    setConfirmedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAllSafe = () => {
    setConfirmedIds((prev) => {
      const next = new Set(prev);
      safeChangeIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const clearAllConfirm = () => {
    setConfirmedIds(new Set());
  };

  const handleApply = () => {
    if (!previewResult || confirmedIds.size === 0) return;
    const selectivelyUpdated = applySelectedPolishChanges(report, previewResult.changes, confirmedIds);
    onApplyReport(selectivelyUpdated);
    setPreviewResult(null);
    setConfirmedIds(new Set());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="polish-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/25 backdrop-blur-md p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-2xl max-h-[88vh] flex flex-col bg-white/72 backdrop-blur-2xl backdrop-saturate-150 rounded-t-3xl sm:rounded-2xl border border-white shadow-[0_32px_72px_-28px_rgba(90,120,135,0.5),0_0_0_0.5px_rgba(255,255,255,0.8)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between bg-white/85">
          <div>
            <h2 id="polish-modal-title" className="text-[17px] font-semibold tracking-[0.01em] text-slate-900">
              述职文案润色与数字核验
            </h2>
            <p className="text-[12.5px] text-slate-500 mt-0.5">
              默认离线本地规则引擎；润色后程序自动比对全部数字，变动项标红并需逐项勾选确认后才写入。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭润色弹窗"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-4 bg-slate-50/55">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full liquid-glass-tray">
            <button
              type="button"
              onClick={() => {
                setMode('local');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                mode === 'local' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              本地规则润色（离线推荐）
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('byok');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                mode === 'byok' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              自定义 API Key（浏览器直连）
            </button>
          </div>

          {/* Condense Toggle */}
          <label className="soft-card flex items-start gap-3 p-3.5 rounded-2xl cursor-pointer">
            <input
              type="checkbox"
              checked={condenseOverflow}
              onChange={(e) => setCondenseOverflow(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-slate-900"
            />
            <div className="text-[13px]">
              <div className="font-medium text-slate-900">同时压缩超限字数，减少自动拆页</div>
              <div className="text-slate-500 text-[12px] mt-0.5">
                若压缩导致原有数字被截断或删减，下方清单会自动标红提醒，未确认不会写入。
              </div>
            </div>
          </label>

          {mode === 'local' ? (
            <div className="soft-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>零密钥本地规则引擎</span>
              </div>
              <p className="text-[12.5px] leading-relaxed text-slate-600">
                在您的浏览器本地执行：剔除“其实、我觉得、大概、然后就是”等口语冗余词，将弱动词升级为克制的业务表达，并规范标点间距。
              </p>
              <button
                type="button"
                onClick={runLocalPolish}
                className="liquid-glass-btn-dark min-h-[40px] px-4 py-2 rounded-xl text-[13px] font-medium cursor-pointer"
              >
                生成本地润色建议
              </button>
            </div>
          ) : (
            <div className="soft-card rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-slate-600" />
                <span>OpenAI 兼容接口配置（仅浏览器直连）</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="byok-endpoint" className="block text-[12px] font-medium text-slate-600 mb-1">
                    API Endpoint (Chat Completions)
                  </label>
                  <input
                    id="byok-endpoint"
                    type="url"
                    value={byokConfig.endpoint}
                    onChange={(e) => onChangeByokConfig({ ...byokConfig, endpoint: e.target.value })}
                    placeholder="https://api.openai.com/v1/chat/completions"
                    className="soft-input font-mono-num text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor="byok-model" className="block text-[12px] font-medium text-slate-600 mb-1">
                    模型名称
                  </label>
                  <input
                    id="byok-model"
                    type="text"
                    value={byokConfig.model}
                    onChange={(e) => onChangeByokConfig({ ...byokConfig, model: e.target.value })}
                    placeholder="gpt-4o-mini / deepseek-chat"
                    className="soft-input font-mono-num text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="byok-key" className="block text-[12px] font-medium text-slate-600 mb-1">
                  个人 API Key（绝不上传至任何中转服务器）
                </label>
                <input
                  id="byok-key"
                  type="password"
                  autoComplete="off"
                  value={byokConfig.apiKey}
                  onChange={(e) => onChangeByokConfig({ ...byokConfig, apiKey: e.target.value })}
                  placeholder="sk-..."
                  className="soft-input font-mono-num text-[13px]"
                />
              </div>

              <label className="flex items-center gap-2 text-[12px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={byokConfig.rememberInBrowser}
                  onChange={(e) =>
                    onChangeByokConfig({ ...byokConfig, rememberInBrowser: e.target.checked })
                  }
                  className="w-4 h-4 accent-slate-900"
                />
                <span>仅保存在当前浏览器的 localStorage（公共电脑请勿勾选）</span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={runByokPolish}
                  className="liquid-glass-btn-dark min-h-[40px] px-4 py-2 rounded-xl text-[13px] font-medium disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? '正在润色...' : '调用自定义模型润色'}</span>
                </button>
                <button
                  type="button"
                  onClick={runLocalPolish}
                  className="liquid-glass-control min-h-[40px] px-3.5 py-2 rounded-xl text-[13px] font-medium text-slate-700 cursor-pointer"
                >
                  改用本地规则兜底
                </button>
              </div>
            </div>
          )}

          {/* Error Notice */}
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-[13px] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p>{errorMsg}</p>
                <button
                  type="button"
                  onClick={runLocalPolish}
                  className="text-[12.5px] font-semibold underline underline-offset-2 cursor-pointer"
                >
                  一键改用本地规则润色兜底
                </button>
              </div>
            </div>
          )}

          {/* Preview Changes Diff with Mandatory Per-Item Confirmation & Red Number Alert */}
          {previewResult && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-slate-900">
                    润色变更核验清单（共 {previewResult.changes.length} 处 · 已确认 {confirmedIds.size} 处）
                  </h3>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    必须逐项勾选确认后才会写入草稿，未勾选的修改绝不生效。
                  </p>
                </div>
                {previewResult.changes.length > 0 && (
                  <div className="flex items-center gap-2">
                    {safeChangeIds.length > 0 && (
                      <button
                        type="button"
                        onClick={selectAllSafe}
                        className="liquid-glass-control px-2.5 py-1 rounded-lg text-[12px] font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                      >
                        勾选全部无数字变动项 ({safeChangeIds.length})
                      </button>
                    )}
                    {confirmedIds.size > 0 && (
                      <button
                        type="button"
                        onClick={clearAllConfirm}
                        className="text-[12px] text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        取消全选
                      </button>
                    )}
                  </div>
                )}
              </div>

              {numberDiffCount > 0 && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl border border-red-300 bg-red-50/95 text-red-800 text-[12.5px] flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>
                    检测到 <strong>{numberDiffCount}</strong> 处变更涉及<strong>数字变动 / 新增 / 消失</strong>，已在下方标红。请仔细核对原始事实后再决定是否单独勾选确认！
                  </span>
                </div>
              )}

              {previewResult.changes.length === 0 ? (
                <div className="soft-card p-4 rounded-2xl text-[13px] text-slate-600">
                  当前文案已经精炼克制，未检测到口语冗余或超限句子。如需进一步压缩字数，可勾选上方“同时压缩超限字数”。
                </div>
              ) : (
                <div className="space-y-2.5">
                  {previewResult.changes.map((c: PolishChange) => {
                    const checked = confirmedIds.has(c.id);
                    const hasNumDiff = c.numberDiff.hasNumberDiff;
                    const beforeFlagged = [
                      ...c.numberDiff.removed,
                      ...c.numberDiff.changed.map((p) => p.from),
                    ];
                    const afterFlagged = [
                      ...c.numberDiff.added,
                      ...c.numberDiff.changed.map((p) => p.to),
                    ];

                    return (
                      <div
                        key={c.id}
                        data-testid={`polish-change-${c.id}`}
                        data-has-number-diff={hasNumDiff ? 'true' : 'false'}
                        className={`rounded-2xl p-4 border transition-all text-[13px] space-y-2.5 ${
                          hasNumDiff
                            ? 'bg-red-50/65 border-red-300 shadow-[0_4px_16px_-10px_rgba(220,38,38,0.22)]'
                            : checked
                              ? 'bg-white border-slate-900/25 shadow-sm'
                              : 'bg-white/90 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2.5 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleConfirm(c.id)}
                              className={`mt-0.5 w-4 h-4 shrink-0 ${hasNumDiff ? 'accent-red-600' : 'accent-slate-900'}`}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-slate-900">{c.fieldLabel}</span>
                                <span className="text-[11.5px] text-slate-500">{c.reason}</span>
                                {hasNumDiff && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-red-600 text-white">
                                    数字变动 · 需核实
                                  </span>
                                )}
                              </div>
                            </div>
                          </label>
                          <span className={`text-[11.5px] font-medium shrink-0 ${checked ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {checked ? '已确认应用' : '未确认'}
                          </span>
                        </div>

                        {hasNumDiff && (
                          <div className="rounded-xl bg-red-100/80 border border-red-200 px-3 py-2 text-[12px] text-red-800 space-y-0.5">
                            {c.numberDiff.changed.length > 0 && (
                              <div>
                                变动数字：
                                {c.numberDiff.changed.map((ch, idx) => (
                                  <span key={idx} className="font-mono-num font-semibold mx-1">
                                    {ch.from} → {ch.to}
                                  </span>
                                ))}
                              </div>
                            )}
                            {c.numberDiff.removed.length > 0 && (
                              <div>
                                消失数字：
                                <span className="font-mono-num font-semibold ml-1">
                                  {c.numberDiff.removed.join('、')}
                                </span>
                              </div>
                            )}
                            {c.numberDiff.added.length > 0 && (
                              <div>
                                新增数字：
                                <span className="font-mono-num font-semibold ml-1">
                                  {c.numberDiff.added.join('、')}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="space-y-1.5 pl-6">
                          <div className="text-slate-500 text-[12.5px] leading-relaxed">
                            <span className="text-[11px] font-medium text-slate-400 mr-1.5">原文</span>
                            <span className="line-through decoration-slate-300">
                              {renderWithRedNumbers(c.before, beforeFlagged, true)}
                            </span>
                          </div>
                          <div className="text-slate-900 font-medium text-[13px] leading-relaxed">
                            <span className="text-[11px] font-medium text-emerald-700 mr-1.5">润色</span>
                            <span>{renderWithRedNumbers(c.after, afterFlagged, false)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200/70 bg-white/90 flex items-center justify-between gap-2.5">
          <span className="text-[12px] text-slate-500">
            {previewResult
              ? confirmedIds.size > 0
                ? `仅写入已勾选的 ${confirmedIds.size} 项修改`
                : '请先勾选确认需要应用的条目'
              : '润色结果不会自动覆盖原文'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="liquid-glass-control min-h-[40px] px-4 py-2 rounded-xl text-[13px] font-medium text-slate-700 cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!previewResult || confirmedIds.size === 0}
              onClick={handleApply}
              data-testid="apply-confirmed-polish"
              className="liquid-glass-btn-dark min-h-[40px] px-4 py-2 rounded-xl text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>应用已确认项 ({confirmedIds.size})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
