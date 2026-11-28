/**
 * Standardized Formatting Utilities for Ridgeline Mountain Outfitters (RMO)
 * Compliant with DESIGN.md specifications.
 */

export function formatCurrency(
  value: number | undefined | null,
  options: { decimals?: number; compact?: boolean } = {}
): string {
  if (value === undefined || value === null || isNaN(value)) {
    return '$0.00';
  }

  const { decimals = 2, compact = false } = options;

  if (compact && Math.abs(value) >= 1000) {
    if (Math.abs(value) >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${(value / 1000).toFixed(0)}k`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(
  value: number | undefined | null,
  decimals = 1
): string {
  if (value === undefined || value === null || isNaN(value)) {
    return '0.0%';
  }
  return `${value.toFixed(decimals)}%`;
}

export function formatDate(
  dateInput: string | Date | undefined | null,
  options: { format?: 'short' | 'medium' | 'iso' | 'full' } = {}
): string {
  if (!dateInput) return '—';

  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return String(dateInput);

  const { format = 'medium' } = options;

  if (format === 'iso') {
    return date.toISOString().slice(0, 10);
  }

  if (format === 'short') {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  if (format === 'full') {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  // medium default: '28 Oct 2026'
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
