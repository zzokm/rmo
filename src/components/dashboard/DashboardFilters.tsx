'use client';

import React, { useState } from 'react';
import { Calendar, Filter, ChevronDown, RefreshCw } from 'lucide-react';

interface DashboardFiltersProps {
  onFilterChange?: (filters: { branch: string; product: string; rep: string }) => void;
}

export function DashboardFilters({ onFilterChange }: DashboardFiltersProps) {
  const [branch, setBranch] = useState('All');
  const [product, setProduct] = useState('All');
  const [rep, setRep] = useState('All');

  const handleBranchChange = (val: string) => {
    setBranch(val);
    onFilterChange?.({ branch: val, product, rep });
  };

  const handleProductChange = (val: string) => {
    setProduct(val);
    onFilterChange?.({ branch, product: val, rep });
  };

  const handleRepChange = (val: string) => {
    setRep(val);
    onFilterChange?.({ branch, product, rep: val });
  };

  return (
    <div className="bg-white rounded-xl border border-[#e1e3de] p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {/* Date Range Selector */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#f4f5f4] border border-[#e1e3de] rounded-lg text-xs font-semibold text-[#252925]">
          <Calendar className="w-3.5 h-3.5 text-[#2a5d34]" />
          <span>Oct 1, 2026 → Oct 31, 2026</span>
          <span className="text-[10px] text-[#828c6f] font-normal">(FY26 Q4)</span>
        </div>

        {/* Branch / Region Select */}
        <div className="relative">
          <select
            value={branch}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="appearance-none bg-[#f4f5f4] hover:bg-[#eef0ee] text-xs font-medium text-[#252925] pl-3 pr-8 py-1.5 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none cursor-pointer"
          >
            <option value="All">All branches / regions</option>
            <option value="Denver">Denver (HQ)</option>
            <option value="Boulder">Boulder Branch</option>
            <option value="Aspen">Aspen Branch</option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#828c6f] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Product Line Select */}
        <div className="relative">
          <select
            value={product}
            onChange={(e) => handleProductChange(e.target.value)}
            className="appearance-none bg-[#f4f5f4] hover:bg-[#eef0ee] text-xs font-medium text-[#252925] pl-3 pr-8 py-1.5 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none cursor-pointer"
          >
            <option value="All">All product lines</option>
            <option value="Apparel">Apparel</option>
            <option value="Footwear">Footwear</option>
            <option value="Equipment">Equipment</option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#828c6f] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Representative Select */}
        <div className="relative">
          <select
            value={rep}
            onChange={(e) => handleRepChange(e.target.value)}
            className="appearance-none bg-[#f4f5f4] hover:bg-[#eef0ee] text-xs font-medium text-[#252925] pl-3 pr-8 py-1.5 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none cursor-pointer"
          >
            <option value="All">All Representatives</option>
            <option value="Alex Morgan">Alex Morgan (REP-001)</option>
            <option value="Jordan Lee">Jordan Lee (REP-002)</option>
            <option value="Sam Reyes">Sam Reyes (REP-003)</option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#828c6f] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-[#828c6f]">
        <span className="w-2 h-2 rounded-full bg-[#2a5d34] animate-pulse" />
        <span>Live Operational Feed · S&RO</span>
      </div>
    </div>
  );
}

