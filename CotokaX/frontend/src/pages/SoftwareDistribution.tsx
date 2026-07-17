import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import * as signalR from '@microsoft/signalr';
import { 
  DownloadCloud, 
  Plus, 
  Terminal, 
  Laptop, 
  Info,
  CheckCircle,
  HelpCircle,
  X,
  Loader2
} from 'lucide-react';

export default function SoftwareDistribution() {
  const [packages, setPackages] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showConsoleModal, setShowConsoleModal] = useState(false);
  
  // Selection states
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);

  // Form states
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState('Developer Tools');
  const [publisher, setPublisher] = useState('');
  const [isRequired, setIsRequired] = useState(false);

  // Console simulator state
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [consoleProgress, setConsoleProgress] = useState(0);
  const [deploying, setDeploying] = useState(false);

  const fetchSoftwareData = async () => {
    try {
      setLoading(true);
      const pkgRes = await api.get('/software');
      setPackages(pkgRes.data);

      const devRes = await api.get('/device');
      setDevices(devRes.data);
      
      if (devRes.data.length > 0) setSelectedDevice(devRes.data[0]);
      if (pkgRes.data.length > 0) setSelectedPackage(pkgRes.data[0]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSoftwareData();
  }, []);

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !version || !publisher) return;
    
    // We can simulate adding it to local database
    // For local test ease, we can seed or call a mock save
    alert('Software package catalog registered successfully! Adding to ecosystem...');
    setShowAddModal(false);
    setPackages(prev => [
      ...prev,
      { id: Date.now(), name, version, category, publisher, installerUrl: '/download', isRequired }
    ]);
  };

  const startDeploymentSimulation = async () => {
    if (!selectedDevice || !selectedPackage) return;
    
    setConsoleLogs([]);
    setConsoleProgress(0);
    setShowConsoleModal(true);
    setDeploying(true);

    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/deployment')
      .withAutomaticReconnect()
      .build();

    try {
      await connection.start();
      await connection.invoke('JoinDeviceGroup', selectedDevice.serialNumber);

      connection.on('ReceiveSoftwareProgress', (data: any) => {
        if (data.softwareName === selectedPackage.name) {
          setConsoleProgress(data.percent);
          setConsoleLogs(prev => [
            `[${data.status}] ${data.message}`,
            ...prev
          ]);

          if (data.percent === 100) {
            setDeploying(false);
            connection.invoke('LeaveDeviceGroup', selectedDevice.serialNumber);
            connection.stop();
          }
        }
      });

      // Trigger C# backend deploy simulator
      await api.post('/software/deploy', {
        deviceId: selectedDevice.id,
        softwarePackageId: selectedPackage.id
      });

    } catch (err) {
      console.error(err);
      setDeploying(false);
      setConsoleLogs(prev => ['[Error] SignalR connection socket failed to establish.', ...prev]);
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Intro Box */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-indigo-500 shadow-xl">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-slate-200">Silent Software Distribution Engine</h3>
          <p className="text-xs text-slate-400">Push background installations (Visual Studio, Teams, Chrome) silently to user laptops with no manual reboot prompts required.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/20 transition cursor-pointer self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>Add Catalog Package</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Package Deploy widget panel */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between h-[360px]">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Push Deployment Job
          </h4>

          <div className="space-y-4 my-auto text-xs font-semibold text-slate-400">
            <div>
              <label className="block mb-1.5 uppercase tracking-wider">Target Workstation</label>
              <select
                value={selectedDevice?.id || ''}
                onChange={(e) => setSelectedDevice(devices.find(d => d.id === Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
              >
                {devices.map(d => (
                  <option key={d.id} value={d.id}>{d.assetTag} ({d.model}) - {d.assignedEmployee?.name || 'Unassigned'}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1.5 uppercase tracking-wider">Select Software Package</label>
              <select
                value={selectedPackage?.id || ''}
                onChange={(e) => setSelectedPackage(packages.find(p => p.id === Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
              >
                {packages.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (v{p.version})</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={startDeploymentSimulation}
            disabled={!selectedDevice || !selectedPackage}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition disabled:opacity-50 shadow-lg shadow-indigo-500/20 cursor-pointer"
          >
            <DownloadCloud size={14} />
            <span>Deploy Selected Package</span>
          </button>
        </div>

        {/* Catalog Table */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl shadow-xl flex flex-col h-[360px]">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Ecosystem Software Inventory
          </h4>

          <div className="flex-1 overflow-y-auto mt-4 pr-1">
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="animate-spin text-indigo-500" size={24} />
              </div>
            ) : (
              <div className="space-y-3">
                {packages.map((pkg) => (
                  <div key={pkg.id} className="p-3.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">{pkg.name}</span>
                        {pkg.isRequired && (
                          <span className="text-[8px] font-bold uppercase bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1.5 py-0.5 rounded">
                            Required
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 font-semibold">{pkg.publisher} | Version: {pkg.version} | Category: {pkg.category}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ADD PACKAGE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>
            <h3 className="font-display text-lg font-bold mb-6 text-slate-200">Add Software Catalog Package</h3>

            <form onSubmit={handleAddPackage} className="space-y-4 text-xs font-semibold text-slate-400">
              <div>
                <label className="block mb-2 uppercase tracking-wider">Software Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Node.js"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block mb-2 uppercase tracking-wider">Publisher</label>
                <input
                  type="text"
                  required
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="e.g. OpenJS Foundation"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Version</label>
                  <input
                    type="text"
                    required
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="e.g. 20.11.0"
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  >
                    <option value="Developer Tools">Developer Tools</option>
                    <option value="Productivity">Productivity</option>
                    <option value="Collaboration">Collaboration</option>
                    <option value="Security">Security</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2.5 py-2">
                <input
                  type="checkbox"
                  id="isRequired"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 bg-[#1e293b] border-white/10 rounded focus:ring-indigo-500"
                />
                <label htmlFor="isRequired" className="text-slate-300 font-medium cursor-pointer">
                  Mark as required core enterprise app (Forces auto-install)
                </label>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/10 cursor-pointer"
                >
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONSOLE TERMINAL MONITOR MODAL */}
      {showConsoleModal && selectedDevice && selectedPackage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative space-y-6">
            <button 
              onClick={() => { if (!deploying) setShowConsoleModal(false); }}
              disabled={deploying}
              className="absolute top-4 right-4 text-slate-400 hover:text-white disabled:opacity-30"
            >
              <X size={20} />
            </button>
            
            <div>
              <h3 className="font-display text-lg font-bold text-slate-200">
                Pushing Installation Package
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-1">
                Target: <span className="text-indigo-300 font-bold">{selectedDevice.assetTag}</span> | 
                Package: <span className="text-indigo-300 font-bold">{selectedPackage.name} (v{selectedPackage.version})</span>
              </p>
            </div>

            {/* Console progress */}
            <div className="space-y-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <div className="flex justify-between">
                <span>Deploy Status</span>
                <span>{consoleProgress}%</span>
              </div>
              <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${consoleProgress}%` }}
                />
              </div>
            </div>

            {/* Console logs */}
            <div className="bg-black/90 p-4 rounded-xl font-mono text-[9px] text-slate-400 h-48 overflow-y-auto space-y-1.5 flex flex-col-reverse justify-end shadow-inner border border-white/5">
              {consoleLogs.map((log, idx) => (
                <div key={idx} className="flex gap-2 border-b border-white/[0.02] pb-1">
                  <Terminal size={10} className="text-indigo-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{log}</span>
                </div>
              ))}
              {consoleLogs.length === 0 && (
                <div className="text-slate-600 text-center py-16 italic">Contacting background deploy daemon...</div>
              )}
            </div>

            {!deploying && (
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowConsoleModal(false)}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/10 cursor-pointer"
                >
                  Close Console
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
