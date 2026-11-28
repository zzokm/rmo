'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { PageFlowBar } from '@/components/layout/PageFlowBar';
import { useRmoData } from '@/lib/useStorage';
import { addNegotiationRound, saveStoredQuotation, updateOpportunityStage } from '@/lib/storage';
import { evaluateDiscountPolicy } from '@/lib/discount-policy';
import { useToast } from '@/components/ui/Toast';
import { ChevronDown, Info, CheckCircle2, Scale, AlertTriangle } from 'lucide-react';

export default function NegotiationsPage() {
  const router = useRouter();
  const { negotiations, quotation, budget } = useRmoData();
  const { toast } = useToast();

  const [revisedPrice, setRevisedPrice] = useState('$1,968');
  const [contactMethod, setContactMethod] = useState('Email + phone');
  const [revisedTerms, setRevisedTerms] = useState('18% discount · $1,968 total · Net 30');
  const [feedback, setFeedback] = useState('Client requested final confirmation before proceeding.');

  const rounds =
    negotiations && negotiations.length > 0
      ? negotiations.map((n) => ({
          round: n.round,
          price: `$${n.offeredPrice.toLocaleString()}`,
          terms: n.terms,
          feedback: n.clientFeedback,
          date: n.date,
        }))
      : [
          {
            round: 1,
            price: '$2,160',
            terms: '$2,400 subtotal · 10% discount',
            feedback: 'Client requested bulk expedition pricing.',
            date: 'Oct 27, 2026',
          },
          {
            round: 2,
            price: '$2,040',
            terms: '$2,400 subtotal · 15% discount',
            feedback: 'Client requested final offer confirmation.',
            date: 'Oct 29, 2026',
          },
        ];

  const isAccepted = quotation?.status === 'Accepted' || quotation?.status === 'Converted';
  const nextRevisionNum = rounds.length + 1;
  const policy = evaluateDiscountPolicy(
    quotation?.discountPercent ?? 15,
    quotation?.discountAmount ?? 360,
    budget
  );
  const nonStandardLegal = Boolean(quotation?.nonStandardLegalTerms);
  const legalStatus = quotation?.legalReviewStatus ?? (nonStandardLegal ? 'Pending Legal Review' : 'Not Required');

  const handleSaveRevision = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = parseFloat(revisedPrice.replace('$', '').replace(',', '')) || 1968;

    addNegotiationRound({
      round: nextRevisionNum,
      offeredPrice: numPrice,
      terms: revisedTerms,
      clientFeedback: feedback || 'Client accepted revised terms.',
      date: 'Oct 30, 2026',
      contactMethod,
      status: 'Completed',
    });

    toast('Revision Recorded', {
      message: `Revision ${nextRevisionNum} created. Quotation QUO-001 updated to ${revisedPrice}.`,
      type: 'success',
    });
  };

  const handleMarkAccepted = () => {
    if (policy.exceedsBudget) {
      toast('Budget Exceeded', {
        message: 'Proposed discount exceeds remaining annual S&RO budget.',
        type: 'error',
      });
      return;
    }
    saveStoredQuotation({
      ...quotation,
      status: 'Accepted',
      finalTotal: parseFloat(revisedPrice.replace('$', '').replace(',', '')) || 2040,
    });
    updateOpportunityStage('OPP-001', 'Closed Won');

    toast('Terms Accepted', {
      message: 'Quotation QUO-001 accepted by customer. OPP-001 moved to Closed Won.',
      type: 'success',
    });
  };

  const handleRecordLegalApproval = () => {
    saveStoredQuotation({
      ...quotation,
      nonStandardLegalTerms: true,
      legalReviewStatus: 'Approved',
    });
    toast('Legal Approval Recorded', {
      message: 'Legal & Compliance approved non-standard clauses on QUO-001.',
      type: 'success',
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header
        breadcrumbs={[
          { label: 'Sales', href: '/' },
          { label: 'Negotiations', href: '/negotiations' },
          { label: 'QUO-001', href: '/quotations' },
          { label: 'OPP-001 Summit Adventures', href: '/opportunities' },
        ]}
        searchPlaceholder="Search records..."
      />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
        <PageFlowBar />

        {/* Title & Subtitle */}
        <div className="pt-1">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#252925] leading-tight">
            Negotiation Management
          </h1>
          <p className="text-[12px] sm:text-[13px] text-[#656665] mt-0.5">
            Linked Quotation: QUO-001 · OPP-001 Summit Adventures &nbsp;·&nbsp; Active revision: {rounds.length} · Save creates revision {nextRevisionNum}
          </p>
        </div>

        {/* Main Content Grid: 8 cols Left, 4 cols Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start min-w-0">
          {/* Left: History Table + Review Status Card */}
          <div className="col-span-1 lg:col-span-8 space-y-4 min-w-0 w-full">
            {/* Negotiation History Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                  Negotiation History
                </h3>
                <p className="text-[12px] text-[#656665] mt-0.5">
                  Previous revisions are read-only. Saved rounds cannot be edited. Client feedback is appended per version.
                </p>
              </div>

              <div className="border border-[#d1d6cd] rounded-[6px] overflow-hidden">
                <div className="overflow-x-auto w-full">
                  <table className="w-full min-w-[540px] text-left text-[13px]">
                    <thead>
                      <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                        <th className="px-4 font-medium w-16">Round</th>
                        <th className="px-4 font-medium w-28">Offered Price</th>
                        <th className="px-4 font-medium w-52">Terms</th>
                        <th className="px-4 font-medium">Client Feedback</th>
                        <th className="px-4 font-medium text-right w-28">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
                      {rounds.map((r) => (
                        <tr key={r.round} className="h-[48px]">
                          <td className="px-4 font-medium">{r.round}</td>
                          <td className="px-4 font-bold">{r.price}</td>
                          <td className="px-4">{r.terms}</td>
                          <td className="px-4 text-[#656665]">{r.feedback}</td>
                          <td className="px-4 text-right text-[#656665] text-[12px]">{r.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Review Status Card */}
            <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5">
              <h3 className="text-[16px] sm:text-[18px] font-bold text-[#252925]">
                Review Status — QUO-001 · OPP-001
              </h3>

              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-[#252925] font-medium">Discount Approval Tier:</span>
                {isAccepted ? (
                  <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approved &amp; Closing Authorized · {policy.approver}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-[#f0e7d8] text-[#735020] rounded-[4px] text-[12px] font-medium">
                    Pending · {policy.badgeLabel}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[#252925] font-medium">Legal &amp; Compliance:</span>
                  {!nonStandardLegal ? (
                    <span className="px-2.5 py-0.5 bg-[#e1e3de] text-[#252925] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-[#2a5d34]" />
                      Standard terms · No legal block
                    </span>
                  ) : legalStatus === 'Approved' ? (
                    <span className="px-2.5 py-0.5 bg-[#e5ede1] text-[#2a5d34] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Non-standard terms Approved by Legal
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 bg-[#f9e9e6] text-[#a12f2f] rounded-[4px] text-[12px] font-medium flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {legalStatus} · Order confirmation locked
                    </span>
                  )}
                </div>

                {nonStandardLegal && legalStatus !== 'Approved' && (
                  <button
                    type="button"
                    onClick={handleRecordLegalApproval}
                    className="px-3 py-1 rounded-[6px] bg-white border border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0] text-[12px] font-medium cursor-pointer transition-colors"
                  >
                    Record Legal Approval
                  </button>
                )}
              </div>

              {/* Legal Boundary Box */}
              <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-3.5 sm:p-4 flex items-start gap-2.5 text-[#2a5d34]">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-[12px] leading-relaxed">
                  <div className="font-bold text-[13px] mb-0.5">Legal Boundary</div>
                  External Legal provides standard contract templates and reviews non-standard terms. Order confirmation remains blocked until Legal approval is recorded.
                </div>
              </div>
            </div>
          </div>

          {/* Right: Record Revision Card */}
          <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3.5 min-w-0 w-full">
            <div>
              <h3 className="text-[18px] font-bold text-[#252925]">
                Record Revision {nextRevisionNum}
              </h3>
              <p className="text-[12px] text-[#656665] mt-1 leading-normal">
                Saving creates a new revision; previous revisions remain read-only. Discount decisions stay within S&RO.
              </p>
            </div>

            <form onSubmit={handleSaveRevision} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Revised Price
                </label>
                <input
                  type="text"
                  value={revisedPrice}
                  onChange={(e) => setRevisedPrice(e.target.value)}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  required
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Contact Method
                </label>
                <div className="relative">
                  <select
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value)}
                    className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 pr-8 text-[13px] text-[#252925] outline-none appearance-none cursor-pointer focus:border-[#2a5d34]"
                  >
                    <option value="Email + phone">Email + phone</option>
                    <option value="In-person meeting">In-person meeting</option>
                    <option value="Customer Portal">Customer Portal</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#252925] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Revised Terms
                </label>
                <input
                  type="text"
                  value={revisedTerms}
                  onChange={(e) => setRevisedTerms(e.target.value)}
                  className="w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]"
                  required
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#252925] mb-1">
                  Client Feedback *
                </label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full bg-white border border-[#d1d6cd] rounded-[8px] p-2.5 text-[13px] text-[#252925] outline-none resize-none leading-relaxed focus:border-[#2a5d34]"
                  required
                />
                <span className="block text-[11px] text-[#656665] mt-1">
                  Feedback is appended to this version; saved entries cannot be deleted.
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 h-[36px] bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Save Revision {nextRevisionNum}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/quotations')}
                  className="px-4 h-[36px] bg-white border border-[#d1d6cd] hover:bg-[#f4f5f4] text-[#252925] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleMarkAccepted}
                  disabled={rounds.length < 3 && !isAccepted}
                  className={`w-full h-[36px] rounded-[6px] text-[13px] font-medium transition-colors ${
                    rounds.length >= 3 || isAccepted
                      ? 'bg-[#2a5d34] hover:bg-[#224b2a] text-white cursor-pointer'
                      : 'bg-[#e1e3de] text-[#828c6f] cursor-not-allowed'
                  }`}
                >
                  {isAccepted ? '✓ Accepted and Sent to Closing' : 'Mark Accepted and Send to Closing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
