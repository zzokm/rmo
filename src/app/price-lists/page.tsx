'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import {
  Tags,
  AlertCircle,
  Clock,
  CheckCircle2,
  Lock,
  Layers,
  ArrowRight,
  ShieldCheck,
  Search,
} from 'lucide-react';

export default function PriceListsPage() {
  const { products, promoRules, quotation } = useRmoData();
  const [activeTab, setActiveTab] = useState<'Approved' | 'Promotional'>('Approved');
  const [search, setSearch] = useState('');

  const filteredProducts = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.sku.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase())
      )
    : products;

  return (
    <div className="flex-1 flex flex-col">
      <Header breadcrumb="Sales / Price Lists" searchPlaceholder="Search approved prices, rules…" onSearch={setSearch} />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#e1e3de] gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#252925]">Price Lists</h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f4f5f4] text-[#252925] border border-[#e1e3de] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#828c6f]" />
                <span>Read-only · Approved prices cannot be edited here</span>
              </span>
            </div>
            <p className="text-xs text-[#656665] mt-1">
              Marketing-approved commercial pricing schedules and promotional validation rules for FY2026.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/quotations"
              className="px-3.5 py-2 rounded-lg bg-[#2a5d34] hover:bg-[#224b2a] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <span>Apply to QUO-001</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex border-b border-[#e1e3de] gap-1">
          <button
            onClick={() => setActiveTab('Approved')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeTab === 'Approved'
                ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                : 'border-transparent text-[#656665] hover:text-[#252925]'
            }`}
          >
            Approved Price List · Trade 2026
          </button>
          <button
            onClick={() => setActiveTab('Promotional')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeTab === 'Promotional'
                ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                : 'border-transparent text-[#656665] hover:text-[#252925]'
            }`}
          >
            Applicable Promotional Rules ({promoRules.length})
          </button>
        </div>

        {/* Section 1: Approved Price List */}
        {activeTab === 'Approved' && (
          <div className="bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden space-y-4">
            <div className="p-4 border-b border-[#e1e3de] flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                  Approved Price List · Trade 2026
                </h3>
                <span className="text-[11px] text-[#828c6f]">
                  Owner: Marketing Product Operations · Effective through FY2026 Q4
                </span>
              </div>
              <Badge tone="success" size="sm">
                Active Tier Schedule
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Base Retail Price</th>
                    <th className="py-3 px-4">Approved Trade Price</th>
                    <th className="py-3 px-4">Trade Margin</th>
                    <th className="py-3 px-4 text-right">Inventory Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f5f4]">
                  {filteredProducts.map((p) => (
                    <tr key={p.sku} className="hover:bg-[#f4f5f4]/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#252925]">{p.sku}</td>
                      <td className="py-3 px-4 font-semibold text-[#252925]">{p.name}</td>
                      <td className="py-3 px-4 text-[#656665]">{p.category}</td>
                      <td className="py-3 px-4 text-[#656665]">${p.basePrice.toFixed(2)}</td>
                      <td className="py-3 px-4 font-extrabold text-[#2a5d34]">
                        ${p.tradePrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#eef6f0] text-[#2a5d34] border border-[#cbe4d1]">
                          15.0% Trade Discount
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge tone={p.stockStatus === 'In Stock' ? 'success' : 'warning'} size="sm">
                          {p.stockStatus} ({p.stock} units)
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-[#f4f5f4]/70 border-t border-[#e1e3de] text-xs text-[#656665] flex items-center justify-between">
              <span>6 core catalog products active in Trade tier</span>
              <span className="text-[#828c6f]">Base price updates require Marketing approval</span>
            </div>
          </div>
        )}

        {/* Section 2: Promotional Rules */}
        {activeTab === 'Promotional' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#e1e3de] flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                    Applicable Promotional Rules
                  </h3>
                  <p className="text-[11px] text-[#828c6f] mt-0.5">
                    Automated rule validation engine evaluated against order subtotals and product lines.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                      <th className="py-3 px-4">Promotion Name</th>
                      <th className="py-3 px-4">Eligibility Condition</th>
                      <th className="py-3 px-4">Scope</th>
                      <th className="py-3 px-4">Campaign Period</th>
                      <th className="py-3 px-4">Savings Benefit</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4f5f4]">
                    {promoRules.map((rule) => (
                      <tr key={rule.id} className="hover:bg-[#f4f5f4]/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#252925]">{rule.name}</td>
                        <td className="py-3 px-4 text-[#252925]">{rule.condition}</td>
                        <td className="py-3 px-4 text-[#656665]">{rule.scope}</td>
                        <td className="py-3 px-4 text-[#828c6f]">{rule.period}</td>
                        <td className="py-3 px-4 font-semibold text-[#2a5d34]">{rule.discountText}</td>
                        <td className="py-3 px-4 text-right">
                          <Badge
                            tone={
                              rule.status === 'Active'
                                ? 'success'
                                : rule.status === 'Scheduled'
                                ? 'info'
                                : rule.status === 'Ineligible'
                                ? 'warning'
                                : 'error'
                            }
                            size="sm"
                          >
                            {rule.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Figma Eligibility Note Banner */}
            <div className="p-4 rounded-xl bg-[#fef8ed] border border-[#fde68a] text-xs text-[#b45309] space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#b45309]" />
                <span>Marketing Ownership Notice</span>
              </div>
              <p className="leading-relaxed">
                QUO-001: Order subtotal $2,400 is below the $2,500 minimum threshold. No promotion applied. Campaign content and rules are owned by Marketing; S&RO retrieves and applies approved prices read-only.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

