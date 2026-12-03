import React, { useCallback, useEffect, useState } from 'react';
import {
  Delete,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';

interface PinLockScreenProps {
  userId: string;
  userName: string;
  expectedPin: string;
  biometricEnabled?: boolean;
  onUnlock: (method: 'pin' | 'biometric') => void;
  onSwitchAccount: () => void;
  onResetPin: (password: string, newPin: string) => { ok: boolean; error?: string };
}

function bufferToBase64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  userId,
  userName,
  expectedPin,
  biometricEnabled = false,
  onUnlock,
  onSwitchAccount,
  onResetPin,
}) => {
  const [pin, setPin] = useState('');
  const [errorShake, setErrorShake] = useState(false);
  const [isError, setIsError] = useState(false);

  const [biometricNotice, setBiometricNotice] = useState<string | null>(null);
  const [platformBiometricAvailable, setPlatformBiometricAvailable] = useState(false);
  const [bioVerifyOpen, setBioVerifyOpen] = useState(false);
  const [bioScanning, setBioScanning] = useState(false);
  const [bioModalError, setBioModalError] = useState<string | null>(null);

  const [forgotPinOpen, setForgotPinOpen] = useState(false);
  const [verifyPassword, setVerifyPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [showVerifyPass, setShowVerifyPass] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const initial = (userName.trim()[0] || 'R').toUpperCase();

  useEffect(() => {
    let active = true;
    const checkPlatformBiometric = async () => {
      try {
        if (
          typeof window !== 'undefined' &&
          window.isSecureContext &&
          typeof window.PublicKeyCredential !== 'undefined' &&
          typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ===
            'function'
        ) {
          const available =
            await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          if (active) setPlatformBiometricAvailable(available);
        } else if (active) {
          setPlatformBiometricAvailable(false);
        }
      } catch {
        if (active) setPlatformBiometricAvailable(false);
      }
    };
    void checkPlatformBiometric();
    return () => {
      active = false;
    };
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 6 || errorShake) return;
      const nextPin = pin + digit;
      setPin(nextPin);
      setIsError(false);
      setBiometricNotice(null);

      if (nextPin.length === 6) {
        if (nextPin !== expectedPin) {
          setErrorShake(true);
          setIsError(true);
          window.setTimeout(() => {
            setErrorShake(false);
            setPin('');
          }, 420);
        } else {
          window.setTimeout(() => {
            onUnlock('pin');
          }, 160);
        }
      }
    },
    [pin, errorShake, expectedPin, onUnlock]
  );

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setIsError(false);
  }, []);

  const handleBiometric = useCallback(() => {
    if (!biometricEnabled) {
      setBiometricNotice(
        'Kunci sidik jari belum diaktifkan. Masukkan 6-Digit PIN Anda, atau aktifkan di Profil → Keamanan setelah masuk.'
      );
      return;
    }
    if (!platformBiometricAvailable) {
      setBiometricNotice(
        'Verifikasi biometrik perangkat tidak tersedia di browser ini. Silakan masukkan 6-Digit PIN Anda.'
      );
      return;
    }
    setBiometricNotice(null);
    setBioModalError(null);
    setBioVerifyOpen(true);
  }, [biometricEnabled, platformBiometricAvailable]);

  const handleRunBiometricVerification = useCallback(async () => {
    if (bioScanning) return;
    setBioScanning(true);
    setBioModalError(null);

    try {
      const credKey = `tabungku_webauthn_${userId}`;
      const savedCredId = localStorage.getItem(credKey);
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      if (savedCredId) {
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge,
            allowCredentials: [
              {
                id: base64ToBuffer(savedCredId),
                type: 'public-key',
              },
            ],
            userVerification: 'required',
            timeout: 45000,
          },
        });
        if (assertion) {
          setBioVerifyOpen(false);
          onUnlock('biometric');
          return;
        }
      } else {
        const userIdBytes = new TextEncoder().encode(userId);
        const created = (await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'TabungKu' },
            user: {
              id: userIdBytes,
              name: userName,
              displayName: userName,
            },
            pubKeyCredParams: [
              { alg: -7, type: 'public-key' },
              { alg: -257, type: 'public-key' },
            ],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
            },
            timeout: 45000,
          },
        })) as PublicKeyCredential | null;

        if (created && created.rawId) {
          localStorage.setItem(credKey, bufferToBase64(created.rawId));
          setBioVerifyOpen(false);
          onUnlock('biometric');
          return;
        }
      }

      setBioModalError('Verifikasi biometrik tidak berhasil. Gunakan 6-Digit PIN Anda.');
    } catch {
      setBioModalError(
        'Verifikasi sidik jari dibatalkan atau tidak didukung di browser ini. Silakan masukkan 6-Digit PIN Anda.'
      );
    } finally {
      setBioScanning(false);
    }
  }, [bioScanning, userId, userName, onUnlock]);

  useEffect(() => {
    if (forgotPinOpen || bioVerifyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [forgotPinOpen, bioVerifyOpen, handleDigit, handleBackspace]);

  return (
    <div className="botanical-bg-pin max-w-[430px] min-h-screen mx-auto relative overflow-hidden flex flex-col justify-between px-4 py-5">
      {/* Top-Right Switch Account Pill */}
      <header className="relative z-10 flex items-center justify-end">
        <button
          type="button"
          onClick={onSwitchAccount}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-full glass-card text-xs text-primary font-semibold transition-transform active:scale-95 hover:bg-white/10 cursor-pointer whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ganti Akun / Login</span>
        </button>
      </header>

      {/* Centered Frosted Glass Security Card */}
      <section className="relative z-10 bg-white/[0.08] backdrop-blur-xl border border-[#B6C6A9]/20 rounded-3xl shadow-xl p-6 flex flex-col items-center text-center gap-2 animate-tab-enter">
        <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-lg font-bold">
          {initial}
        </div>
        <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
          Selamat datang kembali, {userName}
        </h1>
        <p className={`text-sm ${isError ? 'text-coral font-medium' : 'text-on-surface-muted'}`}>
          {isError ? 'PIN salah, coba lagi' : 'Masukkan 6-Digit PIN'}
        </p>

        {/* 6 PIN Dots */}
        <div
          className={`flex items-center justify-center gap-3 mt-2 ${errorShake ? 'animate-shake' : ''}`}
          aria-label={`${pin.length} dari 6 digit PIN dimasukkan`}
        >
          {Array.from({ length: 6 }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  filled ? 'bg-primary border border-primary scale-110' : 'glass-card'
                }`}
              />
            );
          })}
        </div>

        {biometricNotice && (
          <div
            role="status"
            className="mt-2 w-full rounded-2xl bg-[#14241A]/90 border border-amber/40 px-3.5 py-2.5 flex items-start gap-2 text-left"
          >
            <ShieldAlert className="w-4 h-4 text-amber shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-amber leading-snug">{biometricNotice}</p>
          </div>
        )}
      </section>

      {/* Custom Frosted-Glass Numeric Keypad */}
      <main className="relative z-10 grid grid-cols-3 gap-3 max-w-[276px] mx-auto w-full pb-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleDigit(num)}
            className="glass-key w-16 h-16 mx-auto rounded-full font-headline text-[22px] font-semibold text-on-surface flex items-center justify-center cursor-pointer select-none"
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={handleBiometric}
          aria-label={
            biometricEnabled && platformBiometricAvailable
              ? 'Verifikasi sidik jari'
              : 'Sidik jari belum aktif — gunakan 6-Digit PIN'
          }
          title={
            biometricEnabled && platformBiometricAvailable
              ? 'Verifikasi sidik jari'
              : 'Gunakan 6-Digit PIN'
          }
          className={`glass-key w-16 h-16 mx-auto rounded-full flex items-center justify-center cursor-pointer ${
            biometricEnabled && platformBiometricAvailable
              ? 'text-primary'
              : 'text-on-surface-muted/70'
          }`}
        >
          <Fingerprint className="w-7 h-7" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="glass-key w-16 h-16 mx-auto rounded-full font-headline text-[22px] font-semibold text-on-surface flex items-center justify-center cursor-pointer select-none"
        >
          0
        </button>

        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Hapus digit"
          className="glass-key w-16 h-16 mx-auto rounded-full text-on-surface-muted flex items-center justify-center cursor-pointer"
        >
          <Delete className="w-6 h-6" aria-hidden="true" />
        </button>
      </main>

      {/* Forgot PIN Action */}
      <footer className="relative z-10 flex items-center justify-center pt-1 pb-2">
        <button
          type="button"
          onClick={() => {
            setVerifyPassword('');
            setNewPin('');
            setShowVerifyPass(false);
            setShowNewPin(false);
            setResetError(null);
            setForgotPinOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-primary hover:bg-white/5 transition-colors cursor-pointer"
        >
          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Lupa PIN?</span>
        </button>
      </footer>

      {/* Forgot PIN Recovery Modal */}
      {forgotPinOpen && (
        <div
          className="fixed inset-0 z-50 bg-dark-pine/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setForgotPinOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              setResetError(null);
              const res = onResetPin(verifyPassword, newPin);
              if (!res.ok) {
                setResetError(res.error ?? 'Gagal mengatur ulang PIN.');
                return;
              }
              setPin('');
              setIsError(false);
              setForgotPinOpen(false);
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
                    Atur Ulang PIN
                  </h2>
                  <p className="text-[11px] text-on-surface-muted">
                    Konfirmasi kata sandi akun {userName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotPinOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="pin-reset-pass" className="text-xs font-semibold text-on-surface-muted">
                Kata Sandi Akun
              </label>
              <div className="relative">
                <input
                  id="pin-reset-pass"
                  type={showVerifyPass ? 'text' : 'password'}
                  value={verifyPassword}
                  onChange={(e) => setVerifyPassword(e.target.value)}
                  placeholder="Masukkan kata sandi akun"
                  className="w-full rounded-[14px] glass-input pl-3 pr-11 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted/70"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowVerifyPass((prev) => !prev)}
                  aria-label={showVerifyPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary transition-colors cursor-pointer"
                >
                  {showVerifyPass ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pin-reset-new" className="text-xs font-semibold text-on-surface-muted">
                  PIN 6-Digit Baru
                </label>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    newPin.length === 6 ? 'text-primary' : 'text-on-surface-muted'
                  }`}
                >
                  {newPin.length}/6 angka{newPin.length === 6 ? ' ✓' : ''}
                </span>
              </div>
              <div className="relative">
                <input
                  id="pin-reset-new"
                  type={showNewPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masukkan 6 angka PIN baru"
                  className="w-full rounded-[14px] glass-input pl-3 pr-11 py-2.5 text-sm text-on-surface tabular-nums placeholder:text-on-surface-muted/70"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPin((prev) => !prev)}
                  aria-label={showNewPin ? 'Sembunyikan PIN baru' : 'Tampilkan PIN baru'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted hover:text-primary transition-colors cursor-pointer"
                >
                  {showNewPin ? (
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
                onClick={() => setForgotPinOpen(false)}
                className="min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 cursor-pointer"
              >
                Simpan PIN Baru
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Explicit Biometric Verification Modal (only when enabled & supported) */}
      {bioVerifyOpen && (
        <div
          className="fixed inset-0 z-50 bg-dark-pine/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!bioScanning) setBioVerifyOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#14241A] border border-[#B6C6A9]/30 p-5 flex flex-col items-center text-center gap-3.5 shadow-2xl animate-tab-enter"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bio-verify-title"
          >
            <div className="w-full flex items-center justify-end">
              <button
                type="button"
                disabled={bioScanning}
                onClick={() => setBioVerifyOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full glass-input flex items-center justify-center text-on-surface cursor-pointer hover:bg-white/10 disabled:opacity-40"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="w-16 h-16 rounded-full bg-secondary border border-primary/40 flex items-center justify-center text-primary">
              <Fingerprint
                className={`w-8 h-8 ${bioScanning ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
            </div>

            <div>
              <h2
                id="bio-verify-title"
                className="font-headline text-xl font-semibold text-on-surface"
              >
                Verifikasi Sidik Jari
              </h2>
              <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                Konfirmasi biometrik perangkat Anda untuk membuka brankas {userName}.
              </p>
            </div>

            {bioModalError && (
              <p className="text-xs font-medium text-coral leading-snug" role="alert">
                {bioModalError}
              </p>
            )}

            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={bioScanning}
                onClick={handleRunBiometricVerification}
                className="w-full min-h-[44px] py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-60"
              >
                {bioScanning ? 'Memverifikasi Perangkat...' : 'Pindai & Verifikasi'}
              </button>
              <button
                type="button"
                disabled={bioScanning}
                onClick={() => setBioVerifyOpen(false)}
                className="w-full min-h-[42px] py-2.5 rounded-full glass-input text-xs font-semibold text-on-surface hover:bg-white/10 cursor-pointer"
              >
                Gunakan 6-Digit PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
