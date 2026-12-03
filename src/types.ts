export type ScreenRoute = 'splash' | 'pin' | 'auth' | 'app';
export type AppTab = 'home' | 'kalender' | 'goals' | 'rekap';
export type AccountCategory = 'SAVINGS' | 'DEBT';
export type TransactionType = 'setor' | 'tarik' | 'btn';
export type GoalFrequency = 'Harian' | 'Mingguan' | 'Bulanan' | 'Fleksibel';
export type MonthFilter = 'Des 2026' | 'Nov 2026' | 'Semua Waktu';

export interface UserAccount {
  id: string;
  fullName: string;
  username: string;
  password: string;
  pin: string;
}

export interface SessionState {
  userId: string;
}

export interface Account {
  id: string;
  name: string;
  category: AccountCategory;
  balance: number;
  monthlyTarget?: number;
  dueDay?: number;
  paidMonths?: string[]; // YYYY-MM strings e.g. '2026-12'
  /** Historical Jan..Dec 2026 monthly baseline in IDR */
  monthlyHistory: number[];
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  accountId: string;
  accountName: string;
  type: TransactionType;
  amount: number | null;
  isAmountPending: boolean;
  goalId?: string;
  note: string;
}

export interface Goal {
  id: string;
  title: string;
  freq: GoalFrequency;
  pacing: string;
  current: number;
  target: number;
  isPriority?: boolean;
}

export interface UserVaultData {
  selectedMonth: MonthFilter;
  hiddenBalance: boolean;
  accounts: Account[];
  transactions: Transaction[];
  goals: Goal[];
}
