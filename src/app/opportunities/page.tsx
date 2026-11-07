'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { updateOpportunity, updateOpportunityStage } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Calendar, Search, ArrowRight, ArrowLeft, GripVertical, CheckCircle2 } from 'lucide-react';
import { OpportunityStage, Opportunity } from '@/types';

export default function OpportunitiesPage() {
  const { opportunities, auth } = useRmoData();
  const { toast } = useToast();

  const [selectedOppId, setSelectedOppId] = useState('OPP-001');
  const [requestedStage, setRequestedStage] = useState<OpportunityStage>('Closed Won');
  const [dealValue, setDealValue] = useState('$2,400');
  const [closeDate, setCloseDate] = useState('Nov 12, 2026');
  const [currentStage, setCurrentStage] = useState<OpportunityStage>('Negotiation');
  const [lostReason, setLostReason] = useState('');
  const [viewMode, setViewMode] = useState<'Kanban' | 'List'>('Kanban');
  const [searchVal, setSearchVal] = useState('');
  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);

  const selectedOpp = opportunities.find((o) => o.id === selectedOppId) || opportunities[0];

  useEffect(() => {
    if (selectedOpp) {
      setCurrentStage(selectedOpp.stage);
      setDealValue(`$${selectedOpp.amount.toLocaleString()}`);
      setCloseDate(selectedOpp.expectedCloseDate || 'Nov 12, 2026');
    }
  }, [selectedOppId, selectedOpp]);

  const stages: { stage: OpportunityStage; isPrimary: boolean }[] = [
    { stage: 'New', isPrimary: false },
    { stage: 'Qualified', isPrimary: false },
    { stage: 'Proposal', isPrimary: false },
    { stage: 'Negotiation', isPrimary: true },
    { stage: 'Closed Won', isPrimary: false },
    { stage: 'Closed Lost', isPrimary: false },
  ];

  const stageOrder: OpportunityStage[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'];

  const handleMoveStage = (oppId: string, targetStage: OpportunityStage) => {
    updateOpportunityStage(oppId, targetStage);
    if (oppId === selectedOppId) {
      setCurrentStage(targetStage);
    }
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

    setCurrentStage(requestedStage);
    updateOpportunity(selectedOppId, {
      stage: requestedStage,
      notes: requestedStage === 'Closed Lost' ? `Lost Reason: ${lostReason}` : selectedOpp?.notes,
    });

    toast('Stage Updated', {
      message: `${selectedOppId} moved to ${requestedStage} by ${auth?.name || 'REP-001'}`,
      type: 'success',
    });
  };

  const handleSaveDetails = () => {
    const numericValue = parseFloat(dealValue.replace('$', '').replace(',', '')) || 2400;
    updateOpportunity(selectedOppId, {
      amount: numericValue,
      expectedCloseDate: closeDate,
      stage: currentStage,
    });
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

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Opportunities" searchPlaceholder="Search opportunities by ID, customer or value…" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        {/* Title & View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Opportunities
            </h1>
            <p className="text-[12px] text-[#656665] mt-0.5">
              Drag cards freely between stages or use quick-transition controls.
            </p>
          </div>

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
                    className={`h-[36px] px-3 flex items-center justify-between text-[13px] font-medium text-white select-none ${
                      isPrimary ? 'bg-[#2a5d34]' : 'bg-[#828c6f]'
                    }`}
                  >
                    <span>{stage}</span>
                    <span className="text-[12px] opacity-90 font-bold bg-black/20 px-1.5 py-0.5 rounded">
                      {oppsInStage.length}
                    </span>
                  </div>

                  {/* Cards in Column */}
                  <div className="p-2 flex-1 space-y-2">
                    {oppsInStage.map((opp) => {
                      const isSelected = opp.id === selectedOppId;
                      const isHighlightGold = opp.id === 'OPP-001' || (isSelected && stage === 'Negotiation');

                      const currentIdx = stageOrder.indexOf(opp.stage);
                      const prevStage = currentIdx > 0 ? stageOrder[currentIdx - 1] : null;
                      const nextStage = currentIdx < stageOrder.length - 1 ? stageOrder[currentIdx + 1] : null;

                      const dateText =
                        stage === 'Closed Won' || stage === 'Closed Lost'
                          ? `Closed: ${opp.expectedCloseDate}`
                          : `Expected Close Date:\n${opp.expectedCloseDate}`;

                      return (
                        <div
                          key={opp.id}
                          draggable
                          onDragStart={() => setDraggedOppId(opp.id)}
                          onClick={() => setSelectedOppId(opp.id)}
                          className={`w-full rounded-[8px] p-2.5 cursor-grab active:cursor-grabbing transition-all border shadow-xs hover:shadow-md ${
                            isHighlightGold
                              ? 'bg-[#d0b694] border-[#2a5d34] text-[#252925]'
                              : isSelected
                              ? 'bg-white border-[#2a5d34] ring-2 ring-[#2a5d34]/20 text-[#252925]'
                              : 'bg-white border-[#d1d6cd] text-[#252925] hover:border-[#828c6f]'
                          }`}
                        >
                          <div className="text-[13px] font-bold text-[#252925] mb-1.5 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <GripVertical className="w-3.5 h-3.5 text-[#656665] opacity-50" />
                              {opp.id}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-semibold text-[#2a5d34] bg-white/80 px-1.5 py-0.2 rounded">
                                Active
                              </span>
                            )}
                          </div>

                          <div className="text-[12px] space-y-0.5 text-[#252925]">
                            <div className="font-semibold text-[#2a5d34]">
                              ${opp.amount.toLocaleString()}
                            </div>
                            <div className="text-[11px] text-[#656665] line-clamp-1">
                              {opp.customerName}
                            </div>
                            <div className="text-[11px] whitespace-pre-line leading-tight text-[#252925]">
                              {dateText}
                            </div>
                            <div className="pt-1 text-[11px] text-[#656665]">
                              {opp.assignedRep}
                            </div>
                          </div>

                          {/* Quick Stage Move Buttons */}
                          <div className="pt-2 flex items-center justify-between border-t border-[#d1d6cd]/40 mt-1.5 text-[10px]">
                            {prevStage ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveStage(opp.id, prevStage);
                                }}
                                className="px-1.5 py-0.5 bg-white/70 hover:bg-white rounded border border-[#d1d6cd] text-[#252925] flex items-center gap-0.5 cursor-pointer"
                                title={`Move back to ${prevStage}`}
                              >
                                <ArrowLeft className="w-2.5 h-2.5" />
                                <span>{prevStage.split(' ')[0]}</span>
                              </button>
                            ) : <span />}

                            {nextStage ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveStage(opp.id, nextStage);
                                }}
                                className="px-1.5 py-0.5 bg-white/70 hover:bg-white rounded border border-[#d1d6cd] text-[#252925] flex items-center gap-0.5 cursor-pointer font-medium ml-auto"
                                title={`Advance to ${nextStage}`}
                              >
                                <span>{nextStage.split(' ')[0]}</span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            ) : null}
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
          <h2 className="text-[18px] font-bold text-[#252925]">
            Opportunity Details — {selectedOppId}
          </h2>

          {/* Form row 1: 4 fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Linked Lead
              </label>
              <input
                type="text"
                disabled
                value={selectedOpp?.linkedLeadId ? `${selectedOpp.linkedLeadId} · ${selectedOpp.customerName}` : 'LEAD-001 · Maya Chen'}
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Deal Value
              </label>
              <input
                type="text"
                value={dealValue}
                onChange={(e) => setDealValue(e.target.value)}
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
                  onChange={(e) => setCloseDate(e.target.value)}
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
              <div className="h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 flex items-center justify-between text-[#252925]">
                <span>Negotiation</span>
                <span className="text-[#656665] text-[12px]">29 Oct 2026 · 09:42 · REP-001</span>
              </div>
              <div className="h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 flex items-center justify-between text-[#252925]">
                <span>Proposal</span>
                <span className="text-[#656665] text-[12px]">28 Oct 2026 · 14:18 · REP-001</span>
              </div>
              <div className="h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 flex items-center justify-between text-[#252925]">
                <span>Qualified</span>
                <span className="text-[#656665] text-[12px]">27 Oct 2026 · 11:06 · REP-001</span>
              </div>
              <div className="h-[34px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[6px] px-3 flex items-center justify-between text-[#252925]">
                <span>New</span>
                <span className="text-[#656665] text-[12px]">26 Oct 2026 · 08:30 · REP-001</span>
              </div>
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
