import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { UserAccount } from '../types';
import { TabungKuEmblem, TabungKuWordmark } from './TabungKuLogo';

interface AuthScreenProps {
  existingUsers: UserAccount[];
  onLogin: (username: string, password: string) => { ok: boolean; error?: string };
  onRegister: (payload: {
    fullName: string;
    username: string;
    password: string;
    pin: string;
    useStarterTemplate: boolean;
    initialBalance?: number;
  }) => { ok: boolean; error?: string };
  onResetPassword: (payload: {
    username: string;
    fullName: string;
    newPassword: string;
  }) => { ok: boolean; user?: UserAccount; error?: string };
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  existingUsers,
  onLogin,
  onRegister,
  onResetPassword,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('rahma.putri');
  const [password, setPassword] = useState('rahma123');
  const [pin, setPin] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [useStarterTemplate, setUseStarterTemplate] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetUsername, setResetUsername] = useState('');
  const [resetFullName, setResetFullName] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [showResetPass, setShowResetPass] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      if (!username.trim() || !password) {
        setError('Masukkan username dan kata sandi.');
        return;
      }
      const res = onLogin(username, password);
      if (!res.ok) setError(res.error ?? 'Gagal masuk.');
      return;
    }

    if (!fullName.trim()) {
      setError('Masukkan nama lengkap Anda.');
      return;
    }
    if (!username.trim()) {
      setError('Masukkan username.');
      return;
    }
    if (!password) {
      setError('Masukkan kata sandi.');
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      setError('Buat 6-digit PIN angka untuk mengunci brankas Anda.');
      return;
    }

    const parsedInitialBalance = Math.max(0, parseInt(initialBalance || '0', 10) || 0);
    const res = onRegister({
      fullName,
      username,
      password,
      pin,
      useStarterTemplate,
      initialBalance: parsedInitialBalance,
    });
    if (!res.ok) setError(res.error ?? 'Gagal membuat akun.');
  };

  return (
    <div className="botanical-bg max-w-[430px] min-h-screen mx-auto relative overflow-hidden flex flex-col justify-center px-4 py-6">
      {/* Ambient Botanical Leaf Silhouette */}
      <svg
        className="pointer-events-none absolute -top-12 -right-14 w-64 h-64 text-primary opacity-10"
        viewBox="0 0 200 200"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M160 20C110 20 65 55 45 105C35 130 35 160 40 180C60 185 90 185 115 175C165 155 190 100 180 40C177 25 170 20 160 20Z" />
      </svg>

      <main className="relative z-10 bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-5 flex flex-col gap-4 animate-tab-enter">
        <header className="flex flex-col items-center text-center gap-2">
          <TabungKuEmblem size="md" animated={false} />
          <TabungKuWordmark className="font-headline text-[28px] leading-[34px] text-on-surface" />
          <p className="text-sm text-on-surface-muted text-pretty">
            Masuk atau buat akun baru untuk mulai mencatat.
          </p>
        </header>

        {/* Segmented Pill Toggle */}
        <div className="relative grid grid-cols-2 p-1 rounded-full glass-input">
          <div
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-primary transition-transform duration-200 ease-out"
            style={{ transform: mode === 'login' ? 'translateX(0%)' : 'translateX(100%)' }}
          />
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setShowPassword(false);
              setError(null);
            }}
            className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'login' ? 'text-on-primary' : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Masuk (Login)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setUsername('');
              setPassword('');
              setPin('');
              setInitialBalance('');
              setShowPassword(false);
              setShowPin(false);
              setError(null);
            }}
            className={`relative z-10 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'register' ? 'text-on-primary' : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Daftar Akun Baru
          </button>
        </div>

        {/* Quick account switcher chips on Login when multiple accounts exist */}
        {mode === 'login' && existingUsers.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {existingUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setUsername(u.username);
                  setPassword(u.password);
                  setError(null);
                }}
                className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                  username === u.username
                    ? 'bg-secondary text-primary font-semibold'
                    : 'glass-input text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {u.fullName}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {mode === 'register' && (
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-fullname" className="text-xs font-semibold text-on-surface-muted">
                Nama Lengkap
              </label>
              <input
                id="auth-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Nadia Kusuma"
                className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
              />
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-user" className="text-xs font-semibold text-on-surface-muted">
              Username
            </label>
            <input
              id="auth-user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-pass" className="text-xs font-semibold text-on-surface-muted">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="auth-pass"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full rounded-[14px] glass-input pl-3 pr-11 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {mode === 'login' && (
              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setResetUsername(username);
                    setResetFullName('');
                    setResetNewPass('');
                    setShowResetPass(false);
                    setResetError(null);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Lupa Kata Sandi?
                </button>
              </div>
            )}
          </div>

          {mode === 'register' && (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-pin" className="text-xs font-semibold text-on-surface-muted">
                    Setup 6-Digit PIN
                  </label>
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      pin.length === 6 ? 'text-primary' : 'text-on-surface-muted'
                    }`}
                  >
                    {pin.length}/6 angka{pin.length === 6 ? ' ✓' : ''}
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="auth-pin"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 angka PIN (mis. 123456)"
                    className="w-full rounded-[14px] glass-input pl-3 pr-11 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary transition-colors cursor-pointer"
                  >
                    {showPin ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-initial-bal" className="text-xs font-semibold text-on-surface-muted">
                  Saldo Awal Tabungan (Opsional, default Rp 0)
                </label>
                <input
                  id="auth-initial-bal"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="0"
                  className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-[14px] glass-input px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useStarterTemplate}
                  onChange={(e) => setUseStarterTemplate(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#B6C6A9] cursor-pointer"
                />
                <span className="text-xs text-on-surface leading-snug">
                  Isi template rekening awal (SeaBank, GoPay, blu BCA, BTN — saldo mulai Rp 0)
                </span>
              </label>
            </>
          )}

          {error && (
            <p className="text-xs font-medium text-coral" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-1 w-full min-h-[46px] py-3 rounded-full bg-primary text-on-primary text-sm font-semibold transition-transform duration-150 active:scale-95 hover:bg-primary/90 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{mode === 'login' ? 'Masuk & Buka PIN' : 'Buat Akun & Set PIN'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </main>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-dark-pine/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setForgotOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              setResetError(null);
              const res = onResetPassword({
                username: resetUsername,
                fullName: resetFullName,
                newPassword: resetNewPass,
              });
              if (!res.ok) {
                setResetError(res.error ?? 'Gagal memperbarui kata sandi.');
                return;
              }
              if (res.user) {
                setUsername(res.user.username);
                setPassword(resetNewPass);
              }
              setForgotOpen(false);
            }}
            className="w-full max-w-sm rounded-3xl bg-[#14241A] border border-[#B6C6A9]/30 p-5 flex flex-col gap-3.5 shadow-2xl animate-tab-enter"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-primary shrink-0">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    Reset Kata Sandi
                  </h2>
                  <p className="text-[11px] text-on-surface-muted">
                    Verifikasi username &amp; nama lengkap akun
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {existingUsers.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {existingUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setResetUsername(u.username);
                      setResetError(null);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                      resetUsername.toLowerCase() === u.username.toLowerCase()
                        ? 'bg-secondary text-primary font-semibold'
                        : 'glass-input text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    @{u.username}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="reset-username" className="text-xs font-semibold text-on-surface-muted">
                Username
              </label>
              <input
                id="reset-username"
                type="text"
                value={resetUsername}
                onChange={(e) => setResetUsername(e.target.value)}
                placeholder="Masukkan username akun"
                className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="reset-fullname" className="text-xs font-semibold text-on-surface-muted">
                Nama Lengkap Terdaftar
              </label>
              <input
                id="reset-fullname"
                type="text"
                value={resetFullName}
                onChange={(e) => setResetFullName(e.target.value)}
                placeholder="Contoh: Rahma"
                className="w-full rounded-[14px] glass-input px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="reset-new-pass" className="text-xs font-semibold text-on-surface-muted">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="reset-new-pass"
                  type={showResetPass ? 'text' : 'password'}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="Buat kata sandi baru"
                  className="w-full rounded-[14px] glass-input pl-3 pr-11 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowResetPass((prev) => !prev)}
                  aria-label={showResetPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary transition-colors cursor-pointer"
                >
                  {showResetPass ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {resetError && (
              <p className="text-xs font-medium text-coral" role="alert">
                {resetError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 cursor-pointer"
              >
                Simpan Sandi Baru
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
