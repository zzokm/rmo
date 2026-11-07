'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { addLead, updateLead } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Check, X, UserPlus, Sparkles, AlertCircle } from 'lucide-react';
import { Lead } from '@/types';

export default function LeadsPage() {
  const { leads, auth } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('All');
  const [searchVal, setSearchVal] = useState('');
  const [selectedSource, setSelectedSource] = useState('All approved sources');
  const [selectedOwner, setSelectedOwner] = useState('All representatives');
  const [selectedLeadId, setSelectedLeadId] = useState('LEAD-001');

  // Modals state
  const [isNewLeadModalOpen, setIsNewLeadModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedAssignRep, setSelectedAssignRep] = useState('Alex Morgan');
  const [assignmentNote, setAssignmentNote] = useState('Customer requirements match regional expertise.');

  // Dropdown menus
  const [openSourceMenu, setOpenSourceMenu] = useState(false);
  const [openOwnerMenu, setOpenOwnerMenu] = useState(false);

  // New Lead Modal Form State
  const [modalLeadName, setModalLeadName] = useState('Nora Patel');
  const [modalContactInfo, setModalContactInfo] = useState('nora.patel@rmo.com');
  const [modalLeadSource, setModalLeadSource] = useState('Web enquiry');
  const [modalSourceRef, setModalSourceRef] = useState('WEB-2026-1035');
  const [modalInitialInterest, setModalInitialInterest] = useState('Winter team equipment');
  const [modalEstValue, setModalEstValue] = useState('$3,600');

  const sourceDropdownRef = useRef<HTMLDivElement>(null);
  const ownerDropdownRef = useRef<HTMLDivElement>(null);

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
  const owners = ['All representatives', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes', 'Unassigned'];
  const reps = [
    { name: 'Alex Morgan', branch: 'Denver HQ', leadsCount: 6 },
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

  const isValidContact = modalContactInfo.includes('@') && modalContactInfo.split('@')[1]?.length >= 2;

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
    const numericVal = parseFloat(modalEstValue.replace('$', '').replace(',', '')) || 3600;

    const newLead: Lead = {
      id: nextId,
      name: modalLeadName,
      email: modalContactInfo,
      source: (modalLeadSource as any) || 'Web enquiry',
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
    setIsNewLeadModalOpen(false);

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

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Leads" searchPlaceholder="Search leads by name, email, or need…" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        {/* Title & Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Leads
            </h1>
            <p className="text-[12px] text-[#656665] mt-0.5">
              Approved commercial inbound and partner inquiries.
            </p>
          </div>

          <button
            onClick={() => setIsNewLeadModalOpen(true)}
            className="px-4 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-sm sm:self-auto self-start"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ New Lead</span>
          </button>
        </div>

        {/* Tab Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[13px] font-medium text-[#252925] scrollbar-none">
          {['All', 'New', 'Assigned', 'Qualified', 'Converted'].map((tab) => {
            const count = tab === 'All' ? leads.length : leads.filter((l) => l.status === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  activeTab === tab
                    ? 'bg-[#e1e3de] font-semibold text-[#252925]'
                    : 'hover:bg-[#e8eae5] text-[#252925]'
                }`}
              >
                <span>{tab}</span>
                <span className="text-[11px] opacity-70">({count})</span>
              </button>
            );
          })}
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
          {/* Left Column: Expanded Table */}
          <div className="col-span-1 lg:col-span-8 space-y-4 min-w-0 w-full">
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden shadow-xs min-w-0">
              <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
                <h3 className="text-[14px] font-medium text-[#252925]">
                  Lead records
                </h3>
                <span className="text-[12px] text-[#656665]">
                  Showing {filteredLeads.length} of {leads.length} leads
                </span>
              </div>

              <div className="max-h-[520px] overflow-y-auto overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                      <th className="px-4 font-medium">ID</th>
                      <th className="px-4 font-medium">Customer / Org</th>
                      <th className="px-4 font-medium">Source</th>
                      <th className="px-4 font-medium">Status</th>
                      <th className="px-4 font-medium">Owner</th>
                      <th className="px-4 font-medium text-right">Est. Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                    {filteredLeads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;
                      const statusColor =
                        lead.status === 'Converted'
                          ? 'text-[#2a5d34] font-medium bg-[#e5ede1]'
                          : lead.status === 'Qualified'
                          ? 'text-[#2a5d34] bg-[#e5ede1]/60'
                          : lead.status === 'Disqualified'
                          ? 'text-[#a12f2f] bg-[#f9e9e6]'
                          : 'text-[#252925] bg-[#e1e3de]/50';

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => setSelectedLeadId(lead.id)}
                          className={`h-[44px] cursor-pointer hover:bg-[#f4f5f4] transition-colors ${
                            isSelected ? 'bg-[#e5ede1]/70 font-medium' : ''
                          }`}
                        >
                          <td className="px-4 font-medium">{lead.id}</td>
                          <td className="px-4">
                            <div className="font-medium text-[#252925]">{lead.name}</div>
                            <div className="text-[11px] text-[#656665] truncate max-w-[180px]">{lead.customerNeed}</div>
                          </td>
                          <td className="px-4 text-[#656665]">{lead.source}</td>
                          <td className="px-4">
                            <span className={`px-2 py-0.5 rounded text-[11px] ${statusColor}`}>
                              {lead.status}
                            </span>
                          </td>
                          <td className="px-4">{lead.assignedTo}</td>
                          <td className="px-4 text-right font-medium text-[#2a5d34]">
                            ${lead.estimatedValue?.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredLeads.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-[#656665]">
                          No leads matching current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Lead Details Card */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-4 lg:sticky lg:top-20 shadow-xs min-w-0 w-full">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Lead Details
              </h3>
              <div className="text-[14px] font-bold text-[#252925] mt-1 flex items-center justify-between">
                <span>{selectedLead?.id || 'LEAD-001'}</span>
                <span className="text-[12px] font-normal text-[#656665]">{selectedLead?.sourceRef}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-[13px] text-[#252925] leading-relaxed border-t border-[#f4f5f4] pt-2">
              <div className="font-medium text-[14px] text-[#252925]">{selectedLead?.name}</div>
              <div className="text-[#656665]">{selectedLead?.email} {selectedLead?.phone && `· ${selectedLead.phone}`}</div>
              <div>Source: {selectedLead?.source} ({selectedLead?.sourceRef})</div>
              <div>Assigned: <span className="font-semibold text-[#252925]">{selectedLead?.assignedTo}</span> · {selectedLead?.assignedStatus || 'Active'}</div>
              <div>Customer need: {selectedLead?.customerNeed}</div>
              <div className="text-[14px] font-bold text-[#2a5d34] pt-0.5">Est. value: ${selectedLead?.estimatedValue?.toLocaleString()}</div>
              <div className="text-[#656665] text-[11px]">Captured {selectedLead?.capturedAt}</div>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-[#f4f5f4]">
              <span className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium ${
                selectedLead?.status === 'Converted'
                  ? 'bg-[#e5ede1] text-[#2a5d34]'
                  : selectedLead?.status === 'Disqualified'
                  ? 'bg-[#f9e9e6] text-[#a12f2f]'
                  : 'bg-[#e1e3de] text-[#252925]'
              }`}>
                {selectedLead?.status} {selectedLead?.status === 'Converted' ? '· read-only' : ''}
              </span>
              {selectedLead?.opportunityId && (
                <Link
                  href="/opportunities"
                  className="text-[12px] text-[#252925] hover:underline flex items-center gap-1 font-medium ml-auto"
                >
                  Opportunity {selectedLead.opportunityId} →
                </Link>
              )}
            </div>

            {/* Assign / Reassign Button opens dedicated Modal */}
            <div>
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(true)}
                className="w-full h-[38px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>Assign / Reassign Representative</span>
              </button>
            </div>

            {/* Status Log */}
            <div className="pt-2 border-t border-[#d1d6cd] space-y-2">
              <h4 className="text-[14px] font-bold text-[#252925]">
                Status Log
              </h4>
              <div className="space-y-1.5 text-[12px] text-[#656665] max-h-40 overflow-y-auto pr-1">
                {selectedLead?.timeline && selectedLead.timeline.length > 0 ? (
                  selectedLead.timeline.map((t, idx) => (
                    <div key={idx} className="border-l-2 border-[#2a5d34] pl-2 py-0.5">
                      <div className="text-[#252925] font-medium">{t.action}</div>
                      <div className="text-[10px] text-[#656665]">{t.date} · {t.actor}</div>
                    </div>
                  ))
                ) : (
                  <div>26 Oct 08:30 · Captured → New · SYSTEM</div>
                )}
              </div>
              <div className="text-[11px] text-[#656665] pt-1">
                Inactive representatives cannot be assigned.
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ================= MODAL 1: NEW LEAD CAPTURE ================= */}
      {isNewLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in-50 duration-150">
          <div className="bg-white rounded-[10px] border border-[#d1d6cd] shadow-2xl w-full max-w-[620px] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#d1d6cd] flex items-center justify-between bg-[#f4f5f4]">
              <div>
                <h3 className="text-[18px] font-bold text-[#252925]">
                  Capture a New Lead
                </h3>
                <p className="text-[12px] text-[#656665]">
                  New on creation · Sourced from approved commercial channels only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewLeadModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#e1e3de] flex items-center justify-center text-[#656665] hover:text-[#252925] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateLead} className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Lead Name */}
                <div>
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Lead / Contact Name *
                  </label>
                  <input
                    type="text"
                    value={modalLeadName}
                    onChange={(e) => setModalLeadName(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                    required
                  />
                </div>

                {/* Contact Information */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[13px] font-medium text-[#252925]">
                      Contact Email / Phone *
                    </label>
                    <button
                      type="button"
                      onClick={() => setModalContactInfo('nora.patel@rmo.com')}
                      className="text-[11px] text-[#2a5d34] hover:underline font-medium cursor-pointer"
                    >
                      Fill demo email
                    </button>
                  </div>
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
                {/* Lead Source */}
                <div>
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Lead Source *
                  </label>
                  <select
                    value={modalLeadSource}
                    onChange={(e) => setModalLeadSource(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none cursor-pointer focus:border-[#2a5d34]"
                  >
                    {['Web enquiry', 'Referral', 'Event', 'Partner', 'Direct'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Source reference */}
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
                {/* Initial Interest */}
                <div className="col-span-1">
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Initial Need *
                  </label>
                  <input
                    type="text"
                    value={modalInitialInterest}
                    onChange={(e) => setModalInitialInterest(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                    required
                  />
                </div>

                {/* Estimated value */}
                <div>
                  <label className="block text-[13px] font-medium text-[#252925] mb-1">
                    Est. Value *
                  </label>
                  <input
                    type="text"
                    value={modalEstValue}
                    onChange={(e) => setModalEstValue(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                    required
                  />
                </div>

                {/* Captured At */}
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

              {/* Modal Actions */}
              <div className="pt-4 border-t border-[#d1d6cd] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewLeadModalOpen(false)}
                  className="px-4 py-2 border border-[#d1d6cd] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isValidContact}
                  className={`px-5 py-2 rounded-[6px] text-[13px] font-semibold transition-colors ${
                    isValidContact
                      ? 'bg-[#2a5d34] text-white hover:bg-[#224b2a] cursor-pointer shadow-sm'
                      : 'bg-[#e1e3de] text-[#828c6f] cursor-not-allowed'
                  }`}
                >
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ASSIGN / REASSIGN ================= */}
      {isAssignModalOpen && (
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
