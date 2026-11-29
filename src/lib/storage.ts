'use client';

import {
  AuthUser,
  Lead,
  LeadStatus,
  Opportunity,
  OpportunityStageHistoryEntry,
  Quotation,
  QuotationRevision,
  NegotiationRound,
  SalesOrder,
  CancellationRefundRequest,
  ProductItem,
  PromotionalRule,
  BudgetRequest,
  NotificationItem,
  LegalReview,
  DailySummary,
  DiscountApproval,
  DiscountBudgetTracker,
  PostSalesFeedback,
  FeedbackRating,
  WarehouseReservation,
  CustomerLoyaltyAccount,
  SalesForecast,
} from '@/types';
import { isValidUserRole } from './auth';
import { canTransition, formatStageTimestamp } from './pipeline';
import {
  INITIAL_LEADS,
  INITIAL_OPPORTUNITIES,
  INITIAL_QUOTATION,
  INITIAL_QUOTATIONS,
  INITIAL_QUOTATION_REVISIONS,
  INITIAL_NEGOTIATION_ROUNDS,
  INITIAL_SALES_ORDERS,
  INITIAL_CANCELLATIONS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_RULES,
  INITIAL_BUDGET,
  INITIAL_NOTIFICATIONS,
  INITIAL_DAILY_SUMMARIES,
  INITIAL_FEEDBACKS,
  INITIAL_RESERVATIONS,
  INITIAL_DISCOUNT_BUDGET,
  INITIAL_APPROVALS,
  INITIAL_CUSTOMERS_LOYALTY,
  INITIAL_FORECASTS,
  INITIAL_LEGAL_REVIEWS,
} from './mock-data';
import {
  buildInitialLineItemsForOpportunity,
  createSnapshotFromQuotation,
  getDefaultValidityDates,
  getNextQuotationId,
  isQuotationActiveForOpportunity,
} from './quotations';
import { notify, resolveFor } from './notifications';

export type { AuthUser };

const STORAGE_KEYS = {
  AUTH: 'rmo_auth_user',
  LEADS: 'rmo_leads_data_v2',
  OPPORTUNITIES: 'rmo_opps_data_v2',
  LEGACY_QUOTATION: 'rmo_quote_data_v2',
  QUOTATIONS: 'rmo_quotations_v3',
  QUOTATION_REVISIONS: 'rmo_quotation_revisions_v1',
  NEGOTIATIONS: 'rmo_negotiations_data_v2',
  SALES_ORDERS: 'rmo_sales_orders_data_v2',
  CANCELLATIONS: 'rmo_cancellations_data_v2',
  PRODUCTS: 'rmo_products_data_v2',
  PROMO_RULES: 'rmo_promo_rules_data_v2',
  BUDGET: 'rmo_budget_data_v2',
  NOTIFICATIONS: 'rmo_notifications_v1',
  LEGAL_REVIEWS: 'rmo_legal_v1',
  SUMMARIES: 'rmo_summaries_v1',
  FEEDBACKS: 'rmo_feedback_v1',
  RESERVATIONS: 'rmo_reservations_v1',
  DISCOUNT_BUDGET: 'rmo_discount_budget_v1',
  APPROVALS: 'rmo_approvals_v1',
  CUSTOMERS_LOYALTY: 'rmo_customers_v1',
  FORECASTS: 'rmo_forecasts_v1',
};

export const DATASET_VERSION_KEY = 'rmo_dataset_version';
export const CURRENT_DATASET_VERSION = 'v4_complete';

export const ensureStorageVersion = () => {
  if (typeof window === 'undefined') return;
  const version = localStorage.getItem(DATASET_VERSION_KEY);
  if (version !== CURRENT_DATASET_VERSION) {
    const auth = localStorage.getItem(STORAGE_KEYS.AUTH);
    const navHistory = localStorage.getItem('rmo_nav_history');
    const sidebar = localStorage.getItem('rmo_sidebar_collapsed');

    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(INITIAL_LEADS));
    localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(INITIAL_OPPORTUNITIES));
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(INITIAL_QUOTATIONS));
    localStorage.setItem(
      STORAGE_KEYS.QUOTATION_REVISIONS,
      JSON.stringify(INITIAL_QUOTATION_REVISIONS)
    );
    localStorage.removeItem(STORAGE_KEYS.LEGACY_QUOTATION);
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(INITIAL_NEGOTIATION_ROUNDS));
    localStorage.setItem(STORAGE_KEYS.SALES_ORDERS, JSON.stringify(INITIAL_SALES_ORDERS));
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(INITIAL_CANCELLATIONS));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.PROMO_RULES, JSON.stringify(INITIAL_PROMO_RULES));
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(INITIAL_BUDGET));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.LEGAL_REVIEWS, JSON.stringify(INITIAL_LEGAL_REVIEWS));
    localStorage.setItem(STORAGE_KEYS.SUMMARIES, JSON.stringify(INITIAL_DAILY_SUMMARIES));
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(INITIAL_FEEDBACKS));
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(INITIAL_RESERVATIONS));
    localStorage.setItem(STORAGE_KEYS.DISCOUNT_BUDGET, JSON.stringify(INITIAL_DISCOUNT_BUDGET));
    localStorage.setItem(STORAGE_KEYS.APPROVALS, JSON.stringify(INITIAL_APPROVALS));
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS_LOYALTY, JSON.stringify(INITIAL_CUSTOMERS_LOYALTY));
    localStorage.setItem(STORAGE_KEYS.FORECASTS, JSON.stringify(INITIAL_FORECASTS));
    localStorage.setItem(DATASET_VERSION_KEY, CURRENT_DATASET_VERSION);

    if (auth) localStorage.setItem(STORAGE_KEYS.AUTH, auth);
    if (navHistory) localStorage.setItem('rmo_nav_history', navHistory);
    if (sidebar) localStorage.setItem('rmo_sidebar_collapsed', sidebar);
  }
};

const SELECTED_QUOTATION_KEY = 'rmo_selected_quotation_id';

const notifyChange = (key: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rmo_storage_update', { detail: { key } }));
  }
};

export const getStoredAuth = (): AuthUser | null => {
  if (typeof window === 'undefined') return null;
  const val = localStorage.getItem(STORAGE_KEYS.AUTH);
  if (!val) {
    return null;
  }
  try {
    const parsed = JSON.parse(val);
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      parsed.email.trim().length > 0 &&
      isValidUserRole(parsed.role)
    ) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
};

let roleSwitchRedirectTarget: string | null = null;

export const setRoleSwitchRedirectTarget = (target: string | null) => {
  roleSwitchRedirectTarget = target;
  if (typeof window !== 'undefined') {
    if (target) {
      sessionStorage.setItem('rmo_role_switch_target', target);
    } else {
      sessionStorage.removeItem('rmo_role_switch_target');
    }
  }
};

export const getRoleSwitchRedirectTarget = (): string | null => {
  if (roleSwitchRedirectTarget) return roleSwitchRedirectTarget;
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem('rmo_role_switch_target');
  }
  return null;
};

export const setStoredAuth = (user: AuthUser) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(user));
    notifyChange(STORAGE_KEYS.AUTH);
  }
};

export const clearStoredAuth = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    notifyChange(STORAGE_KEYS.AUTH);
  }
};

const formatLogTimestamp = (): string => {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(now.getDate()).padStart(2, '0');
  const month = months[now.getMonth()];
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${hours}:${minutes}`;
};

const normalizeLeadRecord = (lead: Lead): Lead => {
  if ((lead.status as string) === 'Disqualified') {
    return { ...lead, status: 'Unqualified' };
  }
  return lead;
};

export const getStoredLeads = (): Lead[] => {
  if (typeof window === 'undefined') return INITIAL_LEADS;
  ensureStorageVersion();
  const val = localStorage.getItem(STORAGE_KEYS.LEADS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(INITIAL_LEADS));
    return INITIAL_LEADS;
  }
  try {
    const parsed = JSON.parse(val);
    if (!Array.isArray(parsed) || parsed.length < INITIAL_LEADS.length) {
      // Merge initial leads so user gets all enriched mock items
      const existingIds = new Set((parsed || []).map((l: Lead) => l.id));
      const merged = [...(parsed || []), ...INITIAL_LEADS.filter((l) => !existingIds.has(l.id))].map(normalizeLeadRecord);
      localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(merged));
      return merged;
    }
    return parsed.map(normalizeLeadRecord);
  } catch {
    return INITIAL_LEADS;
  }
};

export const saveStoredLeads = (leads: Lead[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(leads));
    notifyChange(STORAGE_KEYS.LEADS);
  }
};

export const addLead = (lead: Lead) => {
  const leads = getStoredLeads();
  const updated = [lead, ...leads];
  saveStoredLeads(updated);
  return updated;
};

export const updateLead = (leadId: string, partial: Partial<Lead>) => {
  const leads = getStoredLeads();
  const updated = leads.map((l) => (l.id === leadId ? { ...l, ...partial } : l));
  saveStoredLeads(updated);
  return updated;
};

export const updateLeadStatus = (
  leadId: string,
  toStatus: LeadStatus,
  actor = 'REP-001',
  reason?: string
): Lead | null => {
  const leads = getStoredLeads();
  const target = leads.find((l) => l.id === leadId);
  if (!target || target.status === 'Converted') return null;

  const trimmedReason = reason?.trim();
  const action = trimmedReason
    ? `Status: ${target.status} → ${toStatus} (${trimmedReason})`
    : `Status: ${target.status} → ${toStatus}`;

  const updatedLead: Lead = {
    ...target,
    status: toStatus,
    timeline: [
      ...(target.timeline || []),
      {
        date: formatLogTimestamp(),
        action,
        actor,
      },
    ],
  };

  saveStoredLeads(leads.map((l) => (l.id === leadId ? updatedLead : l)));
  return updatedLead;
};

export const getStoredOpportunities = (): Opportunity[] => {
  if (typeof window === 'undefined') return INITIAL_OPPORTUNITIES;
  ensureStorageVersion();
  const val = localStorage.getItem(STORAGE_KEYS.OPPORTUNITIES);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(INITIAL_OPPORTUNITIES));
    return INITIAL_OPPORTUNITIES;
  }
  try {
    const parsed = JSON.parse(val);
    if (!Array.isArray(parsed) || parsed.length < INITIAL_OPPORTUNITIES.length) {
      const existingIds = new Set((parsed || []).map((o: Opportunity) => o.id));
      const merged = [...(parsed || []), ...INITIAL_OPPORTUNITIES.filter((o) => !existingIds.has(o.id))];
      localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return INITIAL_OPPORTUNITIES;
  }
};

export const saveStoredOpportunities = (opps: Opportunity[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(opps));
    notifyChange(STORAGE_KEYS.OPPORTUNITIES);
  }
};

export const updateOpportunityStage = (
  oppId: string,
  newStage: Opportunity['stage'],
  actor = 'REP-001',
  options?: { reason?: string; role?: AuthUser['role'] | string | null }
) => {
  const opps = getStoredOpportunities();
  const effectiveRole = options?.role ?? getStoredAuth()?.role;
  const trimmedReason = options?.reason?.trim();
  const updated = opps.map((o) => {
    if (o.id !== oppId) return o;
    if (o.stage === newStage) return o;
    const check = canTransition(o.stage, newStage, effectiveRole);
    if (!check.allowed) return o;
    if (newStage === 'Closed Lost' && !trimmedReason) return o;

    const history: OpportunityStageHistoryEntry[] = o.stageHistory ?? [
      { actor, timestamp: formatStageTimestamp(), fromStage: null, toStage: o.stage },
    ];
    const nextEntry: OpportunityStageHistoryEntry = {
      actor,
      timestamp: formatStageTimestamp(),
      fromStage: o.stage,
      toStage: newStage,
      ...(trimmedReason ? { reason: trimmedReason } : {}),
    };
    return {
      ...o,
      stage: newStage,
      notes:
        newStage === 'Closed Lost' && trimmedReason
          ? `Lost Reason: ${trimmedReason}`
          : o.notes,
      stageHistory: [...history, nextEntry],
    };
  });
  saveStoredOpportunities(updated);
  return updated;
};

export const updateOpportunity = (
  oppId: string,
  partial: Partial<Opportunity>,
  actor = 'REP-001',
  options?: { reason?: string; role?: AuthUser['role'] | string | null }
) => {
  const opps = getStoredOpportunities();
  const effectiveRole = options?.role ?? getStoredAuth()?.role;
  const trimmedReason = options?.reason?.trim();
  const updated = opps.map((o) => {
    if (o.id !== oppId) return o;
    let nextHistory = o.stageHistory;
    if (partial.stage && partial.stage !== o.stage) {
      const check = canTransition(o.stage, partial.stage, effectiveRole);
      if (!check.allowed) return o;
      if (partial.stage === 'Closed Lost' && !trimmedReason) return o;

      const baseHistory: OpportunityStageHistoryEntry[] = o.stageHistory ?? [
        { actor, timestamp: formatStageTimestamp(), fromStage: null, toStage: o.stage },
      ];
      const nextEntry: OpportunityStageHistoryEntry = {
        actor,
        timestamp: formatStageTimestamp(),
        fromStage: o.stage,
        toStage: partial.stage,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      };
      nextHistory = [...baseHistory, nextEntry];
    }
    return { ...o, ...partial, stageHistory: nextHistory };
  });
  saveStoredOpportunities(updated);
  return updated;
};

export const addOpportunity = (opp: Opportunity) => {
  const opps = getStoredOpportunities();
  const updated = [opp, ...opps];
  saveStoredOpportunities(updated);
  return updated;
};

export const convertLeadToOpportunity = (
  leadId: string,
  actor = 'REP-001'
): { lead: Lead; opportunity: Opportunity } | null => {
  const leads = getStoredLeads();
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return null;

  const opps = getStoredOpportunities();
  const existingOpp =
    (lead.opportunityId ? opps.find((o) => o.id === lead.opportunityId) : undefined) ||
    opps.find((o) => o.linkedLeadId === lead.id);

  if (lead.status === 'Converted' || lead.opportunityId || existingOpp) {
    if (existingOpp) {
      if (lead.status !== 'Converted' || lead.opportunityId !== existingOpp.id) {
        const syncedLead: Lead = {
          ...lead,
          status: 'Converted',
          opportunityId: existingOpp.id,
        };
        saveStoredLeads(leads.map((l) => (l.id === leadId ? syncedLead : l)));
        return { lead: syncedLead, opportunity: existingOpp };
      }
      return { lead, opportunity: existingOpp };
    }
    return null;
  }

  let nextNum = opps.length + 1;
  const existingIds = new Set(opps.map((o) => o.id));
  while (existingIds.has(`OPP-${String(nextNum).padStart(3, '0')}`)) {
    nextNum += 1;
  }
  const newOppId = `OPP-${String(nextNum).padStart(3, '0')}`;
  const timestamp = formatLogTimestamp();

  const contactDetails = lead.phone ? `${lead.email} · ${lead.phone}` : lead.email;

  const newOpp: Opportunity = {
    id: newOppId,
    title: `${lead.name} — ${lead.customerNeed}`,
    customerName: lead.name,
    tier: 'Trade',
    stage: 'New',
    amount: lead.estimatedValue,
    originalAmount: lead.estimatedValue,
    assignedRep: lead.assignedTo && lead.assignedTo !== 'Unassigned' ? lead.assignedTo : 'Alex Morgan',
    probability: 20,
    expectedCloseDate: '2026-12-15',
    linkedLeadId: lead.id,
    notes: `Converted from ${lead.id} · Source: ${lead.source} (${lead.sourceRef}) · Contact: ${contactDetails}`,
    stageHistory: [
      {
        actor,
        timestamp: formatStageTimestamp(),
        fromStage: null,
        toStage: 'New',
      },
    ],
  };

  const updatedLead: Lead = {
    ...lead,
    status: 'Converted',
    opportunityId: newOppId,
    timeline: [
      ...(lead.timeline || []),
      {
        date: timestamp,
        action: `Status: ${lead.status} → Qualified → Converted (${newOppId})`,
        actor,
      },
    ],
  };

  saveStoredOpportunities([newOpp, ...opps]);
  saveStoredLeads(leads.map((l) => (l.id === leadId ? updatedLead : l)));

  return { lead: updatedLead, opportunity: newOpp };
};

export const getSelectedQuotationId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(SELECTED_QUOTATION_KEY);
  } catch {
    return null;
  }
};

export const setSelectedQuotationId = (quotationId: string) => {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(SELECTED_QUOTATION_KEY, quotationId);
    } catch {
      // Ignore sessionStorage failures
    }
  }
};

function normalizeQuotation(q: Quotation): Quotation {
  return {
    ...q,
    paymentTerms: q.paymentTerms || 'Net 30',
    deliveryTerms: q.deliveryTerms || 'Standard Freight · FOB Denver',
  };
}

export const getStoredQuotations = (): Quotation[] => {
  if (typeof window === 'undefined') return INITIAL_QUOTATIONS;
  ensureStorageVersion();
  const val = localStorage.getItem(STORAGE_KEYS.QUOTATIONS);
  if (val) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeQuotation);
      }
    } catch {
      // Fall through to migration/seed
    }
  }

  // Graceful migration from legacy single-quotation key (rmo_quote_data_v2)
  let seeded = INITIAL_QUOTATIONS.map(normalizeQuotation);
  const legacyVal = localStorage.getItem(STORAGE_KEYS.LEGACY_QUOTATION);
  if (legacyVal) {
    try {
      const legacy = JSON.parse(legacyVal) as Quotation;
      if (legacy && typeof legacy.id === 'string') {
        const normalizedLegacy = normalizeQuotation(legacy);
        const exists = seeded.some((q) => q.id === normalizedLegacy.id);
        seeded = exists
          ? seeded.map((q) => (q.id === normalizedLegacy.id ? normalizedLegacy : q))
          : [normalizedLegacy, ...seeded];
      }
    } catch {
      // Ignore corrupt legacy data
    }
  }

  localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(seeded));
  return seeded;
};

export const saveStoredQuotations = (quotations: Quotation[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(quotations));
    notifyChange(STORAGE_KEYS.QUOTATIONS);
  }
};

export const getQuotationById = (quotationId?: string | null): Quotation | undefined => {
  const quotes = getStoredQuotations();
  if (!quotationId) return quotes[0];
  return quotes.find((q) => q.id === quotationId);
};

export const upsertStoredQuotation = (quote: Quotation): Quotation[] => {
  const quotes = getStoredQuotations();
  const normalized = normalizeQuotation(quote);
  const exists = quotes.some((q) => q.id === normalized.id);
  const updated = exists
    ? quotes.map((q) => (q.id === normalized.id ? normalized : q))
    : [...quotes, normalized];
  saveStoredQuotations(updated);
  return updated;
};

export const getStoredQuotation = (quotationId?: string): Quotation => {
  const quotes = getStoredQuotations();
  const targetId = quotationId || getSelectedQuotationId();
  if (targetId) {
    const found = quotes.find((q) => q.id === targetId);
    if (found) return found;
  }
  return quotes[0] || INITIAL_QUOTATION;
};

export const saveStoredQuotation = (quote: Quotation) => {
  upsertStoredQuotation(quote);
};

export const getStoredQuotationRevisions = (quotationId?: string): QuotationRevision[] => {
  if (typeof window === 'undefined') {
    return quotationId
      ? INITIAL_QUOTATION_REVISIONS.filter((r) => r.quotationId === quotationId)
      : INITIAL_QUOTATION_REVISIONS;
  }

  let revisions: QuotationRevision[] = INITIAL_QUOTATION_REVISIONS;
  const val = localStorage.getItem(STORAGE_KEYS.QUOTATION_REVISIONS);
  if (val) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed) && parsed.length > 0) {
        revisions = parsed;
      } else {
        localStorage.setItem(
          STORAGE_KEYS.QUOTATION_REVISIONS,
          JSON.stringify(INITIAL_QUOTATION_REVISIONS)
        );
      }
    } catch {
      localStorage.setItem(
        STORAGE_KEYS.QUOTATION_REVISIONS,
        JSON.stringify(INITIAL_QUOTATION_REVISIONS)
      );
    }
  } else {
    localStorage.setItem(
      STORAGE_KEYS.QUOTATION_REVISIONS,
      JSON.stringify(INITIAL_QUOTATION_REVISIONS)
    );
  }

  if (quotationId) {
    return revisions
      .filter((r) => r.quotationId === quotationId)
      .sort((a, b) => a.revisionNumber - b.revisionNumber);
  }
  return revisions;
};

export const saveStoredQuotationRevisions = (revisions: QuotationRevision[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.QUOTATION_REVISIONS, JSON.stringify(revisions));
    notifyChange(STORAGE_KEYS.QUOTATION_REVISIONS);
  }
};

export const createQuotationForOpportunity = (
  opportunityId: string,
  actor = 'Alex Morgan'
): { quotation: Quotation; created: boolean } | null => {
  const opps = getStoredOpportunities();
  const opp = opps.find((o) => o.id === opportunityId);
  if (!opp) return null;

  const quotations = getStoredQuotations();
  const existingActive = quotations.find(
    (q) => q.opportunityId === opportunityId && isQuotationActiveForOpportunity(q)
  );
  if (existingActive) {
    setSelectedQuotationId(existingActive.id);
    return { quotation: existingActive, created: false };
  }

  const salesOrders = getStoredSalesOrders();
  const newId = getNextQuotationId(
    quotations,
    salesOrders.map((s) => s.quoteId)
  );

  const products = getStoredProducts();
  const lineItems = buildInitialLineItemsForOpportunity(opp, products);
  const subtotalGross = lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const isPromoEligible = subtotalGross >= 2500;
  const priceListLabel = `${opp.tier} 2026 · Active`;
  const { validFrom, validUntil } = getDefaultValidityDates();

  const newQuotation: Quotation = {
    id: newId,
    revisionNumber: 1,
    opportunityId: opp.id,
    opportunityTitle: opp.title,
    customerName: opp.customerName,
    customerTier: `${opp.customerName} · ${opp.tier}`,
    priceListName: priceListLabel,
    status: 'Draft',
    validFrom,
    validUntil,
    paymentTerms: 'Net 30',
    deliveryTerms: 'Standard Freight · FOB Denver',
    lineItems,
    subtotalGross,
    discountPercent: 0,
    discountAmount: 0,
    mountainBucksAvailable: 300,
    finalTotal: subtotalGross,
    notes: `${opp.tier} pricing applied · Created from ${opp.id}.`,
    promoEligible: isPromoEligible,
    promoMessage: isPromoEligible
      ? `${newId}: Order subtotal $${subtotalGross.toLocaleString()} meets the $2,500 promotional threshold.`
      : `${newId}: Order subtotal $${subtotalGross.toLocaleString()} is below the $2,500 minimum threshold.`,
    warehouseStatus: 'Offline',
    warehouseLastChecked: 'Not checked',
    nonStandardLegalTerms: false,
    legalReviewStatus: 'Not Required',
    legalNotes: '',
    createdAt: 'Nov 10, 2026',
    updatedAt: 'Nov 10, 2026',
    createdBy: actor,
  };

  saveStoredQuotations([...quotations, newQuotation]);

  const revisions = getStoredQuotationRevisions();
  const initialRevision: QuotationRevision = {
    id: `${newId}-REV-1`,
    quotationId: newId,
    revisionNumber: 1,
    snapshot: createSnapshotFromQuotation(newQuotation),
    createdAt: 'Nov 10, 2026',
    createdBy: actor,
    summary: `Initial quotation created from ${opp.id} (${opp.customerName}).`,
  };
  saveStoredQuotationRevisions([...revisions, initialRevision]);

  const updatedOpps = opps.map((o) =>
    o.id === opp.id ? { ...o, linkedQuoteId: newId } : o
  );
  saveStoredOpportunities(updatedOpps);
  setSelectedQuotationId(newId);

  return { quotation: newQuotation, created: true };
};

export const getStoredNegotiations = (quotationId?: string): NegotiationRound[] => {
  let rounds: NegotiationRound[] = INITIAL_NEGOTIATION_ROUNDS;
  if (typeof window !== 'undefined') {
    const val = localStorage.getItem(STORAGE_KEYS.NEGOTIATIONS);
    if (!val) {
      localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(INITIAL_NEGOTIATION_ROUNDS));
    } else {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          rounds = parsed;
        }
      } catch {
        rounds = INITIAL_NEGOTIATION_ROUNDS;
      }
    }
  }

  const normalized = rounds.map((r) => ({
    ...r,
    quotationId: r.quotationId || 'QUO-001',
    revisionNumber: r.revisionNumber ?? r.round,
  }));

  if (quotationId) {
    return normalized.filter((r) => r.quotationId === quotationId);
  }
  return normalized;
};

export const saveStoredNegotiations = (rounds: NegotiationRound[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(rounds));
    notifyChange(STORAGE_KEYS.NEGOTIATIONS);
  }
};

export const addNegotiationRound = (round: NegotiationRound, actor = 'Alex Morgan') => {
  const quotes = getStoredQuotations();
  const targetQuoteId = round.quotationId || getSelectedQuotationId() || quotes[0]?.id || 'QUO-001';
  const quote = quotes.find((q) => q.id === targetQuoteId) || quotes[0];
  const currentRounds = getStoredNegotiations();
  const quoteRounds = currentRounds.filter((r) => (r.quotationId || 'QUO-001') === targetQuoteId);

  const nextRevisionNumber = quote
    ? (round.revisionNumber ?? Math.max(quote.revisionNumber + 1, quoteRounds.length + 1))
    : round.round;
  const roundNumber = round.round || quoteRounds.length + 1;

  const roundRecord: NegotiationRound = {
    ...round,
    quotationId: targetQuoteId,
    revisionNumber: nextRevisionNumber,
    round: roundNumber,
  };

  const updatedRounds = [...currentRounds, roundRecord];
  saveStoredNegotiations(updatedRounds);

  if (quote) {
    const existingRevisions = getStoredQuotationRevisions();
    const hasPriorRevision = existingRevisions.some(
      (rev) => rev.quotationId === quote.id && rev.revisionNumber === quote.revisionNumber
    );

    const revisionsToSave = [...existingRevisions];
    if (!hasPriorRevision) {
      revisionsToSave.push({
        id: `${quote.id}-REV-${quote.revisionNumber}`,
        quotationId: quote.id,
        revisionNumber: quote.revisionNumber,
        snapshot: createSnapshotFromQuotation(quote),
        createdAt: quote.updatedAt || quote.validFrom || 'Oct 30, 2026',
        createdBy: quote.createdBy || actor,
        summary: quote.notes || `Snapshot before revision ${nextRevisionNumber}`,
      });
    }

    const subtotal = quote.subtotalGross;
    const offeredPrice = round.offeredPrice;
    const discountAmount =
      subtotal > 0 && offeredPrice <= subtotal
        ? Math.round((subtotal - offeredPrice) * 100) / 100
        : quote.discountAmount;
    const discountPercent =
      subtotal > 0 && offeredPrice <= subtotal
        ? Math.round((discountAmount / subtotal) * 1000) / 10
        : quote.discountPercent;

    const updatedLineItems = quote.lineItems.map((item) => ({
      ...item,
      discountPercent,
      lineTotal:
        Math.round(item.quantity * item.unitPrice * (1 - discountPercent / 100) * 100) / 100,
    }));

    const netMatch = /Net\s+\d+/i.exec(round.terms);
    const updatedPaymentTerms = netMatch ? netMatch[0] : quote.paymentTerms || 'Net 30';

    const updatedQuote: Quotation = {
      ...quote,
      revisionNumber: nextRevisionNumber,
      discountPercent,
      discountAmount,
      finalTotal: offeredPrice,
      lineItems: updatedLineItems,
      paymentTerms: updatedPaymentTerms,
      notes: round.terms
        ? `${round.terms}${round.clientFeedback ? ` · ${round.clientFeedback}` : ''}`
        : quote.notes,
      updatedAt: round.date || 'Just now',
    };

    revisionsToSave.push({
      id: `${quote.id}-REV-${nextRevisionNumber}`,
      quotationId: quote.id,
      revisionNumber: nextRevisionNumber,
      snapshot: createSnapshotFromQuotation(updatedQuote),
      createdAt: round.date || 'Just now',
      createdBy: actor,
      summary: `${round.terms}${round.clientFeedback ? ` · ${round.clientFeedback}` : ''}`,
    });

    saveStoredQuotationRevisions(revisionsToSave);
    upsertStoredQuotation(updatedQuote);
  }

  return updatedRounds;
};

export const getStoredSalesOrders = (): SalesOrder[] => {
  if (typeof window === 'undefined') return INITIAL_SALES_ORDERS;
  ensureStorageVersion();
  const val = localStorage.getItem(STORAGE_KEYS.SALES_ORDERS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.SALES_ORDERS, JSON.stringify(INITIAL_SALES_ORDERS));
    return INITIAL_SALES_ORDERS;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_SALES_ORDERS;
  }
};

export const saveStoredSalesOrders = (orders: SalesOrder[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.SALES_ORDERS, JSON.stringify(orders));
    notifyChange(STORAGE_KEYS.SALES_ORDERS);
  }
};

export const updateSalesOrder = (orderId: string, partial: Partial<SalesOrder>) => {
  const orders = getStoredSalesOrders();
  const updated = orders.map((o) => (o.id === orderId ? { ...o, ...partial } : o));
  saveStoredSalesOrders(updated);
  return updated;
};

export const addSalesOrder = (order: SalesOrder) => {
  const orders = getStoredSalesOrders();
  const updated = [order, ...orders];
  saveStoredSalesOrders(updated);
  return updated;
};

export const getStoredCancellations = (): CancellationRefundRequest[] => {
  if (typeof window === 'undefined') return INITIAL_CANCELLATIONS;
  const val = localStorage.getItem(STORAGE_KEYS.CANCELLATIONS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(INITIAL_CANCELLATIONS));
    return INITIAL_CANCELLATIONS;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_CANCELLATIONS;
  }
};

export const addCancellation = (req: CancellationRefundRequest) => {
  const current = getStoredCancellations();
  const updated = [req, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(updated));
    notifyChange(STORAGE_KEYS.CANCELLATIONS);
  }
  return updated;
};

export const getStoredProducts = (): ProductItem[] => {
  if (typeof window === 'undefined') return INITIAL_PRODUCTS;
  const val = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    return INITIAL_PRODUCTS;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_PRODUCTS;
  }
};

export const getStoredPromoRules = (): PromotionalRule[] => {
  if (typeof window === 'undefined') return INITIAL_PROMO_RULES;
  ensureStorageVersion();
  const val = localStorage.getItem(STORAGE_KEYS.PROMO_RULES);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.PROMO_RULES, JSON.stringify(INITIAL_PROMO_RULES));
    return INITIAL_PROMO_RULES;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_PROMO_RULES;
  }
};

export const saveStoredPromoRules = (rules: PromotionalRule[]): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.PROMO_RULES, JSON.stringify(rules));
  notifyChange(STORAGE_KEYS.PROMO_RULES);
};

export const addStoredPromoRule = (rule: PromotionalRule): void => {
  const current = getStoredPromoRules();
  const next = [rule, ...current.filter((r) => r.id !== rule.id && r.code !== rule.code)];
  saveStoredPromoRules(next);
};

export const updateStoredPromoRule = (rule: PromotionalRule): void => {
  const current = getStoredPromoRules();
  const next = current.map((r) => (r.id === rule.id ? rule : r));
  saveStoredPromoRules(next);
};

export const getStoredCustomersLoyalty = (): CustomerLoyaltyAccount[] => {
  if (typeof window === 'undefined') return INITIAL_CUSTOMERS_LOYALTY;
  const val = localStorage.getItem(STORAGE_KEYS.CUSTOMERS_LOYALTY);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS_LOYALTY, JSON.stringify(INITIAL_CUSTOMERS_LOYALTY));
    return INITIAL_CUSTOMERS_LOYALTY;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_CUSTOMERS_LOYALTY;
  }
};

export const saveStoredCustomersLoyalty = (customers: CustomerLoyaltyAccount[]): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS_LOYALTY, JSON.stringify(customers));
  notifyChange(STORAGE_KEYS.CUSTOMERS_LOYALTY);
};

export const getCustomerLoyalty = (customerName: string): CustomerLoyaltyAccount | undefined => {
  const all = getStoredCustomersLoyalty();
  return all.find((c) => c.customerName.toLowerCase().trim() === customerName.toLowerCase().trim());
};

export const awardMountainBucks = (
  customerName: string,
  orderTotal: number,
  orderId: string
): { awarded: number; newBalance: number } => {
  const awarded = Math.floor(orderTotal / 10);
  if (awarded <= 0) return { awarded: 0, newBalance: 0 };

  const all = getStoredCustomersLoyalty();
  const target = all.find(
    (c) => c.customerName.toLowerCase().trim() === customerName.toLowerCase().trim()
  );

  const date = new Date().toISOString().slice(0, 10);
  let newBalance = awarded;

  if (target) {
    target.balance += awarded;
    target.history.unshift({
      date,
      kind: 'earn',
      amount: awarded,
      ref: orderId,
    });
    newBalance = target.balance;
    saveStoredCustomersLoyalty(all);
  } else {
    const newAccount: CustomerLoyaltyAccount = {
      id: `CUST-${Date.now().toString().slice(-4)}`,
      customerName,
      tier: 'Trade',
      balance: awarded,
      history: [
        {
          date,
          kind: 'earn',
          amount: awarded,
          ref: orderId,
        },
      ],
    };
    saveStoredCustomersLoyalty([newAccount, ...all]);
  }

  return { awarded, newBalance };
};

export const redeemMountainBucks = (
  customerName: string,
  amount: number,
  quotationId: string
): boolean => {
  if (amount <= 0) return false;
  const all = getStoredCustomersLoyalty();
  const target = all.find(
    (c) => c.customerName.toLowerCase().trim() === customerName.toLowerCase().trim()
  );
  if (!target || target.balance < amount) return false;

  target.balance -= amount;
  target.history.unshift({
    date: new Date().toISOString().slice(0, 10),
    kind: 'redeem',
    amount,
    ref: quotationId,
  });
  saveStoredCustomersLoyalty(all);
  return true;
};

export const getStoredBudget = (): BudgetRequest => {
  if (typeof window === 'undefined') return INITIAL_BUDGET;
  const val = localStorage.getItem(STORAGE_KEYS.BUDGET);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(INITIAL_BUDGET));
    return INITIAL_BUDGET;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_BUDGET;
  }
};

export const saveStoredBudget = (b: BudgetRequest) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(b));
    notifyChange(STORAGE_KEYS.BUDGET);
  }
};

const isValidNotificationShape = (item: unknown): item is NotificationItem => {
  if (!item || typeof item !== 'object') return false;
  const n = item as Partial<NotificationItem>;
  return (
    typeof n.id === 'string' &&
    typeof n.role === 'string' &&
    isValidUserRole(n.role) &&
    typeof n.title === 'string' &&
    typeof n.body === 'string' &&
    typeof n.link === 'string' &&
    typeof n.createdAt === 'string'
  );
};

export const getStoredNotifications = (): NotificationItem[] => {
  if (typeof window === 'undefined') return INITIAL_NOTIFICATIONS;
  const val = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    return INITIAL_NOTIFICATIONS;
  }
  try {
    const parsed = JSON.parse(val);
    if (
      !Array.isArray(parsed) ||
      parsed.length === 0 ||
      !parsed.every(isValidNotificationShape)
    ) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
      return INITIAL_NOTIFICATIONS;
    }
    return parsed;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
};

export const saveStoredNotifications = (notifications: NotificationItem[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    notifyChange(STORAGE_KEYS.NOTIFICATIONS);
  }
};

export const markNotificationRead = (id: string): NotificationItem[] => {
  const current = getStoredNotifications();
  const target = current.find((n) => n.id === id);
  if (!target || target.readAt) return current;
  const now = new Date().toISOString();
  const updated = current.map((n) => (n.id === id ? { ...n, readAt: now } : n));
  saveStoredNotifications(updated);
  return updated;
};

export const markAllNotificationsRead = (role?: string): NotificationItem[] => {
  const current = getStoredNotifications();
  const now = new Date().toISOString();
  let changed = false;
  const updated = current.map((n) => {
    if (role && n.role !== role) return n;
    if (n.readAt) return n;
    changed = true;
    return { ...n, readAt: now };
  });
  if (changed) {
    saveStoredNotifications(updated);
  }
  return updated;
};

export const getStoredLegalReviews = (): LegalReview[] => {
  if (typeof window === 'undefined') {
    return INITIAL_LEGAL_REVIEWS;
  }
  const val = localStorage.getItem(STORAGE_KEYS.LEGAL_REVIEWS);
  if (!val) {
    saveStoredLegalReviews(INITIAL_LEGAL_REVIEWS);
    return INITIAL_LEGAL_REVIEWS;
  }
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? (parsed as LegalReview[]) : INITIAL_LEGAL_REVIEWS;
  } catch {
    return INITIAL_LEGAL_REVIEWS;
  }
};

export const saveStoredLegalReviews = (reviews: LegalReview[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LEGAL_REVIEWS, JSON.stringify(reviews));
    notifyChange(STORAGE_KEYS.LEGAL_REVIEWS);
  }
};

export const getLegalReviewForQuotation = (quotationId: string): LegalReview | undefined => {
  const reviews = getStoredLegalReviews();
  return reviews.find((r) => r.quotationId === quotationId);
};

export const recordLegalSubmission = (
  quotationId: string,
  termsNote: string,
  actor = 'Sales Representative'
): LegalReview => {
  const reviews = getStoredLegalReviews();
  const existingIndex = reviews.findIndex((r) => r.quotationId === quotationId);
  const now = new Date();
  const dateStr = `${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

  let review: LegalReview;
  const isResubmission = existingIndex >= 0;
  const trimmedNote = (termsNote || '').trim();

  if (isResubmission) {
    const existing = reviews[existingIndex];
    review = {
      ...existing,
      termsNote: trimmedNote,
      status: 'Pending',
      updatedAt: dateStr,
      history: [
        ...existing.history,
        {
          actor,
          date: dateStr,
          decision: 'Resubmitted',
          comment: trimmedNote,
        },
      ],
    };
    reviews[existingIndex] = review;
  } else {
    review = {
      id: `LGL-${quotationId}`,
      quotationId,
      termsNote: trimmedNote,
      status: 'Pending',
      createdAt: dateStr,
      updatedAt: dateStr,
      history: [
        {
          actor,
          date: dateStr,
          decision: 'Submitted',
          comment: trimmedNote,
        },
      ],
    };
    reviews.push(review);
  }

  saveStoredLegalReviews(reviews);

  // Update matching quotation
  const quotations = getStoredQuotations();
  const quoteIndex = quotations.findIndex((q) => q.id === quotationId);
  if (quoteIndex >= 0) {
    const quote = quotations[quoteIndex];
    quotations[quoteIndex] = {
      ...quote,
      nonStandardLegalTerms: true,
      legalStatus: 'Pending',
      legalReviewStatus: 'Pending Legal Review',
      legalNotes: trimmedNote,
      updatedAt: 'Just now',
    };
    saveStoredQuotations(quotations);
  }

  // Automatically notify Legal & Compliance role
  notify('Legal & Compliance', {
    type: 'legal_review',
    itemId: review.id,
    title: `Legal Review Required · ${quotationId}`,
    body: `Non-standard terms ${isResubmission ? 'resubmitted' : 'flagged'} by ${actor}: ${trimmedNote}`,
    link: '/legal',
    actor,
  });

  return review;
};

export const recordLegalDecision = (
  reviewId: string,
  decision: 'Approved' | 'Redlined' | 'Rejected',
  comment: string,
  legalUser = 'Hana Nabil (Legal Counsel)'
): LegalReview | null => {
  const trimmedComment = (comment || '').trim();
  if (!trimmedComment) {
    throw new Error('Mandatory review comment required for Legal decision.');
  }

  const reviews = getStoredLegalReviews();
  let reviewIndex = reviews.findIndex((r) => r.id === reviewId || r.quotationId === reviewId);
  if (reviewIndex === -1) {
    const quotationId = reviewId.startsWith('LGL-') ? reviewId.slice(4) : reviewId;
    const now = new Date();
    const dateStr = `${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    const newRev: LegalReview = {
      id: reviewId.startsWith('LGL-') ? reviewId : `LGL-${reviewId}`,
      quotationId,
      termsNote: 'Non-standard contract terms.',
      status: decision,
      createdAt: dateStr,
      updatedAt: dateStr,
      history: [
        {
          actor: legalUser,
          date: dateStr,
          decision,
          comment: trimmedComment,
        },
      ],
    };
    reviews.push(newRev);
    reviewIndex = reviews.length - 1;
  }

  const review = reviews[reviewIndex];
  const now = new Date();
  const dateStr = `${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

  const updatedReview: LegalReview = {
    ...review,
    status: decision,
    updatedAt: dateStr,
    history: [
      ...review.history,
      {
        actor: legalUser,
        date: dateStr,
        decision,
        comment: trimmedComment,
      },
    ],
  };
  reviews[reviewIndex] = updatedReview;
  saveStoredLegalReviews(reviews);

  // Update matching quotation
  const quotations = getStoredQuotations();
  const quoteIndex = quotations.findIndex((q) => q.id === review.quotationId);
  if (quoteIndex >= 0) {
    const quote = quotations[quoteIndex];
    quotations[quoteIndex] = {
      ...quote,
      legalStatus: decision,
      legalReviewStatus:
        decision === 'Approved'
          ? 'Approved'
          : decision === 'Redlined'
          ? 'Redlines Required'
          : 'Rejected',
      updatedAt: 'Just now',
    };
    saveStoredQuotations(quotations);
  }

  // Notifications per Issue #4:
  if (decision === 'Approved') {
    resolveFor(review.id, 'Approved', legalUser);
  } else if (decision === 'Redlined') {
    resolveFor(review.id, 'Redlined', legalUser);
    notify('Sales Representative', {
      type: 'legal_review',
      itemId: review.id,
      title: `Redlines Required · ${review.quotationId}`,
      body: `Legal requested revisions for ${review.quotationId}: ${trimmedComment}`,
      link: `/quotations?quotationId=${review.quotationId}`,
      actor: legalUser,
    });
  } else if (decision === 'Rejected') {
    resolveFor(review.id, 'Rejected', legalUser);
    notify('Sales Representative', {
      type: 'legal_review',
      itemId: review.id,
      title: `Legal Review Rejected · ${review.quotationId}`,
      body: `Non-standard terms rejected on ${review.quotationId}: ${trimmedComment}`,
      link: `/quotations?quotationId=${review.quotationId}`,
      actor: legalUser,
    });
  }

  return updatedReview;
};

export const unflagLegalTerms = (quotationId: string) => {
  const quotations = getStoredQuotations();
  const quoteIndex = quotations.findIndex((q) => q.id === quotationId);
  if (quoteIndex >= 0) {
    quotations[quoteIndex] = {
      ...quotations[quoteIndex],
      nonStandardLegalTerms: false,
      legalStatus: 'Not required',
      legalReviewStatus: 'Not Required',
      legalNotes: '',
      updatedAt: 'Just now',
    };
    saveStoredQuotations(quotations);
  }
};

export const getStoredDiscountBudget = (): DiscountBudgetTracker => {
  if (typeof window === 'undefined') return INITIAL_DISCOUNT_BUDGET;
  const val = localStorage.getItem(STORAGE_KEYS.DISCOUNT_BUDGET);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.DISCOUNT_BUDGET, JSON.stringify(INITIAL_DISCOUNT_BUDGET));
    return INITIAL_DISCOUNT_BUDGET;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_DISCOUNT_BUDGET;
  }
};

export const saveStoredDiscountBudget = (b: DiscountBudgetTracker) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.DISCOUNT_BUDGET, JSON.stringify(b));
    // Also synchronize budgetUtilization into stored budget
    const currentBudget = getStoredBudget();
    const util =
      b.allocatedBudget > 0
        ? Number((((b.allocatedBudget - b.remainingBudget) / b.allocatedBudget) * 100).toFixed(1))
        : 100;
    saveStoredBudget({
      ...currentBudget,
      budgetUtilization: util,
    });
    notifyChange(STORAGE_KEYS.DISCOUNT_BUDGET);
  }
};

export const deductDiscountBudget = (amount: number): DiscountBudgetTracker => {
  const current = getStoredDiscountBudget();
  const amt = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const remaining = Math.max(0, current.remainingBudget - amt);
  const updated: DiscountBudgetTracker = {
    ...current,
    remainingBudget: remaining,
    utilizedBudget: current.allocatedBudget - remaining,
  };
  saveStoredDiscountBudget(updated);
  return updated;
};

export const getStoredApprovals = (): DiscountApproval[] => {
  if (typeof window === 'undefined') return INITIAL_APPROVALS;
  const val = localStorage.getItem(STORAGE_KEYS.APPROVALS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.APPROVALS, JSON.stringify(INITIAL_APPROVALS));
    return INITIAL_APPROVALS;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_APPROVALS;
  }
};

export const saveStoredApprovals = (approvals: DiscountApproval[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.APPROVALS, JSON.stringify(approvals));
    notifyChange(STORAGE_KEYS.APPROVALS);
  }
};

export const createDiscountApproval = (
  data: Omit<DiscountApproval, 'id' | 'createdAt' | 'status'>
): DiscountApproval => {
  const current = getStoredApprovals();
  // If there's an existing Pending approval for this quotation, update or return it
  const existingPending = current.find(
    (a) => a.quotationId === data.quotationId && a.status === 'Pending'
  );
  if (existingPending) {
    const updated = current.map((a) =>
      a.id === existingPending.id
        ? {
            ...a,
            discountPercent: data.discountPercent,
            discountAmount: data.discountAmount,
            requiredRole: data.requiredRole,
            createdBy: data.createdBy,
          }
        : a
    );
    saveStoredApprovals(updated);
    return {
      ...existingPending,
      discountPercent: data.discountPercent,
      discountAmount: data.discountAmount,
      requiredRole: data.requiredRole,
      createdBy: data.createdBy,
    };
  }

  const nextId = `APPR-${String(current.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-4)}`;
  const newApproval: DiscountApproval = {
    ...data,
    id: nextId,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };
  saveStoredApprovals([newApproval, ...current]);
  return newApproval;
};

export const resolveDiscountApproval = (
  approvalId: string,
  status: 'Approved' | 'Rejected',
  comment: string,
  resolvedBy: string
): DiscountApproval | null => {
  const current = getStoredApprovals();
  let resolved: DiscountApproval | null = null;
  const updated = current.map((a) => {
    if (a.id === approvalId) {
      resolved = {
        ...a,
        status,
        comment,
        resolvedAt: new Date().toISOString(),
        resolvedBy,
      };
      return resolved;
    }
    return a;
  });
  if (resolved) {
    saveStoredApprovals(updated);
  }
  return resolved;
};

export const getStoredDailySummaries = (): DailySummary[] => {
  if (typeof window === 'undefined') return INITIAL_DAILY_SUMMARIES;
  const val = localStorage.getItem(STORAGE_KEYS.SUMMARIES);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.SUMMARIES, JSON.stringify(INITIAL_DAILY_SUMMARIES));
    return INITIAL_DAILY_SUMMARIES;
  }
  try {
    const parsed = JSON.parse(val);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEYS.SUMMARIES, JSON.stringify(INITIAL_DAILY_SUMMARIES));
      return INITIAL_DAILY_SUMMARIES;
    }
    return [...(parsed as DailySummary[])].sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return INITIAL_DAILY_SUMMARIES;
  }
};

export const saveStoredDailySummaries = (summaries: DailySummary[]) => {
  if (typeof window !== 'undefined') {
    const sorted = [...summaries].sort((a, b) => b.date.localeCompare(a.date));
    localStorage.setItem(STORAGE_KEYS.SUMMARIES, JSON.stringify(sorted));
    notifyChange(STORAGE_KEYS.SUMMARIES);
  }
};

export const upsertDailySummary = (summary: DailySummary): DailySummary[] => {
  const current = getStoredDailySummaries();
  const exists = current.some((s) => s.date === summary.date);
  const updated = exists
    ? current.map((s) => (s.date === summary.date ? { ...summary, id: s.id || summary.id } : s))
    : [summary, ...current];
  const sorted = [...updated].sort((a, b) => b.date.localeCompare(a.date));
  saveStoredDailySummaries(sorted);
  return sorted;
};

export const getStoredFeedbacks = (): PostSalesFeedback[] => {
  if (typeof window === 'undefined') return INITIAL_FEEDBACKS;
  const val = localStorage.getItem(STORAGE_KEYS.FEEDBACKS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(INITIAL_FEEDBACKS));
    return INITIAL_FEEDBACKS;
  }
  try {
    const parsed = JSON.parse(val);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(INITIAL_FEEDBACKS));
      return INITIAL_FEEDBACKS;
    }
    return parsed as PostSalesFeedback[];
  } catch {
    return INITIAL_FEEDBACKS;
  }
};

export const saveStoredFeedbacks = (feedbacks: PostSalesFeedback[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(feedbacks));
    notifyChange(STORAGE_KEYS.FEEDBACKS);
  }
};

export const upsertOrderFeedback = (input: {
  orderId: string;
  rating: FeedbackRating;
  comment?: string;
  recordedBy: string;
}): PostSalesFeedback[] => {
  const current = getStoredFeedbacks();
  const existing = current.find((f) => f.orderId === input.orderId);
  const nowLabel = 'Just now';
  let updated: PostSalesFeedback[];

  if (existing) {
    updated = current.map((f) =>
      f.orderId === input.orderId
        ? {
            ...f,
            rating: input.rating,
            comment: input.comment?.trim() || f.comment,
            recordedBy: input.recordedBy,
            createdAt: nowLabel,
          }
        : f
    );
  } else {
    let nextNum = current.length + 1;
    const existingIds = new Set(current.map((f) => f.id));
    while (existingIds.has(`FB-${String(nextNum).padStart(3, '0')}`)) {
      nextNum += 1;
    }
    const newEntry: PostSalesFeedback = {
      id: `FB-${String(nextNum).padStart(3, '0')}`,
      orderId: input.orderId,
      rating: input.rating,
      comment: input.comment?.trim() || undefined,
      recordedBy: input.recordedBy,
      createdAt: nowLabel,
    };
    updated = [newEntry, ...current];
  }

  saveStoredFeedbacks(updated);
  return updated;
};

export const getStoredReservations = (): WarehouseReservation[] => {
  if (typeof window === 'undefined') return INITIAL_RESERVATIONS;
  const val = localStorage.getItem(STORAGE_KEYS.RESERVATIONS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(INITIAL_RESERVATIONS));
    return INITIAL_RESERVATIONS;
  }
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) return parsed as WarehouseReservation[];
    return INITIAL_RESERVATIONS;
  } catch {
    return INITIAL_RESERVATIONS;
  }
};

export const saveStoredReservations = (reservations: WarehouseReservation[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
    notifyChange(STORAGE_KEYS.RESERVATIONS);
  }
};

export const addStoredReservation = (reservation: WarehouseReservation) => {
  const current = getStoredReservations();
  saveStoredReservations([reservation, ...current]);
};

export const updateStoredReservation = (reservation: WarehouseReservation) => {
  const current = getStoredReservations();
  const updated = current.map((r) => (r.id === reservation.id ? reservation : r));
  saveStoredReservations(updated);
};

export const getReservationForQuotation = (quotationId: string): WarehouseReservation | undefined => {
  const reservations = getStoredReservations();
  return reservations.find((r) => r.quotationId === quotationId);
};

export const getReservedQuantityForSku = (
  sku: string,
  reservations?: WarehouseReservation[],
  excludeResId?: string
): number => {
  const list = reservations ?? getStoredReservations();
  return list
    .filter((r) => r.status === 'Confirmed' && (!excludeResId || r.id !== excludeResId))
    .reduce((sum, r) => {
      const item = r.items.find((i) => i.sku === sku);
      return sum + (item ? item.qty : 0);
    }, 0);
};

export const getAvailableStockForSku = (
  sku: string,
  products?: ProductItem[],
  reservations?: WarehouseReservation[],
  excludeResId?: string
): number => {
  const prods = products ?? getStoredProducts();
  const prod = prods.find((p) => p.sku === sku);
  if (!prod) return 0;
  const reserved = getReservedQuantityForSku(sku, reservations, excludeResId);
  return Math.max(0, prod.stock - reserved);
};

export const getStoredForecasts = (): SalesForecast[] => {
  if (typeof window === 'undefined') return INITIAL_FORECASTS;
  const val = localStorage.getItem(STORAGE_KEYS.FORECASTS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.FORECASTS, JSON.stringify(INITIAL_FORECASTS));
    return INITIAL_FORECASTS;
  }
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_FORECASTS;
  } catch {
    return INITIAL_FORECASTS;
  }
};

export const saveStoredForecasts = (forecasts: SalesForecast[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.FORECASTS, JSON.stringify(forecasts));
    notifyChange(STORAGE_KEYS.FORECASTS);
  }
};

const STAGE_DEFAULT_PROBABILITIES: Record<string, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
};

export const computeDemandForecastFromPipeline = (
  opportunities: Opportunity[],
  quotations: Quotation[] = []
): { totalExpectedRevenue: number; totalDeals: number; rows: import('@/types').ForecastRow[] } => {
  const openOpps = opportunities.filter((o) =>
    ['New', 'Qualified', 'Proposal', 'Negotiation'].includes(o.stage)
  );

  const rowMap = new Map<string, { product: string; month: string; expectedRevenue: number; units: number; opportunityCount: number; probabilitySum: number }>();

  openOpps.forEach((opp) => {
    const prob = typeof opp.probability === 'number' && opp.probability > 0
      ? opp.probability
      : (STAGE_DEFAULT_PROBABILITIES[opp.stage] ?? 25);

    let monthLabel = 'Nov 2026';
    if (opp.expectedCloseDate) {
      const d = new Date(opp.expectedCloseDate);
      if (!isNaN(d.getTime())) {
        monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      }
    }

    const quote = quotations.find((q) => q.opportunityId === opp.id || q.id === opp.linkedQuoteId);
    if (quote && quote.lineItems.length > 0) {
      const lineCount = quote.lineItems.length;
      quote.lineItems.forEach((item) => {
        const itemVal = (opp.amount / lineCount);
        const itemWeighted = Math.round(itemVal * (prob / 100));
        const key = `${item.productName}__${monthLabel}`;
        const existing = rowMap.get(key) || {
          product: item.productName,
          month: monthLabel,
          expectedRevenue: 0,
          units: 0,
          opportunityCount: 0,
          probabilitySum: 0,
        };
        existing.expectedRevenue += itemWeighted;
        existing.units += item.quantity;
        existing.opportunityCount += 1;
        existing.probabilitySum += prob;
        rowMap.set(key, existing);
      });
    } else {
      const inferredProduct = opp.title.includes('Shell') || opp.title.includes('Alpine')
        ? 'Alpine Shell'
        : opp.title.includes('Boot') || opp.title.includes('Shoe')
        ? 'Summit Boots'
        : opp.title.includes('Climb') || opp.title.includes('Pack')
        ? 'Trail Pack 40L'
        : 'Alpine Shell';

      const oppWeighted = Math.round(opp.amount * (prob / 100));
      const key = `${inferredProduct}__${monthLabel}`;
      const existing = rowMap.get(key) || {
        product: inferredProduct,
        month: monthLabel,
        expectedRevenue: 0,
        units: 0,
        opportunityCount: 0,
        probabilitySum: 0,
      };
      existing.expectedRevenue += oppWeighted;
      existing.units += Math.max(1, Math.round(opp.amount / 240));
      existing.opportunityCount += 1;
      existing.probabilitySum += prob;
      rowMap.set(key, existing);
    }
  });

  const rows = Array.from(rowMap.values()).map((r) => ({
    product: r.product,
    month: r.month,
    expectedRevenue: r.expectedRevenue,
    units: r.units,
    opportunityCount: r.opportunityCount,
    probabilityAvg: r.opportunityCount > 0 ? Math.round(r.probabilitySum / r.opportunityCount) : 50,
  }));

  const totalExpectedRevenue = rows.reduce((acc, r) => acc + r.expectedRevenue, 0);

  return {
    totalExpectedRevenue,
    totalDeals: openOpps.length,
    rows,
  };
};

export const sendForecastToWarehousing = (
  sentBy: string,
  opportunities: Opportunity[],
  quotations: Quotation[] = []
): SalesForecast => {
  const current = getStoredForecasts();
  const computed = computeDemandForecastFromPipeline(opportunities, quotations);
  const now = new Date();
  const nextId = `FCST-${now.toISOString().slice(0, 10)}-${String(current.length + 1).padStart(3, '0')}`;

  const newForecast: SalesForecast = {
    id: nextId,
    sentBy,
    sentAt: now.toISOString(),
    summary: `Sales & Demand Forecast (${computed.rows.length} product/month projections)`,
    totalExpectedRevenue: computed.totalExpectedRevenue,
    totalDeals: computed.totalDeals,
    rows: computed.rows,
  };

  const updated = [newForecast, ...current];
  saveStoredForecasts(updated);

  notify('Warehousing', {
    type: 'forecast',
    itemId: newForecast.id,
    title: `Sales Demand Forecast: ${nextId}`,
    body: `New sales demand forecast transmitted by ${sentBy}. Expected revenue $${computed.totalExpectedRevenue.toLocaleString()} across ${computed.totalDeals} pipeline opportunities.`,
    link: '/warehousing',
    actor: sentBy,
  });

  return newForecast;
};

export const resetAllToDemo = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(INITIAL_LEADS));
    localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(INITIAL_OPPORTUNITIES));
    localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(INITIAL_QUOTATIONS));
    localStorage.setItem(
      STORAGE_KEYS.QUOTATION_REVISIONS,
      JSON.stringify(INITIAL_QUOTATION_REVISIONS)
    );
    localStorage.removeItem(STORAGE_KEYS.LEGACY_QUOTATION);
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(INITIAL_NEGOTIATION_ROUNDS));
    localStorage.setItem(STORAGE_KEYS.SALES_ORDERS, JSON.stringify(INITIAL_SALES_ORDERS));
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(INITIAL_CANCELLATIONS));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.PROMO_RULES, JSON.stringify(INITIAL_PROMO_RULES));
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(INITIAL_BUDGET));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.LEGAL_REVIEWS, JSON.stringify(INITIAL_LEGAL_REVIEWS));
    localStorage.setItem(STORAGE_KEYS.SUMMARIES, JSON.stringify(INITIAL_DAILY_SUMMARIES));
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(INITIAL_FEEDBACKS));
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(INITIAL_RESERVATIONS));
    localStorage.setItem(STORAGE_KEYS.DISCOUNT_BUDGET, JSON.stringify(INITIAL_DISCOUNT_BUDGET));
    localStorage.setItem(STORAGE_KEYS.APPROVALS, JSON.stringify(INITIAL_APPROVALS));
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS_LOYALTY, JSON.stringify(INITIAL_CUSTOMERS_LOYALTY));
    localStorage.setItem(STORAGE_KEYS.FORECASTS, JSON.stringify(INITIAL_FORECASTS));
    localStorage.setItem(DATASET_VERSION_KEY, CURRENT_DATASET_VERSION);
    try {
      sessionStorage.removeItem(SELECTED_QUOTATION_KEY);
    } catch {
      // Ignore sessionStorage failures
    }
    notifyChange('ALL');
  }
};
