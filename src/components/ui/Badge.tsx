import React from 'react';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'primary';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  className?: string;
  dot?: boolean;
}

export function Badge({
  children,
  tone = 'neutral',
  size = 'md',
  className = '',
  dot = false,
}: BadgeProps) {
  const toneClasses: Record<BadgeTone, string> = {
    neutral: 'bg-[#f4f5f4] text-[#252925] border-[#e1e3de]',
    success: 'bg-[#eef6f0] text-[#2a5d34] border-[#cbe4d1]',
    warning: 'bg-[#fef8ed] text-[#b45309] border-[#fde68a]',
    error: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
    info: 'bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]',
    primary: 'bg-[#2a5d34]/10 text-[#2a5d34] border-[#2a5d34]/20',
  };

  const dotClasses: Record<BadgeTone, string> = {
    neutral: 'bg-[#828c6f]',
    success: 'bg-[#2a5d34]',
    warning: 'bg-[#d97706]',
    error: 'bg-[#dc2626]',
    info: 'bg-[#0284c7]',
    primary: 'bg-[#2a5d34]',
  };

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border transition-colors ${toneClasses[tone]} ${sizeClasses} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} />}
      {children}
    </span>
  );
}

