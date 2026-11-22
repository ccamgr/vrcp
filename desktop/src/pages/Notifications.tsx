import { Bell, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { commands, type AppNotification } from "../bindings";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { StatusChip } from "../components/ui/StatusChip";

const unwrap = <T,>(
  result: { status: "ok"; data: T } | { status: "error"; error: string },
) => {
  if (result.status === "error") {
    throw new Error(result.error);
  }
  return result.data;
};

const formatNotificationType = (notificationType: string) =>
  notificationType.replace(/([a-z])([A-Z])/g, "$1 $2");

const formatCreatedAt = (createdAt: string) => {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime()) ? createdAt : date.toLocaleString();
};

export default function Notifications() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);
    try {
      setNotifications(unwrap(await commands.getNotifications()));
    } catch (loadError) {
      console.error("Failed to load notifications", loadError);
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setError(null);
      return;
    }
    void loadNotifications();
  }, [loadNotifications, user]);

  if (isAuthLoading) {
    return <div className="p-6 text-muted-foreground">Checking VRChat login...</div>;
  }

  if (!user) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <div>
          <Bell size={40} className="mx-auto mb-3 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Notifications</h2>
          <p className="mt-2 text-muted-foreground">Log in to view your VRChat notifications.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="vrcp-page-header">
        <div>
          <h2 className="text-2xl font-bold">Notifications</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your latest VRChat notifications.</p>
        </div>
        <Button
          onClick={() => void loadNotifications()}
          disabled={isLoading}
          icon={<RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />}
          variant="outline"
        >
          Refresh
        </Button>
      </header>

      <div className="overflow-y-auto bg-background px-8 py-6">
        {error && (
          <div className="vrcp-alert--error mb-4" role="alert">
            Failed to load notifications: {error}
          </div>
        )}
        {isLoading && notifications.length === 0 ? (
          <div className="text-muted-foreground">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="vrcp-empty-state">
            No notifications.
          </div>
        ) : (
          <Card className="divide-y divide-border">
            {notifications.map((notification) => (
              <article key={notification.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {notification.unread && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                      <StatusChip tone={notification.unread ? "primary" : "neutral"}>
                        {formatNotificationType(notification.type)}
                      </StatusChip>
                    </div>
                    {notification.senderUsername && (
                      <p className="mt-2 text-sm text-foreground">
                        {notification.senderUsername}
                      </p>
                    )}
                    {notification.message && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {notification.message}
                      </p>
                    )}
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground">
                    {formatCreatedAt(notification.createdAt)}
                  </time>
                </div>
              </article>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
