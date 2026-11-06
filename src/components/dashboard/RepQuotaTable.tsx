'use client';

import React from 'react';
import { useToast } from '@/components/ui/Toast';

export function RepQuotaTable() {
  const { toast } = useToast();

  const handleExport = () => {
    toast('SCM Export Ready', {
      message: 'Demand planning forecast payload synced to SCM module.',
      type: 'success',
    });
  };

  return (
    <div className="grid grid-cols-12 gap-4 w-full h-[196px]">
      {/* Left: Quota Attainment by Representative (8 cols ~ 652px) */}
      <div className="col-span-8 bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden flex flex-col justify-between">
        <div className="px-4 py-3.5 border-b border-[#d1d6cd]">
          <h3 className="text-[14px] font-medium text-[#252925]">
            Quota Attainment by Representative
          </h3>
        </div>

        <div className="flex-1 flex flex-col justify-between">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                <th className="px-4 font-medium">Rep</th>
                <th className="px-4 font-medium">Quota</th>
                <th className="px-4 font-medium">Closed-won revenue</th>
                <th className="px-4 font-medium">Attainment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
              <tr className="h-[35px]">
                <td className="px-4 font-normal">Alex Morgan</td>
                <td className="px-4 font-normal">$60,000</td>
                <td className="px-4 font-bold">$54,000</td>
                <td className="px-4 font-normal">90%</td>
              </tr>
              <tr className="h-[35px]">
                <td className="px-4 font-normal">Jordan Lee</td>
                <td className="px-4 font-normal">$50,000</td>
                <td className="px-4 font-normal">$41,400</td>
                <td className="px-4 font-normal">82.8%</td>
              </tr>
              <tr className="h-[35px]">
                <td className="px-4 font-normal">Sam Reyes</td>
                <td className="px-4 font-normal">$40,000</td>
                <td className="px-4 font-normal">$33,000</td>
                <td className="px-4 font-normal">82.5%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Pipeline Forecast (4 cols ~ 378px) */}
      <div className="col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-[18px] font-bold text-[#252925]">
            Pipeline Forecast
          </h3>
          <div className="text-[28px] font-bold text-[#252925] tracking-tight mt-1">
            $117,600
          </div>
          <p className="text-[11px] text-[#656665] mt-1.5 leading-tight">
            Expected revenue = deal value × close probability, summed per stage
          </p>
        </div>

        <div>
          <button
            onClick={handleExport}
            className="px-4 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer"
          >
            Export for SCM
          </button>
        </div>
      </div>
    </div>
  );
}
