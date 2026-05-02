'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, BookOpen, Quote } from 'lucide-react';

interface Source {
  text: string;
  score: number;
}

interface SourceAccordionProps {
  sources: Source[];
}

export const SourceAccordion: React.FC<SourceAccordionProps> = ({ sources }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 border border-slate-200 rounded-[16px] overflow-hidden bg-white shadow-sm transition-all duration-300">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-5 py-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest transition-all ${
          isOpen ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <BookOpen className={`w-3.5 h-3.5 ${isOpen ? 'text-indigo-400' : 'text-indigo-600'}`} />
          <span>Grounded Context ({sources.length} sources)</span>
        </div>
        {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
      </button>

      {isOpen && (
        <div className="px-5 py-5 bg-white space-y-5 animate-in slide-in-from-top-2 duration-300">
          {sources.map((source, idx) => (
            <div key={idx} className="relative pl-6 border-l-2 border-indigo-500/20 group">
              <Quote className="absolute -left-[5px] top-0 w-2 h-2 text-indigo-500 bg-white" />
              <p className="text-[13px] text-slate-600 leading-relaxed font-medium italic">
                "{source.text}"
              </p>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-1.5 w-24 bg-slate-100 rounded-full overflow-hidden flex-shrink-0">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-[0_0_8px_rgba(99,102,241,0.5)]" 
                    style={{ width: `${Math.round(source.score * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-400 font-black uppercase tracking-[0.1em]">Certainty: {Math.round(source.score * 100)}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
