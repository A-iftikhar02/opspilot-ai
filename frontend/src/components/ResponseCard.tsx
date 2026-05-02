import React from 'react';
import { AgentResponseData } from '../lib/types';
import { TicketCard } from './TicketCard';
import { SourceAccordion } from './SourceAccordion';
import { Sparkles, Info, HelpCircle } from 'lucide-react';

interface ResponseCardProps {
  responseData: AgentResponseData;
}

export const ResponseCard: React.FC<ResponseCardProps> = ({ responseData }) => {
  const { action, message, data } = responseData;

  const getActionHeader = () => {
    switch (action) {
      case 'qa':
        return (
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-amber-50 rounded-lg">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <span className="text-[10px] font-black text-amber-700 uppercase tracking-[0.15em]">AI Guidance</span>
          </div>
        );
      case 'ticket':
        return (
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-indigo-50 rounded-lg">
              <Info className="w-3.5 h-3.5 text-indigo-600" />
            </div>
            <span className="text-[10px] font-black text-indigo-700 uppercase tracking-[0.15em]">Support Escalation</span>
          </div>
        );
      case 'qa_and_ticket':
        return (
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-violet-50 rounded-lg">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <span className="text-[10px] font-black text-violet-700 uppercase tracking-[0.15em]">Hybrid Analysis</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-slate-50 rounded-lg">
              <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
            </div>
            <span className="text-[10px] font-black text-slate-700 uppercase tracking-[0.15em]">Action Required</span>
          </div>
        );
    }
  };

  return (
    <div className="w-full max-w-2xl bg-white border border-slate-200/80 rounded-[24px] rounded-tl-none p-5 sm:p-6 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-500/5 to-transparent blur-2xl transition-all duration-700 group-hover:w-32 group-hover:h-32" />
      
      {getActionHeader()}
      
      <div className="text-[14px] text-slate-800 leading-relaxed font-medium whitespace-pre-wrap mb-2 animate-in fade-in duration-700">
        {message}
      </div>

      {/* QA Result Data (Answer is already in message) */}
      {data?.qa_result && data.qa_result.supporting_chunks.length > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-3">
          <SourceAccordion sources={data.qa_result.supporting_chunks} />
        </div>
      )}

      {/* Ticket Result Data */}
      {data?.ticket_result && (
        <div className="mt-5 pt-4 border-t border-slate-100">
           <TicketCard ticket={data.ticket_result} />
        </div>
      )}
      
      {action === 'clarify' && (
        <div className="mt-5 p-4 bg-slate-50/80 rounded-2xl text-[12px] text-slate-600 flex items-start gap-3 border border-slate-100 group-hover:bg-slate-50 transition-colors">
          <Info className="w-4 h-4 text-slate-400 mt-0.5" />
          <span className="font-medium leading-relaxed italic">More context is required to provide a definitive resolution or route this to the appropriate department.</span>
        </div>
      )}
    </div>
  );
};
