'use client';

import {
  NotificationItem,
  NotificationOutcome,
  NotificationType,
  UserRole,
} from '@/types';
import {
  getStoredNotifications,
  saveStoredNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from './storage';

export interface NotifyPayload {
  type: NotificationType;
  itemId?: string;
  title: string;
  body: string;
  link: string;
  actor?: string;
}

/**
 * Create a role-targeted notification in localStorage (rmo_notifications_v1)
 * and dispatch an rmo_storage_update event for UI subscribers.
 */
export function notify(role: UserRole, payload: NotifyPayload): NotificationItem {
  const newItem: NotificationItem = {
    id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role,
    type: payload.type,
    itemId: payload.itemId,
    title: payload.title,
    body: payload.body,
    link: payload.link,
    actor: payload.actor,
    createdAt: new Date().toISOString(),
  };

  const current = getStoredNotifications();
  saveStoredNotifications([newItem, ...current]);
  return newItem;
}

/**
 * Mark matching notification(s) for an itemId as resolved with outcome, actor, and timestamp.
 * Resolved notifications are also marked read so they appear under Read with their outcome badge.
 */
export function resolveFor(
  itemId: string,
  outcome: NotificationOutcome,
  by: string
): NotificationItem[] {
  const current = getStoredNotifications();
  const now = new Date().toISOString();
  let changed = false;

  const updated = current.map((n) => {
    if (n.itemId !== itemId || n.resolved) return n;
    changed = true;
    return {
      ...n,
      readAt: n.readAt ?? now,
      resolved: {
        outcome,
        by,
        at: now,
      },
    };
  });

  if (changed) {
    saveStoredNotifications(updated);
  }
  return updated;
}

export function isNotificationPending(n: NotificationItem): boolean {
  return !n.readAt && !n.resolved;
}

export function isNotificationRead(n: NotificationItem): boolean {
  return Boolean(n.readAt || n.resolved);
}

export function getNotificationsForRole(
  notifications: NotificationItem[],
  role?: UserRole | null
): NotificationItem[] {
  if (!role) return [];
  return notifications
    .filter((n) => n.role === role)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getUnreadCountForRole(
  notifications: NotificationItem[],
  role?: UserRole | null
): number {
  return getNotificationsForRole(notifications, role).filter(isNotificationPending).length;
}

export { markNotificationRead, markAllNotificationsRead };
