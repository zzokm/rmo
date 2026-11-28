'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import {
  addCancellation,
  addSalesOrder,
  getSelectedQuotationId,
  saveStoredQuotation,
  setSelectedQuotationId,
  recordLegalDecision,
  upsertOrderFeedback,
  addStoredReservation,
  updateStoredReservation,
  awardMountainBucks,
} from '@/lib/storage';
import { evaluateDiscountPolicy } from '@/lib/discount-policy';
import { getConversionReadiness } from '@/lib/conversion-checks';
import { getEffectiveQuotationStatus, isQuotationExpired } from '@/lib/quotations';
import { useToast } from '@/components/ui/Toast';
import { AlertCircle, ChevronDown, RotateCcw, Info, CheckCircle2, ThumbsUp, ThumbsDown } from 'lucide-react';
import { CancellationRefundRequest, FeedbackRating, SalesOrder, WarehouseReservation } from '@/types';
import { isConfirmedOrder } from '@/lib/metrics';

export default function SalesOrdersPage() {
  const {
    salesOrders,
    cancellations,
    quotations,
    budget,
    auth,
    feedbacks,
    reservations,
    legalReviews,
    approvals,
    discountBudget,
    customersLoyalty,
  } = useRmoData();
  const { toast } = useToast();

  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const quotation = useMemo(() => {
    const targetId = selectedQuoteId || getSelectedQuotationId();
    if (targetId) {
      const found = quotations.find((q) => q.id === targetId);
      if (found) return found;
    }
    return quotations[0];
  }, [quotations, selectedQuoteId]);

  const readiness = useMemo(
    () =>
      getConversionReadiness(
        quotation,
        reservations,
        approvals,
        legalReviews,
        budget,
        discountBudget?.remainingBudget
      ),
    [quotation, reservations, approvals, legalReviews, budget, discountBudget?.remainingBudget]
  );

  const customerLoyalty = useMemo(
    () =>
      customersLoyalty.find(
        (c) => c.customerName.toLowerCase().trim() === quotation?.customerName.toLowerCase().trim()
      ),
    [customersLoyalty, quotation?.customerName]
  );

  const [requestType, setRequestType] = useState('Cancellation');
  const [reason, setReason] = useState('Customer requested cancellation before shipment.');
  const [hasModifiedReq, setHasModifiedReq] = useState(false);
  const [activeTab, setActiveTab] = useState<'Previous Requests' | 'Order History'>('Previous Requests');
  const [isSubmittingReq, setIsSubmittingReq] = useState(false);

  // Prerequisites checklist states
  const [customerAccepted, setCustomerAccepted] = useState(false);
  const [stockReserved, setStockReserved] = useState(false);
  const [discountApproved, setDiscountApproved] = useState(false);

  // Fulfillment handover state
  const [fulfillmentSent, setFulfillmentSent] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<SalesOrder | null>(null);

  // Post-sales CSAT feedback state
  const eligibleOrders = salesOrders.filter(isConfirmedOrder);
  const [feedbackOrderId, setFeedbackOrderId] = useState<string>('SO-002');
  const [feedbackRating, setFeedbackRating] = useState<FeedbackRating>('positive');
  const [feedbackComment, setFeedbackComment] = useState<string>('');

  const effectiveFeedbackOrderId = eligibleOrders.some((o) => o.id === feedbackOrderId)
    ? feedbackOrderId
    : eligibleOrders[0]?.id ?? '';

  const feedbackByOrderId = new Map(feedbacks.map((f) => [f.orderId, f]));

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveFeedbackOrderId) return;
    upsertOrderFeedback({
      orderId: effectiveFeedbackOrderId,
      rating: feedbackRating,
      comment: feedbackComment,
      recordedBy: auth?.name || 'Sales Representative',
    });
    setFeedbackComment('');
    toast('Post-Sales CSAT Recorded', {
      message: `${feedbackRating === 'positive' ? 'Positive' : 'Negative'} feedback saved for ${effectiveFeedbackOrderId}.`,
      type: 'success',
    });
  };

  const policy = evaluateDiscountPolicy(
    quotation?.discountPercent ?? 15,
    quotation?.discountAmount ?? 360,
    budget
  );
  const currentReservation = reservations.find((r) => r.quotationId === quotation?.id);
  const isStockEffectivelyReserved = stockReserved || currentReservation?.status === 'Confirmed';
  const isExpired = quotation ? isQuotationExpired(quotation) : false;
  const effectiveQuotationStatus = quotation ? getEffectiveQuotationStatus(quotation) : 'Draft';

  const currentLegalReview = useMemo(
    () => legalReviews.find((r) => r.quotationId === quotation?.id),
    [legalReviews, quotation?.id]
  );

  const currentLegalStatus: 'Not required' | 'Pending' | 'Approved' | 'Redlined' | 'Rejected' = useMemo(() => {
    if (!quotation) return 'Not required';
    if (currentLegalReview) return currentLegalReview.status;
    if (!quotation.nonStandardLegalTerms) return 'Not required';
    if (quotation.legalStatus) return quotation.legalStatus;
    if (quotation.legalReviewStatus === 'Approved') return 'Approved';
    if (quotation.legalReviewStatus === 'Redlines Required') return 'Redlined';
    if (quotation.legalReviewStatus === 'Rejected') return 'Rejected';
    return 'Pending';
  }, [quotation, currentLegalReview]);

  const legalReview = currentLegalStatus === 'Not required' || currentLegalStatus === 'Approved';
  const allPrerequisitesMet = readiness.canConvert;

  const handleConvertAndConfirm = () => {
    if (!readiness.canConvert || !quotation || isQuotationExpired(quotation)) {
      toast('Conversion Blocked', {
        message: 'All conversion prerequisites must be met before creating a Sales Order.',
        type: 'error',
      });
      return;
    }
    const newOrderId = `SO-${String(salesOrders.length + 2).padStart(3, '0')}`;
    const newOrder: SalesOrder = {
      id: newOrderId,
      quoteId: quotation.id,
      opportunityId: quotation.opportunityId,
      customerName: quotation.customerName,
      orderTotal: quotation.finalTotal,
      status: 'Confirmed',
      createdAt: 'Just now',
      customerAccepted: true,
      stockReserved: true,
      discountApproved: true,
      legalApproved: true,
      paymentMethod: 'Card',
      customerAcceptedAt: quotation.customerAcceptedAt || new Date().toISOString(),
      mountainBucksRedeemed: quotation.mountainBucksRedeemed ?? 0,
      appliedPromoCodes: quotation.appliedPromoCodes ?? [],
    };

    addSalesOrder(newOrder);
    saveStoredQuotation({ ...quotation, status: 'Converted' });
    setCreatedOrder(newOrder);

    // Award Mountain Bucks to customer (1 buck per $10 of confirmed order)
    const bucksAward = awardMountainBucks(quotation.customerName, quotation.finalTotal, newOrderId);

    toast('Order Confirmed', {
      message: `${newOrderId} created from ${quotation.id}. Awarded ${bucksAward.awarded} Mountain Bucks to ${quotation.customerName}.`,
      type: 'success',
    });
  };

  const handleSendFulfillment = () => {
    setFulfillmentSent(true);
    toast('Handover Sent to Warehousing', {
      message: 'External Warehousing acknowledged receipt. Packing started.',
      type: 'success',
    });
  };

  const handleSubmitCancellation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast('Reason Required', { message: 'Please specify reason for cancellation.', type: 'error' });
      return;
    }

    setIsSubmittingReq(true);
    setTimeout(() => {
      const nextReqId = `REQ-${String(cancellations.length + 14).padStart(3, '0')}`;
      const newReq: CancellationRefundRequest = {
        id: nextReqId,
        orderId: 'SO-002',
        reason,
        requestedAt: '30 Oct 2026, 11:05',
        financeNotified: 'Finance notified · Just now',
        status: 'Pending Finance',
        details: `${requestType} logged by ${auth?.name || 'REP-001'}. Warehousing notified.`,
      };

      addCancellation(newReq);
      setIsSubmittingReq(false);
      setHasModifiedReq(false);
      setActiveTab('Previous Requests');
      toast(`${requestType} Logged`, {
        message: `${nextReqId} submitted. Finance and Warehousing notified.`,
        type: 'success',
      });
    }, 400);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumb="Sales / Sales Orders"
        searchPlaceholder="Search orders, quotations"
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title & Badges Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
            Sales Orders
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {!allPrerequisitesMet ? (
              <span className="px-3 py-1.5 bg-[#f0e7d8] text-[#735020] rounded-[6px] text-[12px] font-medium">
                Conversion blocked — {quotation?.id || 'Quotation'} {effectiveQuotationStatus.toLowerCase()}
              </span>
            ) : (
              <span className="px-3 py-1.5 bg-[#e5ede1] text-[#2a5d34] rounded-[6px] text-[12px] font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Prerequisites Cleared — Ready to Convert
              </span>
            )}
            <span className="px-3.5 py-1.5 bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold">
              SO-002 Confirmed · Packing
            </span>
          </div>
        </div>

        {/* 3 Top Inputs Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Sales Order ID
            </label>
            <input
              type="text"
              disabled
              value={createdOrder ? createdOrder.id : 'Not created'}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Linked Quotation
            </label>
            <div className="relative">
              <select
                value={quotation?.id || ''}
                onChange={(e) => {
                  setSelectedQuoteId(e.target.value);
                  setSelectedQuotationId(e.target.value);
                }}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
              >
                {quotations.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.id} rev{q.revisionNumber} · {q.customerName}
                    {isQuotationExpired(q) ? ' (Expired)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Order Status
            </label>
            <input
              type="text"
              disabled
              value={
                createdOrder
                  ? 'Confirmed'
                  : allPrerequisitesMet
                  ? 'Ready for Confirmation'
                  : 'Conversion blocked'
              }
              className={`w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] font-medium outline-none ${
                allPrerequisitesMet ? 'text-[#2a5d34]' : 'text-[#252925]'
              }`}
            />
          </div>
        </div>

        {/* Main 12-col Grid: Left 8 cols, Right 4 cols */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start min-w-0">
          {/* Left Column */}
          <div className="col-span-1 lg:col-span-8 space-y-4 min-w-0 w-full">
            {/* Order Confirmation Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                  Order Confirmation
                </h3>
                <span className={`px-2.5 py-0.5 rounded-[4px] text-[12px] font-medium ${
                  allPrerequisitesMet ? 'bg-[#e5ede1] text-[#2a5d34]' : 'bg-[#f0e7d8] text-[#735020]'
                }`}>
                  {allPrerequisitesMet ? 'Ready' : 'Blocked'}
                </span>
              </div>

              {quotation && (
                <div className="bg-[#f9faf9] border border-[#d1d6cd] rounded-[6px] p-3 text-[12px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#252925]">{quotation.customerName}</span>
                    <span className="font-bold text-[#2a5d34] text-[13px]">
                      ${quotation.finalTotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[#656665] text-[11px]">
                    <span>Linked: {quotation.id}</span>
                    <span>Valid until: {quotation.validUntil}</span>
                    {quotation.customerAcceptedAt && (
                      <span className="text-[#2a5d34] font-medium">
                        Accepted: {new Date(quotation.customerAcceptedAt).toLocaleDateString()}
                      </span>
                    )}
                    {customerLoyalty && (
                      <span>Loyalty: {customerLoyalty.balance} Bucks available</span>
                    )}
                    {quotation.mountainBucksRedeemed && quotation.mountainBucksRedeemed > 0 ? (
                      <span className="text-[#2a5d34] font-medium">
                        Redeemed: ${quotation.mountainBucksRedeemed} Bucks
                      </span>
                    ) : null}
                    {quotation.appliedPromoCodes && quotation.appliedPromoCodes.length > 0 && (
                      <span className="font-mono text-[#2a5d34] font-semibold">
                        Promos: {quotation.appliedPromoCodes.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Live Prerequisite Checks (Issue #9) */}
              <div className="space-y-2.5">
                {readiness.checks.map((check) => (
                  <div
                    key={check.key}
                    data-testid={`checklist-${check.key}`}
                    className={`rounded-[6px] px-3.5 py-2.5 flex items-start justify-between gap-3 border ${
                      check.satisfied
                        ? 'bg-[#e5ede1] border-[#c4dcbe] text-[#2a5d34]'
                        : 'bg-[#f9e9e6] border-[#f2c6c0] text-[#a12f2f]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {check.satisfied ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2a5d34]" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#a12f2f]" />
                      )}
                      <div className="text-[12px] min-w-0">
                        <div className="font-bold text-[13px] flex items-center gap-2">
                          <span>{check.label}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              check.satisfied
                                ? 'bg-[#d2dbd0] text-[#2a5d34]'
                                : 'bg-[#fbdcd7] text-[#a12f2f]'
                            }`}
                          >
                            {check.satisfied ? 'Satisfied' : 'Action Required'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[12px] leading-snug">{check.reason}</div>
                      </div>
                    </div>
                    {!check.satisfied && check.fixLink && (
                      <Link
                        href={check.fixLink}
                        data-testid={`fix-${check.key}-link`}
                        className="px-2.5 py-1 bg-[#a12f2f] hover:bg-[#852323] text-white text-[11px] font-semibold rounded shrink-0 transition-colors shadow-sm"
                      >
                        {check.fixActionLabel || 'Fix'}
                      </Link>
                    )}
                  </div>
                ))}
              </div>

              {/* Action row */}
              <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handleConvertAndConfirm}
                  disabled={!allPrerequisitesMet || !!createdOrder}
                  className={`px-4 py-2 rounded-[6px] text-[13px] font-medium transition-colors ${
                    allPrerequisitesMet && !createdOrder
                      ? 'bg-[#2a5d34] hover:bg-[#224b2a] text-white cursor-pointer'
                      : 'bg-[#e1e3de] text-[#828c6f] cursor-not-allowed'
                  }`}
                >
                  {createdOrder ? 'Order Confirmed' : 'Convert & Confirm'}
                </button>
                <span className={`text-[12px] font-normal ${allPrerequisitesMet ? 'text-[#2a5d34]' : 'text-[#a12f2f]'}`}>
                  {createdOrder
                    ? 'Sales order successfully generated and recorded.'
                    : allPrerequisitesMet
                    ? 'All requirements satisfied. Click to confirm order.'
                    : 'Order confirmation blocked — resolve prerequisites above.'}
                </span>
              </div>
            </div>

            {/* Warehousing Handover Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                  Warehousing Handover
                </h3>
                <span className={`px-2.5 py-0.5 rounded-[4px] text-[12px] font-medium ${
                  fulfillmentSent ? 'bg-[#e5ede1] text-[#2a5d34]' : 'bg-[#e1e3de] text-[#656665]'
                }`}>
                  {fulfillmentSent ? 'Sent & Acknowledged' : 'Not sent'}
                </span>
              </div>

              <p className="text-[12px] text-[#252925] leading-relaxed">
                S&RO sends confirmed orders to external Warehousing. Warehousing executes fulfillment and returns acknowledgement status.
              </p>

              <div className="bg-[#e1e3de] rounded-[6px] px-3 py-2 flex items-center gap-2 text-[12px] text-[#252925]">
                <Info className="w-4 h-4 text-[#656665] shrink-0" />
                <span>
                  {createdOrder
                    ? `${createdOrder.id} confirmed · Ready for Warehousing fulfillment transmission.`
                    : `${quotation?.id || 'Quotation'} · Cannot send to Warehousing until order is Confirmed.`}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSendFulfillment}
                  disabled={!createdOrder || fulfillmentSent}
                  className={`px-3.5 py-1.5 rounded-[6px] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    createdOrder && !fulfillmentSent
                      ? 'bg-[#2a5d34] text-white hover:bg-[#224b2a] cursor-pointer'
                      : 'bg-[#e1e3de] border border-[#828c6f] text-[#252925] cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{fulfillmentSent ? 'Handover Complete' : createdOrder ? 'Transmit to Warehousing' : 'Retry'}</span>
                </button>
                <span className="text-[12px] text-[#656665]">
                  {fulfillmentSent ? 'Acknowledged in 1.2s' : 'Retry becomes available only after a failed transmission.'}
                </span>
              </div>
            </div>

            {/* Bottom Left Card: SO-002 Acknowledged (aligned with right column bottom in PDF Page 8) */}
            <div className="bg-[#e5ede1] border border-[#2a5d34] rounded-[8px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[14px] sm:text-[15px] font-bold text-[#2a5d34]">
                  SO-002 · Confirmed → Packing
                </div>
                <div className="text-[12px] text-[#252925]">
                  Accepted quote · Stock reserved · Discount approved by S&RO
                </div>
                <div className="text-[11px] text-[#656665]">
                  Sent 29 Oct 14:40 → Warehousing acknowledged 14:41
                </div>
              </div>

              <div className="shrink-0">
                <span className="px-3.5 py-1.5 bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold inline-block">
                  Acknowledged
                </span>
              </div>
            </div>

            {/* Post-Sales CSAT Feedback Card */}
            <div
              data-testid="csat-feedback-card"
              className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                    Post-Sales Customer Feedback (CSAT)
                  </h3>
                  <p className="text-[12px] text-[#656665]">
                    Record positive or negative post-sales feedback for confirmed &amp; delivered orders.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[12px] font-medium self-start sm:self-auto">
                  {feedbacks.filter((f) => f.rating === 'positive').length}/{feedbacks.length} positive
                </span>
              </div>

              <form onSubmit={handleSaveFeedback} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Closed / Confirmed Order
                    </label>
                    <div className="relative">
                      <select
                        data-testid="csat-order-select"
                        value={effectiveFeedbackOrderId}
                        onChange={(e) => setFeedbackOrderId(e.target.value)}
                        className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                      >
                        {eligibleOrders.map((order) => {
                          const existingFb = feedbackByOrderId.get(order.id);
                          return (
                            <option key={order.id} value={order.id}>
                              {order.id} · {order.customerName} ({order.status})
                              {existingFb ? ` — ${existingFb.rating}` : ''}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Customer Rating
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="csat-rating-positive"
                        onClick={() => setFeedbackRating('positive')}
                        className={`h-[38px] rounded-[8px] border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          feedbackRating === 'positive'
                            ? 'bg-[#e5ede1] border-[#2a5d34] text-[#2a5d34]'
                            : 'bg-white border-[#d1d6cd] text-[#252925] hover:bg-[#f4f5f4]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Positive</span>
                      </button>
                      <button
                        type="button"
                        data-testid="csat-rating-negative"
                        onClick={() => setFeedbackRating('negative')}
                        className={`h-[38px] rounded-[8px] border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          feedbackRating === 'negative'
                            ? 'bg-[#f9e9e6] border-[#a12f2f] text-[#a12f2f]'
                            : 'bg-white border-[#d1d6cd] text-[#252925] hover:bg-[#f4f5f4]'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Negative</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    data-testid="csat-comment-input"
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Optional post-sales note (e.g. delivery speed, product quality)..."
                    className="flex-1 h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  />
                  <button
                    type="submit"
                    data-testid="csat-submit-button"
                    disabled={!effectiveFeedbackOrderId}
                    className="px-4 h-[38px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    Record Feedback
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: Cancellation / Refund */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0 w-full">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#252925]">
                Cancellation / Refund
              </h3>
              <span className="px-2 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-medium">
                SO-002
              </span>
            </div>

            <p className="text-[12px] text-[#656665] leading-normal">
              Submit a cancellation or refund request. Finance may receive relevant notifications. No payment execution via this form.
            </p>

            <form onSubmit={handleSubmitCancellation} className="space-y-3">
              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Confirmed Order
                </label>
                <input
                  type="text"
                  disabled
                  value="SO-002 / QUO-002 · Packing"
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Request Type
                </label>
                <div className="relative">
                  <select
                    value={requestType}
                    onChange={(e) => {
                      setRequestType(e.target.value);
                      setHasModifiedReq(true);
                    }}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                  >
                    <option value="Cancellation">Cancellation</option>
                    <option value="Refund">Refund</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Reason *
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setHasModifiedReq(true);
                  }}
                  className="w-full bg-white border border-[#d1d6cd] rounded-[8px] p-2.5 text-[13px] text-[#252925] outline-none resize-none leading-relaxed focus:border-[#2a5d34]"
                  required
                />
              </div>

              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#252925] font-medium">Request Status</span>
                <span className="px-2.5 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[12px] font-medium">
                  Pending Review
                </span>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isSubmittingReq}
                  className={`px-4 h-[34px] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
                    hasModifiedReq
                      ? 'bg-[#2a5d34] hover:bg-[#224b2a] text-white'
                      : 'bg-[#e1e3de] hover:bg-[#d5d8d1] border border-[#828c6f] text-[#252925]'
                  }`}
                >
                  {isSubmittingReq ? 'Submitting…' : hasModifiedReq ? 'Submit Request' : 'Request submitted'}
                </button>
              </div>
            </form>

            {/* Tabs & History Box */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center gap-0 text-[13px] border-b border-[#d1d6cd]">
                <button
                  type="button"
                  onClick={() => setActiveTab('Previous Requests')}
                  className={`px-3 py-1.5 rounded-t-[6px] border border-b-0 transition-colors cursor-pointer ${
                    activeTab === 'Previous Requests'
                      ? 'bg-[#e5ede1] border-[#828c6f] text-[#252925] font-medium'
                      : 'border-transparent text-[#656665] hover:text-[#252925]'
                  }`}
                >
                  Previous Requests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Order History')}
                  className={`px-3 py-1.5 rounded-t-[6px] border border-b-0 transition-colors cursor-pointer ${
                    activeTab === 'Order History'
                      ? 'bg-[#e5ede1] border-[#828c6f] text-[#252925] font-medium'
                      : 'border-transparent text-[#656665] hover:text-[#252925]'
                  }`}
                >
                  Order History
                </button>
              </div>

              {activeTab === 'Previous Requests' ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cancellations.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-[#f4f5f4] rounded-[6px] border border-[#d1d6cd] text-[12px] space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#252925]">
                        <span>{c.id} · {c.orderId}</span>
                        <span className="px-2 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[11px] font-normal">
                          {c.status}
                        </span>
                      </div>
                      <div className="text-[#656665]">{c.financeNotified || c.requestedAt}</div>
                      <div className="text-[#252925]">{c.reason || c.details}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {salesOrders.map((so) => (
                    <div
                      key={so.id}
                      className="p-3 bg-[#f4f5f4] rounded-[6px] border border-[#d1d6cd] text-[12px] space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#252925]">
                        <span>{so.id} · {so.customerName}</span>
                        <span className="px-2 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[11px] font-medium">
                          {so.status}
                        </span>
                      </div>
                      <div className="text-[#656665]">Total: ${so.orderTotal?.toLocaleString()} · {so.createdAt}</div>
                      <div className="text-[#252925]">{so.warehouseAcknowledgedTime || 'Dispatched via Denver'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
