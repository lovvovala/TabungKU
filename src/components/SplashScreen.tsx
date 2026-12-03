import React, { useEffect, useState } from 'react';
import { TabungKuEmblem, TabungKuWordmark } from './TabungKuLogo';

interface SplashScreenProps {
  userName?: string;
  hasSession: boolean;
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  userName,
  hasSession,
  onComplete,
}) => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setReady(true), 850);
    const t2 = window.setTimeout(() => onComplete(), 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete]);

  const statusText = ready
    ? hasSession
      ? 'Sesi aktif — Siap masukkan PIN'
      : 'Menyiapkan halaman masuk...'
    : hasSession && userName
      ? `Membuka brankas ${userName}...`
      : 'Menyiapkan TabungKu...';

  return (
    <div
      onClick={onComplete}
      className="botanical-bg-center max-w-[430px] min-h-screen mx-auto relative overflow-hidden flex flex-col items-center justify-center px-4 cursor-pointer select-none"
    >
      {/* Soft Radial Sage Glow */}
      <div className="pointer-events-none absolute w-64 h-64 rounded-full bg-primary/15 blur-3xl" />

      {/* Centered Minimalist Botanical Leaf & Coin Emblem & Wordmark */}
      <div className="relative z-10 flex flex-col items-center gap-3 text-center">
        <TabungKuEmblem size="lg" animated />

        <div className="word-bloom flex flex-col items-center gap-1">
          <TabungKuWordmark />
          <p className="text-xs font-medium text-on-surface-muted">
            Tenang menabung, rapi terencana
          </p>
        </div>

        {/* Subtle Pulsing Loading Ring */}
        <div className="mt-4 flex flex-col items-center gap-2">
          <div
            className="w-7 h-7 rounded-full border-2 border-primary/25 border-t-primary ring-pulse"
            role="status"
            aria-label="Memuat sesi"
          />
          <span className="text-xs font-semibold text-on-surface-muted">{statusText}</span>
        </div>
      </div>
    </div>
  );
};
