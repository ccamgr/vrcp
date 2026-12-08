import type { PlayerInterval } from "../bindings";

export function sessionParticipants(players: PlayerInterval[], currentUserId?: string) {
  const self = currentUserId ? players.find((player) => player.userId === currentUserId) : undefined;
  return { self, others: self ? players.filter((player) => player !== self) : players };
}
