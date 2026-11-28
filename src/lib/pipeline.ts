import { OpportunityStage, UserRole } from '@/types';
import { can } from './permissions';

export const OPEN_STAGES: readonly OpportunityStage[] = [
  'New',
  'Qualified',
  'Proposal',
  'Negotiation',
] as const;

export const CLOSED_STAGES: readonly OpportunityStage[] = [
  'Closed Won',
  'Closed Lost',
] as const;

export const ALL_STAGES: readonly OpportunityStage[] = [
  ...OPEN_STAGES,
  ...CLOSED_STAGES,
] as const;

export interface StageTransitionResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Shared pipeline stage transition validator (FR-06 / UC-6 / US-06).
 *
 * Rules:
 * - Ordered open stages: New -> Qualified -> Proposal -> Negotiation -> Closed Won / Closed Lost.
 * - Closed opportunities (Closed Won, Closed Lost) are final: no moves out of them.
 * - Closed Won and Closed Lost are reachable ONLY from Negotiation.
 * - Forward moves among open stages go strictly one stage at a time (no skipping).
 * - Backward moves among open stages are allowed for Sales Manager only.
 */
export function canTransition(
  from: OpportunityStage,
  to: OpportunityStage,
  role?: UserRole | string | null
): StageTransitionResult {
  if (from === to) {
    return {
      allowed: false,
      reason: `Opportunity is already in ${from}.`,
    };
  }

  // Executive and Director override permissions: can do it all and override closed stages
  const isExecutiveOverride =
    can(role, 'override_closed_opportunity') ||
    role === 'Executive' ||
    role === 'S&RO Director';

  if (from === 'Closed Won' || from === 'Closed Lost') {
    if (isExecutiveOverride) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Closed opportunities (${from}) are final and cannot be moved.`,
    };
  }

  if (to === 'Closed Won' || to === 'Closed Lost') {
    if (from !== 'Negotiation' && !isExecutiveOverride) {
      return {
        allowed: false,
        reason: `${to} is only reachable from Negotiation.`,
      };
    }
    return { allowed: true };
  }

  const fromIdx = OPEN_STAGES.indexOf(from);
  const toIdx = OPEN_STAGES.indexOf(to);

  if (fromIdx === -1 || toIdx === -1) {
    if (isExecutiveOverride) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Invalid stage transition from ${from} to ${to}.`,
    };
  }

  if (toIdx > fromIdx) {
    if (toIdx - fromIdx !== 1 && !isExecutiveOverride) {
      return {
        allowed: false,
        reason: 'Forward stage moves must go one stage at a time.',
      };
    }
    return { allowed: true };
  }

  // Backward move (toIdx < fromIdx)
  if (!can(role, 'move_opportunity_backward')) {
    return {
      allowed: false,
      reason: 'Only a Sales Manager, Director, or Executive can move an opportunity back a stage.',
    };
  }

  return { allowed: true };
}

export function formatStageTimestamp(date: Date = new Date()): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(date.getDate()).padStart(2, '0');
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} · ${hours}:${mins}`;
}
