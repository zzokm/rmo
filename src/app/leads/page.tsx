'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { addLead, updateLead } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Check } from 'lucide-react';
import { Lead } from '@/types';

export default function LeadsPage() {
  const { leads, auth } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('All');
  const [searchVal, setSearchVal] = useState('');
  const [selectedSource, setSelectedSource] = useState('All approved sources');
  const [selectedOwner, setSelectedOwner] = useState('All representatives');
  const [selectedLeadId, setSelectedLeadId] = useState('LEAD-001');

  // Dropdown menus
  const [openSourceMenu, setOpenSourceMenu] = useState(false);
  const [openOwnerMenu, setOpenOwnerMenu] = useState(false);
  const [openFormSourceMenu, setOpenFormSourceMenu] = useState(false);
  const [openAssignMenu, setOpenAssignMenu] = useState(false);

  // Capture form state matching Figma
  const [leadName, setLeadName] = useState('Nora Patel');
  const [contactInfo, setContactInfo] = useState('nora.patel@');
  const [leadSource, setLeadSource] = useState('Web enquiry');
  const [sourceRef, setSourceRef] = useState('WEB-2026-1030');
  const [initialInterest, setInitialInterest] = useState('Winter team equipment');
  const [estValue, setEstValue] = useState('$3,600');

  const sourceDropdownRef = useRef<HTMLDivElement>(null);
  const ownerDropdownRef = useRef<HTMLDivElement>(null);
  const formSourceRef = useRef<HTMLDivElement>(null);
  const assignRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(e.target as Node)) {
        setOpenSourceMenu(false);
      }
      if (ownerDropdownRef.current && !ownerDropdownRef.current.contains(e.target as Node)) {
        setOpenOwnerMenu(false);
      }
      if (formSourceRef.current && !formSourceRef.current.contains(e.target as Node)) {
        setOpenFormSourceMenu(false);
      }
      if (assignRef.current && !assignRef.current.contains(e.target as Node)) {
        setOpenAssignMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sources = ['All approved sources', 'Web enquiry', 'Referral', 'Event', 'Partner', 'Direct'];
  const owners = ['All representatives', 'Alex Morgan', 'Jordan Lee', 'Sam Reyes', 'Unassigned'];
  const reps = ['Alex Morgan', 'Jordan Lee', 'Sam Reyes'];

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

  const isValidContact = contactInfo.includes('@') && contactInfo.split('@')[1]?.length >= 2;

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
    const numericVal = parseFloat(estValue.replace('$', '').replace(',', '')) || 3600;

    const newLead: Lead = {
      id: nextId,
      name: leadName,
      email: contactInfo,
      source: (leadSource as any) || 'Web enquiry',
      sourceRef,
      assignedTo: 'Unassigned',
      assignedStatus: 'Active',
      customerNeed: initialInterest,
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
      message: `${nextId} recorded successfully as New.`,
      type: 'success',
    });
  };

  const handleReassign = (repName: string) => {
    if (!selectedLead) return;
    const now = new Date();
    const timeStr = `${now.getDate()} Oct ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedTimeline = [
      ...(selectedLead.timeline || []),
      {
        date: timeStr,
        action: `Assigned to ${repName} · ${auth?.name || 'MGR-001'}`,
        actor: auth?.name || 'MGR-001',
      },
    ];

    updateLead(selectedLead.id, {
      assignedTo: repName,
      status: selectedLead.status === 'New' ? 'Assigned' : selectedLead.status,
      timeline: updatedTimeline,
    });

    setOpenAssignMenu(false);
    toast('Lead Assigned', {
      message: `${selectedLead.id} assigned to ${repName}.`,
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Workspace / Leads" searchPlaceholder="Search records..." />

      <main className="w-[1144px] max-w-[1144px] mx-auto px-5 py-4 space-y-3.5">
        {/* Title & Action Row */}
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-[28px] font-bold text-[#2a5d34] leading-tight">
            Leads
          </h1>
          <button
            onClick={() => {
              setContactInfo('nora.patel@rmo.com');
              toast('Prefilled Valid Email', { message: 'Ready to submit.' });
            }}
            className="px-4 py-1.5 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            + New Lead
          </button>
        </div>

        {/* Tab Filter Row */}
        <div className="flex items-center gap-1 text-[13px] font-medium text-[#252925] pb-1">
          {['All', 'New', 'Assigned', 'Qualified', 'Converted'].map((tab) => {
            const count = tab === 'All' ? leads.length : leads.filter((l) => l.status === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer flex items-center gap-1.5 ${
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
        <div className="grid grid-cols-3 gap-4 w-full">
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

        {/* Main Content Grid: 8 cols left, 4 cols right */}
        <div className="grid grid-cols-12 gap-4 w-full items-start">
          {/* Left Column: Table + Capture Form */}
          <div className="col-span-8 space-y-4">
            {/* Lead records table card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#d1d6cd] flex items-center justify-between">
                <h3 className="text-[14px] font-medium text-[#252925]">
                  Lead records
                </h3>
                <span className="text-[12px] text-[#656665]">
                  Showing {filteredLeads.length} of {leads.length} leads
                </span>
              </div>

              <div className="max-h-[360px] overflow-y-auto">
                <table className="w-full text-left text-[13px]">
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
                      const statusColor =
                        lead.status === 'Converted'
                          ? 'text-[#2a5d34] font-medium'
                          : lead.status === 'Qualified'
                          ? 'text-[#2a5d34]'
                          : lead.status === 'Disqualified'
                          ? 'text-[#a12f2f]'
                          : 'text-[#252925]';

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => setSelectedLeadId(lead.id)}
                          className={`h-[42px] cursor-pointer hover:bg-[#f4f5f4] transition-colors ${
                            isSelected ? 'bg-[#e5ede1]/60 font-medium' : ''
                          }`}
                        >
                          <td className="px-4 font-medium">{lead.id}</td>
                          <td className="px-4">{lead.source}</td>
                          <td className={`px-4 ${statusColor}`}>{lead.status}</td>
                          <td className="px-4">{lead.assignedTo}</td>
                          <td className="px-4 text-[#656665]">
                            {lead.timeline?.[lead.timeline.length - 1]?.date || lead.capturedAt}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredLeads.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#656665]">
                          No leads matching current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Capture a new lead card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-5">
              <h3 className="text-[18px] font-bold text-[#252925] mb-4">
                Capture a new lead
              </h3>

              <form onSubmit={handleCreateLead} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-4">
                  {/* Lead Name */}
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Lead Name *
                    </label>
                    <input
                      type="text"
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>

                  {/* Contact Information (with validation state) */}
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Contact Information *
                    </label>
                    <input
                      type="text"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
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

                <div className="grid grid-cols-2 gap-4">
                  {/* Lead Source */}
                  <div ref={formSourceRef} className="relative">
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Lead Source *
                    </label>
                    <button
                      type="button"
                      onClick={() => setOpenFormSourceMenu(!openFormSourceMenu)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer text-left"
                    >
                      <span>{leadSource}</span>
                      <ChevronDown className="w-4 h-4 text-[#252925]" />
                    </button>
                    {openFormSourceMenu && (
                      <div className="absolute top-[68px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                        {['Web enquiry', 'Referral', 'Event', 'Partner', 'Direct'].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setLeadSource(s);
                              setOpenFormSourceMenu(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                              leadSource === s ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                            }`}
                          >
                            <span>{s}</span>
                            {leadSource === s && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Source reference */}
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Source reference *
                    </label>
                    <input
                      type="text"
                      value={sourceRef}
                      onChange={(e) => setSourceRef(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Initial Interest */}
                  <div className="col-span-1">
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Initial Interest *
                    </label>
                    <input
                      type="text"
                      value={initialInterest}
                      onChange={(e) => setInitialInterest(e.target.value)}
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                      required
                    />
                  </div>

                  {/* Estimated value */}
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Estimated value *
                    </label>
                    <input
                      type="text"
                      value={estValue}
                      onChange={(e) => setEstValue(e.target.value)}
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

                {/* Create Lead Button */}
                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-[8px] text-[13px] font-medium transition-colors ${
                      isValidContact
                        ? 'bg-[#2a5d34] text-white cursor-pointer hover:bg-[#224b2a]'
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
          <div className="col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 space-y-4">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Lead Details
              </h3>
              <div className="text-[14px] font-bold text-[#252925] mt-1">
                {selectedLead?.id || 'LEAD-001'}
              </div>
            </div>

            <div className="space-y-1.5 text-[13px] text-[#252925] leading-relaxed">
              <div>{selectedLead?.name} · {selectedLead?.email}</div>
              <div>Source: {selectedLead?.source} ({selectedLead?.sourceRef})</div>
              <div>Assigned: {selectedLead?.assignedTo} · {selectedLead?.assignedStatus || 'Active'}</div>
              <div>Customer need: {selectedLead?.customerNeed} · Est. value ${selectedLead?.estimatedValue?.toLocaleString()}</div>
              <div className="text-[#656665]">Captured {selectedLead?.capturedAt}</div>
            </div>

            <div className="flex items-center gap-2 pt-1">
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
                  className="text-[12px] text-[#252925] hover:underline flex items-center gap-1 font-medium"
                >
                  Opportunity {selectedLead.opportunityId} →
                </Link>
              )}
            </div>

            {/* Assign / Reassign Button with dropdown */}
            <div ref={assignRef} className="relative">
              <button
                type="button"
                onClick={() => setOpenAssignMenu(!openAssignMenu)}
                className="w-full h-[38px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <span>Assign / Reassign</span>
                <span className="text-[10px]">▾</span>
              </button>
              {openAssignMenu && (
                <div className="absolute top-[42px] left-0 w-full bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30">
                  <div className="px-3 py-1 text-[11px] font-bold text-[#656665] border-b border-[#d1d6cd]">
                    Assign to Representative
                  </div>
                  {reps.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleReassign(r)}
                      className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#e1e3de]/50 cursor-pointer ${
                        selectedLead?.assignedTo === r ? 'text-[#2a5d34] font-semibold bg-[#e1e3de]/30' : 'text-[#252925]'
                      }`}
                    >
                      <span>{r}</span>
                      {selectedLead?.assignedTo === r && <Check className="w-3.5 h-3.5 text-[#2a5d34]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Status Log */}
            <div className="pt-2 border-t border-[#d1d6cd] space-y-2">
              <h4 className="text-[14px] font-bold text-[#252925]">
                Status Log
              </h4>
              <div className="space-y-1.5 text-[12px] text-[#656665]">
                {selectedLead?.timeline && selectedLead.timeline.length > 0 ? (
                  selectedLead.timeline.map((t, idx) => (
                    <div key={idx}>
                      {t.date} · {t.action}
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
    </div>
  );
}
