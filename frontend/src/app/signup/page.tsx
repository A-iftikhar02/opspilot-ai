'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Bot, Mail, Lock, User, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { user, register, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    
    try {
      await register(name, email, password);
      setMessage('Account created successfully. You can now log in.');
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: any) {
      if (err.message === 'USER_ALREADY_EXISTS') {
        setError('An account with this email already exists. Please log in instead.');
      } else {
        setError(err.message || 'Could not create account. Please check your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 md:p-8 overflow-y-auto relative font-sans">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-600/20 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="w-full max-w-[480px] relative z-10 my-auto py-10">
        <div className="bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden relative">
          <div className="absolute top-0 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50" />
          
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col items-center mb-10 text-center">
              <Link href="/" className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/20 mb-6 cursor-pointer hover:rotate-6 transition-transform group">
                <Bot className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
              </Link>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-2">Join OpsPilot</h1>
              <p className="text-sm font-medium text-slate-400">Create your account to get started</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3 animate-in shake duration-500">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-red-400 uppercase tracking-wider">Registration Error</p>
                  <p className="text-sm text-red-100/90 leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {message && (
              <div className="mb-6 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-start gap-3 animate-in slide-in-from-top-4 duration-500">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-ping" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Success</p>
                  <p className="text-sm text-indigo-100/90 leading-relaxed">{message}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="group space-y-2">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-widest transition-colors group-focus-within:text-indigo-400">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-4 text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600 outline-none"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div className="group space-y-2">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-widest transition-colors group-focus-within:text-indigo-400">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-4 text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600 outline-none"
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <div className="group space-y-2">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-widest transition-colors group-focus-within:text-indigo-400">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-4 text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600 outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl py-4.5 flex items-center justify-center gap-3 transition-all shadow-[0_10px_20px_-10px_#4f46e5] active:scale-[0.98] group relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed mt-4"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="text-sm font-bold">Create Account</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-10 pt-8 border-t border-white/5 text-center">
              <p className="text-sm text-slate-500 mb-2">Already have an account?</p>
              <Link href="/login" className="inline-block text-sm font-bold text-white hover:text-indigo-400 transition-all border-b border-white/10 hover:border-indigo-400 pb-0.5">
                Log in instead
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex justify-center gap-8 opacity-40">
           <div className="flex items-center gap-2">
             <ShieldCheck className="w-4 h-4 text-slate-400" />
             <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mt-0.5">Secure Plane L3</span>
           </div>
        </div>
      </div>
    </div>
  );
}
