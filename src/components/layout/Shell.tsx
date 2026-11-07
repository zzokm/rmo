'use client';

import React from 'react';
import { Sidebar } from './Sidebar';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen w-screen bg-[#f4f5f4] flex font-sans antialiased text-[#252925] overflow-hidden">
      {/* Sidebar: Fixed size on viewport, does not scroll with content */}
      <Sidebar />

      {/* Main Content Area: Independently scrollable */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
