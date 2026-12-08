import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { commands, type SessionPayload } from "../../bindings";
import { IconButton } from "../ui/Button";
import HistoryListView from "./HistoryListView";
import { useAuth } from "../../context/AuthContext";

type Day = { date: Date; sessions: SessionPayload[] };

function formatDuration(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function HistoryCalendar({ targetDate }: { targetDate: string }) {
  const { user } = useAuth();
  const [year, month] = targetDate.split("-").map(Number);
  const [monthStart, setMonthStart] = useState(() => new Date(year, month - 1, 1));
  const [sessions, setSessions] = useState<SessionPayload[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<SessionPayload | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (detail && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [detail]);

  useEffect(() => {
    let cancelled = false;
    const start = monthStart.getTime();
    const end = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1).getTime();
    setLoading(true);
    setError(null);
    commands.getSessions(start, end - 1).then((result) => {
      if (cancelled) return;
      if (result.status === "error") setError(result.error);
      else setSessions(result.data.map((session) => ({ ...session, players: session.players.filter((player) => !user?.id || player.userId !== user.id) })));
    }).catch((cause) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [monthStart, user?.id]);

  const days = useMemo(() => {
    const y = monthStart.getFullYear();
    const m = monthStart.getMonth();
    const result: Day[] = [];
    for (let day = 1; day <= new Date(y, m + 1, 0).getDate(); day++) {
      const date = new Date(y, m, day);
      const start = date.getTime();
      const end = new Date(y, m, day + 1).getTime();
      const duration = (session: SessionPayload) => Math.max(0, Math.min(end, session.endTime) - Math.max(start, session.startTime));
      result.push({ date, sessions: sessions.filter((s) => s.startTime < end && (s.endTime > start || (s.startTime === s.endTime && s.startTime >= start))).sort((a, b) => duration(b) - duration(a) || a.startTime - b.startTime) });
    }
    return result;
  }, [monthStart, sessions]);

  const changeMonth = (offset: number) => {
    setSelectedDay(null);
    setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() + offset, 1));
  };
  const selected = days.find((day) => day.date.getDate() === selectedDay);
  const dateKey = selected ? `${selected.date.getFullYear()}-${String(selected.date.getMonth() + 1).padStart(2, "0")}-${String(selected.date.getDate()).padStart(2, "0")}` : "";

  return (
    <div className="flex h-full min-h-0 gap-6 overflow-auto p-6">
      <div className="w-[min(48%,480px)] min-w-[320px] shrink-0">
        <div className="mb-4 flex items-center justify-center gap-4">
          <IconButton aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></IconButton>
          <h3 className="min-w-40 text-center text-lg font-semibold">{monthStart.toLocaleDateString(undefined, { year: "numeric", month: "long" })}</h3>
          <IconButton aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></IconButton>
        </div>
        {loading ? <p className="text-muted-foreground">Loading history...</p> : error ? <p role="alert" className="vrcp-alert--error">Failed to load history: {error}</p> : <>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => <div key={name} className="bg-popover p-2 text-center text-xs text-muted-foreground">{name}</div>)}
            {Array.from({ length: monthStart.getDay() }, (_, index) => <div key={`blank-${index}`} className="min-h-16 bg-background" />)}
            {days.map((day) => {
              const start = day.date.getTime();
              const end = new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate() + 1).getTime();
              const total = day.sessions.reduce((sum, session) => sum + Math.max(0, Math.min(end, session.endTime) - Math.max(start, session.startTime)), 0);
              return <button key={day.date.getDate()} type="button" onClick={() => setSelectedDay(day.date.getDate())} aria-pressed={selectedDay === day.date.getDate()} className={`min-h-16 min-w-0 bg-card p-1.5 text-left hover:bg-muted ${selectedDay === day.date.getDate() ? "ring-2 ring-inset ring-primary" : ""}`}>
                <span className="block text-sm font-semibold">{day.date.getDate()}</span>
                {day.sessions.length > 0 && <><span className="block text-xs text-primary">{day.sessions.length} visits</span><span className="block text-xs text-muted-foreground">{formatDuration(total)}</span></>}
              </button>;
            })}
          </div>
        </>}
      </div>
      <aside className="min-w-0 flex-1 overflow-y-auto rounded-lg border border-border bg-popover">
        {selected && !loading && !error ? <><div className="flex items-center justify-between border-b border-border p-4"><h3 className="font-semibold">{selected.date.toLocaleDateString()}</h3><IconButton aria-label="Close day details" onClick={() => setSelectedDay(null)}><X size={18} /></IconButton></div>
          <div className="space-y-2 p-4">{selected.sessions.length ? [...selected.sessions].sort((a, b) => b.startTime - a.startTime).map((session) => <button key={session.sourceId} type="button" onClick={() => setDetail(session)} className="w-full rounded-lg border border-border bg-card p-4 text-left hover:border-primary">
            <span className="block truncate font-medium">{session.worldName}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{new Date(session.startTime).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} – {new Date(session.endTime).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} · {formatDuration(session.durationMs)}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{session.players.length} met</span>
          </button>) : <p className="text-muted-foreground">No activity recorded on this day.</p>}</div></> : <p className="p-6 text-muted-foreground">Select a day to view its visits.</p>}
      </aside>
      <dialog ref={dialogRef} onClose={() => setDetail(null)} aria-labelledby="session-detail-title" className="vrcp-dialog w-[min(90vw,640px)] !max-w-none max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border px-6 py-4"><h1 id="session-detail-title" className="text-lg font-semibold">Session details</h1><IconButton aria-label="Close session details" autoFocus onClick={() => dialogRef.current?.close()}><X size={18} /></IconButton></div>
        {detail && <HistoryListView sessions={[detail]} targetDate={dateKey} singleColumn />}
      </dialog>
    </div>
  );
}
