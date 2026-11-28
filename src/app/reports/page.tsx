'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useToast } from '@/components/ui/Toast';
import { Download, Filter, ChevronDown, Calendar, Check, RefreshCw } from 'lucide-react';
import { exportWarehouseDemandForecast } from '@/lib/export-warehouse';
import { useRmoData } from '@/lib/useStorage';
import { can } from '@/lib/permissions';
import { computeDailySummary } from '@/lib/finance-summary';
import { upsertDailySummary } from '@/lib/storage';

export default function ReportsPage() {
  const { toast } = useToast();
  const { auth, salesOrders, opportunities, dailySummaries } = useRmoData();
  const canGenerateSummary = can(auth?.role, 'generate_finance_summary');
  const latestSummary = dailySummaries[0];

  const handleGenerateDailySummary = () => {
    if (!canGenerateSummary) return;
    const summary = computeDailySummary({
      salesOrders,
      opportunities,
      generatedBy: auth?.name || 'Sales Manager',
    });
    upsertDailySummary(summary);
    toast('Daily Summary Generated', {
      message: `${summary.date}: ${summary.closedDealsCount} closed deals (${summary.wonCount}W/${summary.lostCount}L), $${summary.revenueEarned.toLocaleString()} earned.`,
      type: 'success',
    });
  };

  const [activeTab, setActiveTab] = useState<'Sales Reports' | 'Forecast'>('Sales Reports');
  const [dateRange, setDateRange] = useState('Oct 1, 2026 → Oct 31, 2026');
  const [branch, setBranch] = useState('All branches / regions');
  const [productLine, setProductLine] = useState('All product lines');
  const [rep, setRep] = useState('All Representatives');

  const [openDateMenu, setOpenDateMenu] = useState(false);
  const [openBranchMenu, setOpenBranchMenu] = useState(false);
  const [openProductMenu, setOpenProductMenu] = useState(false);
  const [openRepMenu, setOpenRepMenu] = useState(false);

  const dateRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);
  const productRef = useRef<HTMLDivElement>(null);
  const repRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) setOpenDateMenu(false);
      if (branchRef.current && !branchRef.current.contains(e.target as Node)) setOpenBranchMenu(false);
      if (productRef.current && !productRef.current.contains(e.target as Node)) setOpenProductMenu(false);
      if (repRef.current && !repRef.current.contains(e.target as Node)) setOpenRepMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dateOptions = [
    'Oct 1, 2026 → Oct 31, 2026',
    'Current Month (Nov 2026)',
    'Q3 2026 (Jul – Sep)',
    'FY2026 Year-to-Date',
  ];
  const branchOptions = ['All branches / regions', 'Denver', 'Boulder', 'Aspen'];
  const productOptions = ['All product lines', 'Apparel', 'Footwear', 'Equipment'];
  const repOptions = ['All Representatives', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes'];

  const handleGenerateForecast = () => {
    toast('Forecast Generated', {
      message: 'Weighted revenue recalculated for Nov–Dec 2026: $5,130 based on 3 active opportunities.',
      type: 'success',
    });
  };

  const handleExportWarehouse = () => {
    const count = exportWarehouseDemandForecast({ filename: 'Warehouse_Demand_Forecast_Nov_Dec_2026.csv' });
    toast('Warehouse Demand Forecast Exported', {
      message: `Downloaded Warehouse_Demand_Forecast_Nov_Dec_2026.csv (${count} SKU projections synchronized).`,
      type: 'success',
    });
  };

  // Dynamic summary rows
  let revVal = '$128,400';
  let quotaVal = '86%';
  let pipelineVal = '$85,000';
  let convVal = '64%';
  let wonLostVal = '32 won / 18 lost';

  if (rep === 'Alex Morgan' || branch === 'Denver') {
    revVal = '$54,000';
    quotaVal = '90%';
    pipelineVal = '$42,500';
    convVal = '72%';
    wonLostVal = '16 won / 6 lost';
  } else if (rep === 'Jordan Lee' || branch === 'Boulder') {
    revVal = '$41,400';
    quotaVal = '82.8%';
    pipelineVal = '$28,000';
    convVal = '62%';
    wonLostVal = '10 won / 6 lost';
  } else if (rep === 'Sam Reyes' || branch === 'Aspen') {
    revVal = '$33,000';
    quotaVal = '82.5%';
    pipelineVal = '$14,500';
    convVal = '58%';
    wonLostVal = '6 won / 6 lost';
  } else if (productLine === 'Apparel') {
    revVal = '$58,400';
    quotaVal = '88%';
    pipelineVal = '$38,000';
  } else if (productLine === 'Footwear') {
    revVal = '$42,000';
    quotaVal = '84%';
    pipelineVal = '$27,500';
  } else if (productLine === 'Equipment') {
    revVal = '$28,000';
    quotaVal = '81%';
    pipelineVal = '$19,500';
  }

  const summaryRows = [
    { report: 'Revenue', breakdown: 'Selected period', result: revVal },
    { report: 'Sales by Product', breakdown: 'Apparel / Footwear / Equipment', result: '$58,400 / $42,000 / $28,000' },
    { report: 'Sales by Branch', breakdown: 'Denver / Boulder / Aspen', result: '$54,000 / $41,400 / $33,000' },
    { report: 'Closed Won / Lost', breakdown: 'Outcome', result: wonLostVal },
    { report: 'Conversion Rate', breakdown: 'Selected period', result: convVal },
    { report: 'Pipeline Volume', breakdown: 'Open opportunities', result: pipelineVal },
    { report: 'Quota Attainment', breakdown: 'Target $150,000', result: quotaVal },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Sales / Reports" searchPlaceholder="Search records..." />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title & Action Icons */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#252925] leading-tight">
              Reports
            </h1>
            <p className="text-[12px] sm:text-[13px] text-[#656665] mt-0.5">
              Sales performance, pipeline analysis and revenue forecasting.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[#252925]">
            <button
              onClick={() => toast('Export Complete', { message: 'Reports PDF generated and downloaded.' })}
              className="p-1.5 hover:bg-[#e1e3de] rounded transition-colors cursor-pointer"
              title="Download Report"
            >
              <Download className="w-5 h-5" />
            </button>
            <button
              onClick={() => toast('Filter Active', { message: `${branch} · ${productLine} · ${rep}` })}
              className="p-1.5 hover:bg-[#e1e3de] rounded transition-colors cursor-pointer"
              title="Filter Reports"
            >
              <Filter className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#252925]">
          <button
            onClick={() => setActiveTab('Sales Reports')}
            className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              activeTab === 'Sales Reports'
                ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                : 'text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Sales Reports
          </button>
          <button
            onClick={() => setActiveTab('Forecast')}
            className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              activeTab === 'Forecast'
                ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                : 'text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Forecast
          </button>
        </div>

        {/* 4 Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
          <div ref={dateRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Date Range
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenDateMenu(!openDateMenu);
                setOpenBranchMenu(false);
                setOpenProductMenu(false);
                setOpenRepMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{dateRange}</span>
              <Calendar className="w-4 h-4 text-[#252925] opacity-70 shrink-0 ml-1" />
            </button>
            {openDateMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {dateOptions.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDateRange(d);
                      setOpenDateMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      dateRange === d ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span className="truncate">{d}</span>
                    {dateRange === d && <Check className="w-3.5 h-3.5 text-[#2a5d34] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={branchRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Branch / Region
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenBranchMenu(!openBranchMenu);
                setOpenProductMenu(false);
                setOpenRepMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{branch}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
            </button>
            {openBranchMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {branchOptions.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setBranch(b);
                      setOpenBranchMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      branch === b ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{b}</span>
                    {branch === b && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={productRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Product Line
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenProductMenu(!openProductMenu);
                setOpenBranchMenu(false);
                setOpenRepMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{productLine}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
            </button>
            {openProductMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {productOptions.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setProductLine(p);
                      setOpenProductMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      productLine === p ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{p}</span>
                    {productLine === p && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={repRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Representative
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenRepMenu(!openRepMenu);
                setOpenBranchMenu(false);
                setOpenProductMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{rep}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
            </button>
            {openRepMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {repOptions.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRep(r);
                      setOpenRepMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      rep === r ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{r}</span>
                    {rep === r && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card 1: Report Summary + Daily Sales Summary Report Header Strip */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#d1d6cd] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-[14px] text-[#252925]">
                Report Summary · Oct 1–31, 2026
              </span>
              {(branch !== 'All branches / regions' || rep !== 'All Representatives' || productLine !== 'All product lines') && (
                <span className="text-[11px] text-[#2a5d34] font-medium bg-[#e5ede1] px-2 py-0.5 rounded">
                  Filtered: {rep !== 'All Representatives' ? rep : branch !== 'All branches / regions' ? branch : productLine}
                </span>
              )}
            </div>

            {/* Inline Daily Sales Summary Strip */}
            <div
              data-testid="daily-sales-summary-strip"
              className="flex flex-wrap items-center gap-3 sm:gap-4 text-[12px]"
            >
              <span className="text-[#252925] font-medium">Daily Sales Summary Report</span>
              {latestSummary ? (
                <>
                  <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[11px] font-medium">
                    {latestSummary.status}
                  </span>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[#252925]">
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Closed Deals</div>
                      <div className="font-bold text-[12px] tabular-nums">{latestSummary.closedDealsCount}</div>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Won/Lost</div>
                      <div className="font-bold text-[12px] tabular-nums">
                        {latestSummary.wonCount}/{latestSummary.lostCount}
                      </div>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Revenue Earned</div>
                      <div className="font-bold text-[12px] tabular-nums">
                        ${latestSummary.revenueEarned.toLocaleString()}
                      </div>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Unrealized Revenue</div>
                      <div className="font-bold text-[12px] tabular-nums">
                        ${latestSummary.unrealizedRevenue.toLocaleString()}
                      </div>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Cash / Card</div>
                      <div className="font-bold text-[12px] tabular-nums">
                        ${latestSummary.cashReceipts.toLocaleString()} / ${latestSummary.cardReceipts.toLocaleString()}
                      </div>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] text-[#656665]">Sales Tax (14%)</div>
                      <div className="font-bold text-[12px] tabular-nums">
                        ${latestSummary.salesTax.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] text-[#656665]">
                    Report Date: {latestSummary.date}
                  </span>
                </>
              ) : (
                <span className="text-[11px] text-[#656665]">No daily summary generated yet.</span>
              )}
              {canGenerateSummary && (
                <button
                  type="button"
                  data-testid="generate-daily-summary-btn"
                  onClick={handleGenerateDailySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Generate now
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[500px] text-left text-[13px]">
              <thead>
                <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                  <th className="px-4 font-medium w-64">Report</th>
                  <th className="px-4 font-medium">Breakdown</th>
                  <th className="px-4 font-medium text-right w-64">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                {summaryRows.map((row, idx) => (
                  <tr
                    key={row.report}
                    className={`h-[42px] ${idx % 2 === 1 ? 'bg-[#e1e3de]/60' : 'bg-white'}`}
                  >
                    <td className="px-4 font-normal">{row.report}</td>
                    <td className="px-4 text-[#252925]">{row.breakdown}</td>
                    <td className="px-4 text-right font-normal">{row.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 2: Weighted Revenue Forecast */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                Weighted Revenue Forecast
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="px-2 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px]">
                  Sales Manager
                </span>
                <span className="text-[12px] text-[#656665]">
                  Nov–Dec 2026 · 3 selected opportunities · Warehouse demand forecast
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerateForecast}
                className="px-3.5 sm:px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Generate forecast
              </button>
              <button
                type="button"
                onClick={handleExportWarehouse}
                className="px-3.5 sm:px-4 py-1.5 bg-white border border-[#252925] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Export for Warehouse
              </button>
            </div>
          </div>

          {/* Scope bar */}
          <div className="min-h-[36px] bg-[#e1e3de] rounded-[6px] px-3.5 py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[13px] text-[#252925]">
            <span className="text-[#656665]">Scope</span>
            <span>Nov–Dec 2026 · 3 selected opportunities</span>
          </div>

          {/* Forecast Table */}
          <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[520px] text-left text-[13px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                    <th className="px-4 font-medium">Opportunity</th>
                    <th className="px-4 font-medium text-right w-36">Deal value</th>
                    <th className="px-4 font-medium text-right w-36">Probability</th>
                    <th className="px-4 font-medium text-right w-44">Weighted amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  <tr className="h-[44px]">
                    <td className="px-4 font-normal">OPP-001</td>
                    <td className="px-4 text-right">$2,400</td>
                    <td className="px-4 text-right">75%</td>
                    <td className="px-4 text-right font-normal">$1,800</td>
                  </tr>
                  <tr className="h-[44px] bg-[#e1e3de]/60">
                    <td className="px-4 font-normal">OPP-003</td>
                    <td className="px-4 text-right">$3,120</td>
                    <td className="px-4 text-right">50%</td>
                    <td className="px-4 text-right font-normal">$1,560</td>
                  </tr>
                  <tr className="h-[44px]">
                    <td className="px-4 font-normal">OPP-004</td>
                    <td className="px-4 text-right">$5,900</td>
                    <td className="px-4 text-right">30%</td>
                    <td className="px-4 text-right font-normal">$1,770</td>
                  </tr>
                  <tr className="h-[44px] bg-[#e5ede1]">
                    <td className="px-4 font-bold text-[#252925]">Total selected pipeline</td>
                    <td className="px-4 text-right font-bold text-[#252925]">$11,420</td>
                    <td className="px-4 text-right text-[#656665]">Weighted</td>
                    <td className="px-4 text-right font-bold text-[#2a5d34]">$5,130</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-[12px] text-[#656665]">
            Expected revenue = Σ(deal value × probability) · Selected pipeline $11,420, not the full $246,000. Forecast shared with Warehouse for demand planning.
          </div>
        </div>

        {/* Card 3: External report handoffs */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-2">
          <h4 className="text-[14px] font-bold text-[#252925]">
            External report handoffs
          </h4>
          <ul className="text-[13px] text-[#252925] space-y-1 list-disc list-inside leading-relaxed">
            <li>Finance: Daily sales summary (closed deals, won/lost, revenue earned, unrealized revenue). Sent daily at end of day.</li>
            <li>Marketing: Campaign sales feedback (top products, sales volumes, demand trends). Sent at end of each campaign.</li>
            <li>Warehousing: Sales forecast for demand planning. Sent on export.</li>
          </ul>
          <p className="text-[11px] text-[#656665] pt-1">
            Note: Daily sales summaries calculate sales tax at a flat 14% VAT on earned revenue; order payment method defaults to Card when unspecified.
          </p>
        </div>
      </main>
    </div>
  );
}
