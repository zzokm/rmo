'use client';

import React from 'react';
import { useToast } from '@/components/ui/Toast';
import { exportWarehouseDemandForecast } from '@/lib/export-warehouse';
import {
  DashboardMetrics,
  QUOTA_ATTAINMENT_TARGET_PERCENT,
  formatCurrencyFull,
} from '@/lib/metrics';

interface RepQuotaTableProps {
  metrics: DashboardMetrics;
  rep?: string;
  branch?: string;
}

export function RepQuotaTable({
  metrics,
  rep = 'All representatives',
  branch = 'All branches',
}: RepQuotaTableProps) {
  const { toast } = useToast();

  const handleExport = () => {
    const count = exportWarehouseDemandForecast({ filename: 'Warehouse_Demand_Forecast_Q4_2026.csv' });
    toast('Warehouse Demand Forecast Exported', {
      message: `Downloaded Warehouse_Demand_Forecast_Q4_2026.csv (${count} SKU projections synchronized).`,
      type: 'success',
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full lg:min-h-[196px] min-w-0">
      {/* Left: Quota Attainment by Representative */}
      <div className="col-span-1 lg:col-span-8 bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden flex flex-col justify-between min-w-0">
        <div className="px-4 py-3.5 border-b border-[#d1d6cd] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-medium text-[#252925]">
              Quota Attainment by Representative
            </h3>
            <span className="text-[11px] text-[#656665]">
              Target ≥{QUOTA_ATTAINMENT_TARGET_PERCENT}%
            </span>
          </div>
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
              {metrics.repQuotas.map((r) => {
                const isSelected =
                  (rep !== 'All representatives' && r.name === rep) ||
                  (branch !== 'All branches' && r.branch === branch);
                const meetsTarget = r.attainmentPercent >= QUOTA_ATTAINMENT_TARGET_PERCENT;
                return (
                  <tr
                    key={r.repId}
                    className={`h-[35px] transition-colors ${
                      isSelected ? 'bg-[#e5ede1]/60 font-semibold' : ''
                    }`}
                  >
                    <td className="px-4 font-normal">{r.name}</td>
                    <td className="px-4 font-normal">{formatCurrencyFull(r.quota)}</td>
                    <td className="px-4 font-normal">{formatCurrencyFull(r.closedWonRevenue)}</td>
                    <td className={`px-4 font-medium ${meetsTarget ? 'text-[#2a5d34]' : 'text-[#252925]'}`}>
                      {r.attainmentPercent.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Pipeline Forecast */}
      <div className="col-span-1 lg:col-span-4 bg-white rounded-[8px] border border-[#d1d6cd] p-5 flex flex-col justify-between min-h-[170px] lg:min-h-0 min-w-0">
        <div>
          <h3 className="text-[18px] font-bold text-[#252925]">
            Pipeline Forecast
          </h3>
          <div
            data-testid="pipeline-forecast-value"
            className="text-[28px] font-bold text-[#252925] tracking-tight mt-1"
          >
            {formatCurrencyFull(metrics.pipelineForecast)}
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
            Export for Warehouse
          </button>
        </div>
      </div>
    </div>
  );
}
