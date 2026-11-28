'use client';

import React from 'react';
import { Download, CheckCircle2 } from 'lucide-react';
import { useToast } from '../ui/Toast';

export function PipelineChart() {
  const { toast } = useToast();

  const stages = [
    { name: 'New', amount: '$36k', count: 4, width: '15%', color: 'bg-[#828c6f]' },
    { name: 'Qualified', amount: '$54k', count: 5, width: '22%', color: 'bg-[#5b7352]' },
    { name: 'Proposal', amount: '$66k', count: 4, width: '27%', color: 'bg-[#3b6b3e]' },
    { name: 'Negotiation', amount: '$90k', count: 5, width: '36%', color: 'bg-[#2a5d34]' },
  ];

  const handleExportWarehouse = () => {
    toast('Export for Warehouse Generated', {
      message: 'Pipeline demand matrix (Nov–Dec 2026) dispatched to Warehouse logistics team.',
      type: 'success',
    });
  };

  return (
    <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#e1e3de] gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-[#252925]">Pipeline by Stage</h3>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f4f5f4] text-[#252925] border border-[#e1e3de] font-medium">
              Closed deals: 32 won · 18 lost
            </span>
          </div>
          <p className="text-xs text-[#656665] mt-1">
            Total active pipeline value: <span className="font-semibold text-[#252925]">$246,000</span> across 18 qualified opportunities
          </p>
        </div>

        <button
          onClick={handleExportWarehouse}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#2a5d34] hover:bg-[#234d2a] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export for Warehouse</span>
        </button>
      </div>

      {/* Visual Pipeline Bar */}
      <div className="mt-6">
        <div className="h-6 w-full rounded-lg overflow-hidden flex bg-[#f4f5f4] p-0.5 gap-0.5 border border-[#e1e3de]">
          {stages.map((st) => (
            <div
              key={st.name}
              style={{ width: st.width }}
              className={`${st.color} h-full rounded flex items-center justify-center text-[10px] font-bold text-white transition-all`}
              title={`${st.name}: ${st.amount}`}
            >
              <span className="hidden sm:inline">{st.amount}</span>
            </div>
          ))}
        </div>

        {/* Legend & Stage breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
          {stages.map((st) => (
            <div key={st.name} className="p-3 rounded-lg bg-[#f4f5f4]/80 border border-[#e1e3de]">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${st.color}`} />
                <span className="text-xs font-semibold text-[#252925]">{st.name}</span>
              </div>
              <div className="text-lg font-bold text-[#252925] mt-1">{st.amount}</div>
              <div className="text-[11px] text-[#656665]">{st.count} opportunities</div>
            </div>
          ))}
        </div>
      </div>

      {/* Pipeline Forecast Highlight */}
      <div className="mt-6 p-4 rounded-xl bg-[#eef6f0] border border-[#cbe4d1] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#2a5d34] text-white flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-4 h-4 text-[#d9c3a6]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#252925] uppercase tracking-wider">
                Pipeline Forecast
              </span>
              <span className="text-xs font-extrabold text-[#2a5d34]">$117,600</span>
            </div>
            <p className="text-xs text-[#252925]/80 mt-0.5">
              Expected revenue = deal value × close probability, summed per stage
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-[#252925] shrink-0">
          <div className="px-3 py-1.5 rounded-md bg-white border border-[#cbe4d1] text-center">
            <span className="text-[10px] text-[#828c6f] block">Probability-Weighted</span>
            <span className="font-bold text-[#2a5d34]">47.8% of Total</span>
          </div>
        </div>
      </div>
    </div>
  );
}

