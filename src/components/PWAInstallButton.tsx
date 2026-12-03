import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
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
        className="w-full glass-card rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-primary hover:bg-white/10 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pasang TabungKu ke Layar Utama</span>
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary">
          <Download className="w-3 h-3" aria-hidden="true" />
          <span>Install</span>
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full glass-card rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-primary hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Pasang TabungKu di iPhone / iPad</span>
          </span>
          <span className="text-on-surface-muted">Panduan →</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[60] bg-dark-pine/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#14241A] border border-[#B6C6A9]/35 p-5 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-lg font-semibold text-on-surface">
                  Pasang di Layar Utama
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup"
                  className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                1. Ketuk ikon <strong className="text-on-surface">Bagikan (Share)</strong> di bilah Safari.
                <br />
                2. Gulir ke bawah dan pilih{' '}
                <strong className="text-on-surface">Tambah ke Layar Utama (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
