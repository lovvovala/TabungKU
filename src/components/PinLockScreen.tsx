import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, Users } from 'lucide-react';

interface PinLockScreenProps {
  userName: string;
  expectedPin: string;
  onUnlock: (method: 'pin' | 'biometric') => void;
  onSwitchAccount: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  userName,
  expectedPin,
  onUnlock,
  onSwitchAccount,
}) => {
  const [pin, setPin] = useState('');
  const [errorShake, setErrorShake] = useState(false);
  const [isError, setIsError] = useState(false);

  const initial = (userName.trim()[0] || 'R').toUpperCase();

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 6 || errorShake) return;
      const nextPin = pin + digit;
      setPin(nextPin);
      setIsError(false);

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
    setPin(expectedPin);
    setIsError(false);
    window.setTimeout(() => {
      onUnlock('biometric');
    }, 180);
  }, [expectedPin, onUnlock]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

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
          aria-label="Akses cepat biometrik"
          title="Akses cepat biometrik"
          className="glass-key w-16 h-16 mx-auto rounded-full text-primary flex items-center justify-center cursor-pointer"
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
    </div>
  );
};
