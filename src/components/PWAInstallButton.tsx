import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[36px] px-3 py-1.5 text-[12.5px] font-medium text-slate-800 liquid-glass-control rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span>安装到桌面</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[36px] px-3 py-1.5 text-[12.5px] font-medium text-slate-800 liquid-glass-control rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>添加到主屏幕</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 backdrop-blur-md p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white/72 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 p-6 shadow-[0_32px_72px_-28px_rgba(90,120,135,0.5)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 id="ios-install-title" className="text-[16px] font-semibold tracking-[0.01em] text-slate-900">
                  添加「述职册」到主屏幕
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="关闭安装指引"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-[13px] text-slate-600 leading-relaxed space-y-1.5 list-decimal pl-4">
                <li>点击 Safari 底部工具栏的<strong>分享</strong>按钮。</li>
                <li>向上滑动菜单，选择<strong>添加到主屏幕</strong>。</li>
                <li>点击右上角<strong>添加</strong>，即可像原生 App 一样离线使用。</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="liquid-glass-btn-dark w-full min-h-[40px] rounded-xl text-[13.5px] font-medium cursor-pointer"
              >
                知道了
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
