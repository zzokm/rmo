'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import {
  BarChart3,
  Calendar,
  Send,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Share2,
  TrendingUp,
  Building2,
  Boxes,
  ArrowRight,
} from 'lucide-react';

export default function ReportsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'reports' | 'forecast'>('reports');
  const [dateRange, setDateRange] = useState('Oct 1, 2026 → Oct 31, 2026');

  const reportRows = [
    {
      report: 'Revenue',
      breakdown: 'Selected period',
      result: '$128,400',
      tone: 'primary',
    },
    {
      report: 'Sales by Product',
      breakdown: 'Apparel / Footwear / Equipment',
      result: '$58,400 / $42,000 / $28,000',
      tone: 'neutral',
    },
    {
      report: 'Sales by Branch',
      breakdown: 'Denver / Boulder / Aspen',
      result: '$54,000 / $41,400 / $33,000',
      tone: 'neutral',
    },
    {
      report: 'Closed Won / Lost',
      breakdown: 'Outcome',
      result: '32 won / 18 lost',
      tone: 'success',
    },
    {
      report: 'Conversion Rate',
      breakdown: 'Closed / Total deals',
      result: '64%',
      tone: 'success',
    },
    {
      report: 'Pipeline Volume',
      breakdown: 'Open opportunities',
      result: '$85,000',
      tone: 'primary',
    },
    {
      report: 'Quota Attainment',
      breakdown: 'Target $150,000',
      result: '86%',
      tone: 'primary',
    },
  ];

  const handleTriggerHandoff = (dept: 'Finance' | 'Marketing' | 'SCM') => {
    if (dept === 'Finance') {
      toast('Daily Summary Sent to Finance', {
        message: 'Daily report with 24 closed deals ($45k earned) transmitted to Cost Control.',
        type: 'success',
      });
    } else if (dept === 'Marketing') {
      toast('Campaign Feedback Sent to Marketing', {
        message: 'Top product demand trends and apparel conversion metrics exported.',
        type: 'success',
      });
    } else {
      toast('Demand Forecast Dispatched to SCM', {
        message: 'Weighted forecast of $5,130 for 3 selected opportunities sent for procurement.',
        type: 'success',
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header breadcrumb="Sales / Reports" searchPlaceholder="Purchase orders" />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#e1e3de] gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">Reports</h1>
            <p className="text-xs text-[#656665] mt-1">
              Sales performance, pipeline analysis and revenue forecasting.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTriggerHandoff('SCM')}
              className="px-3.5 py-2 bg-[#2a5d34] hover:bg-[#234d2a] text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export for SCM</span>
            </button>
          </div>
        </div>

        {/* Tabs: Sales Reports, Forecast */}
        <div className="flex border-b border-[#e1e3de] gap-1">
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeTab === 'reports'
                ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                : 'border-transparent text-[#656665] hover:text-[#252925]'
            }`}
          >
            Sales Reports
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeTab === 'forecast'
                ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                : 'border-transparent text-[#656665] hover:text-[#252925]'
            }`}
          >
            Weighted Revenue Forecast
          </button>
        </div>

        {/* Filters Row from Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#f4f5f4] rounded-lg border border-[#e1e3de] font-semibold text-[#252925]">
              <Calendar className="w-3.5 h-3.5 text-[#2a5d34]" />
              <span>Oct 1, 2026 → Oct 31, 2026</span>
            </div>

            <select className="bg-[#f4f5f4] text-xs font-medium text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] cursor-pointer">
              <option>All branches / regions</option>
              <option>Denver (HQ)</option>
              <option>Boulder</option>
              <option>Aspen</option>
            </select>

            <select className="bg-[#f4f5f4] text-xs font-medium text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] cursor-pointer">
              <option>All product lines</option>
              <option>Apparel</option>
              <option>Footwear</option>
              <option>Equipment</option>
            </select>

            <select className="bg-[#f4f5f4] text-xs font-medium text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] cursor-pointer">
              <option>All Representatives</option>
              <option>Alex Morgan</option>
              <option>Jordan Lee</option>
              <option>Sam Reyes</option>
            </select>
          </div>

          <div className="text-[11px] text-[#828c6f]">Aggregated across 3 regional branches</div>
        </div>

        {/* Report Summary · Oct 1–31, 2026 Table matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#e1e3de] flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
              Report Summary · Oct 1–31, 2026
            </h3>
            <span className="text-[11px] text-[#2a5d34] font-semibold">
              Closed deals: 32 won · 18 lost
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                  <th className="py-3 px-4">Report</th>
                  <th className="py-3 px-4">Breakdown</th>
                  <th className="py-3 px-4 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f5f4]">
                {reportRows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-[#f4f5f4]/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-[#252925]">{r.report}</td>
                    <td className="py-3 px-4 text-[#656665]">{r.breakdown}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-[#252925]">
                      <span
                        className={
                          r.tone === 'primary'
                            ? 'text-[#2a5d34]'
                            : r.tone === 'success'
                            ? 'text-emerald-700'
                            : 'text-[#252925]'
                        }
                      >
                        {r.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Weighted Revenue Forecast Section matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#e1e3de] gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#252925]">Weighted Revenue Forecast</h3>
              <p className="text-xs text-[#828c6f] mt-0.5">
                Nov–Dec 2026 · 3 selected opportunities · SCM demand forecast
              </p>
            </div>
            <Badge tone="success" size="sm">
              Demand Model Active
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#f4f5f4] border border-[#e1e3de] space-y-1">
              <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
                Scope
              </span>
              <div className="text-sm font-bold text-[#252925]">
                Nov–Dec 2026 · 3 selected opportunities
              </div>
              <div className="text-[11px] text-[#656665]">High-probability deal subset</div>
            </div>

            <div className="p-4 rounded-xl bg-[#f4f5f4] border border-[#e1e3de] space-y-1">
              <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
                Total selected pipeline
              </span>
              <div className="text-xl font-black text-[#252925]">$11,420</div>
              <div className="text-[11px] text-[#656665]">Nominal face value</div>
            </div>

            <div className="p-4 rounded-xl bg-[#eef6f0] border border-[#cbe4d1] space-y-1">
              <span className="text-[10px] text-[#2a5d34] uppercase font-bold tracking-wider">
                Weighted Revenue Forecast
              </span>
              <div className="text-xl font-black text-[#2a5d34]">$5,130</div>
              <div className="text-[11px] text-[#2a5d34]/80">Expected realization (44.9%)</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#f4f5f4] border border-[#e1e3de] text-xs text-[#656665]">
            Expected revenue = Σ(deal value × probability) · Selected pipeline $11,420, not the full $246,000. Forecast shared with SCM for demand planning.
          </div>
        </div>

        {/* External Report Handoffs Card matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
            <div>
              <h3 className="text-sm font-bold text-[#252925]">External Report Handoffs</h3>
              <p className="text-xs text-[#656665] mt-0.5">
                Automated cross-functional data transfers with Finance, Marketing, and SCM.
              </p>
            </div>
            <Share2 className="w-4 h-4 text-[#828c6f]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Finance Handoff */}
            <div className="p-4 rounded-xl border border-[#e1e3de] bg-[#f4f5f4]/60 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-[#252925] block">Finance Handoff</span>
                <p className="text-xs text-[#656665] mt-1 leading-relaxed">
                  Daily sales summary (closed deals, won/lost, revenue earned, unrealized revenue). Sent daily at end of day.
                </p>
              </div>
              <button
                onClick={() => handleTriggerHandoff('Finance')}
                className="w-full py-1.5 px-3 bg-white hover:bg-[#f4f5f4] border border-[#e1e3de] rounded-lg text-xs font-semibold text-[#252925] transition-colors cursor-pointer"
              >
                Dispatch to Finance
              </button>
            </div>

            {/* Marketing Handoff */}
            <div className="p-4 rounded-xl border border-[#e1e3de] bg-[#f4f5f4]/60 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-[#252925] block">Marketing Handoff</span>
                <p className="text-xs text-[#656665] mt-1 leading-relaxed">
                  Campaign sales feedback (top products, sales volumes, demand trends). Sent at end of each campaign.
                </p>
              </div>
              <button
                onClick={() => handleTriggerHandoff('Marketing')}
                className="w-full py-1.5 px-3 bg-white hover:bg-[#f4f5f4] border border-[#e1e3de] rounded-lg text-xs font-semibold text-[#252925] transition-colors cursor-pointer"
              >
                Send Campaign Feedback
              </button>
            </div>

            {/* SCM Handoff */}
            <div className="p-4 rounded-xl border border-[#cbe4d1] bg-[#eef6f0]/70 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-[#2a5d34] block">SCM Logistics Handoff</span>
                <p className="text-xs text-[#2a5d34]/90 mt-1 leading-relaxed">
                  Sales forecast for demand planning. Sent on export.
                </p>
              </div>
              <button
                onClick={() => handleTriggerHandoff('SCM')}
                className="w-full py-1.5 px-3 bg-[#2a5d34] hover:bg-[#234d2a] text-white rounded-lg text-xs font-semibold transition-colors shadow-xs cursor-pointer"
              >
                Transmit Demand Forecast
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

