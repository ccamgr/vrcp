import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { commands, type FriendInstance } from "../bindings";
import { useAuth } from "../context/AuthContext";
import { confirmDirectLaunch } from "../lib/native";
import { launchDirectInstance, sendSelfInvite } from "../lib/vrchat";
import { Button } from "../components/ui/Button";
import { InstanceCard } from "../components/ui/InstanceCard";

const unwrap = <T,>(
  result: { status: "ok"; data: T } | { status: "error"; error: string },
) => {
  if (result.status === "error") {
    throw new Error(result.error);
  }
  return result.data;
};

export default function Top() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [instances, setInstances] = useState<FriendInstance[]>([]);
  const [isFavoriteSortAvailable, setIsFavoriteSortAvailable] = useState(true);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invitingInstanceKey, setInvitingInstanceKey] = useState<string | null>(null);
  const [launchingInstanceKey, setLaunchingInstanceKey] = useState<string | null>(null);
  const [confirmingLaunchInstanceKey, setConfirmingLaunchInstanceKey] = useState<string | null>(
    null,
  );
  const [invitedInstanceKey, setInvitedInstanceKey] = useState<string | null>(null);
  const [launchedInstanceKey, setLaunchedInstanceKey] = useState<string | null>(null);
  const [inviteFailedInstanceKey, setInviteFailedInstanceKey] = useState<string | null>(null);
  const [launchFailedInstanceKey, setLaunchFailedInstanceKey] = useState<string | null>(null);

  const getInstanceKey = (instance: FriendInstance) =>
    `${instance.worldId}:${instance.instanceId}`;

  const loadInstances = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);
    setIsFavoriteSortAvailable(true);
    setInvitedInstanceKey(null);
    setLaunchedInstanceKey(null);
    setInviteFailedInstanceKey(null);
    setLaunchFailedInstanceKey(null);
    try {
      const response = unwrap(await commands.getFriendInstances());
      setInstances(response.instances);
      setIsFavoriteSortAvailable(response.favoriteSortAvailable);
      if (!response.favoriteSortAvailable) {
        setShowFavoritesOnly(false);
      }
    } catch (loadError) {
      console.error("Failed to load friend instances", loadError);
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const handleInvite = async (instance: FriendInstance) => {
    const instanceKey = getInstanceKey(instance);
    setInvitingInstanceKey(instanceKey);
    setInviteFailedInstanceKey(null);
    try {
      await sendSelfInvite(instance.worldId, instance.instanceId);
      setInvitedInstanceKey(instanceKey);
    } catch (inviteError) {
      console.error("Failed to send self-invite", inviteError);
      setInviteFailedInstanceKey(instanceKey);
    } finally {
      setInvitingInstanceKey(null);
    }
  };

  const handleDirectLaunch = async (instance: FriendInstance) => {
    const instanceKey = getInstanceKey(instance);
    setConfirmingLaunchInstanceKey(instanceKey);
    let confirmed = false;
    try {
      confirmed = await confirmDirectLaunch(instance.worldName);
    } catch (confirmationError) {
      console.error("Failed to show direct launch confirmation", confirmationError);
      setLaunchFailedInstanceKey(instanceKey);
      return;
    } finally {
      setConfirmingLaunchInstanceKey(null);
    }
    if (!confirmed) return;

    setLaunchingInstanceKey(instanceKey);
    setLaunchFailedInstanceKey(null);
    try {
      await launchDirectInstance(instance.worldId, instance.instanceId);
      setLaunchedInstanceKey(instanceKey);
    } catch (launchError) {
      console.error("Failed to launch VRChat", launchError);
      setLaunchFailedInstanceKey(instanceKey);
    } finally {
      setLaunchingInstanceKey(null);
    }
  };

  useEffect(() => {
    if (!user) {
      setInstances([]);
      setError(null);
      setIsFavoriteSortAvailable(true);
      return;
    }
    void loadInstances();
  }, [loadInstances, user]);

  const visibleInstances = showFavoritesOnly
    ? instances.filter((instance) => instance.favoriteFriendCount > 0)
    : instances;

  if (isAuthLoading) {
    return <div className="p-6 text-muted-foreground">Checking VRChat login...</div>;
  }

  if (!user) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <div>
          <Users size={40} className="mx-auto mb-3 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Friend Instances</h2>
          <p className="mt-2 text-muted-foreground">
            Log in from the sidebar to see where your friends are playing.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-border bg-popover/70 px-8 py-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Friend Instances</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Friends currently in joinable worlds.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowFavoritesOnly((value) => !value)}
            disabled={!isFavoriteSortAvailable}
            variant={showFavoritesOnly ? "secondary" : "quiet"}
          >
            Favorites only
          </Button>
          <Button
            onClick={() => void loadInstances()}
            disabled={isLoading}
            icon={<RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />}
            variant="outline"
          >
            Refresh
          </Button>
        </div>
      </header>

      <div className="overflow-y-auto bg-background px-8 py-6">
        {error && (
          <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            Failed to load friend instances: {error}
          </div>
        )}
        {!error && !isFavoriteSortAvailable && (
          <div className="mb-4 rounded-lg border border-yellow-300/40 bg-yellow-300/10 p-4 text-sm text-yellow-200">
            Favorite friend data could not be loaded. Instances are sorted by total
            friend count.
          </div>
        )}
        {isLoading && instances.length === 0 ? (
          <div className="text-muted-foreground">Loading friend instances...</div>
        ) : visibleInstances.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
            {showFavoritesOnly
              ? "None of your favorite friends are currently in a joinable world."
              : "None of your friends are currently in a joinable world."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
            {visibleInstances.map((instance) => {
              const instanceKey = getInstanceKey(instance);
              const isInviting = invitingInstanceKey === instanceKey;
              const isLaunching = launchingInstanceKey === instanceKey;
              const isConfirmingLaunch = confirmingLaunchInstanceKey === instanceKey;
              const isInvited = invitedInstanceKey === instanceKey;
              const isLaunched = launchedInstanceKey === instanceKey;
              const inviteFailed = inviteFailedInstanceKey === instanceKey;
              const launchFailed = launchFailedInstanceKey === instanceKey;
              const inviteLabel = isInviting
                ? "Sending self-invite"
                : isInvited
                  ? "Invite sent"
                  : "Invite myself";
              const launchLabel = isConfirmingLaunch
                ? "Confirming direct launch"
                : isLaunching
                  ? "Launching VRChat"
                  : isLaunched
                    ? "Launch requested"
                    : "Launch VRChat and join this instance directly";

              return (
                <InstanceCard
                  key={instanceKey}
                  instance={instance}
                  inviteFailed={inviteFailed}
                  inviteLabel={inviteLabel}
                  invited={isInvited}
                  inviting={isInviting}
                  launchFailed={launchFailed}
                  launchLabel={launchLabel}
                  launched={isLaunched}
                  launching={isLaunching}
                  confirmingLaunch={isConfirmingLaunch}
                  onInvite={() => void handleInvite(instance)}
                  onLaunch={() => void handleDirectLaunch(instance)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
