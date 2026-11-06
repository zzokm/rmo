'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { updateOpportunityStage } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { Opportunity, OpportunityStage } from '@/types';
import {
  Target,
  FileSpreadsheet,
  Handshake,
  ArrowRight,
  ChevronRight,
  Plus,
  DollarSign,
  TrendingUp,
  X,
  Building,
} from 'lucide-react';

export default function OpportunitiesPage() {
  const { opportunities, quotation } = useRmoData();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<'Kanban' | 'List'>('Kanban');
  const [selectedOppId, setSelectedOppId] = useState<string>('OPP-001');
  const [searchQuery, setSearchQuery] = useState('');

  const stages: OpportunityStage[] = [
    'New',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Closed Won',
    'Closed Lost',
  ];

  const selectedOpp = opportunities.find((o) => o.id === selectedOppId) || opportunities[0];

  const handleStageMove = (oppId: string, newStage: OpportunityStage) => {
    updateOpportunityStage(oppId, newStage);
    toast('Stage Updated', {
      message: `${oppId} moved to ${newStage}`,
      type: 'success',
    });
  };

  const getStageTotal = (stage: OpportunityStage) => {
    return opportunities
      .filter((o) => o.stage === stage)
      .reduce((sum, o) => sum + o.amount, 0);
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header
        breadcrumb="Workspace / Opportunities"
        searchPlaceholder="Search opportunities…"
        onSearch={setSearchQuery}
      />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">Opportunities</h1>
            <p className="text-xs text-[#656665] mt-1">
              Active commercial deal pipeline across all stages with probability-weighted forecast.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Mode Tabs from Figma */}
            <div className="flex bg-white rounded-lg border border-[#e1e3de] p-1 shadow-xs">
              <button
                onClick={() => setViewMode('Kanban')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  viewMode === 'Kanban'
                    ? 'bg-[#2a5d34] text-white shadow-xs'
                    : 'text-[#656665] hover:text-[#252925]'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => setViewMode('List')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  viewMode === 'List'
                    ? 'bg-[#2a5d34] text-white shadow-xs'
                    : 'text-[#656665] hover:text-[#252925]'
                }`}
              >
                List
              </button>
            </div>
          </div>
        </div>

        {/* Selected Opp Drawer Banner if OPP-001 is active */}
        {selectedOpp && (
          <div className="bg-[#252925] text-white rounded-xl p-5 border border-[#383d38] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#2a5d34] text-[#d9c3a6] uppercase tracking-wider">
                  Opportunity Details — {selectedOpp.id}
                </span>
                <span className="text-xs text-[#828c6f]">Stage: {selectedOpp.stage}</span>
              </div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>{selectedOpp.customerName}</span>
                <span className="text-xs font-normal text-[#d4d7d0]">({selectedOpp.title})</span>
              </h2>
              <p className="text-xs text-[#828c6f]">
                Assigned: <span className="text-white font-medium">{selectedOpp.assignedRep}</span> · Tier: {selectedOpp.tier} · Close Probability: {selectedOpp.probability}%
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right px-3 py-1.5 bg-[#1f221f] rounded-lg border border-[#383d38]">
                <div className="text-[10px] text-[#828c6f] uppercase">Deal Value</div>
                <div className="text-base font-bold text-[#d9c3a6]">
                  ${selectedOpp.amount.toLocaleString()}
                </div>
              </div>

              {selectedOpp.linkedQuoteId && (
                <Link
                  href="/quotations"
                  className="px-3.5 py-2 bg-[#2a5d34] hover:bg-[#234d2a] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#d9c3a6]" />
                  <span>Open Quote {selectedOpp.linkedQuoteId}</span>
                </Link>
              )}

              <Link
                href="/negotiations"
                className="px-3.5 py-2 bg-[#383d38] hover:bg-[#454c45] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all"
              >
                <Handshake className="w-3.5 h-3.5 text-[#d9c3a6]" />
                <span>Negotiation History</span>
              </Link>
            </div>
          </div>
        )}

        {/* Kanban Board View */}
        {viewMode === 'Kanban' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 overflow-x-auto pb-4">
            {stages.map((st) => {
              const stageOpps = opportunities.filter((o) => o.stage === st);
              const totalAmount = getStageTotal(st);

              return (
                <div
                  key={st}
                  className="bg-white rounded-xl border border-[#e1e3de] p-3 shadow-xs flex flex-col h-full min-w-[200px]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#e1e3de]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#252925]">{st}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f4f5f4] text-[#656665] font-semibold">
                        {stageOpps.length}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-[#2a5d34]">
                      ${(totalAmount / 1000).toFixed(0)}k
                    </span>
                  </div>

                  {/* Cards inside Stage */}
                  <div className="space-y-2.5 mt-3 flex-1">
                    {stageOpps.map((opp) => {
                      const isSelected = opp.id === selectedOppId;
                      return (
                        <div
                          key={opp.id}
                          onClick={() => setSelectedOppId(opp.id)}
                          className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#2a5d34] bg-[#eef6f0] ring-1 ring-[#2a5d34]'
                              : 'border-[#e1e3de] bg-white hover:border-[#828c6f]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#828c6f]">
                            <span className="font-bold text-[#252925]">{opp.id}</span>
                            <span className="font-semibold">{opp.probability}% win</span>
                          </div>

                          <div className="font-bold text-[#252925] mt-1 line-clamp-1">
                            {opp.customerName}
                          </div>

                          <div className="text-[11px] text-[#656665] mt-0.5 line-clamp-1">
                            {opp.title}
                          </div>

                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#f4f5f4]">
                            <span className="text-sm font-extrabold text-[#2a5d34]">
                              ${opp.amount.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-[#828c6f] font-medium">
                              {opp.assignedRep.split(' ')[0]}
                            </span>
                          </div>

                          {/* Quick stage advance */}
                          <div className="mt-2.5 pt-1.5 flex items-center justify-between border-t border-[#f4f5f4] text-[10px]">
                            <select
                              value={opp.stage}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handleStageMove(opp.id, e.target.value as OpportunityStage)}
                              className="bg-[#f4f5f4] text-[10px] font-semibold text-[#252925] px-1.5 py-0.5 rounded border border-[#e1e3de] cursor-pointer"
                            >
                              {stages.map((s) => (
                                <option key={s} value={s}>
                                  → {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}

                    {stageOpps.length === 0 && (
                      <div className="py-8 text-center text-xs text-[#828c6f] border border-dashed border-[#e1e3de] rounded-lg">
                        No deals in {st}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                    <th className="py-3 px-4">Opportunity ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Value</th>
                    <th className="py-3 px-4">Close Probability</th>
                    <th className="py-3 px-4">Assigned Rep</th>
                    <th className="py-3 px-4">Linked Quote</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f5f4]">
                  {opportunities.map((opp) => (
                    <tr
                      key={opp.id}
                      onClick={() => setSelectedOppId(opp.id)}
                      className={`cursor-pointer transition-colors ${
                        opp.id === selectedOppId ? 'bg-[#eef6f0]' : 'hover:bg-[#f4f5f4]/60'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-[#252925]">{opp.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#252925]">{opp.customerName}</div>
                        <div className="text-[11px] text-[#828c6f]">{opp.title}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone="primary" size="sm">
                          {opp.stage}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#2a5d34]">
                        ${opp.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#252925]">{opp.probability}%</td>
                      <td className="py-3 px-4 text-[#252925]">{opp.assignedRep}</td>
                      <td className="py-3 px-4">
                        {opp.linkedQuoteId ? (
                          <Link
                            href="/quotations"
                            className="font-semibold text-[#2a5d34] hover:underline"
                          >
                            {opp.linkedQuoteId}
                          </Link>
                        ) : (
                          <span className="text-[#828c6f]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOppId(opp.id);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-[#2a5d34] hover:bg-[#2a5d34]/10 rounded"
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

