import { Account, Transaction } from '../types';

export interface DebtMetrics {
  totalDebt: number;
  totalPaid: number;
  remainingDebt: number;
  installmentTarget: number;
  payoffPct: number;
  isPaidOff: boolean;
}

export function getDebtMetrics(acc: Account): DebtMetrics {
  const installmentTarget = Math.max(0, acc.installmentTarget ?? acc.monthlyTarget ?? 0);
  const totalPaid = Math.max(0, acc.totalPaid ?? 0);
  const totalDebt = Math.max(0, acc.totalDebt ?? acc.balance + totalPaid);
  const remainingDebt = Math.max(0, totalDebt - totalPaid);
  const payoffPct =
    totalDebt > 0 ? Math.min(100, Math.round((totalPaid / totalDebt) * 100)) : 0;
  const isPaidOff = totalDebt > 0 && remainingDebt === 0;

  return {
    totalDebt,
    totalPaid,
    remainingDebt,
    installmentTarget,
    payoffPct,
    isPaidOff,
  };
}

export function hasDebtPaymentInMonth(
  accountId: string,
  transactions: Transaction[],
  ym: string
): boolean {
  return transactions.some(
    (tx) =>
      tx.accountId === accountId &&
      tx.type === 'btn' &&
      !tx.isAmountPending &&
      (tx.amount ?? 0) > 0 &&
      tx.date.startsWith(ym + '-')
  );
}

export interface DueDateReminder {
  account: Account;
  dueDay: number;
  daysUntilDue: number; // <0 overdue, 0 today, 1..3 upcoming
  suggestedAmount: number;
  message: string;
}

export function getDueDateReminders(
  accounts: Account[],
  transactions: Transaction[],
  now: Date = new Date()
): DueDateReminder[] {
  const year = now.getFullYear();
  const month0 = now.getMonth();
  const todayDay = now.getDate();
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const ym = `${year}-${String(month0 + 1).padStart(2, '0')}`;

  const reminders: DueDateReminder[] = [];

  accounts
    .filter((a) => a.category === 'DEBT' && Boolean(a.dueDay))
    .forEach((acc) => {
      const metrics = getDebtMetrics(acc);
      if (metrics.remainingDebt <= 0) return;

      const paidThisMonth = hasDebtPaymentInMonth(acc.id, transactions, ym);
      if (paidThisMonth) return;

      const effectiveDueDay = Math.min(daysInMonth, Math.max(1, acc.dueDay!));
      const daysUntilDue = effectiveDueDay - todayDay;
      if (daysUntilDue > 3) return;

      const suggestedAmount =
        metrics.installmentTarget > 0
          ? Math.min(metrics.installmentTarget, metrics.remainingDebt)
          : metrics.remainingDebt;

      const message =
        daysUntilDue < 0
          ? `Pengingat Jatuh Tempo: Cicilan ${acc.name} lewat jatuh tempo (tgl ${acc.dueDay})`
          : daysUntilDue === 0
            ? `Pengingat Jatuh Tempo: Cicilan ${acc.name} jatuh tempo hari ini (tgl ${acc.dueDay})`
            : `Pengingat Jatuh Tempo: Cicilan ${acc.name} jatuh tempo tanggal ${acc.dueDay} (${daysUntilDue} hari lagi)`;

      reminders.push({
        account: acc,
        dueDay: acc.dueDay!,
        daysUntilDue,
        suggestedAmount,
        message,
      });
    });

  return reminders.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}
