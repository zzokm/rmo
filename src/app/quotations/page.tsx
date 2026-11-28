'use client';

import React, { Suspense, useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import {
  getSelectedQuotationId,
  saveStoredQuotation,
  setSelectedQuotationId,
  getAvailableStockForSku,
  addStoredReservation,
  recordLegalSubmission,
  unflagLegalTerms,
  createDiscountApproval,
  resolveDiscountApproval,
  deductDiscountBudget,
} from '@/lib/storage';
import {
  formatDateYMD,
  getEffectiveQuotationStatus,
  getTierDefaultUnitPrice,
  isTradeCustomerTier,
  sortRevisionsAsc,
  validateUnitPriceInput,
  validateValidUntilDate,
} from '@/lib/quotations';
import { evaluateDiscountPolicy } from '@/lib/discount-policy';
import { validatePromoCode } from '@/lib/promotions';
import { notify, resolveFor } from '@/lib/notifications';
import { can } from '@/lib/permissions';
import { useToast } from '@/components/ui/Toast';
import {
  ChevronDown,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  Scale,
  Search,
  Lock,
  History,
  Clock,
  PackageCheck,
} from 'lucide-react';
import { Quotation, QuotationLineItem, QuotationStatus, WarehouseReservation, UserRole } from '@/types';

type QuotationFilterTab =
  | 'All'
  | 'Draft'
  | 'Pending Approval'
  | 'Sent'
  | 'Accepted'
  | 'Expired';

const FILTER_TABS: QuotationFilterTab[] = [
  'All',
  'Draft',
  'Pending Approval',
  'Sent',
  'Accepted',
  'Expired',
];

interface DraftOverrides {
  quotationId: string;
  status?: QuotationStatus;
  discountPercent?: number;
  lineItems?: QuotationLineItem[];
  warehouseChecked?: boolean;
  nonStandardLegal?: boolean;
  legalNotes?: string;
  validUntil?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  notes?: string;
  mountainBucksRedeemed?: number;
  customerAcceptedAt?: string;
}

function getStatusBadgeClass(status: QuotationStatus): string {
  switch (status) {
    case 'Accepted':
    case 'Converted':
      return 'bg-[#e5ede1] text-[#2a5d34]';
    case 'Pending Approval':
      return 'bg-[#f0e7d8] text-[#735020]';
    case 'Sent':
    case 'Negotiating':
      return 'bg-[#e1e3de] text-[#252925]';
    case 'Expired':
    case 'Rejected':
      return 'bg-[#f9e9e6] text-[#a12f2f]';
    default:
      return 'bg-[#e1e3de] text-[#252925]';
  }
}

function QuotationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, quotations, quotationRevisions, products, budget, reservations, legalReviews, discountBudget, approvals, promoRules, customersLoyalty } = useRmoData();
  const { toast } = useToast();

  const queryQuoteId = searchParams.get('quotationId');
  const queryRevisionRaw = searchParams.get('revision');
  const queryRevisionNum = queryRevisionRaw ? parseInt(queryRevisionRaw, 10) : null;

  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<QuotationFilterTab>('All');
  const [listSearch, setListSearch] = useState('');
  const [selectedRevisionState, setSelectedRevisionState] = useState<{
    quotationId: string;
    revisionNumber: number;
  } | null>(null);

  const [draft, setDraft] = useState<DraftOverrides | null>(null);
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [priceErrors, setPriceErrors] = useState<Record<string, string>>({});
  const [isRetryingWarehouse, setIsRetryingWarehouse] = useState(false);
  const [openCatalogMenu, setOpenCatalogMenu] = useState(false);
  const [inlineComment, setInlineComment] = useState('');

  const catalogRef = useRef<HTMLDivElement>(null);
  const nextItemIdRef = useRef(10);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catalogRef.current && !catalogRef.current.contains(e.target as Node)) {
        setOpenCatalogMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Resolve active quotation: manual selection takes priority over query param so clicking a row in the list switches quotes immediately
  const activeQuotation: Quotation = useMemo(() => {
    const targetId = manualSelectedId || queryQuoteId || getSelectedQuotationId();
    if (targetId) {
      const found = quotations.find((q) => q.id === targetId);
      if (found) return found;
    }
    return quotations[0];
  }, [quotations, manualSelectedId, queryQuoteId]);

  useEffect(() => {
    if (activeQuotation?.id) {
      setSelectedQuotationId(activeQuotation.id);
    }
  }, [activeQuotation?.id]);

  // Filterable list computations
  const statusCounts = useMemo(() => {
    const counts: Record<QuotationFilterTab, number> = {
      All: quotations.length,
      Draft: 0,
      'Pending Approval': 0,
      Sent: 0,
      Accepted: 0,
      Expired: 0,
    };
    for (const q of quotations) {
      const eff = getEffectiveQuotationStatus(q);
      if (eff in counts) {
        counts[eff as QuotationFilterTab] += 1;
      }
    }
    return counts;
  }, [quotations]);

  const filteredQuotations = useMemo(() => {
    const query = listSearch.trim().toLowerCase();
    return quotations.filter((q) => {
      const eff = getEffectiveQuotationStatus(q);
      if (statusFilter !== 'All' && eff !== statusFilter) return false;
      if (!query) return true;
      return (
        q.id.toLowerCase().includes(query) ||
        q.opportunityId.toLowerCase().includes(query) ||
        q.opportunityTitle.toLowerCase().includes(query) ||
        q.customerName.toLowerCase().includes(query) ||
        eff.toLowerCase().includes(query)
      );
    });
  }, [quotations, statusFilter, listSearch]);

  // Revisions for active quotation
  const revisionsForActive = useMemo(
    () =>
      sortRevisionsAsc(
        quotationRevisions.filter((r) => r.quotationId === activeQuotation?.id)
      ),
    [quotationRevisions, activeQuotation?.id]
  );

  const activeRevisionNumber = activeQuotation?.revisionNumber ?? 1;
  const requestedRevisionNumber =
    selectedRevisionState?.quotationId === activeQuotation?.id
      ? selectedRevisionState.revisionNumber
      : queryRevisionNum && Number.isFinite(queryRevisionNum)
      ? queryRevisionNum
      : activeRevisionNumber;

  const inspectedEarlierRevision = useMemo(() => {
    if (requestedRevisionNumber >= activeRevisionNumber) return null;
    return (
      revisionsForActive.find((r) => r.revisionNumber === requestedRevisionNumber) ?? null
    );
  }, [revisionsForActive, requestedRevisionNumber, activeRevisionNumber]);

  const isReadOnlySnapshot = Boolean(inspectedEarlierRevision);

  // Scoped draft overrides (only apply when matching activeQuotation.id and not viewing an earlier snapshot)
  const activeDraft =
    draft && draft.quotationId === activeQuotation?.id && !isReadOnlySnapshot ? draft : null;

  const rawStatus: QuotationStatus =
    activeDraft?.status ?? activeQuotation?.status ?? 'Draft';

  const validUntil = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.validUntil
    : activeDraft?.validUntil ?? activeQuotation?.validUntil ?? '2026-11-30';

  const effectiveStatus: QuotationStatus = isReadOnlySnapshot
    ? getEffectiveQuotationStatus(activeQuotation)
    : getEffectiveQuotationStatus({ status: rawStatus, validUntil });

  const isExpired = effectiveStatus === 'Expired';
  const validFromDisplay = activeQuotation?.validFrom || formatDateYMD(new Date());
  const validUntilValidation = isReadOnlySnapshot
    ? { valid: true }
    : validateValidUntilDate(validUntil, validFromDisplay);
  const validUntilError = validUntilValidation.valid
    ? null
    : validUntilValidation.error || 'Valid Until must be a future date.';

  const discountPercentVal = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.discountPercent
    : activeDraft?.discountPercent ?? activeQuotation?.discountPercent ?? 0;

  const lineItems = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.items
    : activeDraft?.lineItems ?? activeQuotation?.lineItems ?? [];

  const warehouseState: 'offline' | 'checked' =
    (activeDraft?.warehouseChecked ?? activeQuotation?.warehouseStatus === 'Checked')
      ? 'checked'
      : 'offline';

  const nonStandardLegalTerms =
    activeDraft?.nonStandardLegal ?? Boolean(activeQuotation?.nonStandardLegalTerms);
  const legalNotes = activeDraft?.legalNotes ?? activeQuotation?.legalNotes ?? '';

  const activeLegalReview = useMemo(
    () => legalReviews.find((r) => r.quotationId === activeQuotation?.id),
    [legalReviews, activeQuotation?.id]
  );

  const currentLegalStatus: 'Not required' | 'Pending' | 'Approved' | 'Redlined' | 'Rejected' = useMemo(() => {
    if (!activeQuotation) return 'Not required';
    if (activeLegalReview) return activeLegalReview.status;
    if (!nonStandardLegalTerms) return 'Not required';
    if (activeQuotation.legalStatus) return activeQuotation.legalStatus;
    if (activeQuotation.legalReviewStatus === 'Approved') return 'Approved';
    if (activeQuotation.legalReviewStatus === 'Redlines Required') return 'Redlined';
    if (activeQuotation.legalReviewStatus === 'Rejected') return 'Rejected';
    return 'Pending';
  }, [activeQuotation, activeLegalReview, nonStandardLegalTerms]);
  const paymentTerms = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.paymentTerms
    : activeDraft?.paymentTerms ?? activeQuotation?.paymentTerms ?? 'Net 30';

  const deliveryTerms = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.deliveryTerms
    : activeDraft?.deliveryTerms ??
      activeQuotation?.deliveryTerms ??
      'Standard Freight · FOB Denver';

  const notes = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.notes
    : activeDraft?.notes ?? activeQuotation?.notes ?? '';

  const displayRevisionNumber = isReadOnlySnapshot
    ? inspectedEarlierRevision!.revisionNumber
    : activeRevisionNumber;

  const updateDraft = (patch: Partial<Omit<DraftOverrides, 'quotationId'>>) => {
    if (!activeQuotation || isReadOnlySnapshot) return;
    setDraft((prev) => ({
      ...(prev && prev.quotationId === activeQuotation.id
        ? prev
        : { quotationId: activeQuotation.id }),
      ...patch,
      quotationId: activeQuotation.id,
    }));
  };

  const handleSelectQuotation = (q: Quotation) => {
    setManualSelectedId(q.id);
    setSelectedQuotationId(q.id);
    setSelectedRevisionState(null);
    setDraft(null);
    setPriceInputs({});
    setPriceErrors({});
    setOpenCatalogMenu(false);
    router.replace(`/quotations?quotationId=${q.id}`);
  };

  const handleSelectRevision = (revNum: number) => {
    if (!activeQuotation) return;
    if (revNum >= activeQuotation.revisionNumber) {
      setSelectedRevisionState(null);
      router.replace(`/quotations?quotationId=${activeQuotation.id}`);
    } else {
      setSelectedRevisionState({ quotationId: activeQuotation.id, revisionNumber: revNum });
    }
  };

  // Customer loyalty account
  const customerAccount = useMemo(() => {
    if (!activeQuotation) return null;
    return (
      customersLoyalty.find(
        (c) =>
          c.customerName.toLowerCase().trim() === activeQuotation.customerName.toLowerCase().trim()
      ) || null
    );
  }, [customersLoyalty, activeQuotation?.customerName]);

  const mountainBucksBalance =
    customerAccount?.balance ?? activeQuotation?.mountainBucksAvailable ?? 0;
  const mountainBucksRedeemedVal = isReadOnlySnapshot
    ? (activeQuotation?.mountainBucksRedeemed ?? 0)
    : (activeDraft?.mountainBucksRedeemed ?? activeQuotation?.mountainBucksRedeemed ?? 0);

  // Recalculations
  const subtotalGross = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.subtotal
    : lineItems.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);

  const linePromoDiscountTotal = lineItems.reduce((acc, item) => acc + (item.promoDiscount ?? 0), 0);
  const tierDiscountAmount = (subtotalGross * discountPercentVal) / 100;
  const totalDiscountDollars = linePromoDiscountTotal + tierDiscountAmount + mountainBucksRedeemedVal;
  const combinedDiscountPercent =
    subtotalGross > 0 ? Math.round(((totalDiscountDollars / subtotalGross) * 100) * 10) / 10 : 0;

  const discountAmount = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.discountAmount
    : totalDiscountDollars;

  const finalTotal = isReadOnlySnapshot
    ? inspectedEarlierRevision!.snapshot.finalTotal
    : Math.max(0, subtotalGross - totalDiscountDollars);

  const isPromoEligible = subtotalGross >= 2500;
  const policy = evaluateDiscountPolicy(
    combinedDiscountPercent,
    totalDiscountDollars,
    budget,
    discountBudget?.remainingBudget
  );

  const activeApproval = useMemo(() => {
    if (!activeQuotation) return null;
    return approvals.find((a) => a.quotationId === activeQuotation.id) || null;
  }, [approvals, activeQuotation]);

  const isApprovalPendingOrRejected =
    policy.requiresApproval &&
    (!activeApproval || activeApproval.status === 'Pending' || activeApproval.status === 'Rejected');

  const isSendBlocked =
    isReadOnlySnapshot ||
    isExpired ||
    policy.exceedsBudget ||
    isApprovalPendingOrRejected;

  const canCurrentUserApprove = useMemo(() => {
    if (!auth || !activeApproval || activeApproval.status !== 'Pending') return false;
    if (auth.role === 'Executive') return true;
    if (activeApproval.requiredRole === 'Sales Manager' && can(auth.role, 'approve_discount_manager')) return true;
    if (activeApproval.requiredRole === 'S&RO Director' && can(auth.role, 'approve_discount_director')) return true;
    return false;
  }, [auth, activeApproval]);

  const handleInlineApprove = () => {
    if (!activeApproval || !activeQuotation) return;
    const comment = inlineComment.trim();
    if (!comment) {
      toast('Comment Required', {
        message: 'Provide a mandatory rationale explaining the discount approval decision.',
        type: 'error',
      });
      return;
    }
    const actor = auth ? `${auth.name} (${auth.role})` : 'Approver';
    resolveDiscountApproval(activeApproval.id, 'Approved', comment, actor);
    resolveFor(activeQuotation.id, 'Approved', actor);
    deductDiscountBudget(activeApproval.discountAmount);
    saveStoredQuotation({
      ...activeQuotation,
      status: 'Draft',
      discountApprovalStatus: 'Approved',
      discountApprovalComment: comment,
    });
    setInlineComment('');
    toast('Discount Approved', {
      message: `${activeApproval.discountPercent}% discount approved for ${activeQuotation.id}. Budget deducted: $${activeApproval.discountAmount.toFixed(2)}.`,
      type: 'success',
    });
  };

  const handleInlineReject = () => {
    if (!activeApproval || !activeQuotation) return;
    const comment = inlineComment.trim();
    if (!comment) {
      toast('Comment Required', {
        message: 'Provide a mandatory rationale explaining the discount rejection.',
        type: 'error',
      });
      return;
    }
    const actor = auth ? `${auth.name} (${auth.role})` : 'Approver';
    resolveDiscountApproval(activeApproval.id, 'Rejected', comment, actor);
    resolveFor(activeQuotation.id, 'Rejected', actor);
    saveStoredQuotation({
      ...activeQuotation,
      status: 'Rejected',
      discountApprovalStatus: 'Rejected',
      discountApprovalComment: comment,
    });
    setInlineComment('');
    toast('Discount Rejected', {
      message: `${activeApproval.discountPercent}% discount rejected for ${activeQuotation.id}.`,
      type: 'info',
    });
  };

  const activeReservation = reservations.find((r) => r.quotationId === activeQuotation?.id);
  const shortageItems = lineItems.filter((i) => i.stockStatus === 'Short');
  const hasShortages = shortageItems.length > 0;

  const handleApplyPromoCode = (itemId: string, rawCode: string) => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    const item = lineItems.find((i) => i.id === itemId);
    if (!item) return;
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      updateDraft({
        lineItems: lineItems.map((i) =>
          i.id === itemId
            ? { ...i, promoCode: undefined, promoDiscount: 0, promoError: undefined }
            : i
        ),
      });
      return;
    }
    const lineGross = item.quantity * item.unitPrice;
    const res = validatePromoCode(
      trimmed,
      item.sku,
      activeQuotation.customerTier,
      lineGross,
      promoRules
    );
    if (!res.valid) {
      updateDraft({
        lineItems: lineItems.map((i) =>
          i.id === itemId
            ? { ...i, promoCode: trimmed, promoDiscount: 0, promoError: res.error }
            : i
        ),
      });
      toast('Invalid Promo Code', { message: res.error || 'Promo code rejected.', type: 'error' });
    } else {
      updateDraft({
        lineItems: lineItems.map((i) =>
          i.id === itemId
            ? { ...i, promoCode: trimmed, promoDiscount: res.discountAmount, promoError: undefined }
            : i
        ),
      });
      toast('Promo Code Applied', {
        message: `${trimmed} applied to ${item.productName}: -$${res.discountAmount.toFixed(2)}.`,
        type: 'success',
      });
    }
  };

  const handleRemovePromoCode = (itemId: string) => {
    if (isReadOnlySnapshot) return;
    updateDraft({
      lineItems: lineItems.map((i) =>
        i.id === itemId
          ? { ...i, promoCode: undefined, promoDiscount: 0, promoError: undefined }
          : i
      ),
    });
    toast('Promo Removed', { message: 'Line item promo discount cleared.' });
  };

  const handleRecordCustomerAcceptance = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    if (isExpired) {
      toast('Quotation Expired', {
        message: 'Cannot accept an expired quotation. Extend validity date first.',
        type: 'error',
      });
      return;
    }
    const acceptedAt = new Date().toISOString();
    updateDraft({ status: 'Accepted', customerAcceptedAt: acceptedAt });
    saveStoredQuotation({
      ...activeQuotation,
      status: 'Accepted',
      customerAcceptedAt: acceptedAt,
      discountPercent: discountPercentVal,
      discountAmount: totalDiscountDollars,
      subtotalGross,
      finalTotal,
      validUntil,
      paymentTerms,
      deliveryTerms,
      notes,
      lineItems,
      mountainBucksRedeemed: mountainBucksRedeemedVal,
      appliedPromoCodes: Array.from(
        new Set(lineItems.map((i) => i.promoCode).filter(Boolean) as string[])
      ),
      updatedAt: 'Just now',
    });
    toast('Customer Acceptance Recorded', {
      message: `${activeQuotation.id} marked Accepted. Ready for Sales Order conversion checklist.`,
      type: 'success',
    });
  };

  const handleQuantityChange = (id: string, newQty: number) => {
    if (isReadOnlySnapshot) return;
    const qty = Math.max(1, newQty);
    updateDraft({
      lineItems: lineItems.map((item) => {
        if (item.id === id) {
          const lineTot = qty * item.unitPrice * (1 - discountPercentVal / 100);
          let stockStatus = item.stockStatus;
          let shortfall = item.shortfall;
          let expectedArrival = item.expectedArrival;

          if (warehouseState === 'checked') {
            const product = products.find((p) => p.sku === item.sku);
            const availableStock = getAvailableStockForSku(item.sku, products, reservations);
            if (activeReservation?.status === 'Confirmed') {
              stockStatus = 'Reserved';
            } else if (availableStock >= qty) {
              stockStatus = 'In Stock';
              shortfall = undefined;
              expectedArrival = undefined;
            } else {
              stockStatus = 'Short';
              shortfall = qty - availableStock;
              expectedArrival = product?.expectedArrival || 'Nov 15, 2026';
            }
          }

          return {
            ...item,
            quantity: qty,
            discountPercent: discountPercentVal,
            lineTotal: lineTot,
            stockStatus,
            shortfall,
            expectedArrival,
          };
        }
        return item;
      }),
    });
  };

  const getPriceKey = (itemId: string) => `${activeQuotation?.id || ''}:${itemId}`;
  const hasPriceErrors = lineItems.some((item) => Boolean(priceErrors[getPriceKey(item.id)]));

  const handleUnitPriceChange = (id: string, rawValue: string) => {
    if (isReadOnlySnapshot) return;
    const key = getPriceKey(id);
    setPriceInputs((prev) => ({ ...prev, [key]: rawValue }));
    const validation = validateUnitPriceInput(rawValue);
    if (!validation.valid || validation.value === undefined) {
      setPriceErrors((prev) => ({
        ...prev,
        [key]: validation.error || 'Invalid unit price',
      }));
      return;
    }

    const nextPrice = validation.value;
    setPriceErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    updateDraft({
      lineItems: lineItems.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            unitPrice: nextPrice,
            discountPercent: discountPercentVal,
            lineTotal: item.quantity * nextPrice * (1 - discountPercentVal / 100),
          };
        }
        return item;
      }),
    });
  };

  const handleAddProduct = (productSku: string) => {
    if (isReadOnlySnapshot) return;
    const p = products.find((prod) => prod.sku === productSku);
    if (!p) return;

    const defaultUnitPrice = getTierDefaultUnitPrice(p, activeQuotation?.customerTier);
    let initialStockStatus: QuotationLineItem['stockStatus'] = 'Not checked';
    let initialShortfall: number | undefined = undefined;
    let initialArrival: string | undefined = undefined;

    if (warehouseState === 'checked') {
      const availableStock = getAvailableStockForSku(p.sku, products, reservations);
      if (activeReservation?.status === 'Confirmed') {
        initialStockStatus = 'Reserved';
      } else if (availableStock >= 5) {
        initialStockStatus = 'In Stock';
      } else {
        initialStockStatus = 'Short';
        initialShortfall = 5 - availableStock;
        initialArrival = p.expectedArrival || 'Nov 15, 2026';
      }
    }

    const newItem: QuotationLineItem = {
      id: `item-${nextItemIdRef.current++}`,
      productName: p.name.split(' (')[0],
      sku: p.sku,
      quantity: 5,
      unitPrice: defaultUnitPrice,
      discountPercent: discountPercentVal,
      stockStatus: initialStockStatus,
      shortfall: initialShortfall,
      expectedArrival: initialArrival,
      lineTotal: 5 * defaultUnitPrice * (1 - discountPercentVal / 100),
    };

    updateDraft({ lineItems: [...lineItems, newItem] });
    setOpenCatalogMenu(false);
    toast('Product Added', {
      message: `${p.name} added to ${activeQuotation.id} at $${defaultUnitPrice.toFixed(2)}.`,
      type: 'success',
    });
  };

  const handleRemoveItem = (id: string) => {
    if (isReadOnlySnapshot) return;
    if (lineItems.length <= 1) {
      toast('Action Blocked', {
        message: 'A quotation requires at least one product item.',
        type: 'error',
      });
      return;
    }
    const key = getPriceKey(id);
    setPriceInputs((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setPriceErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    updateDraft({ lineItems: lineItems.filter((item) => item.id !== id) });
    toast('Item Removed', { message: 'Line item deleted.' });
  };

  const getSyncedLineItems = (checkedOverride?: boolean) => {
    const isChecked = checkedOverride ?? warehouseState === 'checked';
    return lineItems.map((item) => {
      let stockStatus: QuotationLineItem['stockStatus'] = 'Not checked';
      let shortfall: number | undefined = undefined;
      let expectedArrival: string | undefined = undefined;

      if (isChecked) {
        const product = products.find((p) => p.sku === item.sku);
        const availableStock = getAvailableStockForSku(item.sku, products, reservations);
        if (activeReservation?.status === 'Confirmed') {
          stockStatus = 'Reserved';
        } else if (availableStock >= item.quantity) {
          stockStatus = 'In Stock';
        } else {
          stockStatus = 'Short';
          shortfall = item.quantity - availableStock;
          expectedArrival = product?.expectedArrival || 'Nov 15, 2026';
        }
      }

      return {
        ...item,
        discountPercent: discountPercentVal,
        stockStatus,
        shortfall,
        expectedArrival,
        lineTotal: Math.max(
          0,
          item.quantity * item.unitPrice * (1 - discountPercentVal / 100) -
            (item.promoDiscount ?? 0)
        ),
      };
    });
  };

  const handleRetryWarehouse = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    setIsRetryingWarehouse(true);
    setTimeout(() => {
      setIsRetryingWarehouse(false);
      const checkedItems = getSyncedLineItems(true);
      const anyShortage = checkedItems.some((i) => i.stockStatus === 'Short');
      updateDraft({ warehouseChecked: true, lineItems: checkedItems });
      saveStoredQuotation({
        ...activeQuotation,
        status: rawStatus,
        discountPercent: discountPercentVal,
        discountAmount,
        subtotalGross,
        finalTotal,
        validUntil,
        paymentTerms,
        deliveryTerms,
        notes,
        lineItems: checkedItems,
        promoEligible: isPromoEligible,
        warehouseStatus: 'Checked',
        warehouseLastChecked: 'Just now',
        nonStandardLegalTerms,
        legalReviewStatus: nonStandardLegalTerms
          ? activeQuotation.legalReviewStatus === 'Approved'
            ? 'Approved'
            : 'Pending Legal Review'
          : 'Not Required',
        legalNotes,
      });
      if (anyShortage) {
        toast('Inventory Shortage Detected', {
          message: 'One or more items exceed warehouse available stock. Expected arrival dates displayed.',
          type: 'info',
        });
      } else {
        toast('Warehouse Stock Checked', {
          message: 'Warehouse stock confirmed: Denver HQ stock available.',
          type: 'success',
        });
      }
    }, 400);
  };

  const handleRequestWarehouseReservation = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    const resId = `RES-${Date.now().toString().slice(-4)}`;
    const newRes: WarehouseReservation = {
      id: resId,
      quotationId: activeQuotation.id,
      items: lineItems.map((li) => ({ sku: li.sku, qty: li.quantity })),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    addStoredReservation(newRes);
    notify('Warehousing', {
      type: 'stock_reservation',
      itemId: resId,
      title: `Stock Reservation Request: ${activeQuotation.id}`,
      body: `Reserve ${lineItems.map((li) => `${li.quantity}x ${li.sku}`).join(', ')} for ${activeQuotation.customerName}.`,
      link: '/warehousing',
      actor: auth?.name || 'Sales Representative',
    });
    toast('Reservation Requested', {
      message: `Reservation request ${resId} dispatched to Denver Warehouse inbox.`,
      type: 'success',
    });
  };

  const handleToggleNonStandardLegal = (checked: boolean) => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    updateDraft({ nonStandardLegal: checked });
    const actor = auth?.name || 'Omar Khaled (Sales Rep)';

    if (checked) {
      const defaultNote =
        (legalNotes || '').trim() ||
        activeLegalReview?.termsNote ||
        activeQuotation.legalNotes ||
        'Non-standard commercial terms: custom liability limits and modified warranty riders.';
      if (!legalNotes.trim()) {
        updateDraft({ legalNotes: defaultNote });
      }
      recordLegalSubmission(activeQuotation.id, defaultNote, actor);
      toast('Routed to Legal & Compliance', {
        message: 'Non-standard clauses flagged. Order confirmation is locked until Legal approval.',
        type: 'info',
      });
    } else {
      unflagLegalTerms(activeQuotation.id);
      toast('Standard Legal Terms Restored', {
        message: 'Standard contract terms restored.',
        type: 'success',
      });
    }
  };

  const handleResubmitTerms = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    const note = (legalNotes || '').trim();
    if (!note) {
      toast('Descriptive Note Required', {
        message: 'Please provide a descriptive note of the modified terms.',
        type: 'error',
      });
      return;
    }
    const actor = auth?.name || 'Omar Khaled (Sales Rep)';
    recordLegalSubmission(activeQuotation.id, note, actor);
    toast('Terms Submitted to Legal', {
      message: `Quotation ${activeQuotation.id} terms submitted to Legal & Compliance.`,
      type: 'success',
    });
  };

  const handleSaveDraft = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    if (hasPriceErrors) {
      toast('Invalid Unit Price', {
        message: 'Fix invalid line item unit prices before saving.',
        type: 'error',
      });
      return;
    }
    if (validUntilError) {
      toast('Invalid Validity Date', {
        message: validUntilError,
        type: 'error',
      });
      return;
    }
    if (policy.exceedsBudget) {
      toast('Budget Exceeded', {
        message: `Discount $${discountAmount.toFixed(2)} exceeds remaining S&RO annual budget ($${policy.remainingBudget.toFixed(2)}) by $${policy.overrunAmount.toFixed(2)}.`,
        type: 'error',
      });
      return;
    }

    let nextStatus = rawStatus;
    let nextDiscountApprovalStatus: 'Not Required' | 'Pending' | 'Approved' | 'Rejected' =
      'Not Required';
    let approvalId = activeQuotation.discountApprovalId;

    if (policy.requiresApproval) {
      if (
        activeApproval &&
        activeApproval.status === 'Approved' &&
        activeApproval.discountPercent === discountPercentVal
      ) {
        nextDiscountApprovalStatus = 'Approved';
      } else {
        nextStatus = 'Pending Approval';
        nextDiscountApprovalStatus = 'Pending';
        const newAppr = createDiscountApproval({
          quotationId: activeQuotation.id,
          discountPercent: discountPercentVal,
          discountAmount,
          requiredRole: policy.tier as 'Sales Manager' | 'S&RO Director',
          createdBy: auth?.name || 'Sales Representative',
        });
        approvalId = newAppr.id;

        // Send role-targeted notification per Issue #13 creator API
        notify(policy.tier as UserRole, {
          type: 'discount_approval',
          itemId: activeQuotation.id,
          title:
            policy.tier === 'S&RO Director'
              ? `Director Discount Escalation: ${activeQuotation.id} (${discountPercentVal}%)`
              : `Discount Approval Requested: ${activeQuotation.id}`,
          body: `${auth?.name || 'Sales Rep'} requested a ${discountPercentVal}% discount on ${activeQuotation.id} (${activeQuotation.customerName}, $${discountAmount.toFixed(2)} discount). Requires ${policy.approver} approval.`,
          link: `/quotations?quotationId=${activeQuotation.id}`,
          actor: `${auth?.name || 'Sales Rep'} (${auth?.role || 'Sales Rep'})`,
        });
      }
    }

    const updated: Quotation = {
      ...activeQuotation,
      status: nextStatus,
      discountPercent: discountPercentVal,
      discountAmount,
      subtotalGross,
      finalTotal,
      validUntil,
      paymentTerms,
      deliveryTerms,
      notes,
      lineItems: getSyncedLineItems(),
      promoEligible: isPromoEligible,
      warehouseStatus: warehouseState === 'checked' ? 'Checked' : 'Offline',
      nonStandardLegalTerms,
      legalReviewStatus: nonStandardLegalTerms
        ? activeQuotation.legalReviewStatus === 'Approved'
          ? 'Approved'
          : 'Pending Legal Review'
        : 'Not Required',
      legalNotes,
      mountainBucksRedeemed: mountainBucksRedeemedVal,
      appliedPromoCodes: Array.from(
        new Set(lineItems.map((i) => i.promoCode).filter(Boolean) as string[])
      ),
      customerAcceptedAt: activeDraft?.customerAcceptedAt ?? activeQuotation.customerAcceptedAt,
      updatedAt: 'Just now',
      discountApprovalStatus: nextDiscountApprovalStatus,
      discountApprovalId: approvalId,
    };
    saveStoredQuotation(updated);
    setDraft(null);
    setPriceInputs({});
    setPriceErrors({});
    toast(
      policy.requiresApproval && nextDiscountApprovalStatus === 'Pending'
        ? 'Approval Request Created'
        : 'Quotation Saved',
      {
        message:
          policy.requiresApproval && nextDiscountApprovalStatus === 'Pending'
            ? `${activeQuotation.id} saved and routed to ${policy.approver} for approval.`
            : `${activeQuotation.id} saved with total $${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}.`,
        type: 'success',
      }
    );
  };

  const handleSendQuotation = () => {
    if (isReadOnlySnapshot || !activeQuotation) return;
    if (isExpired) {
      toast('Quotation Expired', {
        message: `${activeQuotation.id} is expired. Extend Valid Until to a future date before sending.`,
        type: 'error',
      });
      return;
    }
    if (hasPriceErrors) {
      toast('Invalid Unit Price', {
        message: 'Fix invalid line item unit prices before sending.',
        type: 'error',
      });
      return;
    }
    if (validUntilError) {
      toast('Invalid Validity Date', {
        message: validUntilError,
        type: 'error',
      });
      return;
    }
    if (policy.exceedsBudget) {
      toast('Budget Exceeded', {
        message: `Discount $${discountAmount.toFixed(2)} exceeds remaining S&RO annual budget ($${policy.remainingBudget.toLocaleString()}) by $${policy.overrunAmount.toFixed(2)}.`,
        type: 'error',
      });
      return;
    }
    if (isApprovalPendingOrRejected) {
      toast('Send Blocked', {
        message: `Quotation cannot be sent while discount approval is ${activeApproval?.status || 'Pending'}. Requires ${policy.approver} approval.`,
        type: 'error',
      });
      return;
    }

    // Deduct budget if not already deducted by approval
    if (discountAmount > 0 && (!activeApproval || activeApproval.status !== 'Approved')) {
      deductDiscountBudget(discountAmount);
    }

    saveStoredQuotation({
      ...activeQuotation,
      status: 'Sent',
      discountPercent: discountPercentVal,
      discountAmount,
      subtotalGross,
      finalTotal,
      validUntil,
      paymentTerms,
      deliveryTerms,
      notes,
      lineItems: getSyncedLineItems(),
      promoEligible: isPromoEligible,
      warehouseStatus: warehouseState === 'checked' ? 'Checked' : 'Offline',
      nonStandardLegalTerms,
      legalReviewStatus: nonStandardLegalTerms
        ? activeQuotation.legalReviewStatus === 'Approved'
          ? 'Approved'
          : 'Pending Legal Review'
        : 'Not Required',
      legalNotes,
      mountainBucksRedeemed: mountainBucksRedeemedVal,
      appliedPromoCodes: Array.from(
        new Set(lineItems.map((i) => i.promoCode).filter(Boolean) as string[])
      ),
      customerAcceptedAt: activeDraft?.customerAcceptedAt ?? activeQuotation.customerAcceptedAt,
      updatedAt: 'Just now',
    });
    updateDraft({ status: 'Sent' });
    toast('Quotation Dispatched', {
      message: `${activeQuotation.id} Revision ${activeRevisionNumber} sent to ${activeQuotation.customerName} ($${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}).`,
      type: 'success',
    });
  };

  const revisionOptions = useMemo(() => {
    const numbers = new Set<number>(revisionsForActive.map((r) => r.revisionNumber));
    numbers.add(activeRevisionNumber);
    return Array.from(numbers).sort((a, b) => b - a);
  }, [revisionsForActive, activeRevisionNumber]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumbs={[
          { label: 'Sales', href: '/' },
          { label: 'Quotations', href: '/quotations' },
          {
            label: activeQuotation?.id || 'QUO-001',
            href: `/quotations?quotationId=${activeQuotation?.id || 'QUO-001'}`,
          },
        ]}
        searchPlaceholder="Search records..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Quotation Management
            </h1>
            <span
              data-testid="active-quotation-status-badge"
              className={`px-2.5 py-0.5 rounded-[4px] text-[13px] font-medium ${getStatusBadgeClass(effectiveStatus)}`}
            >
              {effectiveStatus}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[13px] text-[#252925] font-normal">
              {activeQuotation?.id} · Rev {displayRevisionNumber} · {activeQuotation?.opportunityId}
            </span>
            {can(auth?.role, 'view_approvals') && (
              <Link
                href="/approvals"
                data-testid="approvals-inbox-link"
                className="px-3 py-1 bg-white border border-[#735020] text-[#735020] hover:bg-[#f0e7d8] rounded-[6px] text-[12px] font-medium transition-colors"
              >
                Approvals Inbox
              </Link>
            )}
            <Link
              href="/opportunities"
              className="px-3 py-1 bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#e5ede1] rounded-[6px] text-[12px] font-medium transition-colors"
            >
              + New from Opportunity
            </Link>
          </div>
        </div>

        {/* Filterable Quotations List Selector */}
        <section
          aria-label="Quotations List"
          data-testid="quotations-list-section"
          className="bg-white rounded-[8px] border border-[#d1d6cd] p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_TABS.map((tab) => {
                const isSelected = statusFilter === tab;
                const slug = tab.toLowerCase().replace(/\s+/g, '-');
                return (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`quotations-filter-${slug}`}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2a5d34] text-white font-semibold'
                        : 'bg-[#f4f5f4] text-[#252925] hover:bg-[#e1e3de]'
                    }`}
                  >
                    {tab} ({statusCounts[tab]})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-[#656665] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                data-testid="quotations-list-search"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Filter by ID, customer, opportunity..."
                className="w-full h-[32px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] pl-8 pr-3 text-[12px] text-[#252925] outline-none focus:bg-white focus:border-[#2a5d34]"
              />
            </div>
          </div>

          <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[660px] text-left text-[12px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[34px]">
                    <th className="px-3 font-medium">Quotation</th>
                    <th className="px-3 font-medium">Opportunity</th>
                    <th className="px-3 font-medium">Customer</th>
                    <th className="px-3 font-medium text-center">Rev</th>
                    <th className="px-3 font-medium">Valid Until</th>
                    <th className="px-3 font-medium text-right">Total</th>
                    <th className="px-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  {filteredQuotations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-8 text-center text-[#656665]">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <p className="text-[13px] font-medium text-[#252925]">No quotations match the selected filter</p>
                          {(statusFilter !== 'All' || listSearch.trim() !== '') && (
                            <button
                              type="button"
                              onClick={() => {
                                setStatusFilter('All');
                                setListSearch('');
                              }}
                              className="mt-1 px-3 py-1 text-xs font-semibold text-[#2a5d34] bg-[#e5ede1] hover:bg-[#d8e5d3] rounded-md transition-colors cursor-pointer"
                            >
                              Clear filter
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredQuotations.map((q) => {
                      const isRowActive = q.id === activeQuotation?.id;
                      const rowEffectiveStatus = getEffectiveQuotationStatus(q);
                      return (
                        <tr
                          key={q.id}
                          data-testid={`quotation-row-${q.id}`}
                          onClick={() => handleSelectQuotation(q)}
                          className={`h-[38px] cursor-pointer transition-colors ${
                            isRowActive
                              ? 'bg-[#e5ede1]/70 font-semibold'
                              : 'hover:bg-[#f4f5f4]'
                          }`}
                        >
                          <td className="px-3 font-semibold text-[#2a5d34]">{q.id}</td>
                          <td className="px-3">
                            <span>{q.opportunityId}</span>
                            <span className="text-[#656665] font-normal ml-1.5 hidden sm:inline">
                              · {q.opportunityTitle}
                            </span>
                          </td>
                          <td className="px-3">{q.customerName}</td>
                          <td className="px-3 text-center">Rev {q.revisionNumber}</td>
                          <td className="px-3 text-[#656665]">{q.validUntil}</td>
                          <td className="px-3 text-right font-semibold">
                            ${q.finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${getStatusBadgeClass(rowEffectiveStatus)}`}
                            >
                              {rowEffectiveStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Read-Only Historical Revision Banner */}
        {isReadOnlySnapshot && inspectedEarlierRevision && (
          <div
            data-testid="readonly-revision-banner"
            className="bg-[#f0e7d8] border border-[#d6b98c] rounded-[8px] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-[#5e4015]"
          >
            <div className="flex items-start sm:items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>Read-Only Revision Snapshot:</strong> Viewing {activeQuotation.id} Revision{' '}
                {inspectedEarlierRevision.revisionNumber} ({inspectedEarlierRevision.createdAt} ·{' '}
                {inspectedEarlierRevision.createdBy}). Only the active Revision{' '}
                {activeRevisionNumber} is editable.
              </span>
            </div>
            <button
              type="button"
              data-testid="return-active-revision-btn"
              onClick={() => handleSelectRevision(activeRevisionNumber)}
              className="px-3 py-1 bg-white border border-[#735020] text-[#5e4015] hover:bg-[#faf5ec] rounded-[6px] text-[12px] font-semibold cursor-pointer shrink-0 self-start sm:self-auto"
            >
              Return to Active Rev {activeRevisionNumber}
            </button>
          </div>
        )}

        {/* Expired Quotation Banner */}
        {isExpired && (
          <div
            data-testid="quotation-expired-banner"
            className="bg-[#f9e9e6] border border-[#f2c6c0] rounded-[8px] px-4 py-2.5 flex items-center gap-2 text-[13px] text-[#a12f2f]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Quotation Expired:</strong> Valid Until ({validUntil}) has passed. Expired quotations cannot be marked Accepted or converted to a sales order.
              {rawStatus === 'Draft' ? ' Update Valid Until to a future date to restore Draft.' : ''}
            </span>
          </div>
        )}

        {/* Top 4 Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Quotation ID
            </label>
            <input
              type="text"
              disabled
              data-testid="quotation-id-input"
              value={activeQuotation?.id || ''}
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Linked Opportunity
            </label>
            <input
              type="text"
              disabled
              data-testid="quotation-opportunity-input"
              value={activeQuotation?.opportunityId || ''}
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Quotation Status
            </label>
            <div className="relative">
              <select
                data-testid="quotation-status-select"
                value={effectiveStatus}
                disabled={isReadOnlySnapshot}
                onChange={(e) => {
                  const nextStatus = e.target.value as QuotationStatus;
                  if (nextStatus === 'Accepted' && isExpired) {
                    toast('Action Blocked', {
                      message: 'Expired quotations cannot be marked Accepted. Extend Valid Until first.',
                      type: 'error',
                    });
                    return;
                  }
                  updateDraft({ status: nextStatus });
                }}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34] disabled:bg-[#e1e3de] disabled:cursor-not-allowed"
              >
                <option value="Draft">Draft</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Sent">Sent</option>
                <option value="Negotiating">Negotiating</option>
                <option value="Accepted" disabled={isExpired}>
                  Accepted{isExpired ? ' (Blocked · Expired)' : ''}
                </option>
                <option value="Converted">Converted</option>
                <option value="Rejected">Rejected</option>
                <option value="Expired">Expired</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Revision Selector
            </label>
            <div className="relative">
              <select
                data-testid="quotation-revision-selector"
                value={String(displayRevisionNumber)}
                onChange={(e) => handleSelectRevision(Number(e.target.value))}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
              >
                {revisionOptions.map((revNum) => (
                  <option key={revNum} value={String(revNum)}>
                    Rev {revNum}
                    {revNum === activeRevisionNumber ? ' (Active · Editable)' : ' (Read-only)'}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: Customer / Price List / Discount */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Customer / Tier
            </label>
            <input
              type="text"
              disabled
              value={activeQuotation?.customerTier || ''}
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Approved price list
            </label>
            <input
              type="text"
              disabled
              value={activeQuotation?.priceListName || ''}
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Requested Discount (%)
            </label>
            <div className="relative flex items-center">
              <input
                type="number"
                data-testid="quotation-discount-input"
                min={0}
                max={50}
                step={0.1}
                disabled={isReadOnlySnapshot}
                value={discountPercentVal}
                onChange={(e) => {
                  const num = parseFloat(e.target.value);
                  updateDraft({
                    discountPercent: isNaN(num) ? 0 : Math.min(50, Math.max(0, num)),
                  });
                }}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] pl-3 pr-24 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34] disabled:bg-[#e1e3de] disabled:cursor-not-allowed"
              />
              <span className="absolute right-3 text-[12px] text-[#656665] pointer-events-none">
                % · -${discountAmount.toFixed(2)}
              </span>
            </div>
            <div
              data-testid="quotation-discount-tier"
              className={`mt-1 text-[11px] font-medium ${
                policy.exceedsBudget
                  ? 'text-[#a12f2f]'
                  : policy.tier === 'S&RO Director'
                  ? 'text-[#735020]'
                  : policy.tier === 'Sales Manager'
                  ? 'text-[#735020]'
                  : 'text-[#2a5d34]'
              }`}
            >
              {policy.exceedsBudget ? (
                <span data-testid="quotation-budget-overrun">
                  Blocked · Exceeds remaining annual S&amp;RO budget by $
                  {policy.overrunAmount.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              ) : (
                policy.badgeLabel
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Product catalog select dropdown (1/3 width aligned with grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
          <div ref={catalogRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Active product catalog
            </label>
            <button
              type="button"
              data-testid="catalog-dropdown-toggle"
              disabled={isReadOnlySnapshot}
              onClick={() => setOpenCatalogMenu(!openCatalogMenu)}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors disabled:bg-[#e1e3de] disabled:cursor-not-allowed"
            >
              <span className="text-[#656665] truncate">Select product by name or code</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0" />
            </button>
            {openCatalogMenu && !isReadOnlySnapshot && (
              <div className="absolute top-full mt-1 left-0 w-full sm:w-[420px] bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30 max-h-56 overflow-y-auto">
                {products.map((p) => {
                  const tierPrice = getTierDefaultUnitPrice(p, activeQuotation?.customerTier);
                  return (
                    <button
                      key={p.sku}
                      type="button"
                      data-testid={`catalog-add-${p.sku}`}
                      onClick={() => handleAddProduct(p.sku)}
                      className="w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer text-[#252925]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{p.name}</span>
                        <span className="text-[11px] text-[#656665]">({p.category})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#2a5d34]">${tierPrice.toFixed(2)}</span>
                        <Plus className="w-3.5 h-3.5 text-[#2a5d34]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Notice line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[12px] text-[#656665] pt-0.5">
          <span>
            {isTradeCustomerTier(activeQuotation?.customerTier)
              ? 'Trade pricing applied'
              : 'Standard pricing applied'}{' '}
            ·{' '}
            {isPromoEligible
              ? 'Promotional threshold met ($2,500+ spend).'
              : 'No eligible promotion: minimum spend $2,500 not met.'}
          </span>
          <span>{validFromDisplay}</span>
        </div>

        {/* Main Split: Left 8 cols, Right 4 cols on desktop; stacked on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start min-w-0">
          {/* Left: Table & Alert Box & Policy */}
          <div className="col-span-1 lg:col-span-8 space-y-3.5 min-w-0 w-full">
            {/* Items Table */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden min-w-0">
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[38px]">
                      <th className="px-4 font-medium">Product</th>
                      <th className="px-4 font-medium w-16">Qty</th>
                      <th className="px-4 font-medium">Unit Price</th>
                      <th className="px-4 font-medium w-36">Promo Code</th>
                      <th className="px-4 font-medium">Discount</th>
                      <th className="px-4 font-medium">Stock Status</th>
                      <th className="px-4 font-medium text-right">Line Total</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                    {lineItems.map((item) => {
                      const computedLineTotal = isReadOnlySnapshot
                        ? item.lineTotal
                        : Math.max(
                            0,
                            item.quantity * item.unitPrice * (1 - discountPercentVal / 100) -
                              (item.promoDiscount ?? 0)
                          );
                      return (
                        <tr key={item.id} className="h-[44px]">
                          <td className="px-4 font-medium">{item.productName}</td>
                          <td className="px-4">
                            <input
                              type="number"
                              min={1}
                              disabled={isReadOnlySnapshot}
                              value={item.quantity}
                              onChange={(e) =>
                                handleQuantityChange(item.id, parseInt(e.target.value) || 1)
                              }
                              className="w-14 h-[28px] border border-[#d1d6cd] rounded px-1.5 text-center text-[12px] outline-none disabled:bg-[#f4f5f4]"
                            />
                          </td>
                          <td className="px-4 py-1.5 align-top">
                            <div className="flex items-center gap-1">
                              <span className="text-[#656665] text-[12px]">$</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                data-testid={`line-unit-price-${item.id}`}
                                disabled={isReadOnlySnapshot}
                                value={
                                  priceInputs[getPriceKey(item.id)] !== undefined
                                    ? priceInputs[getPriceKey(item.id)]
                                    : item.unitPrice.toFixed(2)
                                }
                                onChange={(e) => handleUnitPriceChange(item.id, e.target.value)}
                                className={`w-20 h-[28px] border rounded px-1.5 text-right text-[12px] outline-none disabled:bg-[#f4f5f4] ${
                                  priceErrors[getPriceKey(item.id)]
                                    ? 'border-[#a12f2f] bg-[#f9e9e6]/40 focus:border-[#a12f2f]'
                                    : 'border-[#d1d6cd] focus:border-[#2a5d34]'
                                }`}
                              />
                            </div>
                            {priceErrors[getPriceKey(item.id)] && (
                              <div
                                data-testid={`line-unit-price-error-${item.id}`}
                                className="text-[11px] text-[#a12f2f] font-medium mt-0.5 whitespace-nowrap"
                              >
                                {priceErrors[getPriceKey(item.id)]}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-1.5 align-top">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                data-testid={`promo-input-${item.id}`}
                                disabled={isReadOnlySnapshot}
                                placeholder="Code"
                                value={item.promoCode || ''}
                                onChange={(e) => {
                                  const val = e.target.value.toUpperCase();
                                  updateDraft({
                                    lineItems: lineItems.map((i) =>
                                      i.id === item.id ? { ...i, promoCode: val } : i
                                    ),
                                  });
                                }}
                                onBlur={(e) => handleApplyPromoCode(item.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleApplyPromoCode(item.id, (e.target as HTMLInputElement).value);
                                  }
                                }}
                                className={`w-20 h-[28px] border font-mono uppercase text-[11px] rounded px-1.5 outline-none disabled:bg-[#f4f5f4] ${
                                  item.promoError
                                    ? 'border-[#a12f2f] bg-[#f9e9e6]/40'
                                    : item.promoDiscount && item.promoDiscount > 0
                                    ? 'border-[#2a5d34] bg-[#e5ede1]/40 text-[#2a5d34] font-bold'
                                    : 'border-[#d1d6cd] focus:border-[#2a5d34]'
                                }`}
                              />
                              {item.promoCode && (
                                <button
                                  type="button"
                                  onClick={() => handleRemovePromoCode(item.id)}
                                  className="text-[#656665] hover:text-[#a12f2f] text-[11px] font-bold cursor-pointer"
                                  title="Clear promo"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                            {item.promoError ? (
                              <div
                                data-testid={`promo-error-${item.id}`}
                                className="text-[10px] text-[#a12f2f] font-medium mt-0.5 max-w-[140px] leading-tight"
                              >
                                {item.promoError}
                              </div>
                            ) : item.promoDiscount && item.promoDiscount > 0 ? (
                              <div
                                data-testid={`promo-discount-${item.id}`}
                                className="text-[10px] text-[#2a5d34] font-semibold mt-0.5"
                              >
                                -${item.promoDiscount.toFixed(2)}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4">{discountPercentVal}%</td>
                          <td className="px-4">
                            {isReadOnlySnapshot ? (
                              <span
                                className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium ${
                                  item.stockStatus === 'In Stock' || item.stockStatus === 'Reserved'
                                    ? 'bg-[#e5ede1] text-[#2a5d34]'
                                    : item.stockStatus === 'Short'
                                    ? 'bg-[#f9e9e6] text-[#a12f2f]'
                                    : 'bg-[#f0e7d8] text-[#735020]'
                                }`}
                              >
                                {item.stockStatus}
                              </span>
                            ) : warehouseState === 'offline' ? (
                              <span
                                data-testid={`stock-status-${item.id}`}
                                className="px-2.5 py-1 rounded-[6px] text-[12px] font-medium bg-[#f0e7d8] text-[#735020]"
                              >
                                Availability not checked
                              </span>
                            ) : item.stockStatus === 'Reserved' || activeReservation?.status === 'Confirmed' ? (
                              <span
                                data-testid={`stock-status-${item.id}`}
                                className="px-2.5 py-1 rounded-[6px] text-[12px] font-medium bg-[#e5ede1] text-[#2a5d34]"
                              >
                                Reserved
                              </span>
                            ) : item.stockStatus === 'Short' ? (
                              <div className="flex flex-col gap-0.5" data-testid={`stock-status-${item.id}`}>
                                <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-bold bg-[#f9e9e6] text-[#a12f2f] w-fit">
                                  Short (-{item.shortfall || 1})
                                </span>
                                {item.expectedArrival && (
                                  <span className="text-[10px] text-[#8a4b08]">
                                    Arr: {item.expectedArrival}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span
                                data-testid={`stock-status-${item.id}`}
                                className="px-2.5 py-1 rounded-[6px] text-[12px] font-medium bg-[#e5ede1] text-[#2a5d34]"
                              >
                                In Stock
                              </span>
                            )}
                          </td>
                          <td className="px-4 font-medium text-right">
                            ${computedLineTotal.toFixed(2)}
                          </td>
                          <td className="pr-3 text-right">
                            <button
                              type="button"
                              disabled={isReadOnlySnapshot}
                              onClick={() => handleRemoveItem(item.id)}
                              className="text-[#656665] hover:text-[#a12f2f] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Warehouse Alert Box */}
            {warehouseState === 'offline' ? (
              <div className="bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-4 py-2.5 flex items-center justify-between gap-2 text-[13px] text-[#252925]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#252925] shrink-0" />
                  <span>
                    Warehouse Unavailable · Availability not checked ·{' '}
                    {activeQuotation?.warehouseLastChecked || 'Pending'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isReadOnlySnapshot}
                  onClick={handleRetryWarehouse}
                  className="px-3.5 py-1 bg-[#f4f5f4] hover:bg-white border border-[#828c6f] rounded-[6px] text-[12px] font-medium text-[#252925] cursor-pointer transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isRetryingWarehouse ? 'Checking…' : 'Retry Warehouse'}
                </button>
              </div>
            ) : (
              <div
                className={`border rounded-[8px] px-4 py-2.5 flex items-center justify-between gap-2 text-[13px] ${
                  hasShortages
                    ? 'bg-[#fdf3e7] border-[#f5c796] text-[#8a4b08]'
                    : 'bg-[#e5ede1] border-[#c4dcbe] text-[#2a5d34]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {hasShortages ? (
                    <AlertTriangle className="w-4 h-4 text-[#c05621] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#2a5d34] shrink-0" />
                  )}
                  <span>
                    Warehouse Connected ·{' '}
                    {hasShortages
                      ? `Shortages detected (${shortageItems.length} short)`
                      : 'Stock confirmed available (Denver WH)'}{' '}
                    · {activeQuotation?.warehouseLastChecked || 'Just now'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isReadOnlySnapshot}
                  onClick={handleRetryWarehouse}
                  className={`px-3.5 py-1 bg-white rounded-[6px] text-[12px] font-medium cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed border ${
                    hasShortages
                      ? 'hover:bg-[#fbf5ee] border-[#f5c796] text-[#8a4b08]'
                      : 'hover:bg-[#f4f5f4] border-[#c4dcbe] text-[#2a5d34]'
                  }`}
                >
                  {isRetryingWarehouse ? 'Checking…' : 'Recheck'}
                </button>
              </div>
            )}

            {/* Shortage Warning Banner (when shortages exist) */}
            {hasShortages && warehouseState === 'checked' && (
              <div
                data-testid="shortage-warning"
                className="bg-[#fdf3e7] border border-[#f5c796] rounded-[8px] p-3.5 text-[13px] text-[#8a4b08] space-y-2"
              >
                <div className="flex items-center gap-2 font-semibold text-[#8a4b08]">
                  <AlertTriangle className="w-4 h-4 text-[#c05621] shrink-0" />
                  <span>
                    Warehouse Shortage Warning: {shortageItems.length} {shortageItems.length === 1 ? 'item' : 'items'} exceed available stock
                  </span>
                </div>
                <div className="pl-6 text-[12px] text-[#735020] space-y-1">
                  {shortageItems.map((si) => (
                    <div key={si.id} data-testid={`shortage-item-${si.id}`}>
                      • <span className="font-semibold">{si.productName}</span> ({si.sku}): requested{' '}
                      <span className="font-semibold">{si.quantity} units</span>, shortfall of{' '}
                      <span className="font-bold text-[#c05621]">{si.shortfall || 1} units</span> (short by {si.shortfall || 1} units). Expected replenishment arrival:{' '}
                      <span className="font-semibold underline">{si.expectedArrival || 'Nov 15, 2026'}</span>.
                    </div>
                  ))}
                </div>
                <div className="pl-6 text-[11px] text-[#8a4b08]">
                  Adjust line item quantities above to match available stock and click Recheck, or coordinate with the customer based on expected arrival dates.
                </div>
              </div>
            )}

            {/* Reservation Status Card (if request exists) */}
            {activeReservation && (
              <div
                data-testid={`quotation-reservation-${activeReservation.status.toLowerCase()}`}
                className={`border rounded-[8px] p-3.5 flex items-start justify-between gap-3 text-[13px] ${
                  activeReservation.status === 'Confirmed'
                    ? 'bg-[#e5ede1] border-[#c4dcbe] text-[#2a5d34]'
                    : activeReservation.status === 'Shortage'
                    ? 'bg-[#f9e9e6] border-[#f2c6c0] text-[#a12f2f]'
                    : 'bg-[#f0e7d8] border-[#e8d2b2] text-[#735020]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {activeReservation.status === 'Confirmed' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2a5d34]" />
                  ) : activeReservation.status === 'Shortage' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#a12f2f]" />
                  ) : (
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#735020]" />
                  )}
                  <div>
                    <div className="font-semibold">
                      Warehouse Stock Reservation: {activeReservation.status} ({activeReservation.id})
                    </div>
                    <div className="text-[12px] mt-0.5">
                      {activeReservation.status === 'Confirmed' ? (
                        <span>
                          Confirmed by {activeReservation.decidedBy || 'Warehouse Staff'} · Denver WH inventory locked for {activeQuotation.id}.
                        </span>
                      ) : activeReservation.status === 'Shortage' ? (
                        <span>
                          Warehouse reported shortfall: {activeReservation.shortage?.map((s) => `${s.sku} short by ${s.shortfall} (arr. ${s.expectedArrival})`).join(', ') || 'Shortage exists'}. Adjust quantities above and re-request.
                        </span>
                      ) : (
                        <span>
                          Dispatched to Denver Warehouse inbox ({activeReservation.items.length} items). Awaiting Warehouse confirmation.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {activeReservation.status === 'Shortage' ? (
                  <button
                    type="button"
                    onClick={handleRequestWarehouseReservation}
                    className="px-2.5 py-1 bg-[#a12f2f] hover:bg-[#852323] text-white text-xs font-semibold rounded shrink-0 cursor-pointer"
                  >
                    Re-request
                  </button>
                ) : (
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded shrink-0 ${
                      activeReservation.status === 'Confirmed'
                        ? 'bg-[#c4dcbe] text-[#2a5d34]'
                        : 'bg-[#dfd3c3] text-[#735020]'
                    }`}
                  >
                    {activeReservation.status}
                  </span>
                )}
              </div>
            )}

            {/* Legal Review Flag & Routing (FR-22) */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="non-standard-legal-toggle"
                  disabled={isReadOnlySnapshot}
                  checked={nonStandardLegalTerms}
                  onChange={(e) => handleToggleNonStandardLegal(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#2a5d34] rounded border-[#d1d6cd] cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="text-[12px] leading-snug">
                  <div className="font-semibold text-[#252925] flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-[#2a5d34]" />
                    <span>Flag non-standard legal / commercial terms</span>
                  </div>
                  <div className="text-[#656665] mt-0.5">
                    Custom liability limits, modified warranties, delivery penalty clauses, or non-standard return riders.
                  </div>
                </div>
              </label>

              {nonStandardLegalTerms && (
                <div className="space-y-2 pt-1">
                  <div
                    data-testid="legal-routing-alert"
                    className={`rounded-[6px] px-3 py-2 text-[12px] flex items-start gap-2 border ${
                      currentLegalStatus === 'Approved'
                        ? 'bg-[#e5ede1] border-[#c4dcbe] text-[#2a5d34]'
                        : currentLegalStatus === 'Redlined'
                        ? 'bg-[#fdf4e7] border-[#f5d8a0] text-[#9a5b13]'
                        : currentLegalStatus === 'Rejected'
                        ? 'bg-[#f9e9e6] border-[#f2c6c0] text-[#a12f2f]'
                        : 'bg-[#f9e9e6] border-[#f2c6c0] text-[#a12f2f]'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        {currentLegalStatus === 'Approved'
                          ? 'Legal & Compliance Approved: '
                          : currentLegalStatus === 'Redlined'
                          ? 'Redlines Required by Legal: '
                          : currentLegalStatus === 'Rejected'
                          ? 'Rejected by Legal Counsel: '
                          : 'Routed to Legal & Compliance: '}
                      </span>
                      {currentLegalStatus === 'Approved'
                        ? 'Order confirmation block lifted for this quotation.'
                        : currentLegalStatus === 'Redlined'
                        ? 'Legal Counsel requested contract redlines. Revise terms note and resubmit.'
                        : currentLegalStatus === 'Rejected'
                        ? 'Non-standard terms rejected. Order conversion blocked until terms are revised or restored.'
                        : 'Order confirmation is locked until Legal & Compliance records approval.'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#656665]">
                      Non-Standard Terms Note (mandatory for Legal review):
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        data-testid="legal-notes-input"
                        disabled={isReadOnlySnapshot}
                        value={legalNotes}
                        onChange={(e) => updateDraft({ legalNotes: e.target.value })}
                        placeholder="Specify non-standard clause notes for Legal Counsel..."
                        className="flex-1 h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 text-[12px] text-[#252925] outline-none focus:bg-white focus:border-[#2a5d34]"
                      />
                      <button
                        type="button"
                        data-testid="legal-submit-terms-btn"
                        onClick={handleResubmitTerms}
                        disabled={isReadOnlySnapshot}
                        className="px-3 h-[34px] bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold hover:bg-[#204727] transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        {currentLegalStatus === 'Redlined'
                          ? 'Resubmit Terms'
                          : currentLegalStatus === 'Rejected'
                          ? 'Revise & Resubmit'
                          : 'Submit Terms'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Read-Only Legal Decision Log (FR-22) */}
            <div
              data-testid="legal-decision-log"
              className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[#252925] flex items-center gap-1.5 text-[13px]">
                  <Scale className="w-4 h-4 text-[#2a5d34]" />
                  <span>Legal &amp; Compliance Audit Log</span>
                </div>
                <span
                  data-testid="legal-status-badge"
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    currentLegalStatus === 'Approved'
                      ? 'bg-[#e5ede1] text-[#2a5d34]'
                      : currentLegalStatus === 'Pending'
                      ? 'bg-[#f0e7d8] text-[#735020]'
                      : currentLegalStatus === 'Redlined'
                      ? 'bg-[#fdf4e7] text-[#9a5b13]'
                      : currentLegalStatus === 'Rejected'
                      ? 'bg-[#f9e9e6] text-[#a12f2f]'
                      : 'bg-[#e1e3de] text-[#252925]'
                  }`}
                >
                  {currentLegalStatus}
                </span>
              </div>

              {activeLegalReview && activeLegalReview.history && activeLegalReview.history.length > 0 ? (
                <div className="space-y-2 pt-1 border-t border-[#e1e3de]">
                  {activeLegalReview.history.map((entry, idx) => (
                    <div
                      key={idx}
                      data-testid={`legal-log-entry-${idx}`}
                      className="bg-[#f9faf9] border border-[#e1e3de] rounded-[6px] p-2.5 text-[12px] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[#656665]">
                        <span className="font-semibold text-[#252925]">{entry.actor}</span>
                        <span className="text-[11px]">{entry.date}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 mt-0.5 ${
                            entry.decision === 'Approved'
                              ? 'bg-[#e5ede1] text-[#2a5d34]'
                              : entry.decision === 'Redlined'
                              ? 'bg-[#fdf4e7] text-[#9a5b13]'
                              : entry.decision === 'Rejected'
                              ? 'bg-[#f9e9e6] text-[#a12f2f]'
                              : 'bg-[#f0e7d8] text-[#735020]'
                          }`}
                        >
                          {entry.decision}
                        </span>
                        <span className="text-[#252925] break-words">{entry.comment}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[12px] text-[#656665] py-1 border-t border-[#e1e3de]">
                  {nonStandardLegalTerms
                    ? 'Pending initial legal review. Awaiting Legal & Compliance action.'
                    : 'No legal review history. Quotation uses standard RMO contract terms.'}
                </div>
              )}
            </div>

            {/* Policy Notes Box */}
            <div className="bg-[#e1e3de] rounded-[8px] p-4 text-[12px] text-[#252925] space-y-1.5 leading-relaxed">
              <div>Marketing · External — provides approved products, price lists and promotional rules.</div>
              <div>Discount policy · 0–10% Sales Rep · 10.1–15% Sales Manager · 15.1%+ S&amp;RO Director (within Finance annual budget).</div>
              <div>Legal · External — reviews non-standard terms before order confirmation.</div>
            </div>
          </div>

          {/* Right: Quotation Summary Card */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0 w-full">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[18px] font-bold text-[#252925]">
                Quotation Summary
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f5f4] border border-[#d1d6cd] text-[#252925]">
                <History className="w-3 h-3 text-[#2a5d34]" />
                Rev {displayRevisionNumber}
              </span>
            </div>

            {/* Dates row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Valid From
                </label>
                <input
                  type="date"
                  data-testid="quotation-valid-from-input"
                  disabled
                  value={validFromDisplay}
                  className="w-full h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Valid Until
                </label>
                <input
                  type="date"
                  data-testid="quotation-valid-until-input"
                  disabled={isReadOnlySnapshot}
                  value={validUntil}
                  onChange={(e) => updateDraft({ validUntil: e.target.value })}
                  className={`w-full h-[34px] bg-white border rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none disabled:bg-[#f4f5f4] ${
                    validUntilError
                      ? 'border-[#a12f2f] focus:border-[#a12f2f]'
                      : 'border-[#d1d6cd] focus:border-[#2a5d34]'
                  }`}
                />
                {validUntilError && (
                  <div
                    data-testid="quotation-valid-until-error"
                    className="mt-1 text-[11px] text-[#a12f2f] font-medium"
                  >
                    {validUntilError}
                  </div>
                )}
              </div>
            </div>

            {/* Payment & Delivery Terms */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Payment Terms
                </label>
                <input
                  type="text"
                  disabled={isReadOnlySnapshot}
                  value={paymentTerms}
                  onChange={(e) => updateDraft({ paymentTerms: e.target.value })}
                  className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34] disabled:bg-[#f4f5f4]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Delivery Terms
                </label>
                <input
                  type="text"
                  disabled={isReadOnlySnapshot}
                  value={deliveryTerms}
                  onChange={(e) => updateDraft({ deliveryTerms: e.target.value })}
                  className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34] disabled:bg-[#f4f5f4]"
                />
              </div>
            </div>

            {notes && (
              <div className="text-[11px] text-[#656665] bg-[#f4f5f4] rounded-[6px] px-2.5 py-2 border border-[#e1e3de]">
                <span className="font-semibold text-[#252925]">Terms / Notes: </span>
                <span data-testid="quotation-summary-notes">{notes}</span>
              </div>
            )}

            <div className="pt-2 border-t border-[#d1d6cd] space-y-2 text-[13px]">
              <div className="flex items-center justify-between text-[#252925]">
                <span>Subtotal (gross)</span>
                <span className="font-medium">
                  ${subtotalGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              {linePromoDiscountTotal > 0 && (
                <div className="flex items-center justify-between text-[#2a5d34]">
                  <span>Promotional Discounts</span>
                  <span className="font-medium">
                    -${linePromoDiscountTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#252925]">
                <span>Commercial Tier Discount ({discountPercentVal}%)</span>
                <span className="font-medium">
                  -${tierDiscountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              {mountainBucksRedeemedVal > 0 && (
                <div className="flex items-center justify-between text-[#2a5d34]">
                  <span>Mountain Bucks Redeemed</span>
                  <span className="font-medium">
                    -${mountainBucksRedeemedVal.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#656665] text-[11px]">
                <span>Total Combined Discount</span>
                <span className="font-semibold text-[#252925]">
                  {combinedDiscountPercent}% (-${totalDiscountDollars.toFixed(2)})
                </span>
              </div>
              <div className="flex items-center justify-between text-[16px] font-bold text-[#252925] pt-1 border-t border-[#d1d6cd]">
                <span>Final Total</span>
                <span data-testid="quotation-final-total">
                  ${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#d1d6cd] space-y-1 text-[12px]">
              <div className="font-medium text-[#252925]">S&amp;RO Discount Budget Impact</div>
              <div className="text-[#656665]">
                Approval tier: <span className="font-semibold text-[#252925]">{policy.approver}</span>
              </div>
              <div className={policy.exceedsBudget ? 'text-[#a12f2f] font-semibold' : 'text-[#656665]'}>
                Remaining annual budget: ${policy.remainingBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })} → $
                {policy.projectedRemainingBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              {policy.exceedsBudget && (
                <div className="text-[#a12f2f] font-semibold text-[11px]">
                  Overrun: ${policy.overrunAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (Blocked)
                </div>
              )}
            </div>

            {/* Approval Governance Card / Section */}
            <div className="pt-3 border-t border-[#d1d6cd] space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#252925]">Discount Approval Status</span>
                <span
                  data-testid="quotation-approval-status"
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    activeApproval?.status === 'Approved'
                      ? 'bg-[#e5ede1] text-[#2a5d34]'
                      : activeApproval?.status === 'Rejected'
                      ? 'bg-[#f9e9e6] text-[#a12f2f]'
                      : policy.requiresApproval
                      ? 'bg-[#f0e7d8] text-[#735020]'
                      : 'bg-[#e1e3de] text-[#252925]'
                  }`}
                >
                  {activeApproval?.status || (policy.requiresApproval ? 'Pending' : 'Not required')}
                </span>
              </div>

              {activeApproval?.comment && (
                <div className="bg-[#f4f5f4] rounded-[6px] p-2 border border-[#d1d6cd] text-[11px] text-[#252925]">
                  <span className="font-semibold">Approver Comment: </span>
                  <span data-testid="quotation-approver-comment" className="italic">
                    {activeApproval.comment}
                  </span>
                  {activeApproval.resolvedBy && (
                    <div className="text-[#656665] text-[10px] mt-0.5">
                      Decided by {activeApproval.resolvedBy}
                    </div>
                  )}
                </div>
              )}

              {/* Inline Decision Box for Sales Manager / S&RO Director / Executive */}
              {canCurrentUserApprove && (
                <div
                  data-testid="quotation-approval-decision-box"
                  className="bg-[#f0e7d8]/40 border border-[#d1d6cd] rounded-[6px] p-2.5 space-y-2"
                >
                  <div className="text-[11px] font-semibold text-[#735020]">
                    Action Required · {activeApproval?.requiredRole} Review
                  </div>
                  <textarea
                    rows={2}
                    data-testid="approval-comment-input"
                    value={inlineComment}
                    onChange={(e) => setInlineComment(e.target.value)}
                    placeholder="Enter mandatory decision comment..."
                    className="w-full bg-white border border-[#d1d6cd] rounded-[4px] p-1.5 text-[11px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="approve-discount-btn"
                      onClick={handleInlineApprove}
                      className="px-2.5 py-1 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[4px] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Approve Discount
                    </button>
                    <button
                      type="button"
                      data-testid="reject-discount-btn"
                      onClick={handleInlineReject}
                      className="px-2.5 py-1 bg-[#a12f2f] hover:bg-[#832626] text-white rounded-[4px] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Reject Discount
                    </button>
                  </div>
                </div>
              )}

              {/* Hide-not-disable notice for Sales Rep when pending */}
              {!canCurrentUserApprove && activeApproval?.status === 'Pending' && (
                <div className="text-[11px] text-[#735020] bg-[#f0e7d8]/50 p-2 rounded border border-[#d1d6cd]">
                  Awaiting {activeApproval.requiredRole} sign-off. &quot;Send Quotation&quot; is locked until approved.
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#d1d6cd] space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[#252925]">Customer Loyalty Account</div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-[#e5ede1] text-[#2a5d34] font-medium">
                  {customerAccount?.tier || 'Trade'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#656665]">
                <span>Mountain Bucks Balance</span>
                <span className="font-bold text-[#2a5d34]" data-testid="mountain-bucks-balance">
                  {mountainBucksBalance} Bucks (${mountainBucksBalance}.00)
                </span>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#656665]">Redeem Mountain Bucks ($1 = 1 Buck)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={mountainBucksBalance}
                    disabled={isReadOnlySnapshot || mountainBucksBalance <= 0}
                    value={mountainBucksRedeemedVal}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(mountainBucksBalance, parseInt(e.target.value) || 0));
                      updateDraft({ mountainBucksRedeemed: val });
                    }}
                    className="w-24 h-[32px] bg-white border border-[#d1d6cd] rounded px-2 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34] disabled:bg-[#f4f5f4]"
                    data-testid="redeem-mountain-bucks-input"
                  />
                  <button
                    type="button"
                    disabled={isReadOnlySnapshot || mountainBucksBalance <= 0}
                    onClick={() => {
                      const maxUsable = Math.min(
                        mountainBucksBalance,
                        Math.floor(subtotalGross - linePromoDiscountTotal - tierDiscountAmount)
                      );
                      updateDraft({ mountainBucksRedeemed: Math.max(0, maxUsable) });
                    }}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-[#e1e3de] hover:bg-[#d1d6cd] text-[#252925] rounded transition-colors cursor-pointer disabled:opacity-40"
                  >
                    Max
                  </button>
                </div>
                <div className="text-[10px] text-[#656665]">
                  Bucks redemption counts toward total discount policy ({policy.approver} limit).
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Button Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              disabled={isReadOnlySnapshot}
              onClick={() => {
                setOpenCatalogMenu(true);
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              disabled={isReadOnlySnapshot}
              onClick={handleSaveDraft}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isReadOnlySnapshot}
              onClick={handleRetryWarehouse}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Check Warehouse Availability
            </button>
            <button
              type="button"
              data-testid="request-reservation-btn"
              disabled={isReadOnlySnapshot || warehouseState !== 'checked' || hasShortages}
              onClick={handleRequestWarehouseReservation}
              className="px-3.5 py-1.5 bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#e5ede1] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Request Reservation</span>
            </button>
            <button
              type="button"
              onClick={() => {
                toast('Total Calculated', {
                  message: `Gross: $${subtotalGross.toFixed(2)} · Final: $${finalTotal.toFixed(2)}`,
                  type: 'success',
                });
              }}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Calculate Total
            </button>
            <button
              type="button"
              onClick={() => router.push(`/negotiations?quotationId=${activeQuotation?.id || ''}`)}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              View Revisions
            </button>
            {activeQuotation?.status !== 'Accepted' && activeQuotation?.status !== 'Converted' ? (
              <button
                type="button"
                data-testid="record-customer-acceptance-btn"
                disabled={isReadOnlySnapshot || isExpired}
                onClick={handleRecordCustomerAcceptance}
                className="px-3.5 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Record Customer Acceptance</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#2a5d34] bg-[#e5ede1] px-3 py-1.5 rounded-[6px] border border-[#c4dcbe]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Accepted {activeQuotation.customerAcceptedAt ? new Date(activeQuotation.customerAcceptedAt).toLocaleDateString() : ''}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            data-testid="quotation-send-btn"
            disabled={isSendBlocked}
            onClick={handleSendQuotation}
            className="px-5 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer self-start sm:self-auto shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              isExpired
                ? 'Blocked: Quotation is expired'
                : policy.exceedsBudget
                ? `Blocked: Exceeds remaining budget by $${policy.overrunAmount.toFixed(2)}`
                : isApprovalPendingOrRejected
                ? `Blocked: Requires Approved status from ${policy.approver}`
                : undefined
            }
          >
            Send Quotation
          </button>
        </div>
      </main>
    </div>
  );
}

export default function QuotationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#656665]">Loading quotations...</div>}>
      <QuotationsContent />
    </Suspense>
  );
}
