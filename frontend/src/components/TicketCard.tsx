import React from 'react';
import { TicketResult } from '../lib/types';
import { Ticket, Clock, CheckCircle, AlertTriangle, ChevronRight } from 'lucide-react';

interface TicketCardProps {
  ticket: TicketResult;
}

export const TicketCard: React.FC<TicketCardProps> = ({ ticket }) => {
  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'open': return <Clock className="w-3.5 h-3.5 text-amber-500" />;
      case 'resolved': return <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />;
      default: return <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const priorityColors = {
    high: 'bg-rose-50 text-rose-600 border-rose-100',
    medium: 'bg-amber-50 text-amber-600 border-amber-100',
    low: 'bg-blue-50 text-blue-600 border-blue-100'
  };

  const priority = (ticket.priority?.toLowerCase() || 'medium') as keyof typeof priorityColors;

  return (
    <div className="mt-3 p-5 bg-white border border-slate-200/60 rounded-[20px] shadow-lg shadow-slate-200/20 hover:shadow-xl hover:shadow-slate-200/40 transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center shadow-inner">
            <Ticket className="w-5.5 h-5.5 text-indigo-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
               <h4 className="font-extrabold text-slate-900 text-[13px] tracking-tight">Support Ticket Created</h4>
               <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${priorityColors[priority]}`}>
                {priority} Priority
               </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono font-bold uppercase tracking-wider">{ticket.ticket_id}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-100 rounded-lg">
            {getStatusIcon(ticket.status)}
            <span className="text-[10px] font-bold text-slate-700 uppercase tracking-widest leading-none">{ticket.status}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-medium italic">Our team will be in touch shortly.</span>
        <button className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-all group">
          <span>View Detail</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
};
