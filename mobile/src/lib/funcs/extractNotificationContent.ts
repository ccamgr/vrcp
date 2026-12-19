// src/lib/funcs/extractNotificationContent.ts
import { Notification } from "@/generated/vrcapi";

export interface ExtractedNotification {
  title: string;
  contents: string[];
}

export function extractNotificationContent(notification: Notification): ExtractedNotification {
  const type = notification.type;
  return {
    title: String(type),
    contents: notification.message ? [notification.message] : [],
  };
}
