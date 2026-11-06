'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { addCancellation, saveStoredSalesOrders } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { SalesOrder, CancellationRefundRequest } from '@/types';
import {
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Send,
  RotateCw,
  Clock,
  ShieldCheck,
  FileText,
  Truck,
  ArrowRight,
  PackageCheck,
  AlertCircle,
} from 'lucide-react';

export default function SalesOrdersPage() {
  const { salesOrders, cancellations, quotation } = useRmoData();
  const { toast } = useToast();

  // Prerequisite toggles for QUO-001
  const [customerAccepted, setCustomerAccepted] = useState(false);
  const [stockReserved, setStockReserved] = useState(false);
  const [isConfirmingOrder, setIsConfirmingOrder] = useState(false);

  // Cancellation form state
  const [cancelOrderId, setCancelOrderId] = useState('SO-002');
  const [cancelReason, setCancelReason] = useState('Customer requested crew reduction prior to dispatch.');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  const prerequisitesMet = customerAccepted && stockReserved;

  const handleConfirmAndConvert = () => {
    if (!prerequisitesMet) {
      toast('Confirmation Blocked', {
        message: 'Resolve customer acceptance and stock reservation prerequisites first.',
        type: 'error',
      });
      return;
    }

    setIsConfirmingOrder(true);
    setTimeout(() => {
      setIsConfirmingOrder(false);
      const newOrder: SalesOrder = {
        id: `SO-00${salesOrders.length + 2}`,
        quoteId: quotation.id,
        opportunityId: quotation.opportunityId,
        customerName: quotation.customerName,
        orderTotal: quotation.finalTotal,
        status: 'Packing',
        createdAt: 'Today, 2026',
        handoverTime: 'Sent today 15:30',
        warehouseAcknowledgedTime: 'Warehousing acknowledged 15:31',
        customerAccepted: true,
        stockReserved: true,
        discountApproved: true,
        legalApproved: true,
      };

      saveStoredSalesOrders([newOrder, ...salesOrders]);
      toast('Order Confirmed & Sent to Warehouse', {
        message: `${newOrder.id} dispatched to external Warehousing for packing and dispatch.`,
        type: 'success',
      });
    }, 600);
  };

  const handleCreateCancellation = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingCancel(true);

    const nextId = `REQ-0${cancellations.length + 15}`;
    const req: CancellationRefundRequest = {
      id: nextId,
      orderId: cancelOrderId,
      reason: cancelReason,
      requestedAt: 'Today',
      financeNotified: 'Finance notified · Just now',
      status: 'Pending Finance',
      details: 'Warehousing and S&RO notified of cancellation request.',
    };

    setTimeout(() => {
      addCancellation(req);
      setIsSubmittingCancel(false);
      toast('Cancellation Request Logged', {
        message: `${nextId} for ${cancelOrderId} sent to Finance Cost Control.`,
        type: 'success',
      });
    }, 400);
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header breadcrumb="Sales / Sales Orders" searchPlaceholder="Search sales orders, fulfillment…" />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#e1e3de] gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">Sales Orders</h1>
            <p className="text-xs text-[#656665] mt-1">
              Order confirmation prerequisites, external warehousing fulfillment dispatch, and refund workflows.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone="warning" size="sm">
              Conversion blocked — QUO-001 draft
            </Badge>
          </div>
        </div>

        {/* Section 1: Order Confirmation & Prerequisites matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#e1e3de] gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#252925]">
                Order Confirmation Prerequisites · QUO-001
              </h3>
              <p className="text-xs text-[#656665] mt-0.5">
                Verify customer acceptance, SCM stock buffer and standard terms before converting to a Sales Order.
              </p>
            </div>

            <div className="text-xs font-semibold">
              Quote Total:{' '}
              <span className="font-extrabold text-[#2a5d34] text-sm">
                ${quotation.finalTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* 4 prerequisite cards matching Figma */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Customer Acceptance */}
            <div
              onClick={() => setCustomerAccepted(!customerAccepted)}
              className={`p-4 rounded-xl border text-xs cursor-pointer transition-all ${
                customerAccepted
                  ? 'bg-[#eef6f0] border-[#cbe4d1]'
                  : 'bg-[#fef8ed] border-[#fde68a]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#252925]">Customer Acceptance</span>
                <input
                  type="checkbox"
                  checked={customerAccepted}
                  onChange={() => {}}
                  className="rounded text-[#2a5d34] focus:ring-0 cursor-pointer"
                />
              </div>
              <div className="mt-2 text-[11px] font-medium text-[#656665]">
                {customerAccepted
                  ? '✓ Verified customer formal signing'
                  : 'Draft — customer acceptance required'}
              </div>
              <div className="mt-2 text-[10px] text-[#828c6f]">Click to toggle state</div>
            </div>

            {/* Stock Reserved (SCM) */}
            <div
              onClick={() => setStockReserved(!stockReserved)}
              className={`p-4 rounded-xl border text-xs cursor-pointer transition-all ${
                stockReserved
                  ? 'bg-[#eef6f0] border-[#cbe4d1]'
                  : 'bg-[#fef8ed] border-[#fde68a]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#252925]">Stock Reserved (SCM)</span>
                <input
                  type="checkbox"
                  checked={stockReserved}
                  onChange={() => {}}
                  className="rounded text-[#2a5d34] focus:ring-0 cursor-pointer"
                />
              </div>
              <div className="mt-2 text-[11px] font-medium text-[#656665]">
                {stockReserved
                  ? '✓ Inventory reserved in Denver Warehouse'
                  : 'Stock reservation not verified by SCM'}
              </div>
              <div className="mt-2 text-[10px] text-[#828c6f]">Click to verify SCM buffer</div>
            </div>

            {/* Finance Discount Approval */}
            <div className="p-4 rounded-xl border bg-[#f4f5f4] border-[#e1e3de] text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#252925]">Finance Discount Approval</span>
                <span className="text-[10px] bg-stone-200 text-[#252925] px-1.5 py-0.5 rounded font-semibold">
                  S&RO Owned
                </span>
              </div>
              <div className="mt-2 text-[11px] font-medium text-[#656665]">
                Approval status not recorded — handled within S&RO.
              </div>
              <div className="mt-2 text-[10px] text-[#828c6f]">Internal Sales Manager authority</div>
            </div>

            {/* Legal Review */}
            <div className="p-4 rounded-xl border bg-[#f4f5f4] border-[#e1e3de] text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#252925]">Legal Review</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">
                  Standard
                </span>
              </div>
              <div className="mt-2 text-[11px] font-medium text-[#656665]">
                Not required — Standard terms
              </div>
              <div className="mt-2 text-[10px] text-[#828c6f]">External Legal templates applied</div>
            </div>
          </div>

          {/* Warning / Confirmation Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
              prerequisitesMet
                ? 'bg-[#eef6f0] border-[#cbe4d1] text-[#2a5d34]'
                : 'bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {prerequisitesMet ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2a5d34]" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0 text-[#b91c1c]" />
              )}
              <span className="font-bold">
                {prerequisitesMet
                  ? 'All prerequisites fulfilled. Commercial terms ready for Sales Order generation.'
                  : 'Order confirmation blocked — resolve prerequisites above.'}
              </span>
            </div>

            <button
              onClick={handleConfirmAndConvert}
              disabled={!prerequisitesMet || isConfirmingOrder}
              className={`px-4 py-2 rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer ${
                prerequisitesMet
                  ? 'bg-[#2a5d34] text-white hover:bg-[#224b2a]'
                  : 'bg-stone-300 text-stone-500 cursor-not-allowed'
              }`}
            >
              {isConfirmingOrder ? 'Generating SO…' : 'Convert & Confirm Order'}
            </button>
          </div>
        </div>

        {/* Section 2: Order Fulfillment Handover matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
            <div>
              <h3 className="text-sm font-bold text-[#252925]">Order Fulfillment Handover</h3>
              <p className="text-xs text-[#656665] mt-0.5">
                S&RO sends confirmed orders to external Warehousing. Warehousing executes fulfillment and returns acknowledgement status.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#828c6f]">
                Retry becomes available only after a failed transmission.
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {salesOrders.map((so) => (
              <div
                key={so.id}
                className="p-4 rounded-xl bg-[#f4f5f4] border border-[#e1e3de] flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#2a5d34] text-white flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5 text-[#d9c3a6]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#252925] text-sm">
                        {so.id} · Confirmed → {so.status}
                      </span>
                      <Badge tone="success" size="sm">
                        {so.status}
                      </Badge>
                    </div>
                    <p className="text-[#656665] mt-0.5">
                      Accepted quote · Stock reserved · Discount approved by S&RO
                    </p>
                    <div className="text-[11px] text-[#828c6f] mt-1">
                      {so.handoverTime} → {so.warehouseAcknowledgedTime}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="text-[10px] text-[#828c6f]">Order Total</div>
                    <div className="text-base font-extrabold text-[#2a5d34]">
                      ${so.orderTotal.toLocaleString()}
                    </div>
                  </div>
                  <button
                    disabled
                    className="px-3 py-1.5 bg-stone-200 text-stone-500 rounded-lg text-xs font-semibold cursor-not-allowed"
                    title="Retry becomes available only after a failed transmission."
                  >
                    Retry Handover
                  </button>
                </div>
              </div>
            ))}

            <div className="p-3.5 rounded-lg border border-dashed border-[#e1e3de] bg-[#f4f5f4]/50 text-xs text-[#828c6f] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>QUO-001 · Cannot send to Warehousing until order is Confirmed.</span>
            </div>
          </div>
        </div>

        {/* Section 3: Cancellation / Refund Section matching Figma */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#252925]">Cancellation / Refund</h3>
            <p className="text-xs text-[#656665] mt-0.5">
              Submit a cancellation or refund request. Finance may receive relevant notifications. No payment execution via this form.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form (5 cols) */}
            <form
              onSubmit={handleCreateCancellation}
              className="lg:col-span-5 p-4 rounded-xl bg-[#f4f5f4] border border-[#e1e3de] space-y-3.5 text-xs"
            >
              <div className="font-bold text-[#252925] uppercase tracking-wider text-[10px]">
                Submit Cancellation / Refund Request
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">Select Order ID *</label>
                <select
                  value={cancelOrderId}
                  onChange={(e) => setCancelOrderId(e.target.value)}
                  className="w-full bg-white text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:outline-none focus:border-[#2a5d34] cursor-pointer"
                >
                  {salesOrders.map((so) => (
                    <option key={so.id} value={so.id}>
                      {so.id} (${so.orderTotal.toLocaleString()} - {so.customerName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">Reason for Request *</label>
                <textarea
                  required
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full bg-white text-xs p-2.5 rounded-lg border border-[#e1e3de] focus:outline-none focus:border-[#2a5d34]"
                  placeholder="Specify cancellation reasoning for Finance Cost Control"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingCancel}
                className="w-full py-2 px-4 bg-[#252925] hover:bg-[#383d38] text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                {isSubmittingCancel ? 'Notifying Finance…' : 'Submit to Finance Cost Control'}
              </button>
            </form>

            {/* Previous Requests Table (7 cols) from Figma */}
            <div className="lg:col-span-7 bg-[#f4f5f4]/50 rounded-xl border border-[#e1e3de] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#e1e3de]">
                <span className="font-bold text-[#252925]">Previous Requests</span>
                <span className="text-[11px] text-[#828c6f] font-semibold">
                  {cancellations.length} recorded
                </span>
              </div>

              <div className="space-y-2.5">
                {cancellations.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 bg-white rounded-lg border border-[#e1e3de] shadow-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#252925]">
                        {req.id} · {req.orderId}
                      </span>
                      <Badge tone="warning" size="sm">
                        {req.status}
                      </Badge>
                    </div>
                    <p className="text-[#656665] text-[11px]">{req.reason}</p>
                    <div className="flex items-center justify-between pt-1 border-t border-[#f4f5f4] text-[10px] text-[#828c6f]">
                      <span>{req.financeNotified}</span>
                      <span>{req.details}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

