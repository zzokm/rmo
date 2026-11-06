import React from 'react';

export function ProductBranchCharts() {
  const products = [
    { name: 'Apparel', amount: '$58.4k', share: 45.5, color: '#2a5d34' },
    { name: 'Footwear', amount: '$42.0k', share: 32.7, color: '#5b7352' },
    { name: 'Equipment', amount: '$28.0k', share: 21.8, color: '#828c6f' },
  ];

  const branches = [
    { name: 'Denver (HQ)', amount: '$54.0k', count: 54, color: '#2a5d34' },
    { name: 'Boulder', amount: '$41.4k', count: 42, color: '#5b7352' },
    { name: 'Aspen', amount: '$33.0k', count: 32, color: '#828c6f' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Sales by Product */}
      <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
            <h3 className="text-sm font-bold text-[#252925]">Sales by Product</h3>
            <span className="text-xs text-[#828c6f] font-medium">Selected period</span>
          </div>

          <div className="mt-5 space-y-4">
            {products.map((p) => (
              <div key={p.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#252925]">{p.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#252925]">{p.amount}</span>
                    <span className="text-[#828c6f] text-[11px]">({p.share}%)</span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-[#f4f5f4] rounded-full overflow-hidden border border-[#e1e3de]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${p.share}%`, backgroundColor: p.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#f4f5f4] flex items-center justify-between text-xs">
          <span className="text-[#656665]">Total Product Volume</span>
          <span className="font-bold text-[#2a5d34] text-sm">$128,400</span>
        </div>
      </div>

      {/* Sales by Branch */}
      <div className="bg-white rounded-xl border border-[#e1e3de] p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-[#e1e3de]">
            <h3 className="text-sm font-bold text-[#252925]">Sales by Branch</h3>
            <span className="text-xs text-[#828c6f] font-medium">Regional distribution</span>
          </div>

          <div className="mt-5 space-y-4">
            {branches.map((b) => (
              <div key={b.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#252925]">{b.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#252925]">{b.amount}</span>
                    <span className="text-[#828c6f] text-[11px]">{b.count}%</span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-[#f4f5f4] rounded-full overflow-hidden border border-[#e1e3de]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(parseFloat(b.amount.replace('$', '').replace('k', '')) / 128.4) * 100}%`, backgroundColor: b.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#f4f5f4] flex items-center justify-between text-xs">
          <span className="text-[#656665]">Aggregate Regional Total</span>
          <span className="font-bold text-[#2a5d34] text-sm">$128.4k Total</span>
        </div>
      </div>
    </div>
  );
}

