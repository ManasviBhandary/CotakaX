import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  GitPullRequest, 
  Settings, 
  CheckCircle2, 
  Wrench, 
  Trash2,
  ChevronRight,
  ArrowRightLeft,
  Loader2
} from 'lucide-react';

interface PipelineColumn {
  id: string;
  name: string;
  statuses: string[];
  color: string;
  icon: React.ComponentType<any>;
}

const pipelineColumns: PipelineColumn[] = [
  { id: 'triage', name: 'Procurement & Triage', statuses: ['Procurement', 'Approval', 'Purchase'], color: 'text-indigo-400 border-indigo-500/20 bg-indigo-500/5', icon: GitPullRequest },
  { id: 'prep', name: 'Prep & Deploying', statuses: ['Inventory', 'Configuration', 'SoftwareInstallation'], color: 'text-blue-400 border-blue-500/20 bg-blue-500/5', icon: Settings },
  { id: 'production', name: 'Active Workspace', statuses: ['Ready to Use', 'Assignment'], color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5', icon: CheckCircle2 },
  { id: 'maintenance', name: 'Repair & Support', statuses: ['Maintenance', 'Repair', 'Return'], color: 'text-rose-400 border-rose-500/20 bg-rose-500/5', icon: Wrench },
  { id: 'retired', name: 'Retired / EOL', statuses: ['Retired'], color: 'text-slate-400 border-slate-500/20 bg-slate-500/5', icon: Trash2 },
];

export default function Lifecycle() {
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await api.get('/device');
      setDevices(res.data);
    } catch (err) {
      console.error('Failed to load pipeline devices', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleStatusTransition = async (deviceId: number, newStatus: string) => {
    const dev = devices.find(d => d.id === deviceId);
    if (!dev) return;

    try {
      setUpdatingId(deviceId);
      await api.put(`/device/${deviceId}`, {
        serialNumber: dev.serialNumber,
        assetTag: dev.assetTag,
        model: dev.model,
        manufacturer: dev.manufacturer,
        cpu: dev.cpu,
        ram: dev.ram,
        storage: dev.storage,
        osVersion: dev.osVersion,
        location: dev.location,
        status: newStatus,
        assignedEmployeeId: dev.assignedEmployeeId
      });
      await fetchDevices();
    } catch (err) {
      alert('Failed to transition status');
    } finally {
      setUpdatingId(null);
    }
  };

  // Helper to group devices by column statuses
  const getDevicesForColumn = (statuses: string[]) => {
    return devices.filter(d => statuses.includes(d.status));
  };

  const allAvailableStatuses = [
    'Procurement', 'Approval', 'Purchase', 
    'Inventory', 'Configuration', 'SoftwareInstallation', 
    'Ready to Use', 'Maintenance', 'Repair', 'Return', 'Retired'
  ];

  if (loading) {
    return (
      <div className="flex h-[60vh] w-full items-center justify-center">
        <Loader2 className="animate-spin text-indigo-500" size={36} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Intro Header */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-indigo-500 shadow-xl">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-slate-200">Interactive Lifecycle Triage</h3>
          <p className="text-xs text-slate-400">Track device allocations from procurement approval down to active workspaces, patch checks, and hardware retirements.</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <ArrowRightLeft size={14} className="text-indigo-400" />
          <span>Select any card dropdown to shift lifecycle status.</span>
        </div>
      </div>

      {/* Kanban Pipeline Board */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 xl:grid-cols-5 items-start overflow-x-auto pb-4">
        {pipelineColumns.map((col) => {
          const ColIcon = col.icon;
          const colDevices = getDevicesForColumn(col.statuses);
          
          return (
            <div key={col.id} className="flex flex-col min-w-[220px] rounded-2xl bg-[#0f1524]/60 border border-white/5 min-h-[500px] max-h-[70vh]">
              {/* Column Header */}
              <div className={`p-4 border-b border-white/5 flex items-center justify-between rounded-t-2xl ${col.color}`}>
                <div className="flex items-center gap-2">
                  <ColIcon size={16} />
                  <span className="font-display text-xs font-black tracking-wider uppercase">{col.name}</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-white/5 text-slate-400">
                  {colDevices.length}
                </span>
              </div>

              {/* Column Body Cards list */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {colDevices.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center p-6 text-[10px] font-semibold text-slate-500 italic">
                    No devices in queue
                  </div>
                ) : (
                  colDevices.map((dev) => (
                    <div 
                      key={dev.id} 
                      className={`p-3.5 rounded-xl bg-slate-900/60 border border-white/5 space-y-3 shadow-md hover:border-white/15 transition relative ${
                        updatingId === dev.id ? 'opacity-40 pointer-events-none' : ''
                      }`}
                    >
                      {updatingId === dev.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20 backdrop-blur-[1px] rounded-xl">
                          <Loader2 className="animate-spin text-indigo-400" size={16} />
                        </div>
                      )}
                      
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-indigo-300">{dev.assetTag}</span>
                          <span className="text-[9px] text-slate-500 font-semibold">{dev.location}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-200 truncate">{dev.model}</h4>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                        <span>User:</span>
                        <span className="text-slate-300 font-bold truncate max-w-[120px]">
                          {dev.assignedEmployee?.name ?? 'Unassigned'}
                        </span>
                      </div>

                      {/* Dropdown status shift */}
                      <div className="border-t border-white/5 pt-2.5">
                        <select
                          value={dev.status}
                          onChange={(e) => handleStatusTransition(dev.id, e.target.value)}
                          className="w-full px-2 py-1 rounded-md text-[10px] font-bold bg-[#141b2e] border border-white/5 text-slate-400 focus:outline-none cursor-pointer focus:border-indigo-500"
                        >
                          {allAvailableStatuses.map(st => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
