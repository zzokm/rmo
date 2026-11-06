'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { saveStoredQuotation } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, AlertTriangle, Plus } from 'lucide-react';

export default function QuotationsPage() {
  const { quotation, auth } = useRmoData();
  const { toast } = useToast();

  const [status, setStatus] = useState('Draft');
  const [discountPercent, setDiscountPercent] = useState('15%');
  const [isRetryingScm, setIsRetryingScm] = useState(false);
  const [stockStatus, setStockStatus] = useState('Not checked');

  const items = [
    {
      product: 'Alpine Shell',
      qty: 10,
      unitPrice: '$120.00',
      discount: '15%',
      lineTotal: '$1,020.00',
    },
    {
      product: 'Trail Pack',
      qty: 8,
      unitPrice: '$150.00',
      discount: '15%',
      lineTotal: '$1,020.00',
    },
  ];

  const handleRetryScm = () => {
    setIsRetryingScm(true);
    setTimeout(() => {
      setIsRetryingScm(false);
      setStockStatus('Available');
      toast('SCM Stock Checked', {
        message: 'Warehouse stock confirmed: 45 Alpine Shells, 28 Trail Packs in Denver HQ.',
        type: 'success',
      });
    }, 600);
  };

  const handleSendQuotation = () => {
    saveStoredQuotation({
      ...quotation,
      status: 'Sent',
    });
    setStatus('Sent');
    toast('Quotation Dispatched', {
      message: 'QUO-001 Revision 2 sent to Summit Adventures. Status updated.',
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Quotations / QUO-001" searchPlaceholder="Search records..." />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-3.5">
        {/* Title Row */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-bold text-[#2a5d34] leading-tight">
              Quotation Management
            </h1>
            <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[13px] font-medium">
              {status}
            </span>
          </div>
          <div className="text-[13px] text-[#252925] font-normal">
            QUO-001 · Rev 2 · OPP-001
          </div>
        </div>

        {/* Top 4 Fields Grid */}
        <div className="grid grid-cols-4 gap-4 w-full">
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
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer"
              >
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Accepted">Accepted</option>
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
              value="2"
              className="w-full h-[38px] bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>
        </div>

        {/* Row 2: Customer / Price List / Discount */}
        <div className="grid grid-cols-12 gap-4 w-full">
          <div className="col-span-4">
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

          <div className="col-span-4">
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

          <div className="col-span-4">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Requested Discount
            </label>
            <input
              type="text"
              value="15% · $360.00"
              onChange={() => {}}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>
        </div>

        {/* Row 3: Product catalog select */}
        <div>
          <label className="block text-[13px] font-medium text-[#252925] mb-1">
            Active product catalog
          </label>
          <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
            <span className="text-[#656665]">Select product by name or code</span>
            <ChevronDown className="w-4 h-4 text-[#252925]" />
          </div>
        </div>

        {/* Notice line */}
        <div className="flex items-center justify-between text-[12px] text-[#656665] pt-0.5">
          <span>Trade pricing applied · No eligible promotion: minimum spend $2,500 not met.</span>
          <span>Oct 30, 2026</span>
        </div>

        {/* Main Split: Left 8 cols, Right 4 cols */}
        <div className="grid grid-cols-12 gap-4 w-full items-start">
          {/* Left: Table & Alert Box & Policy */}
          <div className="col-span-8 space-y-3.5">
            {/* Items Table */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[38px]">
                    <th className="px-4 font-medium">Product</th>
                    <th className="px-4 font-medium">Qty</th>
                    <th className="px-4 font-medium">Unit Price</th>
                    <th className="px-4 font-medium">Discount</th>
                    <th className="px-4 font-medium">Stock Status</th>
                    <th className="px-4 font-medium text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  {items.map((item) => (
                    <tr key={item.product} className="h-[44px]">
                      <td className="px-4 font-medium">{item.product}</td>
                      <td className="px-4">{item.qty}</td>
                      <td className="px-4">{item.unitPrice}</td>
                      <td className="px-4">{item.discount}</td>
                      <td className="px-4">
                        <span className="px-2.5 py-1 bg-[#f0e7d8] text-[#735020] rounded-[6px] text-[12px] font-medium">
                          {stockStatus}
                        </span>
                      </td>
                      <td className="px-4 font-medium text-right">{item.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* SCM Offline Alert Box */}
            <div className="bg-[#e1e3de] border border-[#d1d6cd] rounded-[8px] px-4 py-2.5 flex items-center justify-between text-[13px] text-[#252925]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#735020] shrink-0" />
                <span>
                  SCM offline · Availability not checked · 30 Oct, 10:42
                </span>
              </div>
              <button
                type="button"
                onClick={handleRetryScm}
                className="px-3.5 py-1 bg-white hover:bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] text-[12px] font-medium text-[#252925] cursor-pointer"
              >
                {isRetryingScm ? 'Checking…' : 'Retry'}
              </button>
            </div>

            {/* Policy Notes Box */}
            <div className="bg-[#e1e3de] rounded-[8px] p-4 text-[12px] text-[#252925] space-y-1.5 leading-relaxed">
              <div>Marketing · External — provides approved products, price lists and promotional rules.</div>
              <div>Discount decisions · Handled within S&RO / Sales Manager, not Finance.</div>
              <div>Legal · External — provides standard contract templates. Sales Representative contacts Legal for non-standard terms.</div>
            </div>
          </div>

          {/* Right: Quotation Summary Card */}
          <div className="col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3.5">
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
                  className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#656665] mb-1">
                  Valid Until
                </label>
                <input
                  type="text"
                  disabled
                  value="Nov 30, 2026"
                  className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#d1d6cd] space-y-2 text-[13px]">
              <div className="flex items-center justify-between text-[#252925]">
                <span>Subtotal (gross)</span>
                <span className="font-medium">$2,400.00</span>
              </div>
              <div className="flex items-center justify-between text-[#252925]">
                <span>Discount (15%)</span>
                <span className="font-medium">-$360.00</span>
              </div>
              <div className="flex items-center justify-between text-[16px] font-bold text-[#252925] pt-1 border-t border-[#d1d6cd]">
                <span>Final Total</span>
                <span>$2,040.00</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#d1d6cd] space-y-1 text-[12px]">
              <div className="font-medium text-[#252925]">Customer Account</div>
              <div className="text-[#656665]">Mountain Bucks: 420 available · Read-only</div>
            </div>
          </div>
        </div>

        {/* Bottom Button Bar */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleRetryScm}
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Check Stock
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              Calculate Total
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
            >
              View Revisions
            </button>
          </div>

          <button
            type="button"
            onClick={handleSendQuotation}
            className="px-5 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Send Quotation
          </button>
        </div>
      </main>
    </div>
  );
}
