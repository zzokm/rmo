'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { useToast } from '@/components/ui/Toast';
import { exportDailySummaryCsv } from '@/lib/finance-summary';
import { DailySummary } from '@/types';
import { Info, Wallet, FileSpreadsheet, Download, ArrowRight } from 'lucide-react';

export default function FinanceOverviewPage() {
  const { budget, cancellations, dailySummaries } = useRmoData();
  const { toast } = useToast();
  const approvedBudget = budget?.approvedBudget ?? budget?.requestedAmount ?? 350000;
  const utilization = budget?.budgetUtilization ?? 42.5;

  const handleExportCsv = (summary: DailySummary) => {
    const filename = exportDailySummaryCsv(summary);
    toast('Daily Summary Exported', {
      message: `Downloaded ${filename} for ${summary.date}.`,
      type: 'success',
    });
  };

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
              External Finance Cost Control workspace for daily sales reconciliation, FY2026 discount budgets, and refund oversight.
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
            <span className="font-bold">Minimal Role Workspace:</span> Finance users review daily sales &amp; payment summaries, budget allocations, and refund/cancellation queues without accessing sales leads or negotiation pipelines.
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
            <div className="text-xl font-bold text-[#252925] mt-1 tabular-nums">
              ${approvedBudget.toLocaleString()}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Current Utilization</div>
            <div className="text-xl font-bold text-[#252925] mt-1 tabular-nums">{utilization}%</div>
          </div>
        </div>

        {/* Finance Daily Summaries Inbox */}
        <section
          data-testid="finance-daily-summaries"
          className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#2a5d34]" />
              <h2 className="text-[16px] font-bold text-[#252925]">
                Daily Sales &amp; Payment Summaries ({dailySummaries.length})
              </h2>
            </div>
            <span className="text-[12px] text-[#656665]">
              Newest first · Bank reconciliation &amp; Cost Control feed
            </span>
          </div>

          {dailySummaries.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-[#656665] border border-dashed border-[#d1d6cd] rounded-[6px]">
              No daily summaries have been generated yet.
            </div>
          ) : (
            <div className="divide-y divide-[#e1e3de]">
              {dailySummaries.map((summary) => (
                <div
                  key={summary.date}
                  data-testid={`finance-summary-row-${summary.date}`}
                  className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/finance/summaries/${summary.date}`}
                        className="text-[14px] font-bold text-[#2a5d34] hover:underline"
                      >
                        {summary.date}
                      </Link>
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#e5ede1] text-[#2a5d34] text-[11px] font-semibold">
                        {summary.status}
                      </span>
                      <span className="text-[11px] text-[#656665]">
                        Generated by {summary.generatedBy}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-[#252925] tabular-nums">
                      <span>
                        Closed: <strong>{summary.closedDealsCount}</strong> ({summary.wonCount}W / {summary.lostCount}L)
                      </span>
                      <span>
                        Revenue: <strong>${summary.revenueEarned.toLocaleString()}</strong>
                      </span>
                      <span>
                        Unrealized: <strong>${summary.unrealizedRevenue.toLocaleString()}</strong>
                      </span>
                      <span>
                        Cash: <strong>${summary.cashReceipts.toLocaleString()}</strong> · Card:{' '}
                        <strong>${summary.cardReceipts.toLocaleString()}</strong>
                      </span>
                      <span>
                        Tax (14%): <strong>${summary.salesTax.toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/finance/summaries/${summary.date}`}
                      data-testid={`view-summary-${summary.date}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] border border-[#d1d6cd] hover:border-[#2a5d34] text-[12px] font-medium text-[#252925] bg-white hover:bg-[#f4f5f4] transition-colors"
                    >
                      View Summary
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleExportCsv(summary)}
                      data-testid={`export-csv-${summary.date}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#2a5d34] hover:bg-[#224b2a] text-white text-[12px] font-medium transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV Export
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[#656665] pt-1 border-t border-[#e1e3de]">
            Footnote: Sales tax is computed at a seeded flat rate of 14% VAT on earned revenue. Order payment methods (Cash / Card) are seeded on sales orders and default to Card when unspecified.
          </p>
        </section>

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
