import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Account,
  AccountCategory,
  Goal,
  GoalFrequency,
  Transaction,
  TransactionType,
} from '../types';
import { calculateGoalPacing, formatDisplayDate, formatRp } from '../utils/format';

/* ─── 1. Quick Transaction Modal (Create & Edit) ───────────────────────── */

interface QuickTxModalProps {
  open: boolean;
  accounts: Account[];
  goals: Goal[];
  initialDate: string;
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
      setTxType('setor');
      setSelectedAccId(accounts[0]?.id ?? '');
      setIsPending(false);
      setAmount('500000');
      setGoalId('');
      setNote('');
      setDate(initialDate);
    }
  }, [open, initialDate, editingTx, accounts]);

  if (!open) return null;

  const numericAmount = parseInt(amount || '0', 10) || 0;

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
            {editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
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
              onClick={() => setTxType(t.id)}
              className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                txType === t.id
                  ? 'bg-primary text-on-primary'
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

/* ─── 2. Add Account Modal ─────────────────────────────────────────────── */

interface AddAccountModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    category: AccountCategory;
    balance: number;
    monthlyTarget?: number;
    dueDay?: number;
  }) => void;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({ open, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AccountCategory>('SAVINGS');
  const [balance, setBalance] = useState('1500000');
  const [monthlyTarget, setMonthlyTarget] = useState('850000');
  const [dueDay, setDueDay] = useState('20');

  useEffect(() => {
    if (open) {
      setName('');
      setCategory('SAVINGS');
      setBalance('1500000');
      setMonthlyTarget('850000');
      setDueDay('20');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedBal = parseInt(balance || '0', 10) || 0;
    const parsedTarget = parseInt(monthlyTarget || '0', 10) || 0;
    const parsedDue = parseInt(dueDay || '0', 10);

    onSave({
      name: name.trim(),
      category,
      balance: category === 'DEBT' ? parsedTarget || parsedBal : parsedBal,
      monthlyTarget: category === 'DEBT' ? parsedTarget : undefined,
      dueDay:
        category === 'DEBT' && !Number.isNaN(parsedDue) && parsedDue >= 1 && parsedDue <= 31
          ? parsedDue
          : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-dark-pine/75 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-3xl bg-[#16271D] border-t border-x border-[#B6C6A9]/25 p-5 flex flex-col gap-3.5 shadow-2xl animate-tab-enter"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            + Tambah Rekening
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

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Bank / E-Wallet (mis. Bank Jago)"
          className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
          required
        />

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
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Bayar Utang
          </button>
        </div>

        {category === 'SAVINGS' ? (
          <div className="flex flex-col gap-1">
            <label className="text-xs text-on-surface-muted">Saldo Awal (Rp)</label>
            <input
              type="number"
              min={0}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="Saldo Awal"
              className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-on-surface-muted">Target Cicilan / Bln</label>
              <input
                type="number"
                min={0}
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                placeholder="850000"
                className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-on-surface-muted">Tgl Jatuh Tempo</label>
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
        )}

        <button
          type="submit"
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer"
        >
          Tambah Rekening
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

/* ─── 4. Add Goal Modal ────────────────────────────────────────────────── */

interface AddGoalModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    target: number;
    freq: GoalFrequency;
    pacing: string;
  }) => void;
}

export const AddGoalModal: React.FC<AddGoalModalProps> = ({ open, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('10000000');
  const [freq, setFreq] = useState<GoalFrequency>('Mingguan');

  useEffect(() => {
    if (open) {
      setTitle('');
      setTarget('10000000');
      setFreq('Mingguan');
    }
  }, [open]);

  if (!open) return null;

  const numericTarget = parseInt(target || '0', 10) || 0;
  const suggestedPacing = calculateGoalPacing(numericTarget, freq);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || numericTarget <= 0) return;
    onSave({
      title: title.trim(),
      target: numericTarget,
      freq,
      pacing: suggestedPacing,
    });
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
            + Goal Baru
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

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nama Target (mis. Dana Umrah)"
          className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
          required
        />

        <input
          type="number"
          min={1000}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums"
          required
        />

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

        <div className="rounded-2xl glass-input px-3.5 py-2.5 text-xs text-on-surface-muted">
          Saran ritme menabung:{' '}
          <span className="text-primary font-semibold">{suggestedPacing}</span>
        </div>

        <button
          type="submit"
          className="w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform active:scale-95 hover:bg-primary/90 cursor-pointer"
        >
          Simpan Goal
        </button>
      </form>
    </div>
  );
};
