import {
  Opportunity,
  ProductItem,
  Quotation,
  QuotationLineItem,
  QuotationRevision,
  QuotationSnapshot,
  QuotationStatus,
} from '@/types';

/**
 * Deterministic workspace reference date aligned with seeded Oct–Nov 2026 demo records.
 * Used as the default clock for quotation expiration checks so seeded/CI flows remain
 * deterministic across calendar dates, while allowing callers to pass a custom Date.
 */
export const QUOTATION_REFERENCE_DATE = new Date(2026, 10, 10, 0, 0, 0, 0); // Nov 10, 2026

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Parse a quotation validity date string (ISO YYYY-MM-DD or "Nov 30, 2026") into a local midnight Date.
 */
export function parseQuotationDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day, 0, 0, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const namedMatch = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed);
  if (namedMatch) {
    const monthIdx = MONTHS[namedMatch[1].toLowerCase()];
    if (monthIdx !== undefined) {
      const day = Number(namedMatch[2]);
      const year = Number(namedMatch[3]);
      const d = new Date(year, monthIdx, day, 0, 0, 0, 0);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0);
}

/**
 * Determine whether a quotation is expired by explicit status or past validUntil date.
 */
export function isQuotationExpired(
  quotation: Pick<Quotation, 'status' | 'validUntil'>,
  referenceDate: Date = QUOTATION_REFERENCE_DATE
): boolean {
  if (quotation.status === 'Expired') return true;
  if (quotation.status === 'Converted' || quotation.status === 'Rejected') return false;
  const expiry = parseQuotationDate(quotation.validUntil);
  if (!expiry) return false;
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  return expiry.getTime() < refMidnight.getTime();
}

/**
 * Compute the effective quotation status, deriving 'Expired' when validUntil is past referenceDate.
 */
export function getEffectiveQuotationStatus(
  quotation: Pick<Quotation, 'status' | 'validUntil'>,
  referenceDate: Date = QUOTATION_REFERENCE_DATE
): QuotationStatus {
  if (isQuotationExpired(quotation, referenceDate)) {
    return 'Expired';
  }
  return quotation.status;
}

/**
 * Determine whether a quotation counts as active for an opportunity (one active quotation per opportunity).
 */
export function isQuotationActiveForOpportunity(
  quotation: Pick<Quotation, 'status' | 'validUntil'>,
  referenceDate: Date = QUOTATION_REFERENCE_DATE
): boolean {
  const effective = getEffectiveQuotationStatus(quotation, referenceDate);
  return effective !== 'Expired' && effective !== 'Rejected';
}

/**
 * Deep-clone line items and capture an immutable quotation snapshot.
 */
export function createSnapshotFromQuotation(quote: Quotation): QuotationSnapshot {
  return {
    items: quote.lineItems.map((item) => ({ ...item })),
    subtotal: quote.subtotalGross,
    discountPercent: quote.discountPercent,
    discountAmount: quote.discountAmount,
    finalTotal: quote.finalTotal,
    validUntil: quote.validUntil,
    paymentTerms: quote.paymentTerms || 'Net 30',
    deliveryTerms: quote.deliveryTerms || 'Standard Freight · FOB Denver',
    notes: quote.notes || '',
  };
}

/**
 * Compute the next sequential QUO-XXX identifier across existing quotations and archived IDs.
 */
export function getNextQuotationId(quotations: Quotation[], extraIds: string[] = []): string {
  let maxNum = 0;
  for (const id of [...quotations.map((q) => q.id), ...extraIds]) {
    const match = /^QUO-(\d+)$/i.exec(id.trim());
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `QUO-${String(maxNum + 1).padStart(3, '0')}`;
}

/**
 * Build realistic initial line items for a newly created quotation linked to an opportunity.
 */
export function buildInitialLineItemsForOpportunity(
  opp: Opportunity,
  products: ProductItem[]
): QuotationLineItem[] {
  const targetAmount = opp.amount > 0 ? opp.amount : 2400;
  const firstProduct = products[0];
  if (!firstProduct) {
    return [
      {
        id: 'item-1',
        productName: 'Alpine Shell',
        sku: 'SKU-001',
        quantity: Math.max(1, Math.round(targetAmount / 120)),
        unitPrice: 120,
        discountPercent: 0,
        stockStatus: 'Not checked',
        lineTotal: Math.max(1, Math.round(targetAmount / 120)) * 120,
      },
    ];
  }

  // Pick a product whose basePrice aligns cleanly with the opportunity amount
  const bestProduct =
    products.find((p) => targetAmount >= p.basePrice * 4 && targetAmount % p.basePrice === 0) ??
    products.find((p) => targetAmount >= p.basePrice * 2) ??
    firstProduct;

  const qty = Math.max(1, Math.round(targetAmount / bestProduct.basePrice));
  return [
    {
      id: 'item-1',
      productName: bestProduct.name.split(' (')[0],
      sku: bestProduct.sku,
      quantity: qty,
      unitPrice: bestProduct.basePrice,
      discountPercent: 0,
      stockStatus: 'Not checked',
      lineTotal: qty * bestProduct.basePrice,
    },
  ];
}

/**
 * Format a Date as YYYY-MM-DD using local calendar fields.
 */
export function formatDateYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Default validity window for newly created quotations: validFrom = creation date, validUntil = +30 days.
 */
export function getDefaultValidityDates(referenceDate: Date = new Date()): {
  validFrom: string;
  validUntil: string;
} {
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const end = new Date(start);
  end.setDate(end.getDate() + 30);
  return {
    validFrom: formatDateYMD(start),
    validUntil: formatDateYMD(end),
  };
}

/**
 * Determine whether a quotation's customer tier is Trade.
 */
export function isTradeCustomerTier(customerTier?: string): boolean {
  return /\btrade\b/i.test(customerTier ?? '');
}

/**
 * Return the tier-appropriate default unit price for a product:
 * Trade -> tradePrice, all other tiers -> basePrice.
 */
export function getTierDefaultUnitPrice(
  product: Pick<ProductItem, 'basePrice' | 'tradePrice'>,
  customerTier?: string
): number {
  return isTradeCustomerTier(customerTier) ? product.tradePrice : product.basePrice;
}

/**
 * Validate an inline unit price input string (rejects empty, non-numeric, zero, or negative).
 */
export function validateUnitPriceInput(raw: string): {
  valid: boolean;
  value?: number;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Unit price is required' };
  }
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    return { valid: false, error: 'Enter a valid numeric price' };
  }
  if (parsed <= 0) {
    return { valid: false, error: 'Unit price must be greater than 0' };
  }
  return { valid: true, value: parsed };
}

/**
 * Validate a quotation validUntil date (required, valid date, strictly in the future).
 */
export function validateValidUntilDate(
  validUntil: string,
  validFrom?: string,
  referenceDate: Date = QUOTATION_REFERENCE_DATE
): { valid: boolean; error?: string } {
  const trimmed = validUntil.trim();
  if (!trimmed) {
    return { valid: false, error: 'Valid Until date is required.' };
  }
  const parsedUntil = parseQuotationDate(trimmed);
  if (!parsedUntil) {
    return { valid: false, error: 'Enter a valid date (YYYY-MM-DD).' };
  }
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const parsedFrom = parseQuotationDate(validFrom);
  const minBoundary =
    parsedFrom && parsedFrom.getTime() > refMidnight.getTime() ? parsedFrom : refMidnight;

  if (parsedUntil.getTime() <= minBoundary.getTime()) {
    return {
      valid: false,
      error: `Valid Until must be a future date (after ${formatDateYMD(minBoundary)}).`,
    };
  }
  return { valid: true };
}

/**
 * Sort revisions ascending by revisionNumber.
 */
export function sortRevisionsAsc(revisions: QuotationRevision[]): QuotationRevision[] {
  return [...revisions].sort((a, b) => a.revisionNumber - b.revisionNumber);
}
