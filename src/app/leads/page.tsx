'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { addLead, updateLead } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { Lead, LeadStatus } from '@/types';
import {
  UserPlus,
  ArrowRight,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  User,
  ExternalLink,
  X,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';

export default function LeadsPage() {
  const { leads } = useRmoData();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState('All');
  const [selectedOwner, setSelectedOwner] = useState('All');
  const [selectedLeadId, setSelectedLeadId] = useState<string>('LEAD-001');
  const [isNewLeadModalOpen, setIsNewLeadModalOpen] = useState(false);

  // New lead form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newNeed, setNewNeed] = useState('Winter team equipment');
  const [newSource, setNewSource] = useState<Lead['source']>('Web enquiry');
  const [newEstValue, setNewEstValue] = useState('3600');

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0];

  const tabs = ['All', 'New', 'Assigned', 'Qualified', 'Converted', 'Disqualified'];

  const filteredLeads = leads.filter((l) => {
    if (activeTab !== 'All' && l.status !== activeTab) return false;
    if (selectedSource !== 'All' && l.source !== selectedSource) return false;
    if (selectedOwner !== 'All' && l.assignedTo !== selectedOwner) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q) ||
        l.customerNeed.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    const nextNum = leads.length + 1;
    const pad = String(nextNum).padStart(3, '0');
    const newId = `LEAD-${pad}`;

    const lead: Lead = {
      id: newId,
      name: newName,
      email: newEmail,
      source: newSource,
      sourceRef: `SRC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      assignedTo: 'Unassigned',
      assignedStatus: 'Active',
      customerNeed: newNeed,
      estimatedValue: parseFloat(newEstValue) || 3600,
      capturedAt: 'Auto (system time)',
      status: 'New',
      timeline: [
        {
          date: 'Just now',
          action: 'Captured → New (Approved source)',
          actor: 'SYSTEM',
        },
      ],
    };

    addLead(lead);
    setSelectedLeadId(newId);
    setIsNewLeadModalOpen(false);
    setNewName('');
    setNewEmail('');

    toast('Lead Created Successfully', {
      message: `${newId} (${lead.name}) recorded in state: New`,
      type: 'success',
    });
  };

  const handleAssignRep = (leadId: string, rep: string) => {
    if (rep === 'Inactive Rep') {
      toast('Assignment Blocked', {
        message: 'Inactive representatives cannot be assigned.',
        type: 'error',
      });
      return;
    }

    const currentLead = leads.find((l) => l.id === leadId);
    if (!currentLead) return;

    const timeline = [
      ...currentLead.timeline,
      {
        date: 'Today',
        action: `Assigned to ${rep}`,
        actor: 'MGR-001',
      },
    ];

    updateLead(leadId, {
      assignedTo: rep,
      status: currentLead.status === 'New' ? 'Assigned' : currentLead.status,
      timeline,
    });

    toast('Representative Assigned', {
      message: `${leadId} assigned to ${rep}`,
      type: 'success',
    });
  };

  const handleStatusChange = (leadId: string, newStatus: LeadStatus) => {
    const currentLead = leads.find((l) => l.id === leadId);
    if (!currentLead) return;

    const timeline = [
      ...currentLead.timeline,
      {
        date: 'Today',
        action: `Status transitioned to ${newStatus}`,
        actor: 'REP-001',
      },
    ];

    updateLead(leadId, {
      status: newStatus,
      opportunityId: newStatus === 'Converted' ? `OPP-${leadId.split('-')[1] || '001'}` : currentLead.opportunityId,
      timeline,
    });

    toast(`Lead marked as ${newStatus}`, {
      message: `${leadId} status updated successfully.`,
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header breadcrumb="Workspace / Leads" searchPlaceholder="Search leads…" onSearch={setSearchQuery} />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">Leads</h1>
            <p className="text-xs text-[#656665] mt-1">
              Capture inbound leads, qualify buyer intent and assign active sales representatives.
            </p>
          </div>

          <button
            onClick={() => setIsNewLeadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-lg text-xs font-bold shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ New Lead</span>
          </button>
        </div>

        {/* Tabs: All, New, Assigned, Qualified, Converted, Disqualified */}
        <div className="flex border-b border-[#e1e3de] gap-1 overflow-x-auto pb-px">
          {tabs.map((tab) => {
            const count = tab === 'All' ? leads.length : leads.filter((l) => l.status === tab).length;
            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
                  isSelected
                    ? 'border-[#2a5d34] text-[#2a5d34] bg-white'
                    : 'border-transparent text-[#656665] hover:text-[#252925] hover:bg-white/50'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSelected ? 'bg-[#2a5d34]/10 text-[#2a5d34]' : 'bg-[#f4f5f4] text-[#656665]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[#e1e3de] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-[#828c6f] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search leads…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#f4f5f4] text-xs text-[#252925] pl-8 pr-3 py-1.5 rounded-lg border border-[#e1e3de] focus:outline-none focus:border-[#2a5d34]"
              />
            </div>

            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="bg-[#f4f5f4] text-xs font-medium text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] focus:outline-none focus:border-[#2a5d34] cursor-pointer"
            >
              <option value="All">All approved sources</option>
              <option value="Web enquiry">Web enquiry</option>
              <option value="Referral">Referral</option>
              <option value="Event">Event</option>
              <option value="Partner">Partner</option>
              <option value="Direct">Direct</option>
            </select>

            <select
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className="bg-[#f4f5f4] text-xs font-medium text-[#252925] px-3 py-1.5 rounded-lg border border-[#e1e3de] focus:outline-none focus:border-[#2a5d34] cursor-pointer"
            >
              <option value="All">All representatives</option>
              <option value="Alex Morgan">Alex Morgan (Active)</option>
              <option value="Jordan Lee">Jordan Lee (Active)</option>
              <option value="Sam Reyes">Sam Reyes (Active)</option>
              <option value="Unassigned">Unassigned</option>
            </select>
          </div>

          <div className="text-xs text-[#828c6f]">
            Showing <span className="font-bold text-[#252925]">{filteredLeads.length}</span> records
          </div>
        </div>

        {/* Master-Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Table (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#e1e3de] flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                Lead Records
              </h3>
              <span className="text-[11px] text-[#828c6f]">Click any record to inspect details</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                    <th className="py-2.5 px-4">Lead ID</th>
                    <th className="py-2.5 px-4">Customer Name</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Est. Value</th>
                    <th className="py-2.5 px-4">Assigned Rep</th>
                    <th className="py-2.5 px-4 text-right">Captured</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4f5f4]">
                  {filteredLeads.map((lead) => {
                    const isSelected = lead.id === selectedLeadId;
                    return (
                      <tr
                        key={lead.id}
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#eef6f0] border-l-4 border-l-[#2a5d34]'
                            : 'hover:bg-[#f4f5f4]/60'
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-[#252925]">{lead.id}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#252925]">{lead.name}</div>
                          <div className="text-[11px] text-[#828c6f]">{lead.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            tone={
                              lead.status === 'Converted'
                                ? 'success'
                                : lead.status === 'Assigned'
                                ? 'primary'
                                : lead.status === 'Qualified'
                                ? 'info'
                                : lead.status === 'New'
                                ? 'warning'
                                : 'error'
                            }
                            size="sm"
                          >
                            {lead.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#252925]">
                          ${lead.estimatedValue.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#252925]">{lead.assignedTo}</td>
                        <td className="py-3 px-4 text-right text-[#828c6f]">{lead.capturedAt}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Details Drawer (5 cols) matching Figma */}
          {selectedLead && (
            <div className="lg:col-span-5 bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-6 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
                <div>
                  <div className="text-xs text-[#828c6f] font-semibold">Lead Details</div>
                  <h3 className="text-lg font-bold text-[#252925] flex items-center gap-2">
                    <span>{selectedLead.id}</span>
                    <Badge
                      tone={selectedLead.status === 'Converted' ? 'success' : 'primary'}
                      size="sm"
                    >
                      {selectedLead.status}
                    </Badge>
                  </h3>
                </div>

                {selectedLead.opportunityId && (
                  <Link
                    href="/opportunities"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2a5d34] hover:underline px-2.5 py-1 bg-[#eef6f0] rounded-lg border border-[#cbe4d1]"
                  >
                    <span>Opportunity {selectedLead.opportunityId}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {/* Contact Card from Figma */}
              <div className="p-4 rounded-xl bg-[#f4f5f4] border border-[#e1e3de] space-y-2.5 text-xs">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-sm text-[#252925]">{selectedLead.name}</span>
                  <span className="text-[#828c6f] text-[11px]">{selectedLead.email}</span>
                </div>
                <div className="text-[#656665]">
                  <span className="font-semibold text-[#252925]">Source:</span>{' '}
                  {selectedLead.source} ({selectedLead.sourceRef})
                </div>
                <div className="text-[#656665]">
                  <span className="font-semibold text-[#252925]">Assigned:</span>{' '}
                  <span className="font-medium text-[#2a5d34]">{selectedLead.assignedTo}</span> ·{' '}
                  <span className="text-emerald-700 font-semibold">{selectedLead.assignedStatus}</span>
                </div>
                <div className="text-[#656665]">
                  <span className="font-semibold text-[#252925]">Customer need:</span>{' '}
                  {selectedLead.customerNeed}
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-[#e1e3de]">
                  <span className="font-semibold text-[#252925]">Est. value:</span>
                  <span className="font-extrabold text-[#2a5d34] text-sm">
                    ${selectedLead.estimatedValue.toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-[#828c6f]">
                  Captured {selectedLead.capturedAt}
                </div>
              </div>

              {/* Assignment Selector with Figma rule validation */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#252925]">
                  Assign / Reassign Representative
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedLead.assignedTo}
                    onChange={(e) => handleAssignRep(selectedLead.id, e.target.value)}
                    className="flex-1 bg-[#f4f5f4] text-xs font-semibold text-[#252925] px-3 py-2 rounded-lg border border-[#e1e3de] focus:border-[#2a5d34] focus:outline-none cursor-pointer"
                  >
                    <option value="Alex Morgan">Alex Morgan (Active)</option>
                    <option value="Jordan Lee">Jordan Lee (Active)</option>
                    <option value="Sam Reyes">Sam Reyes (Active)</option>
                    <option value="Inactive Rep">Chris Vance (Inactive)</option>
                  </select>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#828c6f]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Inactive representatives cannot be assigned.</span>
                </div>
              </div>

              {/* Stage Transition Actions */}
              <div className="space-y-2 pt-2 border-t border-[#f4f5f4]">
                <div className="text-xs font-bold text-[#252925]">Lead Qualification Actions</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleStatusChange(selectedLead.id, 'Qualified')}
                    className="px-3 py-2 text-xs font-bold rounded-lg border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] transition-colors"
                  >
                    Mark Qualified
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedLead.id, 'Converted')}
                    className="px-3 py-2 text-xs font-bold rounded-lg bg-[#2a5d34] text-white hover:bg-[#224b2a] shadow-xs transition-colors"
                  >
                    Convert → OPP-001
                  </button>
                </div>
              </div>

              {/* Audit Timeline matching Figma */}
              <div className="space-y-3 pt-3 border-t border-[#f4f5f4]">
                <div className="text-xs font-bold text-[#252925] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#2a5d34]" />
                  <span>Audit Trail</span>
                </div>
                <div className="space-y-2.5">
                  {selectedLead.timeline.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#2a5d34] mt-1.5 shrink-0" />
                      <div className="flex-1">
                        <span className="font-semibold text-[#252925]">{item.date}</span>
                        <p className="text-[#656665] text-[11px]">
                          {item.action} · <span className="text-[#828c6f]">{item.actor}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* New Lead Modal */}
      {isNewLeadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#e1e3de] animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
              <div>
                <h3 className="text-base font-bold text-[#252925]">Capture a New Lead</h3>
                <p className="text-xs text-[#828c6f] mt-0.5">
                  New on creation · Approved sources only
                </p>
              </div>
              <button
                onClick={() => setIsNewLeadModalOpen(false)}
                className="text-[#828c6f] hover:text-[#252925] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252925] mb-1">Customer / Contact Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maya Chen"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. maya@gmail.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#252925] mb-1">Approved Source *</label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value as any)}
                    className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34] cursor-pointer"
                  >
                    <option value="Web enquiry">Web enquiry</option>
                    <option value="Referral">Referral</option>
                    <option value="Event">Event</option>
                    <option value="Partner">Partner</option>
                    <option value="Direct">Direct</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#252925] mb-1">Estimated Value ($) *</label>
                  <input
                    type="number"
                    required
                    value={newEstValue}
                    onChange={(e) => setNewEstValue(e.target.value)}
                    className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">Customer Need *</label>
                <input
                  type="text"
                  required
                  value={newNeed}
                  onChange={(e) => setNewNeed(e.target.value)}
                  placeholder="e.g. Winter team equipment"
                  className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                />
              </div>

              <div className="p-3 rounded-lg bg-[#f4f5f4] border border-[#e1e3de] text-[11px] text-[#828c6f] flex items-center justify-between">
                <span>Capture Timestamp:</span>
                <span className="font-semibold text-[#252925]">Auto (system time)</span>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[#e1e3de]">
                <button
                  type="button"
                  onClick={() => setIsNewLeadModalOpen(false)}
                  className="px-4 py-2 border border-[#e1e3de] text-[#252925] rounded-lg font-semibold hover:bg-[#f4f5f4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#2a5d34] text-white rounded-lg font-bold hover:bg-[#224b2a] shadow-xs cursor-pointer"
                >
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

