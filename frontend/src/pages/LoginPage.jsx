import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Lock,
  Stethoscope,
} from 'lucide-react';
import { api, setAuthSession } from '../api/client';
import { BrandLogo } from '../components/icons/BrandLogo';
import { Button } from '../components/ui/Button';

export function LoginPage({ initialMode = 'login', onBack, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '+91 ',
    age: 30,
    gender: 'Male',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(loginForm);
      setAuthSession(res.access_token, res.user);
      onAuthenticated(res.user);
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('Failed to fetch')) {
        setError('Unable to reach server. Please ensure the backend service is running.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register({
        ...regForm,
        age: Number(regForm.age),
        role: 'patient',
      });
      setAuthSession(res.access_token, res.user);
      onAuthenticated(res.user);
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('Failed to fetch')) {
        setError('Unable to reach server. Please ensure the backend service is running.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[46%] bg-brand-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-3 text-left group"
          >
            <BrandLogo size={36} />
            <div>
              <div className="text-xl font-bold font-display tracking-tight leading-none">
                ArogyaAI
              </div>
              <div className="text-xs text-brand-200 mt-1">
                Smart Clinic Operations Platform
              </div>
            </div>
          </button>
        </div>

        <div className="relative space-y-7 max-w-md">
          <div className="space-y-3">
            <h1 className="text-[32px] font-bold font-display leading-tight tracking-tight">
              Secure, role-protected clinical access.
            </h1>
            <p className="text-sm text-brand-100/85 leading-relaxed">
              Sign in with your clinic email to open your personalized Admin, Doctor, or Patient
              workspace. Every account is strictly scoped to its authorized data.
            </p>
          </div>

          <div className="space-y-4 pt-2 border-t border-white/10">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4 text-brand-200" />
              </div>
              <div>
                <div className="text-sm font-semibold">Clinical Triage &amp; Compliance</div>
                <div className="text-xs text-brand-200/80 mt-0.5 leading-relaxed">
                  Daily summaries, Indian medicine approval checks, and Hindi prescription guides.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-4 h-4 text-brand-200" />
              </div>
              <div>
                <div className="text-sm font-semibold">Automated Day-4 Follow-ups</div>
                <div className="text-xs text-brand-200/80 mt-0.5 leading-relaxed">
                  Scheduled morning checks keep patients on track with refills and recovery.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-brand-200" />
              </div>
              <div>
                <div className="text-sm font-semibold">Dedicated PDF &amp; CSV Reports</div>
                <div className="text-xs text-brand-200/80 mt-0.5 leading-relaxed">
                  Clean formatted medical summaries and audit-ready financial spreadsheets.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-brand-200/65">
          © {new Date().getFullYear()} ArogyaAI · Encrypted JWT Session Security
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2 lg:hidden">
            <BrandLogo size={26} />
            <span className="text-sm font-bold font-display text-slate-900">ArogyaAI</span>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center py-8">
          <div className="w-full max-w-[410px] space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
                {mode === 'login' ? 'Welcome back' : 'Create patient account'}
              </h2>
              <p className="text-sm text-slate-500">
                {mode === 'login'
                  ? 'Enter your credentials to access your ArogyaAI portal.'
                  : 'Register below to track daily health logs and prescriptions.'}
              </p>
            </div>

            {/* Mode Switch */}
            <div className="inline-flex bg-white border border-slate-200/90 rounded-lg p-1 w-full shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Patient Register
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form
                onSubmit={handleLogin}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 sm:p-7 space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="name@clinic.in"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
                  <Lock className="w-4 h-4" />
                  Sign In
                </Button>
              </form>
            ) : (
              <form
                onSubmit={handleRegister}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-6 sm:p-7 space-y-3.5"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    placeholder="e.g. Neha Deshmukh"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    placeholder="you@example.com"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        required
                        type={showRegPassword ? 'text' : 'password'}
                        minLength={6}
                        placeholder="Min 6 chars"
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 pl-3 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700"
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp
                    </label>
                    <input
                      required
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                    <input
                      required
                      type="number"
                      min="0"
                      max="120"
                      value={regForm.age}
                      onChange={(e) => setRegForm({ ...regForm, age: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" loading={loading} className="w-full mt-1" size="lg">
                  Create Patient Account
                </Button>
              </form>
            )}

            <p className="text-center text-xs text-slate-500">
              Doctor and clinic administrator accounts are provisioned by your clinic manager.
            </p>
          </div>
        </div>

        <div className="text-center text-[11px] text-slate-400">
          Secured with encrypted session tokens · ArogyaAI
        </div>
      </div>
    </div>
  );
}
