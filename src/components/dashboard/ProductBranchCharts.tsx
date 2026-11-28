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
  LabelList,
} from 'recharts';
import { DashboardMetrics, formatCurrencyCompact } from '@/lib/metrics';

interface ProductBranchChartsProps {
  metrics: DashboardMetrics;
  branch?: string;
  productLine?: string;
}

interface BarTooltipPayloadItem {
  payload: {
    name: string;
    fullLabel: string;
    units: string;
  };
}

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: BarTooltipPayloadItem[];
}

function CustomBarTooltip({ active, payload }: CustomBarTooltipProps) {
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
}

interface PieTooltipPayloadItem {
  payload: {
    name: string;
    label: string;
    percent: string;
  };
}

interface CustomPieTooltipProps {
  active?: boolean;
  payload?: PieTooltipPayloadItem[];
}

function CustomPieTooltip({ active, payload }: CustomPieTooltipProps) {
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
}

const PRODUCT_COLORS: Record<string, string> = {
  Apparel: '#2a5d34',
  Footwear: '#828c6f',
  Equipment: '#d9c3a6',
};

const BRANCH_COLORS: Record<string, string> = {
  Denver: '#2a5d34',
  Boulder: '#828c6f',
  Aspen: '#d9c3a6',
};

export function ProductBranchCharts({
  metrics,
  branch = 'All branches',
  productLine = 'All product lines',
}: ProductBranchChartsProps) {
  const productData = metrics.salesByProduct.map((item) => ({
    name: item.name,
    value: Number((item.amount / 1000).toFixed(2)),
    color: PRODUCT_COLORS[item.name] ?? '#2a5d34',
    fullLabel: formatCurrencyCompact(item.amount),
    units: `${item.count} ${item.count === 1 ? 'order' : 'orders'}`,
  }));

  const maxProductVal = Math.max(1, ...productData.map((d) => d.value));

  const branchData = metrics.salesByBranch.map((item) => ({
    name: item.name,
    value: item.amount > 0 ? Number((item.amount / 1000).toFixed(2)) : 0,
    percent: `${item.percent.toFixed(0)}%`,
    color: BRANCH_COLORS[item.name] ?? '#2a5d34',
    label: formatCurrencyCompact(item.amount),
  }));

  const nonZeroBranchData = branchData.some((b) => b.value > 0)
    ? branchData
    : branchData.map((b) => ({ ...b, value: 1 }));

  const totalBranchAmount = metrics.salesByBranch.reduce((sum, b) => sum + b.amount, 0);
  const selectedBranchEntry =
    branch !== 'All branches'
      ? metrics.salesByBranch.find((b) => b.name === branch)
      : undefined;
  const branchTotalLabel = formatCurrencyCompact(
    selectedBranchEntry ? selectedBranchEntry.amount : totalBranchAmount
  );

  const maxStageAmount = Math.max(1, ...metrics.pipelineByStage.map((s) => s.amount));
  const pipelineStages = metrics.pipelineByStage.map((s) => ({
    label: s.stage,
    amount: formatCurrencyCompact(s.amount),
    width: `${Math.round((s.amount / maxStageAmount) * 100)}%`,
  }));

  const denverEntry = branchData.find((b) => b.name === 'Denver');
  const boulderEntry = branchData.find((b) => b.name === 'Boulder');
  const aspenEntry = branchData.find((b) => b.name === 'Aspen');

  const isDenver = branch === 'All branches' || branch === 'Denver';
  const isBoulder = branch === 'All branches' || branch === 'Boulder';
  const isAspen = branch === 'All branches' || branch === 'Aspen';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full lg:h-[270px] min-w-0">
      {/* 1. Sales by Product (Interactive Recharts BarChart) */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between min-w-0">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Product
        </h3>

        <div className="w-full h-[160px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productData} margin={{ top: 24, right: 12, left: 12, bottom: 0 }}>
              <XAxis dataKey="name" hide />
              <YAxis hide domain={[0, maxProductVal * 1.25]} />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'transparent' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={36}>
                <LabelList
                  dataKey="fullLabel"
                  position="top"
                  fill="#252925"
                  fontSize={12}
                  fontWeight={700}
                  offset={6}
                />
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
        </div>

        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-1">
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
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between min-w-0">
        <h3 className="text-[18px] font-bold text-[#252925]">
          Sales by Branch
        </h3>

        <div className="flex items-center justify-center gap-5 h-[160px]">
          <div className="relative w-[136px] h-[136px] flex items-center justify-center shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CustomPieTooltip />} />
                <Pie
                  data={nonZeroBranchData}
                  cx="50%"
                  cy="50%"
                  innerRadius={36}
                  outerRadius={56}
                  paddingAngle={1}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                >
                  {nonZeroBranchData.map((entry) => {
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

            <span className={`absolute left-[-12px] top-[30px] text-[11px] font-bold text-[#252925] pointer-events-none ${isBoulder ? 'opacity-100' : 'opacity-30'}`}>
              {boulderEntry?.label ?? '$0'}
            </span>
            <span className={`absolute right-[-14px] top-[30px] text-[11px] font-bold text-[#252925] pointer-events-none ${isAspen ? 'opacity-100' : 'opacity-30'}`}>
              {aspenEntry?.label ?? '$0'}
            </span>
            <span className={`absolute bottom-[-2px] text-[11px] font-bold text-[#252925] pointer-events-none ${isDenver ? 'opacity-100' : 'opacity-30'}`}>
              {denverEntry?.label ?? '$0'}
            </span>
          </div>

          <div className="flex flex-col text-left">
            <div className="text-[20px] font-bold text-[#252925] leading-tight">
              {branchTotalLabel}
            </div>
            <div className="text-[18px] font-bold text-[#252925] leading-tight">
              Total
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 text-[12px] text-[#252925] pt-1">
          <div className={`flex items-center gap-1.5 ${isDenver && branch === 'Denver' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#2a5d34]" />
            <span>Denver</span>
          </div>
          <div className={`flex items-center gap-1.5 ${isBoulder && branch === 'Boulder' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#828c6f]" />
            <span>Boulder</span>
          </div>
          <div className={`flex items-center gap-1.5 ${isAspen && branch === 'Aspen' ? 'font-bold' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full bg-[#d9c3a6]" />
            <span>Aspen</span>
          </div>
        </div>
      </div>

      {/* 3. Pipeline by Stage */}
      <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between min-w-0">
        <h3 className="text-[16px] font-normal text-[#252925]">
          Pipeline by Stage
        </h3>

        <div className="space-y-3 py-1">
          {pipelineStages.map((s) => (
            <div key={s.label} className="group cursor-pointer">
              <div className="flex items-center gap-3 text-[12px] text-[#252925] mb-1">
                <span className="font-normal">{s.label}</span>
                <span className="text-[#656665]">{s.amount}</span>
              </div>
              <div className="w-full bg-[#d1d6cd]/60 h-[7px] rounded-[2px] overflow-hidden">
                <div
                  className="bg-[#2a5d34] h-full rounded-[2px] transition-all duration-300"
                  style={{ width: s.width }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="text-[12px] text-[#656665] pt-1">
          Closed deals: {metrics.wonCount} won · {metrics.lostCount} lost
        </div>
      </div>
    </div>
  );
}
