'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Command, Zap } from 'lucide-react';
import { VoiceButton } from './VoiceButton';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  return (
    <div className="border-t border-slate-200/60 bg-white/80 backdrop-blur-xl p-6 sticky bottom-0 z-20 transition-all duration-300">
      <div className="max-w-3xl mx-auto relative group">
        <form 
          onSubmit={handleSubmit} 
          className={`flex items-end gap-3 bg-white border-2 rounded-[24px] p-2 transition-all duration-300 shadow-xl shadow-slate-200/30 ${
            isLoading 
              ? 'border-slate-100 opacity-60' 
              : 'border-slate-200/80 focus-within:border-indigo-500 focus-within:shadow-indigo-100/50'
          }`}
        >
          <div className="flex-shrink-0 p-2.5 text-slate-300 group-focus-within:text-indigo-500 transition-colors">
            <Zap className="w-5 h-5" />
          </div>
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? "Architecting resolution..." : "Send a message or report a system failure..."}
            className="flex-grow bg-transparent border-none focus:ring-0 resize-none py-2 px-1 text-[14px] font-medium text-slate-800 max-h-48 scrollbar-none transition-all placeholder:text-slate-400"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className={`flex-shrink-0 p-3 rounded-2xl transition-all duration-300 ${
              !input.trim() || isLoading
                ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 active:scale-90'
            }`}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
        
        <div className="mt-3 flex items-center justify-center gap-6 text-[10px] text-slate-400 font-bold uppercase tracking-[0.1em]">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-lg">
            <kbd className="px-1.5 py-0.5 rounded border border-slate-200 bg-white flex items-center gap-0.5 shadow-sm">
              <Command className="w-2.5 h-2.5" />
              <span>Enter</span>
            </kbd>
            <span>Execute</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-lg">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
            <span>Shift + Enter for new line</span>
          </div>
        </div>
      </div>
    </div>
  );
};
