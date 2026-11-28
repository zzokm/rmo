'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { Shell } from './Shell';
import { ToastProvider } from '../ui/Toast';

export function AppWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mounted, auth } = useRmoData();
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (!isLoginPage && mounted && !auth) {
      router.replace('/login');
    }
  }, [isLoginPage, mounted, auth, router]);

  if (isLoginPage) {
    return <ToastProvider>{children}</ToastProvider>;
  }

  if (!mounted || !auth) {
    return (
      <ToastProvider>
        <div
          className="min-h-screen w-full bg-[#F4F5F4] flex items-center justify-center p-6 font-sans"
          data-auth-gate="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E1E3DE] bg-white p-8 shadow-sm text-center">
            <div className="mx-auto mb-6 flex h-12 items-center justify-center">
              <Image
                src="/rmo-logo-dark.png"
                alt="Ridgeline Mountain Outfitters"
                width={180}
                height={54}
                priority
                className="h-11 w-auto object-contain"
              />
            </div>
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#2A5D34]/10 text-[#2A5D34]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <h1 className="text-base font-semibold text-[#252925] font-[family-name:var(--font-source-sans)]">
              {mounted ? 'Redirecting to Sign In' : 'Verifying RMO Session'}
            </h1>
            <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-[#656665]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2A5D34]" />
              <span>Protected Revenue &amp; Sales Operations Workspace</span>
            </p>
          </div>
        </div>
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <Shell>{children}</Shell>
    </ToastProvider>
  );
}
