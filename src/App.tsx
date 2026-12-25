import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Loader2,
  PenLine,
  Presentation,
  Palette,
  Wand2,
  Check,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import type { ByokConfig, EditorSectionId, ReviewReport, ThemeId } from './types/report';
import { createDemoReport, createEmptyReport } from './core/demoData';
import { generateDeck } from './core/slideEngine';
import { auditReportForExport } from './core/reviewAudit';
import { THEME_LIST, THEMES } from './core/themes';
import {
  loadByokConfig,
  loadDraft,
  loadTheme,
  saveByokConfig,
  saveDraft,
  saveTheme,
} from './core/storage';
// pptxExport (PptxGenJS) is dynamically imported on export to keep first paint light.
import { EditorPanel } from './components/EditorPanel';
import { PreviewStudio } from './components/PreviewStudio';
import { PolishModal } from './components/PolishModal';
import { PreExportChecklistModal } from './components/PreExportChecklistModal';
import { LiquidGlassFilter } from './components/LiquidGlassFilter';
import { ScaledSlideFrame } from './components/SlideCanvas';

type MobileTab = 'edit' | 'preview' | 'themes';

const NAV_SECTIONS: Array<{ id: EditorSectionId; label: string }> = [
  { id: 'profile', label: '基础定调' },
  { id: 'achievements', label: '核心成果' },
  { id: 'metrics', label: '数据亮点' },
  { id: 'reflection', label: '复盘计划' },
];

function formatSaveTime(ts: number | null): string {
  if (!ts) return '已存本地';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `本地草稿 ${hh}:${mm}:${ss}`;
}

export default function App() {
  const initialDraft = useMemo(() => loadDraft(), []);
  const [report, setReport] = useState<ReviewReport>(initialDraft.report);
  const [savedAt, setSavedAt] = useState<number | null>(initialDraft.savedAt);
  const [themeId, setThemeId] = useState<ThemeId>(() => loadTheme());
  const [byokConfig, setByokConfig] = useState<ByokConfig>(() => loadByokConfig());

  const [activeSection, setActiveSection] = useState<EditorSectionId>('profile');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');

  const [polishOpen, setPolishOpen] = useState(false);
  const [polishCondenseInit, setPolishCondenseInit] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done' | 'error'>('idle');
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const deck = useMemo(() => generateDeck(report), [report]);
  const checklistItems = useMemo(() => auditReportForExport(report), [report]);
  const theme = THEMES[themeId];

  // Auto-save draft to localStorage whenever report changes
  useEffect(() => {
    const ts = saveDraft(report);
    setSavedAt(ts);
  }, [report]);

  // Persist active theme
  useEffect(() => {
    saveTheme(themeId);
  }, [themeId]);

  // Persist optional BYOK config if user opted in
  const handleUpdateByokConfig = useCallback((next: ByokConfig) => {
    setByokConfig(next);
    saveByokConfig(next);
  }, []);

  // Keep slide index within bounds when deck length changes
  useEffect(() => {
    setActiveSlideIndex((prev) => Math.min(prev, Math.max(0, deck.slides.length - 1)));
  }, [deck.slides.length]);

  // Keyboard arrow navigation for slides when not typing in an input/textarea
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        setActiveSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveSlideIndex((i) => Math.min(deck.slides.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deck.slides.length]);

  const handleSelectSection = useCallback(
    (section: EditorSectionId) => {
      setActiveSection(section);
      const matchingSlideIdx = deck.slides.findIndex((s) => s.section === section);
      if (matchingSlideIdx >= 0) {
        setActiveSlideIndex(matchingSlideIdx);
      }
    },
    [deck.slides]
  );

  const handleJumpFromChecklist = useCallback(
    (section: EditorSectionId) => {
      setChecklistOpen(false);
      setMobileTab('edit');
      handleSelectSection(section);
    },
    [handleSelectSection]
  );

  const handleFillDemo = useCallback(() => {
    setConfirmingClear(false);
    setReport(createDemoReport());
    setActiveSlideIndex(0);
  }, []);

  const handleConfirmClear = useCallback(() => {
    setConfirmingClear(false);
    setReport(createEmptyReport());
    setActiveSection('profile');
    setActiveSlideIndex(0);
  }, []);

  const handleUpdateSlideNote = useCallback((slideId: string, note: string) => {
    setReport((prev) => ({
      ...prev,
      customNotes: {
        ...prev.customNotes,
        [slideId]: note,
      },
    }));
  }, []);

  const handleResetSlideNote = useCallback((slideId: string) => {
    setReport((prev) => {
      const nextNotes = { ...prev.customNotes };
      delete nextNotes[slideId];
      return { ...prev, customNotes: nextNotes };
    });
  }, []);

  const handleAdoptConclusionTitle = useCallback((slideId: string, title: string) => {
    setReport((prev) => ({
      ...prev,
      customTitles: {
        ...(prev.customTitles ?? {}),
        [slideId]: title,
      },
    }));
  }, []);

  const handleRestoreOriginalTitle = useCallback((slideId: string) => {
    setReport((prev) => {
      const nextTitles = { ...(prev.customTitles ?? {}) };
      delete nextTitles[slideId];
      return { ...prev, customTitles: nextTitles };
    });
  }, []);

  const handleExportPptx = useCallback(async () => {
    if (exportState === 'exporting') return;
    setExportState('exporting');
    setExportMessage(null);
    try {
      const { exportDeckToPptx } = await import('./core/pptxExport');
      const fileName = await exportDeckToPptx(deck.slides, report, theme);
      setChecklistOpen(false);
      setExportState('done');
      setExportMessage(`已导出：${fileName}（含每页讲稿、时长与预判 Q&A）`);
      window.setTimeout(() => {
        setExportState('idle');
      }, 3200);
    } catch (err) {
      setExportState('error');
      setExportMessage(err instanceof Error ? err.message : 'PPTX 导出失败，请重试。');
    }
  }, [deck.slides, exportState, report, theme]);

  const coverSlide = deck.slides[0];

  return (
    <div className="min-h-screen lg:h-screen flex flex-col app-ambient-canvas text-slate-900">
      {/* Shared SVG Liquid Glass Optical Refraction Filter */}
      <LiquidGlassFilter />

      {/* Strict 3-Zone Luminous Liquid-Glass Top Bar */}
      <header className="sticky top-3 z-30 mx-3 sm:mx-5 mt-3 h-[60px] lg:h-[64px] px-5 sm:px-6 rounded-full liquid-glass-bar flex items-center justify-between gap-6 shrink-0">
        {/* Zone 1: Restrained Editorial Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveSlideIndex(0);
          }}
          className="flex items-baseline gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="font-serif-editorial text-[20px] font-bold tracking-[0.01em] text-slate-900">
            述职册
          </span>
          <span className="hidden xl:inline text-[12px] font-medium text-slate-400">
            纯本地 · 免费无水印
          </span>
        </a>

        {/* Zone 2: Single Desktop Section Switcher (Zero Duplication with Left Panel) */}
        <nav
          aria-label="主编辑模块导航"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full liquid-glass-tray"
        >
          {NAV_SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            const hasSectionWarn = deck.warnings.some((w) => w.section === sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`min-h-[36px] px-4 py-1 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                  active ? 'liquid-glass-active text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{sec.label}</span>
                {hasSectionWarn && (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-label="存在拆页提示" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Liquid-Glass Primary Action (Opens Pre-Export Checklist) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setChecklistOpen(true)}
            disabled={exportState === 'exporting'}
            data-testid="open-export-checklist-btn"
            className="liquid-glass-btn-dark min-h-[42px] px-5 py-2 rounded-full text-[13px] font-medium inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exportState === 'exporting' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : exportState === 'done' ? (
              <Check className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {exportState === 'exporting'
                ? '正在生成...'
                : exportState === 'done'
                  ? '已下载 PPTX'
                  : '导出 PPTX'}
            </span>
          </button>
        </div>
      </header>

      {/* Non-intrusive Export Notification Bar */}
      {exportMessage && (
        <div
          role="status"
          className={`mx-3 sm:mx-5 mt-3 px-5 py-2.5 rounded-full text-[12.5px] flex items-center justify-between gap-3 border shrink-0 backdrop-blur-md ${
            exportState === 'error'
              ? 'bg-red-50/95 border-red-200 text-red-800'
              : 'bg-emerald-50/95 border-emerald-200 text-emerald-900'
          }`}
        >
          <span className="flex items-center gap-2">
            {exportState === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{exportMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="text-[12px] underline underline-offset-2 shrink-0 cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[460px_1fr] xl:grid-cols-[490px_1fr] pb-[104px] lg:pb-0">
        {/* Left Pane */}
        <div
          className={`lg:block lg:h-full lg:overflow-hidden  ${
            mobileTab === 'edit' ? 'block flex-1' : 'hidden'
          }`}
        >
          <EditorPanel
            report={report}
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
            onChangeReport={setReport}
            warnings={deck.warnings}
            onOpenPolish={() => {
              setPolishCondenseInit(false);
              setPolishOpen(true);
            }}
            onFillDemo={handleFillDemo}
            onRequestClear={() => setConfirmingClear(true)}
            confirmingClear={confirmingClear}
            onCancelClear={() => setConfirmingClear(false)}
            onConfirmClear={handleConfirmClear}
            savedLabel={formatSaveTime(savedAt)}
          />
        </div>

        {/* Right Pane */}
        <div
          className={`lg:block lg:h-full lg:overflow-hidden ${
            mobileTab === 'preview' ? 'block flex-1' : 'hidden'
          }`}
        >
          <PreviewStudio
            slides={deck.slides}
            warnings={deck.warnings}
            activeSlideIndex={activeSlideIndex}
            onSelectSlideIndex={setActiveSlideIndex}
            themeId={themeId}
            onSelectTheme={setThemeId}
            report={report}
            onUpdateSlideNote={handleUpdateSlideNote}
            onResetSlideNote={handleResetSlideNote}
            onAdoptConclusionTitle={handleAdoptConclusionTitle}
            onRestoreOriginalTitle={handleRestoreOriginalTitle}
            onOpenPolishCondense={() => {
              setPolishCondenseInit(true);
              setPolishOpen(true);
            }}
            onOpenMobileThemes={() => setMobileTab('themes')}
          />
        </div>

        {/* Mobile Dedicated Theme Gallery View */}
        {mobileTab === 'themes' && (
          <section
            aria-label="移动端主题风格选择"
            className="lg:hidden flex-1 px-5 py-7 space-y-5"
          >
            <div>
              <h2 className="text-[20px] font-semibold tracking-[0.01em] text-slate-900">
                选择述职视觉风格
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                预览页与导出 .pptx 文件将实时同步所选配色与排版体系。
              </p>
            </div>

            <div className="space-y-4">
              {THEME_LIST.map((t) => {
                const selected = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setThemeId(t.id);
                      setMobileTab('preview');
                    }}
                    className={`w-full text-left rounded-2xl overflow-hidden transition-all cursor-pointer bg-white/95 ${
                      selected
                        ? 'ring-2 ring-slate-700/50 shadow-[0_20px_44px_-20px_rgba(90,120,135,0.45)]'
                        : 'ring-1 ring-white/70 shadow-[0_16px_36px_-22px_rgba(90,120,135,0.4)]'
                    }`}
                  >
                    {coverSlide && (
                      <ScaledSlideFrame
                        slide={coverSlide}
                        theme={t}
                        report={report}
                        pageIndex={0}
                        totalPages={deck.slides.length}
                      />
                    )}
                    <div className="px-5 py-4 bg-white/85 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <div className="text-[14px] font-semibold text-slate-900">{t.name}</div>
                        <div className="text-[12px] text-slate-500 mt-0.5">{t.subtitle}</div>
                      </div>
                      <span className="text-[12.5px] font-medium text-slate-900">
                        {selected ? '当前使用' : '切换并预览'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Fixed Liquid-Glass Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="移动端底部导航"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 h-[68px] px-2 rounded-full liquid-glass-bar grid grid-cols-4 items-stretch"
      >
        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`my-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
            mobileTab === 'edit' ? 'liquid-glass-active text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <PenLine className="w-[19px] h-[19px]" />
          <span className="text-[11px]">编辑</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`my-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
            mobileTab === 'preview' ? 'liquid-glass-active text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <Presentation className="w-[19px] h-[19px]" />
          <span className="text-[11px]">预览 ({deck.slides.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('themes')}
          className={`my-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
            mobileTab === 'themes' ? 'liquid-glass-active text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <Palette className="w-[19px] h-[19px]" />
          <span className="text-[11px]">风格</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPolishCondenseInit(deck.warnings.length > 0);
            setPolishOpen(true);
          }}
          className="my-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-slate-900 cursor-pointer transition-all"
        >
          <Wand2 className="w-[19px] h-[19px]" />
          <span className="text-[11px]">润色</span>
        </button>
      </nav>

      {/* Pre-Export Checklist Modal */}
      <PreExportChecklistModal
        open={checklistOpen}
        items={checklistItems}
        onClose={() => setChecklistOpen(false)}
        onJumpToSection={handleJumpFromChecklist}
        onConfirmExport={handleExportPptx}
        exporting={exportState === 'exporting'}
        slideCount={deck.slides.length}
        themeName={theme.name}
      />

      {/* Polish Modal with Red Number Diff + Per-Item Confirmation */}
      <PolishModal
        open={polishOpen}
        onClose={() => setPolishOpen(false)}
        report={report}
        byokConfig={byokConfig}
        onChangeByokConfig={handleUpdateByokConfig}
        onApplyReport={(updated) => setReport({ ...updated, isDemo: false })}
        initialCondense={polishCondenseInit}
      />
    </div>
  );
}
