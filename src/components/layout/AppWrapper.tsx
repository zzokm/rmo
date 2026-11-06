'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Shell } from './Shell';
import { ToastProvider } from '../ui/Toast';

export function AppWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  return (
    <ToastProvider>
      {isLoginPage ? children : <Shell>{children}</Shell>}
    </ToastProvider>
  );
}

