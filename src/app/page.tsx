'use client';

import React from 'react';
import { Header } from '@/components/layout/Header';
import { MetricCards } from '@/components/dashboard/MetricCards';
import { ProductBranchCharts } from '@/components/dashboard/ProductBranchCharts';
import { RepQuotaTable } from '@/components/dashboard/RepQuotaTable';
import { DashboardFilters } from '@/components/dashboard/DashboardFilters';

export default function DashboardPage() {
  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none">
      <Header
        breadcrumb="Sales / Dashboard"
        searchPlaceholder="Search records..."
      />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-4">
        {/* Page Title */}
        <div className="pt-1">
          <h1 className="text-[24px] font-bold text-[#2a5d34] leading-tight font-sans">
            Sales Performance Dashboard
          </h1>
        </div>

        {/* Dashboard Filters */}
        <DashboardFilters />

        {/* 6 Key KPI Cards */}
        <MetricCards />

        {/* 3 Middle Charts */}
        <ProductBranchCharts />

        {/* Bottom Section: Quota Attainment + Pipeline Forecast */}
        <RepQuotaTable />
      </main>
    </div>
  );
}
