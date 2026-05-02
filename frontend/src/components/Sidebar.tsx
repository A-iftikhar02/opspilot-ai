'use client';

import { Bot, Plus, X, MessageSquare, LogOut, BarChart3 } from 'lucide-react';
import { ChatSession } from '../lib/types';
import { useRouter } from 'next/navigation';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onNewChat: () => void;
  onSwitchSession: (id: string) => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  user?: any;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  sessions, 
  activeSessionId, 
  onNewChat, 
  onSwitchSession,
  onDeleteSession,
  user,
  onLogout
}) => {
  const router = useRouter();

  return (
    <aside className="w-[280px] h-screen bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 shadow-xl z-20 transition-all duration-300">
      {/* Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-800/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <Bot className="w-5.5 h-5.5 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-black tracking-tight uppercase tracking-tighter shadow-indigo-500/20">OpsPilot AI</h2>
            <p className="text-[9px] font-bold text-slate-500 tracking-widest uppercase">Agent Cluster 4.2</p>
          </div>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="px-4 py-6 flex flex-col gap-3">
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-3 px-4 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition-all shadow-lg shadow-indigo-500/20 active:scale-95 group font-bold text-[13px] tracking-tight"
        >
          <div className="w-6 h-6 bg-white/10 rounded-lg flex items-center justify-center group-hover:rotate-90 transition-transform">
             <Plus className="w-4 h-4 text-white" />
          </div>
          <span>Start New Operation</span>
        </button>

        {user?.role?.toUpperCase() === 'ADMIN' && (
          <button
            onClick={() => router.push('/control-panel')}
            className="w-full flex items-center gap-3 px-4 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-2xl transition-all border border-slate-700/50 active:scale-95 group font-bold text-[13px] tracking-tight"
          >
            <div className="w-6 h-6 bg-slate-700 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
               <BarChart3 className="w-4 h-4 text-indigo-400" />
            </div>
            <span>Control Plane</span>
          </button>
        )}
      </div>

      {/* Chat List */}
      <div className="flex-grow overflow-y-auto px-3 pb-6 space-y-1.5 scrollbar-thin scrollbar-thumb-slate-800">
        <div className="px-2 mb-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Deployments</div>
        
        {sessions.map((session) => {
          const isActive = session.id === activeSessionId;
          return (
            <div
              key={session.id}
              onClick={() => onSwitchSession(session.id)}
              className={`group flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl cursor-pointer transition-all ${
                isActive 
                  ? 'bg-slate-800 text-indigo-400 border border-slate-700/50 shadow-inner' 
                  : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-600 opacity-60'}`} />
                <span className="text-xs font-bold truncate tracking-tight">{session.title || 'New Chat'}</span>
              </div>
              
              <button
                onClick={(e) => onDeleteSession(session.id, e)}
                className={`p-1 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-all ${
                  isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer / User Profile */}
      <div className="p-4 mt-auto border-t border-slate-800/60 bg-slate-900/50">
        <div className="flex items-center justify-between group/user">
          <div className="flex items-center gap-3">
             <div className="w-9 h-9 rounded-xl bg-indigo-600 border border-indigo-400/20 flex items-center justify-center font-black text-xs text-white uppercase shadow-lg shadow-indigo-600/10">
                {user?.name?.[0] || 'U'}
             </div>
             <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-black text-slate-200 truncate pr-2 uppercase tracking-tight">{user?.name || 'Authorized User'}</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                  {user?.role?.toUpperCase() === 'ADMIN' ? 'Strategic Admin' : 'L3 Specialist'}
                </span>
             </div>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover/user:opacity-100 shadow-sm"
            title="Terminate Session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
