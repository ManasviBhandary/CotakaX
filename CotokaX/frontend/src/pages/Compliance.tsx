import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  ShieldCheck, 
  ShieldAlert, 
  ShieldAlert as VulnerableIcon,
  Search, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle,
  FileSpreadsheet,
  Lock,
  Flame,
  Radio,
  Clock,
  Loader2
} from 'lucide-react';

export default function Compliance() {
  const [overview, setOverview] = useState<any>(null);
  const [nonCompliant, setNonCompliant] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanningId, setScanningId] = useState<number | null>(null);

  const fetchComplianceData = async () => {
    try {
      setLoading(true);
      const ovRes = await api.get('/compliance/overview');
      setOverview(ovRes.data);

      const listRes = await api.get('/compliance/non-compliant');
      setNonCompliant(listRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplianceData();
  }, []);

  const handleRepairScan = async (deviceId: number) => {
    try {
      setScanningId(deviceId);
      await api.post(`/compliance/scan/${deviceId}`);
      alert('Security audit completed. Disk encryption, antivirus protection, and firewall filters have been activated successfully!');
      fetchComplianceData();
    } catch (err) {
      alert('Vulnerability patch scan failed');
    } finally {
      setScanningId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <Loader2 className="animate-spin text-indigo-500" size={36} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Compliance Ring Progress Header */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Overall Compliance */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Workspace Compliant</span>
            <h3 className="text-3xl font-black text-slate-100">{Math.round(overview?.CompliancePercentage ?? 0)}%</h3>
            <span className="text-[10px] text-indigo-400 font-semibold">Overall safety passing rate</span>
          </div>
          <div className="p-4 rounded-xl bg-indigo-500/10 text-indigo-400">
            <ShieldCheck size={24} />
          </div>
        </div>

        {/* Disk Encryption Gauge */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">BitLocker Encryption</span>
            <h3 className="text-3xl font-black text-slate-100">{Math.round(overview?.Metrics?.DiskEncryption ?? 0)}%</h3>
            <span className="text-[10px] text-slate-500 font-semibold">Partition locks enabled</span>
          </div>
          <div className="p-4 rounded-xl bg-blue-500/10 text-blue-400">
            <Lock size={20} />
          </div>
        </div>

        {/* Antivirus Running Gauge */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Antivirus Shields</span>
            <h3 className="text-3xl font-black text-slate-100">{Math.round(overview?.Metrics?.AntivirusRunning ?? 0)}%</h3>
            <span className="text-[10px] text-slate-500 font-semibold">Defender service active</span>
          </div>
          <div className="p-4 rounded-xl bg-emerald-500/10 text-emerald-400">
            <Radio size={20} />
          </div>
        </div>

        {/* Firewall Active Gauge */}
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between shadow-xl">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Firewall Protection</span>
            <h3 className="text-3xl font-black text-slate-100">{Math.round(overview?.Metrics?.FirewallActive ?? 0)}%</h3>
            <span className="text-[10px] text-slate-500 font-semibold">Domain & WAN block filters</span>
          </div>
          <div className="p-4 rounded-xl bg-orange-500/10 text-orange-400">
            <Flame size={20} />
          </div>
        </div>
      </div>

      {/* Triage Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Vulnerable devices listing */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl shadow-xl flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="text-rose-400 animate-pulse" size={18} />
              <h4 className="font-display text-base font-bold text-slate-200">Non-compliant Device Triage</h4>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {nonCompliant.length} Threats detected
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {nonCompliant.length === 0 ? (
              <div className="flex h-48 w-full flex-col items-center justify-center text-center p-6">
                <CheckCircle className="text-emerald-500 mb-2" size={32} />
                <p className="text-slate-400 text-xs font-medium">All workspace devices are 100% compliant with active group policies.</p>
              </div>
            ) : (
              nonCompliant.map((cr) => (
                <div 
                  key={cr.id} 
                  className="p-4 rounded-xl bg-slate-900/60 border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 relative"
                >
                  {scanningId === cr.deviceId && (
                    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center rounded-xl z-10">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                        <Loader2 className="animate-spin" size={14} />
                        <span>Applying security patches...</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-slate-200 font-mono">{cr.device?.assetTag}</span>
                      <span className="text-[10px] text-slate-400 font-semibold">{cr.device?.model}</span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 text-[9px] font-bold uppercase tracking-wider">
                      <span className={`px-2 py-0.5 rounded ${cr.bitLockerStatus === 'Enabled' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        BitLocker: {cr.bitLockerStatus}
                      </span>
                      <span className={`px-2 py-0.5 rounded ${cr.antivirusStatus === 'Running' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        Antivirus: {cr.antivirusStatus}
                      </span>
                      <span className={`px-2 py-0.5 rounded ${cr.firewallStatus === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        Firewall: {cr.firewallStatus}
                      </span>
                    </div>
                    
                    <p className="text-[10px] text-slate-500 font-medium">Assigned: <strong className="text-slate-400">{cr.device?.assignedEmployee?.name ?? 'Unassigned'}</strong></p>
                  </div>

                  <button
                    onClick={() => handleRepairScan(cr.deviceId)}
                    className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-600 border border-indigo-500/20 hover:border-transparent rounded-lg transition cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <RefreshCw size={12} />
                    <span>Trigger Repair Scan</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Security policies details panel */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between h-max">
          <div className="space-y-4">
            <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
              Group Compliance Policies
            </h4>
            
            <div className="space-y-4 text-xs font-semibold text-slate-400">
              <div className="space-y-1">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Disk Encryption Policy</span>
                  <span className="text-[10px] text-indigo-400">Enforced</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">Forces XTS-AES 256-bit BitLocker disk partitions. Prevents boot access if keys aren't matched.</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Antivirus Sync Policy</span>
                  <span className="text-[10px] text-indigo-400">Enforced</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">Ensures Windows Defender core signature databases are updated daily.</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Firewall Filter Rules</span>
                  <span className="text-[10px] text-indigo-400">Enforced</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">Disallows inbound UDP listening ports on non-authenticated public networks.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
