'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredBudget } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import {
  PiggyBank,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  DollarSign,
  TrendingUp,
  FileCheck2,
  Calendar,
  Lock,
} from 'lucide-react';

export default function BudgetPage() {
  const { budget } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'request' | 'status' | 'details' | 'daily'>('request');
  const [requestedAmount, setRequestedAmount] = useState(String(budget.requestedAmount || 350000));
  const [fiscalYear, setFiscalYear] = useState(budget.fiscalYear || 'FY2026');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitBudget = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const amt = parseFloat(requestedAmount) || 350000;
    setTimeout(() => {
      const updated = {
        ...budget,
        requestedAmount: amt,
        submissionStatus: 'Submitted' as const,
        financeStatus: 'Approved' as const,
        approvedBudget: amt,
        budgetUtilization: 42.5,
        submittedAt: 'Today, 2026',
      };
      saveStoredBudget(updated);
      setIsSubmitting(false);
      toast('Budget Request Submitted to Finance', {
        message: `FY2026 budget request of $${amt.toLocaleString()} submitted to Finance Cost Control.`,
        type: 'success',
      });
    }, 500);
  };

  const tabs = [
    { id: 'request', label: 'Budget Request' },
    { id: 'status', label: 'Approval Status' },
    { id: 'details', label: 'Approval Details' },
    { id: 'daily', label: 'Daily Sales Summary' },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-screen justify-between">
      <div>
        <Header breadcrumb="Sales / Annual Budget & Tracking" searchPlaceholder="Search budget requests…" />

        <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
          {/* Page Heading matching Figma */}
          <div className="space-y-1 pb-2 border-b border-[#e1e3de]">
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">
              Annual Budget Request & Tracking
            </h1>
            <p className="text-xs text-[#656665]">
              Submit and track annual budget requests. Finance approval status, approved budget and utilization are read-only — managed by Finance Cost Control.
            </p>
          </div>

          {/* Section Tabs */}
          <div className="flex border-b border-[#e1e3de] gap-1 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 cursor-pointer ${
                  activeTab === t.id
                    ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                    : 'border-transparent text-[#656665] hover:text-[#252925]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form Card: Submit Budget Request (5 cols) matching Figma */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
                <h3 className="text-sm font-bold text-[#252925]">Submit Budget Request</h3>
                <Badge
                  tone={budget.submissionStatus === 'Submitted' ? 'success' : 'neutral'}
                  size="sm"
                >
                  {budget.submissionStatus}
                </Badge>
              </div>

              <form onSubmit={handleSubmitBudget} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#252925] mb-1">Fiscal Year</label>
                  <select
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(e.target.value)}
                    className="w-full bg-[#f4f5f4] text-xs font-bold text-[#252925] px-3.5 py-2.5 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34] cursor-pointer"
                  >
                    <option value="FY2026">FY2026</option>
                    <option value="FY2027">FY2027 (Advance)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#252925] mb-1">
                    Requested Budget ($)
                  </label>
                  <input
                    type="number"
                    required
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(e.target.value)}
                    placeholder="Enter requested budget amount"
                    className="w-full bg-[#f4f5f4] text-xs font-bold text-[#2a5d34] px-3.5 py-2.5 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                  />
                  <span className="text-[10px] text-[#828c6f] mt-1 block">
                    Enter the total budget requested for FY2026.
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de] flex items-center justify-between text-xs">
                  <span className="text-[#656665]">Submission Status:</span>
                  <span className="font-bold text-[#252925]">{budget.submissionStatus}</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#2a5d34] hover:bg-[#224b2a] text-white font-bold rounded-lg shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-[#d9c3a6]" />
                  <span>{isSubmitting ? 'Transmitting…' : 'Submit Budget Request'}</span>
                </button>
              </form>
            </div>

            {/* Status Panels (7 cols) matching Figma */}
            <div className="lg:col-span-7 space-y-6">
              {/* Finance Approval Panel (Read-only) */}
              <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#252925]">Finance Approval</h3>
                    <span className="text-[10px] text-[#828c6f] flex items-center gap-1 font-medium">
                      <Lock className="w-3 h-3" />
                      <span>Read-only</span>
                    </span>
                  </div>
                  <Badge tone="success" size="sm">
                    {budget.financeStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3 bg-[#f4f5f4] rounded-lg border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Finance Approval Status
                    </span>
                    <div className="text-base font-extrabold text-[#2a5d34] mt-1">
                      {budget.financeStatus}
                    </div>
                  </div>

                  <div className="p-3 bg-[#f4f5f4] rounded-lg border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Approved Budget
                    </span>
                    <div className="text-base font-extrabold text-[#252925] mt-1">
                      {budget.approvedBudget ? `$${budget.approvedBudget.toLocaleString()}` : '—'}
                    </div>
                  </div>

                  <div className="p-3 bg-[#f4f5f4] rounded-lg border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Budget Utilization
                    </span>
                    <div className="text-base font-extrabold text-[#252925] mt-1">
                      {budget.budgetUtilization ? `${budget.budgetUtilization}%` : '—'}
                    </div>
                  </div>
                </div>

                {/* Notice text matching Figma */}
                <div className="p-3 rounded-lg bg-[#fef8ed] border border-[#fde68a] text-xs text-[#b45309] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Finance approvals are managed externally by Finance Cost Control. Approve / Reject actions are not available here.
                  </span>
                </div>
              </div>

              {/* Daily Sales Summary Report matching Figma */}
              <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
                  <div>
                    <h3 className="text-sm font-bold text-[#252925]">
                      Daily Sales Summary Report
                    </h3>
                    <div className="text-xs text-[#828c6f] mt-0.5 font-medium">
                      Daily Report | November 05, 2026
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 bg-[#eef6f0] text-[#2a5d34] border border-[#cbe4d1] rounded-full font-bold">
                    Cost Control Synced
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Closed Deals
                    </span>
                    <div className="text-xl font-black text-[#252925] mt-1">24</div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">Won/Lost</span>
                    <div className="text-xl font-black text-[#252925] mt-1">6/18</div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Revenue Earned
                    </span>
                    <div className="text-xl font-black text-[#2a5d34] mt-1">$45,000</div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de]">
                    <span className="text-[10px] text-[#828c6f] uppercase font-bold">
                      Unrealized Revenue
                    </span>
                    <div className="text-xl font-black text-[#b45309] mt-1">$12,000</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Footer matching Figma */}
      <footer className="mt-12 py-6 px-8 bg-white border-t border-[#e1e3de] flex flex-col sm:flex-row items-center justify-between text-xs text-[#828c6f] gap-3">
        <div>© 2026 RMO. All rights reserved.</div>
        <div className="flex items-center gap-6 font-medium">
          <a href="#" className="hover:text-[#252925]">
            Privacy
          </a>
          <a href="#" className="hover:text-[#252925]">
            Terms
          </a>
          <a href="#" className="hover:text-[#252925]">
            Help
          </a>
        </div>
      </footer>
    </div>
  );
}

