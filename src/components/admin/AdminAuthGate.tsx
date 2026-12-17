import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.tsx';
import { apiFetch } from '../../lib/apiClient.ts';

export interface AdminUserSession {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface AdminAuthGateProps {
  onAuthenticated: (token: string, admin: AdminUserSession, provider: 'firebase' | 'session') => void;
}

interface AuthStatus {
  hasClaimedAdmin: boolean;
  hasEnvPasscode: boolean;
  firebaseEnabled: boolean;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const { theme, toggleTheme } = useTheme();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [mode, setMode] = useState<'login' | 'claim'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((json: AuthStatus) => {
        setStatus(json);
      })
      .catch(() => {
        setError('Unable to reach authentication service.');
      });
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const endpoint = mode === 'claim' ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const body =
        mode === 'claim'
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        token?: string;
        admin?: AdminUserSession;
        error?: string;
      };

      if (!res.ok || !json.token || !json.admin) {
        setError(json.error || 'Authentication failed.');
        return;
      }

      onAuthenticated(json.token, json.admin, 'session');
    } catch {
      setError('Network error during authentication.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const { signInWithGoogle } = await import('../../lib/firebase.ts');
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch('/api/admin/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const json = (await res.json()) as { admin?: AdminUserSession; error?: string };
      if (!res.ok || !json.admin) {
        setError(json.error || 'Google sign-in was rejected by the server.');
        return;
      }
      onAuthenticated(idToken, json.admin, 'firebase');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in canceled or failed.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const canClaim = Boolean(status && !status.hasClaimedAdmin && !status.hasEnvPasscode);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#EDF6FD] via-[#F6FAFE] to-[#DCEFFD] px-4 py-8 sm:px-6 dark:from-[#0C1018] dark:via-[#101521] dark:to-[#0A1220]">
      {/* Split Login Card Container */}
      <div className="relative grid w-full max-w-[940px] grid-cols-1 overflow-hidden rounded-[22px] border border-[#CBE4F8] bg-white shadow-[0_26px_70px_-18px_rgba(0,122,204,0.26)] md:min-h-[590px] md:grid-cols-2 dark:border-[#243047] dark:bg-[#151924] dark:shadow-[0_26px_70px_-18px_rgba(0,0,0,0.65)]">
        {/* Left Visual Atmospheric Showcase Panel (No <img> tags) */}
        <div className="relative flex min-h-[250px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0776CC] via-[#1C98EE] to-[#135494] p-7 text-white sm:p-9">
          {/* Vector Atmospheric Sky, Clouds & Mountain Horizon */}
          <svg
            aria-hidden="true"
            viewBox="0 0 500 620"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full select-none"
          >
            <defs>
              <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0A66B8" />
                <stop offset="48%" stopColor="#28A4F4" />
                <stop offset="100%" stopColor="#8FD3FF" stopOpacity="0.45" />
              </linearGradient>
              <radialGradient id="sunGlow" cx="62%" cy="44%" r="38%">
                <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#BFE8FF" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#28A4F4" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="500" height="620" fill="url(#skyWash)" />
            <rect width="500" height="620" fill="url(#sunGlow)" />
            {/* Soft Clouds */}
            <path
              d="M320 265c18-16 46-14 62 3 13-4 28 2 35 15 14 2 24 14 22 28H298c-5-14 4-32 22-46z"
              fill="#FFFFFF"
              fillOpacity="0.28"
            />
            <path
              d="M40 310c14-12 36-10 48 4 10-3 22 2 27 12H24c-4-10 3-22 16-16z"
              fill="#FFFFFF"
              fillOpacity="0.2"
            />
            {/* Distant Layered Ridges */}
            <path
              d="M0 440 L95 365 L190 420 L310 330 L425 405 L500 355 L500 620 L0 620 Z"
              fill="#0E4A84"
              fillOpacity="0.42"
            />
            <path
              d="M0 485 L125 415 L235 470 L360 390 L500 465 L500 620 L0 620 Z"
              fill="#0B3B6B"
              fillOpacity="0.68"
            />
            <path
              d="M0 540 L145 480 L265 535 L395 470 L500 520 L500 620 L0 620 Z"
              fill="#08284B"
              fillOpacity="0.88"
            />
          </svg>

          {/* Top Navigation Return Pill */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Portfolio
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Center-Top Signature Heading & Tagline */}
          <div className="relative z-10 my-auto pt-4 pb-8 text-center">
            <h2 className="font-display text-3xl font-semibold italic tracking-tight text-white drop-shadow-[0_2px_10px_rgba(7,35,68,0.35)] sm:text-4xl">
              Humayra Zihad Kabbo
            </h2>
            <p className="mx-auto mt-3 max-w-[290px] text-xs leading-relaxed text-white/90 sm:text-[13px]">
              School Teacher &amp; Freelance Graphic Designer — Private Studio for Portfolio,
              Resume, and Journal Management.
            </p>
          </div>

          {/* Bottom Location Note */}
          <div className="relative z-10 text-center text-[11px] font-medium tracking-wide text-white/75">
            Mirpur 10, Dhaka · Portfolio Admin Studio
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="relative flex flex-col justify-center overflow-hidden bg-white px-7 pt-12 pb-16 sm:px-11 dark:bg-[#151924]">
          {/* Subtle Top-Right Paper Plane & Dashed Arc Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 85"
            className="pointer-events-none absolute top-2 right-2 h-11 w-24 select-none text-[#0095EB] opacity-75 sm:top-3 sm:right-3 sm:h-16 sm:w-36 sm:opacity-85 dark:text-[#38BDF8]"
          >
            <path
              d="M175 26 C135 5, 85 18, 46 38"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3.5 4"
              strokeLinecap="round"
            />
            <path
              d="M18 46 L42 35 L33 56 L29 48 Z M42 35 L29 48"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </svg>

          {/* Subtle Bottom-Left & Bottom-Right Vector Atelier Silhouettes */}
          <svg
            aria-hidden="true"
            viewBox="0 0 140 60"
            className="pointer-events-none absolute bottom-0 left-3 h-12 w-28 select-none text-[#0095EB] opacity-85 dark:text-[#38BDF8]"
          >
            <path
              d="M6 60 V36 L14 30 V60 Z M18 60 V22 L28 16 L38 22 V60 Z M44 60 V34 H58 V60 Z M64 60 V26 L72 12 L80 26 V60 Z M86 60 V38 H104 V60 Z"
              fill="currentColor"
              fillOpacity="0.22"
            />
            <path
              d="M18 60 V26 H38 V60 M24 34 H32 M24 42 H32 M64 60 V30 H80 V60 M69 38 H75 M69 46 H75"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 140 60"
            className="pointer-events-none absolute right-3 bottom-0 h-12 w-28 select-none text-[#0095EB] opacity-85 dark:text-[#38BDF8]"
          >
            <path
              d="M24 60 L34 14 L48 16 L40 60 Z M54 60 V26 H78 V60 Z M84 60 V18 L96 10 L108 18 V60 Z M114 60 V32 H130 V60 Z"
              fill="currentColor"
              fillOpacity="0.22"
            />
            <path
              d="M54 60 V26 H78 V60 M60 34 H72 M60 43 H72 M84 60 V24 H108 V60"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>

          {/* Form Content */}
          <div className="relative z-10 mx-auto w-full max-w-[330px]">
            <div className="text-center">
              <h1 className="font-sans text-3xl font-extrabold tracking-tight text-[#0095EB] sm:text-[38px] dark:text-[#38BDF8]">
                {mode === 'claim' ? 'Setup' : 'Welcome'}
              </h1>
              <p className="mt-1 text-xs font-medium text-[#7A8496] dark:text-[#98A3B8]">
                {mode === 'claim' ? 'Create Admin Account' : 'Login with Username or Email'}
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="mt-7 space-y-5">
              {mode === 'claim' && (
                <div className="relative">
                  <label
                    htmlFor="admin-name"
                    className="absolute -top-2.5 left-3.5 z-10 bg-white px-1.5 text-[11px] font-semibold text-[#0095EB] dark:bg-[#151924] dark:text-[#38BDF8]"
                  >
                    Display Name
                  </label>
                  <div className="flex min-h-[46px] items-center gap-2.5 rounded-lg border-[1.5px] border-[#5AC2FA] bg-white px-3.5 transition-colors focus-within:border-[#0095EB] dark:border-[#2F5275] dark:bg-[#151924] dark:focus-within:border-[#38BDF8]">
                    <User className="h-4 w-4 shrink-0 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="admin-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Humayra Zihad Kabbo"
                      className="w-full bg-transparent text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#64748B]"
                    />
                  </div>
                </div>
              )}

              <div className="relative">
                <label
                  htmlFor="admin-email"
                  className="absolute -top-2.5 left-3.5 z-10 bg-white px-1.5 text-[11px] font-semibold text-[#0095EB] dark:bg-[#151924] dark:text-[#38BDF8]"
                >
                  Username or Email
                </label>
                <div className="flex min-h-[46px] items-center gap-2.5 rounded-lg border-[1.5px] border-[#5AC2FA] bg-white px-3.5 transition-colors focus-within:border-[#0095EB] dark:border-[#2F5275] dark:bg-[#151924] dark:focus-within:border-[#38BDF8]">
                  <User className="h-4 w-4 shrink-0 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="admin-email"
                    type="text"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kabbo"
                    className="w-full bg-transparent text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#64748B]"
                  />
                </div>
              </div>

              <div>
                <div className="relative">
                  <label
                    htmlFor="admin-password"
                    className="absolute -top-2.5 left-3.5 z-10 bg-white px-1.5 text-[11px] font-semibold text-[#0095EB] dark:bg-[#151924] dark:text-[#38BDF8]"
                  >
                    {mode === 'claim' ? 'Create Password (8+ chars)' : 'Password'}
                  </label>
                  <div className="flex min-h-[46px] items-center gap-2.5 rounded-lg border-[1.5px] border-[#5AC2FA] bg-white px-3.5 transition-colors focus-within:border-[#0095EB] dark:border-[#2F5275] dark:bg-[#151924] dark:focus-within:border-[#38BDF8]">
                    <Lock className="h-4 w-4 shrink-0 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'claim' ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-transparent text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#64748B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="text-[#64748B] transition-colors hover:text-[#0095EB] dark:text-[#94A3B8]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowHelp((prev) => !prev)}
                    className="text-[11px] font-medium text-[#7A8496] transition-colors hover:text-[#0095EB] dark:text-[#94A3B8] dark:hover:text-[#38BDF8]"
                  >
                    Forgot your password?
                  </button>
                </div>

                {showHelp && (
                  <p className="mt-2 rounded-lg border border-[#D4EBFB] bg-[#F2F9FF] px-3 py-2 text-[11px] leading-relaxed text-[#2C4A63] dark:border-[#263C57] dark:bg-[#192434] dark:text-[#BDD6EB]">
                    Enter your admin username or email and password, or sign in with Google below.
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#F3B8C4] bg-[#FFF5F7] px-3.5 py-2.5 text-xs font-medium text-[#9D1D3B] dark:border-[#6B2D3E] dark:bg-[#2A161D] dark:text-[#F8C8D4]"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-center pt-1">
                <button
                  type="submit"
                  disabled={busy || !status}
                  className="inline-flex min-h-[42px] min-w-[148px] items-center justify-center rounded-md bg-[#0095EB] px-8 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-[0_8px_20px_-6px_rgba(0,149,235,0.65)] transition-all hover:bg-[#0284C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0095EB] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
                >
                  {busy ? 'Verifying...' : mode === 'claim' ? 'Create & Login' : 'LOGIN'}
                </button>
              </div>
            </form>

            {/* OR Divider */}
            <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <span className="h-px flex-1 bg-[#DCE4EE] dark:bg-[#2A3346]" />
              <span>OR</span>
              <span className="h-px flex-1 bg-[#DCE4EE] dark:bg-[#2A3346]" />
            </div>

            {/* Social / Google Sign-In Tile */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="inline-flex min-h-[44px] w-full max-w-[230px] items-center justify-center gap-2.5 rounded-lg bg-[#EFF5FB] px-5 py-2.5 text-xs font-semibold text-[#1E293B] transition-colors hover:bg-[#E2EEF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0095EB] disabled:opacity-60 dark:bg-[#1E2536] dark:text-[#F1F5F9] dark:hover:bg-[#262F45]"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 8.9 0 11 0 13.3c0 2.3.6 4.4 1.6 6.3l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.9 7.4 23.5 12 23.5z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            {/* Bottom Setup / Navigation Link */}
            <div className="mt-5 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              {canClaim ? (
                <>
                  {mode === 'login' ? "Don't have admin setup? " : 'Already set up? '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'login' ? 'claim' : 'login');
                      setError('');
                    }}
                    className="font-bold text-[#1E293B] hover:text-[#0095EB] dark:text-[#F1F5F9] dark:hover:text-[#38BDF8]"
                  >
                    {mode === 'login' ? 'Setup Now' : 'Sign In'}
                  </button>
                </>
              ) : (
                <Link
                  to="/"
                  className="font-semibold text-[#1E293B] hover:text-[#0095EB] dark:text-[#F1F5F9] dark:hover:text-[#38BDF8]"
                >
                  Back to Public Portfolio
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
