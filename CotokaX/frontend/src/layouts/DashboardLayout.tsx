import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/authSlice.ts';
import { RootState } from '../redux/store.ts';
import * as signalR from '@microsoft/signalr';
import { 
  LayoutDashboard, 
  Laptop, 
  GitBranch, 
  UserSquare2, 
  Compass, 
  DownloadCloud, 
  ShieldCheck, 
  Ticket, 
  BarChart3, 
  MessageSquareCode, 
  LogOut, 
  Bell, 
  Menu, 
  X, 
  User as UserIcon,
  Settings,
  CircleAlert
} from 'lucide-react';

interface SidebarItem {
  name: string;
  path: string;
  icon: React.ComponentType<any>;
  roles: string[];
}

const sidebarItems: SidebarItem[] = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Admin', 'IT Manager', 'Technician'] },
  { name: 'Device Inventory', path: '/inventory', icon: Laptop, roles: ['Admin', 'IT Manager', 'Technician'] },
  { name: 'Lifecycle Pipeline', path: '/lifecycle', icon: GitBranch, roles: ['Admin', 'IT Manager'] },
  { name: 'Employee Portal', path: '/employee-portal', icon: UserSquare2, roles: ['Employee', 'Admin', 'IT Manager'] },
  { name: 'Autopilot Simulator', path: '/autopilot', icon: Compass, roles: ['Admin', 'IT Manager'] },
  { name: 'Software Deployer', path: '/software', icon: DownloadCloud, roles: ['Admin', 'IT Manager', 'Technician'] },
  { name: 'Compliance Vault', path: '/compliance', icon: ShieldCheck, roles: ['Admin', 'IT Manager', 'Technician'] },
  { name: 'IT Helpdesk Queue', path: '/ticketing', icon: Ticket, roles: ['Admin', 'IT Manager', 'Technician'] },
  { name: 'Analytics Board', path: '/analytics', icon: BarChart3, roles: ['Admin', 'IT Manager'] },
  { name: 'AI Workspace Assistant', path: '/ai-assistant', icon: MessageSquareCode, roles: ['Admin', 'IT Manager', 'Technician', 'Employee'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // SignaR setup for real-time compliance/procurement alerts
  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/notification')
      .withAutomaticReconnect()
      .build();

    connection.start()
      .then(() => {
        console.log('Connected to Notification Hub via SignalR');
        
        connection.on('ReceiveAlert', (alert: any) => {
          setNotifications(prev => [
            { 
              id: Date.now(), 
              message: alert.message, 
              severity: alert.severity, 
              timestamp: new Date(alert.timestamp).toLocaleTimeString() 
            },
            ...prev
          ]);
        });
      })
      .catch(err => console.error('SignalR connection failed: ', err));

    return () => {
      connection.stop();
    };
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // Filter sidebar options based on role
  const userRole = user?.roleName ?? 'Employee';
  const visibleItems = sidebarItems.filter(item => item.roles.includes(userRole));

  return (
    <div className="flex h-screen overflow-hidden bg-[#080b11]">
      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col w-72 glass-panel transition-transform duration-300 transform border-r border-white/5 
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-auto`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-20 px-6 border-b border-white/5">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 shadow-lg shadow-indigo-500/30">
              <span className="font-display text-xl font-bold tracking-wider text-white">C</span>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold tracking-wider text-slate-100 glow-text-blue">CotokaX</span>
              <span className="text-[10px] text-indigo-400 font-semibold tracking-widest uppercase">Workspace DaaS</span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-white/5 lg:hidden">
            <X size={20} />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-4 mt-6 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 border border-white/10 text-indigo-400">
            <UserIcon size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-slate-200 truncate">{user?.username}</span>
            <span className="text-[10px] px-2 py-0.5 mt-0.5 font-bold tracking-wider uppercase text-indigo-300 rounded bg-indigo-500/10 border border-indigo-500/20 text-center w-max">
              {userRole}
            </span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium
                  ${active 
                    ? 'bg-gradient-to-r from-indigo-600/20 to-blue-600/10 border border-indigo-500/30 text-indigo-200 shadow-md shadow-indigo-500/5' 
                    : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200 border border-transparent'
                  }`}
              >
                <Icon size={18} className={active ? 'text-indigo-400' : 'text-slate-400'} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Logout */}
        <div className="p-4 border-t border-white/5">
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* NAVBAR */}
        <header className="h-20 border-b border-white/5 glass-panel flex items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)} 
              className="p-2 rounded-xl text-slate-400 hover:bg-white/5 lg:hidden border border-white/5"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-100">
              {visibleItems.find(item => item.path === location.pathname)?.name ?? 'Workspace'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Real-time Alerts Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-slate-300 hover:text-white hover:bg-white/5 transition-all duration-200"
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full ring-2 ring-[#0b0f19] animate-ping" />
                )}
              </button>

              {/* Notifications Panel */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 max-h-96 overflow-y-auto glass-panel-glow border border-white/10 rounded-2xl shadow-2xl z-50 py-2">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-white/5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Alerts</span>
                    <button 
                      onClick={() => setNotifications([])} 
                      className="text-[10px] text-indigo-400 hover:underline font-semibold"
                    >
                      Clear All
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs">
                      No recent notifications.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-3.5 hover:bg-white/[0.02] transition-colors flex gap-3">
                          <CircleAlert size={16} className={`shrink-0 mt-0.5 ${
                            n.severity === 'success' ? 'text-green-400' :
                            n.severity === 'error' ? 'text-red-400' : 'text-amber-400'
                          }`} />
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-slate-200 leading-normal">{n.message}</span>
                            <span className="text-[9px] text-slate-500 font-semibold">{n.timestamp}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-white/10" />

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs font-medium text-slate-400">System Online</span>
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/50" />
            </div>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-gradient-to-b from-[#080b11] to-[#0d1321]">
          {children}
        </main>
      </div>
    </div>
  );
}
