'use client';

import React, { useState, useMemo } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import {
  updateStoredReservation,
  getAvailableStockForSku,
  getReservedQuantityForSku,
} from '@/lib/storage';
import { resolveFor, notify } from '@/lib/notifications';
import { useToast } from '@/components/ui/Toast';
import {
  Info,
  PackageCheck,
  Warehouse,
  Inbox,
  Check,
  XCircle,
  TrendingUp,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { WarehouseReservation } from '@/types';

type ReservationFilterTab = 'All' | 'Pending' | 'Confirmed' | 'Shortage';

export default function WarehousingAvailabilityPage() {
  const { products, salesOrders, reservations, forecasts, auth } = useRmoData();
  const { toast } = useToast();
  const [filterTab, setFilterTab] = useState<ReservationFilterTab>('All');
  const [expandedForecastId, setExpandedForecastId] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => reservations.filter((r) => r.status === 'Pending').length,
    [reservations]
  );
  const confirmedCount = useMemo(
    () => reservations.filter((r) => r.status === 'Confirmed').length,
    [reservations]
  );
  const shortageCount = useMemo(
    () => reservations.filter((r) => r.status === 'Shortage').length,
    [reservations]
  );

  const filteredReservations = useMemo(() => {
    if (filterTab === 'All') return reservations;
    return reservations.filter((r) => r.status === filterTab);
  }, [reservations, filterTab]);

  const handleConfirmReservation = (res: WarehouseReservation) => {
    const decidedBy = auth?.name || 'Ziad Adel';
    const decidedAt = new Date().toISOString();
    const updated: WarehouseReservation = {
      ...res,
      status: 'Confirmed',
      decidedBy,
      decidedAt,
    };
    updateStoredReservation(updated);
    resolveFor(res.id, 'Confirmed', `${decidedBy} (Warehousing)`);
    notify('Sales Representative', {
      type: 'stock_reservation',
      itemId: res.id,
      title: `Stock Reservation Confirmed: ${res.quotationId}`,
      body: `Warehouse confirmed stock reservation for ${res.quotationId}. Denver WH inventory locked.`,
      link: `/quotations?quotationId=${res.quotationId}`,
      actor: `${decidedBy} (Warehousing)`,
    });
    toast('Reservation Confirmed', {
      message: `Reservation ${res.id} confirmed for ${res.quotationId}. Items marked reserved.`,
      type: 'success',
    });
  };

  const handleReportShortage = (res: WarehouseReservation) => {
    const decidedBy = auth?.name || 'Ziad Adel';
    const decidedAt = new Date().toISOString();
    const shortage = res.items.map((i) => {
      const prod = products.find((p) => p.sku === i.sku);
      const avail = getAvailableStockForSku(i.sku, products, reservations, res.id);
      const shortfall = Math.max(1, i.qty - avail);
      return {
        sku: i.sku,
        shortfall,
        expectedArrival: prod?.expectedArrival || 'Nov 15, 2026',
      };
    });
    const updated: WarehouseReservation = {
      ...res,
      status: 'Shortage',
      shortage,
      decidedBy,
      decidedAt,
    };
    updateStoredReservation(updated);
    resolveFor(res.id, 'Shortage', `${decidedBy} (Warehousing)`);
    notify('Sales Representative', {
      type: 'stock_reservation',
      itemId: res.id,
      title: `Stock Shortage Reported: ${res.quotationId}`,
      body: `Warehouse reported inventory shortage for ${res.quotationId}. Sales Rep action required.`,
      link: `/quotations?quotationId=${res.quotationId}`,
      actor: `${decidedBy} (Warehousing)`,
    });
    toast('Shortage Reported', {
      message: `Shortage recorded on ${res.id}. Sales Representative notified to adjust quotation.`,
      type: 'info',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Warehousing / Warehousing Availability" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Warehousing Availability &amp; Stock Reservations
            </h1>
            <p className="text-[13px] text-[#656665] mt-1">
              Denver WH workspace for inventory stock checks, reservation requests queue, and order fulfillment.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#e5ede1] text-[#2a5d34] text-xs font-semibold self-start">
            <Warehouse className="w-3.5 h-3.5" />
            Warehousing View · {auth?.name || 'Ziad Adel'}
          </span>
        </div>

        <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-4 flex items-start gap-2.5 text-[#2a5d34]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-bold">Role Workspace (FR-13 / FR-20):</span> Process incoming stock reservation requests from sales quotations, verify available inventory, confirm reservations to lock stock, or report item shortages with replenishment arrival dates.
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Tracked SKUs</div>
            <div className="text-2xl font-bold text-[#252925] mt-1">{products.length}</div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Pending Reservations</div>
            <div className={`text-2xl font-bold mt-1 ${pendingCount > 0 ? 'text-[#735020]' : 'text-[#252925]'}`}>
              {pendingCount}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Low / Out of Stock SKUs</div>
            <div className="text-2xl font-bold text-[#735020] mt-1">
              {products.filter((p) => getAvailableStockForSku(p.sku, products, reservations) < 20).length}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Sales Orders in Queue</div>
            <div className="text-2xl font-bold text-[#2a5d34] mt-1">{salesOrders.length}</div>
          </div>
        </div>

        {/* Reservation Requests Inbox */}
        <div data-testid="reservations-inbox" className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#d1d6cd] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#fbfcfb]">
            <h2 className="text-[15px] font-bold text-[#252925] flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#2a5d34]" />
              Reservation Requests Inbox
            </h2>
            <div className="flex items-center gap-1">
              {(['All', 'Pending', 'Confirmed', 'Shortage'] as ReservationFilterTab[]).map((tab) => {
                const count =
                  tab === 'All'
                    ? reservations.length
                    : tab === 'Pending'
                    ? pendingCount
                    : tab === 'Confirmed'
                    ? confirmedCount
                    : shortageCount;
                const active = filterTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterTab(tab)}
                    className={`px-2.5 py-1 text-xs rounded-[4px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2a5d34] text-white'
                        : 'bg-[#e1e3de] hover:bg-[#d5d8d1] text-[#252925]'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredReservations.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-[#656665]">
              No reservation requests in this view.
            </div>
          ) : (
            <div className="divide-y divide-[#d1d6cd]">
              {filteredReservations.map((res) => {
                const isPending = res.status === 'Pending';
                const isConfirmed = res.status === 'Confirmed';
                const isShortage = res.status === 'Shortage';

                return (
                  <div
                    key={res.id}
                    data-testid={`reservation-row-${res.id}`}
                    className="p-4 space-y-3 hover:bg-[#fafbfa] transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#252925] bg-[#e1e3de] px-2 py-0.5 rounded">
                          {res.id}
                        </span>
                        <span className="text-[13px] font-semibold text-[#252925]">
                          Quotation: {res.quotationId}
                          {res.orderRef ? ` · Order: ${res.orderRef}` : ''}
                        </span>
                        <span className="text-xs text-[#656665]">
                          {new Date(res.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-[4px] text-xs font-semibold ${
                            isConfirmed
                              ? 'bg-[#e5ede1] text-[#2a5d34]'
                              : isShortage
                              ? 'bg-[#f9e9e6] text-[#a12f2f]'
                              : 'bg-[#f0e7d8] text-[#735020]'
                          }`}
                        >
                          {res.status}
                        </span>
                        {isPending && (
                          <div className="flex items-center gap-1.5 ml-2">
                            <button
                              type="button"
                              data-testid={`confirm-res-${res.id}`}
                              onClick={() => handleConfirmReservation(res)}
                              className="px-3 py-1 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[4px] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Confirm Reservation</span>
                            </button>
                            <button
                              type="button"
                              data-testid={`report-shortage-${res.id}`}
                              onClick={() => handleReportShortage(res)}
                              className="px-3 py-1 bg-white hover:bg-[#fdf3e7] border border-[#a12f2f] text-[#a12f2f] rounded-[4px] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Report Shortage</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Items Table for this request */}
                    <div className="bg-[#f4f5f4] rounded-[6px] border border-[#d1d6cd] p-3 text-[12px]">
                      <div className="font-semibold text-[#252925] mb-1.5">
                        Requested Items ({res.items.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {res.items.map((it) => {
                          const prod = products.find((p) => p.sku === it.sku);
                          const avail = getAvailableStockForSku(
                            it.sku,
                            products,
                            reservations,
                            res.status === 'Confirmed' ? res.id : undefined
                          );
                          const isShort = avail < it.qty;

                          return (
                            <div
                              key={it.sku}
                              className="bg-white rounded border border-[#d1d6cd] p-2 flex flex-col justify-between"
                            >
                              <div className="flex items-start justify-between">
                                <span className="font-mono text-xs text-[#656665]">{it.sku}</span>
                                <span className="font-semibold text-[#252925]">
                                  Qty: {it.qty}
                                </span>
                              </div>
                              <div className="text-[11px] font-medium text-[#252925] truncate">
                                {prod?.name || it.sku}
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[11px]">
                                <span className="text-[#656665]">Warehouse Available:</span>
                                <span
                                  className={`font-semibold ${
                                    isShort ? 'text-[#a12f2f]' : 'text-[#2a5d34]'
                                  }`}
                                >
                                  {avail} units
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Decision info or shortage details */}
                    {res.decidedBy && (
                      <div className="text-[11px] text-[#656665] flex items-center gap-2">
                        <span>Decided by: <span className="font-medium text-[#252925]">{res.decidedBy}</span></span>
                        <span>·</span>
                        <span>{res.decidedAt ? new Date(res.decidedAt).toLocaleString() : ''}</span>
                      </div>
                    )}

                    {isShortage && res.shortage && res.shortage.length > 0 && (
                      <div className="bg-[#fdf3e7] border border-[#f5c796] rounded p-2 text-[11px] text-[#8a4b08]">
                        <span className="font-bold">Shortage Recorded: </span>
                        {res.shortage.map((s) => (
                          <span key={s.sku} className="mr-2">
                            {s.sku} short by {s.shortfall} units (expected arrival: {s.expectedArrival}).
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Current Inventory Snapshot with Reserved units */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#252925] flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#2a5d34]" />
              Current Inventory Snapshot &amp; Allocation
            </h2>
            <span className="text-xs text-[#656665]">
              Derived available stock accounts for confirmed warehouse reservations
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead>
                <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                  <th className="px-4 font-medium">SKU</th>
                  <th className="px-4 font-medium">Product</th>
                  <th className="px-4 font-medium">Category</th>
                  <th className="px-4 font-medium text-right">Physical Stock</th>
                  <th className="px-4 font-medium text-right">Reserved</th>
                  <th className="px-4 font-medium text-right">Available</th>
                  <th className="px-4 font-medium text-right">Status</th>
                  <th className="px-4 font-medium text-right">Expected Arrival</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                {products.map((item) => {
                  const reserved = getReservedQuantityForSku(item.sku, reservations);
                  const available = Math.max(0, item.stock - reserved);
                  const effectiveStatus =
                    available === 0
                      ? 'Out of Stock'
                      : available < 20
                      ? 'Low Stock'
                      : 'In Stock';

                  return (
                    <tr key={item.sku} className="h-[42px] hover:bg-[#fafbfa]">
                      <td className="px-4 font-mono text-xs">{item.sku}</td>
                      <td className="px-4 font-medium">{item.name}</td>
                      <td className="px-4 text-[#656665]">{item.category}</td>
                      <td className="px-4 text-right font-medium">{item.stock}</td>
                      <td className="px-4 text-right font-medium text-[#735020]">
                        {reserved > 0 ? reserved : 0}
                      </td>
                      <td className="px-4 text-right font-bold text-[#2a5d34]">
                        {available}
                      </td>
                      <td className="px-4 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-xs font-medium ${
                            effectiveStatus === 'In Stock'
                              ? 'bg-[#e5ede1] text-[#2a5d34]'
                              : effectiveStatus === 'Low Stock'
                              ? 'bg-[#f0e7d8] text-[#735020]'
                              : 'bg-[#f9e9e6] text-[#a12f2f]'
                          }`}
                        >
                          {effectiveStatus}
                        </span>
                      </td>
                      <td className="px-4 text-right text-xs text-[#656665]">
                        {item.expectedArrival || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Received Sales Demand Forecasts (US-22) */}
        <div data-testid="warehousing-forecasts-card" className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#d1d6cd] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#2a5d34]" />
                <h2 className="text-[15px] font-bold text-[#252925]">
                  Received Sales Demand Forecasts (US-22)
                </h2>
                <span className="px-2 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-xs font-semibold">
                  {forecasts.length} Received
                </span>
              </div>
              <p className="text-xs text-[#656665] mt-0.5">
                Demand planning transmissions from S&RO Sales Management computed from active opportunity pipeline.
              </p>
            </div>
          </div>

          <div className="p-4 space-y-3">
            {forecasts.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#656665]">
                No sales demand forecasts transmitted yet. The Sales Manager can send forecasts from the Reports page.
              </div>
            ) : (
              forecasts.map((fcst) => {
                const isExpanded = expandedForecastId === fcst.id || forecasts.length === 1;
                return (
                  <div
                    key={fcst.id}
                    data-testid="received-forecast-item"
                    className="border border-[#d1d6cd] rounded-[8px] overflow-hidden bg-[#fafbfa]"
                  >
                    <div
                      onClick={() => setExpandedForecastId(isExpanded ? null : fcst.id)}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#f0f2ef] transition-colors"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-[#252925]">
                            {fcst.id}
                          </span>
                          <span className="text-xs font-semibold text-[#252925]">
                            {fcst.summary}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#656665]">
                          Dispatched by <span className="font-medium text-[#252925]">{fcst.sentBy}</span> on{' '}
                          {new Date(fcst.sentAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-[11px] text-[#656665]">Expected Revenue</div>
                          <div className="font-bold text-sm text-[#2a5d34] tabular-nums">
                            ${fcst.totalExpectedRevenue.toLocaleString()}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="p-1 text-[#656665] hover:text-[#252925]"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-[#d1d6cd] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-[#e1e3de] text-[#252925] h-8">
                              <th className="px-4 font-medium">Product / SKU</th>
                              <th className="px-4 font-medium">Demand Month</th>
                              <th className="px-4 font-medium text-right">Projected Units</th>
                              <th className="px-4 font-medium text-right">Deals</th>
                              <th className="px-4 font-medium text-right">Avg Prob</th>
                              <th className="px-4 font-medium text-right">Expected Revenue</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                            {fcst.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="h-9 hover:bg-[#fafbfa]">
                                <td className="px-4 font-medium">{row.product}</td>
                                <td className="px-4 text-[#656665]">{row.month}</td>
                                <td className="px-4 text-right font-medium text-[#735020]">
                                  {row.units ?? '—'}
                                </td>
                                <td className="px-4 text-right text-[#656665]">
                                  {row.opportunityCount ?? 1}
                                </td>
                                <td className="px-4 text-right text-[#656665]">
                                  {row.probabilityAvg ? `${row.probabilityAvg}%` : '50%'}
                                </td>
                                <td className="px-4 text-right font-bold text-[#2a5d34] tabular-nums">
                                  ${row.expectedRevenue.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                            <tr className="h-9 bg-[#e5ede1] font-bold">
                              <td colSpan={2} className="px-4 text-[#252925]">
                                Total Transmitted Pipeline
                              </td>
                              <td className="px-4 text-right text-[#735020]">
                                {fcst.rows.reduce((sum, r) => sum + (r.units ?? 0), 0)} units
                              </td>
                              <td className="px-4 text-right text-[#252925]">
                                {fcst.totalDeals}
                              </td>
                              <td className="px-4 text-right text-[#656665]">—</td>
                              <td className="px-4 text-right text-[#2a5d34] tabular-nums">
                                ${fcst.totalExpectedRevenue.toLocaleString()}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
