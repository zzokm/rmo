'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

interface ProductBranchChartsProps {
  branch?: string;
  productLine?: string;
  rep?: string;
}

export function ProductBranchCharts({
  branch = 'All branches',
  productLine = 'All product lines',
}: ProductBranchChartsProps) {
  // 1. Data for Sales by Product
  const productData = [
    { name: 'Apparel', value: 58.4, color: '#2a5d34', fullLabel: '$58.4k', units: '340 units' },
    { name: 'Footwear', value: 42.0, color: '#828c6f', fullLabel: '$42.0k', units: '210 units' },
    { name: 'Equipment', value: 28.0, color: '#d9c3a6', fullLabel: '$28.0k', units: '180 units' },
  ];

  // 2. Data for Sales by Branch
  const branchData = [
    { name: 'Denver', value: 54.0, percent: '42%', color: '#2a5d34', label: '$54.0k' },
    { name: 'Boulder', value: 41.4, percent: '32%', color: '#828c6f', label: '$41.4k' },
    { name: 'Aspen', value: 33.0, percent: '26%', color: '#d9c3a6', label: '$33.0k' },
  ];

  const isDenver = branch === 'All branches' || branch === 'Denver';
  const isBoulder = branch === 'All branches' || branch === 'Boulder';
  const isAspen = branch === 'All branches' || branch === 'Aspen';

  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-[#d1d6cd] px-3 py-2 rounded-[6px] shadow-sm text-[12px] z-50">
          <div className="font-bold text-[#252925]">{data.name}</div>
          <div className="text-[#2a5d34] font-semibold">{data.fullLabel}</div>
          <div className="text-[#656665] text-[11px]">{data.units}</div>
        </div>
      );
    }
    return null;
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-[#d1d6cd] px-3 py-2 rounded-[6px] shadow-sm text-[12px] z-50">
          <div className="font-bold text-[#252925]">{data.name} Branch</div>
          <div className="text-[#2a5d34] font-semibold">
            {data.label} ({data.percent})
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full lg:h-[270px]">
      {/* 1. Sales by Product (Interactive Recharts BarChart) */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Product
        </h3>

        {/* Recharts Bar Container */}
        <div className="w-full h-[148px] pt-2 relative">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productData} margin={{ top: 15, right: 10, left: 10, bottom: 0 }}>
              <XAxis dataKey="name" hide />
              <YAxis hide domain={[0, 70]} />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'transparent' }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={36}>
                {productData.map((entry) => {
                  const isDimmed =
                    productLine !== 'All product lines' && productLine !== entry.name;
                  return (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      opacity={isDimmed ? 0.35 : 1}
                      className="transition-all duration-300"
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Top text values overlay matching Figma positions */}
          <div className="absolute top-0 left-0 w-full flex justify-around pointer-events-none px-4">
            <span className="text-[12px] font-bold text-[#252925] w-[36px] text-center">$58.4k</span>
            <span className="text-[12px] font-bold text-[#252925] w-[36px] text-center">$42.0k</span>
            <span className="text-[12px] font-bold text-[#252925] w-[36px] text-center">$28.0k</span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-2 border-t border-[#f4f5f4]">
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

      {/* 2. Sales by Branch (Interactive Recharts PieChart Donut) */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Branch
        </h3>

        {/* Donut Chart + Center Total */}
        <div className="flex items-center justify-center gap-4 h-[148px]">
          <div className="relative w-[130px] h-[130px] flex items-center justify-center shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CustomPieTooltip />} />
                <Pie
                  data={branchData}
                  cx="50%"
                  cy="50%"
                  innerRadius={36}
                  outerRadius={56}
                  paddingAngle={2}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                >
                  {branchData.map((entry) => {
                    let isDim = false;
                    if (branch === 'Denver' && entry.name !== 'Denver') isDim = true;
                    if (branch === 'Boulder' && entry.name !== 'Boulder') isDim = true;
                    if (branch === 'Aspen' && entry.name !== 'Aspen') isDim = true;

                    return (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        opacity={isDim ? 0.25 : 1}
                        className="transition-opacity duration-300 outline-none"
                      />
                    );
                  })}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Labels overlay around donut matching Figma placement */}
            <span className={`absolute left-[-2px] top-[32px] text-[11px] font-bold text-[#252925] pointer-events-none ${isBoulder ? 'opacity-100' : 'opacity-30'}`}>$41.4k</span>
            <span className={`absolute right-[-2px] top-[32px] text-[11px] font-bold text-[#252925] pointer-events-none ${isAspen ? 'opacity-100' : 'opacity-30'}`}>$33.0k</span>
            <span className={`absolute bottom-[-2px] text-[11px] font-bold text-[#252925] pointer-events-none ${isDenver ? 'opacity-100' : 'opacity-30'}`}>$54.0k</span>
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
        <div className="text-center text-[12px] text-[#656665] pt-2 border-t border-[#f4f5f4]">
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
          <div className="group cursor-pointer">
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5 group-hover:font-semibold">
              <span>New</span>
              <span>$36.0k (15%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#828c6f] h-full rounded-full transition-all duration-300" style={{ width: '15%' }} />
            </div>
          </div>

          {/* Qualified */}
          <div className="group cursor-pointer">
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5 group-hover:font-semibold">
              <span>Qualified</span>
              <span>$52.0k (21%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#2a5d34] h-full rounded-full transition-all duration-300" style={{ width: '21%' }} />
            </div>
          </div>

          {/* Proposal */}
          <div className="group cursor-pointer">
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5 group-hover:font-semibold">
              <span>Proposal</span>
              <span>$67.7k (28%)</span>
            </div>
            <div className="w-full bg-[#f4f5f4] h-[10px] rounded-full overflow-hidden">
              <div className="bg-[#d9c3a6] h-full rounded-full transition-all duration-300" style={{ width: '28%' }} />
            </div>
          </div>

          {/* Negotiation */}
          <div className="group cursor-pointer">
            <div className="flex justify-between text-[11px] text-[#252925] mb-0.5 group-hover:font-semibold">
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
