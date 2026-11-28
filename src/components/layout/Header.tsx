'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Bell, User, Check, X, ShieldCheck, ArrowRight, Tag, FileText, ShoppingBag, Users, Layers, Menu } from 'lucide-react';
import { useRmoData } from '@/lib/useStorage';
import { useMobileNav } from './Shell';

interface HeaderProps {
  breadcrumb: string;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
}

export function Header({
  breadcrumb,
  searchPlaceholder = 'Search records (e.g. QUO-001, Maya, SO-002)…',
  onSearch,
}: HeaderProps) {
  const router = useRouter();
  const { auth, leads, opportunities, quotation, salesOrders, products } = useRmoData();
  const { toggleMobileNav } = useMobileNav();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchVal(val);
    setIsSearchOpen(val.trim().length > 0);
    onSearch?.(val);
  };

  // Search filtering across all domains
  const q = searchVal.toLowerCase().trim();

  const matchedLeads = q
    ? leads.filter(
        (l) =>
          l.id.toLowerCase().includes(q) ||
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          (l.phone && l.phone.toLowerCase().includes(q)) ||
          l.customerNeed.toLowerCase().includes(q) ||
          String(l.estimatedValue).includes(q)
      )
    : [];

  const matchedOpps = q
    ? opportunities.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.assignedRep.toLowerCase().includes(q) ||
          String(o.amount).includes(q) ||
          o.stage.toLowerCase().includes(q)
      )
    : [];

  const matchedQuotes = q
    ? [quotation].filter(
        (quo) =>
          quo.id.toLowerCase().includes(q) ||
          quo.customerName.toLowerCase().includes(q) ||
          quo.opportunityId.toLowerCase().includes(q) ||
          String(quo.finalTotal).includes(q) ||
          quo.status.toLowerCase().includes(q)
      )
    : [];

  const matchedOrders = q
    ? salesOrders.filter(
        (so) =>
          so.id.toLowerCase().includes(q) ||
          so.customerName.toLowerCase().includes(q) ||
          so.quoteId.toLowerCase().includes(q) ||
          String(so.orderTotal).includes(q) ||
          so.status.toLowerCase().includes(q)
      )
    : [];

  const matchedProducts = q
    ? products.filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          String(p.basePrice).includes(q)
      )
    : [];

  const totalMatches =
    matchedLeads.length +
    matchedOpps.length +
    matchedQuotes.length +
    matchedOrders.length +
    matchedProducts.length;

  const handleSelectResult = (path: string) => {
    setIsSearchOpen(false);
    setSearchVal('');
    router.push(path);
  };

  return (
    <header className="h-16 bg-white border-b border-[#e1e3de] px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs select-none font-sans">
      {/* Left: Mobile hamburger + Breadcrumb */}
      <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
        <button
          type="button"
          onClick={toggleMobileNav}
          className="lg:hidden p-1.5 -ml-1 text-[#252925] hover:bg-[#f4f5f4] rounded-md transition-colors mr-0.5 cursor-pointer shrink-0"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5 text-[#252925]" />
        </button>
        <span className="text-[#656665] font-normal hidden sm:inline shrink-0">{breadcrumb.split('/')[0].trim()}</span>
        {breadcrumb.includes('/') && (
          <>
            <span className="text-[#828c6f] hidden sm:inline">/</span>
            <span className="text-[#252925] font-semibold truncate">
              {breadcrumb.substring(breadcrumb.indexOf('/') + 1).trim()}
            </span>
          </>
        )}
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Universal Search Field */}
        <div ref={searchContainerRef} className="relative w-36 sm:w-64 md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-[#828c6f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchVal}
            onChange={handleSearchChange}
            onFocus={() => {
              if (searchVal.trim().length > 0) setIsSearchOpen(true);
            }}
            placeholder={searchPlaceholder}
            className="w-full bg-[#f4f5f4] hover:bg-[#eef0ee] focus:bg-white text-xs sm:text-sm text-[#252925] pl-8 sm:pl-9 pr-7 sm:pr-8 py-1.5 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none focus:ring-1 focus:ring-[#2a5d34] transition-all placeholder:text-[#828c6f] truncate"
          />
          {searchVal && (
            <button
              onClick={() => {
                setSearchVal('');
                setIsSearchOpen(false);
                onSearch?.('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#828c6f] hover:text-[#252925] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Categorized Dropdown Search Overlay */}
          {isSearchOpen && (
            <div className="fixed sm:absolute top-16 sm:top-[42px] left-2 right-2 sm:left-auto sm:right-0 sm:w-[460px] bg-white border border-[#d1d6cd] rounded-[10px] shadow-2xl py-2 z-50 max-h-[460px] overflow-y-auto animate-in fade-in-50 duration-150">
              <div className="px-3.5 py-1.5 text-[11px] font-bold text-[#656665] uppercase tracking-wider flex items-center justify-between border-b border-[#f4f5f4]">
                <span>Search Results</span>
                <span>{totalMatches} found</span>
              </div>

              {totalMatches === 0 ? (
                <div className="p-6 text-center text-[#656665] text-[13px]">
                  No records matching &quot;{searchVal}&quot; across leads, opportunities, quotes, orders, or products.
                </div>
              ) : (
                <div className="divide-y divide-[#f4f5f4]">
                  {/* 1. Leads Section */}
                  {matchedLeads.length > 0 && (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                        <Users className="w-3 h-3" />
                        <span>Leads ({matchedLeads.length})</span>
                      </div>
                      {matchedLeads.slice(0, 4).map((lead) => (
                        <div
                          key={lead.id}
                          onClick={() => handleSelectResult('/leads')}
                          className="px-3.5 py-2 hover:bg-[#e5ede1]/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-[#252925] flex items-center gap-2">
                              <span>{lead.name}</span>
                              <span className="text-[11px] font-mono text-[#656665]">{lead.id}</span>
                            </div>
                            <div className="text-[11px] text-[#656665]">{lead.customerNeed} · {lead.email}</div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-medium bg-[#e1e3de] px-2 py-0.5 rounded text-[#252925]">
                              {lead.status}
                            </span>
                            <div className="text-[11px] text-[#2a5d34] font-semibold mt-0.5">
                              ${lead.estimatedValue.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 2. Opportunities Section */}
                  {matchedOpps.length > 0 && (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                        <Layers className="w-3 h-3" />
                        <span>Opportunities ({matchedOpps.length})</span>
                      </div>
                      {matchedOpps.slice(0, 4).map((opp) => (
                        <div
                          key={opp.id}
                          onClick={() => handleSelectResult('/opportunities')}
                          className="px-3.5 py-2 hover:bg-[#e5ede1]/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-[#252925] flex items-center gap-2">
                              <span>{opp.customerName}</span>
                              <span className="text-[11px] font-mono text-[#656665]">{opp.id}</span>
                            </div>
                            <div className="text-[11px] text-[#656665]">{opp.title}</div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-medium bg-[#e5ede1] text-[#2a5d34] px-2 py-0.5 rounded">
                              {opp.stage}
                            </span>
                            <div className="text-[12px] font-bold text-[#252925] mt-0.5">
                              ${opp.amount.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3. Quotations Section */}
                  {matchedQuotes.length > 0 && (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                        <FileText className="w-3 h-3" />
                        <span>Quotations</span>
                      </div>
                      {matchedQuotes.map((quo) => (
                        <div
                          key={quo.id}
                          onClick={() => handleSelectResult('/quotations')}
                          className="px-3.5 py-2 hover:bg-[#e5ede1]/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-[#252925] flex items-center gap-2">
                              <span>{quo.id} (Rev {quo.revisionNumber})</span>
                              <span className="text-[11px] text-[#656665]">· {quo.customerName}</span>
                            </div>
                            <div className="text-[11px] text-[#656665]">Linked: {quo.opportunityId} · {quo.priceListName}</div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-medium bg-[#e1e3de] px-2 py-0.5 rounded text-[#252925]">
                              {quo.status}
                            </span>
                            <div className="text-[12px] font-bold text-[#2a5d34] mt-0.5">
                              ${quo.finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 4. Sales Orders Section */}
                  {matchedOrders.length > 0 && (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                        <ShoppingBag className="w-3 h-3" />
                        <span>Sales Orders ({matchedOrders.length})</span>
                      </div>
                      {matchedOrders.map((so) => (
                        <div
                          key={so.id}
                          onClick={() => handleSelectResult('/sales-orders')}
                          className="px-3.5 py-2 hover:bg-[#e5ede1]/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-[#252925] flex items-center gap-2">
                              <span>{so.id}</span>
                              <span className="text-[11px] text-[#656665]">· {so.customerName}</span>
                            </div>
                            <div className="text-[11px] text-[#656665]">Created: {so.createdAt}</div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-medium bg-[#2a5d34] text-white px-2 py-0.5 rounded">
                              {so.status}
                            </span>
                            <div className="text-[12px] font-bold text-[#252925] mt-0.5">
                              ${so.orderTotal.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 5. Products Section */}
                  {matchedProducts.length > 0 && (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                        <Tag className="w-3 h-3" />
                        <span>Approved Products ({matchedProducts.length})</span>
                      </div>
                      {matchedProducts.slice(0, 4).map((p) => (
                        <div
                          key={p.sku}
                          onClick={() => handleSelectResult('/price-lists')}
                          className="px-3.5 py-2 hover:bg-[#e5ede1]/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div>
                            <div className="text-[13px] font-semibold text-[#252925] flex items-center gap-2">
                              <span>{p.name}</span>
                              <span className="text-[11px] font-mono text-[#656665]">({p.sku})</span>
                            </div>
                            <div className="text-[11px] text-[#656665]">{p.category} · Stock: {p.stock} units</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[12px] font-bold text-[#2a5d34]">
                              ${p.basePrice.toFixed(2)}
                            </div>
                            <span className="text-[10px] text-[#656665]">Trade: ${p.tradePrice?.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#252925] hover:bg-[#f4f5f4] transition-colors relative cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />
            {notifications.some((n) => n.unread) && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#a12f2f] rounded-full" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-32px)] sm:w-80 max-w-sm bg-white rounded-xl shadow-lg border border-[#e1e3de] py-2 z-50 animate-in fade-in-50 duration-150">
              <div className="px-4 py-2 border-b border-[#e1e3de] flex items-center justify-between">
                <span className="font-semibold text-sm text-[#252925]">Notifications</span>
                <button
                  onClick={markAllRead}
                  className="text-xs text-[#2a5d34] hover:underline font-medium cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#f4f5f4]">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 text-xs hover:bg-[#f4f5f4] transition-colors cursor-pointer ${
                      n.unread ? 'bg-[#e5ede1]/40' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[#252925]">{n.title}</span>
                      <span className="text-[10px] text-[#828c6f]">{n.time}</span>
                    </div>
                    <p className="text-[#656665] leading-relaxed">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Icon + Profile Popover */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            title={auth?.email || 'Account'}
            aria-label="User Profile"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-[#e1e3de] py-2 z-50 animate-in fade-in-50 duration-150">
              <div className="px-4 py-2.5 border-b border-[#e1e3de]">
                <div className="text-sm font-semibold text-[#252925] truncate">{auth?.name || 'Sarah Ahmed'}</div>
                <div className="text-xs text-[#656665] truncate">{auth?.email || 's.ahmed@rmo.com'}</div>
                <div className="text-[11px] text-[#2a5d34] font-medium mt-1">
                  {auth?.role || 'Sales Representative'} · {auth?.branch || 'Denver'}
                </div>
              </div>
              <div className="px-2 pt-1.5">
                <Link
                  href="/login"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium text-[#252925] hover:bg-[#f4f5f4] rounded-lg transition-colors"
                >
                  <span>Switch User / Sign Out</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#656665]" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
