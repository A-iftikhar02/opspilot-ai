'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  BarChart3, 
  Ticket, 
  Activity, 
  AlertCircle, 
  LogOut, 
  Search, 
  Filter, 
  ChevronRight,
  RefreshCw,
  Eye
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDashboardSummary, getTickets, getAutomationLogs } from '@/lib/api';
import { DashboardSummary, Ticket as TicketType, AutomationLog } from '@/lib/types';

export default function DashboardPage() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters
  const [ticketStatus, setTicketStatus] = useState<string>('');
  const [ticketPriority, setTicketPriority] = useState<string>('');
  const [logStatus, setLogStatus] = useState<string>('');


  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [sumData, ticketData, logData] = await Promise.all([
        getDashboardSummary(),
        getTickets(ticketStatus || undefined, ticketPriority || undefined),
        getAutomationLogs(logStatus || undefined)
      ]);
      setSummary(sumData);
      setTickets(ticketData);
      setLogs(logData);
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role?.toUpperCase() === 'ADMIN') {
      fetchData();
      
      // Dynamic updates: Poll every 30 seconds
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    }
  }, [user, ticketStatus, ticketPriority, logStatus]);

  if (authLoading || !user || user.role?.toUpperCase() !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-bold animate-pulse">Initializing Control Plane...</p>
        </div>
      </div>
    );
  }

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'Healthy': return 'bg-emerald-500 shadow-emerald-500/20';
      case 'Warning': return 'bg-amber-500 shadow-amber-500/20';
      case 'Critical': return 'bg-rose-500 shadow-rose-500/20';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans selection:bg-indigo-100 antialiased">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-30 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                OpsPilot <span className="font-light text-slate-400">/</span> <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Control Plane</span>
              </h1>
              {summary && (
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-wider shadow-lg ${getHealthColor(summary.health_status)} transition-all duration-500`}>
                  <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {summary.health_status}
                </div>
              )}
            </div>
            {summary && (
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                Last updated: <span className="text-slate-600">{new Date(summary.last_updated).toLocaleString()}</span>
              </p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchData}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Sync</span>
          </button>
          <div className="h-8 w-px bg-slate-200 mx-1" />
          <div className="flex items-center gap-3 bg-white px-4 py-1.5 rounded-xl border border-slate-200 shadow-sm">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-[11px] font-black text-white shadow-md shadow-indigo-200">
              {user.name?.[0] || 'A'}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800">{user.name}</span>
              <span className="text-[9px] font-black text-indigo-500 uppercase tracking-tighter leading-tight">Administrator</span>
            </div>
          </div>
          <button
            onClick={logout}
            title="Logout"
            className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-all ml-1"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-grow p-8 max-w-[1600px] mx-auto w-full space-y-8 lg:space-y-12">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <SummaryCard 
            title="Total Support Tickets" 
            value={summary?.total_tickets || 0} 
            icon={<Ticket className="w-5 h-5 text-indigo-600" />} 
            subtitle="Historical Volume"
            color="indigo"
          />
          <SummaryCard 
            title="Active Open Tickets" 
            value={summary?.open_tickets || 0} 
            icon={<Activity className="w-5 h-5 text-amber-600" />} 
            subtitle="Requires Response"
            color="amber"
          />
          <SummaryCard 
            title="High Priority Alerts" 
            value={summary?.high_priority_alerts || 0} 
            icon={<AlertCircle className="w-5 h-5 text-rose-600" />} 
            subtitle="Immediate Action"
            color="rose"
          />
          <SummaryCard 
            title="Automation Failures" 
            value={summary?.automation_failures || 0} 
            icon={<RefreshCw className="w-5 h-5 text-slate-600" />} 
            subtitle="System Retries"
            color="slate"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 lg:gap-10">
          {/* Recent Tickets */}
          <section className="bg-white border border-slate-200/60 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden flex flex-col h-[650px] transition-all hover:shadow-[0_8px_40px_rgb(0,0,0,0.04)]">
             <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-white">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center shadow-sm">
                      <Ticket className="w-6 h-6 text-indigo-600" />
                   </div>
                   <div>
                      <h3 className="text-xl font-bold text-slate-900 tracking-tight">Recent Incidents</h3>
                      <p className="text-xs font-medium text-slate-400">Real-time support workflow</p>
                   </div>
                </div>
                <div className="flex items-center gap-3">
                   <select 
                     value={ticketStatus} 
                     onChange={(e) => setTicketStatus(e.target.value)}
                     className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 px-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer hover:bg-white"
                   >
                     <option value="">All Status</option>
                     <option value="OPEN">Open</option>
                     <option value="CLOSED">Closed</option>
                   </select>
                   <select 
                     value={ticketPriority} 
                     onChange={(e) => setTicketPriority(e.target.value)}
                     className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 px-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer hover:bg-white"
                   >
                     <option value="">All Priority</option>
                     <option value="HIGH">High</option>
                     <option value="MEDIUM">Medium</option>
                     <option value="LOW">Low</option>
                   </select>
                </div>
             </div>

             <div className="flex-grow overflow-auto scrollbar-hide">
                <table className="w-full text-left border-collapse">
                   <thead className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-10">
                      <tr>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Identifier</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Query Summary</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Status</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Priority</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {tickets.length > 0 ? tickets.map((ticket) => (
                         <tr key={ticket.id} className="hover:bg-slate-50/50 transition-all duration-300 group">
                            <td className="px-8 py-6">
                              <span className="text-[11px] font-black text-slate-400 group-hover:text-indigo-400 transition-colors">#{ticket.id}</span>
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex flex-col gap-1">
                                 <p className="text-sm font-bold text-slate-700 leading-snug">{ticket.user_query}</p>
                                 <div className="flex items-center gap-2">
                                   <span className="bg-slate-100 text-[10px] font-bold text-slate-500 px-1.5 py-0.5 rounded-md">
                                     {ticket.user_email}
                                   </span>
                                   <span className="text-[10px] font-medium text-slate-300">•</span>
                                   <span className="text-[10px] font-medium text-slate-400">{new Date(ticket.created_at).toLocaleString()}</span>
                                 </div>
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex justify-center">
                                 <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                                   ticket.status === 'OPEN' ? 'bg-amber-50 text-amber-600 border border-amber-100/50 shadow-sm shadow-amber-500/5' : 'bg-slate-50 text-slate-400 border border-slate-100/50'
                                 }`}>
                                   <div className={`w-1 h-1 rounded-full ${ticket.status === 'OPEN' ? 'bg-amber-500 animate-pulse' : 'bg-slate-300'}`} />
                                   {ticket.status}
                                 </span>
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex justify-center">
                                 <PriorityBadge priority={ticket.priority} />
                               </div>
                            </td>
                         </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-8 py-20 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 italic">...</div>
                              <p className="text-sm font-bold text-slate-400 italic">No tickets found</p>
                            </div>
                          </td>
                        </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </section>

          {/* Automation Logs */}
          <section className="bg-white border border-slate-200/60 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden flex flex-col h-[650px] transition-all hover:shadow-[0_8px_40px_rgb(0,0,0,0.04)]">
             <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-white">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center shadow-lg shadow-slate-200">
                      <Activity className="w-6 h-6 text-white" />
                   </div>
                   <div>
                      <h3 className="text-xl font-bold text-slate-900 tracking-tight">Automation Audit</h3>
                      <p className="text-xs font-medium text-slate-400">Event processing history</p>
                   </div>
                </div>
                <div>
                   <select 
                     value={logStatus} 
                     onChange={(e) => setLogStatus(e.target.value)}
                     className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 px-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-slate-500/20 transition-all cursor-pointer hover:bg-white"
                   >
                     <option value="">All Status</option>
                     <option value="SUCCESS">Success</option>
                     <option value="FAILED">Failed</option>
                   </select>
                </div>
             </div>

             <div className="flex-grow overflow-auto scrollbar-hide">
                <table className="w-full text-left border-collapse">
                   <thead className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-10">
                      <tr>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Automation Event</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Status</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Priority</th>
                         <th className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Time</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {logs.length > 0 ? logs.map((log) => (
                         <tr key={log.id} className="hover:bg-slate-50/50 transition-all duration-300">
                            <td className="px-8 py-6">
                               <div className="flex flex-col gap-1">
                                 <div className="flex items-center gap-2">
                                   <span className="text-[10px] font-black text-indigo-500 uppercase tracking-tighter bg-indigo-50 px-1.5 py-0.5 rounded">
                                     {log.event_type.replace('_', ' ')}
                                   </span>
                                   <span className="text-xs font-bold text-slate-600 tracking-tight">to {log.target}</span>
                                 </div>
                                 <p className="text-xs font-bold text-slate-500 line-clamp-1">{log.issue}</p>
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex justify-center">
                                 <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                                   log.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50 active:scale-95' : 'bg-rose-50 text-rose-600 border border-rose-100/50 shadow-sm shadow-rose-500/5 animate-pulse'
                                 }`}>
                                   <div className={`w-1 h-1 rounded-full ${log.status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                   {log.status}
                                 </span>
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex justify-center">
                                 <PriorityBadge priority={log.priority} />
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <span className="text-xs font-bold text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</span>
                            </td>
                         </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-8 py-20 text-center">
                            <p className="text-sm font-bold text-slate-400 italic">No logs detected</p>
                          </td>
                        </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function SummaryCard({ title, value, icon, subtitle, color }: { title: string, value: number, icon: React.ReactNode, subtitle: string, color: string }) {
  const bgStyles: Record<string, string> = {
    indigo: 'from-indigo-600 to-violet-600 shadow-indigo-200',
    amber: 'from-amber-500 to-orange-500 shadow-amber-100',
    rose: 'from-rose-500 to-pink-600 shadow-rose-100',
    slate: 'from-slate-700 to-slate-900 shadow-slate-200',
  };

  const iconStyles: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="bg-white border border-slate-200/60 p-8 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.02)] relative overflow-hidden group hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1.5 transition-all duration-500">
      <div className="flex flex-col gap-6 relative z-10">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${iconStyles[color]}`}>
          {icon}
        </div>
        <div>
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5 italic-none">{title}</h4>
          <div className="flex items-baseline gap-3">
             <span className="text-5xl font-bold text-slate-900 tracking-tighter tabular-nums">{value}</span>
             <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{subtitle}</span>
          </div>
        </div>
      </div>
      
      {/* Decorative accent */}
      <div className={`absolute top-0 right-0 w-24 h-1 px-8 rounded-bl-3xl bg-gradient-to-r opacity-60 ${bgStyles[color]}`} />
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    HIGH: 'bg-rose-50 text-rose-600 border-rose-100 shadow-rose-500/5',
    MEDIUM: 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-500/5',
    LOW: 'bg-indigo-50 text-indigo-600 border-indigo-100 shadow-indigo-500/5',
  };

  return (
    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] border shadow-sm ${styles[priority] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>
      {priority}
    </span>
  );
}
