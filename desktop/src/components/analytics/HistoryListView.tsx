// ============================================================================
//  List View Components (Existing)

import { Check, Clock, ExternalLink, LoaderCircle, MapPin, Send, User } from "lucide-react";
import { useState } from "react";
import { PlayerInterval, SessionPayload } from "../../bindings";
import { formatTime } from "../../lib/date";
import { confirmDirectLaunch } from "../../lib/native";
import { launchDirectInstance, sendSelfInvite } from "../../lib/vrchat";
import { Card } from "../ui/Card";
import { StatusChip } from "../ui/StatusChip";

export default function HistoryListView({
  sessions,
  targetDate,
}: {
  sessions: SessionPayload[];
  targetDate: string;
}) {
  const [invitingSessionId, setInvitingSessionId] = useState<number | null>(
    null,
  );
  const [launchingSessionId, setLaunchingSessionId] = useState<number | null>(
    null,
  );
  const [confirmingLaunchSessionId, setConfirmingLaunchSessionId] = useState<
    number | null
  >(null);
  const [invitedSessionId, setInvitedSessionId] = useState<number | null>(null);
  const [launchedSessionId, setLaunchedSessionId] = useState<number | null>(null);
  const [inviteFailedSessionId, setInviteFailedSessionId] = useState<
    number | null
  >(null);
  const [launchFailedSessionId, setLaunchFailedSessionId] = useState<
    number | null
  >(null);

  const handleInvite = async (session: SessionPayload) => {
    const separatorIndex = session.instanceId.indexOf(":");
    if (separatorIndex <= 0 || separatorIndex === session.instanceId.length - 1) {
      setInviteFailedSessionId(session.sourceId);
      return;
    }

    const worldId = session.instanceId.slice(0, separatorIndex);
    const instanceId = session.instanceId.slice(separatorIndex + 1);
    if (!worldId.startsWith("wrld_")) {
      setInviteFailedSessionId(session.sourceId);
      return;
    }

    setInvitingSessionId(session.sourceId);
    setInviteFailedSessionId(null);
    try {
      await sendSelfInvite(worldId, instanceId);
      setInvitedSessionId(session.sourceId);
    } catch (error) {
      console.error("Failed to send self-invite", error);
      setInviteFailedSessionId(session.sourceId);
    } finally {
      setInvitingSessionId(null);
    }
  };

  const handleDirectLaunch = async (session: SessionPayload) => {
    const separatorIndex = session.instanceId.indexOf(":");
    if (separatorIndex <= 0 || separatorIndex === session.instanceId.length - 1) {
      setLaunchFailedSessionId(session.sourceId);
      return;
    }

    const worldId = session.instanceId.slice(0, separatorIndex);
    const instanceId = session.instanceId.slice(separatorIndex + 1);
    if (!worldId.startsWith("wrld_")) {
      setLaunchFailedSessionId(session.sourceId);
      return;
    }

    setConfirmingLaunchSessionId(session.sourceId);
    let confirmed = false;
    try {
      confirmed = await confirmDirectLaunch(session.worldName);
    } catch (error) {
      console.error("Failed to show direct launch confirmation", error);
      setLaunchFailedSessionId(session.sourceId);
      return;
    } finally {
      setConfirmingLaunchSessionId(null);
    }
    if (!confirmed) return;

    setLaunchingSessionId(session.sourceId);
    setLaunchFailedSessionId(null);
    try {
      await launchDirectInstance(worldId, instanceId);
      setLaunchedSessionId(session.sourceId);
    } catch (error) {
      console.error("Failed to launch VRChat", error);
      setLaunchFailedSessionId(session.sourceId);
    } finally {
      setLaunchingSessionId(null);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {sessions.map((session, idx) => (
        <SessionCard
          key={`${session.startTime}-${idx}`}
          session={session}
          onInvite={handleInvite}
          onDirectLaunch={handleDirectLaunch}
          isInviting={invitingSessionId === session.sourceId}
          isLaunching={launchingSessionId === session.sourceId}
          isConfirmingLaunch={confirmingLaunchSessionId === session.sourceId}
          isInvited={invitedSessionId === session.sourceId}
          isLaunched={launchedSessionId === session.sourceId}
          inviteFailed={inviteFailedSessionId === session.sourceId}
          launchFailed={launchFailedSessionId === session.sourceId}
        />
      ))}
    </div>
  );
}
// --- 個別のワールド滞在カードコンポーネント ---
function SessionCard({
  session,
  onInvite,
  onDirectLaunch,
  isInviting,
  isLaunching,
  isConfirmingLaunch,
  isInvited,
  isLaunched,
  inviteFailed,
  launchFailed,
}: {
  session: SessionPayload;
  onInvite: (session: SessionPayload) => void;
  onDirectLaunch: (session: SessionPayload) => void;
  isInviting: boolean;
  isLaunching: boolean;
  isConfirmingLaunch: boolean;
  isInvited: boolean;
  isLaunched: boolean;
  inviteFailed: boolean;
  launchFailed: boolean;
}) {
  const durationMin = Math.floor(session.durationMs / 1000 / 60);
  const canInvite = session.instanceId.startsWith("wrld_") && session.instanceId.includes(":");
  const inviteLabel = !canInvite
    ? "This session has no joinable instance ID"
    : isInviting
      ? "Sending self-invite"
      : isInvited
        ? "Invite sent"
        : "Invite myself";
  const launchLabel = !canInvite
    ? "This session has no joinable instance ID"
    : isConfirmingLaunch
      ? "Confirming direct launch"
      : isLaunching
        ? "Launching VRChat"
        : isLaunched
          ? "Launch requested"
          : "Launch VRChat and join this instance directly";

  return (
    <Card className="overflow-hidden">
      {/* セッションヘッダー */}
      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-4 py-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-primary">
            <MapPin size={18} /> {session.worldName}
          </h3>
          <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock size={12} /> {formatTime(session.startTime)} -{" "}
              {formatTime(session.endTime)}
            </span>
            <StatusChip>{durationMin} min</StatusChip>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right text-xs text-muted-foreground sm:block">
            {session.players.length} people met
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onInvite(session)}
              disabled={!canInvite || isInviting || isLaunching || isInvited}
              title={inviteLabel}
              aria-label={inviteLabel}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-blue-500/50 bg-blue-600 text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 disabled:text-slate-400"
            >
              {isInviting ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : isInvited ? (
                <Check size={15} />
              ) : (
                <Send size={15} />
              )}
            </button>
            <button
              type="button"
              onClick={() => onDirectLaunch(session)}
              disabled={
                !canInvite ||
                isInviting ||
                isLaunching ||
                isConfirmingLaunch ||
                isLaunched
              }
              title={launchLabel}
              aria-label={launchLabel}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-500/50 bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 disabled:text-slate-400"
            >
              {isConfirmingLaunch || isLaunching ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : isLaunched ? (
                <Check size={15} />
              ) : (
                <ExternalLink size={15} />
              )}
            </button>
          </div>
        </div>
      </div>
      {inviteFailed && (
        <p className="border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          Failed to send the invite. Confirm that you are logged in and the instance is still available.
        </p>
      )}
      {launchFailed && (
        <p className="border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive">
          Failed to launch VRChat. Confirm that VRChat is installed and the instance is still available.
        </p>
      )}

      {/* タイムラインエリア */}
      <div className="p-4 relative">
        {/* 自分 (Self) のベースバー */}
        <div className="mb-4">
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1 font-bold text-primary">
              <User size={12} /> {session.username || "You"}
            </span>
            <span>{durationMin} min</span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-primary/25">
            {/* 自分はずっといるので全幅 */}
            <div className="absolute left-0 top-0 h-full w-full bg-primary opacity-50" />
          </div>
        </div>

        {/* 他のプレイヤーリスト */}
        {session.players.length > 0 && (
          <div className="mt-2 space-y-2 border-t border-border pt-2">
            <div className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              Met Players
            </div>
            {session.players.map((player) => (
              <PlayerTimelineRow
                key={player.name}
                player={player}
                sessionStart={session.startTime}
                sessionDuration={session.durationMs}
              />
            ))}
          </div>
        )}

        {session.players.length === 0 && (
          <p className="text-xs italic text-muted-foreground">
            No other players detected during this session.
          </p>
        )}
      </div>
    </Card>
  );
}

function PlayerTimelineRow({
  player,
  sessionStart,
  sessionDuration,
}: {
  player: PlayerInterval;
  sessionStart: number;
  sessionDuration: number;
}) {
  const pDurationMin = Math.floor(player.totalDurationMs / 1000 / 60);

  return (
    <div className="group">
      <div className="mb-0.5 flex items-center justify-between text-xs text-foreground">
        <span className="font-medium truncate w-32">{player.name}</span>
        <span className="text-[10px] text-muted-foreground">
          {pDurationMin > 0 ? `${pDurationMin}m` : "<1m"}
        </span>
      </div>

      {/* タイムラインバーの背景 */}
      <div className="relative h-1.5 w-full rounded-full bg-muted">
        {/* 滞在区間の描画 (複数回出入りに対応) */}
        {player.intervals.map((interval, i) => {
          // セッション開始からの経過時間(%)を計算
          const startPercent = Math.max(
            0,
            ((interval.start - sessionStart) / sessionDuration) * 100,
          );
          const endPercent = Math.min(
            100,
            ((interval.end - sessionStart) / sessionDuration) * 100,
          );
          const widthPercent = endPercent - startPercent;

          return (
            <div
              key={i}
              className="absolute top-0 h-full rounded-full bg-secondary opacity-70 transition-opacity group-hover:opacity-100"
              style={{
                left: `${startPercent}%`,
                width: `${widthPercent}%`,
              }}
              title={`${formatTime(interval.start)} - ${formatTime(interval.end)}`}
            />
          );
        })}
      </div>
    </div>
  );
}
