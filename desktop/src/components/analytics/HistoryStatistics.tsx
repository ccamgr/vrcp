import { useEffect, useState } from "react";
import { commands, type Statistics } from "../../bindings";
import { useAuth } from "../../context/AuthContext";

function duration(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function monthAgo(now: Date) {
  const date = new Date(now);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() - 1);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return date.getTime();
}

export default function HistoryStatistics() {
  const { user } = useAuth();
  const [data, setData] = useState<Statistics | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setData(null);
    setError(null);
    if (!user?.id) return;
    let cancelled = false;
    const now = new Date();
    commands.getStatistics(user.id, monthAgo(now), now.getTime()).then((result) => {
      if (cancelled) return;
      if (result.status === "ok") setData(result.data); else setError(result.error);
    }).catch((reason) => { if (!cancelled) setError(String(reason)); });
    return () => { cancelled = true; };
  }, [user?.id]);
  if (!user?.id) return <p className="p-6">Sign in to view VRCP records.</p>;
  if (error) return <p role="alert" className="p-6">Failed to load records: {error}</p>;
  if (!data) return <p className="p-6">Loading records…</p>;
  return <div className="h-full overflow-y-auto p-6 space-y-8">
    <section><h3 className="text-lg font-semibold">Time together · last month</h3>
      {data.ranking.length === 0 ? <p>No records.</p> : <ol className="mt-3 list-decimal space-y-2 pl-6">{data.ranking.map((person) => <li key={person.userId}>{person.name} · {duration(person.durationMs)}</li>)}</ol>}
    </section>
    <section><h3 className="text-lg font-semibold">People · VRCP records</h3>
      {data.users.length === 0 ? <p>No records.</p> : data.users.map((person) => <details key={person.userId} className="mt-2 rounded border border-border p-3">
        <summary className="cursor-pointer">{person.name} · {duration(person.durationMs)} · {person.visits} visits</summary>
        <p className="mt-2">Last together: {new Date(person.lastSeen).toLocaleString()}</p><p>Recent worlds:</p>
        <ul className="list-disc pl-6">{person.worlds.map((world) => <li key={world.worldId}>{world.name}</li>)}</ul>
      </details>)}
    </section>
    <section><h3 className="text-lg font-semibold">Worlds · VRCP records</h3>
      {data.worlds.length === 0 ? <p>No records.</p> : <ul className="mt-3 space-y-2">{data.worlds.map((world) => <li key={world.worldId}>{world.name} · {world.visits} visits · {duration(world.durationMs)}</li>)}</ul>}
    </section>
  </div>;
}
