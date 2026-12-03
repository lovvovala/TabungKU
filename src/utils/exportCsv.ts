import { Account, Transaction } from '../types';
import { getDebtMetrics, hasDebtPaymentInMonth } from './debt';
import { formatDisplayDate } from './format';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRekapCsv(accounts: Account[], transactions: Transaction[], userName: string): void {
  const savingsAccounts = accounts.filter((a) => a.category === 'SAVINGS');
  const debtAccounts = accounts.filter((a) => a.category === 'DEBT');

  const lines: string[] = [];
  lines.push(['Rekening', ...MONTHS, 'Total'].map(escapeCsvCell).join(','));

  savingsAccounts.forEach((acc) => {
    const total = acc.monthlyHistory.reduce((s, v) => s + v, 0);
    lines.push([acc.name, ...acc.monthlyHistory, total].map(escapeCsvCell).join(','));
  });

  const monthlyTotals = MONTHS.map((_, idx) =>
    savingsAccounts.reduce((s, acc) => s + (acc.monthlyHistory[idx] || 0), 0)
  );
  lines.push(
    ['Total Nabung', ...monthlyTotals, monthlyTotals.reduce((s, v) => s + v, 0)]
      .map(escapeCsvCell)
      .join(',')
  );

  debtAccounts.forEach((acc) => {
    const total = acc.monthlyHistory.reduce((s, v) => s + v, 0);
    const debt = getDebtMetrics(acc);
    const paidDec = debt.isPaidOff || hasDebtPaymentInMonth(acc.id, transactions, '2026-12');
    lines.push(
      [
        `Bayar Utang ${acc.name}`,
        ...acc.monthlyHistory.map((v, idx) =>
          idx === 11 && v === 0 ? (debt.isPaidOff ? 'Lunas' : !paidDec ? 'Belum' : 0) : v
        ),
        total,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  lines.push('');
  lines.push(['Tanggal', 'Rekening', 'Jenis', 'Catatan', 'Nominal (Rp)', 'Status'].map(escapeCsvCell).join(','));
  transactions.forEach((tx) => {
    lines.push(
      [
        formatDisplayDate(tx.date),
        tx.accountName,
        tx.type === 'setor' ? 'Setor (+)' : tx.type === 'tarik' ? 'Tarik (-)' : 'Bayar Utang',
        tx.note,
        tx.isAmountPending || tx.amount === null ? 0 : tx.amount,
        tx.isAmountPending ? 'Pending Nominal' : 'Selesai',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeUser = userName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'user';
  link.href = url;
  link.download = `Rekap_TabungKu_${safeUser}_2026.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
