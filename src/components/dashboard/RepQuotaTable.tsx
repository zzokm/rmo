'use client';

import React from 'react';
import { useToast } from '@/components/ui/Toast';
import { exportScmDemandForecast } from '@/lib/export-scm';
import { Download } from 'lucide-react';

interface RepQuotaTableProps {
  rep?: string;
  branch?: string;
}

export function RepQuotaTable({ rep = 'All representatives', branch = 'All branches' }: RepQuotaTableProps) {
  const { toast } = useToast();

  const handleExport = () => {
    const count = exportScmDemandForecast({ filename: 'SCM_Demand_Forecast_Q4_2026.csv' });
    toast('SCM Demand Forecast Exported', {
      message: `Downloaded SCM_Demand_Forecast_Q4_2026.csv (${count} SKU projections synchronized).`,
      type: 'success',
    });
  };

  const repRows = [
    {
      name: 'Alex Morgan',
      quota: '$60,000',
      revenue: '$54,000',
      attainment: '90%',
      isTarget: rep === 'Alex Morgan' || branch === 'Denver',
    },
    {
      name: 'Jordan Lee',
      quota: '$50,000',
      revenue: '$41,400',
      attainment: '82.8%',
      isTarget: rep === 'Jordan Lee' || branch === 'Boulder',
    },
    {
      name: 'Sam Reyes',
      quota: '$40,000',
      revenue: '$33,000',
      attainment: '82.5%',
      isTarget: rep === 'Sam Reyes' || branch === 'Aspen',
    },
  ];

  // Pipeline forecast value based on filters
  let forecastVal = '$117,600';
  if (rep === 'Alex Morgan' || branch === 'Denver') forecastVal = '$48,500';
  else if (rep === 'Jordan Lee' || branch === 'Boulder') forecastVal = '$38,200';
  else if (rep === 'Sam Reyes' || branch === 'Aspen') forecastVal = '$30,900';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full lg:h-[196px]">
      {/* Left: Quota Attainment by Representative */}
      <div className="col-span-1 lg:col-span-8 bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden flex flex-col justify-between">
        <div className="px-4 py-3.5 border-b border-[#d1d6cd] flex items-center justify-between">
          <h3 className="text-[14px] font-medium text-[#252925]">
            Quota Attainment by Representative
          </h3>
          {(rep !== 'All representatives' || branch !== 'All branches') && (
            <span className="text-[11px] text-[#2a5d34] font-medium bg-[#e5ede1] px-2 py-0.5 rounded truncate max-w-[200px]">
              Active Filter: {rep !== 'All representatives' ? rep : branch}
            </span>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-between overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-[13px] sm:text-[14px]">
            <thead>
              <tr className="bg-[#e1e3de] text-[#252925] font-medium h-[35px]">
                <th className="px-4 font-medium">Rep</th>
                <th className="px-4 font-medium">Quota</th>
                <th className="px-4 font-medium">Closed-won revenue</th>
                <th className="px-4 font-medium">Attainment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d1d6cd] text-[#252925]">
              {repRows.map((r) => {
                const isSelected = r.isTarget && (rep !== 'All representatives' || branch !== 'All branches');
                return (
                  <tr
                    key={r.name}
                    className={`h-[35px] transition-colors ${
                      isSelected ? 'bg-[#e5ede1]/60 font-semibold' : ''
                    }`}
                  >
                    <td className="px-4 font-normal">{r.name}</td>
                    <td className="px-4 font-normal">{r.quota}</td>
                    <td className={`px-4 ${r.name === 'Alex Morgan' ? 'font-bold' : 'font-normal'}`}>
                      {r.revenue}
                    </td>
                    <td className="px-4 font-normal">{r.attainment}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Pipeline Forecast */}
      <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between min-h-[170px] lg:min-h-0">
        <div>
          <h3 className="text-[18px] font-bold text-[#252925]">
            Pipeline Forecast
          </h3>
          <div className="text-[28px] font-bold text-[#252925] tracking-tight mt-1">
            {forecastVal}
          </div>
          <p className="text-[11px] text-[#656665] mt-1.5 leading-tight">
            Expected revenue = deal value × close probability, summed per stage
          </p>
        </div>

        <div>
          <button
            onClick={handleExport}
            className="px-4 py-1.5 bg-white border border-[#252925] rounded-[6px] text-[13px] font-medium text-[#252925] hover:bg-[#f4f5f4] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#252925]" />
            <span>Export for SCM</span>
          </button>
        </div>
      </div>
    </div>
  );
}
