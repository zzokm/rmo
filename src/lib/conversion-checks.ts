'use client';

import {
  Quotation,
  WarehouseReservation,
  DiscountApproval,
  LegalReview,
  ConversionCheckItem,
  ConversionReadiness,
  BudgetRequest,
} from '@/types';
import { isQuotationExpired } from './quotations';
import { evaluateDiscountPolicy } from './discount-policy';

export function getConversionReadiness(
  quotation: Quotation | null | undefined,
  reservations: WarehouseReservation[],
  approvals: DiscountApproval[],
  legalReviews: LegalReview[],
  budget?: BudgetRequest | null,
  remainingBudget?: number
): ConversionReadiness {
  if (!quotation) {
    return {
      canConvert: false,
      checks: [
        {
          key: 'accepted',
          label: 'Customer Acceptance',
          satisfied: false,
          reason: 'No quotation selected for conversion.',
        },
      ],
    };
  }

  const checks: ConversionCheckItem[] = [];

  // 1. Customer Acceptance
  const isAccepted = quotation.status === 'Accepted' || Boolean(quotation.customerAcceptedAt);
  checks.push({
    key: 'accepted',
    label: 'Customer Acceptance',
    satisfied: isAccepted,
    reason: isAccepted
      ? `Customer signature recorded on ${quotation.customerAcceptedAt ? new Date(quotation.customerAcceptedAt).toLocaleDateString() : 'file'}.`
      : `Quotation status is "${quotation.status}". Customer acceptance must be recorded prior to conversion.`,
    fixLink: `/quotations?quotationId=${quotation.id}`,
    fixActionLabel: 'Record Acceptance',
  });

  // 2. Validity & Not Expired
  const expired = isQuotationExpired(quotation);
  checks.push({
    key: 'not_expired',
    label: 'Quotation Validity',
    satisfied: !expired,
    reason: !expired
      ? `Quotation is within active validity period (valid until ${quotation.validUntil}).`
      : `Quotation expired on ${quotation.validUntil}. Extend validity date to reactivate.`,
    fixLink: `/quotations?quotationId=${quotation.id}`,
    fixActionLabel: 'Extend Validity',
  });

  // 3. Discount Approval Status
  const policy = evaluateDiscountPolicy(
    quotation.discountPercent ?? 0,
    quotation.discountAmount ?? 0,
    budget,
    remainingBudget
  );
  let discountSatisfied = true;
  let discountReason = 'Discount within sales representative standard delegation (no approval needed).';

  if (policy.exceedsBudget) {
    discountSatisfied = false;
    discountReason = `Discount exceeds remaining annual S&RO budget ($${policy.remainingBudget.toFixed(2)}).`;
  } else if (policy.requiresApproval) {
    const approval = approvals.find((a) => a.quotationId === quotation.id);
    if ((approval && approval.status === 'Approved') || quotation.discountApprovalStatus === 'Approved') {
      discountSatisfied = true;
      discountReason = `${quotation.discountPercent}% discount officially approved by ${approval?.resolvedBy || quotation.discountApprovalComment || policy.approver}.`;
    } else {
      discountSatisfied = false;
      discountReason = `${quotation.discountPercent}% discount requires ${policy.approver} sign-off. Status: ${approval?.status || quotation.discountApprovalStatus || 'Pending'}.`;
    }
  }

  checks.push({
    key: 'discount',
    label: 'S&RO Discount Review',
    satisfied: discountSatisfied,
    reason: discountReason,
    fixLink: `/approvals`,
    fixActionLabel: 'Review Approvals',
  });

  // 4. Legal & Compliance Review
  const review = legalReviews.find((r) => r.quotationId === quotation.id);
  const isFlagged = Boolean(quotation.nonStandardLegalTerms);
  let legalSatisfied = true;
  let legalReason = 'Standard contract terms (Legal & Compliance sign-off not required).';

  if (isFlagged) {
    const effectiveStatus = review?.status || quotation.legalStatus || 'Pending';
    if (effectiveStatus === 'Approved') {
      legalSatisfied = true;
      legalReason = `Non-standard clauses reviewed and approved by Legal Counsel (${review?.history?.slice(-1)[0]?.actor || 'Hana Nabil'}).`;
    } else {
      legalSatisfied = false;
      legalReason = `Quotation flagged with non-standard terms. Legal status: ${effectiveStatus}.`;
    }
  }

  checks.push({
    key: 'legal',
    label: 'Legal & Compliance Review',
    satisfied: legalSatisfied,
    reason: legalReason,
    fixLink: `/legal`,
    fixActionLabel: 'Open Legal Inbox',
  });

  // 5. Warehouse Stock Reservation
  const reservation = reservations.find((r) => r.quotationId === quotation.id);
  const stockSatisfied = reservation?.status === 'Confirmed';
  const stockReason = stockSatisfied
    ? `Warehouse inventory reserved and confirmed at Denver HQ (Reservation ID: ${reservation.id}).`
    : reservation?.status === 'Shortage'
    ? 'Denver warehouse reported inventory shortage for this quotation.'
    : reservation?.status === 'Pending'
    ? 'Stock reservation requested; awaiting Denver warehouse confirmation.'
    : 'No warehouse stock reservation recorded. Request reservation from Quotations page.';

  checks.push({
    key: 'stock',
    label: 'Warehouse Stock Reservation',
    satisfied: stockSatisfied,
    reason: stockReason,
    fixLink: `/warehousing`,
    fixActionLabel: 'Warehouse Hub',
  });

  const canConvert = checks.every((c) => c.satisfied);

  return {
    canConvert,
    checks,
  };
}
