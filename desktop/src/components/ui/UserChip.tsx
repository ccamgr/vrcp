import { UserCircle } from "lucide-react";

type Presence = {
  displayName: string;
  iconUrl: string | null;
  status: string;
};

const statusTone = (status: string) => {
  switch (status.toLowerCase()) {
    case "active":
    case "join me":
      return "border-secondary";
    case "ask me":
      return "border-primary";
    case "busy":
      return "border-destructive";
    default:
      return "border-border";
  }
};

export function UserChip({ user }: { user: Presence }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-full bg-muted py-1 pl-1 pr-3 text-sm">
      {user.iconUrl ? (
        <img
          src={user.iconUrl}
          alt=""
          className={`h-7 w-7 rounded-full border-2 object-cover ${statusTone(user.status)}`}
        />
      ) : (
        <UserCircle className={`h-7 w-7 rounded-full border-2 ${statusTone(user.status)}`} />
      )}
      <span className="truncate">{user.displayName}</span>
    </div>
  );
}
