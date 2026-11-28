'use client';

import React from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { Info, Wallet } from 'lucide-react';

export default function FinanceOverviewPage() {
  const { budget, cancellations } = useRmoData();
  const approvedBudget = budget?.approvedBudget ?? budget?.requestedAmount ?? 350000;
  const utilization = budget?.budgetUtilization ?? 42.5;

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Finance / Overview & Budget" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Finance Overview &amp; Budget
            </h1>
            <p className="text-[13px] text-[#656665] mt-1">
              External Finance Cost Control workspace for FY2026 discount budgets and refund oversight.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#e5ede1] text-[#2a5d34] text-xs font-semibold self-start">
            <Wallet className="w-3.5 h-3.5" />
            Finance View
          </span>
        </div>

        <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-4 flex items-start gap-2.5 text-[#2a5d34]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-bold">Minimal Role Workspace:</span> Finance users review budget allocations and refund/cancellation queues without accessing sales leads or negotiation pipelines.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">FY2026 Budget Status</div>
            <div className="text-xl font-bold text-[#2a5d34] mt-1">
              {budget?.financeStatus || 'Approved'}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Approved Annual Budget</div>
            <div className="text-xl font-bold text-[#252925] mt-1">
              ${approvedBudget.toLocaleString()}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Current Utilization</div>
            <div className="text-xl font-bold text-[#252925] mt-1">{utilization}%</div>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3">
          <h2 className="text-[15px] font-bold text-[#252925]">
            Pending Cancellation &amp; Refund Requests ({cancellations.length})
          </h2>
          <div className="divide-y divide-[#e1e3de]">
            {cancellations.map((req) => (
              <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#252925]">
                    {req.id} · {req.orderId}
                  </div>
                  <div className="text-xs text-[#656665]">{req.reason}</div>
                </div>
                <span className="px-2.5 py-1 rounded-[4px] bg-[#f0e7d8] text-[#735020] text-xs font-medium self-start sm:self-auto">
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
