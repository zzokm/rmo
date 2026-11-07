'use client';

import React, { useState, createContext, useContext } from 'react';
import { Sidebar } from './Sidebar';

interface MobileNavContextType {
  isMobileNavOpen: boolean;
  setIsMobileNavOpen: (open: boolean) => void;
  toggleMobileNav: () => void;
  closeMobileNav: () => void;
}

const MobileNavContext = createContext<MobileNavContextType>({
  isMobileNavOpen: false,
  setIsMobileNavOpen: () => {},
  toggleMobileNav: () => {},
  closeMobileNav: () => {},
});

export const useMobileNav = () => useContext(MobileNavContext);

export function Shell({ children }: { children: React.ReactNode }) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const toggleMobileNav = () => setIsMobileNavOpen((prev) => !prev);
  const closeMobileNav = () => setIsMobileNavOpen(false);

  return (
    <MobileNavContext.Provider
      value={{
        isMobileNavOpen,
        setIsMobileNavOpen,
        toggleMobileNav,
        closeMobileNav,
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
