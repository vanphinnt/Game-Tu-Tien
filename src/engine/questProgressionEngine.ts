import { STAGE11_QUESTS } from '../data/questProgressionData';
import type { PlayerState, QuestState, WorldState } from '../types/game';

/**
 * Ensures Stage 11 realm-based progression quests unlock cleanly as the player reaches
 * each major realm — NEVER deletes or mutates legacy/active/claimed quests.
 */
export function syncStage11Quests(
  player: PlayerState,
  world: WorldState,
  quests: QuestState[]
): QuestState[] {
  const byId = new Set(quests.map((q) => q.questId));
  const additions: QuestState[] = [];

  for (const def of STAGE11_QUESTS) {
    if (byId.has(def.id)) continue;
    const minRealm = def.minRealm ?? 0;
    const unlocked = player.realmIndex >= minRealm;
    additions.push({
      questId: def.id,
      progress: 0,
      status: unlocked ? 'active' : 'locked',
      acceptedDay: unlocked ? world.day : undefined,
      deadlineDay: unlocked && def.deadlineDays ? world.day + def.deadlineDays : undefined,
    });
  }

  let updated = quests.map((qs) => {
    if (qs.status !== 'locked') return qs;
    const def = STAGE11_QUESTS.find((d) => d.id === qs.questId);
    if (!def) return qs;
    if (player.realmIndex >= (def.minRealm ?? 0)) {
      return {
        ...qs,
        status: 'active' as const,
        acceptedDay: world.day,
        deadlineDay: def.deadlineDays ? world.day + def.deadlineDays : qs.deadlineDay,
      };
    }
    return qs;
  });

  // Mark timed Stage 11 quests as missed once past deadline
  updated = updated.map((qs) => {
    if (qs.status === 'active' && qs.deadlineDay !== undefined && world.day > qs.deadlineDay) {
      return {
        ...qs,
        status: 'missed' as const,
        outcomeNote: `Quá hạn vào ngày ${qs.deadlineDay}.`,
      };
    }
    return qs;
  });

  return additions.length > 0 ? [...updated, ...additions] : updated;
}

export function getStage11QuestCountByRealm(): Record<number, number> {
  const counts: Record<number, number> = {};
  for (let r = 0; r <= 9; r += 1) counts[r] = 0;
  for (const q of STAGE11_QUESTS) {
    const r = q.minRealm ?? 0;
    counts[r] = (counts[r] ?? 0) + 1;
  }
  return counts;
}
