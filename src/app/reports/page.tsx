'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { useToast } from '@/components/ui/Toast';
import { Download, Filter, ChevronDown, Calendar } from 'lucide-react';

export default function ReportsPage() {
  const { auth } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'Sales Reports' | 'Forecast'>('Sales Reports');
  const [branch, setBranch] = useState('All branches / regions');
  const [productLine, setProductLine] = useState('All product lines');
  const [rep, setRep] = useState('All Representatives');

  const handleGenerateForecast = () => {
    toast('Forecast Generated', {
      message: 'Weighted revenue recalculated for Nov–Dec 2026.',
      type: 'success',
    });
  };

  const handleExportScm = () => {
    toast('Payload Exported', {
      message: 'SCM demand forecast synchronized successfully.',
      type: 'success',
    });
  };

  const summaryRows = [
    { report: 'Revenue', breakdown: 'Selected period', result: '$128,400' },
    { report: 'Sales by Product', breakdown: 'Apparel / Footwear / Equipment', result: '$58,400 / $42,000 / $28,000' },
    { report: 'Sales by Branch', breakdown: 'Denver / Boulder / Aspen', result: '$54,000 / $41,400 / $33,000' },
    { report: 'Closed Won / Lost', breakdown: 'Outcome', result: '32 won / 18 lost' },
    { report: 'Conversion Rate', breakdown: 'Selected period', result: '64%' },
    { report: 'pipeline volume', breakdown: 'open opportunities', result: '$85,000' },
    { report: 'Quota Attainment', breakdown: 'Target $150,000', result: '86%' },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Sales / Reports" searchPlaceholder="Search records..." />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-4">
        {/* Title & Action Icons */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <h1 className="text-[28px] font-bold text-[#252925] leading-tight">
              Reports
            </h1>
            <p className="text-[13px] text-[#656665] mt-0.5">
              Sales performance, pipeline analysis and revenue forecasting.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[#252925]">
            <button
              onClick={() => toast('Export Complete', { message: 'Reports PDF downloaded.' })}
              className="p-1.5 hover:bg-[#e1e3de] rounded transition-colors cursor-pointer"
              title="Download Report"
            >
              <Download className="w-5 h-5" />
            </button>
            <button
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
        <div className="grid grid-cols-4 gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Date Range
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925]">
              <span>Oct 1, 2026 → Oct 31, 2026</span>
              <Calendar className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Branch / Region
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{branch}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Product Line
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{productLine}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Representative
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{rep}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>
        </div>

        {/* Card 1: Report Summary */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#d1d6cd]">
            <span className="text-[14px] text-[#252925]">
              Report Summary · Oct 1–31, 2026
            </span>
          </div>

          <table className="w-full text-left text-[13px]">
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
                  className={`h-[42px] ${idx % 2 === 1 ? 'bg-[#e1e3de]/40' : 'bg-white'}`}
                >
                  <td className="px-4 font-medium">{row.report}</td>
                  <td className="px-4 text-[#656665]">{row.breakdown}</td>
                  <td className="px-4 text-right font-medium">{row.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Card 2: Weighted Revenue Forecast */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Weighted Revenue Forecast
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px]">
                  Sales Manager
                </span>
                <span className="text-[12px] text-[#656665]">
                  Nov–Dec 2026 · 3 selected opportunities · SCM demand forecast
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerateForecast}
                className="px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Generate forecast
              </button>
              <button
                type="button"
                onClick={handleExportScm}
                className="px-4 py-1.5 bg-white border border-[#252925] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Export for SCM
              </button>
            </div>
          </div>

          {/* Scope bar */}
          <div className="h-[36px] bg-[#e1e3de] rounded-[6px] px-3.5 flex items-center justify-between text-[13px] text-[#252925]">
            <span className="text-[#656665]">Scope</span>
            <span>Nov–Dec 2026 · 3 selected opportunities</span>
          </div>

          {/* Forecast Table */}
          <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
            <table className="w-full text-left text-[13px]">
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
                  <td className="px-4 font-medium">OPP-001</td>
                  <td className="px-4 text-right">$2,400</td>
                  <td className="px-4 text-right">75%</td>
                  <td className="px-4 text-right font-medium">$1,800</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">OPP-003</td>
                  <td className="px-4 text-right">$3,120</td>
                  <td className="px-4 text-right">50%</td>
                  <td className="px-4 text-right font-medium">$1,560</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">OPP-004</td>
                  <td className="px-4 text-right">$5,900</td>
                  <td className="px-4 text-right">30%</td>
                  <td className="px-4 text-right font-medium">$1,770</td>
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

          <div className="text-[12px] text-[#656665]">
            Expected revenue = Σ(deal value × probability) · Selected pipeline $11,420, not the full $246,000. Forecast shared with SCM for demand planning.
          </div>
        </div>

        {/* Card 3: External report handoffs */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-2">
          <h4 className="text-[14px] font-bold text-[#252925]">
            External report handoffs
          </h4>
          <ul className="text-[13px] text-[#252925] space-y-1 list-disc list-inside leading-relaxed">
            <li>Finance: Daily sales summary (closed deals, won/lost, revenue earned, unrealized revenue). Sent daily at end of day.</li>
            <li>Marketing: Campaign sales feedback (top products, sales volumes, demand trends). Sent at end of each campaign.</li>
            <li>SCM: Sales forecast for demand planning. Sent on export.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
