import { GoalFrequency } from '../types';

export function formatRp(value: number): string {
  return 'Rp ' + Math.round(Number(value) || 0).toLocaleString('id-ID');
}

export function formatShortK(valueIdr: number): string {
  const k = Math.round(valueIdr / 1000);
  if (k === 0) return '0';
  if (k >= 1000) {
    return (k / 1000).toFixed(1).replace('.', ',') + 'jt';
  }
  return k + 'rb';
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const FULL_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  const dd = String(day).padStart(2, '0');
  const mon = SHORT_MONTHS[month - 1] ?? '';
  return `${dd} ${mon} ${year}`;
}

export function formatMonthYearTitle(year: number, monthIndex0: number): string {
  return `${FULL_MONTHS[monthIndex0] ?? ''} ${year}`;
}

export function formatShortMonthYear(year: number, monthIndex0: number): string {
  return `${SHORT_MONTHS[monthIndex0] ?? ''} ${year}`;
}

export function getGreetingByHour(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi,';
  if (hour < 15) return 'Selamat siang,';
  if (hour < 18) return 'Selamat sore,';
  return 'Selamat malam,';
}

export function calculateGoalPacing(remaining: number, freq: GoalFrequency): string {
  const safeRem = Math.max(0, remaining);
  if (safeRem === 0) return 'Target tercapai!';
  switch (freq) {
    case 'Harian': {
      const perDay = Math.max(10000, Math.round(safeRem / 180 / 5000) * 5000);
      return `${formatRp(perDay)} / hari`;
    }
    case 'Mingguan': {
      const perWeek = Math.max(25000, Math.round(safeRem / 26 / 5000) * 5000);
      return `${formatRp(perWeek)} / minggu`;
    }
    case 'Bulanan': {
      const perMonth = Math.max(100000, Math.round(safeRem / 6 / 10000) * 10000);
      return `${formatRp(perMonth)} / bulan`;
    }
    default:
      return 'Ritme fleksibel';
  }
}
