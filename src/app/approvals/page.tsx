'use client';

import React, { Suspense, useState, useMemo } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import {
  resolveDiscountApproval,
  deductDiscountBudget,
  saveStoredQuotation,
} from '@/lib/storage';
import { resolveFor } from '@/lib/notifications';
import { can } from '@/lib/permissions';
import { useToast } from '@/components/ui/Toast';
import { Search } from 'lucide-react';
import { DiscountApproval } from '@/types';

type FilterTab = 'All' | 'Pending' | 'Approved' | 'Rejected';

function ApprovalsContent() {
  const { auth, approvals, discountBudget, quotations } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<FilterTab>('Pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [commentsState, setCommentsState] = useState<Record<string, string>>({});

  const filteredApprovals = useMemo(() => {
    return approvals.filter((appr) => {
      if (activeTab !== 'All' && appr.status !== activeTab) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          appr.quotationId.toLowerCase().includes(q) ||
          appr.id.toLowerCase().includes(q) ||
          appr.requiredRole.toLowerCase().includes(q) ||
          appr.createdBy.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [approvals, activeTab, searchQuery]);

  const counts = useMemo(() => {
    return {
      All: approvals.length,
      Pending: approvals.filter((a) => a.status === 'Pending').length,
      Approved: approvals.filter((a) => a.status === 'Approved').length,
      Rejected: approvals.filter((a) => a.status === 'Rejected').length,
    };
  }, [approvals]);

  const canUserApproveTier = (requiredRole: 'Sales Manager' | 'S&RO Director'): boolean => {
    if (!auth) return false;
    if (auth.role === 'Executive') return true;
    if (requiredRole === 'Sales Manager' && can(auth.role, 'approve_discount_manager')) return true;
    if (requiredRole === 'S&RO Director' && can(auth.role, 'approve_discount_director')) return true;
    return false;
  };

  const handleApprove = (appr: DiscountApproval) => {
    const comment = (commentsState[appr.id] || '').trim();
    if (!comment) {
      toast('Comment Required', {
        message: 'Provide a mandatory rationale explaining the discount approval decision.',
        type: 'error',
      });
      return;
    }

    const actor = auth ? `${auth.name} (${auth.role})` : 'Approver';
    resolveDiscountApproval(appr.id, 'Approved', comment, actor);
    resolveFor(appr.quotationId, 'Approved', actor);
    deductDiscountBudget(appr.discountAmount);

    // Update target quotation status
    const targetQuote = quotations.find((q) => q.id === appr.quotationId);
    if (targetQuote) {
      saveStoredQuotation({
        ...targetQuote,
        status: targetQuote.status === 'Pending Approval' ? 'Draft' : targetQuote.status,
        discountApprovalStatus: 'Approved',
        discountApprovalComment: comment,
      });
    }

    setCommentsState((prev) => ({ ...prev, [appr.id]: '' }));
    toast('Discount Approved', {
      message: `${appr.discountPercent}% discount on ${appr.quotationId} approved ($${appr.discountAmount.toFixed(2)} deducted from annual budget).`,
      type: 'success',
    });
  };

  const handleReject = (appr: DiscountApproval) => {
    const comment = (commentsState[appr.id] || '').trim();
    if (!comment) {
      toast('Comment Required', {
        message: 'Provide a mandatory rationale explaining the discount rejection.',
        type: 'error',
      });
      return;
    }

    const actor = auth ? `${auth.name} (${auth.role})` : 'Approver';
    resolveDiscountApproval(appr.id, 'Rejected', comment, actor);
    resolveFor(appr.quotationId, 'Rejected', actor);

    // Update target quotation status
    const targetQuote = quotations.find((q) => q.id === appr.quotationId);
    if (targetQuote) {
      saveStoredQuotation({
        ...targetQuote,
        status: 'Rejected',
        discountApprovalStatus: 'Rejected',
        discountApprovalComment: comment,
      });
    }

    setCommentsState((prev) => ({ ...prev, [appr.id]: '' }));
    toast('Discount Rejected', {
      message: `${appr.discountPercent}% discount on ${appr.quotationId} rejected.`,
      type: 'info',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumbs={[
          { label: 'Sales', href: '/' },
          { label: 'Approvals', href: '/approvals' },
        ]}
        searchPlaceholder="Search approvals..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Discount Approvals &amp; Budget Governance
            </h1>
            <p className="text-[12px] sm:text-[13px] text-[#656665] mt-1">
              Review and decide on tiered discount escalations (10.1–15% Sales Manager, 15.1%+ S&amp;RO Director) and monitor annual budget impact.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] px-2.5 py-1 rounded bg-[#e5ede1] text-[#2a5d34] font-medium border border-[#2a5d34]/20">
              Role: {auth?.role || 'Guest'}
            </span>
          </div>
        </div>

        {/* Budget KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-[11px] font-medium text-[#656665] uppercase tracking-wider">
              FY2026 S&amp;RO Budget
            </div>
            <div className="text-[20px] font-bold text-[#252925] mt-1">
              ${discountBudget.allocatedBudget.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#656665] mt-0.5">Seeded annual discount pool</div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-[11px] font-medium text-[#656665] uppercase tracking-wider">
              Remaining Budget
            </div>
            <div
              data-testid="approvals-remaining-budget"
              className="text-[20px] font-bold text-[#2a5d34] mt-1"
            >
              ${discountBudget.remainingBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-[11px] text-[#656665] mt-0.5">
              Available for approved quotes
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-[11px] font-medium text-[#656665] uppercase tracking-wider">
              Budget Utilized
            </div>
            <div className="text-[20px] font-bold text-[#735020] mt-1">
              ${discountBudget.utilizedBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-[11px] text-[#656665] mt-0.5">
              {discountBudget.allocatedBudget > 0
                ? `${(((discountBudget.allocatedBudget - discountBudget.remainingBudget) / discountBudget.allocatedBudget) * 100).toFixed(1)}% utilization`
                : '0%'}
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-[11px] font-medium text-[#656665] uppercase tracking-wider">
              Pending Escalations
            </div>
            <div className="text-[20px] font-bold text-[#252925] mt-1">
              {counts.Pending}
            </div>
            <div className="text-[11px] text-[#656665] mt-0.5">
              Awaiting manager / director action
            </div>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#d1d6cd] rounded-[8px] p-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {(['All', 'Pending', 'Approved', 'Rejected'] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                data-testid={`approvals-filter-${tab.toLowerCase()}`}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer shrink-0 ${
                  activeTab === tab
                    ? 'bg-[#2a5d34] text-white'
                    : 'bg-[#f4f5f4] text-[#252925] hover:bg-[#e1e3de]'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#656665] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search quotation ID or rep..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-[32px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] pl-8 pr-2.5 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34]"
            />
          </div>
        </div>

        {/* Approvals List Table */}
        <div className="bg-white border border-[#d1d6cd] rounded-[8px] overflow-hidden">
          {filteredApprovals.length === 0 ? (
            <div className="p-8 text-center text-[#656665] text-[13px] flex flex-col items-center justify-center gap-2">
              <p>No {activeTab.toLowerCase()} discount approvals found.</p>
              {activeTab !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('All')}
                  className="px-3 py-1.5 text-xs font-semibold text-[#2a5d34] bg-[#e5ede1] hover:bg-[#d8e5d3] rounded-md transition-colors cursor-pointer"
                >
                  View all approvals
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#d1d6cd]">
              {filteredApprovals.map((appr) => {
                const canDecide = appr.status === 'Pending' && canUserApproveTier(appr.requiredRole);
                const currentComment = commentsState[appr.id] ?? '';

                return (
                  <div
                    key={appr.id}
                    data-testid={`approval-item-${appr.id}`}
                    className="p-4 sm:p-5 space-y-3 transition-colors hover:bg-[#f4f5f4]/40"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          href={`/quotations?quotationId=${appr.quotationId}`}
                          className="text-[14px] font-bold text-[#2a5d34] hover:underline"
                        >
                          {appr.quotationId}
                        </Link>
                        <span className="text-[12px] text-[#656665]">({appr.id})</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            appr.status === 'Approved'
                              ? 'bg-[#e5ede1] text-[#2a5d34]'
                              : appr.status === 'Rejected'
                              ? 'bg-[#f9e9e6] text-[#a12f2f]'
                              : 'bg-[#f0e7d8] text-[#735020]'
                          }`}
                        >
                          {appr.status}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#f4f5f4] border border-[#d1d6cd] text-[#252925]">
                          Tier: {appr.requiredRole}
                        </span>
                      </div>

                      <div className="text-[12px] text-[#656665]">
                        Requested by <span className="font-medium text-[#252925]">{appr.createdBy}</span> ·{' '}
                        {new Date(appr.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f4f5f4] rounded-[6px] p-3 text-[12px]">
                      <div>
                        <div className="text-[#656665]">Discount Percent</div>
                        <div className="font-semibold text-[#252925] text-[13px]">
                          {appr.discountPercent}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[#656665]">Discount Amount</div>
                        <div className="font-semibold text-[#252925] text-[13px]">
                          ${appr.discountAmount.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#656665]">Approval Threshold</div>
                        <div className="font-medium text-[#252925]">
                          {appr.discountPercent > 15 ? '15.1%+ (Director)' : '10.1–15% (Manager)'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#656665]">Decision Status</div>
                        <div className="font-medium text-[#252925]">{appr.status}</div>
                      </div>
                    </div>

                    {/* Historical comment if resolved */}
                    {appr.comment && (
                      <div className="bg-[#e5ede1]/50 border border-[#2a5d34]/20 rounded-[6px] p-3 text-[12px] text-[#252925] space-y-1">
                        <div className="font-semibold text-[#2a5d34]">
                          Decision Rationale · {appr.resolvedBy || 'Approver'}
                        </div>
                        <div data-testid={`approval-comment-display-${appr.id}`}>
                          {appr.comment}
                        </div>
                      </div>
                    )}

                    {/* Pending Action Controls for Authorized Role */}
                    {appr.status === 'Pending' && (
                      <div className="pt-2 border-t border-[#e1e3de] space-y-2">
                        {canDecide ? (
                          <div className="space-y-2">
                            <label className="block text-[11px] font-semibold text-[#252925]">
                              Decision Comment (Mandatory rationale for approval or rejection):
                            </label>
                            <textarea
                              rows={2}
                              data-testid={`approval-comment-input-${appr.id}`}
                              value={currentComment}
                              onChange={(e) =>
                                setCommentsState((prev) => ({ ...prev, [appr.id]: e.target.value }))
                              }
                              placeholder={`Enter rationale for ${appr.requiredRole} decision...`}
                              className="w-full bg-white border border-[#d1d6cd] rounded-[6px] p-2 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34]"
                            />
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                data-testid={`approve-btn-${appr.id}`}
                                onClick={() => handleApprove(appr)}
                                className="px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                Approve Discount
                              </button>
                              <button
                                type="button"
                                data-testid={`reject-btn-${appr.id}`}
                                onClick={() => handleReject(appr)}
                                className="px-4 py-1.5 bg-[#a12f2f] hover:bg-[#832626] text-white rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                Reject Discount
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[12px] text-[#735020] bg-[#f0e7d8]/60 rounded-[6px] p-2.5 border border-[#d1d6cd]">
                            Awaiting sign-off from <span className="font-semibold">{appr.requiredRole}</span>. Your current role ({auth?.role}) is not authorized to decide this tier.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#656665]">Loading approvals...</div>}>
      <ApprovalsContent />
    </Suspense>
  );
}