'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  Users,
  Warehouse,
} from 'lucide-react';
import { SEEDED_USERS, authenticateSeededUser } from '@/lib/auth';
import { getDefaultRouteForRole } from '@/lib/permissions';
import { setStoredAuth } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { SeededUser } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const normalizedEmail = email.trim().toLowerCase();
  const matchedDemo = SEEDED_USERS.find((user) => user.email.toLowerCase() === normalizedEmail);

  const handleSelectDemoAccount = (user: SeededUser) => {
    setEmail(user.email);
    setPassword(user.password);
    setAuthError(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const result = authenticateSeededUser(email, password);
    if (!result.ok) {
      setAuthError(result.error);
      toast('Sign In Failed', {
        message: result.error,
        type: 'error',
      });
      return;
    }

    setAuthError(null);
    setStoredAuth(result.user);

    toast('Signed In', {
      message: `Signed in as ${result.user.name} (${result.user.role})`,
      type: 'success',
    });

    router.push(getDefaultRouteForRole(result.user.role));
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F5F4] text-[#252925] font-sans overflow-x-hidden flex flex-col lg:flex-row">
      {/* Left Brand Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[46%] bg-[#2A5D34] text-white relative overflow-hidden flex-col justify-between p-10 xl:p-14">
        {/* Atmospheric Ridgeline Contours */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, rgba(217, 195, 166, 0.35), transparent 52%), radial-gradient(circle at 85% 82%, rgba(24, 62, 44, 0.9), transparent 55%)',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 800 400"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-72 opacity-15 text-[#D9C3A6]"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 320 L110 230 L215 275 L345 145 L475 245 L605 120 L730 210 L800 175 L800 400 L0 400 Z"
            fill="currentColor"
          />
          <path
            d="M0 355 L140 280 L270 315 L410 205 L540 290 L690 190 L800 250"
            stroke="#F4F5F4"
            strokeWidth="2"
          />
        </svg>

        {/* Top Logo & Workspace Tag */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Image
            src="/rmo-logo-white.png"
            alt="Ridgeline Mountain Outfitters"
            width={190}
            height={68}
            priority
            className="h-12 w-auto object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C3A6]/40 bg-[#1c3e23]/70 px-3 py-1 text-xs font-medium tracking-wide text-[#D9C3A6]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Enterprise CRM
          </span>
        </div>

        {/* Center Editorial Statement */}
        <div className="relative z-10 max-w-lg space-y-6 my-auto py-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9C3A6]">
            Ridgeline Mountain Outfitters
          </p>
          <h1 className="text-4xl xl:text-[42px] font-bold leading-[1.15] tracking-tight text-white font-[family-name:var(--font-source-sans)]">
            Revenue &amp; Sales Operations, Unified.
          </h1>
          <p className="text-sm xl:text-base leading-relaxed text-[#E1E3DE]/90">
            Manage qualified leads, pipeline velocity, multi-round quotation approvals, and external warehouse fulfillment from a single governed workspace.
          </p>

          <div className="grid grid-cols-2 gap-3.5 pt-2">
            <div className="rounded-xl border border-white/15 bg-[#1c3e23]/65 p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D9C3A6]">
                <TrendingUp className="h-4 w-4" />
                <span>Pipeline &amp; Quotas</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E1E3DE]/85">
                Live stage tracking from lead qualification to confirmed order.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-[#1c3e23]/65 p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D9C3A6]">
                <Warehouse className="h-4 w-4" />
                <span>Warehouse &amp; Logistics</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E1E3DE]/85">
                Real-time inventory checks and demand exports for logistics.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Metadata */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-[#E1E3DE]/80">
          <span>Denver Headquarters · North America</span>
          <span className="font-mono text-[#D9C3A6]">RMO-OPS v2.4</span>
        </div>
      </aside>

      {/* Right Sign-In Panel (All Viewports) */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:px-8 lg:px-10">
        <div className="w-full max-w-[490px]">
          {/* Mobile & Tablet Brand Header */}
          <div className="lg:hidden flex flex-col items-center text-center mb-5">
            <div className="mb-3 flex items-center justify-center">
              <Image
                src="/rmo-logo-dark.png"
                alt="Ridgeline Mountain Outfitters"
                width={220}
                height={66}
                priority
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E3DE] bg-white px-3 py-1 text-[11px] font-medium text-[#2A5D34]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Revenue &amp; Sales Operations
            </span>
          </div>

          {/* Elevated Sign-In Card */}
          <div className="rounded-2xl border border-[#E1E3DE] bg-white p-5 sm:p-7 shadow-sm">
            <div className="mb-5">
              <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#252925] font-[family-name:var(--font-source-sans)]">
                Sign In
              </h2>
              <p className="mt-1 text-sm text-[#656665]">
                Access your Ridgeline Mountain Outfitters role workspace.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="login-error"
                className="mb-4 rounded-xl border border-[#A12F2F]/35 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#A12F2F] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} noValidate className="space-y-3.5">
              {/* Email Field */}
              <div>
                <label
                  htmlFor="rmo-login-email"
                  className="block text-sm font-medium text-[#252925] mb-1.5 font-[family-name:var(--font-source-sans)]"
                >
                  Corporate Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#828C6F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="rmo-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="name@rmo.com"
                    className="w-full h-11 rounded-xl border border-[#E1E3DE] bg-[#F4F5F4]/60 pl-10 pr-3.5 text-sm text-[#252925] placeholder:text-[#828C6F] outline-none transition-all focus:bg-white focus:border-[#2A5D34] focus:ring-2 focus:ring-[#2A5D34]/20"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="rmo-login-password"
                    className="block text-sm font-medium text-[#252925] font-[family-name:var(--font-source-sans)]"
                  >
                    Password
                  </label>
                  <span className="text-[11px] text-[#656665]">Role-verified access</span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#828C6F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="rmo-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="Enter account password"
                    className="w-full h-11 rounded-xl border border-[#E1E3DE] bg-[#F4F5F4]/60 pl-10 pr-11 text-sm text-[#252925] placeholder:text-[#828C6F] outline-none transition-all focus:bg-white focus:border-[#2A5D34] focus:ring-2 focus:ring-[#2A5D34]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#656665] hover:text-[#252925] hover:bg-[#E1E3DE]/60 transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="mt-1 w-full h-11 rounded-xl bg-[#2A5D34] hover:bg-[#1f4727] active:bg-[#183a1f] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-[#2A5D34] focus:ring-offset-2 font-[family-name:var(--font-source-sans)]"
              >
                <span>Sign In to Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Compact 8 Demo Accounts Quick-Reference & One-Click Fill */}
            <div className="mt-5 pt-4 border-t border-[#E1E3DE]" data-testid="demo-accounts-panel">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#656665]">
                  <Users className="w-3.5 h-3.5 text-[#2A5D34]" />
                  Demo Accounts (Click to Fill)
                </span>
                <span className="text-[11px] text-[#656665]">8 roles</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                {SEEDED_USERS.map((user) => {
                  const isActive = matchedDemo?.id === user.id && password === user.password;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      data-testid={`demo-account-${user.id}`}
                      onClick={() => handleSelectDemoAccount(user)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer min-w-0 ${
                        isActive
                          ? 'border-[#2A5D34] bg-[#2A5D34]/8 text-[#2A5D34] ring-1 ring-[#2A5D34]/25'
                          : 'border-[#E1E3DE] bg-[#F4F5F4]/70 text-[#252925] hover:border-[#828C6F] hover:bg-[#F4F5F4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold truncate">{user.role}</span>
                        <span className="text-[10px] text-[#656665] truncate shrink-0">
                          {user.name}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-[#656665] truncate mt-0.5">
                        {user.email} · {user.password}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Note */}
            <div className="mt-4 pt-3 border-t border-[#E1E3DE] flex items-center justify-between text-[11px] text-[#656665]">
              <span>Active session persists across reloads</span>
              <span className="inline-flex items-center gap-1 text-[#2A5D34] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2A5D34]" />
                Role Guarded
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
