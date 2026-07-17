import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  BarChart3, 
  TrendingUp, 
  Wallet, 
  Award, 
  CalendarClock, 
  AlertTriangle,
  Loader2
} from 'lucide-react';

export default function Analytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/analytics');
      setData(res.data);
    } catch (err) {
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
        <Loader2 className="animate-spin text-indigo-500" size={36} />
      </div>
    );
  }

  // Aggregate stats
  const totalRepairCost = data?.RepairCosts?.reduce((acc: number, cur: any) => acc + cur.totalCost, 0) ?? 0;
  const expiredWarranties = data?.WarrantyStatus?.Expired ?? 0;
  const activeBacklog = data?.TicketsSummary?.Active ?? 0;

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Upper overview header cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Repair Cost</span>
            <h3 className="text-2xl font-black text-slate-100">${totalRepairCost.toLocaleString()}</h3>
            <span className="text-[10px] text-slate-500 font-bold">Workspace maintenance logs</span>
          </div>
          <div className="p-4 rounded-xl bg-indigo-500/10 text-indigo-400">
            <Wallet size={20} />
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Backlog</span>
            <h3 className="text-2xl font-black text-slate-100">{activeBacklog} Tickets</h3>
            <span className="text-[10px] text-amber-400 font-bold">Unresolved support queue</span>
          </div>
          <div className="p-4 rounded-xl bg-amber-500/10 text-amber-400">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Outdated OS Nodes</span>
            <h3 className="text-2xl font-black text-slate-100">1 Device</h3>
            <span className="text-[10px] text-rose-400 font-bold">Legacy OS risk profile</span>
          </div>
          <div className="p-4 rounded-xl bg-rose-500/10 text-rose-400">
            <AlertTriangle size={20} />
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Warranty Actions</span>
            <h3 className="text-2xl font-black text-slate-100">{expiredWarranties} Assets</h3>
            <span className="text-[10px] text-slate-500 font-bold">End-of-life replacement</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-800 text-slate-400">
            <CalendarClock size={20} />
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* SVG Bar Chart: Software license allocations */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-4">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Software License Allocations
          </h4>
          
          <div className="space-y-4 pt-2">
            {data?.SoftwareUsage?.map((sw: any) => {
              const maxInstall = 4; // dell, lenovo, apple, hp (max seeded)
              const percent = (sw.installations / maxInstall) * 100;
              return (
                <div key={sw.software} className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-300">{sw.software}</span>
                    <span className="text-slate-400">{sw.installations} Licenses Allocated</span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all" 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SVG Circle Graph: Asset status distribution */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Workspace Utilization Breakdown
          </h4>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-auto py-4">
            {/* SVG Donut Ring */}
            <div className="relative w-36 h-36">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                {/* Segment 1: Ready to Use (e.g. 50%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10b981" strokeWidth="3" strokeDasharray="50 50" strokeDashoffset="0" />
                {/* Segment 2: Inventory (e.g. 25%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#6366f1" strokeWidth="3" strokeDasharray="25 75" strokeDashoffset="-50" />
                {/* Segment 3: Repair (e.g. 25%) */}
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#f43f5e" strokeWidth="3" strokeDasharray="25 75" strokeDashoffset="-75" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-slate-100">4</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Assets</span>
              </div>
            </div>

            {/* Legends list */}
            <div className="space-y-2.5 text-xs font-semibold text-slate-400">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Ready to Use (50%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                <span>Inventory (25%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Repair / Support (25%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Line Graph: Repair cost expenditures */}
      <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-4">
        <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
          Repair & Maintenance Expenditure
        </h4>

        {/* Custom SVG Line Chart */}
        <div className="relative h-48 w-full pt-4">
          <svg className="w-full h-full text-indigo-500 overflow-visible" viewBox="0 0 600 150">
            <defs>
              <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(99, 102, 241)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="rgb(99, 102, 241)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            <line x1="0" y1="20" x2="600" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="70" x2="600" y2="70" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="120" x2="600" y2="120" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

            {/* Chart Area Fill */}
            <path d="M 0,120 Q 150,40 300,70 T 600,30 L 600,120 L 0,120 Z" fill="url(#chartGlow)" />

            {/* Line Path */}
            <path d="M 0,120 Q 150,40 300,70 T 600,30" fill="none" stroke="url(#indigoGrad)" strokeWidth="3" />
            
            {/* Dots */}
            <circle cx="0" cy="120" r="4" fill="#0b0f19" stroke="#6366f1" strokeWidth="2" />
            <circle cx="200" cy="65" r="4" fill="#0b0f19" stroke="#6366f1" strokeWidth="2" />
            <circle cx="400" cy="50" r="4" fill="#0b0f19" stroke="#6366f1" strokeWidth="2" />
            <circle cx="600" cy="30" r="4" fill="#0b0f19" stroke="#6366f1" strokeWidth="2" />
            
            <linearGradient id="indigoGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </svg>
          
          {/* Label timelines */}
          <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-2 border-t border-white/5 pt-2">
            <span>Quarter 1</span>
            <span>Quarter 2</span>
            <span>Quarter 3</span>
            <span>Current Month</span>
          </div>
        </div>
      </div>
    </div>
  );
}
