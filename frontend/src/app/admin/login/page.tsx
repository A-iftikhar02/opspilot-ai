'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Shield, Mail, Lock, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, login, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user && user.id) {
      if (user.role?.toUpperCase() === 'ADMIN') {
        router.replace('/control-panel');
      } else {
        setError('You are currently logged in as a normal user. Admin access required.');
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
        // Disallow non-admin login here
        await logout(); // Logout the non-admin user
        setError('Access Denied: This portal is reserved for administrative personnel only.');
      }
    } catch (err: any) {
      if (err.message === 'USER_NOT_FOUND') {
        setError('Administrative account not found.');
      } else if (err.message === 'INVALID_PASSWORD') {
        setError('Incorrect administrative credentials.');
      } else {
        setError(err.message || 'System authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-rose-600 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 md:p-6 overflow-hidden relative font-sans">
      {/* Admin specific background flair */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-rose-600/10 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-slate-600/10 rounded-full blur-[140px] animate-pulse delay-1000" />
      </div>

      <div className="w-full max-w-[480px] relative z-10">
        <div className="bg-slate-900 border border-rose-500/20 rounded-[3rem] p-10 md:p-14 shadow-[0_0_80px_-20px_rgba(225,29,72,0.15)] overflow-hidden">
          
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-40" />
          
          <div className="animate-in fade-in zoom-in-95 duration-700">
            <div className="flex flex-col items-center mb-12 text-center">
              <div className="w-20 h-20 bg-slate-800 border border-rose-500/30 rounded-3xl flex items-center justify-center shadow-2xl mb-8 group transition-all hover:scale-110">
                <Shield className="w-10 h-10 text-rose-500 group-hover:scale-110 transition-transform" />
              </div>
              <h1 className="text-3xl font-black text-white tracking-widest uppercase mb-3">
                OpsPilot <span className="text-rose-500">Secure</span>
              </h1>
              <p className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Administrative Control Plane Access</p>
            </div>

            {error && (
              <div className="mb-8 p-5 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-4 animate-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-black text-rose-500 uppercase tracking-wider">Security Alert</p>
                  <p className="text-sm text-rose-200/90 font-medium leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="group space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 transition-colors group-focus-within:text-rose-500">Admin Identifier</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none text-slate-600 group-focus-within:text-rose-500 transition-colors">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-2xl pl-14 pr-8 py-5 text-sm font-bold text-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/50 transition-all placeholder:text-slate-800"
                    placeholder="ADMIN_EMAIL_OIDC"
                  />
                </div>
              </div>

              <div className="group space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 transition-colors group-focus-within:text-rose-500">Security Key</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none text-slate-600 group-focus-within:text-rose-500 transition-colors">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-2xl pl-14 pr-8 py-5 text-sm font-bold text-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/50 transition-all placeholder:text-slate-800"
                    placeholder="••••••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white rounded-2xl py-5 flex items-center justify-center gap-4 transition-all shadow-[0_20px_40px_-15px_rgba(225,29,72,0.4)] active:scale-[0.98] group relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                   <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="text-sm font-black uppercase tracking-widest">Verify & Enter</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-12 flex justify-center">
               <Link href="/login" className="text-[10px] font-bold text-slate-600 hover:text-slate-400 uppercase tracking-[0.2em] transition-colors border-b border-transparent hover:border-slate-800 pb-1">
                 Return to User Terminal
               </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex justify-center gap-12 opacity-30">
           <div className="flex items-center gap-3">
             <ShieldCheck className="w-5 h-5 text-rose-500" />
             <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-0.5">Encrypted Tunnel</span>
           </div>
        </div>
      </div>
    </div>
  );
}
