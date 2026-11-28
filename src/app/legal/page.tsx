'use client';

import React, { useState, useMemo } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { recordLegalDecision } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import {
  CheckCircle2,
  Info,
  Scale,
  AlertTriangle,
  History,
  FileText,
  CornerDownRight,
  ShieldAlert,
} from 'lucide-react';
import { LegalReview, LegalReviewStatus } from '@/types';

type FilterTab = 'All' | 'Pending' | 'Redlined' | 'Approved' | 'Rejected';

export default function LegalReviewInboxPage() {
  const { quotations, legalReviews, auth } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});

  // Merge stored legal reviews with any quotations flagged for non-standard terms
  const items = useMemo(() => {
    const list: { review: LegalReview; quotation?: (typeof quotations)[0] }[] = [];

    // Collect all quotation IDs with legal reviews
    const seenQuoteIds = new Set<string>();

    legalReviews.forEach((review) => {
      seenQuoteIds.add(review.quotationId);
      const quote = quotations.find((q) => q.id === review.quotationId);
      list.push({ review, quotation: quote });
    });

    // Also include quotations that have nonStandardLegalTerms true but not in legalReviews array yet
    quotations.forEach((q) => {
      if (q.nonStandardLegalTerms && !seenQuoteIds.has(q.id)) {
        seenQuoteIds.add(q.id);
        const synthStatus: LegalReviewStatus =
          q.legalStatus === 'Approved' || q.legalReviewStatus === 'Approved'
            ? 'Approved'
            : q.legalStatus === 'Redlined' || q.legalReviewStatus === 'Redlines Required'
            ? 'Redlined'
            : q.legalStatus === 'Rejected' || q.legalReviewStatus === 'Rejected'
            ? 'Rejected'
            : 'Pending';

        const synthReview: LegalReview = {
          id: `LGL-${q.id}`,
          quotationId: q.id,
          termsNote: q.legalNotes || 'Non-standard commercial or legal terms flagged for review.',
          status: synthStatus,
          createdAt: q.createdAt || 'Oct 30, 2026',
          updatedAt: q.updatedAt || 'Oct 30, 2026',
          history: [
            {
              actor: q.createdBy || 'Sales Representative',
              date: q.createdAt || 'Oct 30, 2026',
              decision: 'Submitted',
              comment: q.legalNotes || 'Initial submission of non-standard clauses.',
            },
          ],
        };
        list.push({ review: synthReview, quotation: q });
      }
    });

    return list;
  }, [quotations, legalReviews]);

  const filteredItems = useMemo(() => {
    if (activeTab === 'All') return items;
    return items.filter((item) => item.review.status === activeTab);
  }, [items, activeTab]);

  const counts = useMemo(() => {
    return {
      All: items.length,
      Pending: items.filter((i) => i.review.status === 'Pending').length,
      Redlined: items.filter((i) => i.review.status === 'Redlined').length,
      Approved: items.filter((i) => i.review.status === 'Approved').length,
      Rejected: items.filter((i) => i.review.status === 'Rejected').length,
    };
  }, [items]);

  const handleRecordDecision = (
    reviewId: string,
    decision: 'Approved' | 'Redlined' | 'Rejected',
    quotationId: string
  ) => {
    const rawComment = comments[reviewId] ?? '';
    const trimmed = rawComment.trim();

    if (!trimmed) {
      setCommentErrors((prev) => ({
        ...prev,
        [reviewId]: 'Mandatory review comment required to record Legal decision.',
      }));
      toast('Comment Required', {
        message: 'Provide review notes or redline instructions before recording Legal decision.',
        type: 'error',
      });
      return;
    }

    setCommentErrors((prev) => ({ ...prev, [reviewId]: '' }));

    try {
      const legalUser = auth?.name || 'Hana Nabil (Legal & Compliance)';
      recordLegalDecision(reviewId, decision, trimmed, legalUser);
      setComments((prev) => ({ ...prev, [reviewId]: '' }));

      toast(
        decision === 'Approved'
          ? 'Contract Terms Approved'
          : decision === 'Redlined'
          ? 'Redlines Returned to Sales Rep'
          : 'Contract Terms Rejected',
        {
          message: `Decision "${decision}" recorded on ${quotationId}.`,
          type: decision === 'Approved' ? 'success' : decision === 'Redlined' ? 'info' : 'error',
        }
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to record Legal decision.';
      toast('Decision Error', {
        message,
        type: 'error',
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Legal & Compliance / Legal Review Inbox" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        {/* Title row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Legal Review Inbox
            </h1>
            <p className="text-[13px] text-[#656665] mt-1">
              External Legal &amp; Compliance workspace for reviewing non-standard commercial and contract terms.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#e5ede1] text-[#2a5d34] text-xs font-semibold self-start">
            <Scale className="w-3.5 h-3.5" />
            Legal &amp; Compliance View
          </span>
        </div>

        {/* Minimal role info */}
        <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-4 flex items-start gap-2.5 text-[#2a5d34]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-bold">Role-Guarded Workspace:</span> External Legal &amp; Compliance users review and decide on non-standard contract clauses (custom liabilities, modified warranties, penalty clauses, custom return riders). Order confirmation stays locked until Legal records approval.
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#d1d6cd] pb-2">
          {(['All', 'Pending', 'Redlined', 'Approved', 'Rejected'] as FilterTab[]).map((tab) => {
            const count = counts[tab];
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                data-testid={`legal-filter-tab-${tab.toLowerCase()}`}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-[6px] text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#2a5d34] text-white shadow-sm'
                    : 'bg-white border border-[#d1d6cd] text-[#252925] hover:bg-[#f4f5f4]'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#e1e3de] text-[#252925]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#2a5d34] mx-auto" />
              <h3 className="text-[15px] font-bold text-[#252925]">
                {activeTab === 'All' ? 'Review Queue Clean' : `No ${activeTab} Reviews`}
              </h3>
              <p className="text-[13px] text-[#656665] max-w-md mx-auto">
                {activeTab === 'All'
                  ? 'All active quotations use standard RMO contract templates. No non-standard clauses currently flagged for Legal Counsel.'
                  : `There are currently no contract reviews with status "${activeTab}".`}
              </p>
            </div>
          ) : (
            filteredItems.map(({ review, quotation }) => {
              const reviewComment = comments[review.id] ?? '';
              const reviewError = commentErrors[review.id] ?? '';

              return (
                <div
                  key={review.id}
                  data-testid={`legal-review-item-${review.quotationId}`}
                  className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4 shadow-sm"
                >
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#e1e3de] pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-bold text-[#252925] flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#2a5d34]" />
                          {review.quotationId}
                        </span>
                        {quotation && (
                          <span className="text-sm font-semibold text-[#252925]">
                            · {quotation.customerName}
                          </span>
                        )}
                        {quotation?.customerTier && (
                          <span className="text-xs text-[#656665]">({quotation.customerTier})</span>
                        )}
                      </div>
                      <div className="text-xs text-[#656665] flex items-center gap-3 flex-wrap">
                        {quotation?.opportunityTitle && (
                          <span>Opportunity: {quotation.opportunityTitle}</span>
                        )}
                        {quotation?.finalTotal !== undefined && (
                          <span className="font-semibold text-[#252925]">
                            Value: ${quotation.finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        )}
                        <span>Updated: {review.updatedAt || review.createdAt || 'Recent'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start">
                      <span
                        data-testid={`legal-review-status-${review.quotationId}`}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs font-semibold ${
                          review.status === 'Approved'
                            ? 'bg-[#e5ede1] text-[#2a5d34]'
                            : review.status === 'Redlined'
                            ? 'bg-[#fdf4e7] text-[#9a5b13]'
                            : review.status === 'Rejected'
                            ? 'bg-[#f9e9e6] text-[#a12f2f]'
                            : 'bg-[#f0e7d8] text-[#735020]'
                        }`}
                      >
                        {review.status === 'Approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : review.status === 'Redlined' ? (
                          <CornerDownRight className="w-3.5 h-3.5" />
                        ) : review.status === 'Rejected' ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {review.status}
                      </span>
                    </div>
                  </div>

                  {/* Flagged Terms Note */}
                  <div className="bg-[#f9faf9] border border-[#d1d6cd] rounded-[6px] p-3 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#656665]">
                      Flagged Terms Note (submitted by Sales):
                    </div>
                    <p
                      data-testid="legal-terms-note"
                      className="text-[13px] text-[#252925] leading-relaxed break-words font-medium"
                    >
                      {review.termsNote}
                    </p>
                  </div>

                  {/* History / Audit Log */}
                  {review.history && review.history.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#656665] flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5" />
                        <span>Audit History &amp; Decision Log ({review.history.length})</span>
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {review.history.map((h, idx) => (
                          <div
                            key={idx}
                            data-testid={`legal-history-item-${idx}`}
                            className="bg-[#f9faf9] border border-[#e1e3de] rounded-[6px] p-2.5 text-[12px] space-y-1"
                          >
                            <div className="flex items-center justify-between text-[#656665]">
                              <span className="font-semibold text-[#252925]">{h.actor}</span>
                              <span className="text-[11px]">{h.date}</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase shrink-0 mt-0.5 ${
                                  h.decision === 'Approved'
                                    ? 'bg-[#e5ede1] text-[#2a5d34]'
                                    : h.decision === 'Redlined'
                                    ? 'bg-[#fdf4e7] text-[#9a5b13]'
                                    : h.decision === 'Rejected'
                                    ? 'bg-[#f9e9e6] text-[#a12f2f]'
                                    : 'bg-[#f0e7d8] text-[#735020]'
                                }`}
                              >
                                {h.decision}
                              </span>
                              <span className="text-[#252925] break-words">{h.comment}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Decision Action Area */}
                  <div className="border-t border-[#e1e3de] pt-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[12px] font-bold text-[#252925]">
                        Record Legal Decision:
                      </label>
                      <span className="text-[11px] text-[#656665]">
                        Mandatory comment required for all decisions
                      </span>
                    </div>

                    <div className="space-y-1">
                      <textarea
                        data-testid="legal-comment-input"
                        rows={2}
                        value={reviewComment}
                        onChange={(e) => {
                          setComments((prev) => ({ ...prev, [review.id]: e.target.value }));
                          if (reviewError) {
                            setCommentErrors((prev) => ({ ...prev, [review.id]: '' }));
                          }
                        }}
                        placeholder="Enter mandatory legal review comment, redline requirements, or approval conditions..."
                        className={`w-full bg-[#f4f5f4] border rounded-[6px] p-2.5 text-[12px] text-[#252925] outline-none focus:bg-white transition-colors ${
                          reviewError
                            ? 'border-[#a12f2f] focus:border-[#a12f2f]'
                            : 'border-[#d1d6cd] focus:border-[#2a5d34]'
                        }`}
                      />
                      {reviewError && (
                        <div
                          data-testid="legal-comment-error"
                          className="text-[11px] text-[#a12f2f] font-medium"
                        >
                          {reviewError}
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="legal-approve-btn"
                        onClick={() => handleRecordDecision(review.id, 'Approved', review.quotationId)}
                        className="px-3.5 py-1.5 bg-[#2a5d34] text-white hover:bg-[#204727] rounded-[6px] text-[12px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        type="button"
                        data-testid="legal-redline-btn"
                        onClick={() => handleRecordDecision(review.id, 'Redlined', review.quotationId)}
                        className="px-3.5 py-1.5 bg-[#9a5b13] text-white hover:bg-[#7e4a0e] rounded-[6px] text-[12px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        <span>Redlines Required</span>
                      </button>

                      <button
                        type="button"
                        data-testid="legal-reject-btn"
                        onClick={() => handleRecordDecision(review.id, 'Rejected', review.quotationId)}
                        className="px-3.5 py-1.5 bg-[#a12f2f] text-white hover:bg-[#852525] rounded-[6px] text-[12px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
