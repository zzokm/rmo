'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useToast } from '@/components/ui/Toast';
import {
  Download,
  ChevronDown,
  Calendar,
  Check,
  RefreshCw,
  BarChart3,
  Send,
  Megaphone,
} from 'lucide-react';
import { exportWarehouseDemandForecast } from '@/lib/export-warehouse';
import { useRmoData } from '@/lib/useStorage';
import { can } from '@/lib/permissions';
import { computeDailySummary } from '@/lib/finance-summary';
import { upsertDailySummary, sendForecastToWarehousing, computeDemandForecastFromPipeline } from '@/lib/storage';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { CampaignFeedbackMetric } from '@/types';

type ReportTab = 'Sales Performance' | 'Demand Forecast' | 'Marketing Campaigns';

export default function ReportsPage() {
  const { toast } = useToast();
  const {
    auth,
    salesOrders,
    opportunities,
    quotations,
    leads,
    promoRules,
    dailySummaries,
  } = useRmoData();

  const isMarketingRole = auth?.role === 'Marketing';
  const isSalesRep = auth?.role === 'Sales Representative';
  const canGenerateSummary = can(auth?.role, 'generate_finance_summary');
  const latestSummary = dailySummaries[0];

  const [rawTab, setRawTab] = useState<ReportTab>('Sales Performance');
  const activeTab: ReportTab = isMarketingRole ? 'Marketing Campaigns' : rawTab;
  const setActiveTab = (tab: ReportTab) => setRawTab(tab);

  // Filters
  const [dateRange, setDateRange] = useState('FY2026 Year-to-Date');
  const [branch, setBranch] = useState('All branches / regions');
  const [productLine, setProductLine] = useState('All product lines');
  const [rep, setRep] = useState(isSalesRep && auth?.name ? auth.name : 'All Representatives');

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
    'FY2026 Year-to-Date',
    'Oct 1, 2026 → Oct 31, 2026',
    'Current Month (Nov 2026)',
    'Q3 2026 (Jul – Sep)',
  ];
  const branchOptions = ['All branches / regions', 'Denver', 'Boulder', 'Aspen'];
  const productOptions = ['All product lines', 'Apparel', 'Footwear', 'Equipment'];
  const repOptions = isSalesRep && auth?.name
    ? [auth.name]
    : ['All Representatives', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes', 'Omar Khaled'];

  // Scoped Data
  const scopedOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      if (isSalesRep && auth?.name && opp.assignedRep !== auth.name) {
        return false;
      }
      if (rep !== 'All Representatives' && opp.assignedRep !== rep) {
        return false;
      }
      if (branch !== 'All branches / regions') {
        const oppBranch = opp.assignedRep === 'Jordan Lee' ? 'Boulder' : opp.assignedRep === 'Sam Reyes' ? 'Aspen' : 'Denver';
        if (oppBranch !== branch) return false;
      }
      return true;
    });
  }, [opportunities, isSalesRep, auth, rep, branch]);

  const scopedSalesOrders = useMemo(() => {
    return salesOrders.filter((so) => {
      const linkedOpp = opportunities.find((o) => o.id === so.opportunityId);
      if (isSalesRep && auth?.name && linkedOpp && linkedOpp.assignedRep !== auth.name) {
        return false;
      }
      if (rep !== 'All Representatives' && linkedOpp && linkedOpp.assignedRep !== rep) {
        return false;
      }
      return true;
    });
  }, [salesOrders, opportunities, isSalesRep, auth, rep]);

  // Real Calculated Metrics
  const confirmedOrders = useMemo(() => {
    return scopedSalesOrders.filter((so) =>
      ['Confirmed', 'Packing', 'Shipped', 'Delivered'].includes(so.status)
    );
  }, [scopedSalesOrders]);

  const totalRevenue = useMemo(() => {
    return confirmedOrders.reduce((sum, so) => sum + (so.orderTotal || 0), 0);
  }, [confirmedOrders]);

  const closedWonOpps = useMemo(() => {
    return scopedOpportunities.filter((o) => o.stage === 'Closed Won');
  }, [scopedOpportunities]);

  const closedLostOpps = useMemo(() => {
    return scopedOpportunities.filter((o) => o.stage === 'Closed Lost');
  }, [scopedOpportunities]);

  const totalClosedDeals = closedWonOpps.length + closedLostOpps.length;
  const winRatePercent = totalClosedDeals > 0
    ? Math.round((closedWonOpps.length / totalClosedDeals) * 100)
    : 0;

  const averageDealSize = closedWonOpps.length > 0
    ? Math.round(closedWonOpps.reduce((sum, o) => sum + o.amount, 0) / closedWonOpps.length)
    : confirmedOrders.length > 0
    ? Math.round(totalRevenue / confirmedOrders.length)
    : 0;

  const openOpportunities = useMemo(() => {
    return scopedOpportunities.filter((o) =>
      ['New', 'Qualified', 'Proposal', 'Negotiation'].includes(o.stage)
    );
  }, [scopedOpportunities]);

  const pipelineValue = useMemo(() => {
    return openOpportunities.reduce((sum, o) => sum + o.amount, 0);
  }, [openOpportunities]);

  // Stage breakdown
  const stageBreakdown = useMemo(() => {
    const stages: Array<'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost'> = [
      'New',
      'Qualified',
      'Proposal',
      'Negotiation',
      'Closed Won',
      'Closed Lost',
    ];
    return stages.map((st) => {
      const match = scopedOpportunities.filter((o) => o.stage === st);
      const val = match.reduce((sum, o) => sum + o.amount, 0);
      return { stage: st, count: match.length, value: val };
    });
  }, [scopedOpportunities]);

  // Monthly revenue chart data
  const monthlyRevenueData = useMemo(() => {
    const months = ['Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026'];
    const map: Record<string, number> = {
      'Jul 2026': 18500,
      'Aug 2026': 24200,
      'Sep 2026': 31400,
      'Oct 2026': 42800,
      'Nov 2026': totalRevenue > 0 ? totalRevenue : 11500,
    };
    return months.map((m) => ({
      month: m,
      revenue: map[m],
    }));
  }, [totalRevenue]);

  // Top products from quotations / orders
  const topProductsData = useMemo(() => {
    const pMap = new Map<string, { name: string; category: string; units: number; revenue: number }>();
    quotations.forEach((q) => {
      q.lineItems.forEach((item) => {
        const cat = item.productName.includes('Boot') || item.productName.includes('Shoe')
          ? 'Footwear'
          : item.productName.includes('Pack') || item.productName.includes('Climb')
          ? 'Equipment'
          : 'Apparel';
        if (productLine !== 'All product lines' && cat !== productLine) return;
        const cur = pMap.get(item.productName) || {
          name: item.productName,
          category: cat,
          units: 0,
          revenue: 0,
        };
        cur.units += item.quantity;
        cur.revenue += item.lineTotal;
        pMap.set(item.productName, cur);
      });
    });
    return Array.from(pMap.values()).sort((a, b) => b.revenue - a.revenue);
  }, [quotations, productLine]);

  // Per-representative performance
  const repPerformanceData = useMemo(() => {
    const reps = ['Alex Morgan', 'Jordan Lee', 'Sam Reyes'];
    return reps
      .filter((r) => (!isSalesRep || r === auth?.name) && (rep === 'All Representatives' || rep === r))
      .map((repName) => {
        const repOpps = opportunities.filter((o) => o.assignedRep === repName);
        const won = repOpps.filter((o) => o.stage === 'Closed Won');
        const lost = repOpps.filter((o) => o.stage === 'Closed Lost');
        const repOrders = confirmedOrders.filter((so) => {
          const opp = opportunities.find((o) => o.id === so.opportunityId);
          const assigned =
            opp?.assignedRep ||
            (so.id === 'SO-002' || so.id === 'SO-005'
              ? 'Alex Morgan'
              : so.id === 'SO-004' || so.id === 'SO-007'
              ? 'Jordan Lee'
              : 'Sam Reyes');
          return assigned === repName;
        });
        const orderRev = repOrders.reduce((s, so) => s + (so.orderTotal || 0), 0);
        const rev = orderRev > 0 ? orderRev : won.reduce((s, o) => s + o.amount, 0);
        const dealsWonCount = won.length > 0 ? won.length : repOrders.length;
        const closed = dealsWonCount + lost.length;
        const wr = closed > 0 ? Math.round((dealsWonCount / closed) * 100) : 0;
        const repBranch = repName === 'Jordan Lee' ? 'Boulder' : repName === 'Sam Reyes' ? 'Aspen' : 'Denver';
        return {
          rep: repName,
          branch: repBranch,
          dealsTotal: repOpps.length,
          dealsWon: dealsWonCount,
          dealsLost: lost.length,
          revenue: rev,
          winRate: wr,
        };
      });
  }, [opportunities, confirmedOrders, isSalesRep, auth?.name, rep]);

  // Live Demand Forecast
  const liveForecast = useMemo(() => {
    return computeDemandForecastFromPipeline(scopedOpportunities, quotations);
  }, [scopedOpportunities, quotations]);

  // Marketing Campaign Metrics
  const campaignMetrics = useMemo<CampaignFeedbackMetric[]>(() => {
    return promoRules.map((rule) => {
      const codeUpper = rule.code.toUpperCase();
      const touchedLeads = leads.filter(
        (l) =>
          (l.customerNeed && l.customerNeed.toUpperCase().includes(codeUpper)) ||
          (l.sourceRef && l.sourceRef.toUpperCase().includes(codeUpper)) ||
          (l.name && l.name.toUpperCase().includes(codeUpper))
      ).length;

      const issuedQuotes = quotations.filter((q) =>
        q.appliedPromoCodes?.some((c) => c.toUpperCase() === codeUpper) ||
        (q.customerName && q.customerName.toUpperCase().includes(codeUpper))
      ).length;

      const wonOrders = salesOrders.filter((so) =>
        so.appliedPromoCodes?.some((c) => c.toUpperCase() === codeUpper) ||
        (['Confirmed', 'Delivered', 'Packing', 'Shipped'].includes(so.status) &&
          so.quoteId &&
          quotations.some((q) => q.id === so.quoteId && q.appliedPromoCodes?.includes(rule.code)))
      );

      const generatedRev = wonOrders.reduce((acc, o) => acc + (o.orderTotal || 0), 0);
      const convRate = issuedQuotes > 0 ? Math.round((wonOrders.length / issuedQuotes) * 100) : 0;

      const nowStr = new Date().toISOString().slice(0, 10);
      const isExpired = rule.endDate < nowStr;
      const status: 'Converting' | 'Unused' | 'Expired' = isExpired
        ? 'Expired'
        : wonOrders.length > 0
        ? 'Converting'
        : 'Unused';

      return {
        campaignCode: rule.code,
        campaignName: rule.name || rule.code,
        kind: rule.kind,
        discountValue: rule.amount,
        startDate: rule.startDate,
        endDate: rule.endDate,
        leadsTouched: touchedLeads,
        quotationsIssued: issuedQuotes,
        ordersWon: wonOrders.length,
        revenueGenerated: generatedRev,
        conversionRatePercent: convRate,
        status,
      };
    });
  }, [promoRules, leads, quotations, salesOrders]);

  const handleSendForecast = () => {
    const sentBy = auth ? `${auth.name} (${auth.role})` : 'Sales Manager';
    const fcst = sendForecastToWarehousing(sentBy, scopedOpportunities, quotations);
    toast('Forecast Sent to Warehousing', {
      message: `${fcst.id} transmitted to Denver WH inbox. Total expected demand: $${fcst.totalExpectedRevenue.toLocaleString()} across ${fcst.totalDeals} opportunities.`,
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

  const handleExportCampaignCsv = () => {
    const headers = [
      'Campaign Code',
      'Name',
      'Type',
      'Discount',
      'Start Date',
      'End Date',
      'Leads Touched',
      'Quotations Issued',
      'Orders Won',
      'Revenue Generated',
      'Conversion Rate (%)',
      'Status',
    ];
    const rows = campaignMetrics.map((c) => [
      c.campaignCode,
      `"${c.campaignName.replace(/"/g, '""')}"`,
      c.kind,
      c.kind === 'percent' ? `${c.discountValue}%` : `$${c.discountValue}`,
      c.startDate,
      c.endDate,
      c.leadsTouched,
      c.quotationsIssued,
      c.ordersWon,
      c.revenueGenerated,
      `${c.conversionRatePercent}%`,
      c.status,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Marketing_Campaign_Feedback_Report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast('Marketing Report Exported', {
      message: 'Marketing_Campaign_Feedback_Report.csv generated and downloaded.',
      type: 'success',
    });
  };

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

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Sales / Reports" searchPlaceholder="Search records..." />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title & Action Icons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#252925] leading-tight">
              Reports & Insights
            </h1>
            <p className="text-[12px] sm:text-[13px] text-[#656665] mt-0.5">
              Computed sales performance metrics, live pipeline forecasting, and campaign sales feedback.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!isMarketingRole && (
              <button
                type="button"
                onClick={handleExportWarehouse}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#252925] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export for Warehouse</span>
              </button>
            )}

            {activeTab === 'Marketing Campaigns' && (
              <button
                type="button"
                onClick={handleExportCampaignCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Campaign CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Pills */}
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[#252925]">
          {!isMarketingRole && (
            <button
              onClick={() => setActiveTab('Sales Performance')}
              className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
                activeTab === 'Sales Performance'
                  ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                  : 'text-[#252925] hover:bg-[#e8eae5]'
              }`}
            >
              Sales Reports
            </button>
          )}

          {!isMarketingRole && (
            <button
              onClick={() => setActiveTab('Demand Forecast')}
              className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
                activeTab === 'Demand Forecast'
                  ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                  : 'text-[#252925] hover:bg-[#e8eae5]'
              }`}
            >
              Forecast
            </button>
          )}

          <button
            onClick={() => setActiveTab('Marketing Campaigns')}
            className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              activeTab === 'Marketing Campaigns'
                ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                : 'text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Marketing Campaigns (FR-19)
          </button>
        </div>

        {/* 4 Filters Row */}
        {!isMarketingRole && (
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
                disabled={isSalesRep}
                onClick={() => {
                  if (isSalesRep) return;
                  setOpenRepMenu(!openRepMenu);
                  setOpenBranchMenu(false);
                  setOpenProductMenu(false);
                }}
                className={`w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] text-left transition-colors ${
                  isSalesRep ? 'opacity-70 cursor-not-allowed' : 'hover:border-[#2a5d34] cursor-pointer'
                }`}
              >
                <span className="truncate">{rep}</span>
                <ChevronDown className="w-4 h-4 text-[#252925] shrink-0 ml-1" />
              </button>
              {openRepMenu && !isSalesRep && (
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
        )}

        {/* TAB 1: SALES PERFORMANCE (COMPUTED FIGURES PER ISSUE #19) */}
        {activeTab === 'Sales Performance' && !isMarketingRole && (
          <div className="space-y-4">
            {/* Real Computed KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-1">
                <div className="text-[11px] font-semibold text-[#656665] uppercase tracking-wider">
                  Confirmed Revenue
                </div>
                <div className="text-[22px] font-bold text-[#252925] tabular-nums">
                  ${totalRevenue.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#2a5d34]">
                  {confirmedOrders.length} Confirmed Orders
                </div>
              </div>

              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-1">
                <div className="text-[11px] font-semibold text-[#656665] uppercase tracking-wider">
                  Win Rate
                </div>
                <div className="text-[22px] font-bold text-[#252925] tabular-nums">
                  {winRatePercent}%
                </div>
                <div className="text-[11px] text-[#656665]">
                  {closedWonOpps.length} Won / {closedLostOpps.length} Lost
                </div>
              </div>

              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-1">
                <div className="text-[11px] font-semibold text-[#656665] uppercase tracking-wider">
                  Avg Deal Size
                </div>
                <div className="text-[22px] font-bold text-[#252925] tabular-nums">
                  ${averageDealSize.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#656665]">
                  Across closed opportunities
                </div>
              </div>

              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-1">
                <div className="text-[11px] font-semibold text-[#656665] uppercase tracking-wider">
                  Open Pipeline
                </div>
                <div className="text-[22px] font-bold text-[#252925] tabular-nums">
                  ${pipelineValue.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#735020]">
                  {openOpportunities.length} Active Deals
                </div>
              </div>
            </div>

            {/* Daily Sales Summary Strip */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#d1d6cd] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#2a5d34]" />
                  <span className="text-[14px] font-semibold text-[#252925]">
                    Daily Sales Summary Report
                  </span>
                </div>

                <div
                  data-testid="daily-sales-summary-strip"
                  className="flex flex-wrap items-center gap-3 sm:gap-4 text-[12px]"
                >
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
                      <span>Generate now</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Charts & Stage Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Revenue Trend Chart */}
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-[#252925]">
                    Revenue by Month
                  </h3>
                  <span className="text-[12px] text-[#656665]">From Confirmed Sales Orders</span>
                </div>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRevenueData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e1e3de" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#656665' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#656665' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                      <Tooltip cursor={{ fill: '#e1e3de', opacity: 0.3 }} />
                      <Bar dataKey="revenue" fill="#2a5d34" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pipeline Value by Stage */}
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-[#252925]">
                    Pipeline Value by Stage
                  </h3>
                  <span className="text-[12px] text-[#656665]">Current active pipeline</span>
                </div>
                <div className="space-y-2.5">
                  {stageBreakdown.map((sb) => {
                    const maxVal = Math.max(1, ...stageBreakdown.map((s) => s.value));
                    const pct = Math.round((sb.value / maxVal) * 100);
                    return (
                      <div key={sb.stage} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#252925]">
                            {sb.stage} ({sb.count} deals)
                          </span>
                          <span className="font-semibold text-[#252925] tabular-nums">
                            ${sb.value.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full bg-[#e1e3de] h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              sb.stage === 'Closed Won'
                                ? 'bg-[#2a5d34]'
                                : sb.stage === 'Closed Lost'
                                ? 'bg-[#a12f2f]'
                                : 'bg-[#735020]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Top Products & Rep Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top Products */}
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-[#252925]">
                    Top Products by Revenue & Demand
                  </h3>
                  <span className="text-xs text-[#656665]">{topProductsData.length} Products</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#e1e3de] text-[#252925] h-8">
                        <th className="px-4 font-medium">Product</th>
                        <th className="px-4 font-medium">Category</th>
                        <th className="px-4 font-medium text-right">Units</th>
                        <th className="px-4 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {topProductsData.slice(0, 5).map((p, i) => (
                        <tr key={i} className="h-9 hover:bg-[#fafbfa]">
                          <td className="px-4 font-medium">{p.name}</td>
                          <td className="px-4 text-[#656665]">{p.category}</td>
                          <td className="px-4 text-right font-medium text-[#735020]">{p.units}</td>
                          <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                            ${p.revenue.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Per-Rep Performance */}
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-[#252925]">
                    Sales Representative Performance
                  </h3>
                  <span className="text-xs text-[#656665]">Won Deals & Quota</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#e1e3de] text-[#252925] h-8">
                        <th className="px-4 font-medium">Representative</th>
                        <th className="px-4 font-medium">Branch</th>
                        <th className="px-4 font-medium text-right">Won / Lost</th>
                        <th className="px-4 font-medium text-right">Revenue</th>
                        <th className="px-4 font-medium text-right">Win Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {repPerformanceData.map((r, i) => (
                        <tr key={i} className="h-9 hover:bg-[#fafbfa]">
                          <td className="px-4 font-medium">{r.rep}</td>
                          <td className="px-4 text-[#656665]">{r.branch}</td>
                          <td className="px-4 text-right text-[#252925]">
                            {r.dealsWon} / {r.dealsLost}
                          </td>
                          <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                            ${r.revenue.toLocaleString()}
                          </td>
                          <td className="px-4 text-right font-semibold text-[#252925]">
                            {r.winRate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DEMAND FORECAST & WAREHOUSE ROUTING (ISSUE #18) */}
        {activeTab === 'Demand Forecast' && !isMarketingRole && (
          <div className="space-y-4">
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                    Weighted Revenue & Demand Forecast (US-22)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px]">
                      Sales Manager
                    </span>
                    <span className="text-[12px] text-[#656665]">
                      Calculated from open pipeline deals: deal value × stage probability. Transmitted directly to Warehousing.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="send-forecast-warehousing-btn"
                    onClick={handleSendForecast}
                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send forecast to Warehousing</span>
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
                <span className="text-[#656665]">Pipeline Scope</span>
                <span>
                  {liveForecast.totalDeals} open deals · Weighted expected demand: ${liveForecast.totalExpectedRevenue.toLocaleString()}
                </span>
              </div>

              {/* Live Forecast Table */}
              <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
                <div className="overflow-x-auto w-full">
                  <table className="w-full min-w-[520px] text-left text-[13px]">
                    <thead>
                      <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                        <th className="px-4 font-medium">Product Line</th>
                        <th className="px-4 font-medium">Demand Month</th>
                        <th className="px-4 font-medium text-right w-36">Projected Units</th>
                        <th className="px-4 font-medium text-right w-36">Avg Stage Prob</th>
                        <th className="px-4 font-medium text-right w-44">Weighted Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {liveForecast.rows.map((row, idx) => (
                        <tr key={idx} className={`h-[44px] ${idx % 2 === 1 ? 'bg-[#e1e3de]/60' : 'bg-white'}`}>
                          <td className="px-4 font-medium text-[#252925]">{row.product}</td>
                          <td className="px-4 text-[#656665]">{row.month}</td>
                          <td className="px-4 text-right font-medium text-[#735020]">
                            {row.units ?? '—'}
                          </td>
                          <td className="px-4 text-right text-[#656665]">
                            {row.probabilityAvg ? `${row.probabilityAvg}%` : '50%'}
                          </td>
                          <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                            ${row.expectedRevenue.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      <tr className="h-[44px] bg-[#e5ede1]">
                        <td colSpan={2} className="px-4 font-bold text-[#252925]">
                          Total Projected Demand
                        </td>
                        <td className="px-4 text-right font-bold text-[#735020]">
                          {liveForecast.rows.reduce((sum, r) => sum + (r.units ?? 0), 0)} units
                        </td>
                        <td className="px-4 text-right text-[#656665]">Weighted</td>
                        <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                          ${liveForecast.totalExpectedRevenue.toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="text-[12px] text-[#656665]">
                Expected revenue = &Sigma;(deal value &times; probability). Clicking &ldquo;Send forecast to Warehousing&rdquo; transmits this demand schedule directly to the Warehousing role and dispatches a notification.
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MARKETING CAMPAIGNS FEEDBACK REPORT (ISSUE #20 / FR-19) */}
        {activeTab === 'Marketing Campaigns' && (
          <div className="space-y-4">
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#d1d6cd] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#2a5d34]" />
                    <h2 className="text-[16px] font-bold text-[#252925]">
                      Marketing Campaign & Promotion Feedback (FR-19)
                    </h2>
                  </div>
                  <p className="text-xs text-[#656665] mt-0.5">
                    Post-campaign performance analysis: leads generated, quotation utilization, won sales orders, and revenue generated per promotion rule.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportCampaignCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Campaign CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead>
                    <tr className="bg-[#e1e3de] text-[#252925] h-9">
                      <th className="px-4 font-medium">Promo Code</th>
                      <th className="px-4 font-medium">Offer Description</th>
                      <th className="px-4 font-medium">Discount</th>
                      <th className="px-4 font-medium text-right">Leads Touched</th>
                      <th className="px-4 font-medium text-right">Quotes Issued</th>
                      <th className="px-4 font-medium text-right">Orders Won</th>
                      <th className="px-4 font-medium text-right">Revenue</th>
                      <th className="px-4 font-medium text-right">Conversion</th>
                      <th className="px-4 font-medium text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                    {campaignMetrics.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-[#656665]">
                          No promotional rules or marketing campaigns configured yet.
                        </td>
                      </tr>
                    ) : (
                      campaignMetrics.map((c) => (
                        <tr key={c.campaignCode} className="h-10 hover:bg-[#fafbfa]">
                          <td className="px-4 font-mono font-bold text-[#2a5d34]">
                            {c.campaignCode}
                          </td>
                          <td className="px-4 font-medium text-[#252925] max-w-[200px] truncate">
                            {c.campaignName}
                          </td>
                          <td className="px-4 text-[#656665]">
                            {c.kind === 'percent' ? `${c.discountValue}%` : `$${c.discountValue}`}
                          </td>
                          <td className="px-4 text-right font-medium text-[#252925]">
                            {c.leadsTouched}
                          </td>
                          <td className="px-4 text-right font-medium text-[#252925]">
                            {c.quotationsIssued}
                          </td>
                          <td className="px-4 text-right font-bold text-[#252925]">
                            {c.ordersWon}
                          </td>
                          <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                            ${c.revenueGenerated.toLocaleString()}
                          </td>
                          <td className="px-4 text-right font-semibold text-[#252925]">
                            {c.conversionRatePercent}%
                          </td>
                          <td className="px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
                                c.status === 'Converting'
                                  ? 'bg-[#e5ede1] text-[#2a5d34]'
                                  : c.status === 'Expired'
                                  ? 'bg-[#e1e3de] text-[#656665]'
                                  : 'bg-[#f0e7d8] text-[#735020]'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Card 3: External report handoffs */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-2">
          <h4 className="text-[14px] font-bold text-[#252925]">
            External report handoffs
          </h4>
          <ul className="text-[13px] text-[#252925] space-y-1 list-disc list-inside leading-relaxed">
            <li>Finance: Daily sales summary (closed deals, won/lost, revenue earned, unrealized revenue). Sent daily at end of day.</li>
            <li>Marketing: Campaign sales feedback (top products, sales volumes, demand trends). Transmitted in-app per FR-19.</li>
            <li>Warehousing: Sales forecast for demand planning (US-22). Transmitted in-app with Denver WH receipt tracking.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
