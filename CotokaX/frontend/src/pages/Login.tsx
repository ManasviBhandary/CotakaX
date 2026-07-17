import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { authStart, authSuccess, authFailure, setMfaRequired } from '../redux/authSlice.ts';
import { RootState } from '../redux/store.ts';
import api from '../services/api.ts';
import { ShieldAlert, Laptop, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoading, error, requiresMfa, mfaEmail } = useSelector((state: RootState) => state.auth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setValidationError('Please enter username and password');
      return;
    }
    
    dispatch(authStart());
    try {
      const response = await api.post('/auth/login', { username, password });
      
      if (response.data.requiresMfa) {
        dispatch(setMfaRequired(response.data.email));
      } else {
        dispatch(authSuccess(response.data));
        navigate(response.data.User.roleName === 'Employee' ? '/employee-portal' : '/');
      }
    } catch (err: any) {
      dispatch(authFailure(err.response?.data?.message ?? 'Network login failure'));
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode) {
      setValidationError('Please enter verification code');
      return;
    }

    dispatch(authStart());
    try {
      const response = await api.post('/auth/verify-mfa', { email: mfaEmail, code: mfaCode });
      dispatch(authSuccess(response.data));
      navigate(response.data.User.roleName === 'Employee' ? '/employee-portal' : '/');
    } catch (err: any) {
      dispatch(authFailure(err.response?.data?.message ?? 'Invalid code entered'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080b11] px-4 py-12 sm:px-6 lg:px-8 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.2),rgba(255,255,255,0))]">
      <div className="w-full max-w-md space-y-8 glass-panel-glow p-8 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
        {/* Glow overlay */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl" />

        {/* Brand */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 shadow-xl shadow-indigo-500/20 mb-4 border border-indigo-400/20">
            <Laptop className="text-white" size={28} />
          </div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-100">
            {requiresMfa ? 'Security MFA Challenge' : 'Sign in to CotokaX'}
          </h2>
          <p className="mt-2 text-sm text-slate-400 font-medium">
            {requiresMfa ? `Enter code sent to: ${mfaEmail}` : 'Enterprise Digital Workspace Lifecycle Manager'}
          </p>
        </div>

        {/* Errors */}
        {(error || validationError) && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm">
            <ShieldAlert className="shrink-0" size={18} />
            <span>{error || validationError}</span>
          </div>
        )}

        {/* Login Form */}
        {!requiresMfa ? (
          <form className="mt-8 space-y-6" onSubmit={handleLoginSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setValidationError(''); }}
                  placeholder="admin"
                  className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setValidationError(''); }}
                    placeholder="••••••••"
                    className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-indigo-400 font-medium">Demo login: admin / Admin123!</span>
              <Link to="/register" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold hover:underline">
                Create account
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="relative flex justify-center w-full px-4 py-3.5 text-sm font-bold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 focus:outline-none transition-all duration-200 shadow-lg shadow-indigo-500/20 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : (
          /* MFA Form */
          <form className="mt-8 space-y-6" onSubmit={handleMfaSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Verification Code</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => { setMfaCode(e.target.value); setValidationError(''); }}
                  placeholder="123456"
                  className="w-full px-4 py-3.5 rounded-xl text-center text-lg font-bold tracking-widest glass-input"
                />
                <span className="block text-center text-[11px] text-slate-500 mt-2 font-medium">
                  Enter <strong className="text-indigo-400">123456</strong> to pass the mock MFA challenge
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="relative flex justify-center w-full px-4 py-3.5 text-sm font-bold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 focus:outline-none transition-all duration-200 shadow-lg shadow-indigo-500/20 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
