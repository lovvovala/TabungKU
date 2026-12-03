import { useCallback, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { GoalsView } from './components/GoalsView';
import { HomeView } from './components/HomeView';
import { KalenderView } from './components/KalenderView';
import {
  AddAccountModal,
  AddGoalModal,
  FillPendingModal,
  QuickTransactionModal,
} from './components/Modals';
import { MobileBottomNav } from './components/Navigation';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PinLockScreen } from './components/PinLockScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RekapView } from './components/RekapView';
import { SplashScreen } from './components/SplashScreen';
import { Toast } from './components/Toast';
import { useTabungKuStore } from './store/useTabungKuStore';
import { AppTab, ScreenRoute, Transaction } from './types';
import { formatRp } from './utils/format';

export default function App() {
  const {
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
  } = useTabungKuStore();

  const [route, setRoute] = useState<ScreenRoute>('splash');
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeMenuNotice, setActiveMenuNotice] = useState<AppTab | null>(null);

  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickTxDate, setQuickTxDate] = useState('2026-12-02');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addGoalOpen, setAddGoalOpen] = useState(false);
  const [pendingTxToFill, setPendingTxToFill] = useState<Transaction | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    icon: 'check' | 'lock' | 'unlock';
  } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const menuNoticeTimer = useRef<number | null>(null);

  const handleSelectTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    setActiveMenuNotice(tab);
    if (menuNoticeTimer.current) window.clearTimeout(menuNoticeTimer.current);
    menuNoticeTimer.current = window.setTimeout(() => {
      setActiveMenuNotice(null);
    }, 1100);
  }, []);

  const showToast = useCallback(
    (message: string, icon: 'check' | 'lock' | 'unlock' = 'check') => {
      setToast({ message, icon });
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 2400);
    },
    []
  );

  const handleSplashComplete = useCallback(() => {
    setRoute((prev) => {
      if (prev !== 'splash') return prev;
      return session && activeUser ? 'pin' : 'auth';
    });
  }, [session, activeUser]);

  const handleOpenQuickTxForDate = useCallback((isoDate: string) => {
    setEditingTx(null);
    setQuickTxDate(isoDate);
    setQuickTxOpen(true);
  }, []);

  const handleSwitchAccount = useCallback(() => {
    logoutSession();
    setRoute('auth');
  }, [logoutSession]);

  return (
    <div className="min-h-screen bg-[#0D1812] text-on-surface font-body">
      <OfflineIndicator />
      <Toast message={toast?.message ?? null} icon={toast?.icon} />

      {route === 'splash' && (
        <SplashScreen
          userName={activeUser?.fullName}
          hasSession={Boolean(session && activeUser)}
          onComplete={handleSplashComplete}
        />
      )}

      {route === 'auth' && (
        <AuthScreen
          existingUsers={users}
          onLogin={(username, password) => {
            const res = loginUser(username, password);
            if (res.ok && res.user) {
              showToast(`Selamat datang, ${res.user.fullName} — Masukkan PIN`, 'check');
              setRoute('pin');
            }
            return res;
          }}
          onRegister={(payload) => {
            const res = registerUser(payload);
            if (res.ok && res.user) {
              showToast(`Akun ${res.user.fullName} dibuat!`, 'check');
              setActiveTab('home');
              setRoute('app');
            }
            return res;
          }}
        />
      )}

      {route === 'pin' && activeUser && (
        <PinLockScreen
          userName={activeUser.fullName}
          expectedPin={activeUser.pin}
          onUnlock={(method) => {
            showToast(
              method === 'biometric'
                ? 'Akses biometrik diterima — Menuju Beranda'
                : 'PIN terverifikasi — Menuju Beranda TabungKu',
              'unlock'
            );
            setRoute('app');
          }}
          onSwitchAccount={handleSwitchAccount}
        />
      )}

      {route === 'app' && activeUser && (
        <div className="botanical-bg max-w-[430px] min-h-screen mx-auto relative overflow-x-hidden pb-28 shadow-2xl">
          {/* Ambient Botanical Leaf Silhouette */}
          <svg
            className="pointer-events-none absolute -top-8 -right-12 w-56 h-56 text-primary opacity-10"
            viewBox="0 0 200 200"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M160 20C110 20 65 55 45 105C35 130 35 160 40 180C60 185 90 185 115 175C165 155 190 100 180 40C177 25 170 20 160 20Z" />
          </svg>

          <main className="relative z-10 px-4 pt-5">
            {activeTab === 'home' && (
              <HomeView
                userName={activeUser.fullName}
                selectedMonth={vault.selectedMonth}
                hiddenBalance={vault.hiddenBalance}
                accounts={vault.accounts}
                transactions={vault.transactions}
                goals={vault.goals}
                installAction={<PWAInstallButton />}
                onSelectMonth={setSelectedMonth}
                onToggleHiddenBalance={toggleHiddenBalance}
                onLockApp={() => {
                  showToast('Aplikasi dikunci — Masukkan PIN untuk membuka', 'lock');
                  setRoute('pin');
                }}
                onOpenQuickTx={() => handleOpenQuickTxForDate('2026-12-02')}
                onOpenAddAccount={() => setAddAccountOpen(true)}
                onOpenFillPending={(tx) => setPendingTxToFill(tx)}
                onPayMonthlyDebt={(accId) => {
                  const acc = vault.accounts.find((a) => a.id === accId);
                  const wasPaid = acc?.paidMonths?.includes('2026-12');
                  payMonthlyDebt(accId, '2026-12');
                  if (acc) {
                    showToast(
                      !wasPaid
                        ? `Cicilan ${acc.name} ditandai Lunas ✓`
                        : 'Status cicilan dikembalikan ke Belum Lunas'
                    );
                  }
                }}
                onNavigateGoals={() => handleSelectTab('goals')}
              />
            )}

            {activeTab === 'kalender' && (
              <KalenderView
                accounts={vault.accounts}
                transactions={vault.transactions}
                onOpenQuickTxForDate={handleOpenQuickTxForDate}
                onOpenFillPending={(tx) => setPendingTxToFill(tx)}
              />
            )}

            {activeTab === 'goals' && (
              <GoalsView
                goals={vault.goals}
                onOpenNewGoal={() => setAddGoalOpen(true)}
                onAllocateToGoal={(goalId, amt) => {
                  allocateToGoal(goalId, amt);
                  showToast(`Setoran ${formatRp(amt)} ke Goal berhasil`);
                }}
              />
            )}

            {activeTab === 'rekap' && (
              <RekapView
                userName={activeUser.fullName}
                accounts={vault.accounts}
                transactions={vault.transactions}
                onExportSuccess={() => showToast('File CSV rekap 2026 berhasil diunduh')}
                onOpenFillPending={(tx) => setPendingTxToFill(tx)}
                onEditTransaction={(tx) => {
                  setEditingTx(tx);
                  setQuickTxDate(tx.date);
                  setQuickTxOpen(true);
                }}
                onDeleteTransaction={(txId) => {
                  deleteTransaction(txId);
                  showToast('Transaksi dihapus dan saldo diperbarui');
                }}
              />
            )}
          </main>

          <MobileBottomNav
            activeTab={activeTab}
            activeMenuNotice={activeMenuNotice}
            onSelectTab={handleSelectTab}
            onQuickAdd={() => handleOpenQuickTxForDate('2026-12-02')}
          />

          <QuickTransactionModal
            open={quickTxOpen}
            accounts={vault.accounts}
            goals={vault.goals}
            initialDate={quickTxDate}
            editingTx={editingTx}
            onClose={() => {
              setQuickTxOpen(false);
              setEditingTx(null);
            }}
            onSubmit={(payload) => {
              if (editingTx) {
                updateTransaction(editingTx.id, payload);
                showToast('Transaksi diperbarui');
              } else {
                addTransaction(payload);
                showToast(
                  payload.isAmountPending
                    ? 'Disimpan sebagai Pending Nominal'
                    : 'Transaksi tersimpan'
                );
              }
            }}
          />

          <AddAccountModal
            open={addAccountOpen}
            onClose={() => setAddAccountOpen(false)}
            onSave={(payload) => {
              addAccount(payload);
              showToast(`Rekening ${payload.name} ditambahkan`);
            }}
          />

          <FillPendingModal
            transaction={pendingTxToFill}
            onClose={() => setPendingTxToFill(null)}
            onSave={(txId, amt) => {
              resolvePendingTransaction(txId, amt);
              showToast(`Nominal ${formatRp(amt)} dilengkapi!`);
            }}
          />

          <AddGoalModal
            open={addGoalOpen}
            onClose={() => setAddGoalOpen(false)}
            onSave={(payload) => {
              addGoal(payload);
              showToast(`Goal "${payload.title}" ditambahkan`);
            }}
          />
        </div>
      )}
    </div>
  );
}
