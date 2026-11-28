'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import {
  createQuotationForOpportunity,
  setSelectedQuotationId,
  updateOpportunity,
  updateOpportunityStage,
} from '@/lib/storage';
import { isQuotationActiveForOpportunity } from '@/lib/quotations';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Calendar, Search, FileSpreadsheet } from 'lucide-react';
import { OpportunityStage } from '@/types';

export default function OpportunitiesPage() {
  const router = useRouter();
  const { opportunities, quotations, auth } = useRmoData();
  const { toast } = useToast();

  const [selectedOppId, setSelectedOppId] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('rmo_selected_opp_id');
      if (stored) {
        sessionStorage.removeItem('rmo_selected_opp_id');
        return stored;
      }
    }
    return 'OPP-001';
  });
  const [requestedStage, setRequestedStage] = useState<OpportunityStage>('Closed Won');
  const [draftDealValue, setDraftDealValue] = useState<{ oppId: string; value: string } | null>(null);
  const [draftCloseDate, setDraftCloseDate] = useState<{ oppId: string; value: string } | null>(null);
  const [lostReason, setLostReason] = useState('');
  const [viewMode, setViewMode] = useState<'Kanban' | 'List'>('Kanban');
  const [searchVal, setSearchVal] = useState('');
  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);

  const selectedOpp = opportunities.find((o) => o.id === selectedOppId) || opportunities[0];
  const activeQuoteForSelectedOpp = selectedOpp
    ? quotations.find(
        (q) => q.opportunityId === selectedOpp.id && isQuotationActiveForOpportunity(q)
      )
    : undefined;
  const currentStage: OpportunityStage = selectedOpp?.stage ?? 'Negotiation';
  const dealValue =
    draftDealValue?.oppId === selectedOppId
      ? draftDealValue.value
      : selectedOpp
      ? `$${selectedOpp.amount.toLocaleString()}`
      : '$2,400';
  const closeDate =
    draftCloseDate?.oppId === selectedOppId
      ? draftCloseDate.value
      : selectedOpp?.expectedCloseDate || 'Nov 12, 2026';

  const stages: { stage: OpportunityStage; isPrimary: boolean }[] = [
    { stage: 'New', isPrimary: false },
    { stage: 'Qualified', isPrimary: false },
    { stage: 'Proposal', isPrimary: false },
    { stage: 'Negotiation', isPrimary: true },
    { stage: 'Closed Won', isPrimary: false },
    { stage: 'Closed Lost', isPrimary: false },
  ];

  const handleMoveStage = (oppId: string, targetStage: OpportunityStage) => {
    updateOpportunityStage(oppId, targetStage, auth?.name || 'REP-001');
    toast('Stage Moved', {
      message: `${oppId} moved to ${targetStage} stage.`,
      type: 'success',
    });
  };

  const handleDropOnColumn = (targetStage: OpportunityStage) => {
    if (draggedOppId) {
      handleMoveStage(draggedOppId, targetStage);
      setDraggedOppId(null);
    }
  };

  const handleUpdateStage = () => {
    if (requestedStage === 'Closed Lost' && !lostReason.trim()) {
      toast('Reason Required', {
        message: 'A closed-lost reason is mandatory to move to Closed Lost.',
        type: 'error',
      });
      return;
    }

    updateOpportunity(
      selectedOppId,
      {
        stage: requestedStage,
        notes: requestedStage === 'Closed Lost' ? `Lost Reason: ${lostReason}` : selectedOpp?.notes,
      },
      auth?.name || 'REP-001'
    );

    toast('Stage Updated', {
      message: `${selectedOppId} moved to ${requestedStage} by ${auth?.name || 'REP-001'}`,
      type: 'success',
    });
  };

  const handleSaveDetails = () => {
    const numericValue = parseFloat(dealValue.replace(/[$,]/g, '')) || 2400;
    updateOpportunity(selectedOppId, {
      amount: numericValue,
      expectedCloseDate: closeDate,
      stage: currentStage,
    });
    setDraftDealValue(null);
    setDraftCloseDate(null);
    toast('Opportunity Saved', {
      message: `${selectedOppId} details persisted to state.`,
      type: 'success',
    });
  };

  const filteredOpportunities = opportunities.filter((opp) => {
    if (!searchVal.trim()) return true;
    const q = searchVal.toLowerCase();
    return (
      opp.id.toLowerCase().includes(q) ||
      opp.title.toLowerCase().includes(q) ||
      opp.customerName.toLowerCase().includes(q) ||
      opp.assignedRep.toLowerCase().includes(q)
    );
  });

  const formatOppDate = (d: string) => {
    const map: Record<string, string> = {
      '2026-11-18': 'Nov 18, 2026',
      '2026-11-24': 'Nov 24, 2026',
      '2026-12-02': 'Dec 02, 2026',
      '2026-11-12': 'Nov 12, 2026',
      '2026-10-24': 'Oct 24, 2026',
      '2026-10-25': 'Oct 25, 2026',
      '2026-11-20': 'Nov 20, 2026',
      '2026-11-30': 'Nov 30, 2026',
      '2026-12-10': 'Dec 10, 2026',
      '2026-12-22': 'Dec 22, 2026',
      '2026-11-25': 'Nov 25, 2026',
      '2026-10-28': 'Oct 28, 2026',
    };
    return map[d] || d;
  };

  const getRepId = (repName: string) => {
    if (repName === 'Alex Morgan') return 'REP-001';
    if (repName === 'Jordan Lee') return 'REP-002';
    if (repName === 'Sam Reyes') return 'REP-003';
    return 'REP-001';
  };

  const stageHistoryEntries =
    selectedOpp?.stageHistory && selectedOpp.stageHistory.length > 0
      ? selectedOpp.stageHistory
      : [
          {
            stage: currentStage,
            date: '30 Oct 2026 · 09:00',
            actor: getRepId(selectedOpp?.assignedRep || 'Alex Morgan'),
          },
          {
            stage: 'New',
            date: '26 Oct 2026 · 08:30',
            actor: getRepId(selectedOpp?.assignedRep || 'Alex Morgan'),
          },
        ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Opportunities" searchPlaceholder="Search records..." />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        <PageFlowBar />

        {/* Title & View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
            Opportunities
          </h1>

          <div className="flex items-center bg-[#f4f5f4] rounded-[6px] p-0.5 border border-[#d1d6cd] self-start sm:self-auto">
            <button
              onClick={() => setViewMode('Kanban')}
              className={`px-3 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
                viewMode === 'Kanban'
                  ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                  : 'text-[#656665] hover:text-[#252925]'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('List')}
              className={`px-3 py-1 rounded-[4px] text-[13px] font-medium transition-colors cursor-pointer ${
                viewMode === 'List'
                  ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                  : 'text-[#656665] hover:text-[#252925]'
              }`}
            >
              List
            </button>
          </div>
        </div>

        {/* View Mode: Kanban vs List */}
        {viewMode === 'Kanban' ? (
          /* Kanban Board (6 columns) with Drag and Drop - Horizontally scrollable on mobile */
          <div className="overflow-x-auto pb-4 -mx-3 sm:mx-0 px-3 sm:px-0">
            <div className="flex lg:grid lg:grid-cols-6 gap-3.5 min-w-[1100px] lg:min-w-0 items-start">
              {stages.map(({ stage, isPrimary }) => {
                const oppsInStage = opportunities.filter((o) => o.stage === stage);

                return (
                  <div
                    key={stage}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnColumn(stage)}
                    className="w-[260px] lg:w-auto shrink-0 lg:shrink bg-[#e1e3de]/40 rounded-[8px] border border-[#d1d6cd] overflow-hidden flex flex-col min-h-[250px] transition-colors hover:bg-[#e1e3de]/60"
                  >
                  {/* Column Header */}
                  <div
                    className={`h-[36px] px-3 flex items-center justify-between text-[13px] font-medium select-none ${
                      isPrimary ? 'bg-[#2a5d34] text-white' : 'bg-[#828c6f] text-[#252925]'
                    }`}
                  >
                    <span>{stage}</span>
                    <span className="text-[12px] font-medium">
                      {oppsInStage.length}
                    </span>
                  </div>

                  {/* Cards in Column */}
                  <div className="p-2 flex-1 space-y-2">
                    {oppsInStage.map((opp) => {
                      const isSelected = opp.id === selectedOppId;
                      const isHighlightGold = isSelected && stage === 'Negotiation';
                      const formattedDate = formatOppDate(opp.expectedCloseDate);

                      const dateText =
                        stage === 'Closed Won' || stage === 'Closed Lost'
                          ? `Closed: ${formattedDate}`
                          : `Expected Close Date:\n${formattedDate}`;

                      return (
                        <div
                          key={opp.id}
                          draggable
                          onDragStart={() => setDraggedOppId(opp.id)}
                          onClick={() => setSelectedOppId(opp.id)}
                          className={`w-full rounded-[8px] p-2.5 cursor-grab active:cursor-grabbing transition-all border shadow-none hover:shadow-sm ${
                            isHighlightGold
                              ? 'bg-[#d0b694] border-[#2a5d34] text-[#252925]'
                              : isSelected
                              ? 'bg-white border-[#2a5d34] ring-1 ring-[#2a5d34] text-[#252925]'
                              : 'bg-white border-[#d1d6cd] text-[#252925] hover:border-[#828c6f]'
                          }`}
                        >
                          <div className="text-[13px] font-bold text-[#252925] mb-1.5">
                            {opp.id}
                          </div>

                          <div className="text-[12px] space-y-1 text-[#252925]">
                            <div>
                              Deal Value: ${opp.amount.toLocaleString()}
                            </div>
                            <div className="text-[11px] whitespace-pre-line leading-snug text-[#252925]">
                              {dateText}
                            </div>
                            <div className="pt-1 text-[11px] text-[#656665]">
                              {opp.assignedRep} · {getRepId(opp.assignedRep)}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {oppsInStage.length === 0 && (
                      <div className="h-28 flex items-center justify-center text-[12px] text-[#656665] italic border-2 border-dashed border-[#d1d6cd]/60 rounded-[6px]">
                        Drop card here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        ) : (
          /* List View */
          <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="relative w-full max-w-xs">
                <Search className="w-4 h-4 text-[#252925] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  placeholder="Search opportunities..."
                  className="w-full h-[36px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] pl-9 pr-3 text-[13px] outline-none focus:border-[#2a5d34]"
                />
              </div>
              <span className="text-[12px] text-[#656665] hidden sm:inline">
                {filteredOpportunities.length} opportunities found
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-[13px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                    <th className="px-4 font-medium">ID</th>
                    <th className="px-4 font-medium">Customer</th>
                    <th className="px-4 font-medium">Tier</th>
                    <th className="px-4 font-medium">Stage</th>
                    <th className="px-4 font-medium">Amount</th>
                    <th className="px-4 font-medium">Rep</th>
                    <th className="px-4 font-medium">Close Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  {filteredOpportunities.map((opp) => (
                    <tr
                      key={opp.id}
                      onClick={() => {
                        setSelectedOppId(opp.id);
                        setViewMode('Kanban');
                      }}
                      className={`h-[40px] cursor-pointer hover:bg-[#f4f5f4] transition-colors ${
                        selectedOppId === opp.id ? 'bg-[#e5ede1]/60 font-semibold' : ''
                      }`}
                    >
                      <td className="px-4 font-medium">{opp.id}</td>
                      <td className="px-4">{opp.customerName}</td>
                      <td className="px-4">{opp.tier}</td>
                      <td className="px-4 font-medium text-[#2a5d34]">{opp.stage}</td>
                      <td className="px-4 font-bold">${opp.amount.toLocaleString()}</td>
                      <td className="px-4">{opp.assignedRep}</td>
                      <td className="px-4 text-[#656665]">{opp.expectedCloseDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Opportunity Details Panel */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-[18px] font-bold text-[#252925]">
              Opportunity Details — {selectedOpp?.id || selectedOppId}
            </h2>
            {selectedOpp && (
              <div className="flex flex-wrap items-center gap-2">
                {activeQuoteForSelectedOpp ? (
                  <button
                    type="button"
                    data-testid="opportunity-open-quotation-btn"
                    onClick={() => {
                      setSelectedQuotationId(activeQuoteForSelectedOpp.id);
                      router.push(`/quotations?quotationId=${activeQuoteForSelectedOpp.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-[#e5ede1] border border-[#2a5d34] text-[#2a5d34] hover:bg-[#d5e5ce] text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Open Quotation ({activeQuoteForSelectedOpp.id})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="opportunity-create-quotation-btn"
                    onClick={() => {
                      const result = createQuotationForOpportunity(
                        selectedOpp.id,
                        auth?.name || 'Alex Morgan'
                      );
                      if (!result) return;
                      toast(
                        result.created ? 'Quotation Created' : 'Existing Quotation Opened',
                        {
                          message: `${result.quotation.id} linked to ${selectedOpp.id} (${selectedOpp.customerName}).`,
                          type: 'success',
                        }
                      );
                      router.push(`/quotations?quotationId=${result.quotation.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-[#2a5d34] hover:bg-[#224b2a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Create Quotation</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Form row 1: 4 fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[13px] font-medium text-[#252925]">
                  Linked Lead
                </label>
                {selectedOpp?.linkedLeadId && (
                  <Link
                    href="/leads"
                    onClick={() => {
                      if (typeof window !== 'undefined' && selectedOpp.linkedLeadId) {
                        sessionStorage.setItem('rmo_selected_lead_id', selectedOpp.linkedLeadId);
                      }
                    }}
                    className="text-[11px] font-medium text-[#2a5d34] hover:underline"
                  >
                    View {selectedOpp.linkedLeadId} →
                  </Link>
                )}
              </div>
              <input
                type="text"
                disabled
                value={
                  selectedOpp?.linkedLeadId
                    ? `${selectedOpp.linkedLeadId} · ${selectedOpp.customerName}`
                    : 'Direct Opportunity · No linked lead'
                }
                className="w-full h-[38px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Deal Value
              </label>
              <input
                type="text"
                value={dealValue}
                onChange={(e) => setDraftDealValue({ oppId: selectedOppId, value: e.target.value })}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Expected Close Date
              </label>
              <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925]">
                <input
                  type="text"
                  value={closeDate}
                  onChange={(e) => setDraftCloseDate({ oppId: selectedOppId, value: e.target.value })}
                  className="w-full outline-none bg-transparent"
                />
                <Calendar className="w-4 h-4 text-[#252925] shrink-0" />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Current Stage
              </label>
              <input
                type="text"
                disabled
                value={currentStage}
                className="w-full h-[38px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] font-semibold outline-none"
              />
            </div>
          </div>

          {/* Form row 2: Requested Stage & Reason */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="col-span-12 sm:col-span-4 lg:col-span-3">
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Requested Stage
              </label>
              <div className="relative">
                <select
                  value={requestedStage}
                  onChange={(e) => setRequestedStage(e.target.value as OpportunityStage)}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                >
                  <option value="New">New</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Proposal">Proposal</option>
                  <option value="Negotiation">Negotiation</option>
                  <option value="Closed Won">Closed Won</option>
                  <option value="Closed Lost">Closed Lost</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="col-span-12 sm:col-span-3 lg:col-span-2">
              <button
                type="button"
                onClick={handleUpdateStage}
                className="w-full h-[38px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Update Stage
              </button>
            </div>

            <div className="col-span-12 sm:col-span-5 lg:col-span-7">
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Closed Lost reason (required when selected)
              </label>
              <input
                type="text"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Enter reason"
                disabled={requestedStage !== 'Closed Lost'}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665] disabled:bg-[#f4f5f4]"
              />
            </div>
          </div>

          {/* Stage history */}
          <div className="space-y-2 pt-1">
            <h3 className="text-[14px] font-bold text-[#252925]">
              Stage history
            </h3>
            <div className="space-y-1.5 text-[13px]">
              {stageHistoryEntries.map((entry, idx) => (
                <div
                  key={`${entry.stage}-${idx}`}
                  className="h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 flex items-center justify-between text-[#252925]"
                >
                  <span>{entry.stage}</span>
                  <span className="text-[#656665] text-[12px]">
                    {entry.date} · {entry.actor}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Button Bar */}
          <div className="pt-2 flex items-center gap-3">
            <button
              onClick={handleSaveDetails}
              className="px-4 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer shadow-sm"
            >
              Save details
            </button>
            <span className="text-[12px] text-[#656665]">
              Valid currency, close date and stage required · Changes record user ID and time.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
