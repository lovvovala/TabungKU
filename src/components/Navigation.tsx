import React from 'react';
import { Calendar, Flag, Home, Plus, ReceiptText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppTab } from '../types';

interface MobileBottomNavProps {
  activeTab: AppTab;
  activeMenuNotice: AppTab | null;
  onSelectTab: (tab: AppTab) => void;
  onQuickAdd: () => void;
}

const TAB_META: Record<
  AppTab,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  home: { label: 'Home', Icon: Home },
  kalender: { label: 'Kalender', Icon: Calendar },
  goals: { label: 'Goals', Icon: Flag },
  rekap: { label: 'Rekap', Icon: ReceiptText },
};

const LEFT_TABS: AppTab[] = ['home', 'kalender'];
const RIGHT_TABS: AppTab[] = ['goals', 'rekap'];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  activeMenuNotice,
  onSelectTab,
  onQuickAdd,
}) => {
  const noticeMeta = activeMenuNotice ? TAB_META[activeMenuNotice] : null;
  const NoticeIcon = noticeMeta?.Icon;

  const renderTabButton = (id: AppTab) => {
    const { label, Icon } = TAB_META[id];
    const active = activeTab === id;

    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectTab(id)}
        aria-current={active ? 'page' : undefined}
        className={`relative flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-full transition-colors duration-200 cursor-pointer ${
          active ? 'text-on-primary font-semibold' : 'text-on-surface-muted hover:text-on-surface'
        }`}
      >
        {active && (
          <motion.span
            layoutId="tabungku-bottom-nav-pill"
            transition={{ type: 'spring', stiffness: 480, damping: 34, mass: 0.8 }}
            className="absolute inset-0 rounded-full bg-primary shadow-md shadow-primary/20"
            aria-hidden="true"
          />
        )}
        <Icon className="relative z-10 w-[18px] h-[18px]" aria-hidden="true" />
        <span className="relative z-10 text-[11px] leading-4 whitespace-nowrap">{label}</span>
      </button>
    );
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-50 pointer-events-none flex flex-col items-center gap-2.5">
      {/* Floating Active-Menu Pop-up Indicator */}
      <AnimatePresence mode="wait">
        {noticeMeta && NoticeIcon && (
          <motion.div
            key={activeMenuNotice}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="pointer-events-none px-3.5 py-1.5 rounded-full bg-[#14241A] border border-[#B6C6A9]/40 shadow-2xl flex items-center gap-2 text-xs font-semibold text-on-surface whitespace-nowrap"
          >
            <NoticeIcon className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>Menu aktif: {noticeMeta.label}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Utama"
        className="pointer-events-auto w-full rounded-full bg-[#14241A]/95 backdrop-blur-xl border border-[#B6C6A9]/25 shadow-2xl p-1.5 flex items-center justify-between gap-1"
      >
        {LEFT_TABS.map(renderTabButton)}

        <button
          type="button"
          onClick={onQuickAdd}
          aria-label="Catat transaksi baru"
          className="mx-1 w-11 h-11 rounded-full bg-secondary border border-primary/35 text-primary flex items-center justify-center shadow-lg transition-transform active:scale-95 hover:bg-secondary/80 cursor-pointer shrink-0"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        {RIGHT_TABS.map(renderTabButton)}
      </nav>
    </div>
  );
};
