import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Flag, Pencil, Plus, Trash2 } from 'lucide-react';
import { Account, Goal } from '../types';
import { getDebtMetrics } from '../utils/debt';
import { calculateGoalPacing, formatDisplayDate, formatRp } from '../utils/format';
import { getNetSavings, getTotalGoalAllocated } from '../utils/savings';

interface GoalsViewProps {
  accounts: Account[];
  goals: Goal[];
  onOpenNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (goal: Goal) => void;
  onAllocateToGoal: (
    goalId: string,
    amount: number
  ) => { ok: boolean; error?: string; allocated?: number };
  onOpenPayDebt: (account: Account, suggestedAmount: number) => void;
  onOpenAddDebtAccount: () => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (account: Account) => void;
}

type GoalsSubTab = 'tabungan' | 'utang';

export const GoalsView: React.FC<GoalsViewProps> = ({
  accounts,
  goals,
  onOpenNewGoal,
  onEditGoal,
  onDeleteGoal,
  onAllocateToGoal,
  onOpenPayDebt,
  onOpenAddDebtAccount,
  onEditAccount,
  onDeleteAccount,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<GoalsSubTab>('tabungan');
  const [allocGoalId, setAllocGoalId] = useState<string | null>(null);
  const [allocAmount, setAllocAmount] = useState<string>('250000');
  const [allocError, setAllocError] = useState<string | null>(null);

  const debtAccounts = accounts.filter((a) => a.category === 'DEBT');
  const netSavings = getNetSavings(accounts);
  const totalAllocated = getTotalGoalAllocated(goals);
  const unallocatedSavings = Math.max(0, netSavings - totalAllocated);
  const allocationSharePct =
    netSavings > 0 ? Math.min(100, Math.round((totalAllocated / netSavings) * 100)) : 0;

  const totalDebtRemaining = debtAccounts.reduce(
    (sum, a) => sum + getDebtMetrics(a).remainingDebt,
    0
  );
  const totalDebtPaid = debtAccounts.reduce((sum, a) => sum + getDebtMetrics(a).totalPaid, 0);

  return (
    <div className="flex flex-col gap-4 animate-tab-enter">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-primary flex items-center gap-1">
            <Flag className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>
              {activeSubTab === 'tabungan'
                ? 'Goals · Ritme & Target Menabung'
                : 'Goals · Pelunasan Kewajiban Utang'}
            </span>
          </p>
          <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            {activeSubTab === 'tabungan' ? 'Target Tabungan' : 'Pelunasan Utang'}
          </h1>
        </div>
        {activeSubTab === 'tabungan' ? (
          <button
            type="button"
            onClick={onOpenNewGoal}
            className="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Goal Baru</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddDebtAccount}
            className="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 rounded-full bg-coral text-on-coral text-xs font-semibold transition-transform active:scale-95 hover:brightness-105 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Utang</span>
          </button>
        )}
      </header>

      {/* Segmented Pill Toggle: Goals Tabungan vs Goals Pelunasan Utang */}
      <div className="relative grid grid-cols-2 p-1 rounded-full glass-input">
        <div
          className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-primary transition-transform duration-200 ease-out"
          style={{
            transform: activeSubTab === 'tabungan' ? 'translateX(0%)' : 'translateX(100%)',
          }}
        />
        <button
          type="button"
          onClick={() => setActiveSubTab('tabungan')}
          className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeSubTab === 'tabungan'
              ? 'text-on-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Goals Tabungan
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('utang')}
          className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeSubTab === 'utang'
              ? 'text-on-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Goals Pelunasan Utang
        </button>
      </div>

      {/* TAB 1: Goals Tabungan */}
      {activeSubTab === 'tabungan' && (
        <div className="flex flex-col gap-4 animate-tab-enter">
          <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-muted">
                  Total Dana Dialokasikan
                </span>
                <p className="font-headline text-[30px] leading-[36px] font-bold text-on-surface tabular-nums">
                  {formatRp(totalAllocated)}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-secondary text-primary text-[11px] font-semibold tabular-nums shrink-0">
                {allocationSharePct}% dari tabungan
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-secondary/70 overflow-hidden">
              <div
                className="progress-spring h-full rounded-full bg-primary"
                style={{ width: `${allocationSharePct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#14241A]/75 border border-[#B6C6A9]/15 p-3 text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-on-surface-muted">Total Tabungan Bersih</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {formatRp(netSavings)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-on-surface-muted">
                  Dana Bebas / Belum Diatur
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  {formatRp(unallocatedSavings)}
                </span>
              </div>
            </div>

            <p className="text-xs text-on-surface-muted">
              {goals.length} target aktif • Terhubung langsung ke saldo rekening Tabungan
            </p>
          </article>

          <section className="flex flex-col gap-3">
            {goals.length === 0 ? (
              <div className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl p-6 text-center text-xs text-on-surface-muted">
                Belum ada target tabungan. Buat goal baru untuk mulai melacak ritme menabung Anda.
              </div>
            ) : (
              goals.map((goal) => {
                const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
                const remaining = Math.max(0, goal.target - goal.current);
                const pacingLabel = goal.pacing || calculateGoalPacing(remaining, goal.freq);
                const isAllocating = allocGoalId === goal.id;

                return (
                  <article
                    key={goal.id}
                    className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold text-on-surface truncate">
                          {goal.title}
                        </h2>
                        <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                          <span className="px-2.5 py-0.5 rounded-full bg-secondary text-primary font-semibold">
                            {goal.freq}
                          </span>
                          <span className="text-on-surface-muted">{pacingLabel}</span>
                          {goal.deadline && (
                            <span className="text-on-surface-muted/90 tabular-nums">
                              • Target {formatDisplayDate(goal.deadline)}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-secondary text-primary text-sm font-bold tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      <p className="text-sm text-on-surface tabular-nums font-semibold">
                        {formatRp(goal.current)}{' '}
                        <span className="text-on-surface-muted font-normal">
                          / {formatRp(goal.target)}
                        </span>
                      </p>
                      <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="progress-spring h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {isAllocating ? (
                      <div className="flex flex-col gap-2 pt-1 rounded-2xl bg-[#14241A]/70 border border-[#B6C6A9]/15 p-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-on-surface-muted tabular-nums">
                          <span>Tabungan Bersih: {formatRp(netSavings)}</span>
                          <span className="text-primary font-semibold">
                            Belum Teralokasi: {formatRp(unallocatedSavings)}
                          </span>
                        </div>

                        {(() => {
                          const parsedAlloc = parseInt(allocAmount || '0', 10) || 0;
                          const exceedsAvailable = parsedAlloc > unallocatedSavings;
                          const noFundsLeft = unallocatedSavings <= 0;
                          return (
                            <>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={1000}
                                  max={unallocatedSavings}
                                  value={allocAmount}
                                  onChange={(e) => {
                                    setAllocAmount(e.target.value);
                                    setAllocError(null);
                                  }}
                                  className="flex-1 min-w-0 rounded-xl glass-input px-3 py-1.5 text-xs text-on-surface tabular-nums"
                                  aria-label="Nominal setor ke goal"
                                />
                                <button
                                  type="button"
                                  disabled={
                                    noFundsLeft || parsedAlloc <= 0 || exceedsAvailable
                                  }
                                  onClick={() => {
                                    const res = onAllocateToGoal(goal.id, parsedAlloc);
                                    if (!res.ok) {
                                      setAllocError(
                                        res.error ?? 'Nominal melebihi Dana Belum Teralokasi.'
                                      );
                                      return;
                                    }
                                    setAllocError(null);
                                    setAllocGoalId(null);
                                  }}
                                  className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  Setor
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAllocGoalId(null);
                                    setAllocError(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-full glass-input text-xs text-on-surface-muted cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>

                              {(noFundsLeft || exceedsAvailable || allocError) && (
                                <p className="text-[11px] font-medium text-coral leading-snug">
                                  {allocError
                                    ? allocError
                                    : noFundsLeft
                                      ? 'Seluruh saldo Tabungan Bersih sudah dialokasikan ke Goal. Tambah saldo tabungan untuk menyetor lagi.'
                                      : `Nominal (${formatRp(parsedAlloc)}) melebihi Dana Belum Teralokasi (${formatRp(unallocatedSavings)}).`}
                                </p>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditGoal(goal)}
                            aria-label={`Edit goal ${goal.title}`}
                            className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-primary cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteGoal(goal)}
                            aria-label={`Hapus goal ${goal.title}`}
                            className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-coral cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setAllocGoalId(goal.id);
                            setAllocError(null);
                            setAllocAmount(
                              unallocatedSavings > 0
                                ? String(Math.min(250000, unallocatedSavings))
                                : '0'
                            );
                          }}
                          className="px-3 py-1.5 rounded-full glass-input text-xs font-semibold text-primary hover:bg-white/10 cursor-pointer"
                        >
                          + Setor ke Goal
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Goals Pelunasan Utang */}
      {activeSubTab === 'utang' && (
        <div className="flex flex-col gap-4 animate-tab-enter">
          <article className="bg-white/[0.08] backdrop-blur-xl border border-coral/30 rounded-3xl shadow-xl p-5 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-muted">Total Sisa Utang</span>
            <p className="font-headline text-[32px] leading-[38px] font-bold text-on-surface tabular-nums">
              {formatRp(totalDebtRemaining)}
            </p>
            <p className="text-xs text-primary font-medium tabular-nums">
              Sudah terbayar {formatRp(totalDebtPaid)} dari {debtAccounts.length} kewajiban
            </p>
          </article>

          <section className="flex flex-col gap-3">
            {debtAccounts.length === 0 ? (
              <div className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl p-6 text-center flex flex-col items-center gap-3">
                <p className="text-xs text-on-surface-muted">
                  Belum ada rekening utang atau cicilan yang dicatat.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddDebtAccount}
                  className="px-4 py-2 rounded-full bg-coral text-on-coral text-xs font-semibold cursor-pointer hover:brightness-105"
                >
                  + Tambah Kewajiban Utang
                </button>
              </div>
            ) : (
              debtAccounts.map((acc) => {
                const debt = getDebtMetrics(acc);
                const suggested =
                  debt.installmentTarget > 0
                    ? Math.min(debt.installmentTarget, debt.remainingDebt)
                    : debt.remainingDebt;

                return (
                  <article
                    key={acc.id}
                    className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold text-on-surface truncate">
                          {acc.name}
                        </h2>
                        <p className="text-xs text-on-surface-muted flex items-center gap-1 mt-0.5">
                          <CalendarClock className="w-3.5 h-3.5 text-coral shrink-0" aria-hidden="true" />
                          <span>
                            {acc.dueDay
                              ? `Jatuh Tempo: Tanggal ${acc.dueDay}`
                              : 'Tanpa tanggal jatuh tempo'}
                          </span>
                        </p>
                      </div>

                      {debt.isPaidOff ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-primary text-xs font-bold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Lunas 100% ✓</span>
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-coral-surface text-coral text-sm font-bold tabular-nums shrink-0">
                          {debt.payoffPct}%
                        </span>
                      )}
                    </div>

                    {/* Key Debt Breakdown */}
                    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#14241A]/75 border border-[#B6C6A9]/15 p-3 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-on-surface-muted">Total Utang Awal</span>
                        <span className="font-semibold text-on-surface tabular-nums">
                          {formatRp(debt.totalDebt)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-on-surface-muted">Sudah Terbayar</span>
                        <span className="font-semibold text-primary tabular-nums">
                          {formatRp(debt.totalPaid)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-on-surface-muted">Sisa Utang</span>
                        <span className="font-bold text-coral tabular-nums">
                          {formatRp(debt.remainingDebt)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-on-surface-muted">Patokan Cicilan</span>
                        <span className="font-semibold text-on-surface tabular-nums">
                          {debt.installmentTarget > 0
                            ? `${formatRp(debt.installmentTarget)} / bln`
                            : 'Fleksibel'}
                        </span>
                      </div>
                    </div>

                    {/* Animated Payoff Progress Bar */}
                    <div className="w-full h-2.5 rounded-full bg-coral-surface overflow-hidden">
                      <div
                        className="progress-spring h-full rounded-full bg-primary"
                        style={{ width: `${debt.payoffPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditAccount(acc)}
                          aria-label={`Edit utang ${acc.name}`}
                          className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-primary cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAccount(acc)}
                          aria-label={`Hapus utang ${acc.name}`}
                          className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-coral cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {!debt.isPaidOff ? (
                        <button
                          type="button"
                          onClick={() => onOpenPayDebt(acc, suggested)}
                          className="px-4 py-2 rounded-full bg-coral text-on-coral text-xs font-semibold hover:brightness-105 transition-transform active:scale-95 cursor-pointer"
                        >
                          Bayar Cicilan
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-primary">
                          Kewajiban Tuntas
                        </span>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}
    </div>
  );
};
