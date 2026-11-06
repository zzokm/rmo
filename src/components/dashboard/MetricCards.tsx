import React from 'react';
import { DollarSign, Target, TrendingUp, CheckCircle, Award, ShoppingCart } from 'lucide-react';

interface MetricCardsProps {
  revenue?: number;
  openPipeline?: number;
  conversionRate?: number;
  wonRate?: number;
  quotaAttainment?: number;
  ordersCount?: number;
}

export function MetricCards({
  revenue = 128400,
  openPipeline = 246000,
  conversionRate = 32,
  wonRate = 64,
  quotaAttainment = 86,
  ordersCount = 128,
}: MetricCardsProps) {
  const cards = [
    {
      title: 'Revenue',
      value: `$${revenue.toLocaleString()}`,
      subtext: 'Current period',
      icon: DollarSign,
      tone: 'primary',
      change: '+12.4% vs last period',
    },
    {
      title: 'Open Pipeline',
      value: `$${openPipeline.toLocaleString()}`,
      subtext: '4 active stages',
      icon: Target,
      tone: 'neutral',
      change: '18 open opportunities',
    },
    {
      title: 'Lead Conversion',
      value: `${conversionRate}%`,
      subtext: 'Inbound to qualified',
      icon: TrendingUp,
      tone: 'success',
      change: '+4.2% MoM',
    },
    {
      title: 'Closed Won / Lost',
      value: `${wonRate}%`,
      subtext: '32 won · 18 lost',
      icon: CheckCircle,
      tone: 'success',
      change: '50 total closed deals',
    },
    {
      title: 'Quota Attainment',
      value: `${quotaAttainment}%`,
      subtext: 'Target $150,000',
      icon: Award,
      tone: 'primary',
      change: '$128.4k of target',
    },
    {
      title: 'Orders',
      value: `${ordersCount}`,
      subtext: 'Completed & in-transit',
      icon: ShoppingCart,
      tone: 'neutral',
      change: '98% on-time fulfillment',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-white rounded-xl p-4 border border-[#e1e3de] shadow-xs flex flex-col justify-between hover:border-[#2a5d34]/40 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#656665]">{card.title}</span>
              <div className="w-7 h-7 rounded-lg bg-[#f4f5f4] flex items-center justify-center text-[#2a5d34]">
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-2">
              <div className="text-2xl font-bold text-[#252925] tracking-tight">{card.value}</div>
              <div className="text-[11px] font-medium text-[#828c6f] mt-0.5">{card.subtext}</div>
            </div>

            <div className="mt-3 pt-2 border-t border-[#f4f5f4] text-[10px] text-[#656665]">
              {card.change}
            </div>
          </div>
        );
      })}
    </div>
  );
}

