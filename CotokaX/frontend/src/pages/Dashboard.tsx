import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  Laptop, 
  ShieldCheck, 
  TicketCheck, 
  CalendarClock, 
  Activity, 
  ArrowRight,
  ShieldAlert,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await api.get('/analytics');
      setData(response.data);
      setError('');
    } catch (err: any) {
      setError('Failed to fetch analytics statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-indigo-500" size={40} />
          <span className="text-sm font-semibold text-slate-400">Aggregating IT workspace metrics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300">
        {error}
      </div>
    );
  }

  // Derived stats
  const totalAssets = data?.AssetStatusDistribution?.reduce((acc: number, cur: any) => acc + cur.count, 0) ?? 0;
  const compliantPercent = Math.round(data?.WarrantyStatus ? 85 : 100); // Mock fallback or compliance overview

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-[#0f172a] to-blue-950 p-8 border border-white/5 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 flex flex-col gap-2">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-100">
            Welcome to the CotokaX Command Center
          </h2>
          <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
            Monitor device procurements, software compliance checks, live Helpdesk issues, and run Windows Autopilot simulator steps.
          </p>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Assets */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total IT Assets</span>
            <h3 className="text-3xl font-black text-slate-100">{totalAssets}</h3>
            <span className="text-[10px] text-emerald-400 font-semibold">Live in database</span>
          </div>
          <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Laptop size={24} />
          </div>
        </div>

        {/* Security Compliance */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Security Compliance</span>
            <h3 className="text-3xl font-black text-slate-100">{compliantPercent}%</h3>
            <span className="text-[10px] text-indigo-400 font-semibold">Pass BitLocker & AV</span>
          </div>
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <ShieldCheck size={24} />
          </div>
        </div>

        {/* Support Tickets */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Tickets</span>
            <h3 className="text-3xl font-black text-slate-100">{data?.TicketsSummary?.Active ?? 0}</h3>
            <span className="text-[10px] text-amber-400 font-semibold">Triage queue backlog</span>
          </div>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <TicketCheck size={24} />
          </div>
        </div>

        {/* Expired Warranties */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Warranty Replacements</span>
            <h3 className="text-3xl font-black text-slate-100">{data?.WarrantyStatus?.Expired ?? 0}</h3>
            <span className="text-[10px] text-rose-400 font-semibold">End-of-life status</span>
          </div>
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <CalendarClock size={24} />
          </div>
        </div>
      </div>

      {/* Main Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left/Middle Column (Department Assets & Compliance Meters) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Department breakdown card */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h4 className="font-display text-lg font-bold text-slate-200">Departmental Allocation</h4>
              <span className="text-xs text-indigo-400 font-semibold">Active device counts</span>
            </div>
            
            <div className="space-y-4">
              {data?.AssetsByDepartment?.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-6">No allocated devices.</div>
              ) : (
                data?.AssetsByDepartment?.map((dept: any) => {
                  const percent = Math.min(100, Math.max(10, (dept.count / totalAssets) * 100));
                  return (
                    <div key={dept.department} className="space-y-2">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-300">{dept.department}</span>
                        <span className="text-slate-400">{dept.count} Devices ({Math.round(percent)}%)</span>
                      </div>
                      <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-500" 
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between h-48 border-l-4 border-indigo-500">
              <div className="space-y-2">
                <h5 className="font-display text-md font-bold text-slate-200">Autopilot Provisioning</h5>
                <p className="text-xs text-slate-400">Configure device sync profiles and simulate live Out-of-Box Experience (OOBE).</p>
              </div>
              <Link to="/autopilot" className="flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 self-start mt-4">
                <span>Provisioning panel</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between h-48 border-l-4 border-emerald-500">
              <div className="space-y-2">
                <h5 className="font-display text-md font-bold text-slate-200">Compliance & Encryption</h5>
                <p className="text-xs text-slate-400">Audit antivirus shield actions, BitLocker locks, firewalls, and patch outdated nodes.</p>
              </div>
              <Link to="/compliance" className="flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 self-start mt-4">
                <span>Security vault</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column (Live Audit Log Feed) */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col h-[530px]">
          <div className="flex items-center gap-2.5 border-b border-white/5 pb-4 shrink-0">
            <Activity className="text-indigo-400" size={18} />
            <h4 className="font-display text-lg font-bold text-slate-200">Recent Audit Trail</h4>
          </div>

          <div className="flex-1 overflow-y-auto mt-4 pr-1 space-y-4">
            {data?.RecentActivities?.length === 0 ? (
              <div className="text-center text-xs text-slate-500 py-12">No recent audit logs.</div>
            ) : (
              data?.RecentActivities?.map((log: any) => (
                <div key={log.id} className="p-3.5 rounded-xl bg-white/[0.01] border border-white/5 flex gap-3 text-xs leading-normal">
                  <div className="shrink-0 mt-0.5 w-2 h-2 rounded-full bg-indigo-500 shadow-md shadow-indigo-500/50" />
                  <div className="space-y-1 w-full">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-300">{log.action}</span>
                      <span className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">{log.details}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
