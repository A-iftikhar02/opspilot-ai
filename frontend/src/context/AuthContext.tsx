'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const PUBLIC_ROUTES = ['/login', '/signup', '/forgot-password', '/admin/login'];

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  token?: string;
}

interface RegisteredUser extends User {
  pass: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<User>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const initAuth = async () => {
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('opspilot_user');
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            if (parsed && parsed.token) {
              const response = await fetch(`${BACKEND_URL}/api/v1/auth/me`, {
                headers: { 'Authorization': `Bearer ${parsed.token}` }
              });
              
              if (response.ok) {
                const { data: dbUser } = await response.json();
                const sessionUser: User = { 
                  id: dbUser.id.toString(), 
                  email: dbUser.email, 
                  name: dbUser.full_name || dbUser.email.split('@')[0],
                  role: dbUser.role as 'admin' | 'user',
                  token: parsed.token
                };
                setUser(sessionUser);
                localStorage.setItem('opspilot_user', JSON.stringify(sessionUser));
              } else {
                localStorage.removeItem('opspilot_user');
              }
            } else {
              localStorage.removeItem('opspilot_user');
            }
          } catch (e) {
            localStorage.removeItem('opspilot_user');
          }
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  // Centralized Route Protection
  useEffect(() => {
    if (!isLoading) {
      const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
      const isAdminRoute = pathname.startsWith('/control-panel');
      const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
      
      if (!user && !isPublicRoute) {
        // 1. Not logged in -> Force login
        router.replace('/login');
      } else if (user) {
        if (isPublicRoute) {
          // 2. Logged in but on Public Route -> Go to respective home
          router.replace(isAdmin ? '/control-panel' : '/');
        } else if (isAdminRoute && !isAdmin) {
          // 3. Normal user on Admin Route -> Go home
          router.replace('/');
        } else if (!isAdminRoute && isAdmin && pathname === '/') {
          // 4. Admin on Normal Home -> Go to Control Panel
          router.replace('/control-panel');
        }
      }
    }
  }, [user, isLoading, pathname, router]);

  const login = async (email: string, pass: string) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', pass);

    const response = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      if (response.status === 404) throw new Error('USER_NOT_FOUND');
      if (response.status === 400) throw new Error('INVALID_PASSWORD');
      const errorData = await response.json();
      throw new Error(errorData.detail || 'AUTH_FAILED');
    }

    const { access_token } = await response.json();

    // Fetch user details
    const userResponse = await fetch(`${BACKEND_URL}/api/v1/auth/me`, {
      headers: {
        'Authorization': `Bearer ${access_token}`
      }
    });

    if (!userResponse.ok) throw new Error('FETCH_USER_FAILED');
    const { data: dbUser } = await userResponse.json();

    const sessionUser: User = { 
      id: dbUser.id.toString(), 
      email: dbUser.email, 
      name: dbUser.full_name || dbUser.email.split('@')[0],
      role: dbUser.role as 'admin' | 'user',
      token: access_token
    };

    setUser(sessionUser);
    localStorage.setItem('opspilot_user', JSON.stringify(sessionUser));
    return sessionUser;
  };

  const register = async (name: string, email: string, pass: string) => {
    const response = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: pass,
        full_name: name
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      const detail = error.detail || '';
      if (detail.includes('already exists')) throw new Error('USER_ALREADY_EXISTS');
      throw new Error(detail || 'REGISTRATION_FAILED');
    }
  };

  const logout = () => {
    setUser(null);
    // Clear all related storage
    localStorage.removeItem('opspilot_user');
    sessionStorage.removeItem('opspilot_user');
    
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('opspilot_')) {
        localStorage.removeItem(key);
      }
    });
    router.replace('/login');
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Initializing OpsPilot...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
