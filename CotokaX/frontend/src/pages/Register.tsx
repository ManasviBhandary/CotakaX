import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { authStart, authSuccess, authFailure } from '../redux/authSlice.ts';
import { RootState } from '../redux/store.ts';
import api from '../services/api.ts';
import { Laptop, ShieldCheck } from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoading, error } = useSelector((state: RootState) => state.auth);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(4); // Default to Employee (4)
  const [validationError, setValidationError] = useState('');

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !password) {
      setValidationError('Please fill in all required fields');
      return;
    }

    dispatch(authStart());
    try {
      const response = await api.post('/auth/register', { username, email, password, roleId });
      dispatch(authSuccess(response.data));
      
      // Navigate depending on registered role
      navigate(roleId === 4 ? '/employee-portal' : '/');
    } catch (err: any) {
      dispatch(authFailure(err.response?.data?.message ?? 'Registration failure'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080b11] px-4 py-12 sm:px-6 lg:px-8 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.2),rgba(255,255,255,0))]">
      <div className="w-full max-w-md space-y-8 glass-panel p-8 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl" />

        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 shadow-xl shadow-indigo-500/20 mb-4 border border-indigo-400/20">
            <Laptop className="text-white" size={28} />
          </div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-100">
            Create CotokaX account
          </h2>
          <p className="mt-2 text-sm text-slate-400 font-medium">
            Register a device administrator or workspace employee account
          </p>
        </div>

        {(error || validationError) && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm">
            <ShieldCheck className="shrink-0" size={18} />
            <span>{error || validationError}</span>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleRegisterSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => { setUsername(e.target.value); setValidationError(''); }}
                placeholder="newuser"
                className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value); setValidationError(''); }}
                placeholder="user@cotokax.com"
                className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => { setPassword(e.target.value); setValidationError(''); }}
                placeholder="••••••••"
                className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Workspace Role</label>
              <select
                value={roleId}
                onChange={(e) => setRoleId(Number(e.target.value))}
                className="w-full px-4 py-3.5 rounded-xl text-sm font-medium glass-input"
              >
                <option value={1}>Admin (Global IT Settings)</option>
                <option value={2}>IT Manager (Approvals & Procurements)</option>
                <option value={3}>Technician (Tickets & Configurations)</option>
                <option value={4}>Employee (Portal & Self-Service)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <Link to="/login" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold hover:underline">
              Already have an account? Sign in
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="relative flex justify-center w-full px-4 py-3.5 text-sm font-bold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 focus:outline-none transition-all duration-200 shadow-lg shadow-indigo-500/20 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? 'Registering...' : 'Register'}
          </button>
        </form>
      </div>
    </div>
  );
}
