'use client';

import React from 'react';

interface MetricCardsProps {
  branch?: string;
  productLine?: string;
  rep?: string;
  dateRange?: string;
}

export function MetricCards({ branch = 'All branches', productLine = 'All product lines', rep = 'All representatives' }: MetricCardsProps) {
  // Base default metrics (exact 1:1 match with Figma design)
  let revenue = '$128,400';
  let pipeline = '$246,000';
  let conversion = '32%';
  let winRate = '64%';
  let quota = '86%';
  let quotaSub = '$128.4k of $150k';
  let orders = '128';

  // Dynamic calculation when filters apply
  if (rep === 'Alex Morgan' || (branch === 'Denver' && rep === 'All representatives' && productLine === 'All product lines')) {
    revenue = '$54,000';
    pipeline = '$105,000';
    conversion = '35%';
    winRate = '72%';
    quota = '90%';
    quotaSub = '$54.0k of $60k';
    orders = '54';
  } else if (rep === 'Jordan Lee' || (branch === 'Boulder' && rep === 'All representatives' && productLine === 'All product lines')) {
    revenue = '$41,400';
    pipeline = '$82,000';
    conversion = '30%';
    winRate = '62%';
    quota = '82.8%';
    quotaSub = '$41.4k of $50k';
    orders = '42';
  } else if (rep === 'Sam Reyes' || (branch === 'Aspen' && rep === 'All representatives' && productLine === 'All product lines')) {
    revenue = '$33,000';
    pipeline = '$59,000';
    conversion = '28%';
    winRate = '58%';
    quota = '82.5%';
    quotaSub = '$33.0k of $40k';
    orders = '32';
  } else if (productLine === 'Apparel') {
    revenue = '$58,400';
    pipeline = '$112,000';
    conversion = '34%';
    winRate = '68%';
    quota = '88%';
    quotaSub = '$58.4k of $66k';
    orders = '62';
  } else if (productLine === 'Footwear') {
    revenue = '$42,000';
    pipeline = '$78,000';
    conversion = '31%';
    winRate = '60%';
    quota = '84%';
    quotaSub = '$42.0k of $50k';
    orders = '40';
  } else if (productLine === 'Equipment') {
    revenue = '$28,000';
    pipeline = '$56,000';
    conversion = '29%';
    winRate = '59%';
    quota = '81%';
    quotaSub = '$28.0k of $34k';
    orders = '26';
  }

  const cards = [
    {
      title: 'Revenue',
      value: revenue,
      subtext: 'Current period',
    },
    {
      title: 'Open Pipeline',
      value: pipeline,
      subtext: 'Current period',
    },
    {
      title: 'Lead Conversion',
      value: conversion,
      subtext: 'Leads → Opp.',
    },
    {
      title: 'Win Rate',
      value: winRate,
      subtext: '32 won / 18 lost',
    },
    {
      title: 'Quota Attainment',
      value: quota,
      subtext: quotaSub,
    },
    {
      title: 'Orders',
      value: orders,
      subtext: 'Current period',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5 w-full">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-[8px] h-[120px] sm:h-[138px] p-3 sm:p-4 border border-[#d1d6cd] flex flex-col justify-between shadow-none transition-all hover:border-[#2a5d34]/60 overflow-hidden"
        >
          <span className="text-[13px] sm:text-[14px] font-medium text-[#252925] truncate">
            {card.title}
          </span>

          <div className="my-auto">
            <span className="text-[20px] xs:text-[24px] lg:text-[28px] font-bold text-[#252925] tracking-tight leading-none block truncate">
              {card.value}
            </span>
          </div>

          <span className="text-[11px] sm:text-[12px] text-[#656665] truncate">
            {card.subtext}
          </span>
        </div>
      ))}
    </div>
  );
}
