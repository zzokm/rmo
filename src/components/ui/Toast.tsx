'use client';

import React, { createContext, useContext, useCallback } from 'react';
import { Toaster, toast as sonnerToast } from 'sonner';

interface ToastOptions {
  type?: 'success' | 'error' | 'info';
  message?: string;
}

interface ToastContextType {
  toast: (title: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const showToast = useCallback((title: string, options?: ToastOptions) => {
    const toastType = options?.type || 'success';
    const toastData = options?.message ? { description: options.message } : undefined;

    if (toastType === 'error') {
      sonnerToast.error(title, toastData);
    } else if (toastType === 'info') {
      sonnerToast(title, toastData);
    } else {
      sonnerToast.success(title, toastData);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ toast: showToast }}>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          className: 'font-sans',
          style: {
            fontFamily: 'var(--font-inter), var(--font-source-sans), system-ui, sans-serif',
          },
          classNames: {
            toast:
              'font-sans rounded-xl border border-[#E1E3DE] shadow-lg bg-[#F4F5F4] text-[#252925]',
            title: 'font-semibold text-sm text-[#252925]',
            description: 'text-xs text-[#656665]',
            success:
              '!bg-[#F4F5F4] !text-[#252925] !border-[#2A5D34]/35 [&_[data-icon]]:!text-[#2A5D34]',
            error:
              '!bg-[#FEF2F2] !text-[#252925] !border-[#A12F2F]/35 [&_[data-icon]]:!text-[#A12F2F]',
            info: '!bg-white !text-[#252925] !border-[#E1E3DE] [&_[data-icon]]:!text-[#2A5D34]',
            closeButton:
              '!bg-white !border-[#E1E3DE] !text-[#252925] hover:!bg-[#E1E3DE]',
          },
        }}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
