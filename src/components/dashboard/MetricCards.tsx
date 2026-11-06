'use client';

import React from 'react';

export function MetricCards() {
  const cards = [
    {
      title: 'Revenue',
      value: '$128,400',
      subtext: 'Current period',
    },
    {
      title: 'Open Pipeline',
      value: '$246,000',
      subtext: 'Current period',
    },
    {
      title: 'Lead Conversion',
      value: '32%',
      subtext: 'Leads → Opp.',
    },
    {
      title: 'Win Rate',
      value: '64%',
      subtext: '32 won / 18 lost',
    },
    {
      title: 'Quota Attainment',
      value: '86%',
      subtext: '$128.4k of $150k',
    },
    {
      title: 'Orders',
      value: '128',
      subtext: 'Current period',
    },
  ];

  return (
    <div className="grid grid-cols-6 gap-3.5 w-full">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-[8px] h-[138px] p-4 border border-[#d1d6cd] flex flex-col justify-between shadow-none"
        >
          <span className="text-[14px] font-medium text-[#252925]">
            {card.title}
          </span>

          <div className="my-auto">
            <span className="text-[28px] font-bold text-[#252925] tracking-tight leading-none block">
              {card.value}
            </span>
          </div>

          <span className="text-[12px] text-[#656665]">
            {card.subtext}
          </span>
        </div>
      ))}
    </div>
  );
}
