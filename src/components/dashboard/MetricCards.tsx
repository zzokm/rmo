'use client';

import React from 'react';
import {
  CSAT_TARGET_PERCENT,
  DashboardMetrics,
  QUOTA_ATTAINMENT_TARGET_PERCENT,
  STAGE_CONVERSION_TARGET_PERCENT,
  formatCurrencyCompact,
  formatCurrencyFull,
} from '@/lib/metrics';

interface MetricCardsProps {
  metrics: DashboardMetrics;
}

export function MetricCards({ metrics }: MetricCardsProps) {
  const stageMeetsTarget = metrics.stageConversionRatePercent >= STAGE_CONVERSION_TARGET_PERCENT;
  const quotaMeetsTarget = metrics.overallQuotaAttainmentPercent >= QUOTA_ATTAINMENT_TARGET_PERCENT;
  const csatMeetsTarget = metrics.csatPercent >= CSAT_TARGET_PERCENT;

  const cards = [
    {
      testId: 'kpi-card-revenue',
      title: 'Revenue',
      value: formatCurrencyFull(metrics.revenue),
      subtext: `${metrics.confirmedOrderCount} confirmed orders`,
      valueTone: 'text-[#252925]',
    },
    {
      testId: 'kpi-card-pipeline',
      title: 'Open Pipeline',
      value: formatCurrencyFull(metrics.openPipelineValue),
      subtext: `${metrics.openOpportunityCount} open opportunities`,
      valueTone: 'text-[#252925]',
    },
    {
      testId: 'kpi-card-stage-conversion',
      title: 'Stage Conversion',
      value: `${metrics.stageConversionRatePercent.toFixed(1)}%`,
      subtext: `${metrics.proposalToWonCount}/${metrics.proposalPoolCount} Proposal→Won · Target ≥${STAGE_CONVERSION_TARGET_PERCENT}%`,
      valueTone: stageMeetsTarget ? 'text-[#2a5d34]' : 'text-[#8b5a19]',
    },
    {
      testId: 'kpi-card-win-rate',
      title: 'Win Rate',
      value: `${metrics.winRatePercent.toFixed(0)}%`,
      subtext: `${metrics.wonCount} won / ${metrics.lostCount} lost`,
      valueTone: 'text-[#252925]',
    },
    {
      testId: 'kpi-card-quota',
      title: 'Quota Attainment',
      value: `${metrics.overallQuotaAttainmentPercent.toFixed(1)}%`,
      subtext: `${formatCurrencyCompact(metrics.closedWonRevenue)} of ${formatCurrencyCompact(metrics.totalQuota)} · Target ≥${QUOTA_ATTAINMENT_TARGET_PERCENT}%`,
      valueTone: quotaMeetsTarget ? 'text-[#2a5d34]' : 'text-[#252925]',
    },
    {
      testId: 'kpi-card-csat',
      title: 'CSAT Score',
      value: `${metrics.csatPercent.toFixed(1)}%`,
      subtext: `${metrics.csatPositiveCount}/${metrics.csatTotalCount} positive · Target ≥${CSAT_TARGET_PERCENT}%`,
      valueTone: csatMeetsTarget ? 'text-[#2a5d34]' : 'text-[#a12f2f]',
    },
    {
      testId: 'kpi-card-orders',
      title: 'Orders',
      value: String(metrics.confirmedOrderCount),
      subtext: 'Confirmed & delivered',
      valueTone: 'text-[#252925]',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3 w-full">
      {cards.map((card) => (
        <div
          key={card.title}
          data-testid={card.testId}
          className="bg-white rounded-[8px] h-[120px] sm:h-[138px] p-3 sm:p-3.5 border border-[#d1d6cd] flex flex-col justify-between shadow-none transition-all hover:border-[#2a5d34]/60 overflow-hidden"
        >
          <span className="text-[12px] sm:text-[13px] font-medium text-[#252925] truncate">
            {card.title}
          </span>

          <div className="my-auto">
            <span
              data-testid={`${card.testId}-value`}
              className={`text-[20px] xs:text-[22px] lg:text-[24px] font-bold tracking-tight leading-none block truncate ${card.valueTone}`}
            >
              {card.value}
            </span>
          </div>

          <span className="text-[11px] text-[#656665] truncate" title={card.subtext}>
            {card.subtext}
          </span>
        </div>
      ))}
    </div>
  );
}
