import { AuthUser, SeededUser, UserRole } from '@/types';

export const USER_ROLES: readonly UserRole[] = [
  'Sales Representative',
  'Sales Manager',
  'S&RO Director',
  'Executive',
  'S&RO Staff',
  'Legal & Compliance',
  'Warehousing',
  'Finance',
  'Marketing',
] as const;

/**
 * 8 seeded demo accounts covering every internal and external SRS actor.
 */
export const SEEDED_USERS: readonly SeededUser[] = [
  {
    id: 'USR-001',
    name: 'Omar Khaled',
    email: 'o.khaled@rmo.com',
    password: 'RmoRep!2026',
    role: 'Sales Representative',
    branch: 'Denver (HQ)',
  },
  {
    id: 'USR-002',
    name: 'Karim Mansour',
    email: 'k.mansour@rmo.com',
    password: 'RmoMgr!2026',
    role: 'Sales Manager',
    branch: 'Denver (HQ)',
  },
  {
    id: 'USR-003',
    name: 'Nadia El-Sayed',
    email: 'n.elsayed@rmo.com',
    password: 'RmoDir!2026',
    role: 'S&RO Director',
    branch: 'Denver (HQ)',
  },
  {
    id: 'USR-004',
    name: 'Tariq Hassan',
    email: 't.hassan@rmo.com',
    password: 'RmoExec!2026',
    role: 'Executive',
    branch: 'Denver (HQ)',
  },
  {
    id: 'USR-005',
    name: 'Lina Farouk',
    email: 'l.farouk@rmo.com',
    password: 'RmoStaff!2026',
    role: 'S&RO Staff',
    branch: 'Boulder Outpost',
  },
  {
    id: 'USR-006',
    name: 'Hana Nabil',
    email: 'h.nabil@rmo.com',
    password: 'RmoLegal!2026',
    role: 'Legal & Compliance',
    branch: 'Corporate Legal',
  },
  {
    id: 'USR-007',
    name: 'Ziad Adel',
    email: 'z.adel@rmo.com',
    password: 'RmoWare!2026',
    role: 'Warehousing',
    branch: 'Denver Warehouse',
  },
  {
    id: 'USR-008',
    name: 'Salma Mostafa',
    email: 's.mostafa@rmo.com',
    password: 'RmoFin!2026',
    role: 'Finance',
    branch: 'Finance Cost Control',
  },
  {
    id: 'USR-009',
    name: 'Sara Mansour',
    email: 's.mansour@rmo.com',
    password: 'RmoMktg!2026',
    role: 'Marketing',
    branch: 'Marketing HQ',
  },
] as const;

export function isValidUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && (USER_ROLES as readonly string[]).includes(role);
}

export function toAuthUser(user: SeededUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    branch: user.branch,
  };
}

export function findSeededUserByEmail(email: string): SeededUser | undefined {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return undefined;
  return SEEDED_USERS.find((u) => u.email.toLowerCase() === normalized);
}

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string };

/**
 * Authenticate email (case-insensitive) and password (exact match) against SEEDED_USERS.
 */
export function authenticateSeededUser(email: string, password: string): AuthResult {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    return { ok: false, error: 'Enter your RMO corporate email address to continue.' };
  }
  if (!password) {
    return { ok: false, error: 'Enter your password to continue.' };
  }

  const matched = findSeededUserByEmail(cleanEmail);
  if (!matched || matched.password !== password) {
    return {
      ok: false,
      error: 'Invalid email or password. Check your credentials or select a demo account below.',
    };
  }

  return { ok: true, user: toAuthUser(matched) };
}
