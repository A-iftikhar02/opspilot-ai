'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Bot, Mail, Lock, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const { user, login, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role?.toUpperCase() === 'ADMIN') {
        router.push('/control-panel');
      } else {
        router.push('/');
      }
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser.role?.toUpperCase() === 'ADMIN') {
        router.push('/control-panel');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      if (err.message === 'USER_NOT_FOUND') {
        setError('No account was found with this email. You can create a new account.');
      } else if (err.message === 'INVALID_PASSWORD') {
        setError('The password you entered is incorrect. Please try again or reset your password.');
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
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
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-2">Welcome back</h1>
              <p className="text-sm font-medium text-slate-400">Log in to your OpsPilot account</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3 animate-in shake duration-500">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-red-400 uppercase tracking-wider">Authentication Error</p>
                  <p className="text-sm text-red-100/90 leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="group space-y-2">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-widest transition-colors group-focus-within:text-indigo-400">Email address</label>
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
                <div className="flex items-center justify-between ml-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest transition-colors group-focus-within:text-indigo-400">Password</label>
                  <button 
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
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
                    <span className="text-sm font-bold">Sign In</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-10 pt-8 border-t border-white/5 text-center">
              <p className="text-sm text-slate-500 mb-2">Don't have an account yet?</p>
              <Link href="/signup" className="inline-block text-sm font-bold text-white hover:text-indigo-400 transition-all border-b border-white/10 hover:border-indigo-400 pb-0.5">
                Create a new account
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

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-indigo-600" />
            <h3 className="text-xl font-bold text-white mb-4">Reset your password</h3>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              Password reset is not enabled yet in this local demo. Please contact the administrator or reset manually from the database.
            </p>
            <div className="space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Target Email</p>
                <p className="text-sm text-indigo-300 font-mono">{email || 'Not specified'}</p>
              </div>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white rounded-2xl py-4 text-sm font-bold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
