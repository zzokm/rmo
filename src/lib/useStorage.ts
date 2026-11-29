'use client';

import { useSyncExternalStore } from 'react';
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
} from './mock-data';
import {
  getStoredAuth,
  getStoredLeads,
  getStoredOpportunities,
  getStoredQuotation,
  getStoredQuotations,
  getStoredQuotationRevisions,
  getStoredNegotiations,
  getStoredSalesOrders,
  getStoredCancellations,
  getStoredProducts,
  getStoredPromoRules,
  getStoredBudget,
  getStoredNotifications,
  getStoredLegalReviews,
  getStoredDailySummaries,
  getStoredFeedbacks,
  getStoredReservations,
  getStoredDiscountBudget,
  getStoredApprovals,
  getStoredCustomersLoyalty,
  getStoredForecasts,
  ensureStorageVersion,
} from './storage';

function readClientSnapshot() {
  ensureStorageVersion();
  const quotations = getStoredQuotations();
  return {
    mounted: true as const,
    auth: getStoredAuth(),
    leads: getStoredLeads(),
    opportunities: getStoredOpportunities(),
    quotation: getStoredQuotation(),
    quotations,
    quotationRevisions: getStoredQuotationRevisions(),
    negotiations: getStoredNegotiations(),
    salesOrders: getStoredSalesOrders(),
    cancellations: getStoredCancellations(),
    products: getStoredProducts(),
    promoRules: getStoredPromoRules(),
    budget: getStoredBudget(),
    notifications: getStoredNotifications(),
    legalReviews: getStoredLegalReviews(),
    dailySummaries: getStoredDailySummaries(),
    feedbacks: getStoredFeedbacks(),
    reservations: getStoredReservations(),
    discountBudget: getStoredDiscountBudget(),
    approvals: getStoredApprovals(),
    customersLoyalty: getStoredCustomersLoyalty(),
    forecasts: getStoredForecasts(),
  };
}

type RmoSnapshot = Omit<ReturnType<typeof readClientSnapshot>, 'mounted'> & {
  mounted: boolean;
};

const SERVER_SNAPSHOT: RmoSnapshot = {
  mounted: false,
  auth: null,
  leads: INITIAL_LEADS,
  opportunities: INITIAL_OPPORTUNITIES,
  quotation: INITIAL_QUOTATION,
  quotations: INITIAL_QUOTATIONS,
  quotationRevisions: INITIAL_QUOTATION_REVISIONS,
  negotiations: INITIAL_NEGOTIATION_ROUNDS,
  salesOrders: INITIAL_SALES_ORDERS,
  cancellations: INITIAL_CANCELLATIONS,
  products: INITIAL_PRODUCTS,
  promoRules: INITIAL_PROMO_RULES,
  budget: INITIAL_BUDGET,
  notifications: INITIAL_NOTIFICATIONS,
  legalReviews: [],
  dailySummaries: INITIAL_DAILY_SUMMARIES,
  feedbacks: INITIAL_FEEDBACKS,
  reservations: INITIAL_RESERVATIONS,
  discountBudget: INITIAL_DISCOUNT_BUDGET,
  approvals: INITIAL_APPROVALS,
  customersLoyalty: INITIAL_CUSTOMERS_LOYALTY,
  forecasts: INITIAL_FORECASTS,
};

let cachedClientSnapshot: RmoSnapshot | null = null;

function getClientSnapshot(): RmoSnapshot {
  if (!cachedClientSnapshot) {
    cachedClientSnapshot = readClientSnapshot();
  }
  return cachedClientSnapshot;
}

function getServerSnapshot(): RmoSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};

  const handler = () => {
    cachedClientSnapshot = null;
    callback();
  };

  window.addEventListener('rmo_storage_update', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('rmo_storage_update', handler);
    window.removeEventListener('storage', handler);
  };
}

export function useRmoData() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
