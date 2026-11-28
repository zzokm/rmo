'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Lead } from '@/types';

interface RecentLeadsTableProps {
  leads: Lead[];
}

export function RecentLeadsTable({ leads }: RecentLeadsTableProps) {
  const displayLeads = leads.slice(0, 5);

  const getStatusTone = (status: Lead['status']) => {
    switch (status) {
      case 'Converted':
        return 'success';
      case 'Assigned':
        return 'primary';
      case 'Qualified':
        return 'info';
      case 'New':
        return 'warning';
      case 'Contacted':
        return 'info';
      case 'Unqualified':
        return 'error';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
        <div>
          <h3 className="text-sm font-bold text-[#252925]">Recent Lead Records</h3>
          <p className="text-xs text-[#656665] mt-0.5">Inbound opportunities requiring qualification</p>
        </div>
        <Link
          href="/leads"
          className="text-xs font-semibold text-[#2a5d34] hover:underline flex items-center gap-1"
        >
          <span>View All Leads</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#e1e3de] text-[#828c6f] font-semibold">
              <th className="pb-2.5">Lead Name</th>
              <th className="pb-2.5">Source</th>
              <th className="pb-2.5">Status</th>
              <th className="pb-2.5">Owner / Rep</th>
              <th className="pb-2.5">Est. Value</th>
              <th className="pb-2.5 text-right">Captured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4f5f4]">
            {displayLeads.map((lead) => (
              <tr key={lead.id} className="hover:bg-[#f4f5f4]/50 transition-colors">
                <td className="py-3 font-semibold text-[#252925]">
                  <Link href="/leads" className="hover:text-[#2a5d34] hover:underline">
                    {lead.id} · {lead.name}
                  </Link>
                </td>
                <td className="py-3 text-[#656665]">{lead.source}</td>
                <td className="py-3">
                  <Badge tone={getStatusTone(lead.status)} size="sm">
                    {lead.status}
                  </Badge>
                </td>
                <td className="py-3 font-medium text-[#252925]">{lead.assignedTo}</td>
                <td className="py-3 font-bold text-[#252925]">${lead.estimatedValue.toLocaleString()}</td>
                <td className="py-3 text-right text-[#828c6f]">{lead.capturedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

