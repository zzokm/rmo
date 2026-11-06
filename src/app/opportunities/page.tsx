'use client';

import React, { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { updateOpportunity } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Calendar } from 'lucide-react';

export default function OpportunitiesPage() {
  const { opportunities, auth } = useRmoData();
  const { toast } = useToast();

  const [selectedOppId, setSelectedOppId] = useState('OPP-001');
  const [requestedStage, setRequestedStage] = useState('Closed Won');
  const [dealValue, setDealValue] = useState('$2,400');
  const [closeDate, setCloseDate] = useState('Nov 12, 2026');
  const [currentStage, setCurrentStage] = useState('Negotiation');
  const [lostReason, setLostReason] = useState('');
  const [viewMode, setViewMode] = useState<'Kanban' | 'List'>('Kanban');

  const selectedOpp = opportunities.find((o) => o.id === selectedOppId) || opportunities[0];

  const handleUpdateStage = () => {
    setCurrentStage(requestedStage);
    updateOpportunity(selectedOppId, {
      stage: requestedStage as any,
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
      stage: currentStage as any,
    });
    toast('Opportunity Saved', {
      message: `${selectedOppId} details persisted to state.`,
      type: 'success',
    });
  };

  const columns = [
    {
      title: 'New',
      count: 1,
      isPrimary: false,
      opp: {
        id: 'OPP-002',
        value: '$1,850',
        dateLabel: 'Expected Close Date:\nNov 18, 2026',
        owner: 'Jordan Lee · REP-002',
      },
    },
    {
      title: 'Qualified',
      count: 1,
      isPrimary: false,
      opp: {
        id: 'OPP-003',
        value: '$3,120',
        dateLabel: 'Expected Close Date:\nNov 24, 2026',
        owner: 'Alex Morgan ·REP-001',
      },
    },
    {
      title: 'Proposal',
      count: 1,
      isPrimary: false,
      opp: {
        id: 'OPP-004',
        value: '$5,900',
        dateLabel: 'Expected Close Date:\nDec 02, 2026',
        owner: 'Jordan Lee · REP-002',
      },
    },
    {
      title: 'Negotiation',
      count: 1,
      isPrimary: true,
      opp: {
        id: 'OPP-001',
        value: '$2,400',
        dateLabel: 'Expected Close Date:\nNov 12, 2026',
        owner: 'Alex Morgan ·REP-001',
      },
    },
    {
      title: 'Closed Won',
      count: 1,
      isPrimary: false,
      opp: {
        id: 'OPP-005',
        value: '$1,200',
        dateLabel: 'Closed: Oct 24, 2026',
        owner: 'Sam Reyes · REP-003',
      },
    },
    {
      title: 'Closed Lost',
      count: 1,
      isPrimary: false,
      opp: {
        id: 'OPP-006',
        value: '$980',
        dateLabel: 'Closed: Oct 25, 2026',
        owner: 'Alex Morgan ·REP-001',
      },
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Opportunities" searchPlaceholder="Search records..." />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-4">
        {/* Title & View Toggle */}
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-[28px] font-bold text-[#2a5d34] leading-tight">
            Opportunities
          </h1>

          <div className="flex items-center bg-[#f4f5f4] rounded-[6px] p-0.5 border border-[#d1d6cd]">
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

        {/* Kanban Board (6 columns) */}
        <div className="grid grid-cols-6 gap-3.5 w-full">
          {columns.map((col) => {
            const isSelected = col.opp.id === selectedOppId;

            return (
              <div
                key={col.title}
                className="bg-[#e1e3de]/40 rounded-[8px] border border-[#d1d6cd] overflow-hidden flex flex-col"
              >
                {/* Column Header */}
                <div
                  className={`h-[36px] px-3 flex items-center justify-between text-[13px] font-medium text-white ${
                    col.isPrimary ? 'bg-[#2a5d34]' : 'bg-[#828c6f]'
                  }`}
                >
                  <span>{col.title}</span>
                  <span className="text-[12px] opacity-90">{col.count}</span>
                </div>

                {/* Card container */}
                <div className="p-2.5 flex-1 min-h-[170px]">
                  <div
                    onClick={() => setSelectedOppId(col.opp.id)}
                    className={`w-full rounded-[8px] p-3 cursor-pointer transition-all border ${
                      col.opp.id === 'OPP-001'
                        ? 'bg-[#d0b694] border-[#2a5d34] text-[#252925]'
                        : 'bg-white border-[#d1d6cd] text-[#252925] hover:border-[#828c6f]'
                    }`}
                  >
                    <div className="text-[14px] font-bold text-[#252925] mb-2">
                      {col.opp.id}
                    </div>
                    <div className="text-[12px] space-y-1 text-[#252925]">
                      <div>Deal Value: {col.opp.value}</div>
                      <div className="whitespace-pre-line leading-tight">
                        {col.opp.dateLabel}
                      </div>
                      <div className="pt-2 text-[11px] text-[#252925] font-medium">
                        {col.opp.owner}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Opportunity Details Panel */}
        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-4">
          <h2 className="text-[18px] font-bold text-[#252925]">
            Opportunity Details — {selectedOppId}
          </h2>

          {/* Form row 1: 4 fields */}
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Linked Lead
              </label>
              <input
                type="text"
                disabled
                value="LEAD-001 · Maya Chen"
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
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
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
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
              />
            </div>
          </div>

          {/* Form row 2: Requested Stage & Reason */}
          <div className="grid grid-cols-12 gap-4 items-end">
            <div className="col-span-3">
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Requested Stage
              </label>
              <div className="relative">
                <select
                  value={requestedStage}
                  onChange={(e) => setRequestedStage(e.target.value)}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer"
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

            <div className="col-span-2">
              <button
                type="button"
                onClick={handleUpdateStage}
                className="w-full h-[38px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Update Stage
              </button>
            </div>

            <div className="col-span-7">
              <label className="block text-[13px] font-medium text-[#252925] mb-1">
                Closed Lost reason (required when selected)
              </label>
              <input
                type="text"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Enter reason"
                className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665]"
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
              className="px-4 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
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
