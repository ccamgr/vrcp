type NotificationForDelivery = {
  id?: string;
  seen?: boolean;
  created_at: string;
};

export function selectBackgroundNotifications<T extends NotificationForDelivery>(
  notifications: T[],
  lastNotified: string | null,
): { notifications: T[]; latest: string | null } {
  let latest = lastNotified;
  const selected = notifications.filter((notification) => {
    if (!notification.id || notification.seen) return false;
    if (lastNotified && notification.created_at <= lastNotified) return false;
    if (!latest || notification.created_at > latest) latest = notification.created_at;
    return true;
  });
  return { notifications: selected, latest };
}
