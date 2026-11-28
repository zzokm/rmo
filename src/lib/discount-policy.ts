import { BudgetRequest } from '@/types';

export type DiscountApprovalTier = 'Sales Rep' | 'Sales Manager' | 'S&RO Director';

export interface DiscountPolicyEvaluation {
  tier: DiscountApprovalTier;
  approver: string;
  badgeLabel: string;
  requiresApproval: boolean;
  approvedBudget: number;
  remainingBudget: number;
  projectedRemainingBudget: number;
  projectedUtilizationPercent: number;
  exceedsBudget: boolean;
}

/**
 * Evaluate S&RO tiered discount approval hierarchy and annual budget impact (FR-18):
 * - 0–10%: Sales Representative (authorized without escalation)
 * - 10.1–15%: Sales Manager approval required
 * - 15.1%+ up to allocated budget: S&RO Director approval required
 * - Exceeding remaining annual budget: Blocked
 */
export function evaluateDiscountPolicy(
  discountPercent: number,
  discountAmount: number,
  budget?: BudgetRequest | null
): DiscountPolicyEvaluation {
  const pct = Number.isFinite(discountPercent) ? Math.max(0, discountPercent) : 0;
  const amount = Number.isFinite(discountAmount) ? Math.max(0, discountAmount) : 0;

  let tier: DiscountApprovalTier = 'Sales Rep';
  let approver = 'Sales Representative';
  let badgeLabel = '0–10% · Sales Rep Authorized';
  let requiresApproval = false;

  if (pct > 15) {
    tier = 'S&RO Director';
    approver = 'S&RO Director';
    badgeLabel = '15.1%+ · S&RO Director Approval Required';
    requiresApproval = true;
  } else if (pct > 10) {
    tier = 'Sales Manager';
    approver = 'Sales Manager';
    badgeLabel = '10.1–15% · Sales Manager Approval Required';
    requiresApproval = true;
  }

  const approvedBudget = budget?.approvedBudget ?? budget?.requestedAmount ?? 350000;
  const currentUtil = budget?.budgetUtilization ?? 42.5;
  const remainingBudget = Math.max(0, approvedBudget * (1 - currentUtil / 100));
  const exceedsBudget = amount > remainingBudget;
  const projectedRemainingBudget = Math.max(0, remainingBudget - amount);
  const projectedUtilizationPercent =
    approvedBudget > 0
      ? Math.min(100, ((approvedBudget - projectedRemainingBudget) / approvedBudget) * 100)
      : 100;

  return {
    tier,
    approver,
    badgeLabel,
    requiresApproval,
    approvedBudget,
    remainingBudget,
    projectedRemainingBudget,
    projectedUtilizationPercent,
    exceedsBudget,
  };
}
