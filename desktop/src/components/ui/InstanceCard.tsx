import { Check, ExternalLink, LoaderCircle, MapPin, Send, Users } from "lucide-react";
import type { FriendInstance } from "../../bindings";
import { Card } from "./Card";
import { IconButton } from "./Button";
import { StatusChip } from "./StatusChip";
import { UserChip } from "./UserChip";

const instanceTypeLabel = (instanceType: string) => {
  switch (instanceType) {
    case "public":
      return "Public";
    case "friends":
      return "Friends";
    case "hidden":
      return "Friends+";
    case "private":
      return "Private";
    case "group":
      return "Group";
    default:
      return instanceType;
  }
};

const instanceNumber = (instanceId: string) => instanceId.split("~", 1)[0];

type InstanceCardProps = {
  instance: FriendInstance;
  inviteFailed: boolean;
  inviteLabel: string;
  invited: boolean;
  inviting: boolean;
  launchFailed: boolean;
  launchLabel: string;
  launched: boolean;
  launching: boolean;
  confirmingLaunch: boolean;
  onInvite: () => void;
  onLaunch: () => void;
};

export function InstanceCard({
  instance,
  inviteFailed,
  inviteLabel,
  invited,
  inviting,
  launchFailed,
  launchLabel,
  launched,
  launching,
  confirmingLaunch,
  onInvite,
  onLaunch,
}: InstanceCardProps) {
  const isActionBusy = inviting || launching || confirmingLaunch;
  const roomNumber = instanceNumber(instance.instanceId);
  const population =
    instance.userCount === null
      ? null
      : instance.capacity === null
        ? `${instance.userCount} user${instance.userCount === 1 ? "" : "s"}`
        : `${instance.userCount} / ${instance.capacity} users`;

  return (
    <Card className="flex min-w-0 flex-col" interactive>
      <div className="flex min-h-48 min-w-0 flex-1">
        <div className="relative w-56 shrink-0 bg-muted xl:w-64">
          {instance.worldThumbnailUrl ? (
            <img
              src={instance.worldThumbnailUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center text-muted-foreground">
              <MapPin size={32} />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background/90 to-transparent" />
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            <StatusChip tone="primary">
              {instanceTypeLabel(instance.instanceType)} {roomNumber && `#${roomNumber}`}
            </StatusChip>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold">{instance.worldName}</h3>
              <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                {instance.instanceId}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <IconButton
                aria-label={inviteLabel}
                disabled={isActionBusy || invited}
                title={inviteLabel}
                variant="primary"
                onClick={onInvite}
              >
                {inviting ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : invited ? (
                  <Check size={16} />
                ) : (
                  <Send size={16} />
                )}
              </IconButton>
              <IconButton
                aria-label={launchLabel}
                disabled={isActionBusy || launched}
                title={launchLabel}
                variant="secondary"
                onClick={onLaunch}
              >
                {confirmingLaunch || launching ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : launched ? (
                  <Check size={16} />
                ) : (
                  <ExternalLink size={16} />
                )}
              </IconButton>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <StatusChip tone="success">
              <Users size={14} />
              {instance.friends.length} friend{instance.friends.length === 1 ? "" : "s"}
            </StatusChip>
            {population && <StatusChip>{population}</StatusChip>}
          </div>

          <div className="mt-auto pt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Friends here
            </p>
            <div className="flex flex-wrap gap-2">
              {instance.friends.map((friend) => (
                <UserChip key={friend.id} user={friend} />
              ))}
            </div>
          </div>
        </div>
      </div>
      {inviteFailed && (
        <p className="border-t border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          Failed to send the invite. Confirm that you are logged in and the instance is still
          available.
        </p>
      )}
      {launchFailed && (
        <p className="border-t border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          Failed to launch VRChat. Confirm that VRChat is installed and the instance is still
          available.
        </p>
      )}
    </Card>
  );
}
