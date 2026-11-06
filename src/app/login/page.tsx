'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mountain, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react';
import { setStoredAuth } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('s.ahmed@rmo.com');
  const [password, setPassword] = useState('•••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const personas = [
    { email: 's.ahmed@rmo.com', name: 'Sarah Ahmed', role: 'Sales Representative', branch: 'Denver (HQ)' },
    { email: 'a.morgan@rmo.com', name: 'Alex Morgan', role: 'Senior Sales Representative', branch: 'Denver' },
    { email: 'm.vance@rmo.com', name: 'Marcus Vance', role: 'Sales & Revenue Operations Manager', branch: 'Denver (HQ)' },
    { email: 'e.rostova@rmo.com', name: 'Elena Rostova', role: 'Finance Cost Control Officer', branch: 'Finance' },
  ];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const matched = personas.find((p) => p.email.toLowerCase() === email.toLowerCase()) || {
      email,
      name: email.split('@')[0],
      role: 'Sales Representative',
      branch: 'Denver',
    };

    setTimeout(() => {
      setStoredAuth(matched);
      toast('Signed In Successfully', {
        message: `Welcome back, ${matched.name} (${matched.role})`,
        type: 'success',
      });
      router.push('/');
    }, 400);
  };

  const selectPersona = (p: (typeof personas)[0]) => {
    setEmail(p.email);
    setPassword('•••••••••••••');
  };

  return (
    <div className="min-h-screen bg-[#252925] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background aesthetic accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#2a5d34]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#828c6f]/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#e1e3de] p-8 sm:p-10 z-10 relative">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-xl bg-[#2a5d34] flex items-center justify-center text-white shadow-md mb-3">
            <Mountain className="w-8 h-8 text-[#d9c3a6]" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-black tracking-widest text-[#252925]">RMO</span>
            <span className="text-[10px] px-2 py-0.5 bg-[#2a5d34]/10 text-[#2a5d34] font-bold rounded-full border border-[#2a5d34]/20">
              OPERATIONS
            </span>
          </div>
          <h2 className="text-xl font-bold text-[#252925] mt-2">Sign In</h2>
          <p className="text-xs text-[#656665] mt-1">
            Access your sales pipeline, quotations, and fulfillment orders
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#252925] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="s.ahmed@rmo.com"
              className="w-full px-3.5 py-2.5 bg-[#f4f5f4] rounded-lg border border-[#e1e3de] text-sm text-[#252925] focus:bg-white focus:outline-none focus:border-[#2a5d34] focus:ring-1 focus:ring-[#2a5d34] transition-all font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#252925] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 bg-[#f4f5f4] rounded-lg border border-[#e1e3de] text-sm text-[#252925] pr-10 focus:bg-white focus:outline-none focus:border-[#2a5d34] focus:ring-1 focus:ring-[#2a5d34] transition-all font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#828c6f] hover:text-[#252925] transition-colors p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#2a5d34] hover:bg-[#224b2a] text-white text-sm font-bold rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <span className="inline-block animate-pulse">Authenticating…</span>
            ) : (
              <>
                <span>Login</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Persona quick switch for evaluator convenience */}
        <div className="mt-8 pt-5 border-t border-[#f4f5f4]">
          <span className="text-[10px] font-bold tracking-wider text-[#828c6f] uppercase block mb-2 text-center">
            Demo Persona Quick Select
          </span>
          <div className="grid grid-cols-2 gap-2">
            {personas.map((p) => (
              <button
                key={p.email}
                type="button"
                onClick={() => selectPersona(p)}
                className={`p-2 text-left rounded-lg border text-xs transition-all ${
                  email === p.email
                    ? 'border-[#2a5d34] bg-[#eef6f0] text-[#2a5d34]'
                    : 'border-[#e1e3de] bg-[#f4f5f4]/60 text-[#252925] hover:bg-[#f4f5f4]'
                }`}
              >
                <div className="font-semibold truncate">{p.name}</div>
                <div className="text-[10px] text-[#656665] truncate">{p.role}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 text-center text-xs text-[#828c6f] z-10 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#2a5d34]" />
        <span>RMO Enterprise Platform · Internal S&RO Environment</span>
      </div>
    </div>
  );
}

