'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Message, AgentResponseData, ChatSession } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { handleAgentQuery } from '../lib/api';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { Bot, Trash2, Globe, Layout, Cpu, ShieldCheck, ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { VoiceButton } from './VoiceButton';

interface ChatWindowProps {
  activeSession: ChatSession | null;
  onAddMessage: (msg: Message) => void;
  onNewChat: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ 
  activeSession, 
  onAddMessage,
  onNewChat
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevMessagesLength = useRef(0);

  // Messages are now derived from the activeSession prop
  const messages = activeSession?.messages || [];

  // 1. Force scroll to top on initial mount
  useEffect(() => {
    scrollToTop('auto');
  }, []);

  // 2. Force scroll to top on new chat / session change
  useEffect(() => {
    if (messages.length === 0) {
      scrollToTop('auto');
    }
  }, [activeSession?.id]);

  // Detect scroll position
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    const isAtBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 100;
    const isAtTop = element.scrollTop < 100;
    
    setShowScrollBottom(!isAtBottom);
    setShowScrollTop(!isAtTop);
  };

  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({ 
      top: scrollRef.current.scrollHeight, 
      behavior: 'smooth' 
    });
  };

  const scrollToTop = (behavior: ScrollBehavior = 'smooth') => {
    scrollRef.current?.scrollTo({ 
      top: 0, 
      behavior 
    });
  };

  // 3. Only auto-scroll to latest message after the user actually sends/receives a message
  useEffect(() => {
    if (messages.length > 0 && messages.length > prevMessagesLength.current) {
      scrollToBottom();
    }
    prevMessagesLength.current = messages.length;
  }, [messages.length]);

  const onSendMessage = async (query: string) => {
    if (!activeSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };

    onAddMessage(userMessage);
    setIsLoading(true);

    try {
      const responseData = await handleAgentQuery(query, activeSession.id, user?.email);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseData.message,
        action: responseData.action,
        data: responseData,
        timestamp: Date.now(),
      };

      onAddMessage(assistantMessage);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Connect fail: ${error instanceof Error ? error.message : 'Unknown error'}`,
        data: { 
          message: 'I encountered a connection error while reaching the control plane.', 
          action: 'clarify',
          intent: 'unknown',
          session_id: activeSession.id
        },
        timestamp: Date.now(),
      };
      onAddMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 relative overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10 shadow-sm transition-all duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100 hover:scale-105 transition-transform cursor-pointer" onClick={() => window.location.reload()}>
            <Bot className="w-5.5 h-5.5 text-white" />
          </div>
          <div>
            <h1 className="text-[15px] font-extrabold text-slate-900 tracking-tight leading-none mb-1">OpsPilot AI</h1>
            <div className="flex items-center gap-1.5 align-baseline">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              </div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.1em]">
                {user?.role?.toUpperCase() === 'ADMIN' ? 'Control Plane Active' : 'Secure Terminal Active'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={onNewChat}
            className="flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl transition-all shadow-sm group active:scale-95"
            title="Start new conversation"
          >
            <Plus className="w-4 h-4 text-indigo-500 group-hover:rotate-90 transition-transform duration-300" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest leading-none">New Chat</span>
          </button>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100/80 rounded-full border border-slate-200/60 shadow-sm">
            <Cpu className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-[10px] font-bold text-slate-600 font-mono">L3.Agent</span>
          </div>
        </div>
      </header>

      {/* Messages */}
      <main 
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-grow overflow-y-auto px-6 pt-10 pb-20 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent scroll-smooth"
      >
        <div className="max-w-3xl mx-auto space-y-8">
          {!activeSession || messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 md:py-20 text-center animate-in fade-in zoom-in duration-1000">
              <div className="relative mb-10">
                <div className="absolute inset-0 bg-indigo-500 blur-[80px] opacity-20 animate-pulse" />
                <div className="relative w-28 h-28 bg-white border border-slate-200/60 rounded-[36px] flex items-center justify-center shadow-2xl shadow-indigo-100 transition-transform hover:scale-105 duration-500">
                  <Bot className="w-14 h-14 text-indigo-600" />
                </div>
                <div className="absolute -bottom-3 -right-3 bg-white p-2.5 rounded-2xl border border-slate-100 shadow-xl animate-bounce shadow-indigo-100/50">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                </div>
              </div>
              
              <div className="space-y-6 mb-12">
                <span className="text-[11px] font-black text-indigo-600 uppercase tracking-[0.3em] bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100/50 shadow-sm">
                  OpsPilot AI
                </span>
                
                <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight max-w-2xl mx-auto leading-[1.1]">
                  Your AI-Powered <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Operations Copilot</span>
                </h2>
                
                <p className="text-slate-500 max-w-xl mx-auto leading-relaxed text-base md:text-lg font-medium">
                  Diagnose system issues, automate support, and resolve problems instantly using intelligent voice and chat.
                </p>
              </div>

              {/* Trust Elements */}
              <div className="flex flex-wrap justify-center gap-4 md:gap-8 mb-12">
                {[
                  { icon: "⚡", label: "Instant Issue Detection" },
                  { icon: "🎫", label: "Automated Ticket Creation" },
                  { icon: "🎙", label: "Voice AI Support" }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 px-4 py-2 bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">{item.label}</span>
                  </div>
                ))}
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl px-4">
                {[
                  { title: "Authentication Support", text: "How do I reset my password?", icon: <ShieldCheck className="w-4 h-4" /> },
                  { title: "Operations Manual", text: "What are the holiday policies?", icon: <Layout className="w-4 h-4" /> },
                  { title: "Identity Access", text: "I forgot my access key", icon: <Cpu className="w-4 h-4" /> },
                  { title: "System Outage", text: "The dashboard is not loading", icon: <Bot className="w-4 h-4" /> }
                ].map((suggested) => (
                  <button
                    key={suggested.text}
                    onClick={() => onSendMessage(suggested.text)}
                    className="p-5 bg-white border border-slate-200/60 rounded-[20px] text-left hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-50/50 transition-all duration-300 group relative overflow-hidden"
                  >
                    <div className="flex items-center gap-3 mb-2">
                       <span className="p-1.5 bg-slate-50 group-hover:bg-indigo-50 rounded-lg text-slate-400 group-hover:text-indigo-600 transition-colors">
                         {suggested.icon}
                       </span>
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{suggested.title}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-700 group-hover:text-indigo-700 block transition-colors leading-tight">{suggested.text}</span>
                    <div className="absolute bottom-0 left-0 h-1 w-0 bg-indigo-500 group-hover:w-full transition-all duration-500" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
            </div>
          )}
          
          {isLoading && (
            <div className="flex justify-start pb-8 animate-in fade-in duration-500">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-[14px] bg-slate-900 flex items-center justify-center shadow-lg">
                  <Bot className="w-5.5 h-5.5 text-white" />
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-none p-4.5 shadow-sm flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Processing request...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Floating Scroll Buttons */}
      <div className="absolute bottom-32 right-6 sm:right-10 flex flex-col gap-3 z-30">
        {/* Scroll to Top Arrow - Only show if user has scrolled down (at least 100px) */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="p-3 bg-white border border-slate-200/80 rounded-full shadow-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-50 transition-all animate-in fade-in slide-in-from-top-4 duration-300 active:scale-90"
            title="Return to top"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        )}
        
        {/* Scroll to Bottom Arrow - Only show if user is NOT at the bottom */}
        {showScrollBottom && (
          <button
            onClick={scrollToBottom}
            className="p-3 bg-white border border-slate-200/80 rounded-full shadow-2xl text-indigo-600 hover:bg-slate-50 transition-all animate-in fade-in slide-in-from-bottom-4 duration-300 active:scale-90"
            title="Scroll to latest"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Floating Voice Control */}
      <div className="fixed bottom-24 right-6 sm:right-10 z-50 pointer-events-none">
        <VoiceButton />
      </div>

      {/* Input */}
      <ChatInput onSendMessage={onSendMessage} isLoading={isLoading} />
    </div>
  );
};
