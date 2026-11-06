'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredQuotation } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { QuotationLineItem } from '@/types';
import {
  FileText,
  Handshake,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Plus,
  Trash2,
  RefreshCw,
  Coins,
  ShieldAlert,
} from 'lucide-react';

export default function QuotationPage() {
  const { quotation, products } = useRmoData();
  const { toast } = useToast();

  const [quote, setQuote] = useState(quotation);
  const [isScmChecking, setIsScmChecking] = useState(false);

  // Sync state if storage changes
  React.useEffect(() => {
    setQuote(quotation);
  }, [quotation]);

  const recalculateAndSave = (lineItems: QuotationLineItem[]) => {
    const gross = lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    // 15% discount
    const discountAmt = gross * (quote.discountPercent / 100);
    const finalTot = gross - discountAmt;
    const isPromoEligible = gross >= 2500;

    const updated = {
      ...quote,
      lineItems,
      subtotalGross: gross,
      discountAmount: discountAmt,
      finalTotal: finalTot,
      promoEligible: isPromoEligible,
      promoMessage: isPromoEligible
        ? 'Eligible for Fall Bulk Discount (+10% savings)'
        : 'QUO-001: Order subtotal $' +
          gross.toLocaleString() +
          ' is below the $2,500 minimum threshold. No promotion applied. Campaign content and rules are owned by Marketing; S&RO retrieves and applies approved prices read-only.',
    };

    setQuote(updated);
    saveStoredQuotation(updated);
  };

  const handleQtyChange = (itemId: string, newQty: number) => {
    if (newQty < 1) return;
    const items = quote.lineItems.map((item) => {
      if (item.id === itemId) {
        const itemGross = newQty * item.unitPrice;
        const lineTotal = itemGross * (1 - item.discountPercent / 100);
        return { ...item, quantity: newQty, lineTotal };
      }
      return item;
    });
    recalculateAndSave(items);
  };

  const handleAddProduct = (sku: string) => {
    const product = products.find((p) => p.sku === sku);
    if (!product) return;

    const existing = quote.lineItems.find((i) => i.sku === sku);
    if (existing) {
      handleQtyChange(existing.id, existing.quantity + 1);
      return;
    }

    const newItem: QuotationLineItem = {
      id: `item-${Date.now()}`,
      productName: product.name,
      sku: product.sku,
      quantity: 1,
      unitPrice: product.basePrice,
      discountPercent: 15,
      stockStatus: product.stockStatus === 'In Stock' ? 'In Stock' : 'Low Stock',
      lineTotal: product.basePrice * 0.85,
    };

    const items = [...quote.lineItems, newItem];
    recalculateAndSave(items);
    toast('Item Added to Quotation', {
      message: `${product.name} added at Trade 2026 pricing.`,
      type: 'success',
    });
  };

  const handleRemoveProduct = (itemId: string) => {
    if (quote.lineItems.length <= 1) {
      toast('Cannot remove all items', {
        message: 'A quotation requires at least one active line item.',
        type: 'error',
      });
      return;
    }
    const items = quote.lineItems.filter((i) => i.id !== itemId);
    recalculateAndSave(items);
  };

  const handleCheckSCM = () => {
    setIsScmChecking(true);
    setTimeout(() => {
      setIsScmChecking(false);
      const updated = {
        ...quote,
        scmStatus: 'Online' as const,
        scmLastChecked: 'Just now · Live Stock Verified',
      };
      setQuote(updated);
      saveStoredQuotation(updated);
      toast('SCM Stock Check Complete', {
        message: 'All quoted inventory levels verified against warehouse buffer.',
        type: 'success',
      });
    }, 800);
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header breadcrumb="Quotations / QUO-001" searchPlaceholder="Search quotation records…" />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Title & Context matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#e1e3de] gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#252925]">
                Quotation Management
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#eef6f0] text-[#2a5d34] border border-[#cbe4d1] font-bold">
                QUO-001 · Rev {quote.revisionNumber} · OPP-001
              </span>
            </div>
            <p className="text-xs text-[#656665] mt-1">
              Apply approved price lists, configure line item discounts, and verify inventory availability.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/negotiations"
              className="px-3.5 py-2 rounded-lg bg-[#252925] hover:bg-[#383d38] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs"
            >
              <Handshake className="w-3.5 h-3.5 text-[#d9c3a6]" />
              <span>Negotiate / Revision History</span>
            </Link>
            <Link
              href="/sales-orders"
              className="px-3.5 py-2 rounded-lg bg-[#2a5d34] hover:bg-[#234d2a] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#d9c3a6]" />
              <span>Convert to Sales Order</span>
            </Link>
          </div>
        </div>

        {/* Quotation Metadata row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#e1e3de] shadow-xs">
            <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
              Quotation ID
            </span>
            <div className="text-base font-extrabold text-[#252925] mt-1">{quote.id}</div>
            <div className="text-[11px] text-[#656665]">Status: {quote.status}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e1e3de] shadow-xs">
            <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
              Linked Opportunity
            </span>
            <div className="text-base font-extrabold text-[#2a5d34] mt-1 flex items-center gap-1">
              <span>{quote.opportunityId}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div className="text-[11px] text-[#656665] truncate">{quote.opportunityTitle}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e1e3de] shadow-xs">
            <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
              Revision Number
            </span>
            <div className="text-base font-extrabold text-[#252925] mt-1">
              Rev {quote.revisionNumber}
            </div>
            <div className="text-[11px] text-[#828c6f]">Active Version</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#e1e3de] shadow-xs">
            <span className="text-[10px] text-[#828c6f] uppercase font-bold tracking-wider">
              Customer / Tier
            </span>
            <div className="text-base font-extrabold text-[#252925] mt-1 truncate">
              {quote.customerTier}
            </div>
            <div className="text-[11px] text-[#2a5d34] font-medium">{quote.priceListName}</div>
          </div>
        </div>

        {/* Promo Notice Banner from Figma */}
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-xs ${
            quote.promoEligible
              ? 'bg-[#eef6f0] border-[#cbe4d1] text-[#2a5d34]'
              : 'bg-[#fef8ed] border-[#fde68a] text-[#b45309]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{quote.promoMessage}</span>
          </div>
          <Link
            href="/price-lists"
            className="text-[11px] underline font-bold shrink-0 hover:opacity-80"
          >
            Review Promotion Rules →
          </Link>
        </div>

        {/* SCM Offline Alert from Figma */}
        <div className="p-3.5 rounded-xl bg-white border border-[#e1e3de] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                quote.scmStatus === 'Online' ? 'bg-[#2a5d34]' : 'bg-amber-500 animate-pulse'
              }`}
            />
            <div className="text-xs">
              <span className="font-bold text-[#252925]">
                SCM {quote.scmStatus === 'Online' ? 'Online' : 'Offline'}
              </span>{' '}
              · Availability status: <span className="text-[#656665]">{quote.scmLastChecked}</span>
            </div>
          </div>

          <button
            onClick={handleCheckSCM}
            disabled={isScmChecking}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f4f5f4] hover:bg-[#eef0ee] border border-[#e1e3de] rounded-lg text-xs font-semibold text-[#252925] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#2a5d34] ${isScmChecking ? 'animate-spin' : ''}`} />
            <span>{isScmChecking ? 'Connecting SCM…' : 'Check Stock with SCM'}</span>
          </button>
        </div>

        {/* Product Line Items & Summary Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Table (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#e1e3de] flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                  Product Selection & Line Items
                </h3>
                <span className="text-[11px] text-[#828c6f]">
                  Trade pricing applied · Discounts authorized by S&RO
                </span>
              </div>

              {/* Add item dropdown */}
              <div className="flex items-center gap-2">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddProduct(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  defaultValue=""
                  className="bg-[#f4f5f4] text-xs font-semibold text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] focus:outline-none cursor-pointer"
                >
                  <option value="" disabled>
                    + Add Product from Price List
                  </option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} (${p.basePrice} base)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Qty</th>
                    <th className="py-3 px-4">Unit Price</th>
                    <th className="py-3 px-4">Discount</th>
                    <th className="py-3 px-4">Stock Status</th>
                    <th className="py-3 px-4">Line Total</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f5f4]">
                  {quote.lineItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#f4f5f4]/50 transition-colors">
                      <td className="py-3 px-4 font-semibold text-[#252925]">
                        <div>{item.productName}</div>
                        <div className="text-[10px] text-[#828c6f]">{item.sku}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                            className="w-5 h-5 bg-[#f4f5f4] border border-[#e1e3de] rounded text-center font-bold hover:bg-stone-200"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-bold text-[#252925]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                            className="w-5 h-5 bg-[#f4f5f4] border border-[#e1e3de] rounded text-center font-bold hover:bg-stone-200"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#252925] font-medium">
                        ${item.unitPrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#2a5d34] bg-[#eef6f0] px-2 py-0.5 rounded border border-[#cbe4d1]">
                          {item.discountPercent}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          tone={item.stockStatus === 'In Stock' ? 'success' : 'warning'}
                          size="sm"
                        >
                          {item.stockStatus}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#252925]">
                        ${item.lineTotal.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleRemoveProduct(item.id)}
                          className="p-1 text-[#828c6f] hover:text-red-600 transition-colors"
                          title="Delete line"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Department Boundaries Box matching Figma */}
            <div className="p-4 bg-[#f4f5f4]/80 border-t border-[#e1e3de] text-[11px] text-[#656665] space-y-1.5">
              <div className="font-bold text-[#252925] uppercase tracking-wider text-[10px]">
                Department Operational Boundaries
              </div>
              <p>
                • <strong className="text-[#252925]">Marketing (External):</strong> Provides approved
                products, price lists and promotional rules.
              </p>
              <p>
                • <strong className="text-[#252925]">Discount Decisions:</strong> Handled strictly
                within S&RO / Sales Manager, not Finance.
              </p>
              <p>
                • <strong className="text-[#252925]">Legal (External):</strong> Provides standard
                contract templates. Sales Rep contacts Legal for non-standard terms.
              </p>
            </div>
          </div>

          {/* Quotation Summary Card (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
            <h3 className="text-sm font-bold text-[#252925] pb-2 border-b border-[#e1e3de]">
              Quotation Summary
            </h3>

            {/* Validity Period */}
            <div className="p-3 bg-[#f4f5f4] rounded-lg border border-[#e1e3de] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#828c6f] font-medium">Valid From:</span>
                <span className="font-bold text-[#252925]">{quote.validFrom}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#828c6f] font-medium">Valid Until:</span>
                <span className="font-bold text-[#252925]">{quote.validUntil}</span>
              </div>
            </div>

            {/* Totals */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-[#656665]">
                <span>Subtotal (gross)</span>
                <span className="font-semibold text-[#252925]">
                  ${quote.subtotalGross.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-[#2a5d34]">
                <span>Discount ({quote.discountPercent}%)</span>
                <span className="font-semibold">−${quote.discountAmount.toFixed(2)}</span>
              </div>

              {/* Customer Account Mountain Bucks */}
              <div className="p-2.5 rounded-lg bg-[#eef6f0] border border-[#cbe4d1] flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-[#2a5d34]">
                  <Coins className="w-4 h-4 text-[#2a5d34]" />
                  <span className="font-semibold">Mountain Bucks</span>
                </div>
                <span className="font-bold text-[#2a5d34]">
                  {quote.mountainBucksAvailable} available · Read-only
                </span>
              </div>

              <div className="pt-3 border-t border-[#e1e3de] flex justify-between items-baseline">
                <div>
                  <div className="text-sm font-extrabold text-[#252925]">Final Total</div>
                  <div className="text-[10px] text-[#828c6f]">Commercial offer</div>
                </div>
                <div className="text-2xl font-black text-[#2a5d34]">
                  ${quote.finalTotal.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2">
              <Link
                href="/negotiations"
                className="w-full py-2.5 px-4 bg-[#252925] hover:bg-[#383d38] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <Handshake className="w-3.5 h-3.5 text-[#d9c3a6]" />
                <span>Open Negotiation Workspace</span>
              </Link>

              <Link
                href="/sales-orders"
                className="w-full py-2.5 px-4 bg-[#2a5d34] hover:bg-[#224b2a] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#d9c3a6]" />
                <span>Confirm & Send to Sales Orders</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

