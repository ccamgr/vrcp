import { useEffect, useMemo, useState } from "react";
import { commands, SessionPayload } from "../bindings";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  CalendarDays,
} from "lucide-react";
import HistoryListView from "../components/analytics/HistoryListView";
import HistoryTimeline from "../components/analytics/HistoryTimeline";
import HistoryCalendar from "../components/analytics/HistoryCalendar";
import { formatDate } from "../lib/date";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export default function Analytics() {
  const [targetDate, setTargetDate] = useState<string>(
    formatDate(new Date().getTime()),
  );
  const [sessions, setSessions] = useState<SessionPayload[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<"list" | "timeline" | "calendar">("list");
  const [listOrder, setListOrder] = useState<"asc" | "desc">("desc");

  const listSessions = useMemo(
    () =>
      [...sessions].sort((left, right) =>
        listOrder === "desc"
          ? right.startTime - left.startTime
          : left.startTime - right.startTime,
      ),
    [listOrder, sessions],
  );

  useEffect(() => {
    let cancelled = false;
    fetchLogsByDate(targetDate, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [targetDate]);

  const fetchLogsByDate = async (dateStr: string, isCancelled: () => boolean) => {
    setLoading(true);
    try {
      // Parse date-only values in the local time zone.
      const [year, month, day] = dateStr.split("-").map(Number);
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0).getTime();
      const endOfDay = new Date(
        year,
        month - 1,
        day,
        23,
        59,
        59,
        999,
      ).getTime();

      const result = await commands.getSessions(startOfDay, endOfDay);

      if (result.status === "ok") {
        if (!isCancelled()) setSessions(result.data);
      } else {
        console.error(result.error);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (!isCancelled()) setLoading(false);
    }
  };

  const handleDateChange = (offset: number) => {
    // Fix timezone issue when parsing "YYYY-MM-DD" directly
    const [year, month, day] = targetDate.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    d.setDate(d.getDate() + offset);
    setTargetDate(
      d.getFullYear() +
        "-" +
        String(d.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(d.getDate()).padStart(2, "0"),
    );
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="vrcp-page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">History</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your recent VRChat sessions.</p>
        </div>
        <div className="flex items-center gap-4">
          {/* 表示モード切り替えスイッチ */}
          <Card className="flex gap-1 p-1 shadow-none">
            <button
              onClick={() => setViewMode("list")}
              className={`flex w-24 items-center justify-center gap-2 rounded px-2 py-1.5 text-sm transition ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <LayoutList size={16} />{" "}
              <span className="hidden md:inline">List</span>
            </button>
            <button
              onClick={() => setViewMode("timeline")}
              className={`flex w-24 items-center justify-center gap-2 rounded px-2 py-1.5 text-sm transition ${viewMode === "timeline" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <BarChart3 size={16} />{" "}
              <span className="hidden md:inline">Timeline</span>
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`flex w-24 items-center justify-center gap-2 rounded px-2 py-1.5 text-sm transition ${viewMode === "calendar" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <CalendarDays size={16} /> <span>Calendar</span>
            </button>
          </Card>

          {viewMode === "list" && (
            <Button
              onClick={() =>
                setListOrder((current) =>
                  current === "desc" ? "asc" : "desc",
                )
              }
              icon={listOrder === "desc" ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
              variant="outline"
              title="Sort sessions by start time"
            >
              {listOrder === "desc" ? "Newest" : "Oldest"}
            </Button>
          )}

          {/* 日付操作 */}
          {viewMode !== "calendar" && <Card className="flex gap-2 p-1 shadow-none">
            <Button
              onClick={() => handleDateChange(-1)}
              className="min-h-8 px-1"
              variant="quiet"
            >
              <ChevronLeft size={20} />
            </Button>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-32 bg-transparent text-center font-mono text-sm text-foreground [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:invert"
            />
            <Button
              onClick={() => handleDateChange(1)}
              className="min-h-8 px-1"
              variant="quiet"
            >
              <ChevronRight size={20} />
            </Button>
          </Card>}
        </div>
      </header>

      <div className="relative flex-1 overflow-hidden bg-background">
        {viewMode === "calendar" ? (
          <HistoryCalendar targetDate={targetDate} />
        ) : loading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Loading logs...
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <p className="text-lg">No activity recorded on this day.</p>
            <p className="text-sm opacity-60">
              Try selecting a different date.
            </p>
          </div>
        ) : (
          <div className="h-full overflow-y-auto">
            {viewMode === "list" ? (
              <HistoryListView
                sessions={listSessions}
                targetDate={targetDate}
              />
            ) : (
              <HistoryTimeline sessions={sessions} targetDate={targetDate} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
