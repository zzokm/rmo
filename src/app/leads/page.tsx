'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { addLead, updateLead } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, ArrowRight } from 'lucide-react';

export default function LeadsPage() {
  const { leads } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('All');
  const [searchVal, setSearchVal] = useState('');
  const [selectedSource, setSelectedSource] = useState('All approved sources');
  const [selectedOwner, setSelectedOwner] = useState('All representatives');
  const [selectedLeadId, setSelectedLeadId] = useState('LEAD-001');

  // Capture form state matching Figma
  const [leadName, setLeadName] = useState('Nora Patel');
  const [contactInfo, setContactInfo] = useState('nora.patel@');
  const [leadSource, setLeadSource] = useState('Web enquiry');
  const [sourceRef, setSourceRef] = useState('WEB-2026-1030');
  const [initialInterest, setInitialInterest] = useState('Winter team equipment');
  const [estValue, setEstValue] = useState('$3,600');

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0];

  const isValidContact = contactInfo.includes('@') && contactInfo.split('@')[1]?.length > 2;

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
    addLead({
      id: nextId,
      name: leadName,
      email: contactInfo,
      source: 'Web enquiry',
      sourceRef,
      assignedTo: 'Unassigned',
      assignedStatus: 'Active',
      customerNeed: initialInterest,
      estimatedValue: parseFloat(estValue.replace('$', '').replace(',', '')) || 3600,
      capturedAt: 'Auto (system time)',
      status: 'New',
      timeline: [
        {
          date: 'Just now',
          action: 'Captured → New · SYSTEM',
          actor: 'SYSTEM',
        },
      ],
    });

    toast('Lead Created', {
      message: `${nextId} recorded successfully.`,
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
          {['All', 'New', 'Assigned', 'Qualified', 'Converted'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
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
        <div className="grid grid-cols-3 gap-4 w-full">
          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Lead Search
            </label>
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search leads"
              className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none placeholder:text-[#656665]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Source
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{selectedSource}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#252925] mb-1">
              Owner
            </label>
            <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
              <span>{selectedOwner}</span>
              <ChevronDown className="w-4 h-4 text-[#252925]" />
            </div>
          </div>
        </div>

        {/* Main Content Grid: 8 cols left, 4 cols right */}
        <div className="grid grid-cols-12 gap-4 w-full items-start">
          {/* Left Column: Table + Capture Form */}
          <div className="col-span-8 space-y-4">
            {/* Lead records table card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#d1d6cd]">
                <h3 className="text-[14px] font-medium text-[#252925]">
                  Lead records
                </h3>
              </div>

              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                    <th className="px-4 font-medium">ID</th>
                    <th className="px-4 font-medium">Source</th>
                    <th className="px-4 font-medium">Status</th>
                    <th className="px-4 font-medium">Owner</th>
                    <th className="px-4 font-medium">Last Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                  <tr
                    onClick={() => setSelectedLeadId('LEAD-001')}
                    className={`h-[42px] cursor-pointer hover:bg-[#f4f5f4] ${
                      selectedLeadId === 'LEAD-001' ? 'bg-[#f4f5f4]/60' : ''
                    }`}
                  >
                    <td className="px-4 font-medium">LEAD-001</td>
                    <td className="px-4">Web enquiry</td>
                    <td className="px-4 text-[#2a5d34] font-medium">Converted</td>
                    <td className="px-4">Alex Morgan</td>
                    <td className="px-4 text-[#656665]">28 Oct 2026, 09:42</td>
                  </tr>
                  <tr
                    onClick={() => setSelectedLeadId('LEAD-002')}
                    className={`h-[42px] cursor-pointer hover:bg-[#f4f5f4] ${
                      selectedLeadId === 'LEAD-002' ? 'bg-[#f4f5f4]/60' : ''
                    }`}
                  >
                    <td className="px-4 font-medium">LEAD-002</td>
                    <td className="px-4">Referral</td>
                    <td className="px-4">Assigned</td>
                    <td className="px-4">Jordan Lee</td>
                    <td className="px-4 text-[#656665]">28 Oct 2026, 16:18</td>
                  </tr>
                  <tr
                    onClick={() => setSelectedLeadId('LEAD-003')}
                    className={`h-[42px] cursor-pointer hover:bg-[#f4f5f4] ${
                      selectedLeadId === 'LEAD-003' ? 'bg-[#f4f5f4]/60' : ''
                    }`}
                  >
                    <td className="px-4 font-medium">LEAD-003</td>
                    <td className="px-4">Web enquiry</td>
                    <td className="px-4">New</td>
                    <td className="px-4">Unassigned</td>
                    <td className="px-4 text-[#656665]">30 Oct 2026, 08:05</td>
                  </tr>
                </tbody>
              </table>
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
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
                    />
                  </div>

                  {/* Contact Information (with intentional validation state) */}
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Contact Information *
                    </label>
                    <input
                      type="text"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      className={`w-full h-[38px] bg-white rounded-[8px] px-3 text-[13px] text-[#252925] outline-none border ${
                        !isValidContact ? 'border-[#a12f2f]' : 'border-[#d1d6cd]'
                      }`}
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
                  <div>
                    <label className="block text-[13px] font-medium text-[#252925] mb-1">
                      Lead Source *
                    </label>
                    <div className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 flex items-center justify-between text-[13px] text-[#252925] cursor-pointer">
                      <span>{leadSource}</span>
                      <ChevronDown className="w-4 h-4 text-[#252925]" />
                    </div>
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
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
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
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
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
                      className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none"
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
                LEAD-001
              </div>
            </div>

            <div className="space-y-1.5 text-[13px] text-[#252925] leading-relaxed">
              <div>Maya Chen · maya@gmail.com</div>
              <div>Source: Web enquiry(WEB-2026-1026)</div>
              <div>Assigned: Alex Morgan · Active</div>
              <div>Customer need: Expedition equipment · Est. value $2,400</div>
              <div className="text-[#656665]">Captured 26 Oct 2026, 08:30 (auto)</div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="px-2.5 py-1 bg-[#e5ede1] text-[#2a5d34] rounded-[6px] text-[12px] font-medium">
                Converted · read-only
              </span>
              <Link
                href="/opportunities"
                className="text-[12px] text-[#252925] hover:underline flex items-center gap-1 font-medium"
              >
                Opportunity OPP-001 →
              </Link>
            </div>

            <div>
              <button
                type="button"
                className="w-full h-[38px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Assign / Reassign ▾
              </button>
            </div>

            <div className="pt-2 border-t border-[#d1d6cd] space-y-2">
              <h4 className="text-[14px] font-bold text-[#252925]">
                Status Log
              </h4>
              <div className="space-y-1 text-[12px] text-[#656665]">
                <div>26 Oct 08:30 · Captured → New · REP-001</div>
                <div>26 Oct 09:00 · Assigned to Alex Morgan · MGR-001</div>
                <div>27 Oct 10:15 · Qualified → Converted (OPP-001) · REP-001</div>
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
