'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UserCheck,
  Target,
  FileSpreadsheet,
  Handshake,
  ShoppingBag,
  Tags,
  PiggyBank,
  BarChart3,
  Mountain,
  RotateCcw,
  LogOut,
} from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { resetAllToDemo } from '@/lib/storage';
import { useToast } from '../ui/Toast';

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: UserCheck },
  { name: 'Opportunities', href: '/opportunities', icon: Target },
  { name: 'Quotations', href: '/quotations', icon: FileSpreadsheet },
  { name: 'Negotiations', href: '/negotiations', icon: Handshake },
  { name: 'Sales Orders', href: '/sales-orders', icon: ShoppingBag },
  { name: 'Price Lists', href: '/price-lists', icon: Tags },
  { name: 'Annual Budget & Tracking', href: '/budget', icon: PiggyBank },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { auth, leads, opportunities } = useRmoData();
  const { toast } = useToast();

  const handleReset = () => {
    if (confirm('Reset all interactive data back to initial Figma demo state?')) {
      resetAllToDemo();
      toast('Demo data reset', { message: 'All records restored to original Figma values.' });
    }
  };

  return (
    <aside className="w-64 shrink-0 bg-[#252925] text-[#f4f5f4] flex flex-col h-screen sticky top-0 border-r border-[#383d38] select-none z-30">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 gap-3 border-b border-[#383d38]">
        <div className="w-9 h-9 rounded-lg bg-[#2a5d34] flex items-center justify-center text-white shadow-sm font-bold">
          <Mountain className="w-5 h-5 text-[#d9c3a6]" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-base tracking-wider text-white">RMO</span>
            <span className="text-[10px] px-1.5 py-0.2 bg-[#2a5d34]/40 text-[#d9c3a6] rounded border border-[#2a5d34]">
              v2.6
            </span>
          </div>
          <span className="text-[11px] text-[#828c6f] font-medium leading-tight">
            Sales & Revenue Ops
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold tracking-wider text-[#828c6f] uppercase">
          Workspace Navigation
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-[#2a5d34] text-white shadow-sm font-semibold'
                  : 'text-[#d4d7d0] hover:bg-[#2f342f] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-[#d9c3a6]' : 'text-[#828c6f] group-hover:text-white'
                  }`}
                />
                <span className="truncate">{item.name}</span>
              </div>

              {/* Dynamic Badges */}
              {item.name === 'Leads' && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-[#1b3b20] text-[#d9c3a6]' : 'bg-[#383d38] text-[#d4d7d0]'
                  }`}
                >
                  {leads.filter((l) => l.status === 'New').length} new
                </span>
              )}
              {item.name === 'Opportunities' && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-[#1b3b20] text-[#d9c3a6]' : 'bg-[#383d38] text-[#d4d7d0]'
                  }`}
                >
                  {opportunities.length}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Interactive Controls & User Card */}
      <div className="p-3 border-t border-[#383d38] bg-[#1f221f]/50 space-y-2">
        <button
          onClick={handleReset}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs text-[#828c6f] hover:text-white hover:bg-[#2f342f] rounded border border-[#383d38] transition-colors"
          title="Reset all mock data to original Figma demo state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>

        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#252925] border border-[#383d38]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-[#336046] flex items-center justify-center text-xs font-bold text-white shrink-0 border border-[#828c6f]">
              {auth.name
                ? auth.name
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                : 'SA'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-white truncate">{auth.name}</span>
              <span className="text-[10px] text-[#828c6f] truncate">{auth.email}</span>
            </div>
          </div>
          <Link
            href="/login"
            className="p-1 text-[#828c6f] hover:text-[#d9c3a6] rounded hover:bg-[#383d38] transition-colors"
            title="Switch User / Logout"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
