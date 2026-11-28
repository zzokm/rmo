'use client';

import {
  AuthUser,
  Lead,
  Opportunity,
  Quotation,
  NegotiationRound,
  SalesOrder,
  CancellationRefundRequest,
  ProductItem,
  PromotionalRule,
  BudgetRequest,
  NotificationItem,
  PostSalesFeedback,
  FeedbackRating,
} from '@/types';
import { isValidUserRole } from './auth';
import {
  INITIAL_LEADS,
  INITIAL_OPPORTUNITIES,
  INITIAL_QUOTATION,
  INITIAL_NEGOTIATION_ROUNDS,
  INITIAL_SALES_ORDERS,
  INITIAL_CANCELLATIONS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_RULES,
  INITIAL_BUDGET,
  INITIAL_NOTIFICATIONS,
  INITIAL_FEEDBACKS,
} from './mock-data';

export type { AuthUser };

const STORAGE_KEYS = {
  AUTH: 'rmo_auth_user',
  LEADS: 'rmo_leads_data_v2',
  OPPORTUNITIES: 'rmo_opps_data_v2',
  QUOTATION: 'rmo_quote_data_v2',
  NEGOTIATIONS: 'rmo_negotiations_data_v2',
  SALES_ORDERS: 'rmo_sales_orders_data_v2',
  CANCELLATIONS: 'rmo_cancellations_data_v2',
  PRODUCTS: 'rmo_products_data_v2',
  PROMO_RULES: 'rmo_promo_rules_data_v2',
  BUDGET: 'rmo_budget_data_v2',
  NOTIFICATIONS: 'rmo_notifications_v1',
  FEEDBACKS: 'rmo_feedback_v1',
};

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

export const getStoredLeads = (): Lead[] => {
  if (typeof window === 'undefined') return INITIAL_LEADS;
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
      const merged = [...(parsed || []), ...INITIAL_LEADS.filter((l) => !existingIds.has(l.id))];
      localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(merged));
      return merged;
    }
    return parsed;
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

export const getStoredOpportunities = (): Opportunity[] => {
  if (typeof window === 'undefined') return INITIAL_OPPORTUNITIES;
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
  actor = 'REP-001'
) => {
  const opps = getStoredOpportunities();
  const updated = opps.map((o) => {
    if (o.id !== oppId) return o;
    const history = o.stageHistory ?? [
      { stage: o.stage, date: '30 Oct 2026 · 09:00', actor },
    ];
    const nextHistory =
      o.stage === newStage
        ? history
        : [{ stage: newStage, date: 'Just now', actor }, ...history];
    return { ...o, stage: newStage, stageHistory: nextHistory };
  });
  saveStoredOpportunities(updated);
  return updated;
};

export const updateOpportunity = (
  oppId: string,
  partial: Partial<Opportunity>,
  actor = 'REP-001'
) => {
  const opps = getStoredOpportunities();
  const updated = opps.map((o) => {
    if (o.id !== oppId) return o;
    let nextHistory = o.stageHistory;
    if (partial.stage && partial.stage !== o.stage) {
      const baseHistory = o.stageHistory ?? [
        { stage: o.stage, date: '30 Oct 2026 · 09:00', actor },
      ];
      nextHistory = [{ stage: partial.stage, date: 'Just now', actor }, ...baseHistory];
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
  if (lead.status === 'Converted' && lead.opportunityId) {
    const existingOpp = opps.find((o) => o.id === lead.opportunityId);
    if (existingOpp) return { lead, opportunity: existingOpp };
  }

  let nextNum = opps.length + 1;
  const existingIds = new Set(opps.map((o) => o.id));
  while (existingIds.has(`OPP-${String(nextNum).padStart(3, '0')}`)) {
    nextNum += 1;
  }
  const newOppId = `OPP-${String(nextNum).padStart(3, '0')}`;

  const newOpp: Opportunity = {
    id: newOppId,
    title: `${lead.name} — ${lead.customerNeed}`,
    customerName: lead.name,
    tier: 'Trade',
    stage: 'Qualified',
    amount: lead.estimatedValue,
    originalAmount: lead.estimatedValue,
    assignedRep: lead.assignedTo && lead.assignedTo !== 'Unassigned' ? lead.assignedTo : 'Alex Morgan',
    probability: 40,
    expectedCloseDate: '2026-12-15',
    linkedLeadId: lead.id,
    notes: `Converted from ${lead.id} (${lead.email}).`,
    stageHistory: [
      { stage: 'Qualified', date: 'Just now', actor },
      { stage: 'New', date: lead.capturedAt.replace(' (auto)', ''), actor: 'SYSTEM' },
    ],
  };

  const updatedLead: Lead = {
    ...lead,
    status: 'Converted',
    opportunityId: newOppId,
    timeline: [
      ...(lead.timeline || []),
      {
        date: 'Just now',
        action: `Qualified → Converted (${newOppId})`,
        actor,
      },
    ],
  };

  saveStoredOpportunities([newOpp, ...opps]);
  saveStoredLeads(leads.map((l) => (l.id === leadId ? updatedLead : l)));

  return { lead: updatedLead, opportunity: newOpp };
};

export const getStoredQuotation = (): Quotation => {
  if (typeof window === 'undefined') return INITIAL_QUOTATION;
  const val = localStorage.getItem(STORAGE_KEYS.QUOTATION);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.QUOTATION, JSON.stringify(INITIAL_QUOTATION));
    return INITIAL_QUOTATION;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_QUOTATION;
  }
};

export const saveStoredQuotation = (quote: Quotation) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.QUOTATION, JSON.stringify(quote));
    notifyChange(STORAGE_KEYS.QUOTATION);
  }
};

export const getStoredNegotiations = (): NegotiationRound[] => {
  if (typeof window === 'undefined') return INITIAL_NEGOTIATION_ROUNDS;
  const val = localStorage.getItem(STORAGE_KEYS.NEGOTIATIONS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(INITIAL_NEGOTIATION_ROUNDS));
    return INITIAL_NEGOTIATION_ROUNDS;
  }
  try {
    return JSON.parse(val);
  } catch {
    return INITIAL_NEGOTIATION_ROUNDS;
  }
};

export const saveStoredNegotiations = (rounds: NegotiationRound[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(rounds));
    notifyChange(STORAGE_KEYS.NEGOTIATIONS);
  }
};

export const addNegotiationRound = (round: NegotiationRound) => {
  const current = getStoredNegotiations();
  const updated = [...current, round];
  saveStoredNegotiations(updated);

  // Also update quote revision number and final total
  const quote = getStoredQuotation();
  quote.revisionNumber = round.round;
  quote.finalTotal = round.offeredPrice;
  saveStoredQuotation(quote);

  return updated;
};

export const getStoredSalesOrders = (): SalesOrder[] => {
  if (typeof window === 'undefined') return INITIAL_SALES_ORDERS;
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

export const getStoredNotifications = (): NotificationItem[] => {
  if (typeof window === 'undefined') return INITIAL_NOTIFICATIONS;
  const val = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
  if (!val) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    return INITIAL_NOTIFICATIONS;
  }
  try {
    const parsed = JSON.parse(val);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
      return INITIAL_NOTIFICATIONS;
    }
    return parsed as NotificationItem[];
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
  if (!target || !target.unread) return current;
  const updated = current.map((n) => (n.id === id ? { ...n, unread: false } : n));
  saveStoredNotifications(updated);
  return updated;
};

export const markAllNotificationsRead = (): NotificationItem[] => {
  const current = getStoredNotifications();
  const updated = current.map((n) => ({ ...n, unread: false }));
  saveStoredNotifications(updated);
  return updated;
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

export const resetAllToDemo = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(INITIAL_LEADS));
    localStorage.setItem(STORAGE_KEYS.OPPORTUNITIES, JSON.stringify(INITIAL_OPPORTUNITIES));
    localStorage.setItem(STORAGE_KEYS.QUOTATION, JSON.stringify(INITIAL_QUOTATION));
    localStorage.setItem(STORAGE_KEYS.NEGOTIATIONS, JSON.stringify(INITIAL_NEGOTIATION_ROUNDS));
    localStorage.setItem(STORAGE_KEYS.SALES_ORDERS, JSON.stringify(INITIAL_SALES_ORDERS));
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(INITIAL_CANCELLATIONS));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.PROMO_RULES, JSON.stringify(INITIAL_PROMO_RULES));
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(INITIAL_BUDGET));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(INITIAL_FEEDBACKS));
    notifyChange('ALL');
  }
};
