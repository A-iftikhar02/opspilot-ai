'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { Mic, MicOff, Loader2, PhoneOff, AlertCircle, Ticket, X } from 'lucide-react';
import { getTickets } from '../lib/api';
import { Ticket as TicketType } from '../lib/types';

// Helper to strip non-ISO-8859-1 characters (like Unicode bullets) that crash fetch headers
const sanitizeEnvVar = (val: string | undefined): string => {
  if (!val) return '';
  // Remove characters outside ISO-8859-1 range and trim whitespace
  return val.replace(/[^\x00-\xFF]/g, '').trim();
};

// Use PUBLIC keys only in frontend
const VAPI_PUBLIC_KEY = sanitizeEnvVar(process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY);
const VAPI_ASSISTANT_ID = sanitizeEnvVar(process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID);

const getVapiErrorMessage = (err: any): string => {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  
  try {
    // Safely traverse common Vapi error structures
    const msg = 
      err.message || 
      err.error?.message || 
      err.error?.error?.message || 
      (typeof err.error === 'string' ? err.error : null) ||
      (typeof err.error?.error === 'string' ? err.error.error : null) ||
      JSON.stringify(err);
      
    return String(msg);
  } catch (e) {
    return 'Could not parse error message';
  }
};

export type VoiceState = 'idle' | 'processing' | 'listening' | 'speaking' | 'error';

export const VoiceButton: React.FC = () => {
  const [vapi, setVapi] = useState<Vapi | null>(null);
  const [state, setState] = useState<VoiceState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [createdTicket, setCreatedTicket] = useState<TicketType | any>(null);
  const initialized = useRef(false);
  const callStartTime = useRef<number>(0);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (!VAPI_PUBLIC_KEY || !VAPI_ASSISTANT_ID) {
      setState('error');
      setErrorMessage('Voice configuration missing.');
      return;
    }

    try {
      const vapiInstance = new Vapi(VAPI_PUBLIC_KEY);
      setVapi(vapiInstance);
    } catch (err) {
      setState('error');
      setErrorMessage('Vapi initialization failed.');
    }
  }, []);

  useEffect(() => {
    if (!vapi) return;

    const onCallStart = () => {
      setState('listening');
      callStartTime.current = Date.now();
    };
    const onCallEnd = async () => {
      setState('idle');
      // Fallback: Check if a ticket was created during the call
      try {
        if (callStartTime.current > 0) {
          const recentTickets = await getTickets();
          if (recentTickets && recentTickets.length > 0) {
            const latest = recentTickets[0];
            const createdTime = new Date(latest.created_at).getTime();
            // Allow 5 sec clock skew
            if (createdTime >= callStartTime.current - 5000) {
               setCreatedTicket(latest);
               setTimeout(() => setCreatedTicket(null), 8000);
            }
          }
        }
      } catch (e) {
        // Ignore fallback errors
      }
    };
    const onSpeechStart = () => setState('speaking');
    const onSpeechEnd = () => setState('listening'); // Back to listening after they finish speaking
    const onError = (e: any) => {
      const msg = getVapiErrorMessage(e);
      setState('error');
      setErrorMessage(msg || 'Connection failed');
      setTimeout(() => setState('idle'), 5000);
    };

    const onMessage = (message: any) => {
      const findTicket = (obj: any): any => {
        if (!obj || typeof obj !== 'object') return null;
        if (obj.action === 'ticket' && obj.ticket) return obj.ticket;
        for (const key in obj) {
          const res = findTicket(obj[key]);
          if (res) return res;
        }
        return null;
      };

      const ticket = findTicket(message);
      if (ticket) {
        setCreatedTicket(ticket);
        setTimeout(() => setCreatedTicket(null), 8000);
      }
    };

    vapi.on('call-start', onCallStart);
    vapi.on('call-end', onCallEnd);
    vapi.on('speech-start', onSpeechStart);
    vapi.on('speech-end', onSpeechEnd);
    vapi.on('error', onError);
    vapi.on('message', onMessage);

    return () => {
      vapi.off('call-start', onCallStart);
      vapi.off('call-end', onCallEnd);
      vapi.off('speech-start', onSpeechStart);
      vapi.off('speech-end', onSpeechEnd);
      vapi.off('error', onError);
      vapi.off('message', onMessage);
    };
  }, [vapi]);

  const stopCall = useCallback(() => {
    if (vapi) {
      vapi.stop();
      setState('idle');
    }
  }, [vapi]);

  const toggleCall = useCallback(async () => {
    if (!vapi) return;

    if (state === 'idle' || state === 'error') {
      try {
        setState('processing');
        await vapi.start(VAPI_ASSISTANT_ID);
      } catch (err: any) {
        setState('error');
        setErrorMessage('Microphone access denied');
        setTimeout(() => setState('idle'), 3000);
      }
    } else {
      stopCall();
    }
  }, [vapi, state, stopCall]);

  const isCallActive = state === 'listening' || state === 'speaking' || state === 'processing';

  return (
    <div className="flex flex-col items-end gap-3 pointer-events-auto">
      {/* Ticket Toast */}
      {createdTicket && (
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 animate-in slide-in-from-right-8 fade-in duration-500 w-72">
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2 text-indigo-600">
              <Ticket className="w-5 h-5" />
              <span className="font-bold text-sm">Support Ticket Created</span>
            </div>
            <button onClick={() => setCreatedTicket(null)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5 mt-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-bold uppercase tracking-wider">Ticket ID</span>
              <span className="font-mono text-slate-700">#{createdTicket.id}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-bold uppercase tracking-wider">Status</span>
              <span className="text-amber-600 font-black tracking-wider">{createdTicket.status}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-bold uppercase tracking-wider">Priority</span>
              <span className="text-rose-600 font-black tracking-wider">{createdTicket.priority}</span>
            </div>
          </div>
        </div>
      )}

      {/* Status Tooltip */}
      {isCallActive && (
        <div className="bg-white/90 backdrop-blur-md border border-slate-200 px-4 py-2 rounded-2xl shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-300 flex items-center gap-3">
          <div className="flex gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${state === 'listening' ? 'bg-emerald-500 animate-pulse' : 'bg-indigo-500'}`} />
            <span className={`w-1.5 h-1.5 rounded-full ${state === 'speaking' ? 'bg-indigo-500 animate-bounce' : 'bg-slate-200'}`} />
            <span className={`w-1.5 h-1.5 rounded-full ${state === 'processing' ? 'bg-amber-500 animate-spin' : 'bg-slate-200'}`} />
          </div>
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-widest">
            {state === 'processing' ? 'Connecting...' : state === 'listening' ? 'Listening...' : 'Assistant Speaking...'}
          </span>
        </div>
      )}

      {/* Error Message */}
      {state === 'error' && errorMessage && (
        <div className="bg-red-50 border border-red-100 p-3 rounded-2xl shadow-lg flex items-center gap-2 text-red-600 animate-in fade-in slide-in-from-bottom-2">
          <AlertCircle className="w-4 h-4" />
          <p className="text-[10px] font-bold uppercase tracking-tight">{errorMessage}</p>
        </div>
      )}

      <div className="flex items-center gap-3">
        {/* End Call Button */}
        {isCallActive && (
          <button
            onClick={stopCall}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-black text-[11px] uppercase tracking-[0.1em] transition-all duration-300 shadow-xl shadow-red-200 active:scale-95 animate-in fade-in zoom-in slide-in-from-right-4"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        )}

        {/* Main Mic Button */}
        <button
          onClick={toggleCall}
          disabled={state === 'processing'}
          className={`relative group p-4 rounded-full transition-all duration-500 shadow-2xl active:scale-90 ${
            isCallActive 
              ? 'bg-indigo-600 text-white shadow-indigo-200 scale-110' 
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          {/* Animated Rings */}
          {isCallActive && (
            <>
              <div className="absolute inset-0 rounded-full bg-indigo-500 animate-ping opacity-20" />
              <div className="absolute -inset-2 rounded-full border-2 border-indigo-500/20 animate-pulse" />
            </>
          )}

          {state === 'processing' ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : isCallActive ? (
            <Mic className={`w-6 h-6 ${state === 'listening' ? 'animate-pulse' : ''}`} />
          ) : state === 'error' ? (
            <AlertCircle className="w-6 h-6 text-orange-500" />
          ) : (
            <div className="flex items-center gap-2 px-1">
              <Mic className="w-6 h-6" />
              <span className="text-[11px] font-black uppercase tracking-widest pr-2">Voice Mode</span>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};



