'use client';

import React from 'react';

interface ProductBranchChartsProps {
  branch?: string;
  productLine?: string;
  rep?: string;
}

export function ProductBranchCharts({
  branch = 'All branches',
  productLine = 'All product lines',
}: ProductBranchChartsProps) {
  // Dynamic bar values
  const apparelHeight = productLine === 'All product lines' || productLine === 'Apparel' ? 'h-[120px]' : 'h-[60px] opacity-40';
  const footwearHeight = productLine === 'All product lines' || productLine === 'Footwear' ? 'h-[92px]' : 'h-[46px] opacity-40';
  const equipmentHeight = productLine === 'All product lines' || productLine === 'Equipment' ? 'h-[66px]' : 'h-[33px] opacity-40';

  // Branch highlights
  const isDenver = branch === 'All branches' || branch === 'Denver';
  const isBoulder = branch === 'All branches' || branch === 'Boulder';
  const isAspen = branch === 'All branches' || branch === 'Aspen';

  return (
    <div className="grid grid-cols-3 gap-4 w-full h-[270px]">
      {/* 1. Sales by Product */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Product
        </h3>

        {/* 3 Vertical Bars */}
        <div className="flex items-end justify-center gap-7 h-[148px] pt-4">
          {/* Apparel */}
          <div className="flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#252925] mb-1.5">$58.4k</span>
            <div className={`w-[36px] bg-[#2a5d34] rounded-[8px] transition-all duration-300 ${apparelHeight}`} />
          </div>

          {/* Footwear */}
          <div className="flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#252925] mb-1.5">$42.0k</span>
            <div className={`w-[36px] bg-[#828c6f] rounded-[8px] transition-all duration-300 ${footwearHeight}`} />
          </div>

          {/* Equipment */}
          <div className="flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#252925] mb-1.5">$28.0k</span>
            <div className={`w-[36px] bg-[#d9c3a6] rounded-[8px] transition-all duration-300 ${equipmentHeight}`} />
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-2">
          <div className={`flex items-center gap-1.5 ${productLine === 'Apparel' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#2a5d34]" />
            <span>Apparel</span>
          </div>
          <div className={`flex items-center gap-1.5 ${productLine === 'Footwear' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#828c6f]" />
            <span>Footwear</span>
          </div>
          <div className={`flex items-center gap-1.5 ${productLine === 'Equipment' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#d9c3a6]" />
            <span>Equipment</span>
          </div>
        </div>
      </div>

      {/* 2. Sales by Branch */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Branch
        </h3>

        {/* Donut Chart + Center Total */}
        <div className="flex items-center justify-center gap-6 h-[148px]">
          <div className="relative w-[130px] h-[130px] flex items-center justify-center">
            {/* SVG Donut */}
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              {/* Aspen - sand (26%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#d9c3a6"
                strokeWidth="16"
                strokeDasharray="238.7"
                strokeDashoffset="0"
                className={`transition-opacity duration-300 ${isAspen ? 'opacity-100' : 'opacity-20'}`}
              />
              {/* Boulder - sage (32%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#828c6f"
                strokeWidth="16"
                strokeDasharray="238.7"
                strokeDashoffset="62"
                className={`transition-opacity duration-300 ${isBoulder ? 'opacity-100' : 'opacity-20'}`}
              />
              {/* Denver - dark green (42%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#2a5d34"
                strokeWidth="16"
                strokeDasharray="238.7"
                strokeDashoffset="138"
                className={`transition-opacity duration-300 ${isDenver ? 'opacity-100' : 'opacity-20'}`}
              />
            </svg>

            {/* Labels overlay around donut */}
            <span className={`absolute left-[-4px] top-[32px] text-[11px] font-bold text-[#252925] ${isBoulder ? 'opacity-100' : 'opacity-30'}`}>$41.4k</span>
            <span className={`absolute right-[-4px] top-[32px] text-[11px] font-bold text-[#252925] ${isAspen ? 'opacity-100' : 'opacity-30'}`}>$33.0k</span>
            <span className={`absolute bottom-[-2px] text-[11px] font-bold text-[#252925] ${isDenver ? 'opacity-100' : 'opacity-30'}`}>$54.0k</span>
          </div>

          {/* Right Labels */}
          <div className="flex flex-col gap-2.5 text-[12px] text-[#252925]">
            <div className={`flex items-center gap-2 ${isDenver ? 'font-bold' : 'opacity-50'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-[#2a5d34]" />
              <span>Denver · $54.0k (42%)</span>
            </div>
            <div className={`flex items-center gap-2 ${isBoulder ? 'font-bold' : 'opacity-50'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-[#828c6f]" />
              <span>Boulder · $41.4k (32%)</span>
            </div>
            <div className={`flex items-center gap-2 ${isAspen ? 'font-bold' : 'opacity-50'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-[#d9c3a6]" />
              <span>Aspen · $33.0k (26%)</span>
            </div>
          </div>
        </div>

        {/* Total revenue footnote */}
        <div className="text-center text-[12px] text-[#656665] pt-2">
          Total: $128,400 across 3 locations
        </div>
      </div>

      {/* 3. Stage Breakdown */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Stage Breakdown
        </h3>

        {/* 4 Horizontal Stacked Bars */}
        <div className="space-y-2.5 py-1">
          {/* New */}
          <div>
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5">
              <span>New</span>
              <span>$36.0k (15%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#828c6f] h-full rounded-full transition-all duration-300" style={{ width: '15%' }} />
            </div>
          </div>

          {/* Qualified */}
          <div>
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5">
              <span>Qualified</span>
              <span>$52.0k (21%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#2a5d34] h-full rounded-full transition-all duration-300" style={{ width: '21%' }} />
            </div>
          </div>

          {/* Proposal */}
          <div>
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5">
              <span>Proposal</span>
              <span>$67.7k (28%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#d9c3a6] h-full rounded-full transition-all duration-300" style={{ width: '28%' }} />
            </div>
          </div>

          {/* Negotiation */}
          <div>
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5">
              <span>Negotiation</span>
              <span>$90.3k (36%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#2a5d34] h-full rounded-full transition-all duration-300" style={{ width: '36%' }} />
            </div>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="flex items-center justify-between text-[12px] text-[#252925] pt-2 border-t border-[#d1d6cd]">
          <span>Pipeline Conversion Rate</span>
          <span className="font-bold text-[#2a5d34]">64%</span>
        </div>
      </div>
    </div>
  );
}
