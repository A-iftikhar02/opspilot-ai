import React from 'react';
import { Message } from '../lib/types';
import { ResponseCard } from './ResponseCard';
import { User, Bot } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full group animate-in ${isUser ? 'justify-end slide-in-from-right-2' : 'justify-start slide-in-from-left-2'} duration-500`}>
      <div className={`flex max-w-[85%] sm:max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-4`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-9 h-9 rounded-[14px] flex items-center justify-center shadow-md transition-transform group-hover:scale-110 ${
          isUser ? 'bg-indigo-600 shadow-indigo-100' : 'bg-slate-900 shadow-slate-200'
        }`}>
          {isUser ? <User className="w-5.5 h-5.5 text-white" /> : <Bot className="w-5.5 h-5.5 text-white" />}
        </div>

        {/* Content */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}>
          {isUser ? (
            <div className="px-5 py-3.5 bg-indigo-600 text-white rounded-[20px] rounded-tr-none shadow-lg shadow-indigo-100/50">
              <p className="text-[14px] font-medium leading-relaxed">{message.content}</p>
            </div>
          ) : message.data ? (
            <ResponseCard responseData={message.data} />
          ) : (
            <div className="px-5 py-3.5 bg-white border border-slate-200 text-slate-800 rounded-[20px] rounded-tl-none shadow-sm">
              <p className="text-[14px] font-medium leading-relaxed">{message.content}</p>
            </div>
          )}
          
          <div className="flex items-center gap-2 px-1">
             <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
               {isUser ? 'User Cluster' : 'AI Node'}
             </span>
             <span className="text-[10px] text-slate-300 font-medium tracking-tight">
               {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </span>
          </div>
        </div>
      </div>
    </div>
  );
};
