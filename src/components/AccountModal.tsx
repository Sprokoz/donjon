import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, LogIn, UserPlus, WifiOff, X } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';

interface AccountModalProps {
  isOpen: boolean;
  hasWifi: boolean;
  isBusy: boolean;
  error: string | null;
  needsProviderEnable?: boolean;
  onLogin: (identifier: string, password: string) => Promise<boolean>;
  onRegister: (identifier: string, password: string) => Promise<boolean>;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  hasWifi,
  isBusy,
  error,
  needsProviderEnable = false,
  onLogin,
  onRegister,
  onClose,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeError = localError || error;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasWifi || isBusy) return;
    setLocalError(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setLocalError('Enter a username or email.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (tab === 'register' && password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    soundEngine.unlock();
    soundEngine.playUiClick();
    if (tab === 'register') {
      await onRegister(trimmedId, password);
    } else {
      await onLogin(trimmedId, password);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c0d14] border border-white/15 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-amber-300" />
            <h2 className="font-souls text-base font-bold text-stone-100 tracking-wide">
              Dungeon Account
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close Account"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Log In / Create Account Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-white/[0.03] border border-white/10">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setTab('login');
              setLocalError(null);
            }}
            className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'login' ? 'bg-white/12 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Log In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setTab('register');
              setLocalError(null);
            }}
            className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'register' ? 'bg-white/12 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create Account</span>
          </button>
        </div>

        {!hasWifi && (
          <div className="rounded-lg bg-amber-950/60 border border-amber-500/60 px-3 py-2.5 flex items-center gap-2 text-xs text-amber-200">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Connect to Wi-Fi or internet to sign in or create an account.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-stone-300">
              Username
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. Sprokoz"
              autoComplete="username"
              maxLength={64}
              disabled={isBusy}
              className="w-full px-3 py-2.5 rounded-lg bg-black/50 border border-white/15 focus:border-amber-400/70 outline-none text-xs text-stone-100 placeholder:text-stone-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-stone-300">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                maxLength={72}
                disabled={isBusy}
                className="w-full px-3 py-2.5 pr-9 rounded-lg bg-black/50 border border-white/15 focus:border-amber-400/70 outline-none text-xs text-stone-100 placeholder:text-stone-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {tab === 'register' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-stone-300">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                maxLength={72}
                disabled={isBusy}
                className="w-full px-3 py-2.5 rounded-lg bg-black/50 border border-white/15 focus:border-amber-400/70 outline-none text-xs text-stone-100 placeholder:text-stone-500"
              />
            </div>
          )}

          {activeError && (
            <div className="rounded-lg bg-rose-950/50 border border-rose-500/50 px-3 py-2 space-y-1">
              <p className="text-[11px] text-rose-300 leading-snug">{activeError}</p>
              {needsProviderEnable && (
                <p className="text-[10px] text-amber-200/90 leading-snug">
                  In Firebase Console → Authentication → Sign-in method, turn on <strong>Email/Password</strong> and click Save.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!hasWifi || isBusy}
            className="w-full py-2.5 px-4 rounded-lg bg-stone-100 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed text-stone-950 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {tab === 'register' ? <UserPlus className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>
              {isBusy
                ? tab === 'register'
                  ? 'Creating Account...'
                  : 'Logging In...'
                : tab === 'register'
                ? 'Create Account'
                : 'Log In'}
            </span>
          </button>
        </form>

        <p className="text-[11px] text-stone-400 leading-relaxed text-center">
          Accounts stay inside Dungeon Bouncer—no Google or outside login required.
        </p>
      </div>
    </div>
  );
};
