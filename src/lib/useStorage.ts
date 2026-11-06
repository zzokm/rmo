'use client';

import { useState, useEffect } from 'react';
import {
  getStoredAuth,
  getStoredLeads,
  getStoredOpportunities,
  getStoredQuotation,
  getStoredNegotiations,
  getStoredSalesOrders,
  getStoredCancellations,
  getStoredProducts,
  getStoredPromoRules,
  getStoredBudget,
} from './storage';

export function useRmoData() {
  const [auth, setAuth] = useState(getStoredAuth());
  const [leads, setLeads] = useState(getStoredLeads());
  const [opportunities, setOpportunities] = useState(getStoredOpportunities());
  const [quotation, setQuotation] = useState(getStoredQuotation());
  const [negotiations, setNegotiations] = useState(getStoredNegotiations());
  const [salesOrders, setSalesOrders] = useState(getStoredSalesOrders());
  const [cancellations, setCancellations] = useState(getStoredCancellations());
  const [products, setProducts] = useState(getStoredProducts());
  const [promoRules, setPromoRules] = useState(getStoredPromoRules());
  const [budget, setBudget] = useState(getStoredBudget());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Initial sync
    setAuth(getStoredAuth());
    setLeads(getStoredLeads());
    setOpportunities(getStoredOpportunities());
    setQuotation(getStoredQuotation());
    setNegotiations(getStoredNegotiations());
    setSalesOrders(getStoredSalesOrders());
    setCancellations(getStoredCancellations());
    setProducts(getStoredProducts());
    setPromoRules(getStoredPromoRules());
    setBudget(getStoredBudget());

    const handler = () => {
      setAuth(getStoredAuth());
      setLeads(getStoredLeads());
      setOpportunities(getStoredOpportunities());
      setQuotation(getStoredQuotation());
      setNegotiations(getStoredNegotiations());
      setSalesOrders(getStoredSalesOrders());
      setCancellations(getStoredCancellations());
      setProducts(getStoredProducts());
      setPromoRules(getStoredPromoRules());
      setBudget(getStoredBudget());
    };

    window.addEventListener('rmo_storage_update', handler);
    return () => window.removeEventListener('rmo_storage_update', handler);
  }, []);

  return {
    mounted,
    auth,
    leads,
    opportunities,
    quotation,
    negotiations,
    salesOrders,
    cancellations,
    products,
    promoRules,
    budget,
  };
}

