'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { canAccessRoute, getDefaultRouteForRole } from '@/lib/permissions';
import { getRoleSwitchRedirectTarget, setRoleSwitchRedirectTarget } from '@/lib/storage';
import { Shell } from './Shell';
import { ToastProvider, useToast } from '../ui/Toast';

function AppGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mounted, auth } = useRmoData();
  const { toast } = useToast();
  const isLoginPage = pathname === '/login';
  const lastRedirectKeyRef = useRef<string | null>(null);

  const isRouteAllowed = !auth ? false : canAccessRoute(auth.role, pathname);
  const pendingSwitchTarget = getRoleSwitchRedirectTarget();
  const isRoleSwitching = Boolean(pendingSwitchTarget);

  useEffect(() => {
    if (isLoginPage || !mounted) return;
    if (!auth) {
      lastRedirectKeyRef.current = null;
      router.replace('/login');
      return;
    }

    if (!isRouteAllowed) {
      const target = pendingSwitchTarget || getDefaultRouteForRole(auth.role);
      const guardKey = `${auth.role}:${pathname}`;
      if (!isRoleSwitching && lastRedirectKeyRef.current !== guardKey) {
        lastRedirectKeyRef.current = guardKey;
        toast('Access Restricted', {
          message: `${auth.role} cannot access ${pathname}. Redirected to ${target}.`,
          type: 'error',
        });
      }
      router.replace(target);
      return;
    }

    if (pendingSwitchTarget && (pathname === pendingSwitchTarget || isRouteAllowed)) {
      setRoleSwitchRedirectTarget(null);
    }
    lastRedirectKeyRef.current = null;
  }, [isLoginPage, mounted, auth, isRouteAllowed, pathname, router, toast, pendingSwitchTarget, isRoleSwitching]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!mounted || !auth) {
    return (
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
    );
  }

  if (!isRouteAllowed) {
    // When switching roles, skip the restriction screen completely and render a clean transition
    // so navigation to the target role's default page happens smoothly without an error flash.
    if (isRoleSwitching) {
      return (
        <Shell>
          <div className="flex-1 flex items-center justify-center p-12 min-h-[60vh]">
            <div className="flex flex-col items-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#2A5D34]" />
              <p className="text-sm font-medium text-[#252925]">
                Switching to {auth.role} workspace…
              </p>
            </div>
          </div>
        </Shell>
      );
    }

    const target = getDefaultRouteForRole(auth.role);
    return (
      <div
        className="min-h-screen w-full bg-[#F4F5F4] flex items-center justify-center p-6 font-sans"
        data-role-gate="true"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E1E3DE] bg-white p-8 shadow-sm text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#A12F2F]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold text-[#252925] font-[family-name:var(--font-source-sans)]">
            Access Restricted for {auth.role}
          </h1>
          <p className="mt-1.5 text-xs text-[#656665]">
            You do not have permission to open <span className="font-mono">{pathname}</span>. Redirecting to{' '}
            <span className="font-mono font-medium text-[#2A5D34]">{target}</span>…
          </p>
        </div>
      </div>
    );
  }

  return <Shell>{children}</Shell>;
}

export function AppWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <Suspense fallback={null}>
        <AppGuard>{children}</AppGuard>
      </Suspense>
    </ToastProvider>
  );
}
