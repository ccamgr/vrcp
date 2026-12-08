import { useMemo, useState } from "react";
import { Clock, Globe, Hash, Users } from "lucide-react";
import { SessionPayload } from "../../bindings";
import { formatTime } from "../../lib/date";
import { Card } from "../ui/Card";
import { StatusChip } from "../ui/StatusChip";
import { UserChip } from "../ui/UserChip";
import { useAuth } from "../../context/AuthContext";
import { sessionParticipants } from "../../lib/sessionParticipants";

// ============================================================================

const LEFT_HEADER_WIDTH = 180; // px
const MIN_HOUR_WIDTH = 90; // px per hour
const MIN_VISIBLE_DURATION_MS = 1 * 60 * 1000; // これ以下の滞在は表示しない (1分未満)
const MIN_SESSION_WIDTH_MS = 1 * 60 * 1000; // 表示される場合に最小でもこの時間分の幅を表示する

export default function HistoryTimeline({
  sessions,
  targetDate,
}: {
  sessions: SessionPayload[];
  targetDate: string;
}) {
  const { user } = useAuth();
  // ツールチップ用の状態
  const [hoveredSession, setHoveredSession] = useState<SessionPayload | null>(
    null,
  );
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const hoveredOthers = hoveredSession ? sessionParticipants(hoveredSession.players, user?.id).others : [];

  // 1. 時間軸の計算 (Min - Max)
  const { timelineStart, timelineEnd, totalDuration } = useMemo(() => {
    if (sessions.length === 0) {
      const start = new Date(`${targetDate}T00:00:00`).getTime();
      return {
        timelineStart: start,
        timelineEnd: start + 24 * 60 * 60 * 1000,
        totalDuration: 24 * 60 * 60 * 1000,
      };
    }
    let min = sessions[0].startTime;
    let max = sessions[0].endTime;
    sessions.forEach((s) => {
      if (s.startTime < min) min = s.startTime;
      if (s.endTime > max) max = s.endTime;
    });
    // 前後15分の余白
    const padding = 15 * 60 * 1000;
    const start = new Date(min).getTime() - padding;
    const end = new Date(max).getTime() + padding;
    return {
      timelineStart: start,
      timelineEnd: end,
      totalDuration: end - start,
    };
  }, [sessions, targetDate]);

  const TIMELINE_WIDTH = (totalDuration / (60 * 60 * 1000)) * MIN_HOUR_WIDTH; // px

  // 2. インスタンスごとのグループ化 (Y軸の決定)
  const instanceRows = useMemo(() => {
    const rows: {
      instanceId: string;
      worldName: string;
      sessions: SessionPayload[];
    }[] = [];
    const map = new Map<string, number>(); // instanceId -> index

    sessions.forEach((session) => {
      // instanceId が無い場合はワールド名などで代用キーを作る
      const key = session.instanceId || `${session.worldName}-unknown`;

      if (!map.has(key)) {
        map.set(key, rows.length);
        rows.push({
          instanceId: session.instanceId,
          worldName: session.worldName,
          sessions: [],
        });
      }
      rows[map.get(key)!].sessions.push(session);
    });
    return rows;
  }, [sessions]);

  // 時間軸のメモリ (1時間刻み)
  const timeMarkers = useMemo(() => {
    const markers = [];
    const step = 60 * 60 * 1000; // 1時間刻み
    // 開始直後の xx:00
    let current = Math.ceil(timelineStart / step) * step;
    while (current < timelineEnd) {
      markers.push(current);
      current += step;
    }
    return markers;
  }, [timelineStart, timelineEnd]);

  // マウス移動ハンドラ
  const handleMouseMove = (e: React.MouseEvent) => {
    // ツールチップをマウスの少し右下に表示
    setMousePos({ x: e.clientX + 15, y: e.clientY + 15 });
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background p-8">
      <div
        className="relative flex-1 overflow-auto rounded-lg border border-border bg-card/40 [scrollbar-gutter:stable] [overscroll-behavior:contain]"
        onMouseMove={handleMouseMove}
      >
        <div
          className="relative"
          style={{ minWidth: `${LEFT_HEADER_WIDTH + TIMELINE_WIDTH}px` }}
        >
          {/* --- ヘッダー (時間軸ラベル) --- */}
          <div className="sticky top-0 z-20 flex h-10 w-full items-end border-b border-border bg-popover/90 pb-1 backdrop-blur-sm">
            <div
              className="sticky left-0 z-50 flex h-full shrink-0 items-center border-r border-border bg-popover px-4 text-xs font-bold text-muted-foreground backdrop-blur-sm"
              style={{ width: `${LEFT_HEADER_WIDTH}px` }}
            >
              Instance Name
            </div>
            <div
              className="z-40 flex-1 relative h-full"
              style={{ minWidth: `${TIMELINE_WIDTH}px` }}
            >
              {timeMarkers.map((time) => {
                const left = ((time - timelineStart) / totalDuration) * 100;
                return (
                  <div
                    key={time}
                    className="absolute bottom-0 transform -translate-x-1/2 flex flex-col items-center"
                    style={{ left: `${left}%` }}
                  >
                    <span className="mb-1 font-mono text-[10px] text-muted-foreground">
                      {formatTime(time)}
                    </span>
                    <div className="h-1.5 w-px bg-border"></div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* --- ボディ (グリッド & バー) --- */}
          <div className="relative">
            {/* 背景グリッド線 */}
            <div
              className="absolute inset-0 z-0 pointer-events-none"
              style={{ left: `${LEFT_HEADER_WIDTH}px` }}
            >
              {timeMarkers.map((time) => {
                const left = ((time - timelineStart) / totalDuration) * 100;
                return (
                  <div
                    key={time}
                    className="absolute bottom-0 top-0 border-l border-border/50 border-dashed"
                    style={{ left: `${left}%` }}
                  />
                );
              })}
            </div>

            {/* 行の描画 */}
            {instanceRows.map((row, rowIndex) => (
              <div
                key={row.instanceId || rowIndex}
                className="flex h-[50px] border-b border-border/70 transition-colors hover:bg-muted/50"
                style={{ minWidth: `${LEFT_HEADER_WIDTH + TIMELINE_WIDTH}px` }}
              >
                {/* 左サイドバー: ワールド名 */}
                <div
                  className="sticky left-0 z-30 flex shrink-0 flex-col justify-center border-r border-border bg-card/95 p-2 backdrop-blur-sm"
                  style={{ width: `${LEFT_HEADER_WIDTH}px` }}
                >
                  <div
                    className="truncate text-xs font-bold text-foreground"
                    title={row.worldName}
                  >
                    {row.worldName}
                  </div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    #{row.instanceId ? row.instanceId.split("~")[0] : "???"}
                    {/* InstanceIDが長すぎる場合があるので適当に省略表示 */}
                  </div>
                </div>

                {/* 右側: タイムラインバーエリア */}
                <div
                  className="flex-1 relative h-full"
                  style={{ minWidth: `${TIMELINE_WIDTH}px` }}
                >
                  {row.sessions.map((session, sIdx) => {
                    if (session.durationMs < MIN_VISIBLE_DURATION_MS) {
                      return null; // 短すぎる滞在はそもそも表示しない
                    }
                    const left =
                      ((new Date(session.startTime).getTime() - timelineStart) /
                        totalDuration) *
                      100;
                    const width = (session.durationMs / totalDuration) * 100;
                    const displayWidth = Math.max(
                      width,
                      (MIN_SESSION_WIDTH_MS / totalDuration) * 100,
                    ); // 最低幅

                    return (
                      <div
                        key={sIdx}
                        className="absolute top-1/2 z-10 h-8 -translate-y-1/2 cursor-pointer rounded border border-primary/50 bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/85"
                        style={{
                          left: `${left}%`,
                          width: `${displayWidth}%`,
                        }}
                        onMouseEnter={() => setHoveredSession(session)}
                        onMouseLeave={() => setHoveredSession(null)}
                      >
                        {/* バーが細すぎる場合は文字を出さない */}
                        {displayWidth > 3 && (
                          <div className="w-full h-full flex items-center px-2 overflow-hidden">
                            <span className="truncate text-[10px] font-medium text-primary-foreground/90">
                              {Math.floor(session.durationMs / 60000)}m
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- フローティングツールチップ (Portal的に最前面に表示) --- */}
      {hoveredSession && (
        <div
          className="pointer-events-none fixed z-50 w-72 rounded-lg border border-border bg-popover p-4 text-left shadow-xl"
          style={{
            top: Math.min(mousePos.y, window.innerHeight - 300), // 画面下にはみ出さないよう調整
            left: Math.min(mousePos.x, window.innerWidth - 300),
          }}
        >
          <div className="mb-3 border-b border-border pb-3">
            <h4 className="flex items-center gap-2 text-sm font-bold text-primary">
              <Globe size={14} /> {hoveredSession.worldName}
            </h4>
            <div className="mt-1 space-y-0.5 font-mono text-[10px] text-muted-foreground">
              <div className="flex items-center gap-1">
                <Hash size={10} /> {hoveredSession.instanceId}
              </div>
              <div className="flex items-center gap-1 text-foreground">
                <Clock size={10} />
                {formatTime(hoveredSession.startTime)} -{" "}
                {formatTime(hoveredSession.endTime)}
                <StatusChip className="ml-1">
                  {Math.floor(hoveredSession.durationMs / 1000 / 60)} min
                </StatusChip>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
              <Users size={12} /> Met Players ({hoveredOthers.length})
            </div>
            {hoveredOthers.length === 0 ? (
              <p className="text-xs italic text-muted-foreground">No one met.</p>
            ) : (
              <div className="space-y-1">
                {hoveredOthers.slice(0, 8).map((p, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <UserChip user={{ displayName: p.name, iconUrl: null, status: "offline" }} />
                    <span className="text-[10px] text-muted-foreground">
                      {Math.floor(p.totalDurationMs / 60000)}m
                    </span>
                  </div>
                ))}
                {hoveredOthers.length > 8 && (
                  <div className="pt-1 text-center text-[10px] text-muted-foreground">
                    ... and {hoveredOthers.length - 8} more
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 統計フッター */}
      <Card className="mt-5 flex h-12 shrink-0 items-center gap-6 px-4 text-xs text-muted-foreground shadow-none">
        <div>
          <span className="font-bold text-foreground">{sessions.length}</span>{" "}
          Sessions
        </div>
        <div>
          <span className="font-bold text-foreground">
            {instanceRows.length}
          </span>{" "}
          Unique Instances
        </div>
        <div>
          Total Play:{" "}
          <span className="font-bold text-primary">
            {Math.floor(
              (sessions.reduce((a, c) => a + c.durationMs, 0) / 3600000) * 10,
            ) / 10}
            h
          </span>
        </div>
      </Card>
    </div>
  );
}
