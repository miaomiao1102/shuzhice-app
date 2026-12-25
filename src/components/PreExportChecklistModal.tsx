import React from 'react';
import { X, CheckCircle2, AlertTriangle, ArrowUpRight, Download, Loader2 } from 'lucide-react';
import type { EditorSectionId } from '../types/report';
import type { ExportChecklistItem } from '../core/reviewAudit';

interface PreExportChecklistModalProps {
  open: boolean;
  items: ExportChecklistItem[];
  onClose: () => void;
  onJumpToSection: (section: EditorSectionId) => void;
  onConfirmExport: () => void;
  exporting: boolean;
  slideCount: number;
  themeName: string;
}

export const PreExportChecklistModal: React.FC<PreExportChecklistModalProps> = ({
  open,
  items,
  onClose,
  onJumpToSection,
  onConfirmExport,
  exporting,
  slideCount,
  themeName,
}) => {
  if (!open) return null;

  const warnCount = items.filter((item) => item.status === 'warn').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-export-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/25 backdrop-blur-md p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] flex flex-col bg-white/72 backdrop-blur-2xl backdrop-saturate-150 rounded-t-3xl sm:rounded-2xl border border-white shadow-[0_32px_72px_-28px_rgba(90,120,135,0.5),0_0_0_0.5px_rgba(255,255,255,0.8)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between bg-white/80">
          <div>
            <h2 id="pre-export-title" className="text-[17px] font-semibold tracking-[0.01em] text-slate-900">
              下载前内容检查清单
            </h2>
            <p className="text-[12.5px] text-slate-500 mt-0.5">
              即将导出 {slideCount} 页 · {themeName} · 含每页讲稿与 Q&amp;A 备注
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭检查清单"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Strip */}
        <div
          className={`px-5 py-3 text-[13px] border-b flex items-center gap-2.5 ${
            warnCount > 0
              ? 'bg-amber-50/90 border-amber-200/70 text-amber-900'
              : 'bg-emerald-50/90 border-emerald-200/70 text-emerald-900'
          }`}
        >
          {warnCount > 0 ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                检测到 <strong>{warnCount}</strong> 项待完善提示，可一键跳去补充，也可直接确认下载。
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>全部核验项均已达标，内容结构与量化数据完整，可直接导出 .pptx。</span>
            </>
          )}
        </div>

        {/* Checklist Items */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-3 bg-slate-50/50">
          {items.map((item) => {
            const isWarn = item.status === 'warn';
            return (
              <div
                key={item.id}
                data-testid={`checklist-item-${item.id}`}
                data-status={item.status}
                className={`rounded-2xl p-4 border transition-colors ${
                  isWarn
                    ? 'bg-amber-50/85 border-amber-300/80 shadow-[0_4px_14px_-8px_rgba(180,83,9,0.18)]'
                    : 'bg-white/90 border-slate-200/75 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.06)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isWarn ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-semibold text-slate-900">{item.label}</span>
                        {isWarn && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-200/75 text-amber-900">
                            缺项提示
                          </span>
                        )}
                      </div>
                      <p className={`text-[12.5px] leading-relaxed mt-1 ${isWarn ? 'text-amber-900/85' : 'text-slate-600'}`}>
                        {item.detail}
                      </p>
                    </div>
                  </div>

                  {isWarn && (
                    <button
                      type="button"
                      onClick={() => onJumpToSection(item.section)}
                      className="liquid-glass-control shrink-0 min-h-[34px] px-3 py-1.5 rounded-xl text-[12px] font-semibold text-amber-950 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <span>{item.actionLabel || '去补充'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200/70 bg-white/90 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="liquid-glass-control min-h-[42px] px-4 py-2 rounded-xl text-[13.5px] font-medium text-slate-700 cursor-pointer whitespace-nowrap"
          >
            返回完善
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={onConfirmExport}
            data-testid="confirm-export-pptx"
            className="liquid-glass-btn-dark min-h-[42px] px-5 py-2 rounded-xl text-[13.5px] font-medium inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting ? '正在本地生成...' : warnCount > 0 ? '确认继续下载 .pptx' : '立即下载 .pptx'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
