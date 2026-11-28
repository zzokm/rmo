'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Target,
  FileSpreadsheet,
  Handshake,
  PiggyBank,
  ShoppingBag,
  Tags,
  BarChart3,
  Menu,
  User,
  LogOut,
  X,
} from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { clearStoredAuth } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { useShell } from './Shell';

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: Users },
  { name: 'Opportunities', href: '/opportunities', icon: Target },
  { name: 'Quotations', href: '/quotations', icon: FileSpreadsheet },
  { name: 'Negotiations', href: '/negotiations', icon: Handshake },
  { name: 'Annual Budget & Tracking', href: '/budget', icon: PiggyBank },
  { name: 'Sales Orders', href: '/sales-orders', icon: ShoppingBag },
  { name: 'Price Lists', href: '/price-lists', icon: Tags },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
];

interface SidebarProps {
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ isMobile, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth } = useRmoData();
  const { toast } = useToast();
  const { isSidebarCollapsed, toggleSidebarCollapsed } = useShell();
  const [tooltip, setTooltip] = useState<{ label: string; top: number } | null>(null);

  const collapsed = !isMobile && isSidebarCollapsed;

  const handleLogout = () => {
    clearStoredAuth();
    toast('Signed Out', {
      message: 'Session cleared. Returning to sign in.',
      type: 'info',
    });
    onCloseMobile?.();
    router.push('/login');
  };

  const handleLinkClick = () => {
    if (isMobile) {
      onCloseMobile?.();
    }
  };

  return (
    <aside
      data-testid={isMobile ? 'mobile-sidebar' : 'desktop-sidebar'}
      data-collapsed={collapsed ? 'true' : 'false'}
      className={`h-screen bg-[#2a5d34] text-white flex flex-col justify-between shrink-0 select-none z-30 font-sans border-r border-[#234d2b] overflow-hidden transition-all duration-200 ${
        isMobile ? 'w-full' : collapsed ? 'w-[76px] lg:w-[76px]' : 'w-[256px] lg:w-[256px]'
      }`}
    >
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {/* Top Header: Logo + Toggle/Close */}
        {collapsed ? (
          <div className="shrink-0 flex flex-col items-center justify-center gap-2.5 py-3 px-2 border-b border-[#234d2b]/60">
            <Link
              href="/"
              onClick={handleLinkClick}
              title="Ridgeline Mountain Outfitters"
              aria-label="Ridgeline Mountain Outfitters Home"
              className="flex items-center justify-center w-10 h-10 rounded-[10px] bg-[#1c3e23] border border-[#3b7a48] hover:border-[#d9c3a6] transition-colors"
            >
              <svg viewBox="0 0 64 64" fill="none" className="w-7 h-7" aria-hidden="true">
                <path d="M10 47L26 20L36 36L43 26L54 47H10Z" fill="#D9C3A6" />
                <path d="M26 20L21 29L26 27L31 30L26 20Z" fill="#F4F5F4" />
                <path d="M43 26L39 33L43 31.5L47 34L43 26Z" fill="#F4F5F4" />
                <path d="M12 50.5H52" stroke="#D9C3A6" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </Link>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              className="text-white hover:text-[#d9c3a6] transition-colors p-1.5 rounded-md hover:bg-[#1c3e23] cursor-pointer"
              aria-label="Expand Navigation Sidebar"
              aria-expanded={false}
              title="Expand sidebar"
            >
              <Menu className="w-5 h-5 text-white" strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="h-[80px] sm:h-[96px] shrink-0 flex items-center justify-between px-5 pt-2">
            <Link href="/" onClick={handleLinkClick} className="flex items-center">
              <Image
                src="/rmo-logo-white.png"
                alt="Ridgeline Mountain Outfitters"
                width={140}
                height={56}
                priority
                className="object-contain h-[42px] sm:h-[48px] w-auto"
              />
            </Link>
            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="text-white hover:text-[#d9c3a6] transition-colors p-1.5 rounded-md hover:bg-[#1c3e23] cursor-pointer"
                aria-label="Close Navigation"
              >
                <X className="w-5 h-5 text-white" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                className="text-white hover:text-[#d9c3a6] transition-colors p-1.5 rounded-md hover:bg-[#1c3e23] cursor-pointer"
                aria-label="Collapse Navigation Sidebar"
                aria-expanded={true}
                title="Collapse sidebar"
              >
                <Menu className="w-5 h-5 text-white" strokeWidth={2} />
              </button>
            )}
          </div>
        )}

        {/* Navigation items */}
        <nav className={`space-y-1 mt-2 flex-1 ${collapsed ? 'px-2' : 'px-3.5'}`}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={handleLinkClick}
                aria-label={item.name}
                title={collapsed ? item.name : undefined}
                onMouseEnter={(e) => {
                  if (!collapsed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setTooltip({ label: item.name, top: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => {
                  if (collapsed) setTooltip(null);
                }}
                className={`flex items-center h-[40px] rounded-[8px] text-[13px] font-medium transition-all ${
                  collapsed ? 'justify-center px-0 w-11 mx-auto' : 'gap-2.5 px-3'
                } ${
                  isActive
                    ? 'bg-[#1c3e23] text-white font-semibold shadow-none'
                    : 'text-[#e1e3de] hover:bg-[#234e2c] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#d4dad0]'}`}
                  strokeWidth={1.8}
                />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Floating Fixed Tooltip when desktop sidebar is collapsed */}
      {collapsed && tooltip && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: 84 }}
          className="fixed -translate-y-1/2 z-50 pointer-events-none bg-[#1c3e23] text-white text-xs font-medium px-2.5 py-1.5 rounded-md shadow-lg border border-[#3b7a48] whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}

      {/* Bottom User Area */}
      <div className="p-3.5 border-t border-[#234d2b] shrink-0 bg-[#2a5d34]">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full bg-[#1c3e23] flex items-center justify-center shrink-0 border border-[#3b7a48]"
              title={`${auth?.name || 'Sarah Ahmed'} · ${auth?.role || 'Sales Manager'} (${auth?.email || 's.ahmed@rmo.com'})`}
            >
              <User className="w-4 h-4 text-[#d9c3a6]" />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out / switch user"
              aria-label="Sign out / switch user"
              className="text-[#d4dad0] hover:text-white p-1.5 rounded-md hover:bg-[#1c3e23] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between group">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#1c3e23] flex items-center justify-center shrink-0 border border-[#3b7a48]">
                <User className="w-4 h-4 text-[#d9c3a6]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[13px] font-semibold text-white truncate leading-tight">
                  {auth?.role || 'Sales Manager'}
                </span>
                <span className="text-[11px] text-[#d4dad0] truncate" title={auth?.email}>
                  {auth?.email || 's.ahmed@rmo.com'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out / switch user"
              aria-label="Sign out / switch user"
              className="text-[#d4dad0] hover:text-white p-1 rounded hover:bg-[#1c3e23] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
