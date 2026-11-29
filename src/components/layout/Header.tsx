'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  User,
  X,
  ArrowRight,
  Tag,
  FileText,
  ShoppingBag,
  Users,
  Layers,
  Menu,
  Check,
  CheckCheck,
  Clock,
  Building2,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRmoData } from '@/lib/useStorage';
import {
  clearStoredAuth,
  setStoredAuth,
  setRoleSwitchRedirectTarget,
  setSelectedQuotationId,
  resetAllToDemo,
} from '@/lib/storage';
import { getEffectiveQuotationStatus } from '@/lib/quotations';
import {
  getNotificationsForRole,
  isNotificationPending,
  isNotificationRead,
  markNotificationRead,
  markAllNotificationsRead,
} from '@/lib/notifications';
import { SEEDED_USERS, toAuthUser } from '@/lib/auth';
import { can, canAccessRoute, getDefaultRouteForRole } from '@/lib/permissions';
import { NotificationItem, SeededUser } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { useMobileNav } from './Shell';

export interface BreadcrumbItem {
  label: string;
  href: string;
}

interface HeaderProps {
  breadcrumb?: string;
  breadcrumbs?: BreadcrumbItem[];
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
}

type NotificationFilter = 'All' | 'Pending' | 'Read';

function resolveBreadcrumbHref(label: string): string {
  const clean = label.trim().toLowerCase();
  if (clean === 'sales' || clean === 'dashboard') return '/';
  if (clean === 'workspace' || clean === 'leads' || clean.includes('lead-')) return '/leads';
  if (clean === 'opportunities' || clean.includes('opp-')) return '/opportunities';
  if (clean === 'quotations' || clean.includes('quo-')) return '/quotations';
  if (clean === 'negotiations') return '/negotiations';
  if (clean.includes('budget')) return '/budget';
  if (clean === 'sales orders' || clean.includes('so-')) return '/sales-orders';
  if (clean === 'price lists') return '/price-lists';
  if (clean === 'reports') return '/reports';
  return '/';
}

function buildBreadcrumbItems(breadcrumb?: string, breadcrumbs?: BreadcrumbItem[]): BreadcrumbItem[] {
  if (breadcrumbs && breadcrumbs.length > 0) return breadcrumbs;
  if (!breadcrumb) return [{ label: 'Dashboard', href: '/' }];

  const rawParts = breadcrumb
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);

  const items: BreadcrumbItem[] = [];
  for (const part of rawParts) {
    if (part.includes('·')) {
      const subParts = part
        .split('·')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const sub of subParts) {
        items.push({ label: sub, href: resolveBreadcrumbHref(sub) });
      }
    } else {
      items.push({ label: part, href: resolveBreadcrumbHref(part) });
    }
  }

  return items.length > 0 ? items : [{ label: 'Dashboard', href: '/' }];
}

function getNotificationTypeLabel(type: string): string {
  switch (type) {
    case 'discount_approval':
      return 'Discount Approval';
    case 'legal_review':
      return 'Legal Review';
    case 'stock_reservation':
      return 'Stock Reservation';
    case 'quotation':
      return 'Quotations';
    case 'sales_order':
      return 'Sales Orders';
    case 'lead':
      return 'Leads';
    case 'opportunity':
      return 'Opportunities';
    case 'negotiation':
      return 'Negotiations';
    case 'budget':
      return 'Budget';
    case 'warehouse':
      return 'Warehouse';
    default:
      return type;
  }
}

function getSectionLabel(type: string, link: string): string {
  const cleanLink = link.split('?')[0];
  if (cleanLink === '/sales-orders') return 'Sales Orders';
  if (cleanLink === '/price-lists') return 'Price Lists';
  if (cleanLink === '/quotations') return 'Quotations';
  if (cleanLink === '/negotiations') return 'Negotiations';
  if (cleanLink === '/opportunities') return 'Opportunities';
  if (cleanLink === '/leads') return 'Leads';
  if (cleanLink === '/budget') return 'Budget';
  if (cleanLink === '/reports') return 'Reports';
  if (cleanLink === '/legal') return 'Legal Inbox';
  if (cleanLink === '/warehousing') return 'Warehousing';
  if (cleanLink === '/finance') return 'Finance';
  return getNotificationTypeLabel(type);
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getOutcomeBadgeClass(outcome: string): string {
  if (outcome === 'Approved' || outcome === 'Confirmed') {
    return 'bg-[#e5ede1] text-[#2a5d34] border border-[#2a5d34]/20';
  }
  if (outcome === 'Rejected') {
    return 'bg-[#fef2f2] text-[#a12f2f] border border-[#a12f2f]/20';
  }
  if (outcome === 'Redlined' || outcome === 'Shortage') {
    return 'bg-[#fef9c3] text-[#854d0e] border border-[#eab308]/30';
  }
  return 'bg-[#e1e3de] text-[#252925] border border-[#d1d6cd]';
}

export function Header({
  breadcrumb,
  breadcrumbs,
  searchPlaceholder = 'Search records (e.g. QUO-001, Maya, SO-002)…',
  onSearch,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const {
    auth,
    leads,
    opportunities,
    quotations,
    salesOrders,
    products,
    notifications,
  } = useRmoData();
  const { toggleMobileNav } = useMobileNav();

  const [showNotifications, setShowNotifications] = useState(false);
  const [dropdownFilter, setDropdownFilter] = useState<NotificationFilter>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalFilter, setModalFilter] = useState<NotificationFilter>('All');
  const [selectedNotifId, setSelectedNotifId] = useState<string | null>(null);

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const breadcrumbItems = useMemo(
    () => buildBreadcrumbItems(breadcrumb, breadcrumbs),
    [breadcrumb, breadcrumbs]
  );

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

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const roleNotifications = useMemo(
    () => getNotificationsForRole(notifications, auth?.role),
    [notifications, auth?.role]
  );

  const unreadCount = useMemo(
    () => roleNotifications.filter(isNotificationPending).length,
    [roleNotifications]
  );
  const readCount = roleNotifications.length - unreadCount;

  const filterList = (list: NotificationItem[], filter: NotificationFilter) => {
    if (filter === 'Pending') return list.filter(isNotificationPending);
    if (filter === 'Read') return list.filter(isNotificationRead);
    return list;
  };

  const dropdownNotifications = filterList(roleNotifications, dropdownFilter);
  const modalNotifications = filterList(roleNotifications, modalFilter);

  const activeModalNotif =
    roleNotifications.find((n) => n.id === selectedNotifId) ??
    modalNotifications[0] ??
    roleNotifications[0] ??
    null;

  const handleOpenNotification = (item: NotificationItem, initialFilter?: NotificationFilter) => {
    markNotificationRead(item.id);
    setSelectedNotifId(item.id);
    if (initialFilter) {
      setModalFilter(initialFilter);
    }
    setShowNotifications(false);
    setIsModalOpen(true);
  };

  const handleGoToNotification = (item: NotificationItem) => {
    markNotificationRead(item.id);
    setShowNotifications(false);
    setIsModalOpen(false);
    router.push(item.link);
  };

  const handleMarkAllRead = () => {
    markAllNotificationsRead(auth?.role);
    toast('All Notifications Read', {
      message: `All ${auth?.role ?? 'workspace'} alerts have been marked as read.`,
      type: 'info',
    });
  };

  const handleSignOut = () => {
    clearStoredAuth();
    setShowProfileMenu(false);
    toast('Signed Out', {
      message: 'Session cleared. Returning to sign in.',
      type: 'info',
    });
    router.push('/login');
  };

  const handleSwitchRole = (targetUser: SeededUser) => {
    const nextAuth = toAuthUser(targetUser);
    const hasAccess = canAccessRoute(nextAuth.role, pathname);
    const targetRoute = hasAccess ? null : getDefaultRouteForRole(nextAuth.role);

    // If target role cannot access current page, redirect directly to default page
    // skipping the restriction error view/toast.
    // If target role DOES have access (e.g. Sales Rep -> Manager/Director/Executive), keep current page without redirecting!
    if (targetRoute) {
      setRoleSwitchRedirectTarget(targetRoute);
      router.replace(targetRoute);
    } else {
      setRoleSwitchRedirectTarget(null);
    }

    setStoredAuth(nextAuth);
    setShowProfileMenu(false);
    toast('Role Switched', {
      message: `Switched to ${nextAuth.name} (${nextAuth.role}).`,
      type: 'info',
    });
  };

  const canSearchSales = can(auth?.role, 'search_sales_records');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchVal(val);
    setIsSearchOpen(val.trim().length > 0);
    onSearch?.(val);
  };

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
    ? quotations.filter(
        (quo) =>
          quo.id.toLowerCase().includes(q) ||
          quo.customerName.toLowerCase().includes(q) ||
          quo.opportunityId.toLowerCase().includes(q) ||
          String(quo.finalTotal).includes(q) ||
          getEffectiveQuotationStatus(quo).toLowerCase().includes(q)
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

  const handleSelectResult = (
    path: string,
    recordSelection?: { type: 'lead' | 'opp' | 'quote'; id: string }
  ) => {
    if (typeof window !== 'undefined' && recordSelection) {
      if (recordSelection.type === 'quote') {
        setSelectedQuotationId(recordSelection.id);
      } else {
        const key =
          recordSelection.type === 'lead' ? 'rmo_selected_lead_id' : 'rmo_selected_opp_id';
        sessionStorage.setItem(key, recordSelection.id);
      }
    }
    setIsSearchOpen(false);
    setSearchVal('');
    router.push(path);
  };

  return (
    <>
      <header className="h-16 bg-white border-b border-[#e1e3de] px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs select-none font-sans">
        {/* Left: Mobile hamburger + Clickable Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
          <button
            type="button"
            onClick={toggleMobileNav}
            className="lg:hidden p-1.5 -ml-1 text-[#252925] hover:bg-[#f4f5f4] rounded-md transition-colors mr-0.5 cursor-pointer shrink-0"
            aria-label="Open mobile navigation"
          >
            <Menu className="w-5 h-5 text-[#252925]" />
          </button>

          <ol className="flex items-center gap-1.5 min-w-0">
            {breadcrumbItems.map((item, idx) => {
              const isLast = idx === breadcrumbItems.length - 1;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  className={`flex items-center gap-1.5 min-w-0 ${
                    isLast ? 'flex' : 'hidden sm:flex shrink-0'
                  }`}
                >
                  {idx > 0 && (
                    <span className="text-[#828c6f] hidden sm:inline shrink-0" aria-hidden="true">
                      /
                    </span>
                  )}
                  {canAccessRoute(auth?.role, item.href) ? (
                    <Link
                      href={item.href}
                      className={`hover:underline hover:text-[#2a5d34] transition-colors truncate ${
                        isLast
                          ? 'text-[#252925] font-semibold'
                          : 'text-[#656665] font-normal'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      className={`truncate ${
                        isLast
                          ? 'text-[#252925] font-semibold'
                          : 'text-[#656665] font-normal'
                      }`}
                    >
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Center / Right controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Universal Search Field (internal sales roles only) */}
          {canSearchSales && (
          <div ref={searchContainerRef} className="relative w-32 sm:w-64 md:w-80 lg:w-96">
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
                type="button"
                onClick={() => {
                  setSearchVal('');
                  setIsSearchOpen(false);
                  onSearch?.('');
                }}
                aria-label="Clear search"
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
                    {matchedLeads.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                          <Users className="w-3 h-3" />
                          <span>Leads ({matchedLeads.length})</span>
                        </div>
                        {matchedLeads.slice(0, 4).map((lead) => (
                          <div
                            key={lead.id}
                            onClick={() =>
                              handleSelectResult('/leads', { type: 'lead', id: lead.id })
                            }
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

                    {matchedOpps.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                          <Layers className="w-3 h-3" />
                          <span>Opportunities ({matchedOpps.length})</span>
                        </div>
                        {matchedOpps.slice(0, 4).map((opp) => (
                          <div
                            key={opp.id}
                            onClick={() =>
                              handleSelectResult('/opportunities', { type: 'opp', id: opp.id })
                            }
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

                    {matchedQuotes.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[11px] font-semibold text-[#828c6f] flex items-center gap-1.5">
                          <FileText className="w-3 h-3" />
                          <span>Quotations ({matchedQuotes.length})</span>
                        </div>
                        {matchedQuotes.map((quo) => (
                          <div
                            key={quo.id}
                            onClick={() =>
                              handleSelectResult(`/quotations?quotationId=${quo.id}`, {
                                type: 'quote',
                                id: quo.id,
                              })
                            }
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
                                {getEffectiveQuotationStatus(quo)}
                              </span>
                              <div className="text-[12px] font-bold text-[#2a5d34] mt-0.5">
                                ${quo.finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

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
          )}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              data-testid="notifications-bell"
              onClick={() => {
                setShowNotifications((prev) => !prev);
                setShowProfileMenu(false);
              }}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#252925] hover:bg-[#f4f5f4] transition-colors relative cursor-pointer"
              title="Notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />
              {unreadCount > 0 && (
                <span
                  data-testid="notifications-unread-badge"
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#a12f2f] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none shadow-xs"
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Popover */}
            {showNotifications && (
              <div className="fixed sm:absolute top-16 sm:top-auto right-2 left-2 sm:left-auto sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-xl shadow-xl border border-[#d1d6cd] py-2 z-50 animate-in fade-in-50 duration-150">
                <div className="px-4 py-2 border-b border-[#e1e3de] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#252925]">Notifications</span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#e5ede1] text-[#2a5d34]">
                      {unreadCount} unread
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={unreadCount === 0}
                    className="text-xs text-[#2a5d34] hover:underline font-medium cursor-pointer disabled:opacity-40 disabled:cursor-default"
                  >
                    Mark all as read
                  </button>
                </div>

                {/* Dropdown Filter Tabs */}
                <div className="px-3 py-2 border-b border-[#f4f5f4] flex items-center gap-1.5">
                  {(['All', 'Pending', 'Read'] as NotificationFilter[]).map((filterOption) => {
                    const count =
                      filterOption === 'All'
                        ? roleNotifications.length
                        : filterOption === 'Pending'
                        ? unreadCount
                        : readCount;
                    return (
                      <button
                        key={filterOption}
                        type="button"
                        data-testid={`notifications-dropdown-filter-${filterOption.toLowerCase()}`}
                        onClick={() => setDropdownFilter(filterOption)}
                        className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-colors cursor-pointer ${
                          dropdownFilter === filterOption
                            ? 'bg-[#2a5d34] text-white font-semibold'
                            : 'bg-[#f4f5f4] text-[#656665] hover:bg-[#e1e3de] hover:text-[#252925]'
                        }`}
                      >
                        {filterOption} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#f4f5f4]">
                  {dropdownNotifications.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[#656665]">
                      No {dropdownFilter.toLowerCase()} notifications for {auth?.role ?? 'this role'}.
                    </div>
                  ) : (
                    dropdownNotifications.map((n) => {
                      const isPending = isNotificationPending(n);
                      return (
                        <div
                          key={n.id}
                          onClick={() =>
                            handleOpenNotification(n, dropdownFilter === 'Read' ? 'All' : dropdownFilter)
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenNotification(n, dropdownFilter === 'Read' ? 'All' : dropdownFilter);
                            }
                          }}
                          className={`w-full text-left p-3 text-xs hover:bg-[#f4f5f4] transition-colors cursor-pointer block ${
                            isPending ? 'bg-[#e5ede1]/40' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isPending && (
                                <span className="w-2 h-2 rounded-full bg-[#a12f2f] shrink-0" />
                              )}
                              <span className="font-semibold text-[#252925] truncate">{n.title}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {n.resolved && (
                                <span
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${getOutcomeBadgeClass(
                                    n.resolved.outcome
                                  )}`}
                                >
                                  {n.resolved.outcome}
                                </span>
                              )}
                              <span className="text-[10px] text-[#656665] bg-[#e1e3de] px-1.5 py-0.5 rounded">
                                {getNotificationTypeLabel(n.type)}
                              </span>
                            </div>
                          </div>
                          <p className="text-[#656665] leading-relaxed line-clamp-2">{n.body}</p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[#828c6f]">
                            <span className="truncate">
                              {n.itemId ? `${n.itemId} · ` : ''}
                              {formatNotificationTime(n.createdAt)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGoToNotification(n);
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#2a5d34] hover:underline shrink-0 cursor-pointer"
                            >
                              <span>Go to</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-3 pt-2 border-t border-[#e1e3de]">
                  <button
                    type="button"
                    onClick={() => {
                      const first = dropdownNotifications[0] ?? roleNotifications[0];
                      if (first) {
                        setSelectedNotifId(first.id);
                      }
                      setModalFilter(dropdownFilter);
                      setShowNotifications(false);
                      setIsModalOpen(true);
                    }}
                    className="w-full py-1.5 text-center text-xs font-semibold text-[#2a5d34] hover:bg-[#e5ede1]/60 rounded-lg transition-colors cursor-pointer"
                  >
                    Open Notifications Center
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Icon + Profile & Role Switcher Popover */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              data-testid="user-profile-button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowNotifications(false);
              }}
              className="h-9 px-2 rounded-lg flex items-center gap-2 text-[#252925] hover:bg-[#f4f5f4] border border-transparent hover:border-[#e1e3de] transition-colors cursor-pointer"
              title={auth?.email || 'Account'}
              aria-label="User Profile"
            >
              <User className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
              {auth?.role && (
                <span className="hidden md:inline-block text-xs font-medium text-[#2a5d34] bg-[#e5ede1] px-2 py-0.5 rounded-md max-w-[140px] truncate">
                  {auth.role}
                </span>
              )}
            </button>

            {showProfileMenu && (
              <div
                data-testid="user-profile-menu"
                className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1rem)] bg-white rounded-xl shadow-lg border border-[#e1e3de] py-2 z-50 animate-in fade-in-50 duration-150"
              >
                <div className="px-4 py-2.5 border-b border-[#e1e3de]">
                  <div className="text-sm font-semibold text-[#252925] truncate">{auth?.name}</div>
                  <div className="text-xs text-[#656665] truncate">{auth?.email}</div>
                  <div className="text-[11px] text-[#2a5d34] font-medium mt-1 truncate">
                    {auth?.role}
                    {auth?.branch ? ` · ${auth.branch}` : ''}
                  </div>
                </div>

                <div className="px-2 py-1.5 border-b border-[#e1e3de]">
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#828c6f]">
                    Switch Active Role
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-0.5">
                    {SEEDED_USERS.map((u) => {
                      const isCurrent = auth?.email.toLowerCase() === u.email.toLowerCase();
                      return (
                        <button
                          key={u.id}
                          type="button"
                          data-testid={`role-switch-${u.id}`}
                          onClick={() => handleSwitchRole(u)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-[#e5ede1]/80 text-[#2a5d34]'
                              : 'text-[#252925] hover:bg-[#f4f5f4]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{u.role}</div>
                            <div className="text-[11px] text-[#656665] truncate">
                              {u.name} · {u.branch}
                            </div>
                          </div>
                          {isCurrent && <Check className="w-3.5 h-3.5 text-[#2a5d34] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="px-2 pt-1.5 border-t border-[#e1e3de] space-y-0.5">
                  <button
                    type="button"
                    data-testid="reset-demo-data-btn"
                    onClick={() => {
                      resetAllToDemo();
                      setShowProfileMenu(false);
                      toast('Demo data restored to clean seed state');
                      window.location.reload();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-[#252925] hover:bg-[#f4f5f4] rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5 text-[#828c6f]" />
                      <span>Reset Demo Data</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-[#252925] hover:bg-[#f4f5f4] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Switch User / Sign Out</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#656665]" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Split-Pane Notifications Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notifications Center"
          data-testid="notifications-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/50 backdrop-blur-xs"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] bg-white rounded-xl border border-[#d1d6cd] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#e1e3de] bg-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#e5ede1] text-[#2a5d34] flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-[#252925] truncate">
                    Notifications Center
                  </h2>
                  <p className="text-[11px] text-[#656665] truncate">
                    {auth?.role ? `${auth.role} · ` : ''}
                    {unreadCount} pending · {roleNotifications.length} total alerts
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] text-xs font-medium bg-[#f4f5f4] hover:bg-[#e1e3de] text-[#252925] border border-[#d1d6cd] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-[#2a5d34]" />
                  <span className="hidden sm:inline">Mark all as read</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close notifications modal"
                  className="p-1.5 rounded-lg text-[#656665] hover:text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Split-pane Body */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              {/* Left Pane (~38% desktop): Filter + Compact Scrollable List */}
              <div
                data-testid="notifications-modal-list"
                className="w-full md:w-[38%] border-b md:border-b-0 md:border-r border-[#e1e3de] flex flex-col min-h-0 max-h-[34vh] md:max-h-none bg-white"
              >
                <div data-testid="notifications-modal-filter-row" className="p-3 border-b border-[#e1e3de] flex items-center gap-1.5 shrink-0 bg-[#f9faf9]">
                  {(['All', 'Pending', 'Read'] as NotificationFilter[]).map((filterOption) => {
                    const count =
                      filterOption === 'All'
                        ? roleNotifications.length
                        : filterOption === 'Pending'
                        ? unreadCount
                        : readCount;
                    return (
                      <button
                        key={filterOption}
                        type="button"
                        data-testid={`notifications-modal-filter-${filterOption.toLowerCase()}`}
                        onClick={() => setModalFilter(filterOption)}
                        className={`px-2.5 py-1 rounded-[6px] text-xs font-medium transition-colors cursor-pointer ${
                          modalFilter === filterOption
                            ? 'bg-[#2a5d34] text-white font-semibold'
                            : 'bg-white text-[#656665] border border-[#e1e3de] hover:bg-[#e1e3de]/60 hover:text-[#252925]'
                        }`}
                      >
                        {filterOption} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-[#f4f5f4]">
                  {modalNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#656665]">
                      No {modalFilter.toLowerCase()} notifications available.
                    </div>
                  ) : (
                    modalNotifications.map((item) => {
                      const isSelected = activeModalNotif?.id === item.id;
                      const isPending = isNotificationPending(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(item.id);
                            setSelectedNotifId(item.id);
                          }}
                          className={`w-full text-left p-3 transition-colors cursor-pointer block border-l-3 ${
                            isSelected
                              ? 'bg-[#e5ede1]/65 border-l-[#2a5d34]'
                              : isPending
                              ? 'bg-[#f4f5f4]/60 border-l-transparent hover:bg-[#f4f5f4]'
                              : 'bg-white border-l-transparent hover:bg-[#f4f5f4]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isPending && (
                                <span
                                  className="w-2 h-2 rounded-full bg-[#a12f2f] shrink-0"
                                  aria-label="Pending"
                                />
                              )}
                              <span className="text-xs font-semibold text-[#252925] truncate">
                                {item.title}
                              </span>
                            </div>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#e1e3de] text-[#252925] truncate">
                                {getNotificationTypeLabel(item.type)}
                              </span>
                              {item.resolved && (
                                <span
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${getOutcomeBadgeClass(
                                    item.resolved.outcome
                                  )}`}
                                >
                                  {item.resolved.outcome}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#828c6f] truncate shrink-0">
                              {formatNotificationTime(item.createdAt).split(',')[0]}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Pane (~62% desktop): Larger Detail View */}
              <div
                data-testid="notifications-modal-detail"
                className="w-full md:w-[62%] flex-1 overflow-y-auto p-4 sm:p-6 bg-[#f9faf9]/60"
              >
                {activeModalNotif ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold bg-[#e5ede1] text-[#2a5d34]">
                        <Building2 className="w-3.5 h-3.5" />
                        {getNotificationTypeLabel(activeModalNotif.type)}
                      </span>
                      {activeModalNotif.itemId && (
                        <span className="px-2.5 py-1 rounded-[6px] text-xs font-mono font-medium bg-[#e1e3de] text-[#252925]">
                          {activeModalNotif.itemId}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-[6px] text-xs font-medium ${
                          isNotificationPending(activeModalNotif)
                            ? 'bg-[#fef2f2] text-[#a12f2f] border border-[#a12f2f]/20'
                            : 'bg-white text-[#2a5d34] border border-[#d1d6cd]'
                        }`}
                      >
                        {isNotificationPending(activeModalNotif) ? 'Pending' : 'Read'}
                      </span>
                      {activeModalNotif.resolved && (
                        <span
                          data-testid="notification-resolved-outcome"
                          className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold ${getOutcomeBadgeClass(
                            activeModalNotif.resolved.outcome
                          )}`}
                        >
                          {activeModalNotif.resolved.outcome}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-[#252925] leading-snug">
                        {activeModalNotif.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#656665]">
                        {activeModalNotif.actor && (
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-[#828c6f]" />
                            {activeModalNotif.actor}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#828c6f]" />
                          {formatNotificationTime(activeModalNotif.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-[8px] border border-[#d1d6cd] bg-white p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-[#2a5d34] uppercase tracking-wide">
                        Details
                      </p>
                      <p className="text-sm text-[#252925] leading-relaxed">
                        {activeModalNotif.body}
                      </p>
                      {activeModalNotif.resolved && (
                        <div className="border-t border-[#e1e3de] pt-2.5 text-xs text-[#656665]">
                          Resolved as <strong className="text-[#252925]">{activeModalNotif.resolved.outcome}</strong> by{' '}
                          <span className="font-medium text-[#252925]">{activeModalNotif.resolved.by}</span> ·{' '}
                          {formatNotificationTime(activeModalNotif.resolved.at)}
                        </div>
                      )}
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        data-testid="notification-goto-button"
                        onClick={() => {
                          const targetLink =
                            activeModalNotif.link === '/quotations' &&
                            activeModalNotif.itemId?.startsWith('QUO-')
                              ? `/quotations?quotationId=${activeModalNotif.itemId}`
                              : activeModalNotif.link;
                          handleGoToNotification({ ...activeModalNotif, link: targetLink });
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[#2a5d34] hover:bg-[#224b2a] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <span>
                          Go to {getSectionLabel(activeModalNotif.type, activeModalNotif.link)}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-[#656665]">
                    Select a notification to view details.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
