'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import { addLead, updateLead, updateLeadStatus, convertLeadToOpportunity } from '@/lib/storage';
import { can, canUpdateLeadStatus } from '@/lib/permissions';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Check, X } from 'lucide-react';
import { Lead, LeadStatus } from '@/types';

export default function LeadsPage() {
  const { leads, auth } = useRmoData();
  const { toast } = useToast();
  const canAssignLead = can(auth?.role, 'assign_lead');

  const [activeTab, setActiveTab] = useState('All');
  const [searchVal, setSearchVal] = useState('');
  const [selectedSource, setSelectedSource] = useState('All approved sources');
  const [selectedOwner, setSelectedOwner] = useState('All representatives');
  const [selectedLeadId, setSelectedLeadId] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('rmo_selected_lead_id');
      if (stored) {
        sessionStorage.removeItem('rmo_selected_lead_id');
        return stored;
      }
    }
    return 'LEAD-001';
  });

  // Modals state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedAssignRep, setSelectedAssignRep] = useState('Alex Morgan');
  const [assignmentNote, setAssignmentNote] = useState('Customer requirements match regional expertise.');

  // Dropdown menus
  const [openSourceMenu, setOpenSourceMenu] = useState(false);
  const [openOwnerMenu, setOpenOwnerMenu] = useState(false);

  // Status control state
  const [statusError, setStatusError] = useState<string | null>(null);
  const [pendingUnqualified, setPendingUnqualified] = useState(false);
  const [unqualifiedReason, setUnqualifiedReason] = useState('');

  // Inline Capture Form State (matching PDF Page 3)
  const [modalLeadName, setModalLeadName] = useState('Nora Patel');
  const [modalContactInfo, setModalContactInfo] = useState('nora.patel@');
  const [modalLeadSource, setModalLeadSource] = useState<Lead['source']>('Web enquiry');
  const [modalSourceRef, setModalSourceRef] = useState('WEB-2026-1030');
  const [modalInitialInterest, setModalInitialInterest] = useState('Winter team equipment');
  const [modalEstValue, setModalEstValue] = useState('$3,600');

  const sourceDropdownRef = useRef<HTMLDivElement>(null);
  const ownerDropdownRef = useRef<HTMLDivElement>(null);
  const captureFormRef = useRef<HTMLDivElement>(null);
  const leadNameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(e.target as Node)) {
        setOpenSourceMenu(false);
      }
      if (ownerDropdownRef.current && !ownerDropdownRef.current.contains(e.target as Node)) {
        setOpenOwnerMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sources = ['All approved sources', 'Web enquiry', 'Referral', 'Event', 'Partner', 'Direct'];
  const owners = ['All representatives', 'Omar Khaled', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes', 'Unassigned'];
  const reps = [
    { name: 'Omar Khaled', branch: 'Denver (HQ)', leadsCount: 1 },
    { name: 'Alex Morgan', branch: 'Denver HQ', leadsCount: 5 },
    { name: 'Jordan Lee', branch: 'Boulder Outpost', leadsCount: 4 },
    { name: 'Sam Reyes', branch: 'Aspen Hub', leadsCount: 3 },
  ];

  // Filtered Leads
  const filteredLeads = leads.filter((lead) => {
    if (activeTab !== 'All' && lead.status !== activeTab) return false;
    if (selectedSource !== 'All approved sources' && lead.source !== selectedSource) return false;
    if (selectedOwner !== 'All representatives' && lead.assignedTo !== selectedOwner) return false;
    if (searchVal.trim()) {
      const q = searchVal.toLowerCase();
      const matchId = lead.id.toLowerCase().includes(q);
      const matchName = lead.name.toLowerCase().includes(q);
      const matchEmail = lead.email.toLowerCase().includes(q);
      const matchNeed = lead.customerNeed.toLowerCase().includes(q);
      if (!matchId && !matchName && !matchEmail && !matchNeed) return false;
    }
    return true;
  });

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0];

  const isValidContact =
    (modalContactInfo.includes('@') && (modalContactInfo.split('@')[1]?.trim().length || 0) >= 3 && modalContactInfo.includes('.')) ||
    /^[+\d\s()-]{7,}$/.test(modalContactInfo.trim());

  const handleFocusNewLead = () => {
    captureFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => leadNameInputRef.current?.focus(), 250);
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidContact) {
      toast('Validation Error', {
        message: 'Enter a valid email address or phone number.',
        type: 'error',
      });
      return;
    }

    const nextId = `LEAD-${String(leads.length + 1).padStart(3, '0')}`;
    const parsedVal = parseFloat(modalEstValue.replace(/[$,]/g, ''));
    const numericVal = Number.isFinite(parsedVal) ? parsedVal : 3600;

    const newLead: Lead = {
      id: nextId,
      name: modalLeadName,
      email: modalContactInfo,
      source: modalLeadSource || 'Web enquiry',
      sourceRef: modalSourceRef,
      assignedTo: 'Unassigned',
      assignedStatus: 'Active',
      customerNeed: modalInitialInterest,
      estimatedValue: numericVal,
      capturedAt: 'Just now (auto)',
      status: 'New',
      timeline: [
        {
          date: 'Just now',
          action: `Captured → New · ${auth?.role === 'Sales Representative' ? 'REP-001' : 'SYSTEM'}`,
          actor: auth?.name || 'SYSTEM',
        },
      ],
    };

    addLead(newLead);
    setSelectedLeadId(nextId);

    toast('Lead Created', {
      message: `${nextId} (${modalLeadName}) recorded successfully as New.`,
      type: 'success',
    });
  };

  const handleConfirmReassign = () => {
    if (!selectedLead) return;
    const now = new Date();
    const timeStr = `${now.getDate()} Oct ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedTimeline = [
      ...(selectedLead.timeline || []),
      {
        date: timeStr,
        action: `Assigned to ${selectedAssignRep} · ${auth?.name || 'MGR-001'} (${assignmentNote})`,
        actor: auth?.name || 'MGR-001',
      },
    ];

    updateLead(selectedLead.id, {
      assignedTo: selectedAssignRep,
      status: selectedLead.status === 'New' ? 'Assigned' : selectedLead.status,
      timeline: updatedTimeline,
    });

    setIsAssignModalOpen(false);
    toast('Lead Assigned', {
      message: `${selectedLead.id} assigned to ${selectedAssignRep}. Workload updated.`,
      type: 'success',
    });
  };

  const selectLead = (leadId: string) => {
    setSelectedLeadId(leadId);
    setStatusError(null);
    setPendingUnqualified(false);
    setUnqualifiedReason('');
  };

  const getQualificationMissingFields = (lead: Lead): string[] => {
    const missing: string[] = [];
    if (!lead.customerNeed?.trim()) missing.push('customer need');
    if (!(lead.estimatedValue > 0)) missing.push('estimated value (> $0)');
    const hasEmail = Boolean(lead.email?.includes('@') && lead.email?.includes('.'));
    const hasPhone = Boolean(lead.phone && /^[+\d\s()-]{7,}$/.test(lead.phone.trim()));
    if (!hasEmail && !hasPhone) missing.push('valid contact (email or phone)');
    return missing;
  };

  const handleConvertToOpportunity = () => {
    if (!selectedLead || selectedLead.status === 'Converted' || selectedLead.status === 'Unqualified') return;
    const missing = getQualificationMissingFields(selectedLead);
    if (missing.length > 0) {
      const msg = `Cannot qualify: missing ${missing.join(', ')}.`;
      setStatusError(msg);
      toast('Qualification Blocked', {
        message: msg,
        type: 'error',
      });
      return;
    }

    setStatusError(null);
    const res = convertLeadToOpportunity(selectedLead.id, auth?.name || 'REP-001');
    if (!res) return;

    toast('Lead Converted to Opportunity', {
      message: `${selectedLead.id} qualified & converted → ${res.opportunity.id} (stage: New).`,
      type: 'success',
    });
  };

  const handleStatusSelectChange = (nextValue: string) => {
    if (!selectedLead || selectedLead.status === 'Converted') return;
    setStatusError(null);

    if (nextValue === 'Unqualified') {
      setPendingUnqualified(true);
      setUnqualifiedReason('');
      return;
    }

    setPendingUnqualified(false);
    setUnqualifiedReason('');

    if (nextValue === 'Qualified') {
      handleConvertToOpportunity();
      return;
    }

    if (nextValue === selectedLead.status) return;
    const updated = updateLeadStatus(
      selectedLead.id,
      nextValue as LeadStatus,
      auth?.name || 'REP-001'
    );
    if (updated) {
      toast('Status Updated', {
        message: `${selectedLead.id} status changed to ${nextValue}.`,
        type: 'success',
      });
    }
  };

  const handleConfirmUnqualified = () => {
    if (!selectedLead || selectedLead.status === 'Converted') return;
    const trimmed = unqualifiedReason.trim();
    if (!trimmed) {
      const msg = 'A short reason is required when marking a lead Unqualified.';
      setStatusError(msg);
      toast('Reason Required', {
        message: msg,
        type: 'error',
      });
      return;
    }

    setStatusError(null);
    const updated = updateLeadStatus(
      selectedLead.id,
      'Unqualified',
      auth?.name || 'REP-001',
      trimmed
    );
    if (updated) {
      setPendingUnqualified(false);
      setUnqualifiedReason('');
      toast('Lead Marked Unqualified', {
        message: `${selectedLead.id} marked Unqualified and logged.`,
        type: 'success',
      });
    }
  };

  const canEditSelectedStatus = Boolean(
    selectedLead &&
      selectedLead.status !== 'Converted' &&
      canUpdateLeadStatus(auth, selectedLead.assignedTo)
  );

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Leads" searchPlaceholder="Search records..." />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title & Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
            Leads
          </h1>

          <button
            type="button"
            onClick={handleFocusNewLead}
            className="px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer sm:self-auto self-start"
          >
            + New Lead
          </button>
        </div>

        {/* Tab Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[13px] font-medium text-[#252925] scrollbar-none">
          {['All', 'New', 'Assigned', 'Contacted', 'Qualified', 'Converted', 'Unqualified'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer shrink-0 ${
                activeTab === tab
                  ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                  : 'hover:bg-[#e8eae5] text-[#252925]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Filter inputs row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Lead Search
            </label>
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search leads by name, email, or need"
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665] focus:border-[#2a5d34]"
            />
          </div>

          <div ref={sourceDropdownRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Source
            </label>
            <button
              type="button"
              onClick={() => setOpenSourceMenu(!openSourceMenu)}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span>{selectedSource}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </button>
            {openSourceMenu && (
              <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {sources.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSelectedSource(s);
                      setOpenSourceMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      selectedSource === s ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{s}</span>
                    {selectedSource === s && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={ownerDropdownRef} className="relative">
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Owner
            </label>
            <button
              type="button"
              onClick={() => setOpenOwnerMenu(!openOwnerMenu)}
              className="w-full h-[38px] bg-white border border-[#d1d6cd] hover:border-[#2a5d34] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left transition-colors"
            >
              <span>{selectedOwner}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </button>
            {openOwnerMenu && (
              <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                {owners.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => {
                      setSelectedOwner(o);
                      setOpenOwnerMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                      selectedOwner === o ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                    }`}
                  >
                    <span>{o}</span>
                    {selectedOwner === o && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Content Grid: 8 cols left, 4 cols right on desktop; stacked on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start min-w-0">
          {/* Left Column: Lead records Table + Inline Capture a new lead */}
          <div className="col-span-1 lg:col-span-8 space-y-4 min-w-0 w-full">
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden shadow-none min-w-0">
              <div className="px-4 py-3 border-b border-[#d1d6cd]">
                <h3 className="text-[14px] font-normal text-[#252925]">
                  Lead records
                </h3>
              </div>

              <div className="max-h-[245px] overflow-y-auto overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                      <th className="px-4 font-medium">ID</th>
                      <th className="px-4 font-medium">Source</th>
                      <th className="px-4 font-medium">Status</th>
                      <th className="px-4 font-medium">Owner</th>
                      <th className="px-4 font-medium">Last Activity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                    {filteredLeads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;
                      const lastActivityStr = lead.capturedAt
                        .replace(' (auto)', '')
                        .replace('26 Oct 2026, 08:30', '28 Oct 2026, 09:42');

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => selectLead(lead.id)}
                          className={`h-[46px] cursor-pointer hover:bg-[#f4f5f4] transition-colors ${
                            isSelected ? 'bg-[#f4f5f4]/70 font-medium' : ''
                          }`}
                        >
                          <td className="px-4 font-normal text-[#252925]">{lead.id}</td>
                          <td className="px-4 text-[#252925]">{lead.source}</td>
                          <td className={`px-4 ${
                            lead.status === 'Converted'
                              ? 'text-[#2a5d34]'
                              : lead.status === 'Unqualified'
                              ? 'text-[#a12f2f]'
                              : 'text-[#252925]'
                          }`}>
                            {lead.status}
                          </td>
                          <td className="px-4 text-[#252925]">{lead.assignedTo}</td>
                          <td className="px-4 text-[#252925]">{lastActivityStr}</td>
                        </tr>
                      );
                    })}
                    {filteredLeads.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center text-[#656665]">
                          <div className="flex flex-col items-center justify-center gap-1.5">
                            <p className="text-[13px] font-medium text-[#252925]">No leads match your current filters</p>
                            <p className="text-[12px] text-[#656665]">Try adjusting your search query, status tab, or representative filter.</p>
                            {(activeTab !== 'All' || searchVal || selectedSource !== 'All approved sources' || selectedOwner !== 'All representatives') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('All');
                                  setSearchVal('');
                                  setSelectedSource('All approved sources');
                                  setSelectedOwner('All representatives');
                                }}
                                className="mt-2 px-3 py-1.5 text-xs font-semibold text-[#2a5d34] bg-[#e5ede1] hover:bg-[#d8e5d3] rounded-md transition-colors cursor-pointer"
                              >
                                Clear filters
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Inline Capture a new lead Card (matching PDF Page 3) */}
            <div ref={captureFormRef} className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0">
              <h3 className="text-[18px] font-bold text-[#252925]">
                Capture a new lead
              </h3>

              <form onSubmit={handleCreateLead} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Lead Name *
                    </label>
                    <input
                      ref={leadNameInputRef}
                      type="text"
                      value={modalLeadName}
                      onChange={(e) => setModalLeadName(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Contact Information *
                    </label>
                    <input
                      type="text"
                      value={modalContactInfo}
                      onChange={(e) => setModalContactInfo(e.target.value)}
                      className={`w-full h-[38px] bg-white rounded-[8px] px-3 text-[13px] text-[#252925] outline-none border transition-colors ${
                        !isValidContact ? 'border-[#a12f2f]' : 'border-[#d1d6cd] focus:border-[#2a5d34]'
                      }`}
                      placeholder="e.g. name@domain.com"
                      required
                    />
                    {!isValidContact && (
                      <span className="block text-[11px] text-[#a12f2f] mt-1">
                        Enter a valid email address or phone number.
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Lead Source *
                    </label>
                    <div className="relative">
                      <select
                        value={modalLeadSource}
                        onChange={(e) => setModalLeadSource(e.target.value as Lead['source'])}
                        className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                      >
                        {['Web enquiry', 'Referral', 'Event', 'Partner', 'Direct'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Source reference *
                    </label>
                    <input
                      type="text"
                      value={modalSourceRef}
                      onChange={(e) => setModalSourceRef(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Initial Interest *
                    </label>
                    <input
                      type="text"
                      value={modalInitialInterest}
                      onChange={(e) => setModalInitialInterest(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Estimated value *
                    </label>
                    <input
                      type="text"
                      value={modalEstValue}
                      onChange={(e) => setModalEstValue(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Captured At
                    </label>
                    <input
                      type="text"
                      disabled
                      value="Auto (system time)"
                      className="w-full h-[38px] bg-[#f4f5f4] border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#656665] outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!isValidContact}
                    className={`px-4 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors ${
                      isValidContact
                        ? 'bg-[#2a5d34] text-white hover:bg-[#224b2a] cursor-pointer'
                        : 'bg-[#e1e3de] text-[#828c6f] cursor-not-allowed'
                    }`}
                  >
                    Create Lead
                  </button>
                  <span className="text-[12px] text-[#656665]">
                    New on creation · Approved sources only
                  </span>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: Lead Details Card */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0 w-full">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Lead Details
              </h3>
              <div className="text-[14px] font-bold text-[#252925] mt-1">
                {selectedLead?.id || 'LEAD-001'}
              </div>
            </div>

            <div className="space-y-1 text-[13px] text-[#252925] leading-relaxed">
              <div>{selectedLead?.name} · {selectedLead?.email}</div>
              <div>Source: {selectedLead?.source}({selectedLead?.sourceRef})</div>
              <div>Assigned: {selectedLead?.assignedTo} · {selectedLead?.assignedStatus || 'Active'}</div>
              <div>Customer need: {selectedLead?.customerNeed} · Est. value ${selectedLead?.estimatedValue?.toLocaleString()}</div>
              <div className="text-[#656665] text-[12px]">Captured {selectedLead?.capturedAt}</div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                data-testid="lead-status-badge"
                className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium ${
                selectedLead?.status === 'Converted'
                  ? 'bg-[#e5ede1] text-[#2a5d34]'
                  : selectedLead?.status === 'Unqualified'
                  ? 'bg-[#f9e9e6] text-[#a12f2f]'
                  : 'bg-[#e1e3de] text-[#252925]'
              }`}>
                {selectedLead?.status} {selectedLead?.status === 'Converted' ? '· read-only' : ''}
              </span>
              {selectedLead?.opportunityId && (
                <Link
                  href="/opportunities"
                  onClick={() => {
                    if (typeof window !== 'undefined' && selectedLead.opportunityId) {
                      sessionStorage.setItem('rmo_selected_opp_id', selectedLead.opportunityId);
                    }
                  }}
                  className="text-[12px] text-[#2a5d34] hover:underline flex items-center gap-1 font-medium ml-auto"
                >
                  Opportunity {selectedLead.opportunityId} →
                </Link>
              )}
            </div>

            {/* Assign / Reassign (Sales Manager only, disabled/hidden once Converted) & Status Control */}
            <div className="space-y-2.5">
              {canAssignLead && selectedLead?.status !== 'Converted' && (
                <button
                  type="button"
                  data-testid="assign-lead-button"
                  onClick={() => setIsAssignModalOpen(true)}
                  className="w-full h-[36px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Assign / Reassign ▾</span>
                </button>
              )}

              {canEditSelectedStatus && selectedLead && (
                <div className="space-y-2 pt-1 border-t border-[#e1e3de]">
                  <div>
                    <label
                      htmlFor="lead-status-select"
                      className="block text-[12px] font-medium text-[#252925] mb-1"
                    >
                      Update Status
                    </label>
                    <div className="relative">
                      <select
                        id="lead-status-select"
                        data-testid="lead-status-select"
                        value={pendingUnqualified ? 'Unqualified' : selectedLead.status}
                        onChange={(e) => handleStatusSelectChange(e.target.value)}
                        className="w-full h-[36px] bg-white border border-[#d1d6cd] rounded-[6px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                      >
                        {selectedLead.status === 'Assigned' && !pendingUnqualified && (
                          <option value="Assigned" disabled>
                            Assigned
                          </option>
                        )}
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Unqualified">Unqualified</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#252925] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {pendingUnqualified && (
                    <div className="space-y-2 p-2.5 rounded-[6px] bg-[#f4f5f4] border border-[#d1d6cd]">
                      <label
                        htmlFor="unqualified-reason-input"
                        className="block text-[12px] font-medium text-[#252925]"
                      >
                        Reason for Unqualified *
                      </label>
                      <input
                        id="unqualified-reason-input"
                        data-testid="unqualified-reason-input"
                        type="text"
                        value={unqualifiedReason}
                        onChange={(e) => setUnqualifiedReason(e.target.value)}
                        placeholder="e.g. Out of territory or budget mismatch"
                        className="w-full h-[34px] bg-white border border-[#d1d6cd] rounded-[6px] px-2.5 text-[12px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid="confirm-unqualified-button"
                          onClick={handleConfirmUnqualified}
                          className="flex-1 h-[32px] bg-[#a12f2f] hover:bg-[#862424] text-white rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          Confirm Unqualified
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingUnqualified(false);
                            setUnqualifiedReason('');
                            setStatusError(null);
                          }}
                          className="px-3 h-[32px] bg-white border border-[#d1d6cd] hover:bg-[#e1e3de] text-[#252925] rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {statusError && (
                    <div
                      data-testid="lead-status-error"
                      role="alert"
                      className="text-[12px] text-[#a12f2f] bg-[#f9e9e6] border border-[#f0c7bf] rounded-[6px] px-2.5 py-1.5"
                    >
                      {statusError}
                    </div>
                  )}

                  {selectedLead.status !== 'Unqualified' && !pendingUnqualified && (
                    <button
                      type="button"
                      onClick={handleConvertToOpportunity}
                      className="w-full h-[34px] bg-[#1c3e23] hover:bg-[#224b2a] text-white rounded-[6px] text-[12px] font-semibold transition-colors cursor-pointer"
                    >
                      Convert to Opportunity
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Status Log */}
            <div className="pt-1 space-y-2">
              <h4 className="text-[14px] font-bold text-[#252925]">
                Status Log
              </h4>
              <div className="space-y-2 text-[12px] text-[#656665] max-h-44 overflow-y-auto pr-1">
                {selectedLead?.timeline && selectedLead.timeline.length > 0 ? (
                  selectedLead.timeline.map((t, idx) => (
                    <div key={idx} className="leading-snug">
                      {t.date} · {t.action} · {t.actor}
                    </div>
                  ))
                ) : (
                  <div>26 Oct 08:30 · Captured → New · SYSTEM</div>
                )}
              </div>
              <div className="text-[11px] text-[#656665] pt-2">
                Inactive representatives cannot be assigned.
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ================= MODAL: ASSIGN / REASSIGN (Sales Manager only) ================= */}
      {canAssignLead && isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in-50 duration-150">
          <div className="bg-white rounded-[10px] border border-[#d1d6cd] shadow-2xl w-full max-w-[500px] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#d1d6cd] flex items-center justify-between bg-[#f4f5f4]">
              <div>
                <h3 className="text-[18px] font-bold text-[#252925]">
                  Assign Lead — {selectedLead?.id}
                </h3>
                <p className="text-[12px] text-[#656665]">
                  Assign to an active sales representative in the target region.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#e1e3de] flex items-center justify-center text-[#656665] hover:text-[#252925] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="block text-[13px] font-medium text-[#252925]">
                  Select Sales Representative
                </label>
                <div className="space-y-2">
                  {reps.map((r) => {
                    const isSelected = selectedAssignRep === r.name;
                    return (
                      <div
                        key={r.name}
                        onClick={() => setSelectedAssignRep(r.name)}
                        className={`p-3 rounded-[8px] border cursor-pointer flex items-center justify-between transition-all ${
                          isSelected
                            ? 'border-[#2a5d34] bg-[#e5ede1]/60 font-semibold'
                            : 'border-[#d1d6cd] hover:bg-[#f4f5f4]'
                        }`}
                      >
                        <div>
                          <div className="text-[13px] text-[#252925]">{r.name}</div>
                          <div className="text-[11px] text-[#656665] font-normal">{r.branch}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[#828c6f] font-normal">{r.leadsCount} active leads</span>
                          {isSelected && <Check className="w-4 h-4 text-[#2a5d34]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Assignment Note / Justification
                </label>
                <input
                  type="text"
                  value={assignmentNote}
                  onChange={(e) => setAssignmentNote(e.target.value)}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  placeholder="e.g. Assigned based on product category & region"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-[#d1d6cd] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2 border border-[#d1d6cd] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReassign}
                  className="px-5 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer shadow-sm"
                >
                  Confirm Assignment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
