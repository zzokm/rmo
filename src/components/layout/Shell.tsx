'use client';

import React, { useState, createContext, useContext, useSyncExternalStore, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';

const SIDEBAR_COLLAPSED_KEY = 'rmo_sidebar_collapsed';
const SIDEBAR_EVENT = 'rmo_sidebar_collapsed_change';
export const NAV_HISTORY_KEY = 'rmo_nav_history';

function readSidebarCollapsedSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function subscribeSidebarCollapsed(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(SIDEBAR_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

interface LayoutContextType {
  isMobileNavOpen: boolean;
  setIsMobileNavOpen: (open: boolean) => void;
  toggleMobileNav: () => void;
  closeMobileNav: () => void;
  isSidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
}

const MobileNavContext = createContext<LayoutContextType>({
  isMobileNavOpen: false,
  setIsMobileNavOpen: () => {},
  toggleMobileNav: () => {},
  closeMobileNav: () => {},
  isSidebarCollapsed: false,
  toggleSidebarCollapsed: () => {},
});

export const useMobileNav = () => useContext(MobileNavContext);
export const useShell = () => useContext(MobileNavContext);

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const isSidebarCollapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    readSidebarCollapsedSnapshot,
    getSidebarServerSnapshot
  );

  const toggleMobileNav = useCallback(() => setIsMobileNavOpen((prev) => !prev), []);
  const closeMobileNav = useCallback(() => setIsMobileNavOpen(false), []);

  const toggleSidebarCollapsed = useCallback(() => {
    if (typeof window === 'undefined') return;
    const next = !readSidebarCollapsedSnapshot();
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
    window.dispatchEvent(new CustomEvent(SIDEBAR_EVENT));
  }, []);

  // Record in-app protected navigation history in sessionStorage for reliable Back fallback detection
  useEffect(() => {
    if (typeof window === 'undefined' || !pathname || pathname === '/login') return;
    try {
      const raw = sessionStorage.getItem(NAV_HISTORY_KEY);
      const history: string[] = raw ? JSON.parse(raw) : [];
      if (history[history.length - 1] !== pathname) {
        const updated = [...history, pathname].slice(-20);
        sessionStorage.setItem(NAV_HISTORY_KEY, JSON.stringify(updated));
      }
    } catch {
      sessionStorage.setItem(NAV_HISTORY_KEY, JSON.stringify([pathname]));
    }
  }, [pathname]);

  return (
    <MobileNavContext.Provider
      value={{
        isMobileNavOpen,
        setIsMobileNavOpen,
        toggleMobileNav,
        closeMobileNav,
        isSidebarCollapsed,
        toggleSidebarCollapsed,
      }}
    >
      <div className="h-screen w-screen bg-[#f4f5f4] flex font-sans antialiased text-[#252925] overflow-hidden relative">
        {/* Desktop Sidebar: Visible on lg (>=1024px) screens */}
        <div className="hidden lg:flex shrink-0 h-full">
          <Sidebar />
        </div>

        {/* Mobile Slide-over Drawer: Visible only when open on < lg screens */}
        {isMobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
              onClick={closeMobileNav}
              aria-label="Close navigation overlay"
            />
            {/* Drawer */}
            <div className="relative z-50 w-[270px] max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200">
              <Sidebar isMobile onCloseMobile={closeMobileNav} />
            </div>
          </div>
        )}

        {/* Main Content Area: Independently scrollable */}
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden">
          {children}
        </div>
      </div>
    </MobileNavContext.Provider>
  );
}
