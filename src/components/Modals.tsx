import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Fingerprint,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  Account,
  AccountCategory,
  Goal,
  GoalFrequency,
  Transaction,
  TransactionType,
  UserAccount,
} from '../types';
import { calculateGoalPacing, formatDisplayDate, formatRp } from '../utils/format';
import { getDebtMetrics } from '../utils/debt';

/* ─── 1. Quick Transaction Modal (Create & Edit) ───────────────────────── */

interface QuickTxModalProps {
  open: boolean;
  accounts: Account[];
  goals: Goal[];
  initialDate: string;
  initialType?: TransactionType;
  initialAccountId?: string;
  initialAmount?: number;
  editingTx?: Transaction | null;
  onClose: () => void;
  onSubmit: (payload: {
    accountId: string;
    type: TransactionType;
    amount: number | null;
    isAmountPending: boolean;
    goalId?: string;
    note: string;
    date: string;
  }) => void;
}

const TX_PRESETS = [
  { label: '+50rb', value: 50000 },
  { label: '+100rb', value: 100000 },
  { label: '+500rb', value: 500000 },
  { label: '+1jt', value: 1000000 },
];

export const QuickTransactionModal: React.FC<QuickTxModalProps> = ({
  open,
  accounts,
  goals,
  initialDate,
  initialType = 'setor',
  initialAccountId,
  initialAmount,
  editingTx,
  onClose,
  onSubmit,
}) => {
  const [txType, setTxType] = useState<TransactionType>('setor');
  const [selectedAccId, setSelectedAccId] = useState<string>(accounts[0]?.id ?? '');
  const [isPending, setIsPending] = useState(false);
  const [amount, setAmount] = useState('500000');
  const [goalId, setGoalId] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(initialDate);

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setTxType(editingTx.type);
      setSelectedAccId(editingTx.accountId);
      setIsPending(editingTx.isAmountPending);
      setAmount(editingTx.amount !== null ? String(editingTx.amount) : '500000');
      setGoalId(editingTx.goalId ?? '');
      setNote(editingTx.note);
      setDate(editingTx.date);
    } else {
      const defaultAcc =
        (initialAccountId && accounts.find((a) => a.id === initialAccountId)) ||
        (initialType === 'btn'
          ? accounts.find((a) => a.category === 'DEBT') ?? accounts[0]
          : accounts.find((a) => a.category === 'SAVINGS') ?? accounts[0]);
      setTxType(initialType);
      setSelectedAccId(defaultAcc?.id ?? '');
      setIsPending(false);
      setAmount(
        initialAmount !== undefined && initialAmount > 0 ? String(initialAmount) : '500000'
      );
      setGoalId('');
      setNote('');
      setDate(initialDate);
    }
  }, [open, initialDate, initialType, initialAccountId, initialAmount, editingTx, accounts]);

  if (!open) return null;

  const numericAmount = parseInt(amount || '0', 10) || 0;
  const selectedAccount = accounts.find((a) => a.id === selectedAccId) ?? accounts[0];

  const handleSelectType = (nextType: TransactionType) => {
    setTxType(nextType);
    if (editingTx) return;
    if (nextType === 'btn') {
      const debtAcc = accounts.find((a) => a.category === 'DEBT');
      if (debtAcc) {
        setSelectedAccId(debtAcc.id);
        const m = getDebtMetrics(debtAcc);
        if (m.installmentTarget > 0) {
          setAmount(String(Math.min(m.installmentTarget, m.remainingDebt || m.installmentTarget)));
        }
      }
    } else if (selectedAccount?.category === 'DEBT') {
      const savAcc = accounts.find((a) => a.category === 'SAVINGS');
      if (savAcc) setSelectedAccId(savAcc.id);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPending && numericAmount <= 0) return;
    onSubmit({
      accountId: selectedAccId || accounts[0]?.id || '',
      type: txType,
      amount: isPending ? null : numericAmount,
      isAmountPending: isPending,
      goalId: txType === 'setor' && goalId ? goalId : undefined,
      note,
      date,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-pine/75 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#16271D] border-t border-x border-[#B6C6A9]/25 p-5 flex flex-col gap-3 shadow-2xl animate-tab-enter max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            {editingTx
              ? 'Edit Transaksi'
              : txType === 'btn'
                ? 'Catat Bayar Utang'
                : 'Catat Transaksi'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-full glass-input">
          {(
            [
              { id: 'setor', label: 'Setor (+)' },
              { id: 'tarik', label: 'Tarik (-)' },
              { id: 'btn', label: 'Bayar Utang' },
            ] as { id: TransactionType; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectType(t.id)}
              className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                txType === t.id
                  ? t.id === 'btn'
                    ? 'bg-coral text-on-coral'
                    : 'bg-primary text-on-primary'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {accounts.length === 0 ? (
          <p className="text-xs text-amber">Tambahkan rekening terlebih dahulu sebelum mencatat transaksi.</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedAccId(acc.id)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                    selectedAccId === acc.id
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'glass-input text-on-surface hover:bg-white/10'
                  }`}
                >
                  {acc.name}
                </button>
              ))}
            </div>
            {selectedAccount?.category === 'DEBT' && (
              <p className="text-[11px] text-coral font-medium px-1 tabular-nums">
                Sisa utang {selectedAccount.name}: {formatRp(getDebtMetrics(selectedAccount).remainingDebt)}
              </p>
            )}
          </div>
        )}

        <label className="flex items-center justify-between gap-2 rounded-2xl glass-amber px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs text-amber font-medium">
            Ingat nabung, tapi lupa jumlahnya? (Isi nanti)
          </span>
          <input
            type="checkbox"
            checked={isPending}
            onChange={(e) => setIsPending(e.target.checked)}
            className="w-4 h-4 rounded accent-[#D99B52] cursor-pointer"
          />
        </label>

        <div className={`flex flex-col gap-2 transition-opacity ${isPending ? 'opacity-40' : ''}`}>
          <div className="flex items-center justify-between text-xs text-on-surface-muted px-1">
            <span>Nominal</span>
            {!isPending && numericAmount > 0 && (
              <span className="text-primary font-semibold tabular-nums">
                {formatRp(numericAmount)}
              </span>
            )}
          </div>
          <input
            type="number"
            min={0}
            disabled={isPending}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Nominal (Rp)"
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-lg font-bold text-on-surface tabular-nums"
          />
          <div className="flex items-center gap-2 flex-wrap">
            {TX_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                disabled={isPending}
                onClick={() =>
                  setAmount((prev) => String((parseInt(prev || '0', 10) || 0) + p.value))
                }
                className="px-3 py-1 rounded-full glass-input text-xs font-semibold text-primary hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {txType === 'setor' && goals.length > 0 && (
          <select
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-xs text-on-surface bg-surface-card"
            aria-label="Hubungkan ke Goal"
          >
            <option value="">Tidak dihubungkan ke Goal</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                Alokasi ke Goal: {g.title}
              </option>
            ))}
          </select>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat"
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-xs text-on-surface placeholder:text-on-surface-muted/70"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-xs text-on-surface tabular-nums"
          />
        </div>

        <button
          type="submit"
          disabled={accounts.length === 0}
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer disabled:opacity-50"
        >
          {editingTx ? 'Perbarui Transaksi' : 'Simpan Catatan'}
        </button>
      </form>
    </div>
  );
};

/* ─── 2. Add / Edit Account Modal ──────────────────────────────────────── */

interface AddAccountModalProps {
  open: boolean;
  editingAccount?: Account | null;
  defaultCategory?: AccountCategory;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    category: AccountCategory;
    balance: number;
    totalDebt?: number;
    installmentTarget?: number;
    monthlyTarget?: number;
    dueDay?: number;
  }) => void;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({
  open,
  editingAccount,
  defaultCategory = 'SAVINGS',
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AccountCategory>('SAVINGS');
  const [balance, setBalance] = useState('');
  const [totalDebt, setTotalDebt] = useState('');
  const [installmentTarget, setInstallmentTarget] = useState('');
  const [dueDay, setDueDay] = useState('20');

  useEffect(() => {
    if (!open) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setCategory(editingAccount.category);
      if (editingAccount.category === 'DEBT') {
        const m = getDebtMetrics(editingAccount);
        setTotalDebt(String(m.totalDebt));
        setInstallmentTarget(String(m.installmentTarget));
        setBalance(String(m.remainingDebt));
        setDueDay(editingAccount.dueDay ? String(editingAccount.dueDay) : '20');
      } else {
        setBalance(String(editingAccount.balance ?? 0));
        setTotalDebt('');
        setInstallmentTarget('');
        setDueDay('20');
      }
    } else {
      setName('');
      setCategory(defaultCategory);
      setBalance('');
      setTotalDebt('');
      setInstallmentTarget('');
      setDueDay('20');
    }
  }, [open, editingAccount, defaultCategory]);

  if (!open) return null;

  const parsedTotalDebt = Math.max(0, parseInt(totalDebt || '0', 10) || 0);
  const existingPaid =
    editingAccount && editingAccount.category === 'DEBT'
      ? getDebtMetrics(editingAccount).totalPaid
      : 0;
  const previewRemainingDebt = Math.max(0, parsedTotalDebt - existingPaid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedBal = Math.max(0, parseInt(balance || '0', 10) || 0);
    const parsedInstallment = Math.max(0, parseInt(installmentTarget || '0', 10) || 0);
    const parsedDue = parseInt(dueDay || '0', 10);
    const clampedDue =
      !Number.isNaN(parsedDue) && parsedDue >= 1 && parsedDue <= 31 ? parsedDue : undefined;

    onSave({
      name: name.trim(),
      category,
      balance: category === 'DEBT' ? previewRemainingDebt : parsedBal,
      totalDebt: category === 'DEBT' ? parsedTotalDebt : undefined,
      installmentTarget: category === 'DEBT' ? parsedInstallment : undefined,
      monthlyTarget: category === 'DEBT' ? parsedInstallment : undefined,
      dueDay: category === 'DEBT' ? clampedDue : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-dark-pine/80 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#14241A] border-t border-x border-[#B6C6A9]/30 p-5 flex flex-col gap-3.5 shadow-2xl animate-tab-enter max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            {editingAccount ? 'Edit Rekening' : '+ Tambah Rekening'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-on-surface-muted">
            {category === 'DEBT' ? 'Nama Kewajiban / Kreditur' : 'Nama Bank / E-Wallet'}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              category === 'DEBT' ? 'Contoh: BTN / KPR / Kredivo' : 'Contoh: SeaBank / Bank Jago'
            }
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-full glass-input">
          <button
            type="button"
            onClick={() => setCategory('SAVINGS')}
            className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              category === 'SAVINGS'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Tabungan
          </button>
          <button
            type="button"
            onClick={() => setCategory('DEBT')}
            className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              category === 'DEBT'
                ? 'bg-coral text-on-coral'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Utang
          </button>
        </div>

        {category === 'SAVINGS' ? (
          <div className="flex flex-col gap-1">
            <label className="text-xs text-on-surface-muted">
              {editingAccount ? 'Saldo Saat Ini (Rp)' : 'Saldo Awal (Rp, opsional — default 0)'}
            </label>
            <input
              type="number"
              min={0}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="0"
              className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs text-on-surface-muted">Total Pokok Utang (Rp)</label>
                {parsedTotalDebt > 0 && (
                  <span className="text-xs font-semibold text-coral tabular-nums">
                    {formatRp(parsedTotalDebt)}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={0}
                value={totalDebt}
                onChange={(e) => setTotalDebt(e.target.value)}
                placeholder="Contoh: 10000000"
                className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-muted">
                  Patokan Cicilan / Bln (Opsional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={installmentTarget}
                  onChange={(e) => setInstallmentTarget(e.target.value)}
                  placeholder="Contoh: 850000"
                  className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-on-surface-muted">Tgl Jatuh Tempo (1–31)</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                  placeholder="20"
                  className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums"
                />
              </div>
            </div>

            {editingAccount && editingAccount.category === 'DEBT' && (
              <div className="rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/20 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
                <span className="text-on-surface-muted">
                  Terbayar: <strong className="text-primary">{formatRp(existingPaid)}</strong>
                </span>
                <span className="text-on-surface-muted">
                  Sisa: <strong className="text-coral">{formatRp(previewRemainingDebt)}</strong>
                </span>
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer"
        >
          {editingAccount ? 'Simpan Perubahan' : 'Tambah Rekening'}
        </button>
      </form>
    </div>
  );
};

/* ─── 3. Fill Pending Nominal Modal ────────────────────────────────────── */

interface FillPendingModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onSave: (txId: string, amount: number) => void;
}

export const FillPendingModal: React.FC<FillPendingModalProps> = ({
  transaction,
  onClose,
  onSave,
}) => {
  const [amount, setAmount] = useState('500000');

  useEffect(() => {
    if (transaction) setAmount('500000');
  }, [transaction]);

  if (!transaction) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseInt(amount || '0', 10);
    if (numeric <= 0) return;
    onSave(transaction.id, numeric);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-pine/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#16271D] border border-[#B6C6A9]/25 p-5 flex flex-col gap-3.5 shadow-2xl animate-tab-enter"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            Lengkapi Nominal
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-amber font-medium">
          Nabung ke {transaction.accountName} • {formatDisplayDate(transaction.date)}
        </p>

        <input
          type="number"
          min={1000}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full rounded-[14px] glass-input px-3 py-2.5 text-lg font-bold text-on-surface tabular-nums"
          required
        />

        <button
          type="submit"
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer"
        >
          Simpan Nominal
        </button>
      </form>
    </div>
  );
};

/* ─── 4. Add / Edit Goal Modal ─────────────────────────────────────────── */

interface AddGoalModalProps {
  open: boolean;
  editingGoal?: Goal | null;
  netSavings: number;
  totalAllocated: number;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    target: number;
    current: number;
    freq: GoalFrequency;
    deadline?: string;
    pacing: string;
  }) => void;
}

export const AddGoalModal: React.FC<AddGoalModalProps> = ({
  open,
  editingGoal,
  netSavings,
  totalAllocated,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('10000000');
  const [current, setCurrent] = useState('0');
  const [freq, setFreq] = useState<GoalFrequency>('Mingguan');
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setTarget(String(editingGoal.target));
      setCurrent(String(editingGoal.current));
      setFreq(editingGoal.freq);
      setDeadline(editingGoal.deadline ?? '');
    } else {
      setTitle('');
      setTarget('10000000');
      setCurrent('0');
      setFreq('Mingguan');
      setDeadline('');
    }
  }, [open, editingGoal]);

  if (!open) return null;

  const numericTarget = Math.max(0, parseInt(target || '0', 10) || 0);
  const numericCurrent = Math.max(0, parseInt(current || '0', 10) || 0);
  const otherAllocated = editingGoal
    ? Math.max(0, totalAllocated - Math.max(0, editingGoal.current))
    : totalAllocated;
  const maxAllowedCurrent = Math.max(0, netSavings - otherAllocated);
  const unallocatedAfter = Math.max(0, maxAllowedCurrent - numericCurrent);
  const exceedsNetSavings = numericCurrent > maxAllowedCurrent;

  const remaining = Math.max(0, numericTarget - numericCurrent);
  const suggestedPacing = calculateGoalPacing(remaining, freq);
  const previewPct =
    numericTarget > 0 ? Math.min(100, Math.round((numericCurrent / numericTarget) * 100)) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || numericTarget <= 0 || exceedsNetSavings) return;
    onSave({
      title: title.trim(),
      target: numericTarget,
      current: numericCurrent,
      freq,
      deadline: deadline.trim() || undefined,
      pacing: suggestedPacing,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-dark-pine/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#16271D] border border-[#B6C6A9]/25 p-5 flex flex-col gap-3.5 shadow-2xl animate-tab-enter max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            {editingGoal ? 'Edit Goal Tabungan' : '+ Goal Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Net Savings & Unallocated Context Strip */}
        <div className="rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/20 p-3 grid grid-cols-2 gap-2 text-xs">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-on-surface-muted">Total Tabungan Bersih</span>
            <span className="font-semibold text-on-surface tabular-nums">
              {formatRp(netSavings)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-on-surface-muted">Dana Belum Teralokasi</span>
            <span
              className={`font-semibold tabular-nums ${
                exceedsNetSavings ? 'text-coral' : 'text-primary'
              }`}
            >
              {exceedsNetSavings
                ? `Maks. ${formatRp(maxAllowedCurrent)}`
                : formatRp(unallocatedAfter)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-on-surface-muted">Nama Goal</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nama Target (mis. Dana Umrah)"
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-on-surface-muted">Target Nominal (Rp)</label>
            {numericTarget > 0 && (
              <span className="text-xs font-semibold text-primary tabular-nums">
                {formatRp(numericTarget)}
              </span>
            )}
          </div>
          <input
            type="number"
            min={1000}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-on-surface-muted">
              Dana Terkumpul Saat Ini (Rp)
            </label>
            <span
              className={`text-xs font-semibold tabular-nums ${
                exceedsNetSavings ? 'text-coral' : 'text-primary'
              }`}
            >
              {previewPct}%
            </span>
          </div>
          <input
            type="number"
            min={0}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={`w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums ${
              exceedsNetSavings ? 'border border-coral/60' : ''
            }`}
          />
          {exceedsNetSavings && (
            <p className="text-[11px] font-medium text-coral leading-snug mt-0.5" role="alert">
              Alokasi melebihi Dana Belum Teralokasi (maksimal {formatRp(maxAllowedCurrent)} agar
              tidak melebihi Total Tabungan Bersih).
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-on-surface-muted">Ritme Menabung</label>
            <select
              value={freq}
              onChange={(e) => setFreq(e.target.value as GoalFrequency)}
              className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface bg-surface-card"
            >
              <option value="Harian">Harian</option>
              <option value="Mingguan">Mingguan</option>
              <option value="Bulanan">Bulanan</option>
              <option value="Fleksibel">Fleksibel</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-on-surface-muted">Target Tanggal</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-[14px] glass-input px-2.5 py-2.5 text-xs text-on-surface tabular-nums"
            />
          </div>
        </div>

        <div className="rounded-2xl glass-input px-3.5 py-2.5 text-xs text-on-surface-muted flex items-center justify-between gap-2">
          <span>Saran ritme menabung:</span>
          <span className="text-primary font-semibold tabular-nums">{suggestedPacing}</span>
        </div>

        <button
          type="submit"
          disabled={exceedsNetSavings || !title.trim() || numericTarget <= 0}
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {editingGoal ? 'Simpan Perubahan' : 'Simpan Goal'}
        </button>
      </form>
    </div>
  );
};

/* ─── 4b. Reusable Delete Confirmation Modal ───────────────────────────── */

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Ya, Hapus',
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-dark-pine/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#14241A] border border-coral/40 p-5 flex flex-col gap-4 shadow-2xl animate-tab-enter"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-coral-surface border border-coral/40 flex items-center justify-center text-coral shrink-0">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
            <h3
              id="confirm-delete-title"
              className="font-headline text-lg font-semibold text-on-surface"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batal"
            className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-on-surface-muted leading-relaxed">{message}</p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className="min-h-[42px] py-2.5 rounded-full bg-coral text-on-coral text-xs font-semibold hover:brightness-105 cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── 5. Profile & Settings Modal (with 2-Step Safe Data Reset) ────────── */

interface ProfileSettingsModalProps {
  open: boolean;
  user: UserAccount;
  accounts: Account[];
  transactionsCount: number;
  goalsCount: number;
  onClose: () => void;
  onAddAccount: () => void;
  onEditAccount: (acc: Account) => void;
  onDeleteAccount: (accountId: string) => void;
  onResetAllData: () => void;
  onSwitchAccount: () => void;
  onToggleBiometric: (enabled: boolean, pin?: string) => { ok: boolean; error?: string };
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  open,
  user,
  accounts,
  transactionsCount,
  goalsCount,
  onClose,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onResetAllData,
  onSwitchAccount,
  onToggleBiometric,
}) => {
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [confirmChecked, setConfirmChecked] = useState(false);

  const [bioPinPromptOpen, setBioPinPromptOpen] = useState(false);
  const [bioConfirmPin, setBioConfirmPin] = useState('');
  const [showBioPin, setShowBioPin] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setResetStep(0);
      setConfirmChecked(false);
      setBioPinPromptOpen(false);
      setBioConfirmPin('');
      setShowBioPin(false);
      setBioError(null);
    }
  }, [open]);

  if (!open) return null;

  const isBiometricEnabled = Boolean(user.biometricEnabled);

  const initial = (user.fullName.trim()[0] || 'R').toUpperCase();

  const handleConfirmReset = () => {
    if (!confirmChecked) return;
    onResetAllData();
    setResetStep(0);
    setConfirmChecked(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-pine/80 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#14241A] border-t border-x border-[#B6C6A9]/30 p-5 flex flex-col gap-4 shadow-2xl animate-tab-enter max-h-[88vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            Profil &amp; Pengaturan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* User Profile Card */}
        <div className="rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/20 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-base font-bold shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{user.fullName}</p>
              <p className="text-xs text-on-surface-muted truncate">@{user.username}</p>
              <p className="text-[11px] text-primary font-medium flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>PIN 6-digit aktif</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchAccount();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full glass-input text-xs font-semibold text-on-surface hover:text-primary cursor-pointer shrink-0 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ganti Akun</span>
          </button>
        </div>

        {/* Security & Biometric Opt-In Section */}
        <section className="rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/20 p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  isBiometricEnabled
                    ? 'bg-secondary text-primary'
                    : 'glass-input text-on-surface-muted'
                }`}
              >
                <Fingerprint className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold text-on-surface">Kunci Sidik Jari</p>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isBiometricEnabled
                        ? 'bg-secondary text-primary'
                        : 'bg-white/5 text-on-surface-muted'
                    }`}
                  >
                    {isBiometricEnabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-[11px] text-on-surface-muted leading-snug mt-0.5">
                  {isBiometricEnabled
                    ? 'Memerlukan langkah verifikasi sebelum membuka brankas.'
                    : 'PIN 6-digit adalah kunci utama. Aktifkan dengan konfirmasi PIN.'}
                </p>
              </div>
            </div>

            {isBiometricEnabled ? (
              <button
                type="button"
                onClick={() => {
                  onToggleBiometric(false);
                  setBioPinPromptOpen(false);
                  setBioError(null);
                }}
                className="px-3 py-1.5 rounded-full glass-input text-xs font-semibold text-coral hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
              >
                Nonaktifkan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBioConfirmPin('');
                  setShowBioPin(false);
                  setBioError(null);
                  setBioPinPromptOpen((v) => !v);
                }}
                className="px-3 py-1.5 rounded-full bg-secondary text-primary text-xs font-semibold hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {bioPinPromptOpen ? 'Batal' : 'Aktifkan'}
              </button>
            )}
          </div>

          {bioPinPromptOpen && !isBiometricEnabled && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBioError(null);
                const res = onToggleBiometric(true, bioConfirmPin);
                if (!res.ok) {
                  setBioError(res.error ?? 'PIN tidak sesuai.');
                  return;
                }
                setBioPinPromptOpen(false);
                setBioConfirmPin('');
              }}
              className="pt-2 border-t border-outline flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bio-confirm-pin"
                  className="text-xs font-medium text-on-surface-muted"
                >
                  Konfirmasi 6-Digit PIN Anda
                </label>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    bioConfirmPin.length === 6 ? 'text-primary' : 'text-on-surface-muted'
                  }`}
                >
                  {bioConfirmPin.length}/6 angka
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    id="bio-confirm-pin"
                    type={showBioPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    value={bioConfirmPin}
                    onChange={(e) => setBioConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Masukkan 6-Digit PIN"
                    className="w-full rounded-[14px] glass-input pl-3 pr-10 py-2 text-sm text-on-surface tabular-nums"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowBioPin((s) => !s)}
                    aria-label={showBioPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary cursor-pointer"
                  >
                    {showBioPin ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Konfirmasi
                </button>
              </div>
              {bioError && (
                <p className="text-xs font-medium text-coral" role="alert">
                  {bioError}
                </p>
              )}
            </form>
          )}
        </section>

        {/* Account Management List */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
              Kelola Rekening ({accounts.length})
            </h3>
            <button
              type="button"
              onClick={onAddAccount}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-primary text-xs font-semibold cursor-pointer hover:brightness-110"
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>

          {accounts.length === 0 ? (
            <p className="text-xs text-on-surface-muted rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/15 px-3.5 py-3">
              Belum ada rekening. Ketuk &ldquo;Tambah&rdquo; untuk membuat rekening baru.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/15 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {acc.name}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          acc.category === 'DEBT' ? 'text-coral' : 'text-primary'
                        }`}
                      >
                        • {acc.category === 'DEBT' ? 'Utang' : 'Tabungan'}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-muted tabular-nums">
                      {acc.category === 'DEBT'
                        ? `Sisa utang: ${formatRp(getDebtMetrics(acc).remainingDebt)}`
                        : formatRp(acc.balance)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditAccount(acc)}
                      aria-label={`Edit rekening ${acc.name}`}
                      className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-primary cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      aria-label={`Hapus rekening ${acc.name}`}
                      className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-coral cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Danger Zone: Kosongkan Semua Data (Reset) */}
        <section className="rounded-2xl bg-coral-surface/90 border border-coral/35 p-4 flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <RotateCcw className="w-4 h-4 text-coral shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-coral">
                Kosongkan Semua Data (Reset)
              </h3>
              <p className="text-xs text-on-surface-muted leading-relaxed mt-0.5">
                Hapus {transactionsCount} mutasi, pending nominal, entri kalender, dan {goalsCount}{' '}
                target Goals. Saldo seluruh rekening direset ke Rp 0, sementara kartu rekening,
                sesi login, dan PIN Anda tetap aman.
              </p>
            </div>
          </div>

          {resetStep === 0 && (
            <button
              type="button"
              onClick={() => {
                setConfirmChecked(false);
                setResetStep(1);
              }}
              className="w-full min-h-[42px] py-2.5 px-4 rounded-full bg-[#2E1E1A] border border-coral/50 text-coral text-xs font-semibold hover:bg-coral hover:text-on-coral transition-colors cursor-pointer"
            >
              Kosongkan Semua Data (Reset)
            </button>
          )}
        </section>
      </div>

      {/* 2-Step Confirmation Modal Overlay */}
      {resetStep > 0 && (
        <div
          className="fixed inset-0 z-[70] bg-dark-pine/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setResetStep(0);
            setConfirmChecked(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#14241A] border border-coral/40 p-5 flex flex-col gap-4 shadow-2xl animate-tab-enter"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-coral-surface border border-coral/40 flex items-center justify-center text-coral shrink-0">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-coral">
                    Konfirmasi {resetStep} dari 2
                  </p>
                  <h3
                    id="reset-dialog-title"
                    className="font-headline text-lg font-semibold text-on-surface"
                  >
                    {resetStep === 1 ? 'Kosongkan Data Akun?' : 'Konfirmasi Terakhir'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetStep(0);
                  setConfirmChecked(false);
                }}
                aria-label="Batal reset"
                className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {resetStep === 1 ? (
              <>
                <ul className="text-xs text-on-surface-muted flex flex-col gap-1.5 rounded-2xl bg-[#1B2E23] border border-[#B6C6A9]/15 p-3.5 leading-relaxed">
                  <li>• Semua mutasi, lupa nominal, &amp; kalender dihapus.</li>
                  <li>• Semua target Goals dihapus.</li>
                  <li>• Saldo semua rekening direset menjadi Rp 0 (kartu rekening tetap ada).</li>
                  <li className="text-primary font-medium">
                    • Sesi login &amp; PIN 6-digit Anda tetap aman.
                  </li>
                </ul>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep(0);
                      setConfirmChecked(false);
                    }}
                    className="min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="min-h-[42px] py-2.5 rounded-full bg-coral text-on-coral text-xs font-semibold hover:brightness-105 cursor-pointer"
                  >
                    Lanjutkan Reset
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-on-surface-muted leading-relaxed">
                  Tindakan ini akan mengosongkan seluruh catatan pada akun{' '}
                  <span className="text-on-surface font-semibold">{user.fullName}</span> dan tidak
                  dapat dibatalkan.
                </p>

                <label className="flex items-start gap-2.5 rounded-2xl bg-[#1B2E23] border border-coral/30 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmChecked}
                    onChange={(e) => setConfirmChecked(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#E88A73] cursor-pointer"
                  />
                  <span className="text-xs text-on-surface leading-snug">
                    Saya yakin ingin mengosongkan semua data dan mereset saldo ke Rp 0.
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep(1);
                      setConfirmChecked(false);
                    }}
                    className="min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    disabled={!confirmChecked}
                    onClick={handleConfirmReset}
                    className="min-h-[42px] py-2.5 rounded-full bg-coral text-on-coral text-xs font-semibold hover:brightness-105 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Ya, Kosongkan
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
