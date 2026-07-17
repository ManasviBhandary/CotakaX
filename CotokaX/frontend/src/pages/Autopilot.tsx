import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import * as signalR from '@microsoft/signalr';
import { 
  Compass, 
  Plus, 
  Terminal, 
  HelpCircle, 
  Play, 
  ShieldCheck, 
  Network, 
  CheckCircle, 
  Cpu, 
  Server,
  Loader2,
  X 
} from 'lucide-react';

export default function Autopilot() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [autopilotDevices, setAutopilotDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showOobeModal, setShowOobeModal] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);

  // Form states
  const [serial, setSerial] = useState('');
  const [model, setModel] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [selectedProfile, setSelectedProfile] = useState('');

  // OOBE Simulation states
  const [oobeProgress, setOobeProgress] = useState<any[]>([]);
  const [currentPercent, setCurrentPercent] = useState(0);
  const [currentPhase, setCurrentPhase] = useState('Initiating');
  const [simulating, setSimulating] = useState(false);

  const fetchAutopilotData = async () => {
    try {
      setLoading(true);
      const profRes = await api.get('/autopilot/profiles');
      setProfiles(profRes.data);

      const devRes = await api.get('/device');
      // Show devices that are in "Procurement" or "Configuration" status or have "REQ-AP" asset tags
      const autoDevs = devRes.data.filter((d: any) => 
        d.status === 'Procurement' || 
        d.status === 'Configuration' || 
        d.status === 'SoftwareInstallation' ||
        d.assetTag.startsWith('CTX-AP') || 
        d.assetTag.startsWith('REQ-CTX')
      );
      setAutopilotDevices(autoDevs);
      
      if (profRes.data.length > 0) {
        setSelectedProfile(profRes.data[0].name);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAutopilotData();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serial || !model || !manufacturer) return;

    try {
      await api.post('/autopilot/register', {
        serialNumber: serial,
        model,
        manufacturer,
        profileName: selectedProfile
      });
      setSerial('');
      setModel('');
      setManufacturer('');
      setShowRegisterModal(false);
      fetchAutopilotData();
    } catch (err: any) {
      alert(err.response?.data?.message ?? 'Failed to register Autopilot device');
    }
  };

  const startOobeSimulation = async (device: any) => {
    setSelectedDevice(device);
    setOobeProgress([]);
    setCurrentPercent(0);
    setCurrentPhase('Connecting');
    setShowOobeModal(true);
    setSimulating(true);

    // Join SignalR Deployment group for this serial
    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/deployment')
      .withAutomaticReconnect()
      .build();

    try {
      await connection.start();
      await connection.invoke('JoinDeviceGroup', device.serialNumber);

      connection.on('ReceiveProgress', (data: any) => {
        setCurrentPercent(data.percent);
        setCurrentPhase(data.phase);
        setOobeProgress(prev => [
          { phase: data.phase, message: data.message, percent: data.percent, time: new Date().toLocaleTimeString() },
          ...prev
        ]);

        if (data.percent === 100) {
          setSimulating(false);
          connection.invoke('LeaveDeviceGroup', device.serialNumber);
          connection.stop();
          fetchAutopilotData(); // refresh list to show "Ready to Use" status
        }
      });

      // Call API to trigger the simulation
      await api.post('/autopilot/provision', {
        deviceId: device.id,
        profileName: selectedProfile
      });

    } catch (err) {
      console.error(err);
      setSimulating(false);
      setOobeProgress(prev => [{ phase: 'Error', message: 'Failed to establish SignalR link.', percent: 0, time: '' }, ...prev]);
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Intro Box */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-indigo-500 shadow-xl">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-slate-200">Windows Autopilot Provisioning Registry</h3>
          <p className="text-xs text-slate-400">Pre-register enterprise device hashes, bind profile configs, and simulate zero-touch cloud setup flows.</p>
        </div>
        <button
          onClick={() => setShowRegisterModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/20 transition cursor-pointer self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>Register Device Signature</span>
        </button>
      </div>

      {/* Grid of Profiles & Registered Devices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Profiles catalogue list */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-4 h-max">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Active Autopilot Profiles
          </h4>
          
          <div className="space-y-4">
            {profiles.map((p, i) => (
              <div key={i} className="p-4 rounded-xl bg-white/[0.01] border border-white/5 space-y-2.5">
                <div className="flex justify-between items-center">
                  <h5 className="text-xs font-bold text-indigo-300">{p.name}</h5>
                  <span className="text-[9px] font-bold uppercase bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/20">
                    {p.provisioningMode}
                  </span>
                </div>
                <div className="space-y-1 text-[10px] text-slate-400">
                  <div className="flex justify-between">
                    <span>Azure AD Join:</span>
                    <span className="font-semibold text-slate-300">{p.aadJoin ? 'Enabled' : 'Disabled'}</span>
                  </div>
                  <div>
                    <span className="block mb-1">Pre-installed software:</span>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {p.coreApps?.map((app: string, idx: number) => (
                        <span key={idx} className="bg-slate-900 px-1.5 py-0.5 rounded text-[8px] text-slate-500 font-semibold border border-white/5">
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Registered device signatures */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl shadow-xl flex flex-col min-h-[400px]">
          <h4 className="font-display text-base font-bold text-slate-200 border-b border-white/5 pb-4">
            Device Enrollments Registry
          </h4>

          <div className="flex-1 overflow-y-auto mt-4 space-y-3">
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="animate-spin text-indigo-500" size={24} />
              </div>
            ) : autopilotDevices.length === 0 ? (
              <div className="text-center py-16 text-xs text-slate-500 font-semibold">
                No devices currently queued for Windows Autopilot. Add signature or request laptop.
              </div>
            ) : (
              autopilotDevices.map((d) => (
                <div key={d.id} className="p-4 rounded-xl bg-white/[0.01] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-200">{d.serialNumber}</span>
                      <span className={`inline-flex px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${
                        d.status === 'Procurement' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                        d.status === 'Ready to Use' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                        'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{d.manufacturer} {d.model}</p>
                    <p className="text-[10px] text-slate-500">Asset Tag Assigned: {d.assetTag}</p>
                  </div>

                  <button
                    onClick={() => startOobeSimulation(d)}
                    disabled={d.status === 'Ready to Use'}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-600 disabled:opacity-30 border border-indigo-500/20 hover:border-transparent rounded-lg transition cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Play size={12} />
                    <span>Launch Provisioning OOBE</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* REGISTER SIGNATURE MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative">
            <button 
              onClick={() => setShowRegisterModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>
            <h3 className="font-display text-lg font-bold mb-6 text-slate-200">Register Device Hardware Hash</h3>

            <form onSubmit={handleRegister} className="space-y-4 text-xs font-semibold text-slate-400">
              <div>
                <label className="block mb-2 uppercase tracking-wider">Device Manufacturer</label>
                <input
                  type="text"
                  required
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="e.g. Dell"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block mb-2 uppercase tracking-wider">Device Model</label>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Latitude 7440"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block mb-2 uppercase tracking-wider">Serial Number (Hardware Signature)</label>
                <input
                  type="text"
                  required
                  value={serial}
                  onChange={(e) => setSerial(e.target.value)}
                  placeholder="e.g. CNB-112233AA"
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block mb-2 uppercase tracking-wider">Assign Deployment Profile</label>
                <select
                  value={selectedProfile}
                  onChange={(e) => setSelectedProfile(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                >
                  {profiles.map((p, idx) => (
                    <option key={idx} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/10 cursor-pointer"
                >
                  Enroll Signature
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OOBE SIMULATION MODAL */}
      {showOobeModal && selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617] bg-opacity-95 overflow-y-auto">
          <div className="w-full max-w-3xl flex flex-col justify-center min-h-[80vh] px-6 py-12">
            
            {/* OOBE Header */}
            <div className="text-center space-y-3 mb-10 max-w-xl mx-auto">
              <Compass className="mx-auto text-indigo-400 animate-pulse" size={44} />
              <h3 className="font-display text-2xl font-black tracking-tight text-slate-100">
                Setting up device workspace...
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Please wait while we connect {selectedDevice.manufacturer} {selectedDevice.model} to the CotokaX cloud tenant workspace.
              </p>
            </div>

            {/* OOBE Progress Bar */}
            <div className="space-y-3 max-w-md mx-auto w-full">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-indigo-300">
                <span>{currentPhase}</span>
                <span>{currentPercent}%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-300 shadow-lg shadow-indigo-500/30" 
                  style={{ width: `${currentPercent}%` }}
                />
              </div>
            </div>

            {/* Simulator Console Logs */}
            <div className="mt-8 max-w-lg mx-auto w-full bg-black/80 rounded-2xl border border-white/5 shadow-2xl p-4 font-mono text-[10px] text-slate-400 h-64 overflow-y-auto space-y-2 flex flex-col-reverse justify-end">
              {oobeProgress.map((p, idx) => (
                <div key={idx} className="flex gap-3 leading-relaxed py-0.5 border-b border-white/[0.02]">
                  <span className="text-indigo-400 shrink-0">[{p.time}]</span>
                  <span className="text-slate-300 font-bold shrink-0">[{p.phase}]</span>
                  <span className="text-slate-400">{p.message}</span>
                </div>
              ))}
              
              {oobeProgress.length === 0 && (
                <div className="text-slate-600 text-center py-20 italic">Initiating cloud handshake...</div>
              )}
            </div>

            {/* Actions */}
            {!simulating && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={() => setShowOobeModal(false)}
                  className="flex items-center gap-2 px-6 py-3 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/20 cursor-pointer"
                >
                  <CheckCircle size={14} />
                  <span>Setup Complete - Exit Simulator</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
