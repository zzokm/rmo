'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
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
import { useRouter } from 'next/navigation';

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

  const handleLogout = () => {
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
      className={`h-screen bg-[#2a5d34] text-white flex flex-col justify-between shrink-0 select-none z-30 font-sans border-r border-[#234d2b] overflow-hidden ${
        isMobile ? 'w-full' : 'w-[256px] min-w-[256px] max-w-[256px]'
      }`}
    >
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Top Header: Logo + Toggle/Close */}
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
              className="text-white hover:text-[#d9c3a6] transition-colors p-1 cursor-pointer"
              aria-label="Navigation Menu"
            >
              <Menu className="w-5 h-5 text-white" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* Navigation items */}
        <nav className="px-3.5 space-y-1 mt-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={handleLinkClick}
                className={`flex items-center gap-2.5 px-3 h-[40px] rounded-[8px] text-[13px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#1c3e23] text-white font-semibold shadow-none'
                    : 'text-[#e1e3de] hover:bg-[#234e2c] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#d4dad0]'}`}
                  strokeWidth={1.8}
                />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Area */}
      <div className="p-4 border-t border-[#234d2b] shrink-0 bg-[#2a5d34]">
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
            onClick={handleLogout}
            title="Sign out / switch user"
            className="text-[#d4dad0] hover:text-white p-1 rounded hover:bg-[#1c3e23] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
