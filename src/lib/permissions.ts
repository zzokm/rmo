import { AuthUser, UserRole } from '@/types';
import { isValidUserRole } from './auth';

export type PermissionAction =
  | 'view_dashboard'
  | 'assign_lead'
  | 'manage_leads'
  | 'manage_opportunities'
  | 'move_opportunity_backward'
  | 'override_closed_opportunity'
  | 'manage_quotations'
  | 'approve_discount_manager'
  | 'approve_discount_director'
  | 'manage_negotiations'
  | 'manage_budget'
  | 'manage_sales_orders'
  | 'view_price_lists'
  | 'manage_promotional_rules'
  | 'view_reports'
  | 'search_sales_records'
  | 'view_approvals'
  | 'view_legal_inbox'
  | 'view_warehouse_availability'
  | 'view_finance_overview'
  | 'generate_finance_summary';

export type NavIconKey =
  | 'dashboard'
  | 'leads'
  | 'opportunities'
  | 'quotations'
  | 'negotiations'
  | 'budget'
  | 'sales-orders'
  | 'price-lists'
  | 'reports'
  | 'legal'
  | 'warehousing'
  | 'finance';

export interface RoleNavItem {
  name: string;
  href: string;
  iconKey: NavIconKey;
}

const SALES_CORE_NAV: RoleNavItem[] = [
  { name: 'Leads', href: '/leads', iconKey: 'leads' },
  { name: 'Opportunities', href: '/opportunities', iconKey: 'opportunities' },
  { name: 'Quotations', href: '/quotations', iconKey: 'quotations' },
  { name: 'Negotiations', href: '/negotiations', iconKey: 'negotiations' },
  { name: 'Annual Budget & Tracking', href: '/budget', iconKey: 'budget' },
  { name: 'Sales Orders', href: '/sales-orders', iconKey: 'sales-orders' },
  { name: 'Price Lists', href: '/price-lists', iconKey: 'price-lists' },
  { name: 'Reports', href: '/reports', iconKey: 'reports' },
];

const DASHBOARD_NAV_ITEM: RoleNavItem = {
  name: 'Dashboard',
  href: '/',
  iconKey: 'dashboard',
};

const APPROVALS_NAV_ITEM: RoleNavItem = {
  name: 'Approvals',
  href: '/approvals',
  iconKey: 'quotations',
};

const ROLE_NAV_ITEMS: Record<UserRole, RoleNavItem[]> = {
  'Sales Manager': [DASHBOARD_NAV_ITEM, ...SALES_CORE_NAV, APPROVALS_NAV_ITEM],
  Executive: [DASHBOARD_NAV_ITEM, ...SALES_CORE_NAV, APPROVALS_NAV_ITEM],
  'Sales Representative': [...SALES_CORE_NAV],
  'S&RO Director': [DASHBOARD_NAV_ITEM, ...SALES_CORE_NAV, APPROVALS_NAV_ITEM],
  'S&RO Staff': [...SALES_CORE_NAV],
  'Legal & Compliance': [
    { name: 'Legal Review Inbox', href: '/legal', iconKey: 'legal' },
  ],
  Warehousing: [
    { name: 'Warehousing Availability', href: '/warehousing', iconKey: 'warehousing' },
  ],
  Finance: [
    { name: 'Finance Overview & Budget', href: '/finance', iconKey: 'finance' },
  ],
  Marketing: [
    { name: 'Campaign Feedback Reports', href: '/reports', iconKey: 'reports' },
    { name: 'Promotional Rules', href: '/price-lists', iconKey: 'price-lists' },
  ],
};

const DEFAULT_ROUTE_BY_ROLE: Record<UserRole, string> = {
  'Sales Manager': '/',
  Executive: '/',
  'Sales Representative': '/leads',
  'S&RO Director': '/',
  'S&RO Staff': '/leads',
  'Legal & Compliance': '/legal',
  Warehousing: '/warehousing',
  Finance: '/finance',
  Marketing: '/reports',
};

const EXTERNAL_ROLES: readonly UserRole[] = [
  'Legal & Compliance',
  'Warehousing',
  'Finance',
] as const;

const INTERNAL_SALES_ROLES: readonly UserRole[] = [
  'Sales Representative',
  'Sales Manager',
  'S&RO Director',
  'Executive',
  'S&RO Staff',
] as const;

const ACTION_ROLES: Record<PermissionAction, readonly UserRole[]> = {
  view_dashboard: ['Sales Manager', 'S&RO Director', 'Executive'],
  assign_lead: ['Sales Manager', 'S&RO Director', 'Executive'],
  manage_leads: INTERNAL_SALES_ROLES,
  manage_opportunities: INTERNAL_SALES_ROLES,
  move_opportunity_backward: ['Sales Manager', 'S&RO Director', 'Executive'],
  override_closed_opportunity: ['Executive', 'S&RO Director'],
  manage_quotations: INTERNAL_SALES_ROLES,
  approve_discount_manager: ['Sales Manager', 'S&RO Director', 'Executive'],
  approve_discount_director: ['S&RO Director', 'Executive'],
  manage_negotiations: INTERNAL_SALES_ROLES,
  manage_budget: INTERNAL_SALES_ROLES,
  manage_sales_orders: INTERNAL_SALES_ROLES,
  view_price_lists: [...INTERNAL_SALES_ROLES, 'Marketing'],
  manage_promotional_rules: ['Sales Manager', 'S&RO Director', 'Executive'],
  view_reports: [...INTERNAL_SALES_ROLES, 'Marketing'],
  search_sales_records: INTERNAL_SALES_ROLES,
  view_approvals: ['Sales Manager', 'S&RO Director', 'Executive'],
  view_legal_inbox: ['Legal & Compliance', 'S&RO Director', 'Executive'],
  view_warehouse_availability: ['Warehousing', 'S&RO Director', 'Executive'],
  view_finance_overview: ['Finance', 'S&RO Director', 'Executive'],
  generate_finance_summary: ['Sales Manager', 'S&RO Director', 'Executive'],
};

function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const [withoutQuery] = pathname.split('?');
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery || '/';
}

export function isExternalRole(role?: string | null): boolean {
  if (!isValidUserRole(role)) return false;
  return (EXTERNAL_ROLES as readonly string[]).includes(role);
}

export function getNavItemsForRole(role?: string | null): RoleNavItem[] {
  if (!isValidUserRole(role)) return [];
  return ROLE_NAV_ITEMS[role];
}

export function getDefaultRouteForRole(role?: string | null): string {
  if (!isValidUserRole(role)) return '/login';
  return DEFAULT_ROUTE_BY_ROLE[role];
}

/**
 * Hide-not-disable capability check for UI controls and actions.
 */
export function can(role: string | null | undefined, action: PermissionAction): boolean {
  if (!isValidUserRole(role)) return false;
  return ACTION_ROLES[action].includes(role);
}

/**
 * Route-level authorization derived directly from per-role navigation config.
 */
export function canAccessRoute(role: string | null | undefined, pathname: string): boolean {
  const cleanPath = normalizePath(pathname);
  if (cleanPath === '/login') return true;
  if (!isValidUserRole(role)) return false;
  if (role === 'Executive' || role === 'S&RO Director') {
    return true;
  }
  if (role === 'Finance' && cleanPath.startsWith('/finance/summaries/')) {
    return true;
  }
  return ROLE_NAV_ITEMS[role].some((item) => item.href === cleanPath);
}

/**
 * Lead status can be updated by the assigned Sales Representative, Sales Manager, S&RO Director, or Executive.
 */
export function canUpdateLeadStatus(
  auth: Pick<AuthUser, 'role' | 'name'> | null | undefined,
  assignedTo: string
): boolean {
  if (!auth || !isValidUserRole(auth.role)) return false;
  if (
    auth.role === 'Sales Manager' ||
    auth.role === 'S&RO Director' ||
    auth.role === 'Executive'
  ) {
    return true;
  }
  if (auth.role === 'Sales Representative') {
    return assignedTo === auth.name;
  }
  return false;
}
