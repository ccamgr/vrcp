import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { commands, type SessionPayload } from "../../bindings";
import { IconButton } from "../ui/Button";
import HistoryListView from "./HistoryListView";

type Day = { date: Date; sessions: SessionPayload[] };

export default function HistoryCalendar({ targetDate }: { targetDate: string }) {
  const [year, month] = targetDate.split("-").map(Number);
  const [monthStart, setMonthStart] = useState(() => new Date(year, month - 1, 1));
  const [sessions, setSessions] = useState<SessionPayload[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = monthStart.getTime();
    const end = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1).getTime();
    setLoading(true);
    setError(null);
    commands.getSessions(start, end - 1).then((result) => {
      if (cancelled) return;
      if (result.status === "error") setError(result.error);
      else setSessions(result.data);
    }).catch((cause) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [monthStart]);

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
    <div className="flex h-full min-h-0 flex-col xl:flex-row">
      <div className="min-w-0 flex-1 overflow-auto p-6">
        <div className="mb-4 flex items-center justify-center gap-4">
          <IconButton aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></IconButton>
          <h3 className="min-w-40 text-center text-lg font-semibold">{monthStart.toLocaleDateString(undefined, { year: "numeric", month: "long" })}</h3>
          <IconButton aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></IconButton>
        </div>
        {loading ? <p className="text-muted-foreground">Loading history...</p> : error ? <p role="alert" className="vrcp-alert--error">Failed to load history: {error}</p> : <>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => <div key={name} className="bg-popover p-2 text-center text-xs text-muted-foreground">{name}</div>)}
            {Array.from({ length: monthStart.getDay() }, (_, index) => <div key={`blank-${index}`} className="min-h-28 bg-background" />)}
            {days.map((day) => <button key={day.date.getDate()} type="button" onClick={() => setSelectedDay(day.date.getDate())} aria-pressed={selectedDay === day.date.getDate()} className={`min-h-28 min-w-0 bg-card p-2 text-left align-top hover:bg-muted ${selectedDay === day.date.getDate() ? "ring-2 ring-inset ring-primary" : ""}`}>
              <span className="block text-sm font-semibold">{day.date.getDate()}</span>
              {day.sessions.slice(0, 4).map((session, index) => <span key={`${session.sourceId}-${index}`} className="mt-1 block truncate rounded bg-primary/10 px-1 text-xs text-primary">{session.worldName}</span>)}
              {day.sessions.length > 4 && <span className="text-xs text-muted-foreground">+{day.sessions.length - 4}</span>}
            </button>)}
          </div>
          <h3 className="mb-3 mt-6 text-lg font-semibold">This month</h3>
          {days.filter((day) => day.sessions.length > 0).map((day) => <section key={day.date.getDate()} className="mb-4">
            <h4 className="mb-2 text-sm font-semibold text-muted-foreground">{day.date.toLocaleDateString()}</h4>
            <div className="space-y-2">{day.sessions.map((session, index) => <button key={`${session.sourceId}-${index}`} type="button" onClick={() => setSelectedDay(day.date.getDate())} className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-primary">
              <span className="truncate font-medium">{session.worldName}</span><span className="shrink-0 text-xs text-muted-foreground">{new Date(session.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(session.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {session.players.length} met</span>
            </button>)}</div>
          </section>)}
          {!days.some((day) => day.sessions.length) && <p className="vrcp-empty-state">No activity recorded this month.</p>}
        </>}
      </div>
      {selected && !loading && !error && <aside className="flex min-h-0 flex-col border-t border-border bg-popover xl:w-[420px] xl:shrink-0 xl:border-l xl:border-t-0 2xl:w-[520px]">
        <div className="flex items-center justify-between border-b border-border p-4"><h3 className="font-semibold">{selected.date.toLocaleDateString()}</h3><IconButton aria-label="Close day details" onClick={() => setSelectedDay(null)}><X size={18} /></IconButton></div>
        <div className="min-h-0 flex-1 overflow-y-auto">{selected.sessions.length ? <HistoryListView sessions={[...selected.sessions].sort((a, b) => b.startTime - a.startTime)} targetDate={dateKey} /> : <p className="p-6 text-muted-foreground">No activity recorded on this day.</p>}</div>
      </aside>}
    </div>
  );
}
