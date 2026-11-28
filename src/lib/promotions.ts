'use client';

import { PromotionalRule } from '@/types';

export interface PromoValidationResult {
  valid: boolean;
  rule?: PromotionalRule;
  error?: string;
  discountAmount: number;
}

export function validatePromoCode(
  rawCode: string,
  sku: string,
  customerTier: string | undefined,
  lineGrossTotal: number,
  rules: PromotionalRule[]
): PromoValidationResult {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, error: 'Promo code cannot be empty.' };
  }

  const rule = rules.find((r) => r.code.toUpperCase() === code);
  if (!rule) {
    return { valid: false, discountAmount: 0, error: `Unknown promo code "${code}".` };
  }

  const now = new Date();
  const start = new Date(rule.startDate);
  const end = new Date(rule.endDate);
  end.setHours(23, 59, 59, 999);

  if (now < start) {
    return {
      valid: false,
      rule,
      discountAmount: 0,
      error: `Promo code "${code}" is scheduled and not active until ${rule.startDate}.`,
    };
  }

  if (now > end || rule.status === 'Expired') {
    return {
      valid: false,
      rule,
      discountAmount: 0,
      error: `Promo code "${code}" expired on ${rule.endDate}.`,
    };
  }

  if (rule.status === 'Ineligible') {
    return {
      valid: false,
      rule,
      discountAmount: 0,
      error: `Promo code "${code}" is marked ineligible for the current terms.`,
    };
  }

  // Check product SKU applicability
  if (rule.appliesTo?.skus && rule.appliesTo.skus.length > 0) {
    const isSkuEligible = rule.appliesTo.skus.includes(sku);
    if (!isSkuEligible) {
      return {
        valid: false,
        rule,
        discountAmount: 0,
        error: `Promo code "${code}" is not eligible for product SKU ${sku}.`,
      };
    }
  }

  // Check customer tier applicability
  if (rule.appliesTo?.customerTiers && rule.appliesTo.customerTiers.length > 0 && customerTier) {
    const normalizedTier = customerTier.toLowerCase().includes('trade') ? 'Trade' : 'Retail';
    const isTierEligible = rule.appliesTo.customerTiers.includes(normalizedTier);
    if (!isTierEligible) {
      return {
        valid: false,
        rule,
        discountAmount: 0,
        error: `Promo code "${code}" is only valid for ${rule.appliesTo.customerTiers.join(', ')} customers.`,
      };
    }
  }

  // Calculate discount amount
  let discountAmount = 0;
  if (rule.kind === 'percent') {
    discountAmount = Math.round(((lineGrossTotal * rule.amount) / 100) * 100) / 100;
  } else {
    discountAmount = Math.min(lineGrossTotal, rule.amount);
  }

  return {
    valid: true,
    rule,
    discountAmount,
  };
}
