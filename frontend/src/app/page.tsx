'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Sidebar } from '@/components/Sidebar';
import { ChatWindow } from '@/components/ChatWindow';
import { useChatSessions } from '@/hooks/useChatSessions';

export default function Home() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const { 
    sessions, 
    activeSessionId, 
    activeSession, 
    createNewSession, 
    switchSession, 
    deleteSession, 
    addMessageToActiveSession 
  } = useChatSessions();

  if (authLoading || !user || !user.id || (user.role?.toUpperCase() === 'ADMIN')) {
    return null; // AuthProvider will handle the spinner or redirect
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar Component */}
      <Sidebar 
        sessions={sessions} 
        activeSessionId={activeSessionId} 
        onNewChat={createNewSession} 
        onSwitchSession={switchSession} 
        onDeleteSession={(id, e) => {
          e.stopPropagation();
          deleteSession(id);
        }}
        user={user}
        onLogout={logout}
      />
      
      {/* Main Chat Interface */}
      <main className="flex-grow h-screen border-l border-slate-200 shadow-2xl relative overflow-hidden">
        <ChatWindow 
          activeSession={activeSession} 
          onAddMessage={addMessageToActiveSession}
          onNewChat={createNewSession}
        />
      </main>
    </div>
  );
}
