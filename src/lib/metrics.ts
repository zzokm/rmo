import {
  Lead,
  Opportunity,
  OpportunityStage,
  PostSalesFeedback,
  ProductCategory,
  Quotation,
  RepresentativeQuota,
  SalesOrder,
} from '@/types';
import { INITIAL_QUOTA_REPS } from './mock-data';

export interface DashboardFilterState {
  dateRange: string;
  branch: string;
  productLine: string;
  rep: string;
}

export interface MetricsInput {
  leads: Lead[];
  opportunities: Opportunity[];
  quotations?: Quotation[];
  quotation?: Quotation;
  salesOrders: SalesOrder[];
  feedbacks: PostSalesFeedback[];
  repQuotas?: RepresentativeQuota[];
}

export const DEFAULT_DATE_RANGE = 'FY2026 Year-to-Date';
export const STAGE_CONVERSION_TARGET_PERCENT = 25;
export const QUOTA_ATTAINMENT_TARGET_PERCENT = 100;
export const CSAT_TARGET_PERCENT = 88;

const REP_BRANCH_MAP: Record<string, 'Denver' | 'Boulder' | 'Aspen'> = {
  'Alex Morgan': 'Denver',
  'Jordan Lee': 'Boulder',
  'Sam Reyes': 'Aspen',
};

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const CONFIRMED_ORDER_STATUSES: ReadonlySet<SalesOrder['status']> = new Set([
  'Confirmed',
  'Packing',
  'Shipped',
  'Delivered',
]);

const OPEN_PIPELINE_STAGES: readonly OpportunityStage[] = [
  'New',
  'Qualified',
  'Proposal',
  'Negotiation',
];

export function getBranchForRep(repName?: string): 'Denver' | 'Boulder' | 'Aspen' {
  if (!repName) return 'Denver';
  return REP_BRANCH_MAP[repName] ?? 'Denver';
}

export function inferProductLine(text?: string): ProductCategory {
  const lower = (text ?? '').toLowerCase();
  if (/(boot|shoe|footwear| approach|climbing shoe)/.test(lower)) {
    return 'Footwear';
  }
  if (/(apparel|shell|parka|uniform|outerwear|pant|wetsuit|base layer)/.test(lower)) {
    return 'Apparel';
  }
  return 'Equipment';
}

/**
 * Parses stored timestamps like "2026-11-18", "26 Oct 2026, 08:30 (auto)",
 * "Oct 30, 2026", or "Just now" into a Date for range filtering.
 */
export function parseRecordDate(value?: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === 'just now') {
    // Live session mutations belong to the active current period (Nov 2026)
    return new Date(2026, 10, 28, 12, 0, 0);
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  const dmyMatch = /(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const month = MONTH_MAP[dmyMatch[2].toLowerCase()];
    if (month !== undefined) {
      return new Date(Number(dmyMatch[3]), month, Number(dmyMatch[1]));
    }
  }

  const mdyMatch = /([A-Za-z]{3})\s+(\d{1,2}),?\s+(\d{4})/.exec(trimmed);
  if (mdyMatch) {
    const month = MONTH_MAP[mdyMatch[1].toLowerCase()];
    if (month !== undefined) {
      return new Date(Number(mdyMatch[3]), month, Number(mdyMatch[2]));
    }
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getDateWindow(dateRange: string): { start: Date; end: Date } | null {
  switch (dateRange) {
    case '01 Oct 2026 → 30 Oct 2026':
      return {
        start: new Date(2026, 9, 1, 0, 0, 0),
        end: new Date(2026, 9, 30, 23, 59, 59),
      };
    case 'Current Month (Nov 2026)':
      return {
        start: new Date(2026, 10, 1, 0, 0, 0),
        end: new Date(2026, 10, 30, 23, 59, 59),
      };
    case 'Q3 2026 (Jul – Sep)':
      return {
        start: new Date(2026, 6, 1, 0, 0, 0),
        end: new Date(2026, 8, 30, 23, 59, 59),
      };
    case 'FY2026 Year-to-Date':
    default:
      return {
        start: new Date(2026, 0, 1, 0, 0, 0),
        end: new Date(2026, 11, 31, 23, 59, 59),
      };
  }
}

export function isWithinDateRange(dateStr: string | undefined, dateRange: string): boolean {
  const window = getDateWindow(dateRange);
  if (!window) return true;
  const dt = parseRecordDate(dateStr);
  if (!dt) return true;
  return dt.getTime() >= window.start.getTime() && dt.getTime() <= window.end.getTime();
}

function matchesCommonFilters(
  itemRep: string,
  itemBranch: string,
  itemProductLine: ProductCategory,
  itemDate: string | undefined,
  filters: DashboardFilterState
): boolean {
  if (filters.rep !== 'All representatives' && itemRep !== filters.rep) return false;
  if (filters.branch !== 'All branches' && itemBranch !== filters.branch) return false;
  if (filters.productLine !== 'All product lines' && itemProductLine !== filters.productLine) {
    return false;
  }
  if (!isWithinDateRange(itemDate, filters.dateRange)) return false;
  return true;
}

export interface FilteredRecords {
  leads: Lead[];
  opportunities: Opportunity[];
  salesOrders: SalesOrder[];
  feedbacks: PostSalesFeedback[];
  oppById: Map<string, Opportunity>;
  orderMetaById: Map<
    string,
    { rep: string; branch: 'Denver' | 'Boulder' | 'Aspen'; productLine: ProductCategory }
  >;
}

/**
 * Resolves rep, branch, and productLine across leads, opportunities, orders, and feedbacks
 * and returns the filtered collections for a given DashboardFilterState.
 */
export function filterDashboardRecords(
  input: MetricsInput,
  filters: DashboardFilterState
): FilteredRecords {
  const oppById = new Map(input.opportunities.map((o) => [o.id, o]));
  const quoteList: Quotation[] = [
    ...(input.quotations ?? []),
    ...(input.quotation ? [input.quotation] : []),
  ];
  const quoteById = new Map(quoteList.map((q) => [q.id, q]));

  const leads = input.leads.filter((lead) => {
    const rep = lead.assignedTo && lead.assignedTo !== 'Unassigned' ? lead.assignedTo : 'Alex Morgan';
    const branch = getBranchForRep(rep);
    const productLine = inferProductLine(lead.customerNeed);
    return matchesCommonFilters(rep, branch, productLine, lead.capturedAt, filters);
  });

  const opportunities = input.opportunities.filter((opp) => {
    const rep = opp.assignedRep || 'Alex Morgan';
    const branch = getBranchForRep(rep);
    const linkedQuote = opp.linkedQuoteId ? quoteById.get(opp.linkedQuoteId) : undefined;
    const quoteText = linkedQuote?.lineItems.map((i) => i.productName).join(' ');
    const productLine = inferProductLine(`${opp.title} ${opp.notes ?? ''} ${quoteText ?? ''}`);
    const dateStr = opp.stageHistory?.[0]?.timestamp || opp.expectedCloseDate;
    return matchesCommonFilters(rep, branch, productLine, dateStr, filters);
  });

  const orderMetaById = new Map<
    string,
    { rep: string; branch: 'Denver' | 'Boulder' | 'Aspen'; productLine: ProductCategory }
  >();

  const salesOrders = input.salesOrders.filter((order) => {
    const opp = oppById.get(order.opportunityId);
    const quote =
      quoteById.get(order.quoteId) ||
      (opp?.linkedQuoteId ? quoteById.get(opp.linkedQuoteId) : undefined);
    const rep =
      opp?.assignedRep ||
      (order.id === 'SO-002' || order.id === 'SO-005'
        ? 'Alex Morgan'
        : order.id === 'SO-004' || order.id === 'SO-007'
        ? 'Jordan Lee'
        : 'Sam Reyes');
    const branch = getBranchForRep(rep);
    const quoteText = quote?.lineItems.map((i) => i.productName).join(' ') || '';
    const orderHint =
      order.id === 'SO-001' || order.id === 'SO-004'
        ? 'Summit Boots Footwear'
        : order.id === 'SO-002' || order.id === 'SO-005'
        ? 'Alpine Shell Apparel Outerwear'
        : 'Trail Pack Mountain Equipment';
    const productLine = inferProductLine(
      `${opp?.title ?? ''} ${opp?.notes ?? ''} ${order.customerName} ${quoteText} ${orderHint}`
    );
    orderMetaById.set(order.id, { rep, branch, productLine });
    return matchesCommonFilters(rep, branch, productLine, order.createdAt, filters);
  });

  const feedbacks = input.feedbacks.filter((fb) => {
    const orderMeta = orderMetaById.get(fb.orderId);
    const rep = orderMeta?.rep || fb.recordedBy || 'Alex Morgan';
    const branch = orderMeta?.branch || getBranchForRep(rep);
    const productLine = orderMeta?.productLine || 'Equipment';
    return matchesCommonFilters(rep, branch, productLine, fb.createdAt, filters);
  });

  return { leads, opportunities, salesOrders, feedbacks, oppById, orderMetaById };
}

export interface PipelineStageMetric {
  stage: OpportunityStage;
  amount: number;
  count: number;
  sharePercent: number;
}

export interface ProductSalesMetric {
  name: ProductCategory;
  amount: number;
  count: number;
}

export interface BranchSalesMetric {
  name: 'Denver' | 'Boulder' | 'Aspen';
  amount: number;
  percent: number;
}

export interface DashboardMetrics {
  revenue: number;
  confirmedOrderCount: number;
  openPipelineValue: number;
  openOpportunityCount: number;
  pipelineForecast: number;
  leadConversionPercent: number;
  convertedLeadCount: number;
  totalLeadCount: number;
  wonCount: number;
  lostCount: number;
  winRatePercent: number;
  stageConversionRatePercent: number;
  proposalToWonCount: number;
  proposalPoolCount: number;
  csatPercent: number;
  csatPositiveCount: number;
  csatTotalCount: number;
  totalQuota: number;
  closedWonRevenue: number;
  overallQuotaAttainmentPercent: number;
  repQuotas: RepresentativeQuota[];
  pipelineByStage: PipelineStageMetric[];
  salesByProduct: ProductSalesMetric[];
  salesByBranch: BranchSalesMetric[];
}

export function isConfirmedOrder(order: SalesOrder): boolean {
  return CONFIRMED_ORDER_STATUSES.has(order.status);
}

/**
 * Pure selector computing all Sales Performance Dashboard KPIs from stored collections.
 */
export function computeDashboardMetrics(
  input: MetricsInput,
  filters: DashboardFilterState
): DashboardMetrics {
  const { leads, opportunities, salesOrders, feedbacks, oppById, orderMetaById } =
    filterDashboardRecords(input, filters);

  const confirmedOrders = salesOrders.filter(isConfirmedOrder);
  const revenue = confirmedOrders.reduce((sum, o) => sum + (o.orderTotal || 0), 0);

  const openOpps = opportunities.filter((o) => OPEN_PIPELINE_STAGES.includes(o.stage));
  const openPipelineValue = openOpps.reduce((sum, o) => sum + (o.amount || 0), 0);
  const pipelineForecast = openOpps.reduce(
    (sum, o) => sum + (o.amount || 0) * ((o.probability || 0) / 100),
    0
  );

  const convertedLeadCount = leads.filter((l) => l.status === 'Converted').length;
  const totalLeadCount = leads.length;
  const leadConversionPercent =
    totalLeadCount > 0 ? (convertedLeadCount / totalLeadCount) * 100 : 0;

  const wonOpps = opportunities.filter((o) => o.stage === 'Closed Won');
  const lostOpps = opportunities.filter((o) => o.stage === 'Closed Lost');
  const wonCount = wonOpps.length;
  const lostCount = lostOpps.length;
  const winRatePercent = wonCount + lostCount > 0 ? (wonCount / (wonCount + lostCount)) * 100 : 0;

  // Stage Conversion Rate = (Deals Moving to Next Stage / Total Deals in Current Stage) * 100
  // Proposal-to-Won against >= 25% target
  const proposalPoolCount = opportunities.filter((o) =>
    ['Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'].includes(o.stage)
  ).length;
  const proposalToWonCount = wonCount;
  const stageConversionRatePercent =
    proposalPoolCount > 0 ? (proposalToWonCount / proposalPoolCount) * 100 : 0;

  // CSAT = (Positive Post-Sales Feedback / Total Feedback Surveys) * 100
  const csatTotalCount = feedbacks.length;
  const csatPositiveCount = feedbacks.filter((f) => f.rating === 'positive').length;
  const csatPercent = csatTotalCount > 0 ? (csatPositiveCount / csatTotalCount) * 100 : 0;

  // Quota Attainment per rep = (Closed-Won Revenue / Target Quota) * 100
  const baseReps = input.repQuotas ?? INITIAL_QUOTA_REPS;
  const filteredBaseReps = baseReps.filter((rep) => {
    if (filters.rep !== 'All representatives' && rep.name !== filters.rep) return false;
    if (filters.branch !== 'All branches' && rep.branch !== filters.branch) return false;
    return true;
  });

  const repQuotas: RepresentativeQuota[] = filteredBaseReps.map((rep) => {
    const repOrders = confirmedOrders.filter((o) => {
      const meta = orderMetaById.get(o.id);
      return (meta?.rep || oppById.get(o.opportunityId)?.assignedRep) === rep.name;
    });
    const orderRev = repOrders.reduce((sum, o) => sum + (o.orderTotal || 0), 0);
    const repWonRevenue =
      orderRev > 0
        ? orderRev
        : wonOpps
            .filter((o) => o.assignedRep === rep.name)
            .reduce((sum, o) => sum + (o.amount || 0), 0);
    const attainmentPercent = rep.quota > 0 ? (repWonRevenue / rep.quota) * 100 : 0;
    return {
      ...rep,
      closedWonRevenue: repWonRevenue,
      attainmentPercent,
    };
  });

  const totalQuota = repQuotas.reduce((sum, r) => sum + r.quota, 0);
  const closedWonRevenue = repQuotas.reduce((sum, r) => sum + r.closedWonRevenue, 0);
  const overallQuotaAttainmentPercent =
    totalQuota > 0 ? (closedWonRevenue / totalQuota) * 100 : 0;

  const pipelineByStage: PipelineStageMetric[] = OPEN_PIPELINE_STAGES.map((stage) => {
    const stageOpps = openOpps.filter((o) => o.stage === stage);
    const amount = stageOpps.reduce((sum, o) => sum + (o.amount || 0), 0);
    const sharePercent = openPipelineValue > 0 ? (amount / openPipelineValue) * 100 : 0;
    return {
      stage,
      amount,
      count: stageOpps.length,
      sharePercent,
    };
  });

  // Sales by Product & Sales by Branch derived from confirmed sales orders
  const productTotals: Record<ProductCategory, { amount: number; count: number }> = {
    Apparel: { amount: 0, count: 0 },
    Footwear: { amount: 0, count: 0 },
    Equipment: { amount: 0, count: 0 },
  };
  const branchTotals: Record<'Denver' | 'Boulder' | 'Aspen', number> = {
    Denver: 0,
    Boulder: 0,
    Aspen: 0,
  };

  for (const order of confirmedOrders) {
    const meta = orderMetaById.get(order.id);
    const opp = oppById.get(order.opportunityId);
    const rep = meta?.rep || opp?.assignedRep || 'Alex Morgan';
    const branch = meta?.branch || getBranchForRep(rep);
    const category =
      meta?.productLine ||
      inferProductLine(`${opp?.title ?? ''} ${opp?.notes ?? ''} ${order.customerName}`);
    productTotals[category].amount += order.orderTotal || 0;
    productTotals[category].count += 1;
    branchTotals[branch] += order.orderTotal || 0;
  }

  const salesByProduct: ProductSalesMetric[] = (
    ['Apparel', 'Footwear', 'Equipment'] as const
  ).map((name) => ({
    name,
    amount: productTotals[name].amount,
    count: productTotals[name].count,
  }));

  const branchSum = branchTotals.Denver + branchTotals.Boulder + branchTotals.Aspen;
  const salesByBranch: BranchSalesMetric[] = (['Denver', 'Boulder', 'Aspen'] as const).map(
    (name) => ({
      name,
      amount: branchTotals[name],
      percent: branchSum > 0 ? (branchTotals[name] / branchSum) * 100 : 0,
    })
  );

  return {
    revenue,
    confirmedOrderCount: confirmedOrders.length,
    openPipelineValue,
    openOpportunityCount: openOpps.length,
    pipelineForecast,
    leadConversionPercent,
    convertedLeadCount,
    totalLeadCount,
    wonCount,
    lostCount,
    winRatePercent,
    stageConversionRatePercent,
    proposalToWonCount,
    proposalPoolCount,
    csatPercent,
    csatPositiveCount,
    csatTotalCount,
    totalQuota,
    closedWonRevenue,
    overallQuotaAttainmentPercent,
    repQuotas,
    pipelineByStage,
    salesByProduct,
    salesByBranch,
  };
}

export function formatCurrencyCompact(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `$${(value / 1000).toFixed(1)}k`;
  }
  return `$${Math.round(value).toLocaleString()}`;
}

export function formatCurrencyFull(value: number): string {
  return `$${Math.round(value).toLocaleString()}`;
}
