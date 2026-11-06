'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { MetricCards } from '@/components/dashboard/MetricCards';
import { PipelineChart } from '@/components/dashboard/PipelineChart';
import { ProductBranchCharts } from '@/components/dashboard/ProductBranchCharts';
import { RepQuotaTable } from '@/components/dashboard/RepQuotaTable';
import { RecentLeadsTable } from '@/components/dashboard/RecentLeadsTable';
import { DashboardFilters } from '@/components/dashboard/DashboardFilters';
import { useRmoData } from '@/lib/useStorage';

export default function DashboardPage() {
  const { leads, opportunities } = useRmoData();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLeads = searchQuery
    ? leads.filter(
        (l) =>
          l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.customerNeed.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : leads;

  return (
    <div className="flex-1 flex flex-col">
      <Header
        breadcrumb="Sales / Performance Dashboard"
        searchPlaceholder="Search pipeline, leads, orders…"
        onSearch={setSearchQuery}
      />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">
              Sales Performance Dashboard
            </h1>
            <p className="text-xs text-[#656665] mt-1">
              Real-time revenue metrics, stage probabilities and quota attainment tracking for S&RO.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-3 py-1 bg-white border border-[#e1e3de] rounded-lg text-[#252925] font-semibold">
              Fiscal Year: <span className="text-[#2a5d34]">FY2026</span>
            </span>
          </div>
        </div>

        {/* Dashboard Filters */}
        <DashboardFilters />

        {/* Key KPI Metric Cards */}
        <MetricCards />

        {/* Pipeline Stage Bar & SCM Forecast */}
        <PipelineChart />

        {/* Visual breakdowns */}
        <ProductBranchCharts />

        {/* Performance & Operations Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <RepQuotaTable />
          <RecentLeadsTable leads={filteredLeads} />
        </div>
      </main>
    </div>
  );
}
