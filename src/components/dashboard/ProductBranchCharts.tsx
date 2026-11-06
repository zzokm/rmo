'use client';

import React from 'react';

export function ProductBranchCharts() {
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
            <div className="w-[36px] h-[120px] bg-[#2a5d34] rounded-[8px]" />
          </div>

          {/* Footwear */}
          <div className="flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#252925] mb-1.5">$42.0k</span>
            <div className="w-[36px] h-[92px] bg-[#828c6f] rounded-[8px]" />
          </div>

          {/* Equipment */}
          <div className="flex flex-col items-center">
            <span className="text-[12px] font-bold text-[#252925] mb-1.5">$28.0k</span>
            <div className="w-[36px] h-[66px] bg-[#d9c3a6] rounded-[8px]" />
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2a5d34]" />
            <span>Apparel</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#828c6f]" />
            <span>Footwear</span>
          </div>
          <div className="flex items-center gap-1.5">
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
              />
            </svg>

            {/* Labels overlay around donut */}
            <span className="absolute left-[-4px] top-[32px] text-[11px] font-bold text-[#252925]">$41.4k</span>
            <span className="absolute right-[-4px] top-[32px] text-[11px] font-bold text-[#252925]">$33.0k</span>
            <span className="absolute bottom-[4px] left-[42px] text-[11px] font-bold text-white drop-shadow-xs">$54.0k</span>
          </div>

          <div className="flex flex-col">
            <span className="text-[22px] font-bold text-[#252925] leading-tight">
              $128.4k
            </span>
            <span className="text-[22px] font-bold text-[#252925] leading-tight">
              Total
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2a5d34]" />
            <span>Denver</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#828c6f]" />
            <span>Boulder</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d9c3a6]" />
            <span>Aspen</span>
          </div>
        </div>
      </div>

      {/* 3. Pipeline by Stage */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[14px] font-medium text-[#53604f]">
          Pipeline by Stage
        </h3>

        <div className="space-y-3.5 my-auto">
          {/* New */}
          <div>
            <div className="flex items-center justify-between text-[12px] text-[#252925] mb-1">
              <span>New</span>
              <span>$36k</span>
            </div>
            <div className="w-full h-[6px] bg-[#e1e3de] rounded-full overflow-hidden">
              <div className="w-[38%] h-full bg-[#2a5d34]" />
            </div>
          </div>

          {/* Qualified */}
          <div>
            <div className="flex items-center justify-between text-[12px] text-[#252925] mb-1">
              <span>Qualified</span>
              <span>$54k</span>
            </div>
            <div className="w-full h-[6px] bg-[#e1e3de] rounded-full overflow-hidden">
              <div className="w-[58%] h-full bg-[#2a5d34]" />
            </div>
          </div>

          {/* Proposal */}
          <div>
            <div className="flex items-center justify-between text-[12px] text-[#252925] mb-1">
              <span>Proposal</span>
              <span>$66k</span>
            </div>
            <div className="w-full h-[6px] bg-[#e1e3de] rounded-full overflow-hidden">
              <div className="w-[72%] h-full bg-[#2a5d34]" />
            </div>
          </div>

          {/* Negotiation */}
          <div>
            <div className="flex items-center justify-between text-[12px] text-[#252925] mb-1">
              <span>Negotiation</span>
              <span>$90k</span>
            </div>
            <div className="w-full h-[6px] bg-[#e1e3de] rounded-full overflow-hidden">
              <div className="w-[100%] h-full bg-[#2a5d34]" />
            </div>
          </div>
        </div>

        <div className="text-[12px] text-[#53604f] pt-1">
          Closed deals: 32 won · 18 lost
        </div>
      </div>
    </div>
  );
}
