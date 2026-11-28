'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { MetricCards } from '@/components/dashboard/MetricCards';
import { ProductBranchCharts } from '@/components/dashboard/ProductBranchCharts';
import { RepQuotaTable } from '@/components/dashboard/RepQuotaTable';
import { DashboardFilters } from '@/components/dashboard/DashboardFilters';

export default function DashboardPage() {
  const [dateRange, setDateRange] = useState('01 Oct 2026 → 30 Oct 2026');
  const [branch, setBranch] = useState('All branches');
  const [productLine, setProductLine] = useState('All product lines');
  const [rep, setRep] = useState('All representatives');

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none">
      <Header
        breadcrumb="Sales / Dashboard"
        searchPlaceholder="Search records..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Page Title */}
        <div className="pt-1">
          <h1 className="text-[24px] font-bold text-[#2a5d34] leading-tight font-sans">
            Sales Performance Dashboard
          </h1>
        </div>

        {/* Dashboard Filters */}
        <DashboardFilters
          dateRange={dateRange}
          setDateRange={setDateRange}
          branch={branch}
          setBranch={setBranch}
          productLine={productLine}
          setProductLine={setProductLine}
          rep={rep}
          setRep={setRep}
        />

        {/* 6 Key KPI Cards */}
        <MetricCards
          branch={branch}
          productLine={productLine}
          rep={rep}
          dateRange={dateRange}
        />

        {/* 3 Middle Charts */}
        <ProductBranchCharts
          branch={branch}
          productLine={productLine}
          rep={rep}
        />

        {/* Bottom Section: Quota Attainment + Pipeline Forecast */}
        <RepQuotaTable
          rep={rep}
          branch={branch}
        />
      </main>
    </div>
  );
}
