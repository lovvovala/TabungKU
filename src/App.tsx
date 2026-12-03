import { useCallback, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { GoalsView } from './components/GoalsView';
import { HomeView } from './components/HomeView';
import { KalenderView } from './components/KalenderView';
import {
  AddAccountModal,
  AddGoalModal,
  ConfirmDeleteModal,
  FillPendingModal,
  ProfileSettingsModal,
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
import {
  Account,
  AccountCategory,
  AppTab,
  Goal,
  ScreenRoute,
  Transaction,
  TransactionType,
} from './types';
import { formatRp } from './utils/format';
import { getNetSavings, getTotalGoalAllocated } from './utils/savings';

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const {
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
  } = useTabungKuStore();

  const [route, setRoute] = useState<ScreenRoute>('splash');
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeMenuNotice, setActiveMenuNotice] = useState<AppTab | null>(null);

  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickTxDate, setQuickTxDate] = useState(getLocalTodayIso);
  const [quickTxType, setQuickTxType] = useState<TransactionType>('setor');
  const [quickTxAccountId, setQuickTxAccountId] = useState<string | undefined>(undefined);
  const [quickTxAmount, setQuickTxAmount] = useState<number | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addAccountDefaultCategory, setAddAccountDefaultCategory] =
    useState<AccountCategory>('SAVINGS');
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [profileSettingsOpen, setProfileSettingsOpen] = useState(false);
  const [addGoalOpen, setAddGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [pendingTxToFill, setPendingTxToFill] = useState<Transaction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'goal'; goal: Goal }
    | { kind: 'account'; account: Account }
    | null
  >(null);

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
    setQuickTxType('setor');
    setQuickTxAccountId(undefined);
    setQuickTxAmount(undefined);
    setQuickTxDate(isoDate);
    setQuickTxOpen(true);
  }, []);

  const handleOpenPayDebt = useCallback((account: Account, suggestedAmount: number) => {
    setEditingTx(null);
    setQuickTxType('btn');
    setQuickTxAccountId(account.id);
    setQuickTxAmount(suggestedAmount > 0 ? suggestedAmount : undefined);
    setQuickTxDate(getLocalTodayIso());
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
          onResetPassword={(payload) => {
            const res = resetUserPassword(payload);
            if (res.ok && res.user) {
              showToast(`Kata sandi ${res.user.fullName} berhasil diperbarui`, 'check');
            }
            return res;
          }}
        />
      )}

      {route === 'pin' && activeUser && (
        <PinLockScreen
          userId={activeUser.id}
          userName={activeUser.fullName}
          expectedPin={activeUser.pin}
          biometricEnabled={Boolean(activeUser.biometricEnabled)}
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
          onResetPin={(password, newPin) => {
            const res = resetUserPin({
              userId: activeUser.id,
              password,
              newPin,
            });
            if (res.ok) {
              showToast('PIN 6-digit baru tersimpan — Masukkan PIN baru Anda', 'check');
            }
            return res;
          }}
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
                onOpenQuickTx={() => handleOpenQuickTxForDate(getLocalTodayIso())}
                onOpenAddAccount={() => {
                  setEditingAccount(null);
                  setAddAccountDefaultCategory('SAVINGS');
                  setAddAccountOpen(true);
                }}
                onEditAccount={(acc) => {
                  setEditingAccount(acc);
                  setAddAccountOpen(true);
                }}
                onDeleteAccount={(acc) => setConfirmDelete({ kind: 'account', account: acc })}
                onOpenFillPending={(tx) => setPendingTxToFill(tx)}
                onOpenPayDebt={handleOpenPayDebt}
                onNavigateGoals={() => handleSelectTab('goals')}
                onOpenProfileSettings={() => setProfileSettingsOpen(true)}
              />
            )}

            {activeTab === 'kalender' && (
              <KalenderView
                accounts={vault.accounts}
                transactions={vault.transactions}
                onOpenQuickTxForDate={handleOpenQuickTxForDate}
                onOpenFillPending={(tx) => setPendingTxToFill(tx)}
                onOpenPayDebt={handleOpenPayDebt}
              />
            )}

            {activeTab === 'goals' && (
              <GoalsView
                accounts={vault.accounts}
                goals={vault.goals}
                onOpenNewGoal={() => {
                  setEditingGoal(null);
                  setAddGoalOpen(true);
                }}
                onEditGoal={(goal) => {
                  setEditingGoal(goal);
                  setAddGoalOpen(true);
                }}
                onDeleteGoal={(goal) => setConfirmDelete({ kind: 'goal', goal })}
                onAllocateToGoal={(goalId, amt) => {
                  const res = allocateToGoal(goalId, amt);
                  if (res.ok) {
                    showToast(`Setoran ${formatRp(amt)} ke Goal berhasil`);
                  }
                  return res;
                }}
                onOpenPayDebt={handleOpenPayDebt}
                onOpenAddDebtAccount={() => {
                  setEditingAccount(null);
                  setAddAccountDefaultCategory('DEBT');
                  setAddAccountOpen(true);
                }}
                onEditAccount={(acc) => {
                  setEditingAccount(acc);
                  setAddAccountOpen(true);
                }}
                onDeleteAccount={(acc) => setConfirmDelete({ kind: 'account', account: acc })}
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
                  setQuickTxType(tx.type);
                  setQuickTxAccountId(undefined);
                  setQuickTxAmount(undefined);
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
            onQuickAdd={() => handleOpenQuickTxForDate(getLocalTodayIso())}
          />

          <QuickTransactionModal
            open={quickTxOpen}
            accounts={vault.accounts}
            goals={vault.goals}
            initialDate={quickTxDate}
            initialType={quickTxType}
            initialAccountId={quickTxAccountId}
            initialAmount={quickTxAmount}
            editingTx={editingTx}
            onClose={() => {
              setQuickTxOpen(false);
              setEditingTx(null);
              setQuickTxType('setor');
              setQuickTxAccountId(undefined);
              setQuickTxAmount(undefined);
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

          <ProfileSettingsModal
            open={profileSettingsOpen}
            user={activeUser}
            accounts={vault.accounts}
            transactionsCount={vault.transactions.length}
            goalsCount={vault.goals.length}
            onClose={() => setProfileSettingsOpen(false)}
            onAddAccount={() => {
              setEditingAccount(null);
              setAddAccountDefaultCategory('SAVINGS');
              setAddAccountOpen(true);
            }}
            onEditAccount={(acc) => {
              setEditingAccount(acc);
              setAddAccountOpen(true);
            }}
            onDeleteAccount={(accountId) => {
              const target = vault.accounts.find((a) => a.id === accountId);
              if (target) {
                setConfirmDelete({ kind: 'account', account: target });
              }
            }}
            onResetAllData={() => {
              resetUserVaultData();
              showToast('Semua data dikosongkan — Saldo direset ke Rp 0');
            }}
            onSwitchAccount={handleSwitchAccount}
            onToggleBiometric={(enabled, pin) => {
              const res = setUserBiometricEnabled({
                userId: activeUser.id,
                pin,
                enabled,
              });
              if (res.ok) {
                showToast(
                  enabled
                    ? 'Kunci sidik jari diaktifkan'
                    : 'Kunci sidik jari dinonaktifkan',
                  'check'
                );
              }
              return res;
            }}
          />

          <AddAccountModal
            open={addAccountOpen}
            editingAccount={editingAccount}
            defaultCategory={addAccountDefaultCategory}
            onClose={() => {
              setAddAccountOpen(false);
              setEditingAccount(null);
            }}
            onSave={(payload) => {
              if (editingAccount) {
                updateAccount(editingAccount.id, payload);
                showToast(`Rekening ${payload.name} diperbarui`);
              } else {
                addAccount(payload);
                showToast(`Rekening ${payload.name} ditambahkan`);
              }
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
            editingGoal={editingGoal}
            netSavings={getNetSavings(vault.accounts)}
            totalAllocated={getTotalGoalAllocated(vault.goals)}
            onClose={() => {
              setAddGoalOpen(false);
              setEditingGoal(null);
            }}
            onSave={(payload) => {
              if (editingGoal) {
                updateGoal(editingGoal.id, payload);
                showToast(`Goal "${payload.title}" diperbarui`);
              } else {
                addGoal(payload);
                showToast(`Goal "${payload.title}" ditambahkan`);
              }
            }}
          />

          <ConfirmDeleteModal
            open={Boolean(confirmDelete)}
            title={
              confirmDelete?.kind === 'goal'
                ? 'Hapus Goal Tabungan?'
                : confirmDelete?.account.category === 'DEBT'
                  ? 'Hapus Kewajiban Utang?'
                  : 'Hapus Rekening?'
            }
            message={
              confirmDelete?.kind === 'goal'
                ? `Hapus Goal ${confirmDelete.goal.title}? Catatan transaksi di riwayat tetap aman.`
                : confirmDelete?.kind === 'account'
                  ? `Hapus ${confirmDelete.account.name}? Data rekening dan riwayat mutasi terkait akan dihapus dari daftar aktif.`
                  : ''
            }
            onCancel={() => setConfirmDelete(null)}
            onConfirm={() => {
              if (!confirmDelete) return;
              if (confirmDelete.kind === 'goal') {
                deleteGoal(confirmDelete.goal.id);
                showToast(`Goal "${confirmDelete.goal.title}" dihapus`);
              } else {
                deleteAccount(confirmDelete.account.id);
                showToast(`Rekening ${confirmDelete.account.name} dihapus`);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
