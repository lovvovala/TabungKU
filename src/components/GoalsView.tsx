import React, { useState } from 'react';
import { Flag, Plus } from 'lucide-react';
import { Goal } from '../types';
import { calculateGoalPacing, formatRp } from '../utils/format';

interface GoalsViewProps {
  goals: Goal[];
  onOpenNewGoal: () => void;
  onAllocateToGoal: (goalId: string, amount: number) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  onOpenNewGoal,
  onAllocateToGoal,
}) => {
  const [allocGoalId, setAllocGoalId] = useState<string | null>(null);
  const [allocAmount, setAllocAmount] = useState<string>('250000');

  const totalAllocated = goals.reduce((sum, g) => sum + g.current, 0);

  return (
    <div className="flex flex-col gap-4 animate-tab-enter">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-primary flex items-center gap-1">
            <Flag className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Goals · Ritme &amp; Target Menabung</span>
          </p>
          <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            Target Tabungan
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenNewGoal}
          className="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Goal Baru</span>
        </button>
      </header>

      <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-1.5">
        <span className="text-xs font-medium text-on-surface-muted">Total Dana Dialokasikan</span>
        <p className="font-headline text-[32px] leading-[38px] font-bold text-on-surface tabular-nums">
          {formatRp(totalAllocated)}
        </p>
        <p className="text-xs text-primary font-medium">
          {goals.length} target aktif dengan ritme terpantau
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
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min={1000}
                      value={allocAmount}
                      onChange={(e) => setAllocAmount(e.target.value)}
                      className="flex-1 min-w-0 rounded-xl glass-input px-3 py-1.5 text-xs text-on-surface tabular-nums"
                      aria-label="Nominal setor ke goal"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = parseInt(allocAmount || '0', 10);
                        if (val > 0) {
                          onAllocateToGoal(goal.id, val);
                          setAllocGoalId(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Setor
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllocGoalId(null)}
                      className="px-2.5 py-1.5 rounded-full glass-input text-xs text-on-surface-muted cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setAllocGoalId(goal.id);
                        setAllocAmount('250000');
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
  );
};
