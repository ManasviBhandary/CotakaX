import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  Plus, 
  Search, 
  Download, 
  Upload, 
  QrCode, 
  History, 
  Settings2,
  Trash2,
  X,
  UserCheck,
  UserX,
  Cpu,
  Tv,
  CheckCircle,
  RefreshCw,
  Loader2,
  Laptop
} from 'lucide-react';

export default function Inventory() {
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [assigneeId, setAssigneeId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [returnNotes, setReturnNotes] = useState('');

  // Form states for adding device
  const [newDevice, setNewDevice] = useState({
    serialNumber: '',
    assetTag: '',
    model: '',
    manufacturer: '',
    cpu: 'Intel Core i5',
    ram: '16 GB',
    storage: '512 GB SSD',
    osVersion: 'Windows 11 Enterprise (23H2)',
    location: 'HQ - Austin',
    status: 'Inventory'
  });

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await api.get('/device', {
        params: {
          search,
          status: statusFilter || undefined,
          location: locationFilter || undefined
        }
      });
      setDevices(res.data);
      setError('');
    } catch (err) {
      setError('Failed to fetch devices');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      // Seed details have john, alice, bob, charlie
      // Let's call our analytics endpoints or pull employees
      // We can also just fetch them from a small controller or build mock dropdown
      setEmployees([
        { id: 1, name: 'John Doe (IT)', email: 'john.doe@cotokax.com' },
        { id: 2, name: 'Alice Smith (Engineering)', email: 'alice.smith@cotokax.com' },
        { id: 3, name: 'Bob Johnson (HR)', email: 'bob.johnson@cotokax.com' },
        { id: 4, name: 'Charlie Brown (Sales)', email: 'charlie.brown@cotokax.com' }
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDevices();
    fetchEmployees();
  }, [search, statusFilter, locationFilter]);

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/device', newDevice);
      setShowAddModal(false);
      fetchDevices();
      setNewDevice({
        serialNumber: '',
        assetTag: '',
        model: '',
        manufacturer: '',
        cpu: 'Intel Core i5',
        ram: '16 GB',
        storage: '512 GB SSD',
        osVersion: 'Windows 11 Enterprise (23H2)',
        location: 'HQ - Austin',
        status: 'Inventory'
      });
    } catch (err: any) {
      alert(err.response?.data?.message ?? 'Failed to create device');
    }
  };

  const handleOpenDetails = async (id: number) => {
    try {
      const res = await api.get(`/device/${id}`);
      setSelectedDevice(res.data);
      setShowDetailsModal(true);
    } catch (err) {
      alert('Failed to get device details');
    }
  };

  const handleAssign = async () => {
    if (!assigneeId) return;
    try {
      await api.post('/device/assign', {
        deviceId: selectedDevice.device.id,
        employeeId: Number(assigneeId),
        notes: assignNotes
      });
      setAssigneeId('');
      setAssignNotes('');
      // Refresh current details
      handleOpenDetails(selectedDevice.device.id);
      fetchDevices();
    } catch (err) {
      alert('Failed to assign device');
    }
  };

  const handleReturn = async () => {
    try {
      await api.post(`/device/return/${selectedDevice.device.id}?notes=${returnNotes}`);
      setReturnNotes('');
      // Refresh current details
      handleOpenDetails(selectedDevice.device.id);
      fetchDevices();
    } catch (err) {
      alert('Failed to return device');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this device?')) return;
    try {
      await api.delete(`/device/${id}`);
      setShowDetailsModal(false);
      fetchDevices();
    } catch (err) {
      alert('Failed to delete device');
    }
  };

  const handleCsvExport = () => {
    window.open('/api/device/export/csv', '_blank');
  };

  const triggerBulkUpload = async () => {
    const mockData = [
      {
        serialNumber: 'BULK-8877G',
        assetTag: 'CTX-BLK-009',
        model: 'Latitude 5440',
        manufacturer: 'Dell',
        cpu: 'Intel Core i5-1335U',
        ram: '16 GB',
        storage: '512 GB',
        osVersion: 'Windows 11 Pro',
        location: 'Remote - Chicago',
        status: 'Inventory'
      },
      {
        serialNumber: 'BULK-2244P',
        assetTag: 'CTX-BLK-010',
        model: 'MacBook Air 13',
        manufacturer: 'Apple',
        cpu: 'Apple M2',
        ram: '8 GB',
        storage: '256 GB',
        osVersion: 'macOS Sonoma',
        location: 'Remote - New York',
        status: 'Inventory'
      }
    ];

    try {
      await api.post('/device/bulk-upload', mockData);
      alert('Bulk import of 2 devices completed successfully!');
      fetchDevices();
    } catch (err) {
      alert('Bulk import failed');
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header and Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by serial number, asset tag, model..."
            className="w-full pl-10 pr-4 py-3 rounded-xl text-sm glass-input font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={triggerBulkUpload}
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-300 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Upload size={14} />
            <span>Bulk Upload</span>
          </button>
          
          <button 
            onClick={handleCsvExport}
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-300 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-white rounded-xl bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20 cursor-pointer"
          >
            <Plus size={14} />
            <span>Add Device</span>
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <Settings2 size={16} className="text-slate-400" />
          <span className="text-xs font-semibold text-slate-400">Filters:</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1e293b] border border-white/5 text-slate-300 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Procurement">Procurement</option>
          <option value="Inventory">Inventory</option>
          <option value="Configuration">Configuration</option>
          <option value="SoftwareInstallation">SoftwareInstallation</option>
          <option value="Ready to Use">Ready to Use</option>
          <option value="Repair">Repair</option>
          <option value="Retired">Retired</option>
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1e293b] border border-white/5 text-slate-300 focus:outline-none"
        >
          <option value="">All Locations</option>
          <option value="HQ - Austin">HQ - Austin</option>
          <option value="IT Storage Rm 2">IT Storage Rm 2</option>
          <option value="Remote - Seattle">Remote - Seattle</option>
        </select>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="flex h-48 w-full items-center justify-center">
          <Loader2 className="animate-spin text-indigo-500" size={32} />
        </div>
      ) : devices.length === 0 ? (
        <div className="text-center py-20 glass-panel rounded-2xl">
          <Laptop className="mx-auto text-slate-600 mb-3" size={40} />
          <p className="text-slate-400 text-sm font-medium">No workspace devices found matches your query.</p>
        </div>
      ) : (
        <div className="overflow-x-auto glass-panel rounded-2xl shadow-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4">Asset Tag</th>
                <th className="px-6 py-4">Serial Number</th>
                <th className="px-6 py-4">Manufacturer & Model</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Assignee</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm text-slate-200">
              {devices.map((d) => (
                <tr key={d.id} className="hover:bg-white/[0.01] transition-colors">
                  <td className="px-6 py-4 font-bold text-indigo-300">{d.assetTag}</td>
                  <td className="px-6 py-4 font-mono text-xs">{d.serialNumber}</td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-200">{d.model}</div>
                    <div className="text-[11px] text-slate-500">{d.manufacturer}</div>
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-400">{d.location}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${
                      d.status === 'Ready to Use' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      d.status === 'Inventory' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                      d.status === 'Repair' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                      d.status === 'Retired' ? 'bg-slate-500/10 text-slate-400 border-slate-500/20' :
                      'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {d.assignedEmployee ? (
                      <span className="text-slate-300 font-medium">{d.assignedEmployee.name}</span>
                    ) : (
                      <span className="text-slate-500 text-xs font-medium italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleOpenDetails(d.id)}
                      className="px-3 py-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg border border-transparent hover:border-indigo-500/20 transition-all cursor-pointer"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>
            <h3 className="font-display text-xl font-bold mb-6 text-slate-200">Register New Hardware Node</h3>
            
            <form onSubmit={handleAddDevice} className="space-y-4 text-xs font-semibold text-slate-400">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Asset Tag</label>
                  <input
                    type="text"
                    required
                    value={newDevice.assetTag}
                    onChange={(e) => setNewDevice({...newDevice, assetTag: e.target.value})}
                    placeholder="CTX-DEV-100"
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Serial Number</label>
                  <input
                    type="text"
                    required
                    value={newDevice.serialNumber}
                    onChange={(e) => setNewDevice({...newDevice, serialNumber: e.target.value})}
                    placeholder="DEL-XYZ789"
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Manufacturer</label>
                  <input
                    type="text"
                    required
                    value={newDevice.manufacturer}
                    onChange={(e) => setNewDevice({...newDevice, manufacturer: e.target.value})}
                    placeholder="Dell"
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Model</label>
                  <input
                    type="text"
                    required
                    value={newDevice.model}
                    onChange={(e) => setNewDevice({...newDevice, model: e.target.value})}
                    placeholder="Latitude 7440"
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-[10px]">
                <div>
                  <label className="block mb-1.5 uppercase tracking-wider">CPU</label>
                  <input
                    type="text"
                    value={newDevice.cpu}
                    onChange={(e) => setNewDevice({...newDevice, cpu: e.target.value})}
                    className="w-full px-2 py-1.5 rounded-lg glass-input text-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 uppercase tracking-wider">RAM</label>
                  <input
                    type="text"
                    value={newDevice.ram}
                    onChange={(e) => setNewDevice({...newDevice, ram: e.target.value})}
                    className="w-full px-2 py-1.5 rounded-lg glass-input text-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 uppercase tracking-wider">Storage</label>
                  <input
                    type="text"
                    value={newDevice.storage}
                    onChange={(e) => setNewDevice({...newDevice, storage: e.target.value})}
                    className="w-full px-2 py-1.5 rounded-lg glass-input text-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Location</label>
                  <input
                    type="text"
                    value={newDevice.location}
                    onChange={(e) => setNewDevice({...newDevice, location: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-2 uppercase tracking-wider">Status</label>
                  <select
                    value={newDevice.status}
                    onChange={(e) => setNewDevice({...newDevice, status: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                  >
                    <option value="Procurement">Procurement</option>
                    <option value="Inventory">Inventory</option>
                    <option value="Repair">Repair</option>
                  </select>
                </div>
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
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILS & MANAGE MODAL */}
      {showDetailsModal && selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative flex flex-col md:flex-row gap-6 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={() => setShowDetailsModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>

            {/* Left side: specs & QR */}
            <div className="flex-1 space-y-6">
              <div>
                <span className="text-[10px] px-2 py-0.5 font-bold tracking-wider uppercase text-indigo-300 rounded bg-indigo-500/10 border border-indigo-500/20">
                  {selectedDevice.device.status}
                </span>
                <h3 className="font-display text-2xl font-black text-slate-200 mt-2">{selectedDevice.device.model}</h3>
                <span className="text-xs text-slate-400 font-medium">Tag: {selectedDevice.device.assetTag} | Serial: {selectedDevice.device.serialNumber}</span>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.01] border border-white/5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Cpu size={14} className="text-indigo-400" />
                  <span>Hardware Specifications</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="block text-[10px] text-slate-500 font-semibold uppercase">CPU</span>
                    <span className="text-slate-300 font-medium">{selectedDevice.device.cpu || 'Intel Core i7'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 font-semibold uppercase">RAM</span>
                    <span className="text-slate-300 font-medium">{selectedDevice.device.ram || '16 GB'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 font-semibold uppercase">Storage</span>
                    <span className="text-slate-300 font-medium">{selectedDevice.device.storage || '512 GB SSD'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 font-semibold uppercase">OS Version</span>
                    <span className="text-slate-300 font-medium">{selectedDevice.device.osVersion}</span>
                  </div>
                </div>
              </div>

              {/* QR and Barcode Mock Renderer */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.01] border border-white/5">
                <div className="p-2 rounded-xl bg-white border border-slate-200">
                  {/* Mock QR SVG */}
                  <svg className="w-16 h-16 text-slate-900" viewBox="0 0 100 100">
                    <rect width="100" height="100" fill="white" />
                    <rect x="10" y="10" width="30" height="30" fill="black" />
                    <rect x="15" y="15" width="20" height="20" fill="white" />
                    <rect x="18" y="18" width="14" height="14" fill="black" />
                    <rect x="60" y="10" width="30" height="30" fill="black" />
                    <rect x="65" y="15" width="20" height="20" fill="white" />
                    <rect x="68" y="18" width="14" height="14" fill="black" />
                    <rect x="10" y="60" width="30" height="30" fill="black" />
                    <rect x="15" y="65" width="20" height="20" fill="white" />
                    <rect x="18" y="68" width="14" height="14" fill="black" />
                    <rect x="70" y="70" width="15" height="15" fill="black" />
                    <rect x="55" y="55" width="10" height="10" fill="black" />
                    <rect x="78" y="52" width="12" height="12" fill="black" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <QrCode size={14} className="text-indigo-400" />
                    <span>Asset Tag QR Code</span>
                  </span>
                  <p className="text-[10px] text-slate-500 leading-normal max-w-[200px]">Scan this QR tag to load mobile maintenance history logs or triage records.</p>
                </div>
              </div>

              {/* Delete button */}
              <button 
                onClick={() => handleDelete(selectedDevice.device.id)}
                className="flex items-center gap-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-4 py-2 rounded-xl transition border border-transparent hover:border-rose-500/20"
              >
                <Trash2 size={14} />
                <span>Delete Asset Records</span>
              </button>
            </div>

            {/* Right side: allocation controls & assignment logs */}
            <div className="flex-1 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/5 pt-6 md:pt-0 md:pl-6 space-y-6">
              {/* Assign/Return Area */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Assignment Management</h4>
                
                {selectedDevice.device.assignedEmployee ? (
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle size={14} />
                        <span>Currently Assigned</span>
                      </span>
                      <span className="text-slate-400 font-bold">{selectedDevice.device.assignedEmployee.name}</span>
                    </div>
                    
                    <div>
                      <label className="block text-[10px] text-slate-500 font-semibold uppercase mb-1">Return Notes</label>
                      <input 
                        type="text" 
                        value={returnNotes} 
                        onChange={(e) => setReturnNotes(e.target.value)} 
                        placeholder="e.g. Returned in good condition, logic board checks clear"
                        className="w-full px-3 py-2 rounded-lg glass-input text-xs font-medium"
                      />
                    </div>
                    
                    <button 
                      onClick={handleReturn}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition shadow-lg shadow-rose-500/10 cursor-pointer"
                    >
                      <UserX size={14} />
                      <span>Return to Inventory</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-900/40 border border-white/5 text-xs space-y-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="text-indigo-400" size={14} />
                      <span className="font-semibold text-slate-300">Assign to Employee</span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] text-slate-500 font-semibold uppercase mb-1">Select Employee</label>
                        <select
                          value={assigneeId}
                          onChange={(e) => setAssigneeId(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                        >
                          <option value="">Choose employee...</option>
                          {employees.map(e => (
                            <option key={e.id} value={e.id}>{e.name} ({e.email})</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-500 font-semibold uppercase mb-1">Assignment Notes</label>
                        <input
                          type="text"
                          value={assignNotes}
                          onChange={(e) => setAssignNotes(e.target.value)}
                          placeholder="e.g. Standard hardware refresh for Developer Workspace"
                          className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium"
                        />
                      </div>

                      <button
                        onClick={handleAssign}
                        disabled={!assigneeId}
                        className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition disabled:opacity-50 shadow-lg shadow-indigo-500/10 cursor-pointer"
                      >
                        <UserCheck size={14} />
                        <span>Allocate Asset</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Assignment logs history */}
              <div className="flex-1 mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
                  <History size={14} className="text-indigo-400" />
                  <span>Allocation History</span>
                </h4>
                <div className="max-h-48 overflow-y-auto space-y-2 text-xs">
                  {selectedDevice.assignmentHistory?.length === 0 ? (
                    <div className="text-slate-500 italic text-[11px] py-4 text-center">No assignments recorded.</div>
                  ) : (
                    selectedDevice.assignmentHistory?.map((hist: any) => (
                      <div key={hist.id} className="p-3 rounded-lg bg-white/[0.01] border border-white/5 space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-300">{hist.employee?.name}</span>
                          <span className="text-[10px] text-slate-500">{new Date(hist.assignedDate).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[10px] text-slate-400">{hist.notes ?? 'Standard deployment.'}</p>
                        {hist.returnedDate && (
                          <span className="block text-[9px] text-slate-500 font-medium">
                            Returned: {new Date(hist.returnedDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
