import React, { useState, useEffect } from 'react';
import api from '../services/api.ts';
import { 
  Ticket, 
  UserCheck, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  MessageSquare,
  Wrench,
  Loader2,
  X
} from 'lucide-react';

export default function Ticketing() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [technicians, setTechnicians] = useState<any[]>([]);

  // Resolution modal state
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ticket');
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTechnicians = async () => {
    // Seeded database has a technician with ID 3
    setTechnicians([
      { id: 3, name: 'Tech Support (Technician)', email: 'tech@cotokax.com' },
      { id: 2, name: 'IT Admin (Manager)', email: 'manager@cotokax.com' }
    ]);
  };

  useEffect(() => {
    fetchTickets();
    fetchTechnicians();
  }, []);

  const handleAssignToSelf = async (ticketId: number, techId: number) => {
    try {
      setUpdatingId(ticketId);
      await api.put(`/ticket/${ticketId}`, {
        status: 'InProgress',
        assignedToId: techId,
        resolutionNotes: ''
      });
      fetchTickets();
    } catch (err) {
      alert('Failed to assign ticket');
    } finally {
      setUpdatingId(null);
    }
  };

  const triggerResolveTriage = (ticket: any) => {
    setSelectedTicket(ticket);
    setResolutionNotes('');
    setShowResolveModal(true);
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !resolutionNotes) return;

    try {
      setUpdatingId(selectedTicket.id);
      await api.put(`/ticket/${selectedTicket.id}`, {
        status: 'Resolved',
        assignedToId: selectedTicket.assignedToId || 3, // Fallback to seeded tech ID
        resolutionNotes: resolutionNotes
      });
      setShowResolveModal(false);
      fetchTickets();
    } catch (err) {
      alert('Failed to resolve support incident');
    } finally {
      setUpdatingId(null);
      setSelectedTicket(null);
    }
  };

  const handleCloseTicket = async (ticketId: number) => {
    try {
      setUpdatingId(ticketId);
      await api.put(`/ticket/${ticketId}`, {
        status: 'Closed',
        assignedToId: null,
        resolutionNotes: ''
      });
      fetchTickets();
    } catch (err) {
      alert('Failed to close ticket');
    } finally {
      setUpdatingId(null);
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
    <div className="space-y-6 animate-slide-in">
      {/* Intro Box */}
      <div className="glass-panel p-6 rounded-2xl border-l-4 border-indigo-500 shadow-xl space-y-1">
        <h3 className="font-display text-lg font-bold text-slate-200 font-sans">Ecosystem Incident Helpdesk</h3>
        <p className="text-xs text-slate-400">Triage reported problems, allocate technicians, log hardware repairs, and close user tickets once fixed.</p>
      </div>

      {/* Ticket List Table */}
      <div className="glass-panel rounded-2xl overflow-x-auto shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/5 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <th className="px-6 py-4">Ticket</th>
              <th className="px-6 py-4">Description</th>
              <th className="px-6 py-4">Priority</th>
              <th className="px-6 py-4">Created By</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Assigned To</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm text-slate-200">
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-xs text-slate-500 italic">No tickets currently logged in Helpdesk.</td>
              </tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.01] transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-200">
                    <div className="flex items-center gap-2">
                      <Ticket size={14} className="text-indigo-400 shrink-0" />
                      <span>#{t.id}: {t.title}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="max-w-[200px] truncate text-xs text-slate-400" title={t.description}>
                      {t.description}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-0.5 text-[9px] font-black uppercase rounded ${
                      t.priority === 'Critical' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      t.priority === 'High' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                      t.priority === 'Medium' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                      'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-300">
                    {t.createdBy?.name || 'Workspace Employee'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${
                      t.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      t.status === 'Open' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                      t.status === 'InProgress' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-slate-500/10 text-slate-400 border-slate-500/20'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs">
                    {t.assignedTo ? (
                      <span className="font-semibold text-indigo-300">{t.assignedTo.username}</span>
                    ) : (
                      <span className="text-slate-500 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {t.status === 'Open' && (
                        <button
                          onClick={() => handleAssignToSelf(t.id, 3)} // Assign to tech seeded ID
                          className="px-2.5 py-1 text-[10px] font-bold text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-600 rounded border border-indigo-500/20 hover:border-transparent cursor-pointer"
                        >
                          Triage (Assign)
                        </button>
                      )}

                      {t.status === 'InProgress' && (
                        <button
                          onClick={() => triggerResolveTriage(t)}
                          className="px-2.5 py-1 text-[10px] font-bold text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-600 rounded border border-emerald-500/20 hover:border-transparent cursor-pointer"
                        >
                          Resolve
                        </button>
                      )}

                      {t.status === 'Resolved' && (
                        <button
                          onClick={() => handleCloseTicket(t.id)}
                          className="px-2.5 py-1 text-[10px] font-bold text-slate-300 hover:text-white bg-slate-500/10 hover:bg-slate-600 rounded border border-slate-500/20 hover:border-transparent cursor-pointer"
                        >
                          Close Ticket
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* RESOLUTION NOTE DIALOG */}
      {showResolveModal && selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel-glow border border-white/10 rounded-3xl p-6 shadow-2xl animate-slide-in relative">
            <button 
              onClick={() => setShowResolveModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>
            
            <h3 className="font-display text-lg font-bold mb-3 text-slate-200">
              Resolve Ticket #{selectedTicket.id}
            </h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Summarize the repairs performed to resolve *"{selectedTicket.title}"*. This log will link back to the user's assigned device history.
            </p>

            <form onSubmit={handleResolveSubmit} className="space-y-4 text-xs font-semibold text-slate-400">
              <div>
                <label className="block mb-2 uppercase tracking-wider">Resolution Notes</label>
                <textarea
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Replaced display panel. Ran hardware test sweeps, diagnostic pass successfully."
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg glass-input text-slate-200 text-xs font-medium resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/10 cursor-pointer"
                >
                  Resolve Triage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
