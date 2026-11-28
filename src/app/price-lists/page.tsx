'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import { INITIAL_PRODUCTS, INITIAL_PROMO_RULES } from '@/lib/mock-data';
import { Search, ChevronDown, Info, Check, RotateCcw } from 'lucide-react';
import { ProductCategory, SalesChannel } from '@/types';

const TIERS = ['Trade', 'Retail', 'Wholesale'] as const;
const CHANNELS: SalesChannel[] = ['Approved List', 'Direct Sales', 'E-Commerce'];
const CATEGORIES: ('All categories' | ProductCategory)[] = [
  'All categories',
  'Apparel',
  'Footwear',
  'Equipment',
];

const TIER_CONFIG: Record<
  (typeof TIERS)[number],
  { multiplier: number; badge: string }
> = {
  Trade: { multiplier: 1.0, badge: 'Trade List (100%)' },
  Retail: { multiplier: 1.15, badge: 'Retail MSRP (115%)' },
  Wholesale: { multiplier: 0.75, badge: 'Wholesale Tier (75%)' },
};

export default function PriceListsPage() {
  const { products, promoRules } = useRmoData();

  const [activeTab, setActiveTab] = useState<'Approved Prices' | 'Promotional Rules'>('Approved Prices');
  const [searchVal, setSearchVal] = useState('');
  const [customerTier, setCustomerTier] = useState<(typeof TIERS)[number]>('Trade');
  const [channel, setChannel] = useState<SalesChannel>('Approved List');
  const [category, setCategory] = useState<'All categories' | ProductCategory>('All categories');

  const [openTierMenu, setOpenTierMenu] = useState(false);
  const [openChannelMenu, setOpenChannelMenu] = useState(false);
  const [openCatMenu, setOpenCatMenu] = useState(false);

  const tierRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tierRef.current && !tierRef.current.contains(e.target as Node)) setOpenTierMenu(false);
      if (channelRef.current && !channelRef.current.contains(e.target as Node)) setOpenChannelMenu(false);
      if (catRef.current && !catRef.current.contains(e.target as Node)) setOpenCatMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fallback maps so cached localStorage entries without channels/categories still filter accurately
  const defaultProductChannels = useMemo(
    () => new Map(INITIAL_PRODUCTS.map((p) => [p.sku, p.channels ?? ['Direct Sales', 'E-Commerce']])),
    []
  );
  const defaultRuleMeta = useMemo(
    () =>
      new Map(
        INITIAL_PROMO_RULES.map((r) => [
          r.id,
          {
            channels: r.channels ?? ['Direct Sales', 'E-Commerce'],
            categories: r.categories ?? (['Apparel', 'Footwear', 'Equipment'] as ProductCategory[]),
          },
        ])
      ),
    []
  );

  const tierInfo = TIER_CONFIG[customerTier];
  const hasActiveFilters =
    searchVal.trim() !== '' ||
    customerTier !== 'Trade' ||
    channel !== 'Approved List' ||
    category !== 'All categories';

  const resetFilters = () => {
    setSearchVal('');
    setCustomerTier('Trade');
    setChannel('Approved List');
    setCategory('All categories');
    setOpenTierMenu(false);
    setOpenChannelMenu(false);
    setOpenCatMenu(false);
  };

  // Filter products by Category, Channel, and Product Search
  const filteredProducts = products.filter((prod) => {
    if (category !== 'All categories' && prod.category !== category) return false;

    if (channel !== 'Approved List') {
      const prodChannels = prod.channels ?? defaultProductChannels.get(prod.sku) ?? [];
      if (!prodChannels.includes(channel)) return false;
    }

    if (searchVal.trim()) {
      const q = searchVal.trim().toLowerCase();
      const matchesProduct =
        prod.name.toLowerCase().includes(q) ||
        prod.sku.toLowerCase().includes(q) ||
        prod.category.toLowerCase().includes(q);
      if (!matchesProduct) return false;
    }

    return true;
  });

  // Filter promotional rules by Category, Channel, and Product Search
  const filteredPromoRules = promoRules.filter((rule) => {
    const meta = defaultRuleMeta.get(rule.id);
    const ruleCategories = rule.categories ?? meta?.categories ?? [];
    const ruleChannels = rule.channels ?? meta?.channels ?? [];

    if (category !== 'All categories' && !ruleCategories.includes(category)) {
      return false;
    }

    if (channel !== 'Approved List' && !ruleChannels.includes(channel)) {
      return false;
    }

    if (searchVal.trim()) {
      const q = searchVal.trim().toLowerCase();
      const matchesRule =
        rule.name.toLowerCase().includes(q) ||
        rule.condition.toLowerCase().includes(q) ||
        rule.scope.toLowerCase().includes(q) ||
        rule.id.toLowerCase().includes(q) ||
        ruleCategories.some((c) => c.toLowerCase().includes(q));
      if (!matchesRule) return false;
    }

    return true;
  });

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Sales / Price Lists" searchPlaceholder="Search products..." />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title & Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
            Price Lists
          </h1>
          <span className="px-3 py-1 bg-[#e1e3de] text-[#252925] rounded-[6px] text-[12px] font-normal self-start sm:self-auto">
            Read-only · Approved prices cannot be edited here
          </span>
        </div>

        {/* Tabs + Reset Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#252925]">
            <button
              type="button"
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
              type="button"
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

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-1 bg-white hover:bg-[#e8eae5] border border-[#d1d6cd] rounded-[6px] text-[12px] font-medium text-[#2a5d34] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {/* Filter Inputs Row (4 items) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4 w-full">
          <div className="col-span-1 sm:col-span-2 lg:col-span-6">
            <label htmlFor="price-list-search" className="block text-[13px] font-medium text-[#252925] mb-1">
              Product Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#252925] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="price-list-search"
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Search products by name or code..."
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] pl-9 pr-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665] focus:border-[#2a5d34]"
              />
            </div>
          </div>

          <div ref={tierRef} className="col-span-1 lg:col-span-2 relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Customer Tier
            </label>
            <button
              type="button"
              aria-label="Customer Tier"
              aria-expanded={openTierMenu}
              onClick={() => {
                setOpenTierMenu(!openTierMenu);
                setOpenChannelMenu(false);
                setOpenCatMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{customerTier}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0" />
            </button>
            {openTierMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {TIERS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setCustomerTier(t);
                      setOpenTierMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      customerTier === t ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{t}</span>
                    {customerTier === t && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={channelRef} className="col-span-1 lg:col-span-2 relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Channel
            </label>
            <button
              type="button"
              aria-label="Channel"
              aria-expanded={openChannelMenu}
              onClick={() => {
                setOpenChannelMenu(!openChannelMenu);
                setOpenTierMenu(false);
                setOpenCatMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{channel}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0" />
            </button>
            {openChannelMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setChannel(ch);
                      setOpenChannelMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      channel === ch ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{ch}</span>
                    {channel === ch && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={catRef} className="col-span-1 sm:col-span-2 lg:col-span-2 relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Category
            </label>
            <button
              type="button"
              aria-label="Category"
              aria-expanded={openCatMenu}
              onClick={() => {
                setOpenCatMenu(!openCatMenu);
                setOpenTierMenu(false);
                setOpenChannelMenu(false);
              }}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span className="truncate">{category}</span>
              <ChevronDown className="w-4 h-4 text-[#252925] shrink-0" />
            </button>
            {openCatMenu && (
              <div className="absolute top-full mt-1 left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCategory(c);
                      setOpenCatMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      category === c ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{c}</span>
                    {category === c && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card 1: Approved Price List */}
        {activeTab === 'Approved Prices' && (
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[14px] font-normal text-[#252925]">
                Approved Price List
              </span>
              <span className="px-2.5 py-1 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal self-start sm:self-auto">
                Marketing-sourced · Retrieved by S&amp;RO
              </span>
            </div>

            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#d1d6cd] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-medium text-[#252925]">
                    Approved Price List · {customerTier} 2026
                  </span>
                  <span className="px-2 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[11px] font-semibold">
                    {tierInfo.badge}
                  </span>
                  {channel !== 'Approved List' && (
                    <span className="px-2 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[11px] font-medium">
                      {channel}
                    </span>
                  )}
                </div>
                <span className="text-[12px] text-[#656665]">
                  {filteredProducts.length} of {products.length} products
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto">
                <div className="overflow-x-auto w-full">
                  <table className="w-full min-w-[550px] text-left text-[13px]">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                        <th className="px-4 font-medium w-72">Product</th>
                        <th className="px-4 font-medium w-48">Approved Price</th>
                        <th className="px-4 font-medium">Effective Date</th>
                        <th className="px-4 font-medium text-right w-36">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {filteredProducts.map((p, idx) => {
                        const priceVal = p.basePrice * tierInfo.multiplier;

                        return (
                          <tr
                            key={p.sku}
                            className={`h-[44px] hover:bg-[#f4f5f4] transition-colors ${
                              idx % 2 === 1 ? 'bg-[#e1e3de]/60' : 'bg-white'
                            }`}
                          >
                            <td className="px-4 font-normal">
                              <span>{p.name}</span>
                              <span className="ml-2 text-[11px] text-[#656665]">({p.category})</span>
                            </td>
                            <td className="px-4 font-medium">${priceVal.toFixed(2)}</td>
                            <td className="px-4 text-[#252925]">Oct 1, 2026 – Dec 31, 2026</td>
                            <td className="px-4 text-right text-[#2a5d34] font-normal">Approved</td>
                          </tr>
                        );
                      })}
                      {filteredProducts.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-[#656665]">
                            <div>No approved products match your current filters.</div>
                            {hasActiveFilters && (
                              <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-2 text-[12px] font-medium text-[#2a5d34] hover:underline cursor-pointer"
                              >
                                Reset filters
                              </button>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Card 2: Applicable Promotional Rules */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-[14px] font-bold text-[#252925]">
                Applicable Promotional Rules
              </h3>
              <span className="text-[12px] text-[#656665]">
                ({filteredPromoRules.length} of {promoRules.length})
              </span>
            </div>
            <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-normal self-start sm:self-auto">
              Marketing-owned · Read-only
            </span>
          </div>

          <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[620px] text-left text-[13px]">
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
                  {filteredPromoRules.map((rule, idx) => {
                    const statusColor =
                      rule.status === 'Scheduled'
                        ? 'text-[#2a5d34] font-medium'
                        : rule.status === 'Expired'
                        ? 'text-[#a12f2f] font-medium'
                        : 'text-[#656665]';

                    return (
                      <tr
                        key={rule.id}
                        className={`h-[44px] hover:bg-[#f4f5f4] transition-colors ${
                          idx % 2 === 1 ? 'bg-[#e1e3de]/60' : 'bg-white'
                        }`}
                      >
                        <td className="px-4 font-normal">{rule.name}</td>
                        <td className="px-4 text-[#252925]">{rule.condition}</td>
                        <td className="px-4 text-[#252925]">{rule.period}</td>
                        <td className={`px-4 ${rule.status === 'Expired' ? 'text-[#a12f2f]' : rule.status === 'Scheduled' ? 'text-[#2a5d34]' : 'text-[#656665]'}`}>
                          {rule.discountText}
                        </td>
                        <td className={`px-4 text-right ${statusColor}`}>
                          {rule.status}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPromoRules.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[#656665]">
                        <div>No promotional rules match your current filters.</div>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-2 text-[12px] font-medium text-[#2a5d34] hover:underline cursor-pointer"
                          >
                            Reset filters
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Green Notice Box */}
          <div className="bg-[#e5ede1] rounded-[6px] p-3 flex items-start gap-2.5 text-[12px] text-[#2a5d34] leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              QUO-001: Order subtotal $2,400 is below the $2,500 minimum threshold. No promotion applied. Campaign content and rules are owned by Marketing; S&amp;RO retrieves and applies approved prices read-only.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
