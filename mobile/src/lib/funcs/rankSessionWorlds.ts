import type { StoredSession } from "../../db/schema/sessions";

export interface WorldRankingEntry {
  worldId: string;
  name: string;
  durationMs: number;
  visits: number;
  lastVisit: number;
}

export function rankSessionWorlds(
  sessions: StoredSession[],
  start: number,
  end: number,
) {
  const worlds = new Map<string, WorldRankingEntry>();
  let durationMs = 0;
  let visits = 0;
  for (const session of sessions) {
    const from = Math.max(session.startTime, start);
    const to = Math.min(session.endTime, end);
    if (to <= from) continue;
    const worldId = session.location.split(":", 1)[0];
    if (!worldId.startsWith("wrld_")) continue;
    const world = worlds.get(worldId) ?? {
      worldId,
      name: session.worldName,
      durationMs: 0,
      visits: 0,
      lastVisit: 0,
    };
    world.durationMs += to - from;
    world.visits += 1;
    if (to >= world.lastVisit) {
      world.lastVisit = to;
      world.name = session.worldName;
    }
    worlds.set(worldId, world);
    durationMs += to - from;
    visits += 1;
  }
  return {
    durationMs,
    visits,
    worldCount: worlds.size,
    ranking: [...worlds.values()]
      .sort(
        (a, b) =>
          b.durationMs - a.durationMs ||
          (a.worldId < b.worldId ? -1 : a.worldId > b.worldId ? 1 : 0),
      )
      .slice(0, 10),
  };
}
