import { useEffect, useRef } from "react";
import { useLogContext } from "../context/LogContext";
import { type VrcLogEvent } from "../bindings";
import { formatDateTime } from "../lib/date";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { StatusChip } from "../components/ui/StatusChip";

export default function Monitor() {
  const { logs, clearLogs } = useLogContext();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // イベント整形ヘルパー (変更なし)
  const getEventContent = (event: VrcLogEvent) => {
    switch (event.type) {
      case "AppStart":
        return { color: "text-green-500", text: "--- VRChat Started ---" };
      case "AppStop":
        return { color: "text-red-500", text: "--- VRChat Stopped ---" };
      case "InvalidAppStop":
        return { color: "text-amber-500", text: "--- VRChat stopped unexpectedly (estimated) ---" };
      case "Login":
        return {
          color: "text-blue-400",
          text: `Login: ${event.data.username}`,
        };
      case "WorldEnter":
        return {
          color: "text-yellow-400",
          text: `World: ${event.data.world_name}`,
        };
      case "InstanceJoin":
        return {
          color: "text-orange-400",
          text: `Instance: ${event.data.instance_id}`,
        };
      case "PlayerJoin":
        return {
          color: "text-cyan-400",
          text: `[+] ${event.data.player_name}`,
        };
      case "PlayerLeft":
        return {
          color: "text-gray-400",
          text: `[-] ${event.data.player_name}`,
        };
      default:
        return { color: "text-white", text: JSON.stringify(event) };
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="vrcp-page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Realtime Logs</h2>
          <p className="mt-1 text-sm text-muted-foreground">Events detected from VRChat.</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusChip>{logs.length} events</StatusChip>
          <Button onClick={clearLogs} variant="destructive">Clear</Button>
        </div>
      </header>

      <Card className="m-6 flex-1 overflow-y-auto font-mono text-sm">
        {logs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Running... Waiting for logs.
          </div>
        ) : (
          logs.map((log, index) => {
            const { color, text } = getEventContent(log.event);
            return (
              <div
                key={log.hash}
                className="flex border-b border-border/60 px-4 py-2 hover:bg-muted/70"
              >
                <span className="mr-4 w-36 shrink-0 select-none py-0.5 text-xs text-muted-foreground">
                  {formatDateTime(log.timestamp)}
                </span>
                <span
                  className={`font-bold mr-3 w-28 shrink-0 text-xs py-0.5 ${color}`}
                >
                  {log.event.type}
                </span>
                <span className="break-all text-foreground">{text}</span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </Card>
    </div>
  );
}
