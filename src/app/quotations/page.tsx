'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredQuotation } from '@/lib/storage';
import { evaluateDiscountPolicy } from '@/lib/discount-policy';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, AlertTriangle, Plus, Trash2, CheckCircle2, Scale } from 'lucide-react';
import { Quotation, QuotationLineItem } from '@/types';

export default function QuotationsPage() {
  const router = useRouter();
  const { quotation, products, budget } = useRmoData();
  const { toast } = useToast();

  const [draftStatus, setDraftStatus] = useState<Quotation['status'] | null>(null);
  const [draftDiscount, setDraftDiscount] = useState<number | null>(null);
  const [draftLineItems, setDraftLineItems] = useState<QuotationLineItem[] | null>(null);
  const [draftWarehouseChecked, setDraftWarehouseChecked] = useState<boolean | null>(null);
  const [draftNonStandardLegal, setDraftNonStandardLegal] = useState<boolean | null>(null);
  const [draftLegalNotes, setDraftLegalNotes] = useState<string | null>(null);
  const [draftValidUntil, setDraftValidUntil] = useState<string | null>(null);
  const [isRetryingWarehouse, setIsRetryingWarehouse] = useState(false);
  const [openCatalogMenu, setOpenCatalogMenu] = useState(false);

  const status = draftStatus ?? quotation?.status ?? 'Draft';
  const discountPercentVal = draftDiscount ?? quotation?.discountPercent ?? 15;
  const lineItems = draftLineItems ?? quotation?.lineItems ?? [];
  const warehouseState: 'offline' | 'checked' =
    (draftWarehouseChecked ?? quotation?.warehouseStatus === 'Checked') ? 'checked' : 'offline';
  const nonStandardLegalTerms = draftNonStandardLegal ?? Boolean(quotation?.nonStandardLegalTerms);
  const legalNotes = draftLegalNotes ?? quotation?.legalNotes ?? '';
  const validUntil = draftValidUntil ?? quotation?.validUntil ?? 'Nov 30, 2026';
  const revisionNumber = quotation?.revisionNumber ?? 2;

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

  // Recalculations
  const subtotalGross = lineItems.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
  const discountAmount = (subtotalGross * discountPercentVal) / 100;
  const finalTotal = subtotalGross - discountAmount;
  const isPromoEligible = subtotalGross >= 2500;
  const policy = evaluateDiscountPolicy(discountPercentVal, discountAmount, budget);

  const handleQuantityChange = (id: string, newQty: number) => {
    const qty = Math.max(1, newQty);
    setDraftLineItems(
      lineItems.map((item) => {
        if (item.id === id) {
          const lineTot = qty * item.unitPrice * (1 - discountPercentVal / 100);
          return { ...item, quantity: qty, discountPercent: discountPercentVal, lineTotal: lineTot };
        }
        return item;
      })
    );
  };

  const handleAddProduct = (productSku: string) => {
    const p = products.find((prod) => prod.sku === productSku);
    if (!p) return;

    const newItem: QuotationLineItem = {
      id: `item-${nextItemIdRef.current++}`,
      productName: p.name.split(' (')[0],
      sku: p.sku,
      quantity: 5,
      unitPrice: p.basePrice,
      discountPercent: discountPercentVal,
      stockStatus: warehouseState === 'checked' ? 'In Stock' : 'Not checked',
      lineTotal: 5 * p.basePrice * (1 - discountPercentVal / 100),
    };

    setDraftLineItems([...lineItems, newItem]);
    setOpenCatalogMenu(false);
    toast('Product Added', {
      message: `${p.name} added to quotation.`,
      type: 'success',
    });
  };

  const handleRemoveItem = (id: string) => {
    if (lineItems.length <= 1) {
      toast('Action Blocked', {
        message: 'A quotation requires at least one product item.',
        type: 'error',
      });
      return;
    }
    setDraftLineItems(lineItems.filter((item) => item.id !== id));
    toast('Item Removed', { message: 'Line item deleted.' });
  };

  const getSyncedLineItems = (checkedOverride?: boolean) => {
    const isChecked = checkedOverride ?? warehouseState === 'checked';
    return lineItems.map((item) => ({
      ...item,
      discountPercent: discountPercentVal,
      stockStatus: isChecked ? ('In Stock' as const) : ('Not checked' as const),
      lineTotal: item.quantity * item.unitPrice * (1 - discountPercentVal / 100),
    }));
  };

  const handleRetryWarehouse = () => {
    setIsRetryingWarehouse(true);
    setTimeout(() => {
      setIsRetryingWarehouse(false);
      setDraftWarehouseChecked(true);
      const checkedItems = getSyncedLineItems(true);
      setDraftLineItems(checkedItems);
      saveStoredQuotation({
        ...quotation,
        status,
        discountPercent: discountPercentVal,
        discountAmount,
        subtotalGross,
        finalTotal,
        validUntil,
        lineItems: checkedItems,
        promoEligible: isPromoEligible,
        warehouseStatus: 'Checked',
        nonStandardLegalTerms,
        legalReviewStatus: nonStandardLegalTerms
          ? quotation?.legalReviewStatus === 'Approved'
            ? 'Approved'
            : 'Pending Legal Review'
          : 'Not Required',
        legalNotes,
      });
      toast('Warehouse Stock Checked', {
        message: 'Warehouse stock confirmed: Denver HQ stock reserved.',
        type: 'success',
      });
    }, 600);
  };

  const handleToggleNonStandardLegal = (checked: boolean) => {
    setDraftNonStandardLegal(checked);
    const nextLegalStatus = checked ? 'Pending Legal Review' : 'Not Required';
    saveStoredQuotation({
      ...quotation,
      status,
      discountPercent: discountPercentVal,
      discountAmount,
      subtotalGross,
      finalTotal,
      validUntil,
      lineItems: getSyncedLineItems(),
      promoEligible: isPromoEligible,
      warehouseStatus: warehouseState === 'checked' ? 'Checked' : 'Offline',
      nonStandardLegalTerms: checked,
      legalReviewStatus: nextLegalStatus,
      legalNotes: checked ? legalNotes : '',
    });
    toast(checked ? 'Routed to Legal & Compliance' : 'Standard Legal Terms Restored', {
      message: checked
        ? 'Non-standard clauses flagged. Order confirmation is locked until Legal approval.'
        : 'Standard contract terms restored.',
      type: checked ? 'info' : 'success',
    });
  };

  const handleSaveDraft = () => {
    if (!validUntil.trim()) {
      toast('Validity Date Required', {
        message: 'Set a valid expiration date for the quotation.',
        type: 'error',
      });
      return;
    }
    const updated: Quotation = {
      ...quotation,
      status,
      discountPercent: discountPercentVal,
      discountAmount,
      subtotalGross,
      finalTotal,
      validUntil,
      lineItems: getSyncedLineItems(),
      promoEligible: isPromoEligible,
      warehouseStatus: warehouseState === 'checked' ? 'Checked' : 'Offline',
      nonStandardLegalTerms,
      legalReviewStatus: nonStandardLegalTerms
        ? quotation?.legalReviewStatus === 'Approved'
          ? 'Approved'
          : 'Pending Legal Review'
        : 'Not Required',
      legalNotes,
    };
    saveStoredQuotation(updated);
    toast('Quotation Saved', {
      message: `QUO-001 draft saved with total $${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}.`,
      type: 'success',
    });
  };

  const handleSendQuotation = () => {
    if (policy.exceedsBudget) {
      toast('Budget Exceeded', {
        message: `Discount $${discountAmount.toFixed(2)} exceeds remaining S&RO annual budget ($${policy.remainingBudget.toLocaleString()}).`,
        type: 'error',
      });
      return;
    }
    saveStoredQuotation({
      ...quotation,
      status: 'Sent',
      discountPercent: discountPercentVal,
      discountAmount,
      subtotalGross,
      finalTotal,
      validUntil,
      lineItems: getSyncedLineItems(),
      promoEligible: isPromoEligible,
      warehouseStatus: warehouseState === 'checked' ? 'Checked' : 'Offline',
      nonStandardLegalTerms,
      legalReviewStatus: nonStandardLegalTerms
        ? quotation?.legalReviewStatus === 'Approved'
          ? 'Approved'
          : 'Pending Legal Review'
        : 'Not Required',
      legalNotes,
    });
    setDraftStatus('Sent');
    toast('Quotation Dispatched', {
      message: `QUO-001 Revision ${revisionNumber} sent to Summit Adventures ($${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}).`,
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumbs={[
          { label: 'Sales', href: '/' },
          { label: 'Quotations', href: '/quotations' },
          { label: 'QUO-001', href: '/quotations' },
        ]}
        searchPlaceholder="Search records..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Quotation Management
            </h1>
            <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[13px] font-medium">
              {status}
            </span>
          </div>
          <div className="text-[13px] text-[#252925] font-normal">
            QUO-001 · Rev {revisionNumber} · OPP-001
          </div>
        </div>

        {/* Top 4 Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Quotation ID
            </label>
            <input
              type="text"
              disabled
              value="QUO-001"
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
              value="OPP-001"
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Quotation Status
            </label>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => setDraftStatus(e.target.value as Quotation['status'])}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
              >
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Negotiating">Negotiating</option>
                <option value="Accepted">Accepted</option>
                <option value="Converted">Converted</option>
                <option value="Rejected">Rejected</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Revision Number
            </label>
            <input
              type="text"
              disabled
              value={String(revisionNumber)}
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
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
              value="Summit Adventures · Trade"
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
              value="Trade 2026 · Active"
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
                min={0}
                max={50}
                step={0.1}
                value={discountPercentVal}
                onChange={(e) => {
                  const num = parseFloat(e.target.value);
                  setDraftDiscount(isNaN(num) ? 0 : Math.min(50, Math.max(0, num)));
                }}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] pl-3 pr-24 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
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
              {policy.exceedsBudget
                ? 'Blocked · Exceeds remaining annual S&RO budget'
                : policy.badgeLabel}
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
              onClick={() => setOpenCatalogMenu(!openCatalogMenu)}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="text-[#656665] truncate">Select product by name or code</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0" />
            </button>
            {openCatalogMenu && (
              <div className="absolute top-full mt-1 left-0 w-full sm:w-[420px] bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30 max-h-56 overflow-y-auto">
                {products.map((p) => (
                  <button
                    key={p.sku}
                    type="button"
                    onClick={() => handleAddProduct(p.sku)}
                    className="w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer text-[#252925]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-[11px] text-[#656665]">({p.category})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#2a5d34]">${p.basePrice.toFixed(2)}</span>
                      <Plus className="w-3.5 h-3.5 text-[#2a5d34]" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notice line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[12px] text-[#656665] pt-0.5">
          <span>
            {isPromoEligible
              ? 'Trade pricing applied · Promotional threshold met ($2,500+ spend).'
              : 'Trade pricing applied · No eligible promotion: minimum spend $2,500 not met.'}
          </span>
          <span>Oct 30, 2026</span>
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
                    <th className="px-4 font-medium w-20">Qty</th>
                    <th className="px-4 font-medium">Unit Price</th>
                    <th className="px-4 font-medium">Discount</th>
                    <th className="px-4 font-medium">Stock Status</th>
                    <th className="px-4 font-medium text-right">Line Total</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  {lineItems.map((item) => {
                    const computedLineTotal = item.quantity * item.unitPrice * (1 - discountPercentVal / 100);
                    return (
                    <tr key={item.id} className="h-[44px]">
                      <td className="px-4 font-medium">{item.productName}</td>
                      <td className="px-4">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value) || 1)}
                          className="w-14 h-[28px] border border-[#d1d6cd] rounded px-1.5 text-center text-[12px] outline-none"
                        />
                      </td>
                      <td className="px-4">${item.unitPrice.toFixed(2)}</td>
                      <td className="px-4">{discountPercentVal}%</td>
                      <td className="px-4">
                        <span className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium ${
                          warehouseState === 'checked' ? 'bg-[#e5ede1] text-[#2a5d34]' : 'bg-[#f0e7d8] text-[#735020]'
                        }`}>
                          {warehouseState === 'checked' ? 'In Stock' : 'Not checked'}
                        </span>
                      </td>
                      <td className="px-4 font-medium text-right">${computedLineTotal.toFixed(2)}</td>
                      <td className="pr-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="text-[#656665] hover:text-[#a12f2f] cursor-pointer"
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
                    Warehouse Unavailable · Availability not checked · 30 Oct, 10:42
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryWarehouse}
                  className="px-3.5 py-1 bg-[#f4f5f4] hover:bg-white border border-[#828c6f] rounded-[6px] text-[12px] font-medium text-[#252925] cursor-pointer transition-colors shrink-0"
                >
                  {isRetryingWarehouse ? 'Checking…' : 'Retry Warehouse'}
                </button>
              </div>
            ) : (
              <div className="bg-[#e5ede1] border border-[#c4dcbe] rounded-[8px] px-4 py-2.5 flex items-center justify-between gap-2 text-[13px] text-[#2a5d34]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2a5d34] shrink-0" />
                  <span>
                    Warehouse Connected · Stock confirmed available (Denver WH) · 30 Oct, 10:45
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryWarehouse}
                  className="px-3.5 py-1 bg-white hover:bg-[#f4f5f4] border border-[#c4dcbe] rounded-[6px] text-[12px] font-medium text-[#2a5d34] cursor-pointer shrink-0"
                >
                  {isRetryingWarehouse ? 'Checking…' : 'Recheck'}
                </button>
              </div>
            )}

            {/* Legal Review Flag & Routing (FR-22) */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="non-standard-legal-toggle"
                  checked={nonStandardLegalTerms}
                  onChange={(e) => handleToggleNonStandardLegal(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#2a5d34] rounded border-[#d1d6cd] cursor-pointer"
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
                      quotation?.legalReviewStatus === 'Approved'
                        ? 'bg-[#e5ede1] border-[#c4dcbe] text-[#2a5d34]'
                        : 'bg-[#f9e9e6] border-[#f2c6c0] text-[#a12f2f]'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        {quotation?.legalReviewStatus === 'Approved'
                          ? 'Legal & Compliance Approved: '
                          : 'Routed to Legal & Compliance: '}
                      </span>
                      {quotation?.legalReviewStatus === 'Approved'
                        ? 'Order confirmation block lifted for this quotation.'
                        : 'Order confirmation is locked until Legal & Compliance records approval.'}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={legalNotes}
                    onChange={(e) => setDraftLegalNotes(e.target.value)}
                    placeholder="Specify non-standard clause notes for Legal Counsel..."
                    className="w-full h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 text-[12px] text-[#252925] outline-none focus:bg-white focus:border-[#2a5d34]"
                  />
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
            <h3 className="text-[18px] font-bold text-[#252925]">
              Quotation Summary
            </h3>

            {/* Dates row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Valid From
                </label>
                <input
                  type="text"
                  disabled
                  value="Oct 30, 2026"
                  className="w-full h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Valid Until
                </label>
                <input
                  type="text"
                  value={validUntil}
                  onChange={(e) => setDraftValidUntil(e.target.value)}
                  className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#d1d6cd] space-y-2 text-[13px]">
              <div className="flex items-center justify-between text-[#252925]">
                <span>Subtotal (gross)</span>
                <span className="font-medium">${subtotalGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-[#252925]">
                <span>Discount ({discountPercentVal}%)</span>
                <span className="font-medium">-${discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-[16px] font-bold text-[#252925] pt-1 border-t border-[#d1d6cd]">
                <span>Final Total</span>
                <span>${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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
            </div>

            <div className="pt-3 border-t border-[#d1d6cd] space-y-1 text-[12px]">
              <div className="font-medium text-[#252925]">Customer Account</div>
              <div className="text-[#656665]">Mountain Bucks: 420 available · Read-only</div>
            </div>
          </div>
        </div>

        {/* Bottom Button Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOpenCatalogMenu(true);
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleRetryWarehouse}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Check Warehouse Availability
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
              onClick={() => router.push('/negotiations')}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              View Revisions
            </button>
          </div>

          <button
            type="button"
            onClick={handleSendQuotation}
            className="px-5 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer self-start sm:self-auto shadow-sm"
          >
            Send Quotation
          </button>
        </div>
      </main>
    </div>
  );
}
