'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredBudget } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { RotateCcw, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

export default function BudgetPage() {
  const { budget } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'Budget Request' | 'Approval Status' | 'Approval Details'>('Budget Request');
  const [requestedAmount, setRequestedAmount] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isSubmitted = budget?.submissionStatus === 'Submitted';
  const displayedBudget = budget?.approvedBudget ?? budget?.requestedAmount ?? 350000;
  const displayedUtilization = budget?.budgetUtilization ?? 42.5;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(requestedAmount.replace('$', '').replace(/,/g, ''));
    if (requestedAmount.trim() && (Number.isNaN(parsed) || parsed <= 0)) {
      toast('Invalid Budget Amount', {
        message: 'Enter a valid positive budget amount for FY2026.',
        type: 'error',
      });
      return;
    }
    const val = !Number.isNaN(parsed) && parsed > 0 ? parsed : 350000;

    saveStoredBudget({
      ...budget,
      requestedAmount: val,
      submissionStatus: 'Submitted',
      financeStatus: 'Approved',
      approvedBudget: val,
      budgetUtilization: 42.5,
      submittedAt: 'Nov 02, 2026',
    });

    toast('Budget Request Submitted', {
      message: `FY2026 budget request for $${val.toLocaleString()} routed to Finance Cost Control.`,
      type: 'success',
    });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast('Status Synchronized', {
        message: isSubmitted
          ? `Finance status confirmed: ${budget?.financeStatus || 'Approved'} for FY2026 ($${displayedBudget.toLocaleString()}).`
          : 'External finance check complete: No submission pending.',
        type: 'info',
      });
    }, 500);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumb="Sales / Annual Budget & Tracking"
        searchPlaceholder="Search budget requests..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title & Description */}
        <div className="pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#252925] leading-tight">
            Annual Budget Request & Tracking
          </h1>
          <p className="text-[12px] sm:text-[13px] text-[#656665] mt-1">
            Submit and track annual budget requests. Finance approval status, approved budget and utilization are read-only — managed by Finance Cost Control.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[13px] font-medium text-[#252925]">
          <button
            type="button"
            onClick={() => setActiveTab('Budget Request')}
            className={`px-3 py-1.5 rounded-[6px] border transition-colors cursor-pointer shrink-0 ${
              activeTab === 'Budget Request'
                ? 'border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34] font-semibold'
                : 'border-transparent text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Budget Request
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Approval Status')}
            className={`px-3 py-1.5 rounded-[6px] border transition-colors cursor-pointer shrink-0 ${
              activeTab === 'Approval Status'
                ? 'border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34] font-semibold'
                : 'border-transparent text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Approval Status
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Approval Details')}
            className={`px-3 py-1.5 rounded-[6px] border transition-colors cursor-pointer shrink-0 ${
              activeTab === 'Approval Details'
                ? 'border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34] font-semibold'
                : 'border-transparent text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Approval Details
          </button>
        </div>

        {/* Tab 1: Budget Request (Default) */}
        {activeTab === 'Budget Request' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full items-start min-w-0">
            {/* Left Card: Submit Budget Request */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4 min-w-0">
              <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                Submit Budget Request
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Fiscal Year
                  </label>
                  <input
                    type="text"
                    disabled
                    value="FY2026"
                    className="w-full h-[38px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Requested Budget
                  </label>
                  <input
                    type="text"
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(e.target.value)}
                    placeholder="Enter requested budget amount"
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665] focus:border-[#2a5d34]"
                  />
                  <span className="block text-[11px] text-[#656665] mt-1">
                    Enter the total budget requested for FY2026.
                  </span>
                </div>

                <div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Submit Budget Request
                  </button>
                </div>

                {/* Submission Status Box */}
                <div className={`rounded-[8px] p-3 flex items-start gap-2.5 text-[12px] ${
                  isSubmitted ? 'bg-[#e5ede1] text-[#2a5d34]' : 'bg-[#e1e3de] text-[#252925]'
                }`}>
                  {isSubmitted ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2a5d34] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-[#656665] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-[13px]">Submission Status</div>
                    <div className={isSubmitted ? 'text-[#2a5d34] font-medium' : 'text-[#656665]'}>
                      {isSubmitted
                        ? `Submitted · FY2026 ($${displayedBudget.toLocaleString()})`
                        : 'Not submitted'}
                    </div>
                  </div>
                </div>
              </form>
            </div>

            {/* Right Column: Finance Approval */}
            <div className="space-y-4 min-w-0">
              {/* Finance Approval Card */}
              <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                    Finance Approval
                  </h3>
                  <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal">
                    Read-only
                  </span>
                </div>

                <div className="space-y-2.5 text-[13px] text-[#252925]">
                  <div className="flex items-center justify-between border-b border-[#d1d6cd] pb-2">
                    <span>Finance Approval Status</span>
                    <span className={isSubmitted ? 'text-[#2a5d34] font-semibold' : 'text-[#656665]'}>
                      {isSubmitted ? budget?.financeStatus || 'Approved' : 'Not received'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#d1d6cd] pb-2">
                    <span>Approved Budget</span>
                    <span className={isSubmitted ? 'text-[#252925] font-bold' : 'text-[#656665]'}>
                      {isSubmitted ? `$${displayedBudget.toLocaleString()}` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Budget Utilization</span>
                    <span className={isSubmitted ? 'text-[#2a5d34] font-semibold' : 'text-[#656665]'}>
                      {isSubmitted ? `${displayedUtilization}%` : '—'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="px-3.5 py-1.5 bg-[#f4f5f4] hover:bg-[#e8eae5] border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh Approval Status</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Approval Details')}
                    className="px-3.5 py-1.5 bg-[#e1e3de] hover:bg-[#d8dcd5] border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] cursor-pointer"
                  >
                    View Approval Details
                  </button>
                </div>

                {/* Warning note */}
                <div className="bg-[#e1e3de] rounded-[6px] p-3 flex items-start gap-2 text-[12px] text-[#252925] leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-[#735020] shrink-0 mt-0.5" />
                  <span>
                    Finance approvals are managed externally by Finance Cost Control. Approve / Reject actions are not available here.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Approval Status */}
        {activeTab === 'Approval Status' && (
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-6 space-y-6">
            <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
              Approval Workflow & Milestones (FY2026)
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 bg-[#f4f5f4] rounded-[8px] border border-[#d1d6cd]">
                <div className="w-8 h-8 rounded-full bg-[#2a5d34] text-white flex items-center justify-center font-bold text-[14px]">1</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[14px] text-[#252925]">S&RO Budget Submission</span>
                    <span className="text-[12px] text-[#2a5d34] font-semibold bg-[#e5ede1] px-2.5 py-0.5 rounded">Completed</span>
                  </div>
                  <p className="text-[12px] text-[#656665] mt-1">Submitted on Nov 02, 2026 by S&RO Director. Total requested: $350,000.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-[#f4f5f4] rounded-[8px] border border-[#d1d6cd]">
                <div className="w-8 h-8 rounded-full bg-[#2a5d34] text-white flex items-center justify-center font-bold text-[14px]">2</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[14px] text-[#252925]">Departmental Endorsement</span>
                    <span className="text-[12px] text-[#2a5d34] font-semibold bg-[#e5ede1] px-2.5 py-0.5 rounded">Completed</span>
                  </div>
                  <p className="text-[12px] text-[#656665] mt-1">Endorsed without modification by VP Operations.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-[#f4f5f4] rounded-[8px] border border-[#d1d6cd]">
                <div className="w-8 h-8 rounded-full bg-[#828c6f] text-white flex items-center justify-center font-bold text-[14px]">3</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[14px] text-[#252925]">Finance Cost Control Review</span>
                    <span className="text-[12px] text-[#735020] font-semibold bg-[#f0e7d8] px-2.5 py-0.5 rounded">Approved ($350,000)</span>
                  </div>
                  <p className="text-[12px] text-[#656665] mt-1">Reviewed by Financial Controller. Final allocation locked to cost center CC-402.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Approval Details */}
        {activeTab === 'Approval Details' && (
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-6 space-y-4">
            <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
              Budget Breakdown & Allocation Details
            </h3>
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[550px] text-left text-[13px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                    <th className="px-4 font-medium">Category</th>
                    <th className="px-4 font-medium">Allocated</th>
                    <th className="px-4 font-medium">Spent (YTD)</th>
                    <th className="px-4 font-medium">Remaining</th>
                    <th className="px-4 font-medium text-right">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  <tr className="h-[40px]">
                    <td className="px-4 font-medium">Field Representative Kits</td>
                    <td className="px-4">$120,000</td>
                    <td className="px-4">$54,200</td>
                    <td className="px-4">$65,800</td>
                    <td className="px-4 text-right font-medium text-[#2a5d34]">45.1%</td>
                  </tr>
                  <tr className="h-[40px]">
                    <td className="px-4 font-medium">Client Travel & Demonstrations</td>
                    <td className="px-4">$95,000</td>
                    <td className="px-4">$38,900</td>
                    <td className="px-4">$56,100</td>
                    <td className="px-4 text-right font-medium text-[#2a5d34]">40.9%</td>
                  </tr>
                  <tr className="h-[40px]">
                    <td className="px-4 font-medium">Sales Enablement & CRM Tooling</td>
                    <td className="px-4">$85,000</td>
                    <td className="px-4">$36,000</td>
                    <td className="px-4">$49,000</td>
                    <td className="px-4 text-right font-medium text-[#2a5d34]">42.3%</td>
                  </tr>
                  <tr className="h-[40px]">
                    <td className="px-4 font-medium">Trade Marketing Collateral</td>
                    <td className="px-4">$50,000</td>
                    <td className="px-4">$19,650</td>
                    <td className="px-4">$30,350</td>
                    <td className="px-4 text-right font-medium text-[#2a5d34]">39.3%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
