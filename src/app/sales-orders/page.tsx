'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { useToast } from '@/components/ui/Toast';
import { AlertCircle, ChevronDown, RotateCcw, Info } from 'lucide-react';

export default function SalesOrdersPage() {
  const { salesOrders, cancellations, auth } = useRmoData();
  const { toast } = useToast();

  const [requestType, setRequestType] = useState('Cancellation');
  const [reason, setReason] = useState('Customer requested cancellation before shipment.');
  const [activeTab, setActiveTab] = useState<'Previous Requests' | 'Order History'>('Previous Requests');

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumb="Sales / Sales Orders"
        searchPlaceholder="Search orders, quotations"
      />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-3.5">
        {/* Title & Badges Row */}
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-[28px] font-bold text-[#2a5d34] leading-tight">
            Sales Orders
          </h1>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 bg-[#f0e7d8] text-[#735020] rounded-[6px] text-[12px] font-medium">
              Conversion blocked — QUO-001 draft
            </span>
            <span className="px-3.5 py-1.5 bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold">
              SO-002 Confirmed · Packing
            </span>
          </div>
        </div>

        {/* 3 Top Inputs Row */}
        <div className="grid grid-cols-3 gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Sales Order ID
            </label>
            <input
              type="text"
              disabled
              value="Not created"
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Linked Quotation
            </label>
            <input
              type="text"
              disabled
              value="QUO-001 rev2"
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Order Status
            </label>
            <input
              type="text"
              disabled
              value="Conversion blocked"
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
            />
          </div>
        </div>

        {/* Main 12-col Grid: Left 8 cols, Right 4 cols */}
        <div className="grid grid-cols-12 gap-4 w-full items-start">
          {/* Left Column */}
          <div className="col-span-8 space-y-4">
            {/* Order Confirmation Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-[#252925]">
                  Order Confirmation
                </h3>
                <span className="px-2.5 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[12px] font-medium">
                  Blocked
                </span>
              </div>

              {/* 4 Alert Banners */}
              <div className="space-y-2.5">
                {/* 1. Customer Acceptance (Red) */}
                <div className="bg-[#f9e9e6] border border-[#f2c6c0] rounded-[6px] px-3.5 py-2.5 flex items-start gap-2.5 text-[#a12f2f]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="text-[12px]">
                    <div className="font-bold text-[13px]">Customer Acceptance</div>
                    <div>Draft — customer acceptance required</div>
                  </div>
                </div>

                {/* 2. Stock Reserved (SCM) (Red) */}
                <div className="bg-[#f9e9e6] border border-[#f2c6c0] rounded-[6px] px-3.5 py-2.5 flex items-start gap-2.5 text-[#a12f2f]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="text-[12px]">
                    <div className="font-bold text-[13px]">Stock Reserved (SCM)</div>
                    <div>Stock reservation not verified by SCM</div>
                  </div>
                </div>

                {/* 3. Finance Discount approval (Tan) */}
                <div className="bg-[#f0e7d8] border border-[#e8d2b2] rounded-[6px] px-3.5 py-2.5 flex items-start gap-2.5 text-[#735020]">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="text-[12px]">
                    <div className="font-bold text-[13px]">Finance Discount approval</div>
                    <div>Approval status not recorded — handled within S&RO.</div>
                  </div>
                </div>

                {/* 4. Legal Review (Grey) */}
                <div className="bg-[#e1e3de] border border-[#d1d6cd] rounded-[6px] px-3.5 py-2.5 flex items-start gap-2.5 text-[#495d43]">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="text-[12px]">
                    <div className="font-bold text-[13px]">Legal Review</div>
                    <div>Not required — Standard terms</div>
                  </div>
                </div>
              </div>

              {/* Action row */}
              <div className="pt-1 flex items-center gap-3">
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 bg-[#e1e3de] text-[#828c6f] rounded-[6px] text-[13px] font-medium cursor-not-allowed"
                >
                  Convert & Confirm
                </button>
                <span className="text-[12px] text-[#a12f2f] font-normal">
                  Order confirmation blocked — resolve prerequisites above.
                </span>
              </div>
            </div>

            {/* Order Fulfillment Handover Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-[#252925]">
                  Order Fulfillment Handover
                </h3>
                <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#656665] rounded-[4px] text-[12px] font-medium">
                  Not sent
                </span>
              </div>

              <p className="text-[12px] text-[#252925] leading-relaxed">
                S&RO sends confirmed orders to external Warehousing. Warehousing executes fulfillment and returns acknowledgement status.
              </p>

              <div className="bg-[#e1e3de] rounded-[6px] px-3 py-2 flex items-center gap-2 text-[12px] text-[#252925]">
                <Info className="w-4 h-4 text-[#656665] shrink-0" />
                <span>QUO-001 · Cannot send to Warehousing until order is Confirmed.</span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled
                  className="px-3.5 py-1.5 bg-white border border-[#d1d6cd] text-[#828c6f] rounded-[6px] text-[13px] font-medium flex items-center gap-1.5 cursor-not-allowed"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
                <span className="text-[12px] text-[#656665]">
                  Retry becomes available only after a failed transmission.
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Cancellation / Refund */}
          <div className="col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3.5">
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

            <div className="space-y-3">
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
                    onChange={(e) => setRequestType(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer"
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
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-white border border-[#d1d6cd] rounded-[8px] p-2.5 text-[13px] text-[#252925] outline-none resize-none leading-relaxed"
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
                  type="button"
                  disabled
                  className="w-full h-[36px] bg-[#e1e3de] border border-[#d1d6cd] text-[#656665] rounded-[6px] text-[13px] font-medium cursor-not-allowed"
                >
                  Request submitted
                </button>
              </div>
            </div>

            {/* Tabs & History Box */}
            <div className="pt-2 border-t border-[#d1d6cd] space-y-2.5">
              <div className="flex items-center gap-4 text-[13px] border-b border-[#d1d6cd] pb-1">
                <button
                  onClick={() => setActiveTab('Previous Requests')}
                  className={`font-semibold pb-1 -mb-1 transition-colors cursor-pointer ${
                    activeTab === 'Previous Requests'
                      ? 'border-b-2 border-[#2a5d34] text-[#2a5d34]'
                      : 'text-[#656665]'
                  }`}
                >
                  Previous Requests
                </button>
                <button
                  onClick={() => setActiveTab('Order History')}
                  className={`pb-1 -mb-1 transition-colors cursor-pointer ${
                    activeTab === 'Order History'
                      ? 'border-b-2 border-[#2a5d34] text-[#2a5d34] font-semibold'
                      : 'text-[#656665]'
                  }`}
                >
                  Order History
                </button>
              </div>

              <div className="p-3 bg-[#f4f5f4] rounded-[6px] border border-[#d1d6cd] text-[12px] space-y-1">
                <div className="flex items-center justify-between font-bold text-[#252925]">
                  <span>REQ-014 · SO-002</span>
                  <span className="px-2 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[11px] font-normal">
                    Pending Review
                  </span>
                </div>
                <div className="text-[#656665]">Finance notified · 30 Oct, 10:35</div>
                <div className="text-[#252925]">Warehousing and S&RO notified of cancellation request.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Full-Width Card: SO-002 Acknowledged */}
        <div className="bg-[#e5ede1] border border-[#2a5d34] rounded-[8px] p-4 flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-[15px] font-bold text-[#2a5d34]">
              SO-002 · Confirmed → Packing
            </div>
            <div className="text-[12px] text-[#252925]">
              Accepted quote · Stock reserved · Discount approved by S&RO
            </div>
            <div className="text-[11px] text-[#656665]">
              Sent 29 Oct 14:40 → Warehousing acknowledged 14:41
            </div>
          </div>

          <div>
            <span className="px-3.5 py-1.5 bg-[#2a5d34] text-white rounded-[6px] text-[12px] font-semibold">
              Acknowledged
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
