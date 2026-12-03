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
import { calculateGoalPacing, formatRp } from '../utils/format';
import {
  getNetSavings,
  getTotalGoalAllocated,
  reconcileGoalAllocations,
} from '../utils/savings';

const USERS_KEY = 'tabungku_users';
const SESSION_KEY = 'tabungku_session';
const dataKey = (userId: string) => `tabungku_data_${userId}`;

const DEMO_USER: UserAccount = {
  id: 'u_rahma',
  fullName: 'Rahma',
  username: 'rahma.putri',
  password: 'rahma123',
  pin: '123456',
  biometricEnabled: false,
};

function createRahmaTemplateAccounts(): Account[] {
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
      totalDebt: 10200000,
      totalPaid: 9350000,
      installmentTarget: 850000,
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

function createZeroTemplateAccounts(initialBalance = 0): Account[] {
  const safeInitial = Math.max(0, initialBalance);
  const firstHistory = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, safeInitial];
  const zeroHistory = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  return [
    {
      id: 'a1',
      name: 'SeaBank',
      category: 'SAVINGS',
      balance: safeInitial,
      monthlyHistory: firstHistory,
    },
    {
      id: 'a2',
      name: 'GoPay',
      category: 'SAVINGS',
      balance: 0,
      monthlyHistory: [...zeroHistory],
    },
    {
      id: 'a3',
      name: 'blu BCA',
      category: 'SAVINGS',
      balance: 0,
      monthlyHistory: [...zeroHistory],
    },
    {
      id: 'a4',
      name: 'BTN',
      category: 'DEBT',
      balance: 0,
      totalDebt: 0,
      totalPaid: 0,
      installmentTarget: 0,
      monthlyTarget: 0,
      dueDay: 20,
      paidMonths: [],
      monthlyHistory: [...zeroHistory],
    },
  ];
}

function createRahmaSeedData(): UserVaultData {
  return {
    selectedMonth: 'Des 2026',
    hiddenBalance: false,
    accounts: createRahmaTemplateAccounts(),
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
        current: 10000000,
        target: 20000000,
        isPriority: true,
      },
      {
        id: 'g2',
        title: 'Liburan & Healing',
        freq: 'Bulanan',
        pacing: 'Rp 600.000 / bulan',
        current: 2850000,
        target: 8000000,
      },
    ],
  };
}

function createEmptyUserVault(useTemplate: boolean, initialBalance = 0): UserVaultData {
  const safeInitial = Math.max(0, initialBalance);
  const accounts: Account[] = useTemplate
    ? createZeroTemplateAccounts(safeInitial)
    : safeInitial > 0
      ? [
          {
            id: 'a' + Date.now(),
            name: 'Tabungan Utama',
            category: 'SAVINGS',
            balance: safeInitial,
            monthlyHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, safeInitial],
          },
        ]
      : [];

  return {
    selectedMonth: 'Des 2026',
    hiddenBalance: false,
    accounts,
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

function migrateAccounts(rawAccounts: Account[]): Account[] {
  return rawAccounts.map((acc) => {
    if (acc.category !== 'DEBT') return acc;
    const installmentTarget = Math.max(0, acc.installmentTarget ?? acc.monthlyTarget ?? 0);
    if (acc.totalDebt !== undefined && acc.totalPaid !== undefined) {
      const safeDebt = Math.max(0, acc.totalDebt);
      const safePaid = Math.max(0, acc.totalPaid);
      return {
        ...acc,
        totalDebt: safeDebt,
        totalPaid: safePaid,
        balance: Math.max(0, safeDebt - safePaid),
        installmentTarget,
        monthlyTarget: installmentTarget,
      };
    }

    const paidFromHistory = (acc.monthlyHistory ?? []).reduce((s, v) => s + (v || 0), 0);
    const totalPaid = Math.max(0, acc.totalPaid ?? paidFromHistory);
    const remaining = Math.max(0, acc.balance ?? 0);
    const totalDebt = Math.max(0, acc.totalDebt ?? remaining + totalPaid);

    return {
      ...acc,
      totalDebt,
      totalPaid,
      balance: Math.max(0, totalDebt - totalPaid),
      installmentTarget,
      monthlyTarget: installmentTarget,
    };
  });
}

function readVaultData(userId: string): UserVaultData {
  try {
    const raw = localStorage.getItem(dataKey(userId));
    if (!raw) {
      return userId === DEMO_USER.id ? createRahmaSeedData() : createEmptyUserVault(false);
    }
    const parsed = JSON.parse(raw) as Partial<UserVaultData>;
    const migratedAccounts = Array.isArray(parsed.accounts)
      ? migrateAccounts(parsed.accounts)
      : [];
    const rawGoals = Array.isArray(parsed.goals) ? parsed.goals : [];
    return {
      selectedMonth: parsed.selectedMonth ?? 'Des 2026',
      hiddenBalance: Boolean(parsed.hiddenBalance),
      accounts: migratedAccounts,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: reconcileGoalAllocations(migratedAccounts, rawGoals),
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
      const currentPaid = Math.max(0, acc.totalPaid ?? 0);
      const currentTotalDebt = Math.max(0, acc.totalDebt ?? acc.balance + currentPaid);
      const nextPaid = Math.max(0, currentPaid + amt);
      const nextRemaining = Math.max(0, currentTotalDebt - nextPaid);

      nextHistory[monthIdx] = Math.max(0, (nextHistory[monthIdx] || 0) + amt);
      const existingPaid = new Set(acc.paidMonths ?? []);
      if (direction === 1) existingPaid.add(ym);
      else if (nextHistory[monthIdx] <= 0) existingPaid.delete(ym);

      return {
        ...acc,
        totalDebt: currentTotalDebt,
        totalPaid: nextPaid,
        balance: nextRemaining,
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

  const targetAcc = accounts.find((a) => a.id === tx.accountId);
  const isSavingsSetor = tx.type === 'setor' && targetAcc?.category === 'SAVINGS';

  const rawNextGoals =
    tx.goalId && isSavingsSetor
      ? goals.map((g) =>
          g.id === tx.goalId ? { ...g, current: Math.max(0, g.current + amt) } : g
        )
      : goals;

  return {
    accounts: nextAccounts,
    goals: reconcileGoalAllocations(nextAccounts, rawNextGoals),
  };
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
      initialBalance?: number;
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
        biometricEnabled: false,
      };
      const initialVault = createEmptyUserVault(
        payload.useStarterTemplate,
        payload.initialBalance ?? 0
      );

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

  const resetUserPassword = useCallback(
    (payload: {
      username: string;
      fullName: string;
      newPassword: string;
    }): { ok: boolean; user?: UserAccount; error?: string } => {
      const cleanUser = payload.username.trim().toLowerCase();
      const cleanName = payload.fullName.trim().toLowerCase();
      if (!cleanUser || !cleanName) {
        return { ok: false, error: 'Masukkan username dan nama lengkap akun Anda.' };
      }
      const found = users.find((u) => u.username.toLowerCase() === cleanUser);
      if (!found) {
        return { ok: false, error: 'Username tidak ditemukan.' };
      }
      if (found.fullName.trim().toLowerCase() !== cleanName) {
        return { ok: false, error: 'Nama lengkap tidak sesuai dengan akun tersebut.' };
      }
      if (!payload.newPassword.trim()) {
        return { ok: false, error: 'Masukkan kata sandi baru.' };
      }
      const updatedUser: UserAccount = { ...found, password: payload.newPassword };
      setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
      return { ok: true, user: updatedUser };
    },
    [users]
  );

  const resetUserPin = useCallback(
    (payload: {
      userId: string;
      password: string;
      newPin: string;
    }): { ok: boolean; error?: string } => {
      const found = users.find((u) => u.id === payload.userId);
      if (!found) {
        return { ok: false, error: 'Akun tidak ditemukan.' };
      }
      if (found.password !== payload.password) {
        return { ok: false, error: 'Kata sandi akun tidak sesuai.' };
      }
      if (!/^\d{6}$/.test(payload.newPin)) {
        return { ok: false, error: 'PIN baru harus terdiri dari tepat 6 angka.' };
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === found.id ? { ...u, pin: payload.newPin } : u))
      );
      return { ok: true };
    },
    [users]
  );

  const setUserBiometricEnabled = useCallback(
    (payload: {
      userId: string;
      pin?: string;
      enabled: boolean;
    }): { ok: boolean; error?: string } => {
      const found = users.find((u) => u.id === payload.userId);
      if (!found) {
        return { ok: false, error: 'Akun tidak ditemukan.' };
      }
      if (payload.enabled && found.pin !== payload.pin) {
        return { ok: false, error: 'PIN 6-digit tidak sesuai. Konfirmasi PIN untuk mengaktifkan.' };
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === found.id ? { ...u, biometricEnabled: payload.enabled } : u
        )
      );
      return { ok: true };
    },
    [users]
  );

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
      totalDebt?: number;
      installmentTarget?: number;
      monthlyTarget?: number;
      dueDay?: number;
    }) => {
      const monthlyHistory = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (payload.category === 'SAVINGS') {
        monthlyHistory[11] = Math.max(0, payload.balance);
      }
      const isDebt = payload.category === 'DEBT';
      const safeTotalDebt = isDebt ? Math.max(0, payload.totalDebt ?? payload.balance) : 0;
      const safeInstallment = isDebt
        ? Math.max(0, payload.installmentTarget ?? payload.monthlyTarget ?? 0)
        : 0;

      const newAcc: Account = {
        id: 'a' + Date.now(),
        name: payload.name.trim(),
        category: payload.category,
        balance: isDebt ? safeTotalDebt : Math.max(0, payload.balance),
        totalDebt: isDebt ? safeTotalDebt : undefined,
        totalPaid: isDebt ? 0 : undefined,
        installmentTarget: isDebt ? safeInstallment : undefined,
        monthlyTarget: isDebt ? safeInstallment : undefined,
        dueDay: isDebt ? payload.dueDay : undefined,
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

  const updateAccount = useCallback(
    (
      accountId: string,
      payload: {
        name: string;
        category: AccountCategory;
        balance: number;
        totalDebt?: number;
        installmentTarget?: number;
        monthlyTarget?: number;
        dueDay?: number;
      }
    ) => {
      const cleanName = payload.name.trim();
      if (!cleanName) return;
      setVault((prev) => {
        const nextAccounts = prev.accounts.map((acc) => {
          if (acc.id !== accountId) return acc;
          if (payload.category === 'DEBT') {
            const safeTotalDebt = Math.max(0, payload.totalDebt ?? payload.balance);
            const existingPaid = acc.category === 'DEBT' ? Math.max(0, acc.totalPaid ?? 0) : 0;
            const safeInstallment = Math.max(
              0,
              payload.installmentTarget ?? payload.monthlyTarget ?? 0
            );
            return {
              ...acc,
              name: cleanName,
              category: 'DEBT' as AccountCategory,
              totalDebt: safeTotalDebt,
              totalPaid: existingPaid,
              balance: Math.max(0, safeTotalDebt - existingPaid),
              installmentTarget: safeInstallment,
              monthlyTarget: safeInstallment,
              dueDay: payload.dueDay,
            };
          }

          const nextBal = Math.max(0, payload.balance);
          return {
            ...acc,
            name: cleanName,
            category: 'SAVINGS' as AccountCategory,
            balance: nextBal,
            totalDebt: undefined,
            totalPaid: undefined,
            installmentTarget: undefined,
            monthlyTarget: undefined,
            dueDay: undefined,
          };
        });

        return {
          ...prev,
          accounts: nextAccounts,
          goals: reconcileGoalAllocations(nextAccounts, prev.goals),
          transactions: prev.transactions.map((tx) =>
            tx.accountId === accountId ? { ...tx, accountName: cleanName } : tx
          ),
        };
      });
    },
    []
  );

  const deleteAccount = useCallback((accountId: string) => {
    setVault((prev) => {
      const nextAccounts = prev.accounts.filter((acc) => acc.id !== accountId);
      return {
        ...prev,
        accounts: nextAccounts,
        goals: reconcileGoalAllocations(nextAccounts, prev.goals),
        transactions: prev.transactions.filter((tx) => tx.accountId !== accountId),
      };
    });
  }, []);

  const resetUserVaultData = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      selectedMonth: 'Des 2026',
      hiddenBalance: false,
      accounts: prev.accounts.map((acc) => ({
        ...acc,
        balance: 0,
        totalDebt: acc.category === 'DEBT' ? 0 : undefined,
        totalPaid: acc.category === 'DEBT' ? 0 : undefined,
        installmentTarget: acc.category === 'DEBT' ? 0 : undefined,
        monthlyTarget: acc.category === 'DEBT' ? 0 : undefined,
        paidMonths: [],
        monthlyHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      })),
      transactions: [],
      goals: [],
    }));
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
    (payload: {
      title: string;
      target: number;
      current?: number;
      freq: GoalFrequency;
      deadline?: string;
      pacing?: string;
    }) => {
      const target = Math.max(1, payload.target);
      const requestedCurrent = Math.max(0, payload.current ?? 0);
      const newGoalId = 'g' + Date.now();

      setVault((prev) => {
        const netSavings = getNetSavings(prev.accounts);
        const totalAllocated = getTotalGoalAllocated(prev.goals);
        const maxAlloc = Math.max(0, netSavings - totalAllocated);
        const safeCurrent = Math.min(requestedCurrent, maxAlloc);
        const remaining = Math.max(0, target - safeCurrent);

        const newGoal: Goal = {
          id: newGoalId,
          title: payload.title.trim(),
          freq: payload.freq,
          pacing: payload.pacing?.trim() || calculateGoalPacing(remaining, payload.freq),
          current: safeCurrent,
          target,
          deadline: payload.deadline?.trim() || undefined,
        };

        const nextGoals = reconcileGoalAllocations(prev.accounts, [...prev.goals, newGoal]);
        return { ...prev, goals: nextGoals };
      });
    },
    []
  );

  const updateGoal = useCallback(
    (
      goalId: string,
      payload: {
        title: string;
        target: number;
        current: number;
        freq: GoalFrequency;
        deadline?: string;
        pacing?: string;
      }
    ) => {
      const cleanTitle = payload.title.trim();
      if (!cleanTitle) return;
      const safeTarget = Math.max(1, payload.target);
      const requestedCurrent = Math.max(0, payload.current);

      setVault((prev) => {
        const netSavings = getNetSavings(prev.accounts);
        const otherAllocated = prev.goals
          .filter((g) => g.id !== goalId)
          .reduce((sum, g) => sum + Math.max(0, g.current || 0), 0);
        const maxAllowed = Math.max(0, netSavings - otherAllocated);
        const safeCurrent = Math.min(requestedCurrent, maxAllowed);
        const remaining = Math.max(0, safeTarget - safeCurrent);

        const nextGoals = prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                title: cleanTitle,
                target: safeTarget,
                current: safeCurrent,
                freq: payload.freq,
                deadline: payload.deadline?.trim() || undefined,
                pacing: payload.pacing?.trim() || calculateGoalPacing(remaining, payload.freq),
              }
            : g
        );

        return {
          ...prev,
          goals: reconcileGoalAllocations(prev.accounts, nextGoals),
        };
      });
    },
    []
  );

  const deleteGoal = useCallback((goalId: string) => {
    setVault((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
      transactions: prev.transactions.map((tx) =>
        tx.goalId === goalId ? { ...tx, goalId: undefined } : tx
      ),
    }));
  }, []);

  const allocateToGoal = useCallback(
    (goalId: string, amount: number): { ok: boolean; error?: string; allocated?: number } => {
      if (amount <= 0) {
        return { ok: false, error: 'Masukkan nominal setoran yang valid.' };
      }

      const netSavings = getNetSavings(vault.accounts);
      const totalAllocated = getTotalGoalAllocated(vault.goals);
      const unallocated = Math.max(0, netSavings - totalAllocated);

      if (amount > unallocated) {
        return {
          ok: false,
          error: `Nominal melebihi Dana Belum Teralokasi (${formatRp(unallocated)}).`,
        };
      }

      setVault((prev) => {
        const prevNet = getNetSavings(prev.accounts);
        const prevAlloc = getTotalGoalAllocated(prev.goals);
        const maxAlloc = Math.max(0, prevNet - prevAlloc);
        const safeAdd = Math.min(amount, maxAlloc);
        if (safeAdd <= 0) return prev;

        const nextGoals = prev.goals.map((g) =>
          g.id === goalId ? { ...g, current: g.current + safeAdd } : g
        );

        return {
          ...prev,
          goals: reconcileGoalAllocations(prev.accounts, nextGoals),
        };
      });

      return { ok: true, allocated: amount };
    },
    [vault.accounts, vault.goals]
  );

  return {
    users,
    session,
    activeUser,
    vault,
    loginUser,
    registerUser,
    logoutSession,
    resetUserPassword,
    resetUserPin,
    setUserBiometricEnabled,
    setSelectedMonth,
    toggleHiddenBalance,
    addAccount,
    updateAccount,
    deleteAccount,
    resetUserVaultData,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    resolvePendingTransaction,
    addGoal,
    updateGoal,
    deleteGoal,
    allocateToGoal,
  };
}
