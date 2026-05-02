import { useState, useEffect, useCallback } from 'react';
import { ChatSession, Message } from '../lib/types';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '@/context/AuthContext';

const BASE_STORAGE_KEY = 'opspilot_sessions';

export const useChatSessions = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const STORAGE_KEY = user ? `${BASE_STORAGE_KEY}_${user.id}` : null;

  // Initialize: Load sessions from localStorage
  useEffect(() => {
    if (typeof window === 'undefined' || !STORAGE_KEY) return;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          // Default to the most recent chat
          setActiveSessionId(parsed[0].id);
        } else {
          createNewSession();
        }
      } catch (e) {
        console.error("Failed to parse sessions", e);
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, [STORAGE_KEY]);

  // Sync to localStorage
  useEffect(() => {
    if (STORAGE_KEY && sessions.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions, STORAGE_KEY]);

  const createNewSession = useCallback(() => {
    const newId = uuidv4();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      messages: [],
      created_at: Date.now(),
      updated_at: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newId);
    return newId;
  }, []);

  const switchSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (id === activeSessionId) {
        if (filtered.length > 0) {
          setActiveSessionId(filtered[0].id);
        } else {
          // If all deleted, create one fresh
          const newId = uuidv4();
          const newSession: ChatSession = {
            id: newId,
            title: 'New Chat',
            messages: [],
            created_at: Date.now(),
            updated_at: Date.now()
          };
          setActiveSessionId(newId);
          return [newSession];
        }
      }
      return filtered;
    });
  }, [activeSessionId]);

  const addMessageToActiveSession = useCallback((message: Message) => {
    setSessions(prev => {
      return prev.map(session => {
        if (session.id === activeSessionId) {
          const updatedMessages = [...session.messages, message];
          // Update title if it's the first user message
          let updatedTitle = session.title;
          if (message.role === 'user' && session.messages.length === 0) {
             updatedTitle = message.content.split(' ').slice(0, 7).join(' ') || 'New Chat';
          }
          
          return {
            ...session,
            messages: updatedMessages,
            title: updatedTitle,
            updated_at: Date.now()
          };
        }
        return session;
      }).sort((a, b) => b.updated_at - a.updated_at);
    });
  }, [activeSessionId]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  return {
    sessions,
    activeSessionId,
    activeSession,
    createNewSession,
    switchSession,
    deleteSession,
    addMessageToActiveSession
  };
};
