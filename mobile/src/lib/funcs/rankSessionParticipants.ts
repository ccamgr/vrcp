import type { StoredSession } from "../../db/schema/sessions";

export interface RankingEntry {
  userId: string;
  name: string;
  durationMs: number;
  lastSeen: number;
}

export function rankSessionParticipants(
  sessions: StoredSession[],
  selfId: string,
  start: number,
  end: number,
): RankingEntry[] {
  const totals = new Map<string, RankingEntry>();
  for (const session of sessions) {
    const participants = new Map<
      string,
      { name: string; intervals: [number, number][] }
    >();
    for (const player of session.players) {
      if (!player.userId || player.userId === selfId) continue;
      const item = participants.get(player.userId) ?? {
        name: player.name,
        intervals: [],
      };
      item.name = player.name;
      for (const interval of player.intervals) {
        const from = Math.max(interval.start, session.startTime, start);
        const to = Math.min(interval.end, session.endTime, end);
        if (to > from) item.intervals.push([from, to]);
      }
      participants.set(player.userId, item);
    }
    for (const [userId, participant] of participants) {
      participant.intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let duration = 0;
      let previous: [number, number] | undefined;
      for (const interval of participant.intervals) {
        if (previous && interval[0] <= previous[1]) {
          previous[1] = Math.max(previous[1], interval[1]);
        } else {
          if (previous) duration += previous[1] - previous[0];
          previous = [...interval];
        }
      }
      if (!previous) continue;
      duration += previous[1] - previous[0];
      const current = totals.get(userId) ?? {
        userId,
        name: participant.name,
        durationMs: 0,
        lastSeen: 0,
      };
      current.durationMs += duration;
      if (previous[1] >= current.lastSeen) {
        current.lastSeen = previous[1];
        current.name = participant.name;
      }
      totals.set(userId, current);
    }
  }
  return [...totals.values()]
    .sort(
      (a, b) =>
        b.durationMs - a.durationMs ||
        (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0),
    )
    .slice(0, 10);
}
