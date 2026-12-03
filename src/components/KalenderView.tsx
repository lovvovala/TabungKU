import React, { useMemo, useState } from 'react';
import { BellRing, Calendar, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { Account, Transaction } from '../types';
import { getDebtMetrics, getDueDateReminders, hasDebtPaymentInMonth } from '../utils/debt';
import { formatMonthYearTitle, formatRp, formatShortMonthYear } from '../utils/format';

interface KalenderViewProps {
  accounts: Account[];
  transactions: Transaction[];
  onOpenQuickTxForDate: (isoDate: string) => void;
  onOpenFillPending: (tx: Transaction) => void;
  onOpenPayDebt: (account: Account, suggestedAmount: number) => void;
}

interface CalendarEvent {
  id: string;
  account: string;
  type: 'savings' | 'pending' | 'debt';
  title: string;
  amountLabel: string;
  pendingTx?: Transaction;
  payDebt?: { account: Account; suggestedAmount: number };
}

export const KalenderView: React.FC<KalenderViewProps> = ({
  accounts,
  transactions,
  onOpenQuickTxForDate,
  onOpenFillPending,
  onOpenPayDebt,
}) => {
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth0, setViewMonth0] = useState(11); // 11 = December 2026
  const [selectedDay, setSelectedDay] = useState(2);
  const [filter, setFilter] = useState('Semua');

  const filterNames = useMemo(
    () => ['Semua', ...accounts.map((a) => a.name)],
    [accounts]
  );

  const monthPrefix = `${viewYear}-${String(viewMonth0 + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(viewYear, viewMonth0 + 1, 0).getDate();
  // Monday=0 .. Sunday=6
  const firstDayMon0 = (new Date(viewYear, viewMonth0, 1).getDay() + 6) % 7;

  const eventsByDay = useMemo(() => {
    const map: Record<number, CalendarEvent[]> = {};

    transactions.forEach((tx) => {
      if (!tx.date.startsWith(monthPrefix + '-')) return;
      const day = Number(tx.date.split('-')[2]);
      if (Number.isNaN(day)) return;
      if (!map[day]) map[day] = [];

      const eventType: CalendarEvent['type'] = tx.isAmountPending
        ? 'pending'
        : tx.type === 'btn' || tx.type === 'tarik'
          ? 'debt'
          : 'savings';

      map[day].push({
        id: tx.id,
        account: tx.accountName,
        type: eventType,
        title: tx.note,
        amountLabel:
          tx.isAmountPending || tx.amount === null ? 'Pending Nominal' : formatRp(tx.amount),
        pendingTx: tx.isAmountPending ? tx : undefined,
      });
    });

    accounts
      .filter((a) => a.category === 'DEBT' && a.dueDay)
      .forEach((debtAcc) => {
        const day = Math.min(daysInMonth, debtAcc.dueDay!);
        if (!map[day]) map[day] = [];
        const debt = getDebtMetrics(debtAcc);
        const isPaidThisMonth = hasDebtPaymentInMonth(debtAcc.id, transactions, monthPrefix);
        const suggested =
          debt.installmentTarget > 0
            ? Math.min(debt.installmentTarget, debt.remainingDebt)
            : debt.remainingDebt;

        map[day].push({
          id: `due-${debtAcc.id}-${monthPrefix}`,
          account: debtAcc.name,
          type: 'debt',
          title: debt.isPaidOff
            ? `Cicilan ${debtAcc.name} (Lunas 100%)`
            : isPaidThisMonth
              ? `Cicilan ${debtAcc.name} (Sudah Bayar Bln Ini)`
              : `Jatuh Tempo Cicilan ${debtAcc.name}`,
          amountLabel: debt.isPaidOff ? 'Lunas' : formatRp(suggested),
          payDebt:
            !debt.isPaidOff && !isPaidThisMonth
              ? { account: debtAcc, suggestedAmount: suggested }
              : undefined,
        });
      });

    return map;
  }, [transactions, accounts, monthPrefix, daysInMonth]);

  const dueReminders = useMemo(
    () => getDueDateReminders(accounts, transactions),
    [accounts, transactions]
  );

  const safeSelectedDay = Math.min(selectedDay, daysInMonth);
  const selectedIsoDate = `${monthPrefix}-${String(safeSelectedDay).padStart(2, '0')}`;

  const selectedDayEvents = useMemo(() => {
    const list = eventsByDay[safeSelectedDay] ?? [];
    return list.filter((e) => filter === 'Semua' || e.account === filter);
  }, [eventsByDay, safeSelectedDay, filter]);

  const handlePrevMonth = () => {
    if (viewMonth0 === 0) {
      setViewYear((y) => y - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (viewMonth0 === 11) {
      setViewYear((y) => y + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
    setSelectedDay(1);
  };

  return (
    <div className="flex flex-col gap-4 animate-tab-enter">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-primary flex items-center gap-1">
            <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Kalender · {formatMonthYearTitle(viewYear, viewMonth0)}</span>
          </p>
          <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            Kalender &amp; Jadwal
          </h1>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-9 h-9 rounded-full glass-card flex items-center justify-center text-on-surface hover:text-primary cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-3 py-1.5 rounded-full glass-card text-xs text-primary font-semibold whitespace-nowrap">
            {formatShortMonthYear(viewYear, viewMonth0)}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Bulan berikutnya"
            className="w-9 h-9 rounded-full glass-card flex items-center justify-center text-on-surface hover:text-primary cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Soft Coral Due-Date Notification Banner(s) */}
      {dueReminders.map((rem) => (
        <div
          key={rem.account.id}
          className="w-full rounded-2xl bg-coral-surface/95 border border-coral/40 p-3.5 flex items-center justify-between gap-2.5 shadow-lg"
          role="status"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-coral text-on-coral flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-coral leading-snug">{rem.message}</p>
              <p className="text-[11px] text-on-surface-muted tabular-nums mt-0.5">
                Sisa utang: {formatRp(getDebtMetrics(rem.account).remainingDebt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenPayDebt(rem.account, rem.suggestedAmount)}
            className="px-3 py-1.5 rounded-full bg-coral text-on-coral text-xs font-semibold shrink-0 cursor-pointer hover:brightness-105 whitespace-nowrap"
          >
            Bayar Sekarang
          </button>
        </div>
      ))}

      {/* Top Habit & Streak Glass Card */}
      <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-primary shrink-0">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface">
              Ritme Aktif: Mingguan &amp; Bulanan
            </p>
            <p className="text-xs text-primary font-semibold">4 Minggu Streak</p>
          </div>
        </div>
      </article>

      {/* Account Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filterNames.map((name) => {
          const active = filter === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => setFilter(name)}
              className={`shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'glass-card text-on-surface hover:bg-white/10'
              }`}
            >
              {name === 'Semua' ? 'Semua' : name}
            </button>
          );
        })}
      </div>

      {/* Interactive Frosted-Glass Calendar Grid */}
      <section className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col gap-3">
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-on-surface-muted">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center">
          {Array.from({ length: firstDayMon0 }).map((_, idx) => (
            <div key={`empty-${idx}`} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const evs = (eventsByDay[day] ?? []).filter(
              (e) => filter === 'Semua' || e.account === filter
            );
            const isSel = day === safeSelectedDay;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className="flex flex-col items-center justify-center py-1 gap-0.5 rounded-full cursor-pointer"
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs tabular-nums transition-colors ${
                    isSel
                      ? 'bg-primary text-on-primary font-bold'
                      : 'text-on-surface hover:bg-white/10'
                  }`}
                >
                  {day}
                </span>
                <span className="flex items-center gap-0.5 h-1.5">
                  {evs.slice(0, 3).map((ev) => (
                    <span
                      key={ev.id}
                      className={`w-1.5 h-1.5 rounded-full ${
                        ev.type === 'pending'
                          ? 'bg-amber'
                          : ev.type === 'debt'
                            ? 'bg-coral'
                            : 'bg-primary'
                      }`}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 pt-2.5 border-t border-outline text-xs font-medium text-on-surface-muted flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary" />
            Nabung
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber" />
            Lupa Nominal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-coral" />
            Jatuh Tempo
          </span>
        </div>
      </section>

      {/* Selected Date Detail Panel */}
      <section className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-[15px] font-semibold text-on-surface">
            {safeSelectedDay} {formatMonthYearTitle(viewYear, viewMonth0)}
          </h2>
          <button
            type="button"
            onClick={() => onOpenQuickTxForDate(selectedIsoDate)}
            className="min-h-[38px] px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer whitespace-nowrap"
          >
            + Catat di Tanggal Ini
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {selectedDayEvents.length === 0 ? (
            <p className="text-xs text-on-surface-muted py-2">
              Tidak ada catatan atau jadwal pada tanggal ini.
            </p>
          ) : (
            selectedDayEvents.map((ev) => {
              const badgeCls =
                ev.type === 'pending'
                  ? 'text-amber'
                  : ev.type === 'debt'
                    ? 'text-coral'
                    : 'text-primary';

              return (
                <div
                  key={ev.id}
                  className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                    ev.type === 'pending' ? 'glass-amber' : 'glass-input'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{ev.title}</p>
                    <p className="text-xs font-medium text-on-surface-muted">{ev.account}</p>
                  </div>
                  {ev.pendingTx ? (
                    <button
                      type="button"
                      onClick={() => onOpenFillPending(ev.pendingTx!)}
                      className="px-3 py-1.5 rounded-full bg-amber text-on-amber text-xs font-semibold shrink-0 cursor-pointer hover:brightness-105 whitespace-nowrap"
                    >
                      Isi Nominal →
                    </button>
                  ) : ev.payDebt ? (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPayDebt(ev.payDebt!.account, ev.payDebt!.suggestedAmount)
                      }
                      className="px-3 py-1.5 rounded-full bg-coral text-on-coral text-xs font-semibold shrink-0 cursor-pointer hover:brightness-105 whitespace-nowrap"
                    >
                      Bayar {ev.amountLabel} →
                    </button>
                  ) : (
                    <span className={`text-xs font-bold tabular-nums shrink-0 ${badgeCls}`}>
                      {ev.amountLabel}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
