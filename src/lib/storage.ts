'use client';

import {
  Lead,
  Opportunity,
  Quotation,
  NegotiationRound,
  SalesOrder,
  CancellationRefundRequest,
  ProductItem,
  PromotionalRule,
  BudgetRequest,
} from '@/types';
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
} from './mock-data';

const STORAGE_KEYS = {
  AUTH: 'rmo_auth_user',
  LEADS: 'rmo_leads_data',
  OPPORTUNITIES: 'rmo_opps_data',
  QUOTATION: 'rmo_quote_data',
  NEGOTIATIONS: 'rmo_negotiations_data',
  SALES_ORDERS: 'rmo_sales_orders_data',
  CANCELLATIONS: 'rmo_cancellations_data',
  PRODUCTS: 'rmo_products_data',
  PROMO_RULES: 'rmo_promo_rules_data',
  BUDGET: 'rmo_budget_data',
};

const notifyChange = (key: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rmo_storage_update', { detail: { key } }));
  }
};

export const getStoredAuth = () => {
  if (typeof window === 'undefined') return { email: 's.ahmed@rmo.com', name: 'Sarah Ahmed', role: 'Sales Representative' };
  const val = localStorage.getItem(STORAGE_KEYS.AUTH);
  if (!val) {
    const defaultUser = { email: 's.ahmed@rmo.com', name: 'Sarah Ahmed', role: 'Sales Representative', branch: 'Denver' };
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(defaultUser));
    return defaultUser;
  }
  try {
    return JSON.parse(val);
  } catch {
    return { email: 's.ahmed@rmo.com', name: 'Sarah Ahmed', role: 'Sales Representative' };
  }
};

export const setStoredAuth = (user: { email: string; name: string; role: string; branch?: string }) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(user));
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
    return JSON.parse(val);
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
    return JSON.parse(val);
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

export const updateOpportunityStage = (oppId: string, newStage: Opportunity['stage']) => {
  const opps = getStoredOpportunities();
  const updated = opps.map((o) => (o.id === oppId ? { ...o, stage: newStage } : o));
  saveStoredOpportunities(updated);
  return updated;
};

export const updateOpportunity = (oppId: string, partial: Partial<Opportunity>) => {
  const opps = getStoredOpportunities();
  const updated = opps.map((o) => (o.id === oppId ? { ...o, ...partial } : o));
  saveStoredOpportunities(updated);
  return updated;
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
    notifyChange('ALL');
  }
};

