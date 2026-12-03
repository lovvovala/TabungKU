import { useCallback, useEffect, useState } from 'react';
import {
  Account,
  AccountCategory,
  Goal,
  GoalFrequency,
  MonthFilter,
  SessionState,
  Transaction,
  TransactionType,
  UserAccount,
  UserVaultData,
} from '../types';
import { calculateGoalPacing } from '../utils/format';

const USERS_KEY = 'tabungku_users';
const SESSION_KEY = 'tabungku_session';
const dataKey = (userId: string) => `tabungku_data_${userId}`;

const DEMO_USER: UserAccount = {
  id: 'u_rahma',
  fullName: 'Rahma',
  username: 'rahma.putri',
  password: 'rahma123',
  pin: '123456',
};

function createTemplateAccounts(): Account[] {
  return [
    {
      id: 'a1',
      name: 'SeaBank',
      category: 'SAVINGS',
      balance: 6500000,
      monthlyHistory: [450000, 500000, 450000, 550000, 500000, 600000, 500000, 550000, 500000, 600000, 550000, 600000],
    },
    {
      id: 'a2',
      name: 'GoPay',
      category: 'SAVINGS',
      balance: 2350000,
      monthlyHistory: [150000, 180000, 150000, 200000, 180000, 200000, 220000, 200000, 190000, 230000, 200000, 250000],
    },
    {
      id: 'a3',
      name: 'blu BCA',
      category: 'SAVINGS',
      balance: 6000000,
      monthlyHistory: [450000, 450000, 500000, 500000, 500000, 550000, 500000, 550000, 500000, 550000, 550000, 600000],
    },
    {
      id: 'a4',
      name: 'BTN',
      category: 'DEBT',
      balance: 850000,
      monthlyTarget: 850000,
      dueDay: 20,
      paidMonths: [
        '2026-01',
        '2026-02',
        '2026-03',
        '2026-04',
        '2026-05',
        '2026-06',
        '2026-07',
        '2026-08',
        '2026-09',
        '2026-10',
        '2026-11',
      ],
      monthlyHistory: [850000, 850000, 850000, 850000, 850000, 850000, 850000, 850000, 850000, 850000, 850000, 0],
    },
  ];
}

function createRahmaSeedData(): UserVaultData {
  return {
    selectedMonth: 'Des 2026',
    hiddenBalance: false,
    accounts: createTemplateAccounts(),
    transactions: [
      {
        id: 't1',
        date: '2026-12-02',
        accountId: 'a1',
        accountName: 'SeaBank',
        type: 'setor',
        amount: null,
        isAmountPending: true,
        note: 'Nabung ke SeaBank (Lupa jumlah)',
      },
      {
        id: 't2',
        date: '2026-12-12',
        accountId: 'a2',
        accountName: 'GoPay',
        type: 'setor',
        amount: 250000,
        isAmountPending: false,
        note: 'Sisihan Cashback',
      },
      {
        id: 't3',
        date: '2026-12-05',
        accountId: 'a1',
        accountName: 'SeaBank',
        type: 'setor',
        amount: 300000,
        isAmountPending: false,
        goalId: 'g1',
        note: 'Setoran Mingguan',
      },
      {
        id: 't4',
        date: '2026-12-02',
        accountId: 'a1',
        accountName: 'SeaBank',
        type: 'setor',
        amount: 300000,
        isAmountPending: false,
        goalId: 'g1',
        note: 'Setoran gajian Des',
      },
      {
        id: 't5',
        date: '2026-12-01',
        accountId: 'a3',
        accountName: 'blu BCA',
        type: 'setor',
        amount: 600000,
        isAmountPending: false,
        goalId: 'g2',
        note: 'Autodebet tabungan',
      },
      {
        id: 't6',
        date: '2026-11-25',
        accountId: 'a4',
        accountName: 'BTN',
        type: 'btn',
        amount: 850000,
        isAmountPending: false,
        note: 'Cicilan KPR November',
      },
    ],
    goals: [
      {
        id: 'g1',
        title: 'Dana Darurat 2027',
        freq: 'Mingguan',
        pacing: 'Rp 150.000 / minggu',
        current: 14850000,
        target: 20000000,
        isPriority: true,
      },
      {
        id: 'g2',
        title: 'Liburan & Healing',
        freq: 'Bulanan',
        pacing: 'Rp 600.000 / bulan',
        current: 3200000,
        target: 8000000,
      },
    ],
  };
}

function createEmptyUserVault(useTemplate: boolean): UserVaultData {
  return {
    selectedMonth: 'Des 2026',
    hiddenBalance: false,
    accounts: useTemplate ? createTemplateAccounts() : [],
    transactions: [],
    goals: [],
  };
}

function readUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify([DEMO_USER]));
      localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: DEMO_USER.id }));
      localStorage.setItem(dataKey(DEMO_USER.id), JSON.stringify(createRahmaSeedData()));
      return [DEMO_USER];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEMO_USER];
  } catch {
    return [DEMO_USER];
  }
}

function readSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState | null;
    return parsed && parsed.userId ? parsed : null;
  } catch {
    return null;
  }
}

function readVaultData(userId: string): UserVaultData {
  try {
    const raw = localStorage.getItem(dataKey(userId));
    if (!raw) {
      return userId === DEMO_USER.id ? createRahmaSeedData() : createEmptyUserVault(false);
    }
    const parsed = JSON.parse(raw) as Partial<UserVaultData>;
    return {
      selectedMonth: parsed.selectedMonth ?? 'Des 2026',
      hiddenBalance: Boolean(parsed.hiddenBalance),
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    };
  } catch {
    return createEmptyUserVault(false);
  }
}

function getMonthIndex(isoDate: string): number {
  const m = Number(isoDate.split('-')[1]);
  return Number.isNaN(m) ? 11 : Math.min(11, Math.max(0, m - 1));
}

function applyTransactionImpact(
  accounts: Account[],
  goals: Goal[],
  tx: Transaction,
  direction: 1 | -1
): { accounts: Account[]; goals: Goal[] } {
  if (tx.isAmountPending || !tx.amount || tx.amount <= 0) {
    return { accounts, goals };
  }
  const amt = tx.amount * direction;
  const monthIdx = getMonthIndex(tx.date);
  const ym = tx.date.slice(0, 7);

  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== tx.accountId) return acc;
    const nextHistory = [...acc.monthlyHistory];
    if (tx.type === 'btn' || acc.category === 'DEBT') {
      nextHistory[monthIdx] = Math.max(0, (nextHistory[monthIdx] || 0) + amt);
      const existingPaid = new Set(acc.paidMonths ?? []);
      if (direction === 1) existingPaid.add(ym);
      else existingPaid.delete(ym);
      return {
        ...acc,
        paidMonths: Array.from(existingPaid),
        monthlyHistory: nextHistory,
      };
    }

    if (tx.type === 'setor') {
      nextHistory[monthIdx] = Math.max(0, (nextHistory[monthIdx] || 0) + amt);
      return {
        ...acc,
        balance: Math.max(0, acc.balance + amt),
        monthlyHistory: nextHistory,
      };
    }

    // tarik (-)
    nextHistory[monthIdx] = Math.max(0, (nextHistory[monthIdx] || 0) - amt);
    return {
      ...acc,
      balance: Math.max(0, acc.balance - amt),
      monthlyHistory: nextHistory,
    };
  });

  const nextGoals =
    tx.goalId && tx.type === 'setor'
      ? goals.map((g) =>
          g.id === tx.goalId ? { ...g, current: Math.max(0, g.current + amt) } : g
        )
      : goals;

  return { accounts: nextAccounts, goals: nextGoals };
}

export function useTabungKuStore() {
  const [users, setUsers] = useState<UserAccount[]>(readUsers);
  const [session, setSession] = useState<SessionState | null>(readSession);

  const activeUser = session ? users.find((u) => u.id === session.userId) ?? null : null;

  const [vault, setVault] = useState<UserVaultData>(() =>
    activeUser ? readVaultData(activeUser.id) : createEmptyUserVault(false)
  );

  // Sync users list to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore quota issues
    }
  }, [users]);

  // Sync session to localStorage
  useEffect(() => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore quota issues
    }
  }, [session]);

  // Sync active user's vault data to localStorage
  useEffect(() => {
    if (!activeUser) return;
    try {
      localStorage.setItem(dataKey(activeUser.id), JSON.stringify(vault));
    } catch {
      // Ignore quota issues
    }
  }, [activeUser, vault]);

  const loginUser = useCallback(
    (username: string, password: string): { ok: boolean; user?: UserAccount; error?: string } => {
      const cleanUser = username.trim().toLowerCase();
      const found = users.find((u) => u.username.toLowerCase() === cleanUser);
      if (!found) {
        return { ok: false, error: 'Username tidak ditemukan. Silakan daftar akun baru.' };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Kata sandi tidak sesuai.' };
      }
      const nextSession = { userId: found.id };
      setSession(nextSession);
      setVault(readVaultData(found.id));
      return { ok: true, user: found };
    },
    [users]
  );

  const registerUser = useCallback(
    (payload: {
      fullName: string;
      username: string;
      password: string;
      pin: string;
      useStarterTemplate: boolean;
    }): { ok: boolean; user?: UserAccount; error?: string } => {
      const cleanUsername = payload.username.trim().toLowerCase();
      if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
        return { ok: false, error: 'Username sudah terdaftar. Gunakan username lain.' };
      }
      if (!/^\d{6}$/.test(payload.pin)) {
        return { ok: false, error: 'PIN harus terdiri dari tepat 6 angka.' };
      }

      const newUser: UserAccount = {
        id: 'u_' + Date.now(),
        fullName: payload.fullName.trim(),
        username: cleanUsername,
        password: payload.password,
        pin: payload.pin,
      };
      const initialVault = createEmptyUserVault(payload.useStarterTemplate);

      setUsers((prev) => [...prev, newUser]);
      try {
        localStorage.setItem(dataKey(newUser.id), JSON.stringify(initialVault));
      } catch {
        // Ignore
      }
      setSession({ userId: newUser.id });
      setVault(initialVault);
      return { ok: true, user: newUser };
    },
    [users]
  );

  const logoutSession = useCallback(() => {
    setSession(null);
  }, []);

  const setSelectedMonth = useCallback((selectedMonth: MonthFilter) => {
    setVault((prev) => ({ ...prev, selectedMonth }));
  }, []);

  const toggleHiddenBalance = useCallback(() => {
    setVault((prev) => ({ ...prev, hiddenBalance: !prev.hiddenBalance }));
  }, []);

  const addAccount = useCallback(
    (payload: {
      name: string;
      category: AccountCategory;
      balance: number;
      monthlyTarget?: number;
      dueDay?: number;
    }) => {
      const monthlyHistory = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (payload.category === 'SAVINGS') {
        monthlyHistory[11] = Math.max(0, payload.balance);
      }
      const newAcc: Account = {
        id: 'a' + Date.now(),
        name: payload.name.trim(),
        category: payload.category,
        balance: Math.max(0, payload.balance),
        monthlyTarget: payload.category === 'DEBT' ? Math.max(0, payload.monthlyTarget ?? payload.balance) : undefined,
        dueDay: payload.dueDay,
        paidMonths: [],
        monthlyHistory,
      };
      setVault((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAcc],
      }));
      return newAcc;
    },
    []
  );

  const payMonthlyDebt = useCallback((accountId: string, ym = '2026-12') => {
    setVault((prev) => {
      const debtAcc = prev.accounts.find((a) => a.id === accountId);
      if (!debtAcc) return prev;
      const alreadyPaid = debtAcc.paidMonths?.includes(ym);
      const amount = debtAcc.monthlyTarget ?? debtAcc.balance;
      const monthIdx = Number(ym.split('-')[1]) - 1;

      if (alreadyPaid) {
        const accounts = prev.accounts.map((a) => {
          if (a.id !== accountId) return a;
          const nextHistory = [...a.monthlyHistory];
          nextHistory[monthIdx] = 0;
          return {
            ...a,
            paidMonths: (a.paidMonths ?? []).filter((m) => m !== ym),
            monthlyHistory: nextHistory,
          };
        });
        return { ...prev, accounts };
      }

      const newTx: Transaction = {
        id: 't' + Date.now(),
        date: `${ym}-${String(debtAcc.dueDay ?? 20).padStart(2, '0')}`,
        accountId: debtAcc.id,
        accountName: debtAcc.name,
        type: 'btn',
        amount,
        isAmountPending: false,
        note: `Bayar cicilan ${debtAcc.name}`,
      };

      const { accounts, goals } = applyTransactionImpact(prev.accounts, prev.goals, newTx, 1);
      return {
        ...prev,
        accounts,
        goals,
        transactions: [newTx, ...prev.transactions],
      };
    });
  }, []);

  const addTransaction = useCallback(
    (payload: {
      accountId: string;
      type: TransactionType;
      amount: number | null;
      isAmountPending: boolean;
      goalId?: string;
      note: string;
      date: string;
    }) => {
      setVault((prev) => {
        const targetAcc = prev.accounts.find((a) => a.id === payload.accountId) ?? prev.accounts[0];
        if (!targetAcc) return prev;

        const cleanAmount = payload.isAmountPending ? null : Math.max(0, payload.amount ?? 0);
        const defaultNote = payload.isAmountPending
          ? `Nabung ke ${targetAcc.name} (Lupa jumlah)`
          : payload.type === 'btn' || targetAcc.category === 'DEBT'
            ? `Bayar cicilan ${targetAcc.name}`
            : payload.type === 'setor'
              ? `Setoran ke ${targetAcc.name}`
              : `Penarikan dari ${targetAcc.name}`;

        const newTx: Transaction = {
          id: 't' + Date.now(),
          date: payload.date,
          accountId: targetAcc.id,
          accountName: targetAcc.name,
          type: payload.type,
          amount: cleanAmount,
          isAmountPending: payload.isAmountPending,
          goalId: payload.goalId || undefined,
          note: payload.note.trim() || defaultNote,
        };

        const { accounts, goals } = applyTransactionImpact(prev.accounts, prev.goals, newTx, 1);
        return {
          ...prev,
          accounts,
          goals,
          transactions: [newTx, ...prev.transactions],
        };
      });
    },
    []
  );

  const updateTransaction = useCallback(
    (
      txId: string,
      updates: {
        accountId: string;
        type: TransactionType;
        amount: number | null;
        isAmountPending: boolean;
        goalId?: string;
        note: string;
        date: string;
      }
    ) => {
      setVault((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === txId);
        if (!oldTx) return prev;
        const targetAcc = prev.accounts.find((a) => a.id === updates.accountId) ?? prev.accounts[0];
        if (!targetAcc) return prev;

        // 1. Revert old transaction impact
        const reverted = applyTransactionImpact(prev.accounts, prev.goals, oldTx, -1);

        // 2. Build updated transaction
        const updatedTx: Transaction = {
          ...oldTx,
          accountId: targetAcc.id,
          accountName: targetAcc.name,
          type: updates.type,
          amount: updates.isAmountPending ? null : Math.max(0, updates.amount ?? 0),
          isAmountPending: updates.isAmountPending,
          goalId: updates.goalId || undefined,
          note: updates.note.trim() || oldTx.note,
          date: updates.date,
        };

        // 3. Apply new impact
        const applied = applyTransactionImpact(reverted.accounts, reverted.goals, updatedTx, 1);

        return {
          ...prev,
          accounts: applied.accounts,
          goals: applied.goals,
          transactions: prev.transactions.map((t) => (t.id === txId ? updatedTx : t)),
        };
      });
    },
    []
  );

  const deleteTransaction = useCallback((txId: string) => {
    setVault((prev) => {
      const oldTx = prev.transactions.find((t) => t.id === txId);
      if (!oldTx) return prev;
      const reverted = applyTransactionImpact(prev.accounts, prev.goals, oldTx, -1);
      return {
        ...prev,
        accounts: reverted.accounts,
        goals: reverted.goals,
        transactions: prev.transactions.filter((t) => t.id !== txId),
      };
    });
  }, []);

  const resolvePendingTransaction = useCallback((txId: string, amount: number) => {
    if (amount <= 0) return;
    setVault((prev) => {
      const oldTx = prev.transactions.find((t) => t.id === txId);
      if (!oldTx) return prev;
      const resolvedTx: Transaction = {
        ...oldTx,
        isAmountPending: false,
        amount,
        note: oldTx.note.replace(/\s*\(Lupa jumlah\)/i, '') || `Setoran ke ${oldTx.accountName}`,
      };
      const applied = applyTransactionImpact(prev.accounts, prev.goals, resolvedTx, 1);
      return {
        ...prev,
        accounts: applied.accounts,
        goals: applied.goals,
        transactions: prev.transactions.map((t) => (t.id === txId ? resolvedTx : t)),
      };
    });
  }, []);

  const addGoal = useCallback(
    (payload: { title: string; target: number; freq: GoalFrequency; pacing?: string }) => {
      const target = Math.max(1, payload.target);
      const newGoal: Goal = {
        id: 'g' + Date.now(),
        title: payload.title.trim(),
        freq: payload.freq,
        pacing: payload.pacing?.trim() || calculateGoalPacing(target, payload.freq),
        current: 0,
        target,
      };
      setVault((prev) => ({ ...prev, goals: [...prev.goals, newGoal] }));
      return newGoal;
    },
    []
  );

  const allocateToGoal = useCallback((goalId: string, amount: number) => {
    if (amount <= 0) return;
    setVault((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goalId ? { ...g, current: g.current + amount } : g)),
    }));
  }, []);

  return {
    users,
    session,
    activeUser,
    vault,
    loginUser,
    registerUser,
    logoutSession,
    setSelectedMonth,
    toggleHiddenBalance,
    addAccount,
    payMonthlyDebt,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resolvePendingTransaction,
    addGoal,
    allocateToGoal,
  };
}
