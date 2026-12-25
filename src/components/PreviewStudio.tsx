import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Maximize2,
  RotateCcw,
  FileText,
  Clock,
  ArrowRightLeft,
  HelpCircle,
  Sparkles,
  Check,
} from 'lucide-react';
import type { ReviewReport, SlideModel, SlideWarning, ThemeId } from '../types/report';
import { formatDurationZh } from '../core/slideEngine';
import { THEME_LIST, THEMES } from '../core/themes';
import { ScaledSlideFrame } from './SlideCanvas';

interface PreviewStudioProps {
  slides: SlideModel[];
  warnings: SlideWarning[];
  activeSlideIndex: number;
  onSelectSlideIndex: (index: number) => void;
  themeId: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
  report: ReviewReport;
  onUpdateSlideNote: (slideId: string, note: string) => void;
  onResetSlideNote: (slideId: string) => void;
  onAdoptConclusionTitle: (slideId: string, title: string) => void;
  onRestoreOriginalTitle: (slideId: string) => void;
  onOpenPolishCondense: () => void;
  onOpenMobileThemes?: () => void;
}

export const PreviewStudio: React.FC<PreviewStudioProps> = ({
  slides,
  warnings,
  activeSlideIndex,
  onSelectSlideIndex,
  themeId,
  onSelectTheme,
  report,
  onUpdateSlideNote,
  onResetSlideNote,
  onAdoptConclusionTitle,
  onRestoreOriginalTitle,
  onOpenPolishCondense,
  onOpenMobileThemes,
}) => {
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [warningsExpanded, setWarningsExpanded] = useState(false);

  const safeIndex = Math.min(Math.max(0, activeSlideIndex), Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex];
  const theme = THEMES[themeId];
  const hasCustomNote = currentSlide ? Object.prototype.hasOwnProperty.call(report.customNotes, currentSlide.id) : false;

  const totalDeckSeconds = slides.reduce((acc, s) => acc + s.speakerMeta.estimatedSeconds, 0);

  const goPrev = () => onSelectSlideIndex(Math.max(0, safeIndex - 1));
  const goNext = () => onSelectSlideIndex(Math.min(slides.length - 1, safeIndex + 1));

  return (
    <section aria-label="实时幻灯片预览工作台" className="flex flex-col h-full bg-transparent">
      {/* Studio Liquid-Glass Top Bar: Desktop 4-swatch selector + Mobile compact single-row bar */}
      <div className="liquid-glass-bar mx-4 sm:mx-6 mt-4 rounded-full px-4 sm:px-5 py-2 flex items-center justify-between gap-3 shrink-0">
        {/* Desktop Full Theme Swatch Bar */}
        <div className="hidden lg:flex items-center gap-2 flex-wrap" role="radiogroup" aria-label="幻灯片视觉风格">
          {THEME_LIST.map((t) => {
            const selected = t.id === themeId;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelectTheme(t.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[12.5px] font-medium flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'liquid-glass-active text-slate-900'
                    : 'liquid-glass-control text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center -space-x-1" aria-hidden="true">
                  {t.swatchColors.map((hex, i) => (
                    <span
                      key={i}
                      className="w-3 h-3 rounded-full border border-slate-900/15 shadow-2xs"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Compact Current-Theme Trigger */}
        <button
          type="button"
          onClick={onOpenMobileThemes}
          className="lg:hidden liquid-glass-control min-h-[36px] px-3 py-1.5 rounded-xl text-[12.5px] font-medium text-slate-900 flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <span className="flex items-center -space-x-1" aria-hidden="true">
            {theme.swatchColors.map((hex, i) => (
              <span
                key={i}
                className="w-3 h-3 rounded-full border border-slate-900/15"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
          <span>{theme.name}</span>
          <span className="text-slate-400 text-[11.5px]">切换</span>
        </button>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-full liquid-glass-tray shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            aria-label="单页精览模式"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              viewMode === 'single' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>单页</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="全套总览网格"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              viewMode === 'grid' ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            <span>总览 ({slides.length})</span>
          </button>
        </div>
      </div>

      {/* Overflow Auto-Split Warning Strip */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="mx-4 sm:mx-6 mt-3 px-5 py-3 rounded-[24px] bg-amber-50/80 backdrop-blur-md border border-amber-200/70 text-amber-900 shrink-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                字数超限预警：{warnings.length} 处内容已按“一页一观点”自动拆页，保证大屏可读性
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenPolishCondense}
                className="text-[12px] font-semibold underline underline-offset-2 text-amber-900 hover:text-amber-950 whitespace-nowrap cursor-pointer"
              >
                一键精简润色
              </button>
              <button
                type="button"
                onClick={() => setWarningsExpanded((v) => !v)}
                aria-expanded={warningsExpanded}
                className="text-[12px] font-medium text-amber-800 hover:text-amber-950 whitespace-nowrap cursor-pointer"
              >
                {warningsExpanded ? '收起明细' : '查看明细'}
              </button>
            </div>
          </div>

          {warningsExpanded && (
            <ul className="mt-2.5 pt-2.5 border-t border-amber-200/80 space-y-1.5 text-[12px]">
              {warnings.map((w) => {
                const targetIdx = slides.findIndex((s) => s.id === w.slideId);
                return (
                  <li key={w.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong className="font-semibold">{w.sourceLabel}</strong>：{w.reason}
                    </span>
                    {targetIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('single');
                          onSelectSlideIndex(targetIdx);
                        }}
                        className="font-semibold underline underline-offset-2 text-amber-900 whitespace-nowrap cursor-pointer"
                      >
                        定位至第 {targetIdx + 1} 页
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Main Stage */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSelectSlideIndex(idx);
                  setViewMode('single');
                }}
                className={`group text-left rounded-2xl overflow-hidden transition-all cursor-pointer bg-white/90 ${
                  idx === safeIndex
                    ? 'ring-2 ring-slate-900 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.2)]'
                    : 'ring-1 ring-slate-900/10 hover:ring-slate-900/25 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.14)]'
                }`}
              >
                <ScaledSlideFrame
                  slide={s}
                  theme={theme}
                  report={report}
                  pageIndex={idx}
                  totalPages={slides.length}
                />
                <div className="px-3.5 py-2.5 bg-white/95 border-t border-slate-100 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-slate-900 truncate">
                    {String(idx + 1).padStart(2, '0')}. {s.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {s.hasOverflowSplit && <span className="text-[11px] text-amber-700">已拆页</span>}
                    <span className="font-mono-num text-[11px] text-slate-400">
                      {formatDurationZh(s.speakerMeta.estimatedSeconds)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          currentSlide && (
            <>
              {/* Centered 16:9 Slide Frame */}
              <div className="w-full max-w-[920px] mx-auto">
                <div
                  data-testid="active-slide-stage"
                  data-slide-id={currentSlide.id}
                  data-theme={themeId}
                  className="rounded-2xl overflow-hidden shadow-[0_24px_56px_-22px_rgba(15,23,42,0.22),0_0_0_1px_rgba(15,23,42,0.06)]"
                >
                  <ScaledSlideFrame
                    slide={currentSlide}
                    theme={theme}
                    report={report}
                    pageIndex={safeIndex}
                    totalPages={slides.length}
                  />
                </div>

                {/* Slide Pager Bar */}
                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="text-[13px] text-slate-500 flex items-center gap-2 min-w-0">
                    <span className="font-mono-num font-semibold text-slate-900 shrink-0">
                      {String(safeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="truncate text-slate-700 font-medium">{currentSlide.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={safeIndex === 0}
                      aria-label="上一页"
                      className="liquid-glass-control min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={safeIndex === slides.length - 1}
                      aria-label="下一页"
                      className="liquid-glass-control min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Conclusion-First Slide Title Suggestion Bar (Local Rules, Zero API Key) */}
                {currentSlide.conclusionSuggestion && (
                  <div
                    data-testid="conclusion-title-bar"
                    className="mt-3 soft-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 text-[12.5px]">
                        <span className="text-slate-500 mr-1.5">
                          {currentSlide.usingConclusionTitle ? '当前已采用结论式标题：' : '结论式页标题建议（本地生成）：'}
                        </span>
                        <span className="font-semibold text-slate-900 break-words">
                          「{currentSlide.usingConclusionTitle ? currentSlide.title : currentSlide.conclusionSuggestion}」
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {currentSlide.usingConclusionTitle ? (
                        <button
                          type="button"
                          data-testid="restore-original-title-btn"
                          onClick={() => onRestoreOriginalTitle(currentSlide.id)}
                          className="liquid-glass-control min-h-[34px] px-3 py-1 rounded-xl text-[12px] font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>还原原标题</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid="adopt-conclusion-title-btn"
                          onClick={() =>
                            onAdoptConclusionTitle(currentSlide.id, currentSlide.conclusionSuggestion!)
                          }
                          className="liquid-glass-control min-h-[34px] px-3 py-1 rounded-xl text-[12px] font-semibold text-slate-900 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>采用此标题</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Thumbnail Filmstrip */}
              <div className="w-full max-w-[920px] mx-auto">
                <div
                  className="flex items-center gap-2.5 overflow-x-auto thin-scrollbar pb-1.5"
                  role="list"
                  aria-label="幻灯片缩略图目录"
                >
                  {slides.map((s, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSlideIndex(idx)}
                        aria-label={`跳转到第 ${idx + 1} 页：${s.title}`}
                        aria-current={active ? 'page' : undefined}
                        className={`shrink-0 w-[132px] rounded-xl overflow-hidden transition-all text-left cursor-pointer bg-white/90 ${
                          active
                            ? 'ring-2 ring-slate-900 shadow-[0_8px_20px_-8px_rgba(15,23,42,0.24)]'
                            : 'ring-1 ring-slate-900/10 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <ScaledSlideFrame
                          slide={s}
                          theme={theme}
                          report={report}
                          pageIndex={idx}
                          totalPages={slides.length}
                        />
                        <div className="px-2 py-1.5 bg-white text-[11px] text-slate-700 font-medium truncate border-t border-slate-100">
                          {String(idx + 1).padStart(2, '0')} {s.shortLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Enhanced Speaker Notes Panel (Script + Duration + Transition + Q&A, written into PPTX Notes) */}
              <div className="w-full max-w-[920px] mx-auto soft-card rounded-2xl p-4 sm:p-5 mb-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-900">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <label htmlFor="speaker-notes-input">本页讲稿与 Q&amp;A（同步写入 .pptx 备注）</label>
                  </div>

                  <div className="flex items-center gap-3 text-[12px]">
                    <span
                      data-testid="speaker-duration"
                      className="inline-flex items-center gap-1 font-mono-num text-slate-600 bg-slate-100/90 px-2.5 py-1 rounded-lg"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>本页 {formatDurationZh(currentSlide.speakerMeta.estimatedSeconds)}</span>
                      <span className="text-slate-300 mx-0.5">/</span>
                      <span>全篇 {formatDurationZh(totalDeckSeconds)}</span>
                    </span>
                    {hasCustomNote && (
                      <button
                        type="button"
                        onClick={() => onResetSlideNote(currentSlide.id)}
                        className="text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>恢复自动讲稿</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Editable Primary Script */}
                <div>
                  <div className="text-[11.5px] font-medium text-slate-500 mb-1.5">主讲词（可自由微调）</div>
                  <textarea
                    id="speaker-notes-input"
                    rows={3}
                    value={currentSlide.speakerNotes}
                    onChange={(e) => onUpdateSlideNote(currentSlide.id, e.target.value)}
                    className="soft-input text-[13px] leading-relaxed text-slate-700 resize-none"
                  />
                </div>

                {/* Transition Sentence */}
                {currentSlide.speakerMeta.transition && (
                  <div
                    data-testid="speaker-transition"
                    className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5 flex items-start gap-2.5"
                  >
                    <ArrowRightLeft className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div className="text-[12.5px] leading-relaxed">
                      <span className="font-semibold text-slate-800 mr-1.5">转场过渡句：</span>
                      <span className="text-slate-600">{currentSlide.speakerMeta.transition}</span>
                    </div>
                  </div>
                )}

                {/* Anticipated Boss/Executive Q&A */}
                {currentSlide.speakerMeta.qaList.length > 0 && (
                  <div data-testid="speaker-qa-list" className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700">
                      <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                      <span>预判提问与回答要点 Q&amp;A（{currentSlide.speakerMeta.qaList.length} 题）</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {currentSlide.speakerMeta.qaList.map((qa, qIdx) => (
                        <div
                          key={qIdx}
                          className="rounded-xl bg-white/85 border border-slate-200/70 px-3.5 py-2.5 text-[12.5px] space-y-1"
                        >
                          <div className="font-semibold text-slate-900">
                            <span className="font-mono-num text-sky-700 mr-1.5">Q{qIdx + 1}.</span>
                            {qa.question}
                          </div>
                          <div className="text-slate-600 leading-relaxed pl-6">
                            <span className="font-medium text-slate-700 mr-1">回答要点：</span>
                            {qa.answer}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )
        )}
      </div>
    </section>
  );
};
