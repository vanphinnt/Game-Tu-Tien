import type { QuestCategoryId, QuestDef } from '../../types/game';
import {
  BREAKTHROUGH_QUESTS,
  COMPANION_QUESTS,
  CRAFTING_QUESTS,
  DAILY_QUESTS,
  GATHERING_QUESTS,
  SECT_QUESTS,
  SIDE_QUESTS,
  WORLD_EVENT_QUESTS,
} from './categoryQuests';
import { MAIN_STORY_CHAPTERS, MAIN_STORY_QUESTS } from './mainStoryCampaign';
import { ALL_EXPANDED_QUESTS } from './expandedQuests';

export {
  BREAKTHROUGH_QUESTS,
  COMPANION_QUESTS,
  CRAFTING_QUESTS,
  DAILY_QUESTS,
  GATHERING_QUESTS,
  MAIN_STORY_CHAPTERS,
  MAIN_STORY_QUESTS,
  SECT_QUESTS,
  SIDE_QUESTS,
  WORLD_EVENT_QUESTS,
};
export {
  CATEGORY_REWARD_MULT,
  DIFFICULTY_REWARD_MULT,
  REALM_REWARD_SCALE_CURVE,
  computeBalancedQuestRewardsV2,
  getQuestRewardScale,
} from './rewardBalance';

export const ALL_NEW_REWORK_QUESTS: QuestDef[] = [
  ...MAIN_STORY_QUESTS,
  ...DAILY_QUESTS,
  ...SECT_QUESTS,
  ...GATHERING_QUESTS,
  ...CRAFTING_QUESTS,
  ...BREAKTHROUGH_QUESTS,
  ...COMPANION_QUESTS,
  ...WORLD_EVENT_QUESTS,
  ...SIDE_QUESTS,
  ...ALL_EXPANDED_QUESTS,
];

export const QUEST_CATEGORIES: readonly QuestCategoryId[] = [
  'main_story',
  'side',
  'sect',
  'daily',
  'bounty',
  'gathering',
  'crafting',
  'breakthrough',
  'exploration',
  'companion',
  'world_event',
];

export const QUEST_CATEGORY_LABELS: Record<QuestCategoryId, string> = {
  main_story: 'Cốt truyện chính',
  side: 'Nhiệm vụ phụ',
  sect: 'Tông môn',
  daily: 'Nhiệm vụ ngày',
  bounty: 'Truy nã',
  gathering: 'Thu thập',
  crafting: 'Chế tạo',
  breakthrough: 'Đột phá',
  exploration: 'Khám phá',
  companion: 'Linh thú',
  world_event: 'Sự kiện thế giới',
};

export const QUEST_DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  normal: 'Thường',
  hard: 'Khó',
  boss: 'Thủ lĩnh',
  legendary: 'Truyền thuyết',
};

/**
 * Canonical 11-category resolver mapping both new and legacy `QuestDef.type` values cleanly.
 */
export function resolveQuestCategory(def: QuestDef): QuestCategoryId {
  if (def.category) return def.category;
  if (def.dailyReset || def.type === 'daily') return 'daily';
  if (def.type === 'main') return 'main_story';
  if (def.type === 'sect' || def.type === 'faction' || def.requirePlayerSect) return 'sect';
  if (def.type === 'bounty' || def.type === 'boss') return 'bounty';
  if (def.type === 'gathering' || def.goalType === 'gather' || def.goalType === 'gather_item') return 'gathering';
  if (def.type === 'crafting' || def.goalType === 'craft' || def.goalType === 'craft_recipe') return 'crafting';
  if (def.type === 'breakthrough' || def.goalType === 'breakthrough') return 'breakthrough';
  if (def.type === 'companion' || def.goalType === 'companion_care' || def.goalType === 'companion_bond') return 'companion';
  if (def.type === 'world_event' || def.goalType === 'world_event') return 'world_event';
  if (def.type === 'explore' || def.type === 'ruin' || def.type === 'secret_realm' || def.type === 'hidden') return 'exploration';
  return 'side';
}
