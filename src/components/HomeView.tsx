import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Eye,
  EyeOff,
  Hourglass,
  Lock,
  Plus,
  PlusCircle,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Account, Goal, MonthFilter, Transaction } from '../types';
import { formatDisplayDate, formatRp, getGreetingByHour } from '../utils/format';

interface HomeViewProps {
  userName: string;
  selectedMonth: MonthFilter;
  hiddenBalance: boolean;
  accounts: Account[];
  transactions: Transaction[];
  goals: Goal[];
  installAction?: React.ReactNode;
  onSelectMonth: (month: MonthFilter) => void;
  onToggleHiddenBalance: () => void;
  onLockApp: () => void;
  onOpenQuickTx: () => void;
  onOpenAddAccount: () => void;
  onOpenFillPending: (tx: Transaction) => void;
  onPayMonthlyDebt: (accountId: string) => void;
  onNavigateGoals: () => void;
}

const MONTH_OPTIONS: MonthFilter[] = ['Des 2026', 'Nov 2026', 'Semua Waktu'];

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  selectedMonth,
  hiddenBalance,
  accounts,
  transactions,
  goals,
  installAction,
  onSelectMonth,
  onToggleHiddenBalance,
  onLockApp,
  onOpenQuickTx,
  onOpenAddAccount,
  onOpenFillPending,
  onPayMonthlyDebt,
  onNavigateGoals,
}) => {
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const monthMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!monthMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (monthMenuRef.current && !monthMenuRef.current.contains(e.target as Node)) {
        setMonthMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [monthMenuOpen]);

  const initial = (userName.trim()[0] || 'R').toUpperCase();
  const savingsAccounts = accounts.filter((a) => a.category === 'SAVINGS');
  const netBalance = savingsAccounts.reduce((sum, a) => sum + a.balance, 0);

  const growthDes = savingsAccounts.reduce((sum, a) => sum + (a.monthlyHistory[11] || 0), 0);
  const growthNov = savingsAccounts.reduce((sum, a) => sum + (a.monthlyHistory[10] || 0), 0);
  const growthLabel =
    selectedMonth === 'Nov 2026'
      ? `+${formatRp(growthNov)} bulan Nov`
      : selectedMonth === 'Semua Waktu'
        ? `+${formatRp(netBalance)} total`
        : `+${formatRp(growthDes)} bulan ini`;

  const pendingTxs = transactions.filter((t) => t.isAmountPending);
  const firstPending = pendingTxs[0];

  const priorityGoal = goals.find((g) => g.isPriority) ?? goals[0];
  const priorityPct = priorityGoal
    ? Math.min(100, Math.round((priorityGoal.current / priorityGoal.target) * 100))
    : 0;

  return (
    <div className="flex flex-col gap-4 animate-tab-enter">
      {/* Top Header */}
      <header className="relative z-30 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-sm font-bold shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-on-surface-muted whitespace-nowrap">
              {getGreetingByHour().replace(',', '')}
            </p>
            <h1 className="font-headline text-[20px] sm:text-[22px] leading-[26px] font-semibold text-on-surface whitespace-nowrap truncate">
              Halo, {userName}
            </h1>
          </div>
        </div>

        <div ref={monthMenuRef} className="flex items-center gap-1.5 relative shrink-0">
          <button
            type="button"
            onClick={() => setMonthMenuOpen((o) => !o)}
            aria-expanded={monthMenuOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[40px] rounded-full glass-card text-on-surface text-xs font-medium transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>{selectedMonth}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                monthMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onLockApp}
            aria-label="Kunci aplikasi"
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-on-surface-muted hover:text-primary transition-transform active:scale-95 cursor-pointer shrink-0"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
          </button>

          {monthMenuOpen && (
            <div
              role="listbox"
              aria-label="Pilih periode"
              className="absolute top-full right-0 mt-2 min-w-[164px] rounded-2xl bg-[#14241A] border border-[#B6C6A9]/35 shadow-2xl p-1.5 z-50 flex flex-col gap-0.5"
            >
              {MONTH_OPTIONS.map((m) => {
                const isSelected = selectedMonth === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectMonth(m);
                      setMonthMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1F3528] text-primary font-semibold'
                        : 'bg-[#14241A] text-on-surface hover:bg-[#1F3528]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* In-App PWA Install Prompt Banner/Button when available */}
      {installAction}

      {/* Hero Total Savings Glass Card */}
      <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-on-surface-muted">
            Total Tabungan Bersih
          </span>
          <button
            type="button"
            onClick={onToggleHiddenBalance}
            aria-label="Sembunyikan atau tampilkan saldo"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full glass-input text-primary transition-transform active:scale-95 cursor-pointer"
          >
            {hiddenBalance ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <p
            className={`font-headline text-[32px] leading-[38px] font-bold text-on-surface tabular-nums transition-all duration-200 ${
              hiddenBalance ? 'balance-blur' : ''
            }`}
          >
            {hiddenBalance ? 'Rp •••••••' : formatRp(netBalance)}
          </p>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-primary text-xs font-semibold tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{growthLabel}</span>
            </span>
            <span className="text-xs font-semibold text-on-surface-muted">
              Di luar kewajiban utang
            </span>
          </div>
        </div>
      </article>

      {/* Pending Amount Reminder Banner */}
      {firstPending && (
        <button
          type="button"
          onClick={() => onOpenFillPending(firstPending)}
          className="w-full text-left glass-amber rounded-2xl p-3.5 flex items-center justify-between gap-2 transition-transform duration-150 active:scale-[0.98] hover:brightness-110 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-amber text-on-amber flex items-center justify-center shrink-0">
              <Hourglass className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber truncate">
                {pendingTxs.length} Catatan Nabung Belum Diisi Nominalnya
              </p>
              <p className="text-xs text-on-surface-muted truncate">
                Nabung ke {firstPending.accountName} • {formatDisplayDate(firstPending.date)} — Lupa jumlah
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber shrink-0" aria-hidden="true" />
        </button>
      )}

      {/* Quick Action Pill Row */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenQuickTx}
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Catat Transaksi</span>
        </button>
        <button
          type="button"
          onClick={onOpenAddAccount}
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-full glass-card text-on-surface text-sm font-semibold transition-transform active:scale-95 hover:bg-white/10 cursor-pointer whitespace-nowrap"
        >
          <Wallet className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>+ Rekening</span>
        </button>
      </div>

      {/* Dynamic Accounts Carousel */}
      <section aria-label="Rekening dan Kewajiban" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-on-surface">Rekening &amp; Kewajiban</h2>
          <span className="text-xs text-on-surface-muted">{accounts.length} akun aktif</span>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
          {accounts.map((acc, idx) => {
            const isDebt = acc.category === 'DEBT';
            const paidDes = acc.paidMonths?.includes('2026-12');
            const deltaDes = acc.monthlyHistory[11] || 0;

            return (
              <div
                key={acc.id}
                className="shrink-0 w-48 bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col justify-between gap-2.5"
                style={{
                  animation: `cardCascade 280ms cubic-bezier(0.2,0,0,1) ${idx * 50}ms both`,
                }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[15px] font-semibold text-on-surface truncate">
                    {acc.name}
                  </span>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      isDebt ? 'text-coral' : 'text-primary'
                    }`}
                  >
                    {isDebt ? 'Utang' : 'Tabungan'}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <p className="text-lg font-bold text-on-surface tabular-nums">
                    {hiddenBalance ? 'Rp •••••' : formatRp(acc.balance)}
                  </p>

                  {isDebt ? (
                    <div className="flex flex-col gap-1.5">
                      <span
                        className={`text-xs font-semibold ${
                          paidDes ? 'text-primary' : 'text-coral'
                        }`}
                      >
                        {paidDes ? 'Cicilan Des: Lunas ✓' : 'Belum Lunas'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPayMonthlyDebt(acc.id)}
                        className={`w-full px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          paidDes
                            ? 'bg-secondary text-primary hover:bg-secondary/80'
                            : 'bg-coral-surface text-coral hover:brightness-110'
                        }`}
                      >
                        {paidDes ? 'Batalkan Lunas' : 'Bayar Cicilan'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-primary tabular-nums">
                      +{formatRp(deltaDes)} bln ini
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={onOpenAddAccount}
            className="shrink-0 w-40 min-h-[124px] rounded-3xl border border-dashed border-primary/40 bg-white/5 hover:bg-white/10 p-4 flex flex-col items-center justify-center gap-1.5 text-primary transition-transform active:scale-95 cursor-pointer"
          >
            <PlusCircle className="w-6 h-6" aria-hidden="true" />
            <span className="text-xs font-semibold">+ Tambah Rekening</span>
          </button>
        </div>
      </section>

      {/* Priority Goal Mini Card */}
      {priorityGoal && (
        <section aria-label="Target Prioritas" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-on-surface">Target Prioritas</h2>
            <span className="text-xs text-primary font-semibold">
              {priorityGoal.freq} • {priorityGoal.pacing}
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateGoals}
            className="w-full text-left bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col gap-3 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-on-surface truncate">
                  {priorityGoal.title}
                </h3>
                <p className="text-xs text-on-surface-muted tabular-nums mt-0.5">
                  {formatRp(priorityGoal.current)} / {formatRp(priorityGoal.target)}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-secondary text-primary text-sm font-bold tabular-nums shrink-0">
                {priorityPct}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden">
              <div
                className="progress-spring h-full rounded-full bg-primary"
                style={{ width: `${priorityPct}%` }}
              />
            </div>
          </button>
        </section>
      )}
    </div>
  );
};
