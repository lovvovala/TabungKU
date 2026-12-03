import React from 'react';
import { CheckCircle2, Lock, LockOpen } from 'lucide-react';

interface ToastProps {
  message: string | null;
  icon?: 'check' | 'lock' | 'unlock';
}

export const Toast: React.FC<ToastProps> = ({ message, icon = 'check' }) => {
  if (!message) return null;

  const Icon = icon === 'lock' ? Lock : icon === 'unlock' ? LockOpen : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-5 left-1/2 -translate-x-1/2 z-[80] max-w-[360px] w-max px-4 py-2.5 rounded-full bg-[#14241A] border border-[#B6C6A9]/35 text-on-surface text-xs sm:text-sm font-medium shadow-2xl flex items-center gap-2 animate-tab-enter"
    >
      <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
      <span className="truncate">{message}</span>
    </div>
  );
};
