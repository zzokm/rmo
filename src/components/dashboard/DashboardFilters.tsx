'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export function DashboardFilters() {
  return (
    <div className="w-full flex flex-col gap-1.5">
      <div className="grid grid-cols-4 gap-4 w-full">
        {/* Date Range */}
        <div className="flex flex-col gap-1">
          <label className="text-[13px] font-medium text-[#252925]">
            Date Range
          </label>
          <div className="h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925]">
            <span>01 Oct 2026 → 30 Oct 2026</span>
          </div>
        </div>

        {/* Branch */}
        <div className="flex flex-col gap-1">
          <label className="text-[13px] font-medium text-[#252925]">
            Branch
          </label>
          <div className="h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
            <span>All branches</span>
            <ChevronDown className="w-4 h-4 text-[#252925]" />
          </div>
        </div>

        {/* Product Line */}
        <div className="flex flex-col gap-1">
          <label className="text-[13px] font-medium text-[#252925]">
            Product Line
          </label>
          <div className="h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
            <span>All product lines</span>
            <ChevronDown className="w-4 h-4 text-[#252925]" />
          </div>
        </div>

        {/* Sales Representative */}
        <div className="flex flex-col gap-1">
          <label className="text-[13px] font-medium text-[#252925]">
            Sales Representative
          </label>
          <div className="h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
            <span>All representatives</span>
            <ChevronDown className="w-4 h-4 text-[#252925]" />
          </div>
        </div>
      </div>

      <div className="text-[12px] text-[#656665] mt-1">
        Updated 30 Oct 2026, 10:42 · Example data
      </div>
    </div>
  );
}
