'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { Search, ChevronDown, Info } from 'lucide-react';

export default function PriceListsPage() {
  const { products, promoRules } = useRmoData();

  const [activeTab, setActiveTab] = useState<'Approved Prices' | 'Promotional Rules'>('Approved Prices');
  const [searchVal, setSearchVal] = useState('');
  const [customerTier, setCustomerTier] = useState('Trade');
  const [channel, setChannel] = useState('Approved List');
  const [category, setCategory] = useState('All categories');

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Sales / Price Lists" searchPlaceholder="Search products..." />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-4">
        {/* Title & Badge */}
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-[28px] font-bold text-[#2a5d34] leading-tight">
            Price Lists
          </h1>
          <span className="px-3 py-1 bg-[#e1e3de] text-[#252925] rounded-[6px] text-[12px] font-normal">
            Read-only · Approved prices cannot be edited here
          </span>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#252925]">
          <button
            onClick={() => setActiveTab('Approved Prices')}
            className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              activeTab === 'Approved Prices'
                ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                : 'text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Approved Prices
          </button>
          <button
            onClick={() => setActiveTab('Promotional Rules')}
            className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              activeTab === 'Promotional Rules'
                ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                : 'text-[#252925] hover:bg-[#e8eae5]'
            }`}
          >
            Promotional Rules
          </button>
        </div>

        {/* Filter Inputs Row (4 items) */}
        <div className="grid grid-cols-12 gap-4 w-full">
          <div className="col-span-6">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Product Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#252925] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Search products..."
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] pl-9 pr-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665]"
              />
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Customer Tier
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{customerTier}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              channel
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{channel}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Category
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{category}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>
        </div>

        {/* Card 1: Approved Price List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-[#252925]">
              Approved Price List
            </span>
            <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal">
              Marketing-sourced · Retrieved by S&RO
            </span>
          </div>

          <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#d1d6cd]">
              <span className="text-[14px] text-[#252925]">
                Approved Price List · Trade 2026
              </span>
            </div>

            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                  <th className="px-4 font-medium w-72">Product</th>
                  <th className="px-4 font-medium w-48">Approved Price</th>
                  <th className="px-4 font-medium">Effective Date</th>
                  <th className="px-4 font-medium text-right w-36">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Alpine Shell (AS-001)</td>
                  <td className="px-4 font-medium">$120.00</td>
                  <td className="px-4 text-[#656665]">Oct 1, 2026 – Dec 31, 2026</td>
                  <td className="px-4 text-right text-[#2a5d34] font-medium">Approved</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Trail Pack (TP-002)</td>
                  <td className="px-4 font-medium">$150.00</td>
                  <td className="px-4 text-[#656665]">Oct 1, 2026 – Dec 31, 2026</td>
                  <td className="px-4 text-right text-[#2a5d34] font-medium">Approved</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Summit Boots (SB-003)</td>
                  <td className="px-4 font-medium">$180.00</td>
                  <td className="px-4 text-[#656665]">Oct 1, 2026 – Dec 31, 2026</td>
                  <td className="px-4 text-right text-[#2a5d34] font-medium">Approved</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 2: Applicable Promotional Rules */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#252925]">
              Applicable Promotional Rules
            </h3>
            <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal">
              Marketing-owned · Read-only
            </span>
          </div>

          <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                  <th className="px-4 font-medium w-56">Promotion</th>
                  <th className="px-4 font-medium w-64">Eligibility</th>
                  <th className="px-4 font-medium">Validity</th>
                  <th className="px-4 font-medium text-[#2a5d34] w-28">Discount</th>
                  <th className="px-4 font-medium text-right text-[#2a5d34] w-32">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Winter Trade Discount</td>
                  <td className="px-4 text-[#656665]">Trade tier · $2,500+ subtotal</td>
                  <td className="px-4 text-[#656665]">Oct 1 – Dec 31, 2026</td>
                  <td className="px-4 text-[#252925]">5%</td>
                  <td className="px-4 text-right text-[#656665]">Ineligible</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Holiday Bundle</td>
                  <td className="px-4 text-[#656665]">Alpine Shell + Trail Pack</td>
                  <td className="px-4 text-[#656665]">Nov 15 – Dec 15, 2026</td>
                  <td className="px-4 text-[#2a5d34] font-medium">10%</td>
                  <td className="px-4 text-right text-[#2a5d34] font-medium">Scheduled</td>
                </tr>
                <tr className="h-[44px]">
                  <td className="px-4 font-medium">Summit Launch Offer</td>
                  <td className="px-4 text-[#656665]">Summit Boots only</td>
                  <td className="px-4 text-[#656665]">Sep 1 – Sep 30, 2026</td>
                  <td className="px-4 text-[#a12f2f] font-medium">5%</td>
                  <td className="px-4 text-right text-[#a12f2f] font-medium">Expired</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Green Notice Box */}
          <div className="bg-[#e5ede1] rounded-[6px] p-3 flex items-start gap-2.5 text-[12px] text-[#2a5d34] leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              QUO-001: Order subtotal $2,400 is below the $2,500 minimum threshold. No promotion applied. Campaign content and rules are owned by Marketing; S&RO retrieves and applies approved prices read-only.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
