'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Badge } from '@/components/ui/Badge';
import { useRmoData } from '@/lib/useStorage';
import { addNegotiationRound } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import { NegotiationRound } from '@/types';
import {
  Handshake,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Save,
  Send,
} from 'lucide-react';

export default function NegotiationsPage() {
  const { negotiations, quotation } = useRmoData();
  const { toast } = useToast();

  const nextRoundNum = negotiations.length + 1;

  const [revisedPrice, setRevisedPrice] = useState('1968');
  const [contactMethod, setContactMethod] = useState('Email + phone');
  const [revisedTerms, setRevisedTerms] = useState('18% discount · $1,968 total · Net 30');
  const [clientFeedback, setClientFeedback] = useState('Client requested final confirmation before proceeding.');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);

  const handleSaveRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientFeedback.trim()) {
      toast('Feedback Required', {
        message: 'Client feedback must be documented for every commercial revision.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    const round: NegotiationRound = {
      round: nextRoundNum,
      offeredPrice: parseFloat(revisedPrice) || 1968,
      terms: revisedTerms,
      clientFeedback: clientFeedback,
      date: 'Today, 2026',
      contactMethod: contactMethod,
      status: 'Completed',
    };

    setTimeout(() => {
      addNegotiationRound(round);
      setIsSubmitting(false);
      toast(`Revision ${nextRoundNum} Recorded`, {
        message: `Saved at offered price $${round.offeredPrice.toLocaleString()}. Active quotation updated.`,
        type: 'success',
      });
    }, 300);
  };

  const handleMarkAccepted = () => {
    setIsAccepted(true);
    toast('Negotiation Accepted & Closed', {
      message: 'Revision marked accepted by client. Ready to confirm Sales Order.',
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header
        breadcrumb="Negotiations / QUO-001 · OPP-001 Summit Adventures"
        searchPlaceholder="Search negotiation history…"
      />

      <main className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Heading & Context matching Figma */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#e1e3de] gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#252925]">
              Negotiation Management
            </h1>
            <p className="text-xs text-[#656665] mt-1">
              Commercial round tracking, revision records and client counter-offer governance.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/quotations"
              className="px-3.5 py-2 rounded-lg bg-white border border-[#e1e3de] hover:bg-[#f4f5f4] text-[#252925] text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#2a5d34]" />
              <span>Back to QUO-001</span>
            </Link>
            <Link
              href="/sales-orders"
              className="px-3.5 py-2 rounded-lg bg-[#2a5d34] hover:bg-[#224b2a] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <span>View Sales Order</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Context bar from Figma */}
        <div className="p-3.5 rounded-xl bg-white border border-[#e1e3de] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#252925]">Linked Quotation:</span>
            <span className="text-[#2a5d34] font-semibold">QUO-001 · OPP-001 Summit Adventures</span>
            <span className="text-[#828c6f]">·</span>
            <span className="text-[#656665]">
              Active revision: <strong className="text-[#252925]">{quotation.revisionNumber}</strong>
            </span>
            <span className="text-[#828c6f]">·</span>
            <span className="text-[#828c6f]">Save creates revision {nextRoundNum}</span>
          </div>

          <Badge tone={isAccepted ? 'success' : 'primary'} size="sm">
            {isAccepted ? 'Accepted by Client' : 'In Negotiation'}
          </Badge>
        </div>

        {/* History and Revision Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Negotiation History (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* History Table */}
            <div className="bg-white rounded-xl border border-[#e1e3de] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#e1e3de]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                    Negotiation History
                  </h3>
                  <span className="text-[10px] text-[#828c6f] font-semibold">
                    {negotiations.length} recorded rounds
                  </span>
                </div>
                <p className="text-[11px] text-[#828c6f] mt-1">
                  Previous revisions are read-only. Saved rounds cannot be edited. Client feedback is appended per version.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e1e3de] bg-[#f4f5f4]/60 text-[#828c6f] font-semibold">
                      <th className="py-2.5 px-4">Round</th>
                      <th className="py-2.5 px-4">Offered Price</th>
                      <th className="py-2.5 px-4">Terms</th>
                      <th className="py-2.5 px-4">Client Feedback</th>
                      <th className="py-2.5 px-4 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4f5f4]">
                    {negotiations.map((round) => (
                      <tr key={round.round} className="hover:bg-[#f4f5f4]/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#252925]">
                          <span className="w-6 h-6 rounded-full bg-[#f4f5f4] border border-[#e1e3de] inline-flex items-center justify-center text-xs">
                            {round.round}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-extrabold text-[#2a5d34]">
                          ${round.offeredPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-[#656665]">{round.terms}</td>
                        <td className="py-3 px-4 text-[#252925] max-w-xs">{round.clientFeedback}</td>
                        <td className="py-3 px-4 text-right text-[#828c6f]">{round.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Review Status & Legal Boundary card from Figma */}
            <div className="bg-white rounded-xl border border-[#e1e3de] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#e1e3de]">
                <h4 className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                  Review Status — QUO-001 · OPP-001
                </h4>
                <Badge tone="success" size="sm">
                  Active Review
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-[#eef6f0] border border-[#cbe4d1] text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2a5d34]" />
                  <span className="font-semibold text-[#252925]">Sales Manager Review</span>
                </div>
                <span className="font-bold text-[#2a5d34]">Approved (Marcus Vance · MGR-001)</span>
              </div>

              {/* Legal Boundary Notice matching Figma text */}
              <div className="p-3.5 rounded-lg bg-[#f4f5f4] border border-[#e1e3de] text-xs text-[#656665] space-y-1">
                <div className="font-bold text-[#252925] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2a5d34]" />
                  <span>Legal Boundary</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  External Legal provides standard contract templates and reviews non-standard terms. Sales Representative contacts Legal when required.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Record Revision Form (5 cols) matching Figma */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs space-y-5 sticky top-24">
            <div>
              <h3 className="text-sm font-bold text-[#252925]">
                Record Revision {nextRoundNum}
              </h3>
              <p className="text-xs text-[#828c6f] mt-1">
                Saving creates a new revision; previous revisions remain read-only. Discount decisions stay within S&RO.
              </p>
            </div>

            <form onSubmit={handleSaveRevision} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252925] mb-1">
                  Revised Price ($) *
                </label>
                <input
                  type="number"
                  required
                  value={revisedPrice}
                  onChange={(e) => setRevisedPrice(e.target.value)}
                  placeholder="Enter revised price"
                  className="w-full bg-[#f4f5f4] text-xs px-3.5 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34] font-bold text-[#2a5d34]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">
                  Contact Method *
                </label>
                <select
                  value={contactMethod}
                  onChange={(e) => setContactMethod(e.target.value)}
                  className="w-full bg-[#f4f5f4] text-xs px-3 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34] cursor-pointer"
                >
                  <option value="Email + phone">Email + phone</option>
                  <option value="In-person meeting">In-person meeting</option>
                  <option value="Video call">Video call</option>
                  <option value="Formal letter">Formal letter</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">
                  Revised Terms *
                </label>
                <input
                  type="text"
                  required
                  value={revisedTerms}
                  onChange={(e) => setRevisedTerms(e.target.value)}
                  placeholder="e.g. 18% discount · $1,968 total · Net 30"
                  className="w-full bg-[#f4f5f4] text-xs px-3.5 py-2 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#252925] mb-1">
                  Client Feedback *
                </label>
                <textarea
                  required
                  rows={3}
                  value={clientFeedback}
                  onChange={(e) => setClientFeedback(e.target.value)}
                  placeholder="Client feedback from this interaction"
                  className="w-full bg-[#f4f5f4] text-xs p-3 rounded-lg border border-[#e1e3de] focus:bg-white focus:outline-none focus:border-[#2a5d34] leading-relaxed"
                />
                <span className="text-[10px] text-[#828c6f] mt-1 block">
                  Feedback is appended to this version; saved entries cannot be deleted.
                </span>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#2a5d34] hover:bg-[#224b2a] text-white font-bold rounded-lg shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Save className="w-4 h-4 text-[#d9c3a6]" />
                  <span>{isSubmitting ? 'Recording Revision…' : `Save Revision ${nextRoundNum}`}</span>
                </button>

                <button
                  type="button"
                  onClick={handleMarkAccepted}
                  className={`w-full py-2.5 px-4 font-bold rounded-lg border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isAccepted
                      ? 'bg-[#eef6f0] text-[#2a5d34] border-[#cbe4d1]'
                      : 'bg-white hover:bg-[#f4f5f4] text-[#252925] border-[#e1e3de]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2a5d34]" />
                  <span>
                    {isAccepted
                      ? '✓ Accepted by Client'
                      : 'Mark Accepted and Send to Closing'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

