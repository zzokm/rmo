'use client';

import React from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { Info, PackageCheck, Warehouse } from 'lucide-react';

export default function WarehousingAvailabilityPage() {
  const { products, salesOrders } = useRmoData();

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Warehousing / Warehousing Availability" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Warehousing Availability
            </h1>
            <p className="text-[13px] text-[#656665] mt-1">
              External Warehousing workspace for inventory availability checks and order fulfillment handovers.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#e5ede1] text-[#2a5d34] text-xs font-semibold self-start">
            <Warehouse className="w-3.5 h-3.5" />
            Warehousing View
          </span>
        </div>

        <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-4 flex items-start gap-2.5 text-[#2a5d34]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-bold">Minimal Role Workspace:</span> Warehousing users access stock availability and fulfillment queue status only, isolated from sales leads, pricing negotiations, and margins.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Tracked SKUs</div>
            <div className="text-2xl font-bold text-[#252925] mt-1">{products.length}</div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Low / Out of Stock SKUs</div>
            <div className="text-2xl font-bold text-[#735020] mt-1">
              {products.filter((p) => p.stockStatus !== 'In Stock').length}
            </div>
          </div>
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4">
            <div className="text-xs text-[#656665]">Sales Orders in Queue</div>
            <div className="text-2xl font-bold text-[#2a5d34] mt-1">{salesOrders.length}</div>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#252925] flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#2a5d34]" />
              Current Inventory Snapshot
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13px]">
              <thead>
                <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                  <th className="px-4 font-medium">SKU</th>
                  <th className="px-4 font-medium">Product</th>
                  <th className="px-4 font-medium">Category</th>
                  <th className="px-4 font-medium text-right">Available Units</th>
                  <th className="px-4 font-medium text-right">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                {products.slice(0, 6).map((item) => (
                  <tr key={item.sku} className="h-[42px]">
                    <td className="px-4 font-mono text-xs">{item.sku}</td>
                    <td className="px-4 font-medium">{item.name}</td>
                    <td className="px-4 text-[#656665]">{item.category}</td>
                    <td className="px-4 text-right font-medium">{item.stock}</td>
                    <td className="px-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-[4px] text-xs font-medium ${
                          item.stockStatus === 'In Stock'
                            ? 'bg-[#e5ede1] text-[#2a5d34]'
                            : item.stockStatus === 'Low Stock'
                            ? 'bg-[#f0e7d8] text-[#735020]'
                            : 'bg-[#f9e9e6] text-[#a12f2f]'
                        }`}
                      >
                        {item.stockStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
