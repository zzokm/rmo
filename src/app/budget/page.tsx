'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredBudget } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { RotateCcw, AlertTriangle, Info } from 'lucide-react';

export default function BudgetPage() {
  const { budget, auth } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'Budget Request' | 'Approval Status' | 'Approval Details' | 'Daily Sales Summary'>('Budget Request');
  const [requestedAmount, setRequestedAmount] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestedAmount) {
      toast('Input Required', { message: 'Enter a valid requested budget amount.', type: 'error' });
      return;
    }
    const val = parseFloat(requestedAmount.replace('$', '').replace(',', '')) || 150000;
    saveStoredBudget({
      ...budget,
      requestedAmount: val,
      submissionStatus: 'Submitted',
    });
    toast('Budget Request Submitted', {
      message: `FY2026 budget request for $${val.toLocaleString()} routed to Finance.`,
      type: 'success',
    });
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast('Status Synchronized', {
        message: 'No external finance status update received.',
      });
    }, 500);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumb="Sales / Annual Budget & Tracking"
        searchPlaceholder="Search budget requests..."
      />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-4">
        {/* Title & Description */}
        <div className="pt-1">
          <h1 className="text-[28px] font-bold text-[#252925] leading-tight">
            Annual Budget Request & Tracking
          </h1>
          <p className="text-[13px] text-[#656665] mt-1">
            Submit and track annual budget requests. Finance approval status, approved budget and utilization are read-only — managed by Finance Cost Control.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#252925]">
          <button
            onClick={() => setActiveTab('Budget Request')}
            className={`px-3 py-1.5 rounded-[6px] border transition-colors cursor-pointer ${
              activeTab === 'Budget Request'
                ? 'border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34] font-semibold'
                : 'border-transparent text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Budget Request
          </button>
          <button
            onClick={() => setActiveTab('Approval Status')}
            className="px-3 py-1.5 rounded-[6px] text-[#252925] hover:bg-[#e8eae5] cursor-pointer"
          >
            Approval Status
          </button>
          <button
            onClick={() => setActiveTab('Approval Details')}
            className="px-3 py-1.5 rounded-[6px] text-[#252925] hover:bg-[#e8eae5] cursor-pointer"
          >
            Approval Details
          </button>
          <button
            onClick={() => setActiveTab('Daily Sales Summary')}
            className="px-3 py-1.5 rounded-[6px] text-[#252925] hover:bg-[#e8eae5] cursor-pointer"
          >
            Daily Sales Summary
          </button>
        </div>

        {/* Middle Section: 2 Columns */}
        <div className="grid grid-cols-2 gap-4 w-full items-start">
          {/* Left Card: Submit Budget Request */}
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-4">
            <h3 className="text-[18px] font-bold text-[#252925]">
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
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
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
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665]"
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
              <div className="bg-[#e1e3de] rounded-[8px] p-3 flex items-start gap-2.5 text-[12px] text-[#252925]">
                <Info className="w-4 h-4 text-[#656665] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[13px]">Submission Status</div>
                  <div className="text-[#656665]">Not submitted</div>
                </div>
              </div>
            </form>
          </div>

          {/* Right Column: Finance Approval & Daily Sales Summary */}
          <div className="space-y-4">
            {/* Finance Approval Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-[#252925]">
                  Finance Approval
                </h3>
                <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal">
                  Read-only
                </span>
              </div>

              <div className="space-y-2.5 text-[13px] text-[#252925]">
                <div className="flex items-center justify-between border-b border-[#d1d6cd] pb-2">
                  <span>Finance Approval Status</span>
                  <span className="text-[#656665]">Not received</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#d1d6cd] pb-2">
                  <span>Approved Budget</span>
                  <span className="text-[#656665]">—</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Budget Utilization</span>
                  <span className="text-[#656665]">—</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="px-3.5 py-1.5 bg-[#f4f5f4] hover:bg-[#e8eae5] border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh Approval Status</span>
                </button>
                <button
                  type="button"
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

            {/* Daily Sales Summary Report Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[18px] font-bold text-[#252925]">
                    Daily Sales Summary Report
                  </h3>
                  <div className="text-[12px] text-[#656665] mt-0.5">
                    Daily Report | November 05, 2026
                  </div>
                </div>
                <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal">
                  Submitted
                </span>
              </div>

              {/* 4 Metric Boxes */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                <div className="bg-white border border-[#d1d6cd] rounded-[6px] p-2.5 text-center">
                  <div className="text-[11px] text-[#656665] mb-1">Closed Deals</div>
                  <div className="text-[18px] font-bold text-[#252925]">24</div>
                </div>
                <div className="bg-white border border-[#d1d6cd] rounded-[6px] p-2.5 text-center">
                  <div className="text-[11px] text-[#656665] mb-1">Won/Lost</div>
                  <div className="text-[18px] font-bold text-[#252925]">6/18</div>
                </div>
                <div className="bg-white border border-[#d1d6cd] rounded-[6px] p-2.5 text-center">
                  <div className="text-[11px] text-[#656665] mb-1">Revenue Earned</div>
                  <div className="text-[16px] font-bold text-[#252925]">$45,000</div>
                </div>
                <div className="bg-white border border-[#d1d6cd] rounded-[6px] p-2.5 text-center">
                  <div className="text-[11px] text-[#656665] mb-1">Unrealized Revenue</div>
                  <div className="text-[16px] font-bold text-[#252925]">$12,000</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-[#d1d6cd] flex items-center justify-between text-[12px] text-[#656665]">
          <div>© 2026 RMO. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <span className="hover:underline cursor-pointer">Privacy</span>
            <span className="hover:underline cursor-pointer">Terms</span>
            <span className="hover:underline cursor-pointer">Help</span>
          </div>
        </div>
      </main>
    </div>
  );
}
