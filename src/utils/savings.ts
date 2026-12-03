import { Account, Goal } from '../types';

export function getNetSavings(accounts: Account[]): number {
  return accounts
    .filter((a) => a.category === 'SAVINGS')
    .reduce((sum, a) => sum + Math.max(0, a.balance || 0), 0);
}

export function getTotalGoalAllocated(goals: Goal[]): number {
  return goals.reduce((sum, g) => sum + Math.max(0, g.current || 0), 0);
}

/**
 * Ensures sum(goal.current) across all savings goals never exceeds netSavings
 * (sum of SAVINGS account balances). Migrates legacy seed mismatch cleanly and
 * scales down proportionally if savings balances or deposits are reduced.
 */
export function reconcileGoalAllocations(accounts: Account[], goals: Goal[]): Goal[] {
  if (goals.length === 0) return goals;

  const netSavings = getNetSavings(accounts);
  const totalAllocated = getTotalGoalAllocated(goals);

  if (totalAllocated <= netSavings) {
    return goals;
  }

  // Clean one-time migration for legacy Rahma seed where g1=14.85jt + g2=3.2jt > 14.85jt
  if (
    goals.length === 2 &&
    goals[0].id === 'g1' &&
    goals[0].current === 14850000 &&
    goals[1].id === 'g2' &&
    goals[1].current === 3200000 &&
    netSavings === 14850000
  ) {
    return [
      { ...goals[0], current: 10000000 },
      { ...goals[1], current: 2850000 },
    ];
  }

  if (netSavings <= 0) {
    return goals.map((g) => ({ ...g, current: 0 }));
  }

  const scaled = goals.map((g) => {
    const safeCurr = Math.max(0, g.current || 0);
    return Math.floor((safeCurr * netSavings) / totalAllocated);
  });

  const sumScaled = scaled.reduce((s, v) => s + v, 0);
  let remainder = Math.max(0, netSavings - sumScaled);

  // Distribute integer rounding remainder to the goal with the largest allocation
  if (remainder > 0) {
    let bestIdx = 0;
    for (let i = 1; i < goals.length; i++) {
      if ((goals[i].current || 0) > (goals[bestIdx].current || 0)) {
        bestIdx = i;
      }
    }
    scaled[bestIdx] += remainder;
    remainder = 0;
  }

  return goals.map((g, idx) => ({
    ...g,
    current: scaled[idx],
  }));
}
