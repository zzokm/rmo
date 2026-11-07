'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Calendar, Check } from 'lucide-react';

interface DashboardFiltersProps {
  dateRange: string;
  setDateRange: (val: string) => void;
  branch: string;
  setBranch: (val: string) => void;
  productLine: string;
  setProductLine: (val: string) => void;
  rep: string;
  setRep: (val: string) => void;
  onReset?: () => void;
}

export function DashboardFilters({
  dateRange,
  setDateRange,
  branch,
  setBranch,
  productLine,
  setProductLine,
  rep,
  setRep,
}: DashboardFiltersProps) {
  const [openDropdown, setOpenDropdown] = useState<'date' | 'branch' | 'product' | 'rep' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dateOptions = [
    '01 Oct 2026 → 30 Oct 2026',
    'Current Month (Nov 2026)',
    'Q3 2026 (Jul – Sep)',
    'FY2026 Year-to-Date',
  ];

  const branchOptions = ['All branches', 'Denver', 'Boulder', 'Aspen'];

  const productOptions = ['All product lines', 'Apparel', 'Footwear', 'Equipment'];

  const repOptions = ['All representatives', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes'];

  const isFiltered =
    dateRange !== '01 Oct 2026 → 30 Oct 2026' ||
    branch !== 'All branches' ||
    productLine !== 'All product lines' ||
    rep !== 'All representatives';

  return (
    <div ref={containerRef} className="w-full flex flex-col gap-1.5 relative">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
        {/* Date Range */}
        <div className="flex flex-col gap-1 relative">
          <label className="text-[13px] font-medium text-[#252925]">
            Date Range
          </label>
          <button
            type="button"
            onClick={() => setOpenDropdown(openDropdown === 'date' ? null : 'date')}
            className="h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
          >
            <span className="truncate">{dateRange}</span>
            <Calendar className="w-4 h-4 text-[#252925] shrink-0 ml-1 opacity-70" />
          </button>
          {openDropdown === 'date' && (
            <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30 animate-in fade-in-50 duration-100">
              {dateOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setDateRange(opt);
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                    dateRange === opt ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {dateRange === opt && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Branch */}
        <div className="flex flex-col gap-1 relative">
          <label className="text-[13px] font-medium text-[#252925]">
            Branch
          </label>
          <button
            type="button"
            onClick={() => setOpenDropdown(openDropdown === 'branch' ? null : 'branch')}
            className="h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
          >
            <span className="truncate">{branch}</span>
            <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
          </button>
          {openDropdown === 'branch' && (
            <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
              {branchOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setBranch(opt);
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                    branch === opt ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                  }`}
                >
                  <span>{opt}</span>
                  {branch === opt && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Line */}
        <div className="flex flex-col gap-1 relative">
          <label className="text-[13px] font-medium text-[#252925]">
            Product Line
          </label>
          <button
            type="button"
            onClick={() => setOpenDropdown(openDropdown === 'product' ? null : 'product')}
            className="h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
          >
            <span className="truncate">{productLine}</span>
            <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
          </button>
          {openDropdown === 'product' && (
            <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
              {productOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setProductLine(opt);
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                    productLine === opt ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                  }`}
                >
                  <span>{opt}</span>
                  {productLine === opt && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sales Representative */}
        <div className="flex flex-col gap-1 relative">
          <label className="text-[13px] font-medium text-[#252925]">
            Sales Representative
          </label>
          <button
            type="button"
            onClick={() => setOpenDropdown(openDropdown === 'rep' ? null : 'rep')}
            className="h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
          >
            <span className="truncate">{rep}</span>
            <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
          </button>
          {openDropdown === 'rep' && (
            <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
              {repOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setRep(opt);
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                    rep === opt ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                  }`}
                >
                  <span>{opt}</span>
                  {rep === opt && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-[12px] text-[#656665] mt-1">
        <span>Updated 30 Oct 2026, 10:42 · Example data</span>
        {isFiltered && (
          <button
            type="button"
            onClick={() => {
              setDateRange('01 Oct 2026 → 30 Oct 2026');
              setBranch('All branches');
              setProductLine('All product lines');
              setRep('All representatives');
            }}
            className="text-[#2a5d34] hover:underline font-medium cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}
