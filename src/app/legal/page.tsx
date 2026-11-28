'use client';

import React from 'react';
import { Header } from '@/components/layout/Header';
import { useRmoData } from '@/lib/useStorage';
import { CheckCircle2, Info, Scale, AlertTriangle } from 'lucide-react';

export default function LegalReviewInboxPage() {
  const { quotation } = useRmoData();
  const hasNonStandard = Boolean(quotation?.nonStandardLegalTerms);
  const legalStatus = quotation?.legalReviewStatus ?? (hasNonStandard ? 'Pending Legal Review' : 'Not Required');

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f5f4] select-none font-sans">
      <Header breadcrumb="Legal & Compliance / Legal Review Inbox" />

      <main className="w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a5d34] leading-tight">
              Legal Review Inbox
            </h1>
            <p className="text-[13px] text-[#656665] mt-1">
              External Legal &amp; Compliance workspace for reviewing non-standard commercial contract terms.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#e5ede1] text-[#2a5d34] text-xs font-semibold self-start">
            <Scale className="w-3.5 h-3.5" />
            Legal &amp; Compliance View
          </span>
        </div>

        <div className="bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-4 flex items-start gap-2.5 text-[#2a5d34]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-[12px] leading-relaxed">
            <span className="font-bold">Minimal Role Workspace:</span> External Legal &amp; Compliance users only see contract review queues and never access internal sales pipeline, leads, or margin controls.
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#d1d6cd] p-4 sm:p-5 space-y-3">
          <h2 className="text-[16px] font-bold text-[#252925]">Active Contract Review Queue</h2>

          {hasNonStandard ? (
            <div className="rounded-[8px] border border-[#d1d6cd] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f9faf9]">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#252925]">{quotation.id}</span>
                  <span className="text-xs text-[#656665]">· {quotation.customerName}</span>
                </div>
                <p className="text-xs text-[#656665]">
                  {quotation.legalNotes || 'Non-standard liability, warranty, or delivery terms flagged for review.'}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs font-semibold shrink-0 ${
                  legalStatus === 'Approved'
                    ? 'bg-[#e5ede1] text-[#2a5d34]'
                    : 'bg-[#f9e9e6] text-[#a12f2f]'
                }`}
              >
                {legalStatus === 'Approved' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {legalStatus}
              </span>
            </div>
          ) : (
            <div className="rounded-[8px] border border-[#e1e3de] bg-[#f4f5f4]/70 p-4 text-[13px] text-[#656665] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2a5d34] shrink-0" />
              <span>All active quotations currently use standard RMO contract templates. No non-standard clauses pending.</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
