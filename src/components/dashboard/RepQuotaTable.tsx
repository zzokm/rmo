import React from 'react';
import { INITIAL_QUOTA_REPS } from '@/lib/mock-data';

export function RepQuotaTable() {
  return (
    <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
        <div>
          <h3 className="text-sm font-bold text-[#252925]">Quota Attainment by Representative</h3>
          <p className="text-xs text-[#656665] mt-0.5">Individual closed-won performance against target</p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#eef6f0] text-[#2a5d34] border border-[#cbe4d1]">
          Team Attainment: 86.0%
        </span>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#e1e3de] text-[#828c6f] font-semibold">
              <th className="pb-2.5">Representative</th>
              <th className="pb-2.5">Quota Target</th>
              <th className="pb-2.5">Closed-Won Revenue</th>
              <th className="pb-2.5">Attainment</th>
              <th className="pb-2.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4f5f4]">
            {INITIAL_QUOTA_REPS.map((rep) => (
              <tr key={rep.repId} className="hover:bg-[#f4f5f4]/50 transition-colors">
                <td className="py-3 font-semibold text-[#252925] flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#f4f5f4] border border-[#e1e3de] flex items-center justify-center text-[10px] text-[#2a5d34] font-bold">
                    {rep.name[0]}
                  </span>
                  <span>{rep.name}</span>
                </td>
                <td className="py-3 text-[#656665] font-medium">${rep.quota.toLocaleString()}</td>
                <td className="py-3 font-bold text-[#252925]">${rep.closedWonRevenue.toLocaleString()}</td>
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-[#f4f5f4] rounded-full overflow-hidden border border-[#e1e3de]">
                      <div
                        className="h-full bg-[#2a5d34] rounded-full"
                        style={{ width: `${Math.min(rep.attainmentPercent, 100)}%` }}
                      />
                    </div>
                    <span className="font-bold text-[#252925]">{rep.attainmentPercent}%</span>
                  </div>
                </td>
                <td className="py-3 text-right">
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#eef6f0] text-[#2a5d34] border border-[#cbe4d1]">
                    On Track
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

