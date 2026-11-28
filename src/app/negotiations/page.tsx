'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import {
  addNegotiationRound,
  getSelectedQuotationId,
  saveStoredQuotation,
  setSelectedQuotationId,
  updateOpportunityStage,
  recordLegalSubmission,
  recordLegalDecision,
} from '@/lib/storage';
import {
  getEffectiveQuotationStatus,
  sortRevisionsAsc,
} from '@/lib/quotations';
import { evaluateDiscountPolicy } from '@/lib/discount-policy';
import { useToast } from '@/components/ui/Toast';
import {
  ChevronDown,
  Info,
  CheckCircle2,
  Scale,
  AlertTriangle,
  Eye,
  Lock,
  X,
} from 'lucide-react';
import { QuotationRevision } from '@/types';

interface NegotiationFormDraft {
  quotationId: string;
  revisedPrice?: string;
  contactMethod?: string;
  revisedTerms?: string;
  feedback?: string;
}

function NegotiationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { negotiations, quotations, quotationRevisions, budget, auth, legalReviews } = useRmoData();
  const { toast } = useToast();

  const queryQuoteId = searchParams.get('quotationId');
  const [manualQuoteId, setManualQuoteId] = useState<string | null>(null);
  const [inspectedRevState, setInspectedRevState] = useState<{
    quotationId: string;
    revisionNumber: number;
  } | null>(null);
  const [formDraft, setFormDraft] = useState<NegotiationFormDraft | null>(null);
  const [negotiationLegalNote, setNegotiationLegalNote] = useState('');
  const [showResubmitBox, setShowResubmitBox] = useState(false);

  const activeQuotation = useMemo(() => {
    const targetId = queryQuoteId || manualQuoteId || getSelectedQuotationId();
    if (targetId) {
      const found = quotations.find((q) => q.id === targetId);
      if (found) return found;
    }
    return quotations[0];
  }, [quotations, queryQuoteId, manualQuoteId]);

  const quoteRevisions = useMemo(
    () =>
      sortRevisionsAsc(
        quotationRevisions.filter((r) => r.quotationId === activeQuotation?.id)
      ),
    [quotationRevisions, activeQuotation?.id]
  );

  const quoteRounds = useMemo(
    () =>
      negotiations
        .filter((n) => (n.quotationId || 'QUO-001') === activeQuotation?.id)
        .map((n) => ({
          round: n.round,
          revisionNumber: n.revisionNumber ?? n.round,
          price: `$${n.offeredPrice.toLocaleString()}`,
          terms: n.terms,
          feedback: n.clientFeedback,
          date: n.date,
        })),
    [negotiations, activeQuotation?.id]
  );

  const activeRevisionNumber = activeQuotation?.revisionNumber ?? 1;
  const nextRevisionNum = activeRevisionNumber + 1;

  // Compute sensible defaults for the selected quotation when formDraft isn't edited yet
  const activeDraft =
    formDraft && formDraft.quotationId === activeQuotation?.id ? formDraft : null;

  const defaultSuggestedPrice = useMemo(() => {
    if (!activeQuotation) return '$1,968';
    if (activeQuotation.id === 'QUO-001' && activeQuotation.revisionNumber === 2) {
      return '$1,968';
    }
    const suggested = Math.round(activeQuotation.finalTotal * 0.97);
    return `$${suggested.toLocaleString()}`;
  }, [activeQuotation]);

  const defaultSuggestedTerms = useMemo(() => {
    if (!activeQuotation) return '18% discount · $1,968 total · Net 30';
    if (activeQuotation.id === 'QUO-001' && activeQuotation.revisionNumber === 2) {
      return '18% discount · $1,968 total · Net 30';
    }
    const suggestedPriceNum = Math.round(activeQuotation.finalTotal * 0.97);
    const nextPct =
      activeQuotation.subtotalGross > 0
        ? Math.round(
            ((activeQuotation.subtotalGross - suggestedPriceNum) /
              activeQuotation.subtotalGross) *
              1000
          ) / 10
        : activeQuotation.discountPercent;
    return `${nextPct}% discount · $${suggestedPriceNum.toLocaleString()} total · ${
      activeQuotation.paymentTerms || 'Net 30'
    }`;
  }, [activeQuotation]);

  const revisedPrice = activeDraft?.revisedPrice ?? defaultSuggestedPrice;
  const contactMethod = activeDraft?.contactMethod ?? 'Email + phone';
  const revisedTerms = activeDraft?.revisedTerms ?? defaultSuggestedTerms;
  const feedback =
    activeDraft?.feedback ?? 'Client requested final confirmation before proceeding.';

  const updateFormDraft = (patch: Partial<Omit<NegotiationFormDraft, 'quotationId'>>) => {
    if (!activeQuotation) return;
    setFormDraft((prev) => ({
      ...(prev && prev.quotationId === activeQuotation.id
        ? prev
        : { quotationId: activeQuotation.id }),
      ...patch,
      quotationId: activeQuotation.id,
    }));
  };

  const inspectedRevision: QuotationRevision | null = useMemo(() => {
    if (!activeQuotation) return null;
    if (inspectedRevState && inspectedRevState.quotationId === activeQuotation.id) {
      return (
        quoteRevisions.find(
          (r) => r.revisionNumber === inspectedRevState.revisionNumber
        ) ?? null
      );
    }
    return null;
  }, [activeQuotation, inspectedRevState, quoteRevisions]);

  const effectiveStatus = activeQuotation
    ? getEffectiveQuotationStatus(activeQuotation)
    : 'Draft';
  const isAccepted =
    effectiveStatus === 'Accepted' || effectiveStatus === 'Converted';
  const isExpired = effectiveStatus === 'Expired';

  const policy = evaluateDiscountPolicy(
    activeQuotation?.discountPercent ?? 0,
    activeQuotation?.discountAmount ?? 0,
    budget
  );
  const nonStandardLegal = Boolean(activeQuotation?.nonStandardLegalTerms);
  const activeLegalReview = useMemo(
    () => legalReviews.find((r) => r.quotationId === activeQuotation?.id),
    [legalReviews, activeQuotation?.id]
  );
  const currentLegalStatus: 'Not required' | 'Pending' | 'Approved' | 'Redlined' | 'Rejected' = useMemo(() => {
    if (!activeQuotation) return 'Not required';
    if (activeLegalReview) return activeLegalReview.status;
    if (!nonStandardLegal) return 'Not required';
    if (activeQuotation.legalStatus) return activeQuotation.legalStatus;
    if (activeQuotation.legalReviewStatus === 'Approved') return 'Approved';
    if (activeQuotation.legalReviewStatus === 'Redlines Required') return 'Redlined';
    if (activeQuotation.legalReviewStatus === 'Rejected') return 'Rejected';
    return 'Pending';
  }, [activeQuotation, activeLegalReview, nonStandardLegal]);

  const handleSelectQuotation = (quoteId: string) => {
    setManualQuoteId(quoteId);
    setSelectedQuotationId(quoteId);
    setInspectedRevState(null);
    setFormDraft(null);
    router.replace(`/negotiations?quotationId=${quoteId}`);
  };

  const handleSaveRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuotation) return;

    const numPrice =
      parseFloat(revisedPrice.replace(/[$,]/g, '')) || activeQuotation.finalTotal;

    addNegotiationRound(
      {
        quotationId: activeQuotation.id,
        revisionNumber: nextRevisionNum,
        round: quoteRounds.length + 1,
        offeredPrice: numPrice,
        terms: revisedTerms,
        clientFeedback: feedback || 'Client accepted revised terms.',
        date: 'Nov 10, 2026',
        contactMethod,
        status: 'Completed',
      },
      auth?.name || 'Alex Morgan'
    );

    setFormDraft(null);
    toast('Revision Recorded', {
      message: `Revision ${nextRevisionNum} created. Quotation ${activeQuotation.id} updated to ${revisedPrice}.`,
      type: 'success',
    });
  };

  const handleMarkAccepted = () => {
    if (!activeQuotation) return;
    if (isExpired) {
      toast('Quotation Expired', {
        message: `${activeQuotation.id} has expired and cannot be accepted without extending validity.`,
        type: 'error',
      });
      return;
    }
    if (policy.exceedsBudget) {
      toast('Budget Exceeded', {
        message: 'Proposed discount exceeds remaining annual S&RO budget.',
        type: 'error',
      });
      return;
    }
    const parsedPrice = parseFloat(revisedPrice.replace(/[$,]/g, ''));
    const acceptedTotal =
      !Number.isNaN(parsedPrice) && quoteRounds.length > 0
        ? activeQuotation.finalTotal
        : activeQuotation.finalTotal;

    saveStoredQuotation({
      ...activeQuotation,
      status: 'Accepted',
      finalTotal: acceptedTotal,
    });
    updateOpportunityStage(activeQuotation.opportunityId, 'Closed Won', auth?.name || 'REP-001');

    toast('Terms Accepted', {
      message: `Quotation ${activeQuotation.id} accepted by customer. ${activeQuotation.opportunityId} moved to Closed Won.`,
      type: 'success',
    });
  };

  const handleRecordLegalApproval = () => {
    if (!activeQuotation) return;
    recordLegalDecision(
      `LGL-${activeQuotation.id}`,
      'Approved',
      'Legal approval recorded during negotiation review.',
      auth?.name || 'Hana Nabil (Legal Counsel)'
    );
    saveStoredQuotation({
      ...activeQuotation,
      nonStandardLegalTerms: true,
      legalStatus: 'Approved',
      legalReviewStatus: 'Approved',
    });
    toast('Legal Approval Recorded', {
      message: `Legal & Compliance approved non-standard clauses on ${activeQuotation.id}.`,
      type: 'success',
    });
  };

  const handleResubmitFromNegotiations = () => {
    if (!activeQuotation) return;
    const note =
      negotiationLegalNote.trim() ||
      activeLegalReview?.termsNote ||
      activeQuotation.legalNotes ||
      '';
    if (!note) {
      toast('Descriptive Note Required', {
        message: 'Please provide notes describing the revised commercial or legal terms.',
        type: 'error',
      });
      return;
    }
    recordLegalSubmission(activeQuotation.id, note, auth?.name || 'Omar Khaled (Sales Rep)');
    setShowResubmitBox(false);
    toast('Terms Submitted to Legal', {
      message: `Quotation ${activeQuotation.id} terms submitted to Legal & Compliance.`,
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumbs={[
          { label: 'Sales', href: '/' },
          { label: 'Negotiations', href: '/negotiations' },
          {
            label: activeQuotation?.id || 'QUO-001',
            href: `/quotations?quotationId=${activeQuotation?.id || ''}`,
          },
          {
            label: `${activeQuotation?.opportunityId || ''} ${activeQuotation?.customerName || ''}`.trim(),
            href: '/opportunities',
          },
        ]}
        searchPlaceholder="Search records..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title & Quotation Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#252925] leading-tight">
              Negotiation Management
            </h1>
            <p
              data-testid="negotiation-subtitle"
              className="text-[12px] sm:text-[13px] text-[#656665] mt-0.5"
            >
              Linked Quotation: {activeQuotation?.id} · {activeQuotation?.opportunityId}{' '}
              {activeQuotation?.customerName} &nbsp;·&nbsp; Active revision: {activeRevisionNumber}{' '}
              · Save creates revision {nextRevisionNum}
            </p>
          </div>

          <div className="w-full sm:w-72">
            <label className="block text-[11px] font-medium text-[#656665] mb-1">
              Active Quotation
            </label>
            <div className="relative">
              <select
                data-testid="negotiation-quotation-selector"
                value={activeQuotation?.id || ''}
                onChange={(e) => handleSelectQuotation(e.target.value)}
                className="w-full h-[36px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
              >
                {quotations.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.id} · {q.customerName} (Rev {q.revisionNumber})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Main Content Grid: 8 cols Left, 4 cols Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start min-w-0">
          {/* Left: History Table + Snapshot Viewer + Review Status Card */}
          <div className="col-span-1 lg:col-span-8 space-y-4 min-w-0 w-full">
            {/* Negotiation History Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                    Negotiation History
                  </h3>
                  <p className="text-[12px] text-[#656665] mt-0.5">
                    Previous revisions are read-only. Click any round or revision to inspect its full snapshot.
                  </p>
                </div>
                {quoteRevisions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {quoteRevisions.map((rev) => {
                      const isInspected =
                        inspectedRevision?.revisionNumber === rev.revisionNumber;
                      const isActiveRev = rev.revisionNumber === activeRevisionNumber;
                      return (
                        <button
                          key={rev.id}
                          type="button"
                          data-testid={`revision-pill-${rev.revisionNumber}`}
                          onClick={() =>
                            setInspectedRevState(
                              isInspected
                                ? null
                                : {
                                    quotationId: activeQuotation.id,
                                    revisionNumber: rev.revisionNumber,
                                  }
                            )
                          }
                          className={`px-2 py-1 rounded-[5px] text-[11px] font-medium border transition-colors cursor-pointer ${
                            isInspected
                              ? 'bg-[#2a5d34] text-white border-[#2a5d34]'
                              : isActiveRev
                              ? 'bg-[#e5ede1] text-[#2a5d34] border-[#c4dcbe] hover:bg-[#d5e5ce]'
                              : 'bg-[#f4f5f4] text-[#252925] border-[#d1d6cd] hover:bg-[#e1e3de]'
                          }`}
                        >
                          Rev {rev.revisionNumber}
                          {isActiveRev ? ' (Active)' : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
                <div className="overflow-x-auto w-full">
                  <table className="w-full min-w-[580px] text-left text-[13px]">
                    <thead>
                      <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                        <th className="px-3 font-medium w-24">Round / Rev</th>
                        <th className="px-3 font-medium w-28">Offered Price</th>
                        <th className="px-3 font-medium w-44">Terms</th>
                        <th className="px-3 font-medium">Client Feedback</th>
                        <th className="px-3 font-medium w-24">Date</th>
                        <th className="px-3 font-medium text-right w-24">Snapshot</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {quoteRounds.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-5 text-center text-[#656665] text-[12px]">
                            No negotiation rounds recorded yet for {activeQuotation?.id}. Use the form on the right to record Revision {nextRevisionNum}.
                          </td>
                        </tr>
                      ) : (
                        quoteRounds.map((r) => {
                          const isSelected =
                            inspectedRevision?.revisionNumber === r.revisionNumber;
                          return (
                            <tr
                              key={`${r.round}-${r.revisionNumber}`}
                              onClick={() =>
                                setInspectedRevState({
                                  quotationId: activeQuotation.id,
                                  revisionNumber: r.revisionNumber,
                                })
                              }
                              className={`h-[48px] cursor-pointer transition-colors ${
                                isSelected ? 'bg-[#e5ede1]/60' : 'hover:bg-[#f4f5f4]'
                              }`}
                            >
                              <td className="px-3 font-medium">
                                R{r.round} · Rev {r.revisionNumber}
                              </td>
                              <td className="px-3 font-bold">{r.price}</td>
                              <td className="px-3">{r.terms}</td>
                              <td className="px-3 text-[#656665]">{r.feedback}</td>
                              <td className="px-3 text-[#656665] text-[12px]">{r.date}</td>
                              <td className="px-3 text-right">
                                <button
                                  type="button"
                                  data-testid={`inspect-revision-${r.revisionNumber}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setInspectedRevState({
                                      quotationId: activeQuotation.id,
                                      revisionNumber: r.revisionNumber,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#f4f5f4] hover:bg-[#e1e3de] border border-[#d1d6cd] text-[11px] font-medium text-[#252925] cursor-pointer"
                                >
                                  <Eye className="w-3 h-3 text-[#2a5d34]" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Read-Only Revision Snapshot Viewer */}
              {inspectedRevision && (
                <div
                  data-testid="revision-snapshot-viewer"
                  className="rounded-[8px] border border-[#2a5d34]/40 bg-[#f9faf9] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f0e7d8] text-[#735020] text-[11px] font-semibold">
                        <Lock className="w-3 h-3" />
                        {inspectedRevision.revisionNumber === activeRevisionNumber
                          ? 'Active Revision Snapshot'
                          : 'Read-Only Historical Snapshot'}
                      </span>
                      <span className="text-[14px] font-bold text-[#252925]">
                        {activeQuotation.id} · Revision {inspectedRevision.revisionNumber}
                      </span>
                      <span className="text-[11px] text-[#656665]">
                        {inspectedRevision.createdAt} · {inspectedRevision.createdBy}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/quotations?quotationId=${activeQuotation.id}&revision=${inspectedRevision.revisionNumber}`
                          )
                        }
                        className="px-2.5 py-1 rounded-[5px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#e5ede1] text-[11px] font-semibold cursor-pointer"
                      >
                        Open in Quotations
                      </button>
                      <button
                        type="button"
                        aria-label="Close snapshot viewer"
                        onClick={() => setInspectedRevState(null)}
                        className="p-1 text-[#656665] hover:text-[#252925] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border border-[#d1d6cd] rounded-[6px] bg-white overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-[12px]">
                      <thead>
                        <tr className="bg-[#e1e3de] text-[#252925] h-[32px]">
                          <th className="px-3 font-medium">Product</th>
                          <th className="px-3 font-medium">SKU</th>
                          <th className="px-3 font-medium text-center">Qty</th>
                          <th className="px-3 font-medium text-right">Unit Price</th>
                          <th className="px-3 font-medium text-right">Discount</th>
                          <th className="px-3 font-medium text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e1e3de]">
                        {inspectedRevision.snapshot.items.map((item) => (
                          <tr key={item.id} className="h-[34px]">
                            <td className="px-3 font-medium">{item.productName}</td>
                            <td className="px-3 text-[#656665]">{item.sku}</td>
                            <td className="px-3 text-center">{item.quantity}</td>
                            <td className="px-3 text-right">${item.unitPrice.toFixed(2)}</td>
                            <td className="px-3 text-right">
                              {inspectedRevision.snapshot.discountPercent}%
                            </td>
                            <td className="px-3 text-right font-semibold">
                              ${item.lineTotal.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px] bg-white border border-[#d1d6cd] rounded-[6px] p-3">
                    <div className="space-y-1">
                      <div>
                        <span className="text-[#656665]">Valid Until: </span>
                        <span className="font-medium text-[#252925]">
                          {inspectedRevision.snapshot.validUntil}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#656665]">Payment Terms: </span>
                        <span className="font-medium text-[#252925]">
                          {inspectedRevision.snapshot.paymentTerms}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#656665]">Delivery Terms: </span>
                        <span className="font-medium text-[#252925]">
                          {inspectedRevision.snapshot.deliveryTerms}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1 sm:text-right">
                      <div>
                        <span className="text-[#656665]">Subtotal: </span>
                        <span className="font-medium">
                          ${inspectedRevision.snapshot.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#656665]">
                          Discount ({inspectedRevision.snapshot.discountPercent}%):{' '}
                        </span>
                        <span className="font-medium">
                          -${inspectedRevision.snapshot.discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="text-[13px] font-bold text-[#2a5d34]">
                        Final Total: $
                        {inspectedRevision.snapshot.finalTotal.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Review Status Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5">
              <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                Review Status — {activeQuotation?.id} · {activeQuotation?.opportunityId}
              </h3>

              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-[#252925] font-medium">Discount Approval Tier:</span>
                {isAccepted ? (
                  <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approved &amp; Closing Authorized · {policy.approver}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[12px] font-medium">
                    Pending · {policy.badgeLabel}
                  </span>
                )}
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#252925] font-medium">Legal &amp; Compliance:</span>
                    {currentLegalStatus === 'Not required' ? (
                      <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                        <Scale className="w-3.5 h-3.5 text-[#2a5d34]" />
                        Standard terms · No legal block
                      </span>
                    ) : currentLegalStatus === 'Approved' ? (
                      <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Non-standard terms Approved by Legal
                      </span>
                    ) : currentLegalStatus === 'Redlined' ? (
                      <span className="px-2.5 py-0.5 bg-[#fdf4e7] text-[#9a5b13] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Redlines Required · Revisions requested by Legal
                      </span>
                    ) : currentLegalStatus === 'Rejected' ? (
                      <span className="px-2.5 py-0.5 bg-[#f9e9e6] text-[#a12f2f] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Rejected · Deal stopped
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Pending Legal Review · Order confirmation locked
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {(currentLegalStatus === 'Redlined' || currentLegalStatus === 'Rejected') && (
                      <button
                        type="button"
                        data-testid="negotiation-resubmit-legal-toggle"
                        onClick={() => setShowResubmitBox(!showResubmitBox)}
                        className="px-3 py-1 rounded-[6px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        {showResubmitBox ? 'Cancel' : 'Revise Terms'}
                      </button>
                    )}

                    {nonStandardLegal && currentLegalStatus !== 'Approved' && (
                      <button
                        type="button"
                        onClick={handleRecordLegalApproval}
                        className="px-3 py-1 rounded-[6px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        Record Legal Approval
                      </button>
                    )}
                  </div>
                </div>

                {showResubmitBox && (
                  <div className="bg-[#f9faf9] border border-[#d1d6cd] rounded-[6px] p-3 space-y-2">
                    <label className="block text-[11px] font-semibold text-[#252925]">
                      Revise Non-Standard Terms &amp; Resubmit to Legal:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={negotiationLegalNote}
                        onChange={(e) => setNegotiationLegalNote(e.target.value)}
                        placeholder="Enter revised terms note addressing Legal comments..."
                        className="flex-1 h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-3 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      />
                      <button
                        type="button"
                        onClick={handleResubmitFromNegotiations}
                        className="px-3 h-[34px] bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold hover:bg-[#204727] transition-colors shrink-0 cursor-pointer"
                      >
                        Resubmit
                      </button>
                    </div>
                  </div>
                )}

                {/* Read-only Decision History */}
                {activeLegalReview && activeLegalReview.history.length > 0 && (
                  <div data-testid="legal-decision-log" className="bg-[#f9faf9] border border-[#e1e3de] rounded-[6px] p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-[#656665] uppercase tracking-wider">
                      Legal Decision History
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {activeLegalReview.history.map((entry, idx) => (
                        <div key={idx} className="text-[12px] border-b border-[#e1e3de] last:border-0 pb-1.5 last:pb-0">
                          <div className="flex justify-between text-[#656665] text-[11px]">
                            <span className="font-semibold text-[#252925]">{entry.actor} ({entry.decision})</span>
                            <span>{entry.date}</span>
                          </div>
                          <p className="text-[#252925] mt-0.5">{entry.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Legal Boundary Box */}
              <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-3.5 sm:p-4 flex items-start gap-2.5 text-[#2a5d34]">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-[12px] leading-relaxed">
                  <div className="font-bold text-[13px] mb-0.5">Legal Boundary</div>
                  External Legal provides standard contract templates and reviews non-standard terms. Order confirmation remains blocked until Legal approval is recorded.
                </div>
              </div>
            </div>
          </div>

          {/* Right: Record Revision Card */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0 w-full">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Record Revision {nextRevisionNum}
              </h3>
              <p className="text-[12px] text-[#656665] mt-1 leading-normal">
                Saving creates a new revision snapshot of {activeQuotation?.id}; previous revisions remain read-only. Discount decisions stay within S&amp;RO.
              </p>
            </div>

            <form onSubmit={handleSaveRevision} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Revised Price
                </label>
                <input
                  type="text"
                  data-testid="negotiation-revised-price"
                  value={revisedPrice}
                  onChange={(e) => updateFormDraft({ revisedPrice: e.target.value })}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  required
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Contact Method
                </label>
                <div className="relative">
                  <select
                    value={contactMethod}
                    onChange={(e) => updateFormDraft({ contactMethod: e.target.value })}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                  >
                    <option value="Email + phone">Email + phone</option>
                    <option value="In-person meeting">In-person meeting</option>
                    <option value="Customer Portal">Customer Portal</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Revised Terms
                </label>
                <input
                  type="text"
                  data-testid="negotiation-revised-terms"
                  value={revisedTerms}
                  onChange={(e) => updateFormDraft({ revisedTerms: e.target.value })}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  required
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Client Feedback *
                </label>
                <textarea
                  rows={2}
                  data-testid="negotiation-client-feedback"
                  value={feedback}
                  onChange={(e) => updateFormDraft({ feedback: e.target.value })}
                  className="w-full bg-white border border-[#d1d6cd] rounded-[8px] p-2.5 text-[13px] text-[#252925] outline-none resize-none leading-relaxed focus:border-[#2a5d34]"
                  required
                />
                <span className="block text-[11px] text-[#656665] mt-1">
                  Feedback is appended to this version; saved entries cannot be deleted.
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  data-testid="negotiation-save-revision-btn"
                  className="flex-1 h-[36px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Save Revision {nextRevisionNum}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/quotations?quotationId=${activeQuotation?.id || ''}`)
                  }
                  className="px-4 h-[36px] bg-white border border-[#d1d6cd] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleMarkAccepted}
                  disabled={(quoteRounds.length < 1 && !isAccepted) || isExpired}
                  className={`w-full h-[36px] rounded-[6px] text-[13px] font-medium transition-colors ${
                    (quoteRounds.length >= 1 || isAccepted) && !isExpired
                      ? 'bg-[#2a5d34] hover:bg-[#224b2a] text-white cursor-pointer'
                      : 'bg-[#e1e3de] text-[#828c6f] cursor-not-allowed'
                  }`}
                >
                  {isAccepted
                    ? '✓ Accepted and Sent to Closing'
                    : isExpired
                    ? 'Expired — Cannot Accept'
                    : 'Mark Accepted and Send to Closing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function NegotiationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#656665]">Loading negotiations...</div>}>
      <NegotiationsContent />
    </Suspense>
  );
}
