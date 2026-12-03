import React, { useMemo, useState } from 'react';
import { Download, Pencil, ReceiptText, Search, Trash2 } from 'lucide-react';
import { Account, Transaction } from '../types';
import { getDebtMetrics, hasDebtPaymentInMonth } from '../utils/debt';
import { exportRekapCsv } from '../utils/exportCsv';
import { formatDisplayDate, formatRp, formatShortK } from '../utils/format';

interface RekapViewProps {
  userName: string;
  accounts: Account[];
  transactions: Transaction[];
  onExportSuccess: () => void;
  onOpenFillPending: (tx: Transaction) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
}

type RekapTab = 'sheet' | 'chart' | 'history';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DONUT_COLORS = ['#B6C6A9', '#D99B52', '#7BA08A', '#8DA7BE', '#D96B52'];

export const RekapView: React.FC<RekapViewProps> = ({
  userName,
  accounts,
  transactions,
  onExportSuccess,
  onOpenFillPending,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [subTab, setSubTab] = useState<RekapTab>('sheet');
  const [searchQuery, setSearchQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<string>('Semua');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const savingsAccounts = useMemo(
    () => accounts.filter((a) => a.category === 'SAVINGS'),
    [accounts]
  );
  const debtAccounts = useMemo(
    () => accounts.filter((a) => a.category === 'DEBT'),
    [accounts]
  );

  const monthlyTotals = useMemo(
    () =>
      MONTHS.map((_, i) =>
        savingsAccounts.reduce((sum, acc) => sum + (acc.monthlyHistory[i] || 0), 0)
      ),
    [savingsAccounts]
  );

  const grandTotal = useMemo(
    () => monthlyTotals.reduce((a, b) => a + b, 0),
    [monthlyTotals]
  );

  const maxMonthlyTotal = useMemo(
    () => Math.max(1, ...monthlyTotals),
    [monthlyTotals]
  );

  const totalSavingsBalance = useMemo(
    () => savingsAccounts.reduce((s, a) => s + a.balance, 0),
    [savingsAccounts]
  );

  const donutSegments = useMemo(() => {
    const circumference = 2 * Math.PI * 54;
    let offset = 0;
    return savingsAccounts.map((acc, idx) => {
      const share = totalSavingsBalance > 0 ? acc.balance / totalSavingsBalance : 0;
      const length = share * circumference;
      const seg = {
        id: acc.id,
        name: acc.name,
        balance: acc.balance,
        pct: Math.round(share * 100),
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [savingsAccounts, totalSavingsBalance]);

  const historyFilterChips = useMemo(
    () => ['Semua', 'Perlu Nominal', ...accounts.map((a) => a.name)],
    [accounts]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (historyFilter === 'Perlu Nominal' && !tx.isAmountPending) return false;
      if (
        historyFilter !== 'Semua' &&
        historyFilter !== 'Perlu Nominal' &&
        tx.accountName !== historyFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.note.toLowerCase().includes(q) ||
        tx.accountName.toLowerCase().includes(q) ||
        formatDisplayDate(tx.date).toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, historyFilter]);

  const handleExportCsv = () => {
    exportRekapCsv(accounts, transactions, userName);
    onExportSuccess();
  };

  const pillX = subTab === 'sheet' ? '0%' : subTab === 'chart' ? '100%' : '200%';

  return (
    <div className="flex flex-col gap-4 animate-tab-enter">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-primary flex items-center gap-1">
            <ReceiptText className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Rekap · Laporan &amp; Mutasi 2026</span>
          </p>
          <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
            Rekap &amp; Riwayat
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full glass-card text-primary text-xs font-semibold transition-transform active:scale-95 hover:bg-white/10 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ekspor .CSV</span>
        </button>
      </header>

      {/* 3-Way Segmented Toggle */}
      <div className="relative grid grid-cols-3 p-1 rounded-full glass-input">
        <div
          className="absolute top-1 bottom-1 left-1 w-[calc(33.333%-3px)] rounded-full bg-primary transition-transform duration-200 ease-out"
          style={{ transform: `translateX(${pillX})` }}
        />
        <button
          type="button"
          onClick={() => setSubTab('sheet')}
          className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'sheet' ? 'text-on-primary' : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Tabel Spreadsheet
        </button>
        <button
          type="button"
          onClick={() => setSubTab('chart')}
          className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'chart' ? 'text-on-primary' : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Grafik Visual
        </button>
        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'history' ? 'text-on-primary' : 'text-on-surface-muted hover:text-on-surface'
          }`}
        >
          Riwayat Mutasi
        </button>
      </div>

      {/* Panel A: Tabel Spreadsheet */}
      {subTab === 'sheet' && (
        <section className="flex flex-col gap-2.5 animate-tab-enter">
          <div className="w-full overflow-x-auto rounded-3xl bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 shadow-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline bg-surface-pine/60">
                  <th className="sticky left-0 z-10 bg-surface-card px-3 py-2.5 text-xs font-semibold text-on-surface-muted border-r border-outline whitespace-nowrap">
                    Rekening
                  </th>
                  {MONTHS.map((m) => (
                    <th
                      key={m}
                      className="px-3 py-2.5 text-right text-xs font-semibold text-on-surface-muted whitespace-nowrap"
                    >
                      {m}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right text-xs text-primary font-bold whitespace-nowrap">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-subtle">
                {savingsAccounts.map((acc) => {
                  const rowSum = acc.monthlyHistory.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={acc.id}>
                      <td className="sticky left-0 z-10 bg-surface-card px-3 py-2.5 font-semibold text-on-surface border-r border-outline whitespace-nowrap">
                        {acc.name}
                      </td>
                      {acc.monthlyHistory.map((val, idx) => (
                        <td
                          key={idx}
                          className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap"
                        >
                          {formatShortK(val)}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-right tabular-nums font-bold text-primary whitespace-nowrap">
                        {formatShortK(rowSum)}
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-secondary/80 font-bold">
                  <td className="sticky left-0 z-10 bg-secondary px-3 py-2.5 text-primary border-r border-outline whitespace-nowrap">
                    Total Nabung
                  </td>
                  {monthlyTotals.map((val, idx) => (
                    <td
                      key={idx}
                      className="px-3 py-2.5 text-right tabular-nums text-primary whitespace-nowrap"
                    >
                      {formatShortK(val)}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-right tabular-nums text-primary whitespace-nowrap">
                    {formatShortK(grandTotal)}
                  </td>
                </tr>

                {debtAccounts.map((acc) => {
                  const rowSum = acc.monthlyHistory.reduce((a, b) => a + b, 0);
                  const debt = getDebtMetrics(acc);
                  const paidDec =
                    debt.isPaidOff || hasDebtPaymentInMonth(acc.id, transactions, '2026-12');
                  return (
                    <tr key={acc.id}>
                      <td className="sticky left-0 z-10 bg-surface-card px-3 py-2.5 font-semibold text-coral border-r border-outline whitespace-nowrap">
                        Bayar Utang {acc.name}
                      </td>
                      {acc.monthlyHistory.map((val, idx) => (
                        <td
                          key={idx}
                          className="px-3 py-2.5 text-right tabular-nums text-coral whitespace-nowrap"
                        >
                          {idx === 11 && val === 0
                            ? debt.isPaidOff
                              ? 'Lunas'
                              : !paidDec
                                ? 'Belum'
                                : formatShortK(val)
                            : formatShortK(val)}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-right tabular-nums font-bold text-coral whitespace-nowrap">
                        {formatShortK(rowSum)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-on-surface-muted">
            Geser tabel ke kanan untuk melihat Januari–Desember &amp; Total.
          </p>
        </section>
      )}

      {/* Panel B: Grafik Visual (Bar Chart + Donut Chart) */}
      {subTab === 'chart' && (
        <section className="flex flex-col gap-4 animate-tab-enter">
          {/* Monthly Bar Chart */}
          <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-on-surface">Tren Nabung Bulanan</h2>
                <p className="text-xs text-on-surface-muted mt-0.5 tabular-nums">
                  {hoveredMonthIdx !== null
                    ? `${MONTHS[hoveredMonthIdx]} 2026: ${formatRp(monthlyTotals[hoveredMonthIdx])}`
                    : `Total Akumulasi 2026: ${formatRp(grandTotal)}`}
                </p>
              </div>
              <span className="text-xs text-primary font-semibold">2026</span>
            </div>

            <div className="w-full h-44 flex items-end justify-between gap-1.5 pt-2">
              {monthlyTotals.map((val, idx) => {
                const heightPct = Math.max(12, Math.round((val / maxMonthlyTotal) * 100));
                const isLatest = idx === 11;
                const isHovered = hoveredMonthIdx === idx;
                return (
                  <button
                    key={MONTHS[idx]}
                    type="button"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                    onClick={() => setHoveredMonthIdx(idx)}
                    className="flex-1 flex flex-col items-center gap-1 h-full justify-end cursor-pointer group"
                    aria-label={`${MONTHS[idx]} 2026: ${formatRp(val)}`}
                  >
                    <div
                      className={`w-full rounded-t-md transition-all duration-200 ${
                        isLatest || isHovered
                          ? 'bg-primary'
                          : 'bg-secondary group-hover:bg-primary/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] font-semibold text-on-surface-muted">
                      {MONTHS[idx].slice(0, 1)}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>

          {/* Balance Distribution Donut Chart */}
          <article className="bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-4">
            <h2 className="text-[15px] font-semibold text-on-surface">Distribusi Saldo Tabungan</h2>
            <div className="flex items-center gap-5">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128" aria-label="Grafik distribusi saldo">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="64"
                      cy="64"
                      r="54"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] text-on-surface-muted">Total</span>
                  <span className="text-xs font-bold text-on-surface tabular-nums">
                    {formatShortK(totalSavingsBalance)}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-2">
                {donutSegments.map((seg) => (
                  <div key={seg.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-on-surface truncate">{seg.name}</span>
                    </span>
                    <span className="font-semibold text-primary tabular-nums shrink-0">
                      {seg.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </section>
      )}

      {/* Panel C: Riwayat Mutasi */}
      {subTab === 'history' && (
        <section className="flex flex-col gap-3 animate-tab-enter">
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari catatan transaksi..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full glass-input text-sm text-on-surface placeholder:text-on-surface-muted"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {historyFilterChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setHistoryFilter(chip)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  historyFilter === chip
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'glass-card text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            {filteredTransactions.length === 0 ? (
              <div className="glass-card rounded-3xl p-6 text-center text-xs text-on-surface-muted">
                Tidak ada transaksi yang sesuai dengan filter.
              </div>
            ) : (
              filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`rounded-3xl p-3.5 flex items-center justify-between gap-2 ${
                    tx.isAmountPending
                      ? 'glass-amber'
                      : 'bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{tx.note}</p>
                    <p className="text-xs font-medium text-on-surface-muted">
                      {tx.accountName} • {formatDisplayDate(tx.date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {tx.isAmountPending ? (
                      <button
                        type="button"
                        onClick={() => onOpenFillPending(tx)}
                        className="px-3 py-1.5 rounded-full bg-amber text-on-amber text-xs font-semibold cursor-pointer hover:brightness-105 whitespace-nowrap"
                      >
                        Isi Nominal →
                      </button>
                    ) : (
                      <span
                        className={`text-xs font-bold tabular-nums mr-1 ${
                          tx.type === 'setor' ? 'text-primary' : 'text-coral'
                        }`}
                      >
                        {tx.type === 'setor' ? '+' : '-'}
                        {formatRp(tx.amount ?? 0)}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      aria-label={`Edit ${tx.note}`}
                      className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-primary cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx.id)}
                      aria-label={`Hapus ${tx.note}`}
                      className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface-muted hover:text-coral cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
