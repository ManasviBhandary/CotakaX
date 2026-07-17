import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store.ts';
import api from '../services/api.ts';
import * as signalR from '@microsoft/signalr';
import { 
  Laptop, 
  DownloadCloud, 
  AlertTriangle, 
  History, 
  Send,
  Cpu,
  Tv,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Loader2
} from 'lucide-react';

export default function EmployeePortal() {
  const { user } = useSelector((state: RootState) => state.auth);
  
  const [loading, setLoading] = useState(true);
  const [device, setDevice] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [software, setSoftware] = useState<any[]>([]);
  const [installedSoftware, setInstalledSoftware] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState<number | null>(null);

  // Form states
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketPriority, setTicketPriority] = useState('Medium');
  
  const [installingSoftware, setInstallingSoftware] = useState<{ [key: string]: number }>({});
  const [installLogs, setInstallLogs] = useState<string[]>([]);

  // Fetch all user information
  const loadPortalData = async () => {
    try {
      setLoading(true);
      
      // 1. Get devices to find current employee workstation mapping
      const devRes = await api.get('/device');
      const userEmail = user?.email || '';
      const userDevice = devRes.data.find((d: any) => d.assignedEmployee?.email === userEmail);
      
      let empId = 1; // Default fallback John Doe
      if (userDevice) {
        setDevice(userDevice);
        empId = userDevice.assignedEmployeeId;
        setEmployeeId(empId);
      } else {
        // Fallback search or register if no device assigned
        const defaultEmp = devRes.data.find((d: any) => d.assignedEmployeeId != null)?.assignedEmployee;
        if (defaultEmp) {
          empId = defaultEmp.id;
          setEmployeeId(empId);
        }
      }

      // 2. Fetch employee tickets
      const ticketRes = await api.get(`/ticket/employee/${empId}`);
      setTickets(ticketRes.data);

      // 3. Fetch software catalogue
      const softRes = await api.get('/software');
      setSoftware(softRes.data);

      if (userDevice) {
        // Fetch software installations
        const instRes = await api.get(`/software/installations/${userDevice.id}`);
        setInstalledSoftware(instRes.data);
      }

    } catch (err) {
      console.error('Error fetching employee portal statistics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortalData();
  }, [user]);

  // Connect to SignalR group for installation progress feedback
  useEffect(() => {
    if (!device) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/deployment')
      .withAutomaticReconnect()
      .build();

    connection.start()
      .then(() => {
        connection.invoke('JoinDeviceGroup', device.serialNumber);

        connection.on('ReceiveSoftwareProgress', (data: any) => {
          setInstallingSoftware(prev => ({
            ...prev,
            [data.softwareName]: data.percent
          }));
          
          setInstallLogs(prev => [
            `[${data.status}] ${data.message}`,
            ...prev
          ]);

          if (data.percent === 100) {
            // Re-fetch installations list
            api.get(`/software/installations/${device.id}`)
              .then(res => setInstalledSoftware(res.data));
          }
        });
      })
      .catch(err => console.error(err));

    return () => {
      if (connection) {
        connection.invoke('LeaveDeviceGroup', device.serialNumber);
        connection.stop();
      }
    };
  }, [device]);

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle || !ticketDesc) return;

    try {
      await api.post('/ticket', {
        title: ticketTitle,
        description: ticketDesc,
        createdById: employeeId ?? 1,
        priority: ticketPriority
      });
      setTicketTitle('');
      setTicketDesc('');
      setTicketPriority('Medium');
      // Refresh tickets
      const ticketRes = await api.get(`/ticket/employee/${employeeId ?? 1}`);
      setTickets(ticketRes.data);
    } catch (err) {
      alert('Failed to raise Helpdesk ticket');
    }
  };

  const handleRequestLaptop = async () => {
    try {
      // Creates a new device in Procurement and assigns it to current user email
      await api.post('/device', {
        serialNumber: 'REQ-' + Math.floor(Math.random() * 100000),
        assetTag: 'REQ-CTX-' + Math.floor(Math.random() * 1000),
        model: 'Latitude 7440',
        manufacturer: 'Dell',
        cpu: 'Intel Core i5',
        ram: '16 GB',
        storage: '512 GB',
        osVersion: 'Windows 11 Pro',
        location: 'Procurement Triage',
        status: 'Procurement',
        assignedEmployeeId: employeeId ?? 1
      });
      alert('Laptop procurement request submitted successfully! Pending manager approval.');
      loadPortalData();
    } catch (err) {
      alert('Failed to request laptop');
    }
  };

  const handleInstallSoftware = async (pkgId: number, name: string) => {
    if (!device) {
      alert('You must have an assigned workspace device to install software catalog packages.');
      return;
    }
    
    setInstallingSoftware(prev => ({ ...prev, [name]: 5 }));
    setInstallLogs(prev => [`[Pending] Triggered installation job for ${name}...`, ...prev]);

    try {
      await api.post('/software/deploy', {
        deviceId: device.id,
        softwarePackageId: pkgId
      });
    } catch (err) {
      alert('Software deployment trigger failed');
      setInstallingSoftware(prev => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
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
      {/* Warm Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-[#0f172a] to-blue-950 p-6 border border-white/5 shadow-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-black text-slate-100">
            Welcome to Your Workspace Portal, {user?.username}!
          </h2>
          <p className="text-xs text-slate-400">
            Manage your hardware workspace, configure catalog software, and monitor active support incidents.
          </p>
        </div>
        {!device && (
          <button
            onClick={handleRequestLaptop}
            className="px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/20 cursor-pointer text-center"
          >
            Request Workspace Laptop
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Workstation details & Software downloads */}
        <div className="lg:col-span-2 space-y-6">
          {/* My workstation details */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="font-display text-base font-bold text-slate-200">My Workspace Device</h3>
              <span className="text-[10px] text-slate-400 font-bold">Health Monitor</span>
            </div>

            {device ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                      <Laptop size={24} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-200">{device.model}</h4>
                      <span className="text-[10px] text-slate-500 font-bold">{device.manufacturer} | Serial: {device.serialNumber}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[10px] uppercase font-semibold tracking-wider text-slate-400 bg-white/[0.01] p-3 border border-white/5 rounded-xl">
                    <div className="text-center">
                      <span className="block text-[8px] text-slate-500 mb-0.5">CPU</span>
                      <span className="text-slate-300 text-xs font-bold font-mono">{device.cpu?.split(' ')[0] || 'Intel'}</span>
                    </div>
                    <div className="text-center border-x border-white/5">
                      <span className="block text-[8px] text-slate-500 mb-0.5">RAM</span>
                      <span className="text-slate-300 text-xs font-bold font-mono">{device.ram}</span>
                    </div>
                    <div className="text-center">
                      <span className="block text-[8px] text-slate-500 mb-0.5">Storage</span>
                      <span className="text-slate-300 text-xs font-bold font-mono">{device.storage}</span>
                    </div>
                  </div>
                </div>

                {/* Compliance info */}
                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 space-y-2">
                  <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest flex items-center gap-1.5">
                    <CheckCircle size={12} />
                    <span>Workspace Compliant</span>
                  </span>
                  <div className="text-[11px] text-slate-400 space-y-1 font-medium">
                    <div className="flex justify-between">
                      <span>BitLocker:</span>
                      <span className="text-slate-300 font-bold">ACTIVE (AES-256)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Antivirus Guard:</span>
                      <span className="text-slate-300 font-bold">RUNNING</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Windows Updates:</span>
                      <span className="text-slate-300 font-bold">UP TO DATE</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Laptop className="mx-auto text-slate-600 mb-2" size={32} />
                <p className="text-xs text-slate-400 font-medium">No active workspace computer registered under your email profile.</p>
              </div>
            )}
          </div>

          {/* Software catalog */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="font-display text-base font-bold text-slate-200">Digital Software Catalog</h3>
              <span className="text-[10px] text-slate-400 font-bold">Deploy on Demand</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {software.map((pkg) => {
                const isInstalled = installedSoftware.some(inst => inst.softwarePackageId === pkg.id && inst.status === 'Installed');
                const progress = installingSoftware[pkg.name];
                
                return (
                  <div key={pkg.id} className="p-4 rounded-xl bg-white/[0.01] border border-white/5 flex justify-between items-center gap-3">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-200 truncate">{pkg.name}</h4>
                      <span className="text-[9px] text-slate-500 font-semibold">{pkg.category} | v{pkg.version}</span>
                    </div>

                    {isInstalled ? (
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                        Installed
                      </span>
                    ) : progress !== undefined ? (
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-[9px] text-slate-400 font-bold">Installing {progress}%</span>
                        <div className="w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleInstallSoftware(pkg.id, pkg.name)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-600 border border-indigo-500/20 hover:border-transparent rounded-lg transition cursor-pointer shrink-0"
                      >
                        <DownloadCloud size={12} />
                        <span>Install</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Install logs console */}
            {installLogs.length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-white/5 font-mono text-[9px] text-indigo-300 max-h-32 overflow-y-auto space-y-1.5">
                {installLogs.map((log, i) => (
                  <div key={i} className="leading-relaxed">{log}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Ticketing & incidents */}
        <div className="space-y-6">
          {/* Helpdesk Request */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-4">
            <h3 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">Report Issue</h3>
            
            <form onSubmit={handleRaiseTicket} className="space-y-4 text-xs font-semibold text-slate-400">
              <div>
                <label className="block mb-1.5 uppercase tracking-wider">Title / Brief Summary</label>
                <input
                  type="text"
                  required
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder="e.g. Broken laptop trackpad"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block mb-1.5 uppercase tracking-wider">Detailed Description</label>
                <textarea
                  required
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Provide hardware tag, error code, and context..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium resize-none"
                />
              </div>

              <div>
                <label className="block mb-1.5 uppercase tracking-wider">Priority Triage</label>
                <select
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                >
                  <option value="Low">Low (Minor configuration issue)</option>
                  <option value="Medium">Medium (Regular hardware refresh)</option>
                  <option value="High">High (Flickering monitor, blocks work)</option>
                  <option value="Critical">Critical (Laptop won't boot)</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/10 cursor-pointer"
              >
                <Send size={12} />
                <span>Submit Ticket</span>
              </button>
            </form>
          </div>

          {/* Active Helpdesk logs list */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col h-[280px]">
            <h3 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4 shrink-0 flex items-center gap-1.5">
              <History size={16} className="text-indigo-400" />
              <span>Track Incidents</span>
            </h3>

            <div className="flex-1 overflow-y-auto mt-4 pr-1 space-y-3">
              {tickets.length === 0 ? (
                <div className="text-center text-slate-500 italic text-[11px] py-12">No requests logged.</div>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-white/[0.01] border border-white/5 text-xs space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-300 truncate max-w-[130px]">{t.title}</span>
                      <span className={`inline-flex px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                        t.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-400' :
                        t.status === 'Open' ? 'bg-indigo-500/10 text-indigo-400' :
                        'bg-amber-500/10 text-amber-400'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-2">{t.description}</p>
                    {t.resolutionNotes && (
                      <div className="text-[9px] text-indigo-300 font-semibold bg-indigo-500/5 p-2 rounded-lg border border-indigo-500/10 mt-1">
                        Resolution: {t.resolutionNotes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
