'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { useToast } from '@/components/ui/Toast';
import { exportDailySummaryCsv, SALES_TAX_RATE } from '@/lib/finance-summary';
import { ArrowLeft, Download, FileSpreadsheet } from 'lucide-react';

export default function FinanceSummaryDetailPage() {
  const params = useParams<{ date: string }>();
  const dateParam = typeof params?.date === 'string' ? params.date : '';
  const { dailySummaries } = useRmoData();
  const { toast } = useToast();

  const summary = dailySummaries.find((s) => s.date === dateParam);

  const handleExportCsv = () => {
    if (!summary) return;
    const filename = exportDailySummaryCsv(summary);
    toast('Daily Summary Exported', {
      message: `Downloaded ${filename}.`,
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb={`Finance / Daily Summaries / ${dateParam || 'Detail'}`} />

      <main data-testid="finance-summary-detail" className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/finance"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2a5d34] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Finance Overview
            </Link>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Daily Sales &amp; Payment Summary · {dateParam}
            </h1>
          </div>

          {summary && (
            <button
              type="button"
              onClick={handleExportCsv}
              data-testid="export-summary-csv-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#2a5d34] hover:bg-[#224b2a] text-white text-[13px] font-medium transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
        </div>

        {!summary ? (
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-6 text-center space-y-3">
            <p className="text-[14px] text-[#252925] font-medium">
              No daily summary found for {dateParam || 'this date'}.
            </p>
            <Link
              href="/finance"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-[#2a5d34] text-white text-[13px] font-medium"
            >
              Return to Finance Inbox
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
                <div className="text-xs text-[#656665]">Closed Deals (Won / Lost)</div>
                <div className="text-xl font-bold text-[#252925] mt-1 tabular-nums">
                  {summary.closedDealsCount} ({summary.wonCount}W / {summary.lostCount}L)
                </div>
              </div>
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
                <div className="text-xs text-[#656665]">Revenue Earned</div>
                <div className="text-xl font-bold text-[#2a5d34] mt-1 tabular-nums">
                  ${summary.revenueEarned.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
                <div className="text-xs text-[#656665]">Unrealized Pipeline Revenue</div>
                <div className="text-xl font-bold text-[#252925] mt-1 tabular-nums">
                  ${summary.unrealizedRevenue.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
                <div className="text-xs text-[#656665]">
                  Sales Tax ({Math.round(SALES_TAX_RATE * 100)}% VAT)
                </div>
                <div className="text-xl font-bold text-[#252925] mt-1 tabular-nums">
                  ${summary.salesTax.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#2a5d34]" />
                  <h2 className="text-[15px] font-bold text-[#252925]">
                    Reconciliation Breakdown ({summary.id})
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-[4px] bg-[#e5ede1] text-[#2a5d34] text-[11px] font-semibold">
                  {summary.status}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                      <th className="px-4 font-medium">Metric</th>
                      <th className="px-4 font-medium">Notes</th>
                      <th className="px-4 font-medium text-right">Amount / Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d1d6cd] text-[#252925] tabular-nums">
                    <tr className="h-[42px]">
                      <td className="px-4">Closed Deals</td>
                      <td className="px-4 text-[#656665]">Won vs Lost opportunities</td>
                      <td className="px-4 text-right font-medium">
                        {summary.closedDealsCount} ({summary.wonCount} Won / {summary.lostCount} Lost)
                      </td>
                    </tr>
                    <tr className="h-[42px] bg-[#e1e3de]/60">
                      <td className="px-4">Revenue Earned</td>
                      <td className="px-4 text-[#656665]">Confirmed, Packing, Shipped, and Delivered orders</td>
                      <td className="px-4 text-right font-medium">${summary.revenueEarned.toLocaleString()}</td>
                    </tr>
                    <tr className="h-[42px]">
                      <td className="px-4">Unrealized Pipeline Revenue</td>
                      <td className="px-4 text-[#656665]">Open opportunities not yet closed</td>
                      <td className="px-4 text-right font-medium">${summary.unrealizedRevenue.toLocaleString()}</td>
                    </tr>
                    <tr className="h-[42px] bg-[#e1e3de]/60">
                      <td className="px-4">Cash Receipts</td>
                      <td className="px-4 text-[#656665]">Orders settled via Cash</td>
                      <td className="px-4 text-right font-medium">${summary.cashReceipts.toLocaleString()}</td>
                    </tr>
                    <tr className="h-[42px]">
                      <td className="px-4">Credit Card Transactions</td>
                      <td className="px-4 text-[#656665]">Orders settled via Card</td>
                      <td className="px-4 text-right font-medium">${summary.cardReceipts.toLocaleString()}</td>
                    </tr>
                    <tr className="h-[42px] bg-[#e1e3de]/60">
                      <td className="px-4">Applicable Sales Tax (14% VAT)</td>
                      <td className="px-4 text-[#656665]">Computed on earned revenue</td>
                      <td className="px-4 text-right font-medium">${summary.salesTax.toLocaleString()}</td>
                    </tr>
                    {summary.redemptionsTotal !== undefined && (
                      <tr className="h-[42px]">
                        <td className="px-4">Mountain Bucks Redemptions</td>
                        <td className="px-4 text-[#656665]">Loyalty redemptions applied</td>
                        <td className="px-4 text-right font-medium">${summary.redemptionsTotal.toLocaleString()}</td>
                      </tr>
                    )}
                    <tr className="h-[42px]">
                      <td className="px-4">Generated By</td>
                      <td className="px-4 text-[#656665]">{summary.generatedAt}</td>
                      <td className="px-4 text-right font-medium">{summary.generatedBy}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <p className="text-[11px] text-[#656665]">
              Footnote: Sales tax is calculated at a flat 14% VAT on earned revenue. Payment method (Cash / Card) is seeded per sales order and defaults to Card when unspecified.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
