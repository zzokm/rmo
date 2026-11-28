'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { canAccessRoute, getDefaultRouteForRole, isExternalRole } from '@/lib/permissions';
import { NAV_HISTORY_KEY } from './Shell';

const LIFECYCLE_STEPS = [
  { label: 'Leads', href: '/leads' },
  { label: 'Opportunities', href: '/opportunities' },
  { label: 'Quotations', href: '/quotations' },
  { label: 'Negotiations', href: '/negotiations' },
  { label: 'Sales Orders', href: '/sales-orders' },
];

const QUICK_LINKS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Price Lists', href: '/price-lists' },
  { label: 'Budget', href: '/budget' },
  { label: 'Reports', href: '/reports' },
];

const BACK_FALLBACKS: Record<string, string> = {
  '/': '/leads',
  '/leads': '/',
  '/opportunities': '/leads',
  '/quotations': '/opportunities',
  '/negotiations': '/quotations',
  '/sales-orders': '/negotiations',
  '/price-lists': '/quotations',
  '/approvals': '/quotations',
  '/budget': '/',
  '/reports': '/',
};

export function PageFlowBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { auth } = useRmoData();
  const role = auth?.role;

  if (isExternalRole(role)) {
    return null;
  }

  const visibleSteps = LIFECYCLE_STEPS.filter((step) => canAccessRoute(role, step.href));
  const visibleQuickLinks = QUICK_LINKS.filter((link) => canAccessRoute(role, link.href));

  const activeLifecycleIndex = visibleSteps.findIndex((s) => s.href === pathname);
  const rawFallback = BACK_FALLBACKS[pathname] ?? getDefaultRouteForRole(role);
  const fallbackRoute = canAccessRoute(role, rawFallback)
    ? rawFallback
    : getDefaultRouteForRole(role);

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(NAV_HISTORY_KEY);
        const history: string[] = raw ? JSON.parse(raw) : [];
        if (history.length >= 2) {
          const previousRoute = history[history.length - 2];
          sessionStorage.setItem(NAV_HISTORY_KEY, JSON.stringify(history.slice(0, -1)));
          if (previousRoute && previousRoute !== '/login' && canAccessRoute(role, previousRoute)) {
            router.back();
            return;
          }
        }
      } catch {
        // Ignore sessionStorage parse failures and use fallback route
      }
    }
    router.push(fallbackRoute);
  };

  return (
    <section
      aria-label="Page navigation and commercial workflow"
      data-testid="page-flow-bar"
      className="bg-white border border-[#d1d6cd] rounded-[8px] px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 shadow-2xs"
    >
      {/* Left: Standardized Back Button + Controlled Commercial Lifecycle Stepper */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={handleBack}
          data-testid="page-back-button"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#f4f5f4] hover:bg-[#e1e3de] border border-[#d1d6cd] text-xs font-semibold text-[#252925] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#2a5d34]" />
          <span>Back</span>
        </button>

        <span className="hidden sm:inline-block h-4 w-px bg-[#e1e3de]" aria-hidden="true" />

        <nav aria-label="Commercial lifecycle flow" className="flex flex-wrap items-center gap-1">
          {visibleSteps.map((step, index) => {
            const isCurrent = index === activeLifecycleIndex;
            const isCompleted = activeLifecycleIndex > -1 && index < activeLifecycleIndex;

            return (
              <React.Fragment key={step.href}>
                {index > 0 && (
                  <ChevronRight className="w-3 h-3 text-[#828c6f] shrink-0" aria-hidden="true" />
                )}
                <Link
                  href={step.href}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] sm:text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-[#2a5d34] text-white font-semibold'
                      : isCompleted
                      ? 'bg-[#e5ede1] text-[#2a5d34] hover:bg-[#d1dfc9]'
                      : 'bg-[#f4f5f4] text-[#656665] hover:bg-[#e1e3de] hover:text-[#252925]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-white text-[#2a5d34]'
                        : isCompleted
                        ? 'bg-[#2a5d34] text-white'
                        : 'bg-[#e1e3de] text-[#656665]'
                    }`}
                  >
                    {isCompleted ? <Check className="w-2.5 h-2.5" strokeWidth={2.5} /> : index + 1}
                  </span>
                  <span>{step.label}</span>
                </Link>
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right: Contextual Quick Links */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {visibleQuickLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`px-2 py-1 rounded-[6px] text-[11px] font-medium border transition-colors ${
                isActive
                  ? 'border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34] font-semibold'
                  : 'border-[#e1e3de] bg-[#f4f5f4] text-[#656665] hover:bg-[#e1e3de] hover:text-[#252925]'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
