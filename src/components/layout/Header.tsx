'use client';

import React, { useState } from 'react';
import { Search, Bell, User, Check, X, ShieldCheck } from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';

interface HeaderProps {
  breadcrumb: string;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
}

export function Header({
  breadcrumb,
  searchPlaceholder = 'Search records…',
  onSearch,
}: HeaderProps) {
  const { auth } = useRmoData();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [notifications, setNotifications] = useState([
    {
      id: '1',
      title: 'Quotation QUO-001 Updated',
      desc: 'Active revision 2 recorded. Ready for Sales Manager confirmation.',
      time: '12m ago',
      unread: true,
    },
    {
      id: '2',
      title: 'Warehousing Acknowledged',
      desc: 'SO-002 order fulfillment dispatch confirmed by external warehouse.',
      time: '1h ago',
      unread: true,
    },
    {
      id: '3',
      title: 'SCM Demand Plan Synced',
      desc: 'Nov–Dec 2026 forecast export prepared for SCM logistics team.',
      time: '3h ago',
      unread: false,
    },
  ]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchVal(e.target.value);
    onSearch?.(e.target.value);
  };

  return (
    <header className="h-16 bg-white border-b border-[#e1e3de] px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs">
      {/* Breadcrumb matching Figma */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-[#656665] font-normal">{breadcrumb.split('/')[0]}</span>
        {breadcrumb.includes('/') && (
          <>
            <span className="text-[#828c6f]">/</span>
            <span className="text-[#252925] font-semibold">
              {breadcrumb.substring(breadcrumb.indexOf('/') + 1).trim()}
            </span>
          </>
        )}
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center gap-4">
        {/* Search Field */}
        <div className="relative w-64 md:w-80">
          <Search className="w-4 h-4 text-[#828c6f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchVal}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            className="w-full bg-[#f4f5f4] hover:bg-[#eef0ee] focus:bg-white text-sm text-[#252925] pl-9 pr-4 py-1.5 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none focus:ring-1 focus:ring-[#2a5d34] transition-all placeholder:text-[#828c6f]"
          />
          {searchVal && (
            <button
              onClick={() => {
                setSearchVal('');
                onSearch?.('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#828c6f] hover:text-[#252925]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-9 h-9 rounded-lg border border-[#e1e3de] flex items-center justify-center text-[#252925] hover:bg-[#f4f5f4] transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {notifications.some((n) => n.unread) && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#b45309] rounded-full ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-[#e1e3de] p-3 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center justify-between pb-2 border-b border-[#e1e3de]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#252925]">System Notifications</span>
                  <span className="text-[10px] bg-[#2a5d34]/10 text-[#2a5d34] font-semibold px-1.5 py-0.2 rounded">
                    {notifications.filter((n) => n.unread).length} new
                  </span>
                </div>
                <button
                  onClick={markAllRead}
                  className="text-[11px] text-[#2a5d34] hover:underline font-medium"
                >
                  Mark read
                </button>
              </div>

              <div className="divide-y divide-[#f4f5f4] max-h-72 overflow-y-auto mt-1">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2 px-1 hover:bg-[#f4f5f4] rounded-md transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#252925]">{n.title}</span>
                      <span className="text-[10px] text-[#828c6f]">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#656665] mt-0.5">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#e1e3de]">
          <div className="w-8 h-8 rounded-full bg-[#eef6f0] border border-[#cbe4d1] flex items-center justify-center text-[#2a5d34] text-xs font-bold">
            <User className="w-4 h-4 text-[#2a5d34]" />
          </div>
          <div className="hidden lg:flex flex-col text-left">
            <span className="text-xs font-semibold text-[#252925] leading-tight">{auth.name}</span>
            <div className="flex items-center gap-1 text-[10px] text-[#828c6f]">
              <ShieldCheck className="w-3 h-3 text-[#2a5d34]" />
              <span>{auth.role}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

