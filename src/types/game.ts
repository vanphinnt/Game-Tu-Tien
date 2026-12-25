export * from './item';
import type { ItemGrade, LegacyEquippedNotice, UnifiedItemQuality } from './item';

export type GameScreen = 'TITLE' | 'CREATOR' | 'PLAYING' | 'GAME_OVER';

export type ActiveTab =
  | 'overview'
  | 'map'
  | 'cultivation'
  | 'dong_phu'
  | 'bi_canh'
  | 'karma'
  | 'inventory'
  | 'crafting'
  | 'npcs'
  | 'auction'
  | 'sect'
  | 'quests'
  | 'log';

export type Gender = 'Nam' | 'Nữ';

export type EntityGender = 'Nam' | 'Nữ' | 'Vô tính';

export type EntityRace =
  | 'nhan_toc'
  | 'yeu_thu'
  | 'long_toc'
  | 'thuy_toc'
  | 'doc_trung'
  | 'thuc_vat'
  | 'ma_toc'
  | 'hon_the'
  | 'khoi_loi'
  | 'tien_linh';

export type EntitySpecies =
  // Nhân tộc
  | 'kiem_tu'
  | 'dao_si'
  | 'dan_su'
  | 'phap_su'
  | 'tang_nhan'
  | 'thich_khach'
  | 'son_tac'
  | 'chien_than'
  | 'tien_nu'
  | 'thuong_nhan'
  | 'thanh_chu'
  | 'luyen_khi_su'
  | 'tran_su'
  | 'tho_san'
  | 'ngu_phu'
  // Yêu thú / Linh thú
  | 'ho_ly'
  | 'lang'
  | 'ho'
  | 'bao'
  | 'vien'
  | 'hung'
  | 'khuyen'
  | 'nguu'
  | 'te_giac'
  | 'tru'
  | 'tuong'
  | 'ky_lan'
  | 'ung_dieu'
  | 'bang_phuong'
  | 'yen'
  | 'cu_thu'
  | 'quy'
  // Long tộc / Xà giao
  | 'xa_mang'
  | 'giao_long'
  | 'hai_long'
  | 'long_nu'
  // Thủy tộc
  | 'ca_ngu'
  | 'ca_map'
  | 'cua'
  | 'hai_ma'
  | 'sua'
  | 'bach_tuoc'
  | 'ngac'
  | 'giao_nhan'
  // Độc trùng / Côn trùng
  | 'bo_cap'
  | 'nhen'
  | 'ret'
  | 'ong'
  | 'buom'
  | 'trung'
  // Thực vật yêu
  | 'thu_yeu'
  | 'lieu_yeu'
  | 'dang_yeu'
  | 'hoa_yeu'
  | 'tao_yeu'
  | 'lien_yeu'
  | 'dao_yeu'
  // Ma tộc
  | 'ma_si'
  | 'ma_tuong'
  | 'ma_ton'
  | 'ma_co'
  | 'da_xoa'
  | 'cuong_thi'
  | 'cot_ma'
  | 'doi_ma'
  | 'sa_ma'
  | 'bang_ma'
  // Hồn thể
  | 'tan_hon'
  | 'quy_anh'
  | 'kiem_hon'
  | 'tien_anh'
  | 'phan_quan'
  // Khôi lỗi / Cơ quan
  | 'thach_nhan'
  | 'moc_nhan'
  | 'than_tuong'
  | 'tran_linh'
  | 'te_dan_thu'
  | 'co_xa'
  | 'kiem_khoi'
  // Tiên linh / Thiên đạo
  | 'nguyen_to_linh'
  | 'thien_dao';

export type ElementType = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ' | 'Lôi' | 'Phong' | 'Băng' | 'Quang' | 'Ám' | 'Vô';

export type ItemCategory =
  | 'dan_duoc'
  | 'phap_bao'
  | 'linh_thao'
  | 'khoang_thach'
  | 'phu_luc'
  | 'tran_ban'
  | 'cong_phap'
  | 'yeu_dan'
  | 'linh_thu'
  | 'hat_giong'
  | 'dan_lo'
  | 'di_vat';

export type Rarity = 'Phàm' | 'Hoàng' | 'Huyền' | 'Địa' | 'Thiên' | 'Tiên';

export type EquipSlot =
  | 'weapon'
  | 'offhand'
  | 'helmet'
  | 'armor'
  | 'gloves'
  | 'pants'
  | 'boots'
  | 'necklace'
  | 'ring_left'
  | 'ring_right'
  | 'jade'
  | 'treasure';

export type EquipmentQuality9 =
  | 'pham_pham'
  | 'ha_pham'
  | 'trung_pham'
  | 'thuong_pham'
  | 'cuc_pham'
  | 'linh_khi'
  | 'bao_khi'
  | 'dao_khi'
  | 'tien_khi';

export type WeaponArchetype =
  | 'kiem'
  | 'dao'
  | 'thuong'
  | 'kich'
  | 'cung'
  | 'phi_kiem'
  | 'phap_truong'
  | 'khien'
  | 'giap'
  | 'phap_bao'
  | 'nhan'
  | 'ngoc_boi'
  | 'ho_than';

export type TechniqueRole = 'chu_tu' | 'phu_tu' | 'bi_thuat';

export type TechniqueKind = 'cultivation' | 'combat' | 'secret_art';

export type InheritanceTier =
  | 'nhap_mon'
  | 'pho_thong'
  | 'tinh_anh'
  | 'cao_cap'
  | 'co_truyen_thua'
  | 'tien_cap';

export type TechniqueComprehensionLevel = 'nhap_mon' | 'tieu_thanh' | 'dai_thanh' | 'vien_man';

export interface TechniqueComprehensionEntry {
  xp: number;
  level: TechniqueComprehensionLevel;
  dailyGainDay?: number;
  dailyGainAmount?: number;
  totalDaysTrained?: number;
  totalCombatUses?: number;
}

export interface TechniqueFusionRecipe {
  id: string;
  familyId: string;
  name: string;
  description: string;
  lore: string;
  componentTechniqueIds: string[];
  resultTechniqueId: string;
  minRealm?: number;
  stoneCost: number;
  requiredItems?: { itemId: string; qty: number }[];
  previewTraits: string[];
}

export type PillPrimaryGroup = 'recovery' | 'cultivation' | 'breakthrough' | 'support';

export type PillDurationType = 'instant' | 'timed' | 'permanent' | 'next_breakthrough';

export type TechniqueCategoryTag =
  | 'tu_luyen'
  | 'chien_dau'
  | 'luyen_the'
  | 'than_hon'
  | 'than_phap'
  | 'kiem_quyet'
  | 'dao_quyet'
  | 'ngu_thu'
  | 'tran_dao'
  | 'dan_dao'
  | 'khong_che'
  | 'cam_ky';

export interface ExtendedStats {
  accPct?: number; // Chính xác %
  evaPct?: number; // Né tránh %
  critPct?: number; // Bạo kích %
  critResPct?: number; // Kháng bạo %
  armorPenPct?: number; // Xuyên giáp %
  statusResPct?: number; // Kháng hiệu ứng %
  lifestealPct?: number; // Hút sinh mệnh %
  mpDrainPct?: number; // Hút linh lực %
  skillDmgPct?: number; // Sát thương kỹ năng %
  elementDmgPct?: number; // Sát thương ngũ hành %
  beastDmgPct?: number; // Sát thương lên yêu thú %
  tribulationResistPct?: number; // Giảm sát thương Thiên Kiếp %
  pillEffPct?: number; // Tăng hiệu quả đan dược %
  detectPct?: number; // Tăng khả năng phát hiện địch %
  cultivationPct?: number; // Tốc độ tu luyện %
  beastStatPct?: number; // Tăng chỉ số linh thú đồng hành %
  // Phase 5C combat attributes
  magPenPct?: number; // Xuyên kháng pháp thuật %
  critDmgPct?: number; // Sát thương chí mạng cộng thêm %
  elementResPct?: number; // Giảm sát thương nguyên tố %
  hpRegenFlat?: number; // Hồi sinh lực mỗi lượt
  mpRegenFlat?: number; // Hồi linh lực mỗi lượt
}

export interface EquipmentInstanceState {
  enhanceLevel: number; // 0..12
  refineLevel: number; // 0..5
  durability: number;
  maxDurability: number;
  socketedStoneId?: string | null;
  appraised: boolean;
  hiddenAffixIds: string[];
}

export interface ActivePillBuff {
  id: string;
  itemId: string;
  name: string;
  stackGroup: string;
  daysLeft: number;
  statBonus?: Partial<CoreStats>;
  extendedBonus?: ExtendedStats;
  cultivationMultBonus?: number;
  breakthroughBonus?: number;
}

export interface PillMeta {
  group:
    | 'hoi_hp'
    | 'hoi_mp'
    | 'hoi_thuong'
    | 'giai_doc'
    | 'tu_luyen'
    | 'ngo_tinh'
    | 'can_cot'
    | 'dot_pha'
    | 'chien_dau'
    | 'linh_thu'
    | 'thien_kiep'
    | 'dac_biet';
  durationDays?: number;
  cooldownDays?: number;
  toxinGain?: number;
  detoxAmount?: number;
  stackGroup?: string;
  buffStats?: Partial<CoreStats>;
  buffExtended?: ExtendedStats;
  cultivationMultBonus?: number;
  comprehensionPerm?: number;
  rootBoneTemp?: number;
  beastExpGain?: number;
  beastHeal?: number;
  tribulationResistPct?: number;
  // Stage 11.4 canonical 4-group classification
  primaryGroup?: PillPrimaryGroup;
  durationType?: PillDurationType;
  noToxin?: boolean;
}

export interface TalismanMeta {
  group:
    | 'hoa'
    | 'loi'
    | 'bang'
    | 'kim'
    | 'phong_ngu'
    | 'toc_hanh'
    | 'truy_tung'
    | 'phong_an'
    | 'truyen_tong'
    | 'ho_than'
    | 'trieu_hoi'
    | 'linh_thu';
  scope: 'combat' | 'world' | 'both';
  target: 'enemy' | 'self' | 'beast' | 'world';
  element?: ElementType;
  powerMult?: number;
  statusId?: string;
  statusTurns?: number;
  uses?: number;
  minRealm?: number;
}

export interface FormationExpansionMeta {
  group:
    | 'cong_kich'
    | 'phong_ngu'
    | 'khon_dich'
    | 'me_tung'
    | 'tu_linh'
    | 'tu_hon'
    | 'ngu_hanh'
    | 'ho_the'
    | 'linh_thu';
  scope: FormationScope;
  stackGroup: string;
  durationDays: number;
  power: number;
  minRealm: number;
  maintenanceStones: number;
  qiBonus?: number;
  combatAtkPct?: number;
  combatDefPct?: number;
  tribulationResistPct?: number;
  stealthPct?: number;
  beastStatPct?: number;
}

export type StatusEffectId =
  // 13 Debuffs
  | 'poison'
  | 'burn'
  | 'freeze'
  | 'paralyze'
  | 'stun'
  | 'root'
  | 'mp_seal'
  | 'weak'
  | 'armor_break'
  | 'slow'
  | 'heart_demon'
  | 'heavy_wound'
  | 'heal_ban'
  // 9 Buffs
  | 'shield'
  | 'atk_up'
  | 'def_up'
  | 'spd_up'
  | 'res_up'
  | 'regen'
  | 'crit_up'
  | 'elem_up'
  | 'cc_immune';

export interface StatusEffect {
  id: StatusEffectId;
  name: string;
  turns: number;
  value: number;
  isBuff: boolean;
  // Phase 5C metadata (optional for full backward compatibility)
  stacks?: number;
  maxStacks?: number;
  source?: string;
  element?: ElementType;
  stackRule?: 'refresh' | 'stack' | 'replace_stronger';
}

export interface CoreStats {
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  spiritSense: number; // Thần thức
  atk: number; // Công kích
  def: number; // Phòng ngự
  spd: number; // Tốc độ
  comprehension: number; // Ngộ tính
  rootBone: number; // Căn cốt
  luck: number; // Khí vận
}

export interface OriginDef {
  id: string;
  name: string;
  description: string;
  spiritStones: number;
  statBonus: Partial<CoreStats>;
  startingItems: { itemId: string; qty: number }[];
  bonusNote: string;
}

export interface TraitPctBonuses {
  atkPct?: number;
  defPct?: number;
  maxHpPct?: number;
  maxMpPct?: number;
  spdPct?: number;
  critPct?: number;
  evaPct?: number;
  elemResPct?: number;
  lifestealPct?: number;
}

export interface SpiritRootDef {
  id: string;
  name: string;
  grade: string;
  elements: ElementType[];
  cultivationMult: number;
  breakthroughBonus: number;
  description: string;
  // Stage 11.3 normalized trait metadata
  lore?: string;
  statBonus?: Partial<CoreStats>;
  pctBonus?: TraitPctBonuses;
  elementDmgPct?: number;
  alchemyBonus?: number;
  forgingBonus?: number;
  specialEffectDesc?: string;
  strengths?: string[];
  drawbacks?: string[];
  activationCondition?: string;
}

export interface TalentDef {
  id: string;
  name: string;
  rarity: Rarity;
  description: string;
  statBonus: Partial<CoreStats>;
  cultivationBonus?: number;
  alchemyBonus?: number;
  combatDmgBonus?: number;
  lifespanBonus?: number;
  // Stage 11.3 normalized trait metadata
  lore?: string;
  pctBonus?: TraitPctBonuses;
  forgingBonus?: number;
  talismanBonus?: number;
  formationBonus?: number;
  gatherBonusPct?: number;
  breakthroughBonus?: number;
  tribulationResistPct?: number;
  beastDmgBonusPct?: number;
  shopDiscountPct?: number;
  specialEffectDesc?: string;
  strengths?: string[];
  drawbacks?: string[];
  activationCondition?: string;
}

export interface PhysiqueDef {
  id: string;
  name: string;
  rarity: Rarity;
  description: string;
  statBonus: Partial<CoreStats>;
  hpMult: number;
  defMult: number;
  // Stage 11.3 normalized trait metadata
  lore?: string;
  pctBonus?: TraitPctBonuses;
  cultivationBonus?: number;
  lifespanBonus?: number;
  breakthroughBonus?: number;
  tribulationResistPct?: number;
  elementDmgPct?: number;
  specialEffectDesc?: string;
  strengths?: string[];
  drawbacks?: string[];
  activationCondition?: string;
}

export interface PersonalityDef {
  id: string;
  name: string;
  description: string;
  karmaShift: number;
  eventNote: string;
}

export interface TechniqueDef {
  id: string;
  name: string;
  element: ElementType;
  rarity: Rarity;
  description: string;
  cultivationMult: number;
  atkBonus: number;
  defBonus: number;
  mpBonus: number;
  minRealm: number;
  skills: SkillDef[];
  // Phase 5A optional fields
  role?: TechniqueRole;
  categoryTag?: TechniqueCategoryTag;
  conflictGroup?: string;
  reqRootBone?: number;
  reqElement?: ElementType;
  passiveExtended?: ExtendedStats;
  passiveStats?: Partial<CoreStats>;
  maxMastery?: number;
  grade?: ItemGrade;
  quality?: UnifiedItemQuality;
  gradeTier?: 'pham' | 'hoang' | 'huyen' | 'dia' | 'thien' | 'thanh' | 'than' | 'tien';
  subGrade?: 'ha' | 'trung' | 'thuong' | 'cuc';
  specialMeta?: TechniqueSpecialMeta;
  talentModEffect?: TechniqueTalentModEffect;
  // Stage 11.4 cultivation inheritance metadata
  techniqueKind?: TechniqueKind;
  inheritanceTier?: InheritanceTier;
  maxCultivationRealmIndex?: number; // 0..9 max major realm supported by this technique
  maxCultivationSublevel?: number; // optional sub-stage cap (default 9)
  worldSources?: string[];
  // Stage 11.4 Extended Reforge: family, fusion & multi-element metadata
  supportedElements?: ElementType[];
  techniqueFamilyId?: string;
  fusionRecipeId?: string;
  elementVariant?: ElementType | string;
  fusionEligible?: boolean;
  fusionResultId?: string;
  isFusedTechnique?: boolean;
  // WCBR 1.0 optional sect-exclusive inheritance metadata
  isSectExclusive?: boolean;
  exclusiveSectId?: string;
  exclusiveSectName?: string;
  requiredSectRank?: number;
}

export interface TechniqueSpecialMeta {
  /** Bonus % to breakthrough success rate when active (non-stacking, bounded). */
  breakthroughBonusPct?: number;
  /** % reduction to exp loss when a breakthrough fails (0..45). */
  failLossReductionPct?: number;
  /** Bonus % to enlightenment gained from cultivation/combat/ruins. */
  enlightenmentGainPct?: number;
  /** Bonus % to crafting/alchemy success rate. */
  craftBonusPct?: number;
  /** Bonus % to gathering yield chance / extra herb discovery. */
  gatherBonusPct?: number;
  /** Bonus % to healing received from skills & pills. */
  healBonusPct?: number;
  /** Combat passive description & utility tags. */
  combatEffectNote?: string;
  utilityEffectNote?: string;
  strengths?: string;
  limitations?: string;
  worldSources?: string[];
  /** Combat proc effect values (wired into combat engine). */
  dmgReductionPct?: number;
  bossDmgPct?: number;
  lowHpDmgPct?: number;
  reflectPct?: number;
}

export interface EquipmentSpecialEffect {
  id: string;
  label: string;
  description: string;
  kind:
    | 'reflect'
    | 'dmg_reduction'
    | 'boss_dmg'
    | 'low_hp_dmg'
    | 'counter_bonus'
    | 'element_res'
    | 'lifesteal'
    | 'breakthrough_bonus'
    | 'enlightenment_bonus';
  /** Bounded numeric effect magnitude (e.g. % points). */
  value: number;
  /** Trigger condition shown in UI and evaluated in engine. */
  condition?: string;
  /** Non-stacking group key (highest value wins within group). */
  stackGroup?: string;
}

export type SkillTargetScope =
  | 'single_enemy'
  | 'multi_enemy'
  | 'all_enemies'
  | 'self'
  | 'ally'
  | 'beast'
  | 'random_enemy';

export interface SkillDef {
  id: string;
  name: string;
  type:
    | 'attack'
    | 'spell'
    | 'defense'
    | 'heal'
    | 'control'
    | 'elemental'
    | 'counter'
    | 'summon'
    | 'support'
    | 'aoe'
    | 'execute'
    | 'combo';
  mpCost: number;
  powerMult: number;
  description: string;
  effect?: {
    id: StatusEffect['id'];
    name: string;
    turns: number;
    value: number;
    chance: number;
    isBuff: boolean;
    target: 'enemy' | 'self' | 'ally' | 'beast';
    stacks?: number;
    element?: ElementType;
  };
  // Phase 5C optional fields
  element?: ElementType;
  elements?: ElementType[];
  cooldown?: number;
  targetScope?: SkillTargetScope;
  targetCount?: number;
  hitRatePct?: number;
  minRealm?: number;
  reqTechniqueTag?: TechniqueCategoryTag;
  reqWeaponArchetype?: WeaponArchetype;
  ignoreResPct?: number;
  shieldBreak?: boolean;
  cleanseDebuffs?: number;
  isPhysical?: boolean;
  isCounter?: boolean;
  isExecute?: boolean;
  lifestealBonusPct?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  price: number;
  description: string;
  equipSlot?: EquipSlot;
  acceptDualRing?: boolean;
  statBonus?: Partial<CoreStats>;
  consumable?: {
    hp?: number;
    mp?: number;
    exp?: number;
    lifespan?: number;
    healInjury?: boolean;
    breakthroughBonus?: number;
    combatDmg?: number;
    shield?: number;
    stunTurns?: number;
    fleeBonus?: number;
    teachTechniqueId?: string;
    tameBeastId?: string;
  };
  sellOnly?: boolean;
  // Canonical separated grade & quality + item capability flags
  grade?: ItemGrade;
  quality?: UnifiedItemQuality;
  isQuestItem?: boolean;
  tradable?: boolean;
  craftable?: boolean;
  upgradable?: boolean;
  basePrice?: number;
  statsPreScaled?: boolean;
  // Phase 5A optional fields
  equipmentQuality9?: EquipmentQuality9;
  gradeTier?: 'pham' | 'hoang' | 'huyen' | 'dia' | 'thien' | 'thanh' | 'than' | 'tien';
  subGrade?: 'ha' | 'trung' | 'thuong' | 'cuc';
  weaponArchetype?: WeaponArchetype;
  element?: ElementType;
  minRealm?: number;
  reqRootBone?: number;
  reqElement?: ElementType;
  maxDurability?: number;
  maxSockets?: number;
  extendedStats?: ExtendedStats;
  specialEffectDesc?: string;
  specialEffects?: EquipmentSpecialEffect[];
  socketStoneStats?: Partial<CoreStats>;
  socketStoneExtended?: ExtendedStats;
  pillMeta?: PillMeta;
  talismanMeta?: TalismanMeta;
  formationMeta?: FormationExpansionMeta;
  isSpecialRelic?: boolean;
  unlocksHint?: string;
  // Phase 5D optional world resource metadata
  resourceMeta?: WorldResourceMeta;
  // Stage 9 optional cultivation tier & completeness/fragment metadata
  recommendedRealm?: number;
  effectiveMaxRealm?: number;
  completeness?: ItemCompleteness;
  restoresToItemId?: string;
  fragmentCountRequired?: number;
  realmRequirementNote?: string;
  // Cultivation overhaul optional talent modification metadata
  talentModMeta?: TalentModificationItemMeta;
  // Stage 11 optional Equipment Set & Breakthrough Material metadata
  setId?: string;
  setTier?: EquipmentSetTier;
  setSourceType?: EquipmentSetSourceType;
  lore?: string;
  upgradeMaterialId?: string;
  isBreakthroughMaterial?: boolean;
  isFoundationTreasure?: boolean;
  exclusiveBossId?: string;
  exclusiveBossName?: string;
  exclusiveLocationName?: string;
  breakthroughMatCategory?: BreakthroughMaterialCategory;
  breakthroughRealmIndex?: number;
  acquisitionSources?: string[];
  // WCBR 1.0 optional sect-exclusive & power budget metadata
  isSectExclusive?: boolean;
  exclusiveSectId?: string;
  exclusiveSectName?: string;
  requiredSectRank?: number;
  itemPowerBudget?: number;
  isSectStarterGear?: boolean;
}

export type ItemCompleteness =
  | 'complete'
  | 'fragment'
  | 'remnant_manual'
  | 'damaged_artifact'
  | 'ancient_formula'
  | 'sealed';

export type WorldResourceType =
  | 'linh_thao'
  | 'linh_qua'
  | 'khoang_thach'
  | 'kim_loai'
  | 'yeu_thu_lieu'
  | 'linh_thuy'
  | 'linh_moc'
  | 'di_hoa'
  | 'linh_tinh'
  | 'tai_lieu_co'
  | 'nguyen_lieu_hiem';

export type ResourceUsageTag =
  | 'luyen_dan'
  | 'luyen_khi'
  | 'tran_phap'
  | 'phu_luc'
  | 'dong_phu'
  | 'che_tao'
  | 'nhiem_vu'
  | 'dau_gia';

export interface WorldResourceMeta {
  resourceType: WorldResourceType;
  regionIds: string[];
  minRealm: number;
  regenDays: number;
  usageTags: ResourceUsageTag[];
}

export type ItemAcquisitionSourceType =
  | 'craft'
  | 'shop'
  | 'sect_shop'
  | 'npc_trade'
  | 'auction'
  | 'loot_enemy'
  | 'loot_boss'
  | 'gather'
  | 'garden'
  | 'secret_realm'
  | 'ruin'
  | 'quest'
  | 'event'
  | 'disciple'
  | 'initial';

export interface ItemProvenanceEntry {
  sourceType: ItemAcquisitionSourceType;
  sourceLabel: string;
  detail?: string;
  locationName?: string;
  day?: number;
  qty: number;
}

export type ItemAcquisitionSource = Omit<ItemProvenanceEntry, 'qty'>;

export interface InventoryItem {
  itemId: string;
  qty: number;
}

export interface BeastDef {
  id: string;
  name: string;
  realmIndex: number;
  element: ElementType;
  atkBonus: number;
  defBonus: number;
  hpBonus: number;
  skillName: string;
  skillPower: number;
  description: string;
  roleHint?: 'combat' | 'explore';
  exploreBonus?: number; // % extra hidden find / gather yield
  passiveDesc?: string;
  evolveIntoId?: string;
  evolveReqLevel?: number;
  evolveReqRealm?: number;
  evolveReqItemId?: string;
  evolveReqStones?: number;
  isEvolved?: boolean;
  race?: EntityRace;
  species?: EntitySpecies;
  entityGender?: EntityGender;
}

export type BeastLifecycleStatus =
  | 'nghi'
  | 'dong_hanh'
  | 'tham_chien'
  | 'hoi_phuc'
  | 'trong_thuong'
  | 'phong_an';

export type BeastSkillCategory =
  | 'vat_ly'
  | 'phap_thuat'
  | 'phong_thu'
  | 'ho_tro'
  | 'khong_che'
  | 'hoi_phuc'
  | 'huyet_mach'
  | 'bi_dong';

export type BeastSkillTarget = 'enemy' | 'self' | 'owner' | 'ally';

export interface BeastSkillDef {
  id: string;
  name: string;
  description: string;
  category: BeastSkillCategory;
  element: ElementType;
  mpCost: number;
  cooldown: number; // turns
  powerMult: number; // damage / shield / heal multiplier
  target: BeastSkillTarget;
  minRealm: number;
  effect?: {
    id: StatusEffect['id'];
    name: string;
    turns: number;
    value: number;
    chance: number;
    isBuff: boolean;
    target: 'self' | 'owner' | 'enemy';
  };
  statBuff?: {
    atkPct?: number;
    defPct?: number;
    evaPct?: number;
    accPct?: number;
    turns: number;
  };
  isBloodline?: boolean;
  isPassive?: boolean;
  isCustom?: boolean;
}

export interface CustomBeastSkillInput {
  name: string;
  description?: string;
  category: Exclude<BeastSkillCategory, 'huyet_mach' | 'bi_dong'>;
  element: ElementType;
  powerTier: 'light' | 'medium' | 'heavy';
  effectId?: 'burn' | 'poison' | 'stun' | 'freeze' | 'armor_break' | 'weak' | 'slow' | 'shield' | 'atk_up' | 'def_up';
}

export interface CompanionComboDef {
  id: string;
  name: string;
  description: string;
  reqBeastIds?: string[];
  reqBeastElement?: ElementType;
  reqPlayerElement?: ElementType;
  playerMpCost: number;
  beastMpCost: number;
  cooldown: number;
  powerMult: number;
  effect?: {
    id: StatusEffect['id'];
    name: string;
    turns: number;
    value: number;
    chance: number;
    isBuff: boolean;
    target: 'self' | 'enemy';
  };
  shieldValue?: number;
}

export interface BeastCombatStats {
  maxHp: number;
  maxMp: number;
  physAtk: number;
  magAtk: number;
  physDef: number;
  magDef: number;
  spd: number;
  accPct: number;
  evaPct: number;
  critPct: number;
  statusResPct: number;
  element: ElementType;
  realmIndex: number;
  level: number;
  bloodline: string;
  loyalty: number;
  injury: number;
  effectiveness: number;
}

export interface CombatBeastUnit {
  uid: string;
  beastId: string;
  name: string;
  element: ElementType;
  realmIndex: number;
  level: number;
  bloodline: string;
  loyalty: number;
  injury: number;
  role: 'combat' | 'explore';
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  physAtk: number;
  magAtk: number;
  physDef: number;
  magDef: number;
  spd: number;
  accPct: number;
  evaPct: number;
  critPct: number;
  statusResPct: number;
  statuses: StatusEffect[];
  skillIds: string[];
  customSkills?: BeastSkillDef[];
  cooldowns: Record<string, number>;
  defending?: boolean;
  guardingTarget?: 'player' | string | null;
  tempAtkPct?: number;
  tempDefPct?: number;
  tempEvaPct?: number;
  tempAccPct?: number;
  tempBuffTurns?: number;
  defeated?: boolean;
  recalled?: boolean;
}

export type CompanionAction =
  | { kind: 'attack'; beastUid: string }
  | { kind: 'skill'; beastUid: string; skillId: string; target?: 'enemy' | 'self' | 'owner' | string }
  | { kind: 'defend'; beastUid: string }
  | { kind: 'guard_owner'; beastUid: string }
  | { kind: 'guard_ally'; beastUid: string; allyUid: string }
  | { kind: 'wait'; beastUid: string };

export interface OwnedBeast {
  uid: string;
  beastId: string;
  nickname?: string;
  level: number;
  exp: number;
  loyalty: number; // 0..100
  active: boolean;
  realmIndex?: number;
  injury?: number; // 0..3
  role?: 'combat' | 'explore';
  evolved?: boolean;
  lastCareDay?: number;
  lastSparXpDay?: number;
  injuryHealDays?: number;
  // Phase 5B optional companion combat fields (schema v5 backward-compatible)
  hp?: number;
  mp?: number;
  sealed?: boolean;
  recoveryDays?: number;
  bloodline?: string;
  controlMode?: 'manual' | 'auto';
  skillIds?: string[];
  customSkills?: BeastSkillDef[];
  battlesFought?: number;
  defeatedCount?: number;
}

export type DiscipleTask =
  | 'tu_luyen'
  | 'thu_thap'
  | 'luyen_dan'
  | 'luyen_khi'
  | 'tuan_tra'
  | 'tham_hiem'
  | 'ho_dong_phu';

export interface Disciple {
  uid: string;
  name: string;
  gender: Gender;
  spiritRoot: string;
  realmIndex: number;
  stage: number;
  loyalty: number;
  task: DiscipleTask;
  age: number;
  lifespan: number;
  talent?: string;
  personality?: string;
  techniqueId?: string;
  relation?: number; // -100..100
  activeTaskProgress?: number; // days completed toward current task cycle
  activeTaskDuration?: number; // days required for current task cycle
  status?: 'binh_thuong' | 'bi_thuong' | 'be_quan' | 'bat_man';
  injuryDays?: number;
  lastGuideDay?: number;
}

export interface RecipeDef {
  id: string;
  name: string;
  profession: 'luyen_dan' | 'luyen_khi' | 'tran_phap' | 'phu_luc';
  minRealm: number;
  difficulty: number;
  ingredients: { itemId: string; qty: number }[];
  outputItemId: string;
  outputQty: number;
  description: string;
  expGain: number;
}

export type TravelMethod = 'walk' | 'fly' | 'teleport' | 'expedition';

export type LocationType =
  | 'pham_nhan'
  | 'phuong_thi'
  | 'tong_mon'
  | 'gia_toc'
  | 'rung_yeu_thu'
  | 'bi_canh'
  | 'dong_phu'
  | 'di_tich'
  | 'cam_dia'
  | 'thanh_tri'
  | 'thon_tran'
  | 'linh_mach'
  | 'son_mach'
  | 'dam_lay'
  | 'sa_mac'
  | 'bien_sau'
  | 'hang_dong'
  | 'chien_truong_co'
  | 'thien_tai_bao';

export interface WorldContinentDef {
  id: string;
  name: string;
  title: string;
  description: string;
  recommendedRealmMin: number;
  recommendedRealmMax: number;
  dominantElements: ElementType[];
  accentColor: string;
  regionIds: string[];
  anchorX: number;
  anchorY: number;
}

export interface WorldRegionDef {
  id: string;
  continentId: string;
  name: string;
  theme: string;
  description: string;
  minRealm: number;
  maxRealm: number;
  dangerMin: number;
  dangerMax: number;
  dominantElements: ElementType[];
  locationIds: string[];
  resourceIds: string[];
  monsterIds: string[];
  bossIds: string[];
  accentColor: string;
}

export type MonsterEcosystemGroup =
  | 'yeu_thu'
  | 'hung_thu'
  | 'doc_trung'
  | 'yeu_thuc_vat'
  | 'thuy_toc'
  | 'phi_hanh'
  | 'di_thu_co'
  | 'ma_vat'
  | 'hon_the'
  | 'thu_ho_di_tich';

export type BossCategory =
  | 'yeu_thu_thong_linh'
  | 'boss_khu_vuc'
  | 'thu_ho_di_tich'
  | 'thu_ho_bi_canh'
  | 'ma_dau'
  | 'co_thu'
  | 'boss_su_kien'
  | 'boss_the_gioi';

export interface BossRewardBundle {
  spiritStones?: number;
  exp?: number;
  reputation?: number;
  items?: { itemId: string; qty: number }[];
}

export interface LocationDef {
  id: string;
  name: string;
  type: LocationType;
  description: string;
  x: number; // percentage on map (0..100)
  y: number; // percentage on map (0..100)
  qiDensity: number; // multiplier 0.6..4.0
  dangerLevel: number; // 1..9 (matches realm roughly)
  travelDaysBase: number;
  hasShop: boolean;
  canJoinSect?: string;
  gatherPool: { itemId: string; weight: number; minQty: number; maxQty: number }[];
  enemyIds: string[];
  image?: string;
  accentColor: string;
  // Phase 5D world expansion metadata
  continentId?: string;
  regionId?: string;
  connectedLocationIds?: string[];
  recommendedRealm?: number;
  unlockMinRealm?: number;
  unlockQuestId?: string;
  unlockItemId?: string;
  unlockClueId?: string;
  isForbiddenZone?: boolean;
  hasTeleportArray?: boolean;
  resourceRegenDays?: number;
  bossIds?: string[];
  npcIds?: string[];
  specialEventIds?: string[];
  // Stage 11.2 urban & world expansion metadata (optional, schema v5 compatible)
  urbanTier?: UrbanTier;
  isMajorCity?: boolean;
  hasInterContinentTeleport?: boolean;
  economyTrait?: string;
  influencingFactionIds?: string[];
  tradeGoods?: string[];
  innId?: string;
  serviceTags?: string[];
  // Stage 11.3 normalized location metadata (optional, schema v5 compatible)
  recommendedMinRealm?: number;
  recommendedMaxRealm?: number;
  dangerRealm?: number;
  controllingFactionId?: string;
  // Stage 11.4 Extended Reforge: environmental spiritual attributes
  dominantElement?: ElementType;
  secondaryElement?: ElementType;
  qiStability?: LocationQiStability;
  specialTrait?: LocationSpecialTrait;
  specialTraitLabel?: string;
  envCultivationNote?: string;
  // WCBR 1.0 optional separated spiritual Qi components
  qiBreakdown?: LocationQiBreakdown;
}

export interface LocationQiBreakdown {
  baseQi: number;
  spiritVeinBonus: number;
  formationBonus: number;
  terrainBonus: number;
  specialBonus: number;
  totalQi: number;
  note?: string;
}

export type LocationQiStability = 'stable' | 'fluctuating' | 'chaotic';

export type LocationSpecialTrait =
  | 'dong_phu_linh_mach'
  | 'linh_tuyen'
  | 'hoa_mach'
  | 'moc_linh_dia'
  | 'kim_linh_dia'
  | 'thuy_linh_dia'
  | 'tho_linh_dia'
  | 'bang_vuc'
  | 'loi_vuc'
  | 'phong_vuc'
  | 'quang_dia'
  | 'am_vuc'
  | 'ngu_hanh_dia'
  | 'bi_canh_hon_hop'
  | 'cam_dia_hon_loan';

export type UrbanTier = 'dai_thanh' | 'trung_thanh' | 'tieu_thanh';
export type SectTier = 'dai_tong' | 'trung_tong' | 'tieu_tong';
export type TeleportRouteStatus = 'open' | 'damaged' | 'blocked' | 'quest_locked';

export interface InterContinentTeleportRouteDef {
  id: string;
  name: string;
  fromCityId: string;
  toCityId: string;
  fromContinentId: string;
  toContinentId: string;
  arrayTier: 1 | 2 | 3;
  baseStoneCost: number;
  travelDays: number;
  defaultStatus: TeleportRouteStatus;
  statusReason?: string;
  unlockQuestId?: string;
  unlockFlag?: string;
  minRealm?: number;
  repairStoneCost?: number;
}

export type LocationAccessConditionType =
  | 'open'
  | 'realm'
  | 'secret_realm_cycle'
  | 'item'
  | 'clue'
  | 'quest'
  | 'story_flag'
  | 'faction';

export interface LocationAccessProfile {
  locationId: string;
  minAccessRealm: number;
  recommendedMinRealm: number;
  recommendedMaxRealm: number;
  dangerRealm: number;
  requiredQuestIds: string[];
  requiredStoryFlags: string[];
  requiredItems: string[];
  requiredFactionState: string | null;
  accessConditionType: LocationAccessConditionType;
  isKnown: boolean;
  isVisibleOnMap: boolean;
  canEnter: boolean;
  canTravel: boolean;
  canDeepExplore: boolean;
  dangerWarning: string | null;
  lockReason: string | null;
}

export type EnemyAiStyle =
  | 'aggressive'
  | 'balanced'
  | 'cunning'
  | 'guardian'
  | 'defensive'
  | 'tactical'
  | 'mage'
  | 'control'
  | 'survival';

export interface EnemyDef {
  id: string;
  name: string;
  title: string;
  realmIndex: number;
  stage: number;
  element: ElementType;
  elements?: ElementType[];
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  aiStyle: EnemyAiStyle;
  skills: SkillDef[];
  loot: { itemId: string; chance: number; minQty: number; maxQty: number }[];
  spiritStoneMin: number;
  spiritStoneMax: number;
  expReward: number;
  description: string;
  isBoss?: boolean;
  elementResMap?: Partial<Record<ElementType, number>>;
  immunities?: ElementType[];
  // Phase 5D world monster & boss fields
  monsterGroup?: MonsterEcosystemGroup;
  level?: number;
  habitatIds?: string[];
  spawnWeight?: number;
  spawnCondition?: string;
  bossCategory?: BossCategory;
  originStory?: string;
  unlockMinRealm?: number;
  unlockLocationId?: string;
  phaseThresholds?: number[];
  specialMechanic?: string;
  firstKillRewards?: BossRewardBundle;
  repeatRewards?: BossRewardBundle;
  respawnCooldownDays?: number;
  race?: EntityRace;
  species?: EntitySpecies;
  entityGender?: EntityGender;
}

export type NpcRelationLabel = 'Tử địch' | 'Cừu hận' | 'Xa lạ' | 'Bình thường' | 'Hữu hảo' | 'Tri kỷ' | 'Sinh tử';

export interface NpcMemory {
  day: number;
  text: string;
}

export type NpcActivityMode =
  | 'tu_luyen'
  | 'be_quan'
  | 'di_chuyen'
  | 'thu_thap'
  | 'giao_dich'
  | 'giao_luu'
  | 'tim_co_duyen'
  | 'sinh_hoat';

export interface NpcState {
  id: string;
  name: string;
  gender: Gender;
  title: string;
  age: number;
  lifespan: number;
  realmIndex: number;
  stage: number;
  exp: number;
  techniqueId: string;
  personality: string;
  goal: string;
  locationId: string;
  relation: number; // -100..100
  spiritStones: number;
  powerScore: number;
  alive: boolean;
  deathReason?: string;
  faction: string;
  memories: NpcMemory[];
  forSale: { itemId: string; qty: number; price: number }[];
  lastAction?: string;
  race?: EntityRace;
  species?: EntitySpecies;
  // Phase 8B autonomous NPC fields
  activity?: NpcActivityMode;
  seclusionDaysLeft?: number;
  npcRelations?: Record<string, number>;
  lastActionDay?: number;
  lastShopRefreshDay?: number;
  deathDay?: number;
  inheritedCount?: number;
  // Cultivation overhaul optional NPC talent fields (schema v5 compatible)
  foundationPath?: FoundationPathId | null;
  rootAptitudeScore?: number;
  spiritRootId?: string;
  physiqueId?: string;
  growthPotential?: number;
  // Stage 11.5 Deep Living World optional fields (schema v5 compatible)
  simTier?: NpcSimTier;
  tierUpdatedDay?: number;
  lifeStage?: 'youth' | 'prime' | 'elder' | 'venerable' | 'deceased';
  injuryLevel?: number; // 0..3 (0 healthy, 3 gravely wounded)
  injuryDaysLeft?: number;
  bottleneckDays?: number;
  merit?: number;
  reputation?: number;
  goals?: string[];
  actionHistory?: NpcLifeEvent[];
  clanId?: string;
  branchName?: string;
  lineageType?: 'founder' | 'blood' | 'adopted' | 'marriage' | 'branch';
  generation?: number;
  fatherId?: string;
  motherId?: string;
  spouseIds?: string[];
  childIds?: string[];
  masterId?: string;
  discipleIds?: string[];
  designatedHeirId?: string;
  heirToNpcIds?: string[];
  estateStones?: number;
  heirloomTechniqueIds?: string[];
  factionId?: string;
  factionRole?: 'leader' | 'heir' | 'grand_elder' | 'elder' | 'core' | 'disciple' | 'member';
  incapacitatedUntilDay?: number;
  discoveredSecretsCount?: number;
}

export type NpcSimTier = 'S' | 'A' | 'B' | 'C';

export interface NpcLifeEvent {
  day: number;
  type:
    | 'breakthrough'
    | 'injury'
    | 'recovery'
    | 'birth'
    | 'marriage'
    | 'adoption'
    | 'inheritance'
    | 'succession'
    | 'war'
    | 'clan_event'
    | 'opportunity'
    | 'death'
    | 'goal'
    | 'move';
  summary: string;
  locationId?: string;
  relatedNpcId?: string;
  relatedClanId?: string;
  relatedFactionId?: string;
}

export type ClanStatus =
  | 'thriving'
  | 'stable'
  | 'weakening'
  | 'splitting'
  | 'migrating'
  | 'merging'
  | 'extinct'
  | 'restored';

export type ClanRelationType =
  | 'independent'
  | 'dependent'
  | 'allied'
  | 'affiliated'
  | 'hostile';

export interface ClanHistoryEntry {
  day: number;
  type: 'founded' | 'birth' | 'adoption' | 'succession' | 'split' | 'merge' | 'migrate' | 'war' | 'extinct' | 'restored' | 'alliance';
  summary: string;
  npcIds?: string[];
}

export interface ClanState {
  id: string;
  name: string;
  continentId?: string;
  hqLocationId: string;
  status: ClanStatus;
  foundedDay: number;
  founderNpcId?: string;
  headNpcId?: string;
  designatedHeirId?: string;
  memberIds: string[];
  deceasedMemberIds: string[];
  branchNames: string[];
  parentClanId?: string;
  childClanIds?: string[];
  affiliatedSectId?: string;
  sectRelation: ClanRelationType;
  nonSectFactionId?: string;
  territories: string[];
  treasury: number;
  prestige: number;
  unity: number; // 0..100
  heirloomTechniqueIds: string[];
  bloodlineTrait?: string;
  avgAptitude: number;
  maxGeneration: number;
  extinctDay?: number;
  extinctReason?: string;
  mergedIntoClanId?: string;
  history: ClanHistoryEntry[];
  lastLifecycleDay?: number;
  birthCooldownUntilDay?: number;
}

export interface InheritanceRecord {
  id: string;
  day: number;
  deceasedNpcId: string;
  deceasedName: string;
  resolutionType: 'designated_heir' | 'legal_heir' | 'clan_treasury' | 'faction_treasury' | 'dispute';
  heirNpcId?: string;
  beneficiaryClanId?: string;
  beneficiaryFactionId?: string;
  transferredStones: number;
  transferredTechniqueIds: string[];
  summary: string;
}

export type FactionSuccessionMode =
  | 'designated'
  | 'elected'
  | 'contested'
  | 'elder_intervention'
  | 'schism'
  | 'weakened'
  | 'collapsed';

export interface FactionSuccessionRecord {
  id: string;
  day: number;
  factionId: string;
  factionName: string;
  previousLeaderName: string;
  previousLeaderNpcId?: string;
  newLeaderName?: string;
  newLeaderNpcId?: string;
  cause: string;
  mode: FactionSuccessionMode;
  stabilityAfter: number;
  summary: string;
}

export interface NonSectFactionLiveState {
  id: string;
  name: string;
  kind: 'thanh_chu_phu' | 'gia_toc' | 'thuong_hoi';
  continentId: string;
  hqLocationId: string;
  leaderName: string;
  leaderNpcId?: string;
  heirNpcId?: string;
  status: 'thriving' | 'stable' | 'weakening' | 'war' | 'collapsed';
  power: number;
  resources: number;
  linkedClanId?: string;
  lastUpdatedDay: number;
  history: { day: number; summary: string }[];
}

export interface PendingWorldSimEvent {
  id: string;
  priority: number; // higher runs first
  day: number;
  kind: 'npc_death' | 'inheritance' | 'succession' | 'clan_lifecycle' | 'war_impact';
  npcId?: string;
  clanId?: string;
  factionId?: string;
  warId?: string;
  reason?: string;
}

export interface DeepLivingWorldMeta {
  initialized: boolean;
  lastProcessedDay: number;
  lastAggregateYear: number;
  lastTierAuditDay: number;
  eventQueue: PendingWorldSimEvent[];
  totalBirths: number;
  totalDeaths: number;
  totalInheritances: number;
  totalSuccessions: number;
  totalClansSplit: number;
  totalClansMerged: number;
  totalClansExtinct: number;
  batchCheckpointDay?: number;
}

export type QuestCategoryId =
  | 'main_story'
  | 'side'
  | 'sect'
  | 'daily'
  | 'bounty'
  | 'gathering'
  | 'crafting'
  | 'breakthrough'
  | 'exploration'
  | 'companion'
  | 'world_event';

export type QuestDifficulty = 'easy' | 'normal' | 'hard' | 'boss' | 'legendary';

export type QuestGoalType =
  | 'realm'
  | 'gather'
  | 'gather_item'
  | 'combat_win'
  | 'craft'
  | 'craft_recipe'
  | 'visit'
  | 'breakthrough'
  | 'npc_relation'
  | 'explore_loc'
  | 'boss_kill'
  | 'ruin_clear'
  | 'secret_realm_clear'
  | 'story_flag'
  | 'dialogue_choice'
  | 'sect_mission'
  | 'companion_care'
  | 'companion_bond'
  | 'world_event';

export interface QuestObjectiveDef {
  id: string;
  label: string;
  goalType: QuestGoalType;
  targetId?: string;
  targetCount: number;
  retroactive?: boolean;
}

export interface MainStoryChapterDef {
  chapter: number; // 1..15 (Stage 11.2)
  title: string;
  subtitle: string;
  eraId: StoryEraId;
  recommendedRealm: number;
  layerId?: StoryLayerId;
  continentFocus?: string;
  unlockRequirements?: string;
  summary: string;
  questIds: string[];
}

export interface QuestSystemStats {
  gatheredTotal: number;
  gatheredByItem: Record<string, number>;
  gatheredByLocation: Record<string, number>;
  craftedTotal: number;
  craftedByRecipe: Record<string, number>;
  craftedByProf: Record<string, number>;
  sectMissionsTotal: number;
  companionCareTotal: number;
  worldEventsJoined: number;
  breakthroughCount: number;
}

export interface QuestSystemState {
  trackedQuestId: string | null;
  dailyResetDay: number;
  dailyCompletedIdsToday: string[];
  dailyClaimedCountToday: number;
  dailyLimit: number;
  claimedTxIds: Record<string, string>;
  repeatableClaimHistory: Record<string, { lastClaimDay: number; count: number }>;
  pausedMainStory: boolean;
  stats: QuestSystemStats;
}

export interface QuestDef {
  id: string;
  title: string;
  type:
    | 'main'
    | 'side'
    | 'sect'
    | 'daily'
    | 'bounty'
    | 'gathering'
    | 'crafting'
    | 'breakthrough'
    | 'explore'
    | 'companion'
    | 'world_event'
    | 'boss'
    | 'ruin'
    | 'secret_realm'
    | 'npc'
    | 'faction'
    | 'hidden'
    | 'origin'
    | 'fate';
  category?: QuestCategoryId;
  difficulty?: QuestDifficulty;
  description: string;
  goalType: QuestGoalType;
  targetId?: string;
  targetCount: number;
  chainId?: string;
  chainStep?: number;
  prevQuestId?: string;
  nextQuestId?: string;
  minRealm?: number;
  maxRealm?: number;
  minRealmStage?: number;
  mainChapter?: number;
  requiredLocationId?: string;
  requiredStoryFlags?: string[];
  requirePlayerSect?: boolean;
  requiredCompanion?: boolean;
  requiredWorldEventId?: string;
  hidden?: boolean;
  repeatable?: boolean;
  dailyReset?: boolean;
  retroactive?: boolean;
  canPause?: boolean;
  objectives?: QuestObjectiveDef[];
  investmentCostNote?: string;
  choicesHint?: string;
  // Stage 7 optional narrative quest fields
  giverNpcId?: string;
  fallbackNpcId?: string;
  fallbackLocationId?: string;
  factionId?: string;
  originId?: string;
  fateId?: string;
  layerId?: StoryLayerId;
  deadlineDays?: number;
  missable?: boolean;
  relatedQuestIds?: string[];
  dialogueId?: string;
  rewards: {
    spiritStones?: number;
    exp?: number;
    sectContrib?: number;
    reputation?: number;
    items?: { itemId: string; qty: number }[];
  };
}

export interface QuestState {
  questId: string;
  progress: number;
  status: 'locked' | 'active' | 'completed' | 'claimed' | 'failed' | 'missed';
  // Stage 7 optional tracking fields
  acceptedDay?: number;
  deadlineDay?: number;
  outcomeNote?: string;
  fallbackUsed?: boolean;
  chosenBranchId?: string;
  // Quest System Rework optional fields (schema v5 compatible)
  unlockedDay?: number;
  completedDay?: number;
  claimedDay?: number;
  claimTxId?: string;
  baselineCounter?: number;
  objectiveProgress?: Record<string, number>;
  quarantinedReason?: string;
}

export interface RandomEventChoice {
  id: string;
  label: string;
  hint: string;
  minRealm?: number;
  costStones?: number;
  costItemId?: string;
}

export interface RandomEventDef {
  id: string;
  title: string;
  category:
    | 'dong_phu'
    | 'tu_si'
    | 'dau_gia'
    | 'yeu_thu'
    | 'linh_duoc'
    | 'bi_canh'
    | 'dai_chien'
    | 'thien_tai'
    | 'di_tich'
    | 'thuong_doi'
    | 'dao_tac'
    | 'truyen_thua'
    | 'linh_mach'
    | 'nhan_qua';
  description: string;
  locationTypes?: LocationDef['type'][];
  locationIds?: string[];
  minRealm?: number;
  cooldownDays?: number;
  oneTime?: boolean;
  spawnChance?: number;
  choices: RandomEventChoice[];
}

export interface ActiveEventModal {
  eventId: string;
  title: string;
  category: string;
  description: string;
  choices: RandomEventChoice[];
  auctionItem?: { itemId: string; price: number };
}

export interface CombatLogEntry {
  turn: number;
  actor: 'player' | 'enemy' | 'companion' | 'system';
  text: string;
  kind?: 'damage' | 'heal' | 'buff' | 'debuff' | 'crit' | 'system';
}

export interface CombatEnemyUnit {
  uid: string;
  enemyId?: string;
  name: string;
  element: ElementType;
  elements: ElementType[];
  realmIndex: number;
  stage: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  physAtk: number;
  magAtk: number;
  physDef: number;
  magDef: number;
  spd: number;
  accPct: number;
  evaPct: number;
  critPct: number;
  critResPct: number;
  statusResPct: number;
  resMap: Partial<Record<ElementType, number>>;
  immunities: ElementType[];
  aiStyle: EnemyAiStyle;
  skills: SkillDef[];
  cooldowns: Record<string, number>;
  statuses: StatusEffect[];
  defeated: boolean;
  isBoss?: boolean;
  isSummonedAdd?: boolean;
  counterStance?: boolean;
}

export interface BossPhaseDef {
  phase: 1 | 2 | 3;
  hpThresholdPct: number;
  label: string;
  atkMult: number;
  defMult: number;
  spdBonus: number;
  buff?: StatusEffect;
  summonAdd?: {
    name: string;
    element: ElementType;
    hpRatio: number;
    atkRatio: number;
    defRatio: number;
  };
}

export interface CombatDerivedStats {
  base: {
    physAtk: number;
    magAtk: number;
    physDef: number;
    magDef: number;
    spd: number;
  };
  flatBonus: {
    physAtk: number;
    magAtk: number;
    physDef: number;
    magDef: number;
    spd: number;
  };
  pctBonus: {
    atkPct: number;
    defPct: number;
  };
  physAtk: number;
  magAtk: number;
  physDef: number;
  magDef: number;
  spd: number;
  accPct: number;
  evaPct: number;
  critPct: number;
  critDmgPct: number;
  critResPct: number;
  armorPenPct: number;
  magPenPct: number;
  statusResPct: number;
  lifestealPct: number;
  hpRegen: number;
  mpRegen: number;
  elementDmgPct: number;
  elementResPct: number;
  skillDmgPct: number;
  beastDmgPct: number;
  tribulationResistPct: number;
}

export interface ElementRelationResult {
  mult: number;
  relation: 'khac' | 'bi_khac' | 'sinh' | 'trung_lap' | 'mien_nhiem';
  resAppliedPct: number;
  label: string;
}

export interface DefenseResolutionResult {
  hit: boolean;
  dodged: boolean;
  crit: boolean;
  shieldBroken: boolean;
  shieldAbsorbed: number;
  elementResult: ElementRelationResult;
  finalDamage: number;
  lifestealHeal: number;
  counterDamage: number;
  statusBlocked: boolean;
  notes: string[];
}

export interface CombatState {
  enemyId?: string;
  npcId?: string;
  enemyName: string;
  enemyTitle: string;
  enemyRealmIndex: number;
  enemyStage: number;
  enemyElement: ElementType;
  enemyHp: number;
  enemyMaxHp: number;
  enemyMp: number;
  enemyMaxMp: number;
  enemyAtk: number;
  enemyDef: number;
  enemySpd: number;
  enemyAi: EnemyDef['aiStyle'];
  enemySkills: SkillDef[];
  enemyIntent: string;
  enemyStatuses: StatusEffect[];
  playerStatuses: StatusEffect[];
  turn: number;
  isPlayerTurn: boolean;
  isTribulation?: boolean;
  tribulationWave?: number;
  tribulationTotalWaves?: number;
  isSpar?: boolean;
  finished: boolean;
  finalized?: boolean;
  result?: 'win' | 'lose' | 'flee' | 'surrender';
  summaryText?: string;
  rewardSpiritStones?: number;
  rewardExp?: number;
  rewardItems?: { itemId: string; qty: number }[];
  fleeBonus: number;
  hitSeq: number;
  logs: CombatLogEntry[];
  lastHit?: {
    target: 'player' | 'enemy' | string;
    amount: number;
    text: string;
    key: number;
    element?: ElementType;
    isCrit?: boolean;
    isCombo?: boolean;
    attacker?: 'player' | 'enemy' | 'companion';
    relation?: ElementRelationResult['relation'];
  };
  enemyWeaknessRevealed?: boolean;
  spiritSenseAdvantage?: number; // -10..15 bounded edge
  lastSetShieldTurn?: number;
  lastSetLifestealTurn?: number;
  // Phase 5B companion combat extensions (optional for full v5 backward compatibility)
  companions?: CombatBeastUnit[];
  turnOrder?: string[]; // ['player', beastUid..., 'enemy', enemyAddUid...]
  turnIndex?: number;
  activeTurnActor?: string; // 'player' | 'enemy' | beastUid | enemyUnitUid
  companionControlMode?: 'manual' | 'auto';
  autoBattle?: boolean;
  maxSummons?: number;
  summonedIdsThisBattle?: string[];
  defeatedCompanionIds?: string[];
  comboCooldown?: number;
  pendingEnemyTarget?: string; // 'player' | beastUid (prevents recall-dodging locked enemy attacks)
  // Phase 5C advanced combat extensions (optional for full v5 backward compatibility)
  enemyUnits?: CombatEnemyUnit[];
  selectedEnemyTargetId?: string;
  playerCooldowns?: Record<string, number>;
  enemyCooldowns?: Record<string, number>;
  enemyElements?: ElementType[];
  enemyPhysDef?: number;
  enemyMagDef?: number;
  enemyMagAtk?: number;
  enemyAccPct?: number;
  enemyEvaPct?: number;
  enemyCritPct?: number;
  enemyCritResPct?: number;
  enemyStatusResPct?: number;
  enemyResMap?: Partial<Record<ElementType, number>>;
  enemyImmunities?: ElementType[];
  enemyCounterStance?: boolean;
  playerCounterStance?: boolean;
  playerDefending?: boolean;
  isBossFight?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossPhaseLabel?: string;
  bossMaxSummons?: number;
  bossSummonedCount?: number;
  lastHitCrit?: boolean;
  lastElementRelation?: ElementRelationResult['relation'];
  lastElementMult?: number;
}

export interface LogEntry {
  id: string;
  day: number;
  category:
    | 'tu_luyen'
    | 'chien_dau'
    | 'the_gioi'
    | 'nhan_mach'
    | 'che_tao'
    | 'tong_mon'
    | 'su_kien'
    | 'nhan_qua'
    | 'linh_thu'
    | 'dau_gia'
    | 'chien_tranh'
    | 'dong_phu'
    | 'bi_canh'
    | 'thien_kiep'
    | 'tam_ma';
  text: string;
}

export interface KarmaEntry {
  day: number;
  delta: number;
  reason: string;
  factionId?: string;
}

export interface FactionState {
  id: string;
  name: string;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  leaderName: string;
  level: number; // 1..5
  reputation: number;
  resources: number; // linh thạch / tài nguyên tích trữ
  manpower: number; // số đệ tử / lực lượng
  power: number; // chỉ số tổng hợp chiến lực
  territories: string[]; // danh sách locationId kiểm soát
  diplomacy: Record<string, 'ally' | 'neutral' | 'hostile'>;
  description: string;
  isPlayerFaction?: boolean;
  // Phase 8B autonomous faction lifecycle fields
  destroyed?: boolean;
  destroyedDay?: number;
  destroyedReason?: string;
  destroyedByFactionId?: string;
  peaceCooldownUntilDay?: number;
  upkeepCarry?: number;
  // Stage 11.5 Leadership, Succession & Clan Integration (optional, schema v5 compatible)
  leaderNpcId?: string;
  heirNpcId?: string;
  elderNpcIds?: string[];
  linkedClanIds?: string[];
  successionStability?: number; // 0..100
  internalTension?: number; // 0..100
  leadershipHistory?: FactionSuccessionRecord[];
  lastSuccessionDay?: number;
}

export interface FactionWarState {
  id: string;
  attackerId: string;
  defenderId: string;
  cause: string;
  targetLocationId: string;
  status: 'preparing' | 'active' | 'truce' | 'ended';
  startDay: number;
  endDay?: number;
  warScore: number; // >0 lợi thế attacker, <0 lợi thế defender, phạm vi -100..100
  attackerCasualties: number;
  defenderCasualties: number;
  winnerId?: string;
  summary?: string;
  lastMediateDay?: number;
  scoreCarry?: number;
  casualtyCarry?: number;
}

export interface AuctionBidRecord {
  day: number;
  bidderName: string;
  bidderType: 'player' | 'npc' | 'faction';
  lotId: string;
  amount: number;
}

export interface AuctionLot {
  id: string;
  itemId: string;
  qty: number;
  startPrice: number;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  highestBidderType: 'player' | 'npc' | 'faction' | null;
  sold: boolean;
  sellerName: string;
  escrowedStones?: number;
}

export interface AuctionState {
  id: string;
  round: number;
  locationId: string;
  status: 'open' | 'ended' | 'settled';
  startDay: number;
  endDay: number;
  lots: AuctionLot[];
  bidHistory: AuctionBidRecord[];
  settled?: boolean;
}

export interface ActiveFormation {
  itemId: string;
  name: string;
  qiBonus: number;
  breakthroughBonus: number;
  daysLeft: number;
}

// =========================================================================
// PHASE 4 TYPES: CAVE ABODE, HERB GARDEN, SECLUSION, REALMS, RUINS, CRAFTING, TRIBULATION
// =========================================================================

export type CaveBuildingId =
  | 'tu_linh_tran'
  | 'tinh_that'
  | 'dan_phong'
  | 'khi_phong'
  | 'duoc_vien'
  | 'linh_thu_vien'
  | 'tang_kinh_cac'
  | 'ho_phu_dai_tran'
  | 'linh_tuyen'
  | 'kho_tang';

export interface CaveBuildingDef {
  id: CaveBuildingId;
  name: string;
  description: string;
  maxLevel: number;
  baseCostStones: number;
  baseMaterials: { itemId: string; qty: number }[];
  baseBuildDays: number;
  minRealm: number;
  effectPerLevel: string;
}

export interface CaveBuildingState {
  id: CaveBuildingId;
  level: number;
  targetLevel: number;
  upgradingDaysLeft: number;
}

export interface HerbGardenPlot {
  plotIndex: number;
  seedItemId: string | null;
  plantedDay: number;
  growthDays: number;
  requiredDays: number;
  wateredDay: number | null;
  fertilized: boolean;
  hasPest: boolean;
  mutated: boolean;
  qualityScore: number; // 0..100
  ready: boolean;
}

export interface CaveTemplateDef {
  id: string;
  name: string;
  locationId: string;
  grade: number; // 1..5
  minRealm: number;
  buyCostStones: number;
  rentCostPerMonth: number;
  maintenancePerMonth: number;
  baseQiBonus: number;
  baseSafety: number;
  baseSpiritVein: number;
  baseCapacity: number;
  description: string;
}

export interface CaveAbodeState {
  status: 'none' | 'rented' | 'owned';
  templateId: string | null;
  name: string;
  locationId: string;
  grade: number;
  qiDensityBonus: number;
  safety: number; // 0..100
  spiritVeinLevel: number; // 1..5
  capacity: number;
  maintenanceCostPerMonth: number;
  rentCostPerMonth: number;
  lastUpkeepDay: number;
  arrearsDays: number;
  buildings: Record<CaveBuildingId, CaveBuildingState>;
  gardenPlots: HerbGardenPlot[];
  underAttack?: {
    attackerName: string;
    power: number;
    day: number;
  } | null;
}

export type SeclusionMode =
  | 'ngan_han'
  | 'dai_han'
  | 'on_dinh_can_co'
  | 'dot_pha'
  | 'linh_ngo';

export type SeclusionStatus =
  | 'idle'
  | 'thuan_loi'
  | 'bao_hoa'
  | 'can_co_bat_on'
  | 'tau_hoa'
  | 'ngo_dao'
  | 'binh_canh'
  | 'dot_pha_thanh_cong'
  | 'gian_doan';

export interface SeclusionState {
  active: boolean;
  mode: SeclusionMode;
  plannedDays: number;
  elapsedDays: number;
  spendStonesPerDay: number;
  carryExp: number;
  carryComprehension?: number;
  totalExpGained: number;
  comprehensionGained: number;
  lastStatus: SeclusionStatus;
  summary: string;
  interruptedReason: string | null;
}

export type ItemQuality = 'ha_pham' | 'trung_pham' | 'thuong_pham' | 'cuc_pham' | 'hoan_my';

export type ForgedEquipTier = 'pham_khi' | 'linh_khi' | 'phap_bao' | 'co_bao';

export interface ForgedAffix {
  id: string;
  name: string;
  description: string;
  tribulationResistPct?: number;
  critPct?: number;
  qiBonusPct?: number;
  armorPenPct?: number;
}

export interface ForgedEquipmentInstance {
  uid: string;
  baseItemId: string;
  name: string;
  slot: EquipSlot;
  tier: ForgedEquipTier;
  quality: ItemQuality;
  rarity: Rarity;
  statBonus: Partial<CoreStats>;
  affixes: ForgedAffix[];
  flaw?: string | null;
  durability: number;
  maxDurability: number;
  createdDay: number;
  provenance?: ItemProvenanceEntry;
}

export type FormationTypeId =
  | 'tu_linh'
  | 'phong_ngu'
  | 'sat_phat'
  | 'me_tung'
  | 'khon_tran'
  | 'an_nac'
  | 'ho_son'
  | 'truyen_tong';

export type FormationScope = 'dong_phu' | 'ho_than' | 'chien_dau';

export interface DeployedFormation {
  uid: string;
  typeId: FormationTypeId;
  name: string;
  scope: FormationScope;
  grade: number; // 1..4
  power: number;
  daysLeft: number;
  maxDays: number;
  maintenanceStones: number;
  qiBonus: number;
  breakthroughBonus: number;
  combatAtkPct: number;
  combatDefPct: number;
  tribulationResistPct: number;
  stealthPct: number;
  travelSpeedPct: number;
  caveSafetyBonus: number;
}

export interface SecretRealmDef {
  id: string;
  name: string;
  locationId: string;
  minRealm: number;
  dangerTier: number;
  maxFloors: number;
  entryFeeStones: number;
  openDurationDays: number;
  cooldownDays: number;
  description: string;
  bossEnemyId: string;
  enemyPool: string[];
  rareRewards: { id: string; itemId: string; qty: number; label: string }[];
  // Stage 12 optional metadata (backward-compatible)
  realmCategory?: Stage12RealmCategory;
  gradeTier?: CanonicalGradeTier;
  spawnMode?: Stage12SpawnMode;
  nonCombatFocus?: boolean;
  hiddenUntilDiscovered?: boolean;
  regionHintText?: string;
  discoveryClueId?: string;
  eventTriggerKinds?: WorldEventKind[];
  guardingFactionId?: string;
  entryConditions?: Stage12RealmEntryConditions;
  hazard?: Stage12EnvironmentalHazard;
}

export interface SecretRealmEncounter {
  id: string;
  kind: 'hazard' | 'opportunity' | 'npc' | 'boss';
  title: string;
  description: string;
  npcId?: string;
  enemyId?: string;
  opportunityRewardId?: string;
  // Stage 12 rich tactical exploration & deduction fields
  trapCategory?: Stage12TrapCategory;
  hazardKind?: Stage12HazardKind;
  opportunityKind?: Stage12OpportunityKind;
  inheritanceId?: string;
  inheritanceStep?: number;
  puzzleHint?: string;
  hazardWarning?: string;
  factionId?: string;
  choices: {
    id: string;
    label: string;
    hint: string;
    approach?: 'sense' | 'deduce' | 'element' | 'technique' | 'item' | 'force' | 'retreat' | 'accept' | 'decline' | 'cooperate' | 'compete' | 'rescue' | 'loot';
    reqSense?: number;
    reqComprehension?: number;
    reqElement?: ElementType;
    reqItemId?: string;
    reqClueId?: string;
    costDays?: number;
  }[];
}

export interface SecretRealmRunState {
  realmId: string;
  sessionNumber: number;
  floor: number;
  maxFloors: number;
  stamina: number; // 0..100
  dangerLevel: number; // 0..100
  stepsOnFloor: number;
  claimedOpportunityIds: string[];
  encounteredNpcIds: string[];
  activeEncounter: SecretRealmEncounter | null;
  pendingCombatEnemyId?: string | null;
  pendingNpcCombatId?: string | null;
  lootStones: number;
  lootExp: number;
  lootItems: { itemId: string; qty: number }[];
  finished: boolean;
  outcome?: 'retreated' | 'cleared' | 'failed';
  // Stage 12 inside-realm tracking
  resolvedChallengeIds?: string[];
  encounteredHazardCount?: number;
  activeHazardWarning?: string | null;
  daysSpentInside?: number;
  nonCombatProgress?: number;
  lastSummaryNote?: string;
}

export interface SecretRealmWorldEntry {
  realmId: string;
  openDaysLeft: number;
  cooldownDaysLeft: number;
  sessionCount: number;
  enteredInCurrentSession: boolean;
  npcCompetitorIds: string[];
  // Stage 12 dynamic world realm state
  discoveredByPlayer?: boolean;
  spawnReason?: string;
  occupiedFactionId?: string | null;
  factionTollStones?: number;
  npcClaimedOppIds?: string[];
  npcMissingIds?: string[];
  npcInjuredIds?: string[];
}

export interface RuinPuzzleDef {
  id: string;
  prompt: string;
  statCheck: 'spiritSense' | 'comprehension' | 'rootBone' | 'luck';
  reqStat: number;
  altItemId?: string;
  solveDesc: string;
  failDamagePct: number;
}

export interface RuinDef {
  id: string;
  name: string;
  archetype:
    | 'co_tong'
    | 'dai_nang'
    | 'chien_truong'
    | 'dan_khi'
    | 'tran_phap'
    | 'yeu_toc'
    | 'tien_gioi';
  locationId: string;
  minRealm: number;
  dangerTier: number;
  description: string;
  clueRequired?: string;
  puzzle: RuinPuzzleDef;
  guardianEnemyId: string;
  inheritanceId: string;
  inheritanceTitle: string;
  inheritanceMinRealm: number;
  inheritanceMinSense: number;
  inheritanceMinKarma?: number;
  inheritanceMaxKarma?: number;
  rewards: {
    exp: number;
    spiritStones: number;
    items: { itemId: string; qty: number }[];
    teachTechniqueId?: string;
    unlockClueId?: string;
    statBonus?: Partial<CoreStats>;
  };
}

export interface RuinProgressState {
  solvedRuinIds: string[];
  defeatedGuardianRuinIds: string[];
  claimedInheritanceIds: string[];
  discoveredClues: string[];
  explorationCounts: Record<string, number>;
}

export interface HeartDemonState {
  id: string;
  title: string;
  source: 'dot_pha' | 'be_quan' | 'nghiep_luc' | 'dan_doc';
  description: string;
  severity: number; // 1..3
  choices: {
    id: string;
    label: string;
    hint: string;
    mode: 'spiritSense' | 'mindset' | 'karma' | 'embrace';
  }[];
}

export interface PlayerState {
  name: string;
  gender: Gender;
  age: number;
  lifespan: number;
  originId: string;
  spiritRootId: string;
  talentId: string;
  physiqueId: string;
  personalityId: string;
  realmIndex: number; // 0..8
  stage: number; // 1..9
  exp: number;
  bottleneck: boolean;
  breakthroughBonus: number; // temporary bonus from pills (synced with pendingBreakthroughPill)
  pendingBreakthroughPill?: {
    itemId: string;
    name: string;
    bonusPct: number;
    usedAtDay: number;
  } | null;
  injuryLevel: number; // 0 = khỏe, 1 = nhẹ, 2 = nặng, 3 = nguy kịch
  spiritStones: number;
  reputation: number;
  karma: number;
  stats: CoreStats;
  activeTechniqueId: string;
  knownTechniqueIds: string[];
  equipped: Partial<Record<EquipSlot, string>>;
  inventory: InventoryItem[];
  beasts: OwnedBeast[];
  activeFormation: ActiveFormation | null;
  professionExp: {
    luyen_dan: number;
    luyen_khi: number;
    tran_phap: number;
    phu_luc: number;
  };
  sectId: string | null;
  sectRank: number; // 0..4
  sectContrib: number;
  factionName: string | null;
  factionLevel: number;
  factionReputation: number;
  disciples: Disciple[];
  wins: number;
  kills: number;
  breakthroughSuccesses: number;
  breakthroughFails: number;
  alchemyCount: number;
  visitedLocations: string[];
  karmaHistory?: KarmaEntry[];
  factionRelations?: Record<string, number>; // -100..100 player standing with each living faction
  discipleLogs?: { day: number; text: string }[];

  // Phase 4 fields
  foundationStability?: number; // 0..100 Căn cơ
  mindset?: number; // 0..100 Đạo tâm / Tâm cảnh
  pillToxin?: number; // 0..100 Đan độc
  weakenedDays?: number; // Số ngày suy yếu sau thiên kiếp / bế quan hỏng
  lastHeartDemonDay?: number;
  activeHeartDemon?: HeartDemonState | null;
  cave?: CaveAbodeState;
  seclusion?: SeclusionState;
  ownedFurnaceId?: string | null;
  pillQualityMap?: Record<string, Partial<Record<ItemQuality, number>>>;
  forgedEquipments?: ForgedEquipmentInstance[];
  equippedForged?: Partial<Record<EquipSlot, string>>;
  deployedFormations?: DeployedFormation[];
  secretRealmRun?: SecretRealmRunState | null;
  ruinProgress?: RuinProgressState;

  // Phase 5A fields (schema v5)
  equipmentStates?: Record<string, EquipmentInstanceState>;
  secondaryTechniqueIds?: string[];
  activeSecretArtId?: string | null;
  techniqueMastery?: Record<string, number>;
  activePillBuffs?: ActivePillBuff[];
  pillCooldowns?: Record<string, number>;

  // Phase 5D world expansion tracking fields (schema v5)
  exploredLocationIds?: string[];
  defeatedBossIds?: string[];
  bossLastKillDay?: Record<string, number>;
  completedEventIds?: string[];
  eventCooldowns?: Record<string, number>;
  locationEventLastDay?: Record<string, number>;
  locationExploreLastDay?: Record<string, number>;
  nodeHarvestCounts?: Record<string, number>;
  lastTravelEventDay?: number;
  clearedSecretRealmIds?: string[];
  itemProvenance?: Record<string, ItemProvenanceEntry[]>;
  // Stage 9 optional multi-hop auto-travel journey state (schema v5 compatible)
  activeJourney?: ActiveJourneyState | null;
  // Stage 7 optional complete story & narrative fields (schema v5 compatible)
  narrative?: PlayerNarrativeState;
  // Expansion optional fields (schema v5 compatible)
  autoEquipStrongest?: boolean;
  enlightenment?: number;
  enlightenmentSources?: Record<string, number>;
  breakthroughHistory?: BreakthroughHistoryEntry[];
  activeActivity?: ActiveActivityState | null;
  // Cultivation System Overhaul optional fields (schema v5 compatible)
  foundationPath?: FoundationPathId | null;
  foundationChosenAt?: number | null;
  pendingFoundationChoice?: boolean;
  rootAptitude?: RootAptitudeProfile;
  spiritRoots?: SpiritRootDetail;
  talentGenerationSeed?: number;
  talentRarityTier?: Rarity;
  talentModificationHistory?: TalentModificationRecord[];
  talentModCooldownUntilDay?: number;
  talentModUsageCounts?: Record<string, number>;
  meridianStability?: number;
  soulStability?: number;
  qiPurity?: number;
  daoFortunes?: DaoFortuneEntry[];
  pendingDaoFortuneOffer?: DaoFortuneChoiceOffer | null;
  tribulationHistory?: TribulationHistoryEntry[];
  defianceState?: DefianceState;
  breakthroughAttemptsAtStage?: Record<string, number>;
  // Stage 11 optional fields (schema v5 compatible)
  questGenState?: QuestGenState;
  synthesisHistory?: SynthesisHistoryEntry[];
  innRumors?: InnRumorEntry[];
  innCooldowns?: Record<string, number>;
  roamingBossFirstKills?: string[];
  // Quest System Rework optional state (schema v5 compatible)
  questSystemState?: QuestSystemState;
  // System Reforge optional fields (schema v5 compatible)
  overRealmPillSlowdownDays?: number;
  overRealmPillSlowdownPct?: number;
  legacyEquippedNotices?: LegacyEquippedNotice[];
  combatAutoOverRealmPill?: boolean;
  // Stage 11.2 Trường Sinh Lộ & Story tracking (optional, schema v5 compatible)
  baseLifespan?: number;
  lifespanBonus?: number;
  lifespanLost?: number;
  continuousSeclusionDays?: number;
  lastCultivationExitDay?: number;
  storyChoices?: Record<string, string>;
  // Stage 11.3 Sect membership, penalties & history (optional, schema v5 compatible)
  sectJoinedDay?: number | null;
  betrayedSects?: string[];
  bannedFromSects?: string[];
  sectBanUntilDay?: Record<string, number>;
  sectResourceDebt?: number;
  sectWantedBounty?: number;
  // WCBR 1.0 optional idempotent sect onboarding reward tracking (schema v5 compatible)
  sectStarterRewardedIds?: string[];
  sectLeaveHistory?: Array<{
    sectId: string;
    sectName: string;
    day: number;
    reason: 'leave' | 'expel';
    rank: number;
    penaltySummary: string;
  }>;
  // Stage 11.4 Extended Reforge: technique comprehension & fusion history (schema v5 compatible)
  techniqueComprehension?: Record<string, TechniqueComprehensionEntry>;
  completedFusionIds?: string[];
  // Stage 12 Exploration, Secret Realms, Clues & Inheritances (optional, schema v5 compatible)
  explorationState?: PlayerExplorationState;
}

// =========================================================================
// CULTIVATION SYSTEM OVERHAUL TYPES (SCHEMA V5 BACKWARD-COMPATIBLE)
// =========================================================================

export type FoundationPathId = 'nhan' | 'dia' | 'thien';

export type SubStagePhase = 'Sơ kỳ' | 'Trung kỳ' | 'Hậu kỳ' | 'Đỉnh phong';

export type SpiritRootQualityId = 'phe' | 'tap' | 'ha' | 'trung' | 'thuong' | 'cuc' | 'tien';

export type TalentModificationKind =
  | 'improve_root_aptitude'
  | 'improve_spirit_root_quality'
  | 'mutate_spirit_root'
  | 'add_spirit_root'
  | 'fuse_spirit_root'
  | 'modify_physique'
  | 'awaken_physique'
  | 'improve_harmony'
  | 'repair_foundation';

export type DaoFortuneRarity = 'Phàm' | 'Linh' | 'Bảo' | 'Đạo' | 'Tiên';

export interface ElementRootEntry {
  element: ElementType;
  quality: SpiritRootQualityId;
  purityPct: number; // 0..100
  mutated?: boolean;
}

export interface SpiritRootDetail {
  spiritRootId: string;
  entries: ElementRootEntry[];
  harmonyPct: number; // 0..100 độ tương hợp giữa các linh căn
  overallQuality: SpiritRootQualityId;
  cultivationMult: number;
  breakthroughBonus: number;
  isMutated: boolean;
}

export interface RootAptitudeProfile {
  score: number; // 1..100 căn cơ
  tierLabel: string;
  purityPct: number; // 0..100
  cultivationPotentialPct: number; // 0..100
  stabilityBonus: number;
}

export interface TalentModificationItemMeta {
  kind: TalentModificationKind;
  targetLabel: string;
  successRatePct: number; // base success rate 1..100
  maxUses: number;
  cooldownDays: number;
  minRealm: number;
  worldSources: string[];
  effectDesc: string;
  sideEffectDesc: string;
  sideEffectStabilityLoss?: number;
  sideEffectMeridianLoss?: number;
  sideEffectSoulLoss?: number;
  sideEffectLifespanLoss?: number;
  sideEffectToxin?: number;
  sideEffectInjury?: number;
  aptitudeGain?: number;
  qualitySteps?: number;
  harmonyGain?: number;
  repairAmount?: number;
  addElement?: ElementType;
  mutateToElement?: ElementType;
  targetPhysiqueId?: string;
}

export interface TechniqueTalentModEffect {
  kind: TalentModificationKind;
  targetLabel: string;
  reqRealm: number;
  reqMindset: number;
  reqComprehension: number;
  requiredDays: number;
  stoneCost: number;
  cooldownDays: number;
  successRatePct: number;
  note: string;
  sideEffectNote: string;
  aptitudeGain?: number;
  qualitySteps?: number;
  harmonyGain?: number;
  purityGain?: number;
  targetPhysiqueId?: string;
}

export interface TalentModificationRecord {
  day: number;
  sourceLabel: string;
  kind: TalentModificationKind;
  success: boolean;
  beforeSummary: string;
  afterSummary: string;
  statDeltas: string[];
  cultivationImpact: string;
  combatImpact: string;
  sideEffect: string;
}

export interface DaoFortuneEffects {
  cultivationPct?: number;
  breakthroughPct?: number;
  atkPct?: number;
  defPct?: number;
  hpPct?: number;
  critPct?: number;
  lifestealPct?: number;
  tribulationResistPct?: number;
  gatherBonusPct?: number;
  luckBonus?: number;
  enlightenmentPct?: number;
  pillEffPct?: number;
  failLossReductionPct?: number;
}

export interface DaoFortuneDef {
  id: string;
  name: string;
  rarity: DaoFortuneRarity;
  description: string;
  gameplayNote: string;
  effects: DaoFortuneEffects;
}

export interface DaoFortuneEntry {
  fortuneId: string;
  milestoneRealmIndex: 3 | 6 | 8;
  chosenDay: number;
}

export interface DaoFortuneChoiceOffer {
  milestoneRealmIndex: 3 | 6 | 8;
  seed: number;
  offeredIds: string[];
}

export interface TribulationHistoryEntry {
  day: number;
  targetRealmIndex: number;
  wavesTotal: number;
  wavesCleared: number;
  resistPct: number;
  success: boolean;
  usedDefiance: boolean;
  note: string;
}

export interface DefianceState {
  usedCount: number;
  daoScars: number;
  totalLifespanLost: number;
  lastUsedDay: number;
  activeInCurrentCombat?: boolean;
}

export interface BreakthroughHistoryEntry {
  day: number;
  realmIndex: number;
  stage: number;
  isMajor: boolean;
  chance: number;
  success: boolean;
  powerDelta?: number;
  note: string;
}

export type ActiveActivityKind = 'gather' | 'explore' | 'hunt' | 'secret_realm';

export interface ActiveActivityState {
  id: string;
  kind: ActiveActivityKind;
  label: string;
  locationId: string;
  targetId?: string;
  startDay: number;
  endDay: number;
  durationDays: number;
  seed: number;
  status: 'in_progress' | 'completed' | 'cancelled';
  rewardClaimed?: boolean;
  spentStones?: number;
  notes?: string;
}

export interface ItemAcquiredPopupEntry {
  uid: string;
  itemId: string;
  qty: number;
  source?: ItemAcquisitionSource;
  day: number;
  autoEquippedSlot?: EquipSlot;
  autoEquippedReplacedItemId?: string | null;
  autoEquippedScoreDelta?: number;
}

// =========================================================================
// STAGE 7 TYPES: STORY BIBLE, ORIGIN, FATE, DIALOGUE, RELATIONSHIPS, ENDINGS
// =========================================================================

export type StoryEraId =
  | 'hong_mong'
  | 'thai_co'
  | 'thuong_co'
  | 'dai_kiep'
  | 'tan_co'
  | 'hien_dai';

export type StoryLayerId =
  | 'tan_tich'
  | 'di_bien'
  | 'thuong_co'
  | 'nghich_thien'
  | 'thien_dien'
  | 'ngoai_kiep'
  | 'dai_dao';

export type StoryStance = 'undecided' | 'nghich_thien' | 'thu_thien' | 'cai_tao' | 'trung_lap';

export type NarrativeOriginId =
  | 'pham_nhan_cau_dao'
  | 'tong_mon_ngoai_mon'
  | 'tu_tien_gia_toc'
  | 'tan_tu_luu_lac'
  | 'ke_bi_truc_xuat'
  | 'nguoi_mang_bi_mat';

export type FateBoonId =
  | 'co_ngoc_tan_khuyet'
  | 'thien_dien_co_thu'
  | 'thong_u_linh_muc'
  | 'sinh_sinh_linh_chung'
  | 'tan_kiem_co_linh'
  | 'tinh_la_menh_ban'
  | 'khong_nhan_co_duyen';

export type RomanceStatus =
  | 'none'
  | 'acquainted'
  | 'courting'
  | 'bonded'
  | 'estranged'
  | 'broken'
  | 'rejected';

export interface NpcRelationshipDimensions {
  affection: number; // Hảo cảm: -100..100
  trust: number; // Tin tưởng: -100..100
  respect: number; // Tôn trọng: -100..100
  grudge: number; // Thù hận: 0..100
  favor: number; // Ân tình: -100..100
  interest: number; // Lợi ích: -100..100
  rivalry: number; // Đối địch: 0..100
  refusedUntilDay?: number;
  severed?: boolean;
  betrayalCount?: number;
  lastInteractionDay?: number;
  romanceStatus?: RomanceStatus;
  romanceSinceDay?: number;
  romanceEventsCompleted?: string[];
}

export interface StoryClueEntry {
  id: string;
  layerId: StoryLayerId;
  title: string;
  truthLevel: 'rumor' | 'suspected' | 'verified';
  summary: string;
  source: string;
  discoveredDay: number;
}

export interface DialogueCondition {
  minRealm?: number;
  maxRealm?: number;
  requiredItemId?: string;
  requiredOriginIds?: NarrativeOriginId[];
  requiredFateIds?: FateBoonId[];
  requiredFlags?: string[];
  forbiddenFlags?: string[];
  minRelation?: number;
  minTrust?: number;
  minRespect?: number;
  minKarma?: number;
  maxKarma?: number;
  requiredAliveNpcId?: string;
  requiredFactionAliveId?: string;
  requiredLayer?: StoryLayerId;
}

export interface DialogueOutcome {
  setFlags?: string[];
  clearFlags?: string[];
  unlockClueIds?: string[];
  unlockLayerIds?: StoryLayerId[];
  advanceQuestId?: string;
  completeQuestId?: string;
  failQuestId?: string;
  stanceShift?: StoryStance;
  karmaDelta?: number;
  karmaReason?: string;
  reputationDelta?: number;
  spiritStonesDelta?: number;
  expDelta?: number;
  mindsetDelta?: number;
  foundationDelta?: number;
  rewardItems?: { itemId: string; qty: number }[];
  costItems?: { itemId: string; qty: number }[];
  relationDeltas?: Partial<{
    affection: number;
    trust: number;
    respect: number;
    grudge: number;
    favor: number;
    interest: number;
    rivalry: number;
  }>;
  npcMemory?: string;
  factionRelationDeltas?: Record<string, number>;
  worldTensionDelta?: number;
  recordWorldEventTitle?: string;
  recordWorldEventSummary?: string;
  startRomance?: boolean;
  breakRomance?: boolean;
  betrayNpc?: boolean;
  unlockEndingId?: EndingId;
  triggerStoryEventLog?: string;
}

export interface DialogueChoiceDef {
  id: string;
  label: string;
  tone: 'thien' | 'ac' | 'trung_lap' | 'thuc_dung' | 'dac_biet';
  hint: string;
  condition?: DialogueCondition;
  nextNodeId?: string;
  outcome?: DialogueOutcome;
}

export interface DialogueNodeDef {
  id: string;
  speakerName?: string;
  text: string;
  choices: DialogueChoiceDef[];
}

export interface DialogueTreeDef {
  id: string;
  title: string;
  npcId?: string;
  locationId?: string;
  questId?: string;
  entryNodeId: string;
  condition?: DialogueCondition;
  oneTime?: boolean;
  nodes: Record<string, DialogueNodeDef>;
}

export type EndingId =
  | 'truong_sinh_van_dao'
  | 'tieu_dao_tu_tai'
  | 'chap_chuong_thien_ha'
  | 'ma_chu_duong_the'
  | 'nghich_thien_pha_dao'
  | 'tan_thien_lap_dao'
  | 'van_gioi_tich_diet'
  | 'vo_danh_van_co';

export interface NarrativeEndingDef {
  id: EndingId;
  title: string;
  subtitle: string;
  summary: string;
  epilogue: string;
  worldOutcome: string;
  tone: 'ascension' | 'freedom' | 'dominion' | 'dark' | 'defiance' | 'renewal' | 'tragedy' | 'hermit';
  conditionsText: string[];
  exclusionsText: string[];
}

export interface StoryWorldEventDef {
  id: string;
  title: string;
  summary: string;
  category: 'bi_canh' | 'dai_hoi' | 'ma_dao' | 'thu_trieu' | 'linh_mach' | 'di_tich' | 'dai_chien' | 'mat_tich' | 'diet_mon' | 'co_duyen';
  minDay: number;
  continentId?: string;
  locationId?: string;
  factionId?: string;
  targetNpcId?: string;
  layerId?: StoryLayerId;
  clueId?: string;
  tensionDelta?: number;
  qiModifier?: number;
  dangerDelta?: number;
  missableQuestId?: string;
  worldFlag?: string;
  repeatable?: boolean;
  cooldownDays?: number;
}

export interface UnlockedEndingRecord {
  endingId: EndingId;
  unlockedDay: number;
  reason: string;
}

export interface PlayerNarrativeState {
  narrativeOriginId: NarrativeOriginId;
  originLocked: boolean; // True once created; never re-rolled on save/load
  originSummary: string;
  originRollSeed?: number;
  fateId: FateBoonId;
  fateTier: number; // 1..3 evolution level of chosen fate boon (0 for none)
  fateCostPaid?: number;
  fateActive: boolean;
  storyFlags: string[];
  discoveredLayers: StoryLayerId[];
  discoveredClues: StoryClueEntry[];
  stance: StoryStance;
  arrayIntegrity: number; // 0..100 Thiên Diễn Đại Trận integrity tracked with world
  completedDialogueIds: string[];
  dialogueChoicesMade: Record<string, string>;
  npcRelationships: Record<string, NpcRelationshipDimensions>;
  partnerNpcId: string | null;
  storyWorldFlags: string[];
  unlockedEndings: UnlockedEndingRecord[];
  chosenEndingId?: EndingId | null;
  chosenEndingSummary?: string | null;
  storyJournal: { day: number; title: string; text: string; layerId?: StoryLayerId }[];
  factionArcStage: Record<string, number>;
}

export type TravelRouteMode = 'balanced' | 'fastest' | 'cheapest';

export interface TravelRouteLeg {
  fromId: string;
  toId: string;
  method: TravelMethod;
  edgeType?: 'road' | 'teleport';
  estimatedDays: number;
  stoneCost: number;
  mpCost: number;
  dangerLevel: number;
  requiresDonPhu: boolean;
  riskScore?: number;
  legNote?: string;
}

export interface TravelRoute {
  originId: string;
  destinationId: string;
  mode: TravelRouteMode;
  nodeIds: string[];
  legs: TravelRouteLeg[];
  totalDays: number;
  totalStoneCost: number;
  totalMpCost: number;
  totalDonPhu: number;
  maxDangerLevel: number;
  reachable: boolean;
  reason?: string;
  warnings?: string[];
  objectiveScore?: number;
}

export interface ActiveJourneyState {
  id: string;
  originId: string;
  destinationId: string;
  mode: TravelRouteMode;
  routeNodeIds: string[];
  legs: TravelRouteLeg[];
  currentLegIndex: number;
  status: 'idle' | 'in_progress' | 'paused' | 'completed' | 'stopped';
  stopReason?: string;
  startedDay: number;
  autoContinue?: boolean;
  expeditionSuppliesPrepared?: boolean;
}

export type WorldTimeSpeed = 0.25 | 0.5 | 1 | 2 | 4 | 8 | 12 | 18 | 24 | 36 | 48 | 60 | 72;

export type WorldTimePauseReason =
  | 'manual'
  | 'combat'
  | 'event'
  | 'heart_demon'
  | 'game_over'
  | null;

export interface WorldTimeState {
  running: boolean;
  speedMultiplier: WorldTimeSpeed;
  lastProcessedAt: number; // Unix timestamp in ms (0 before first run/anchor)
  fractionalDayProgress: number; // [0, 1)
  pausedReason?: WorldTimePauseReason;
  clockAnomalyWarning?: string | null;
}

export type WorldEventKind =
  | 'bien_dong_linh_khi'
  | 'bi_canh_mo'
  | 'bi_canh_dong'
  | 'di_tich_phat_hien'
  | 'chien_tranh_bung_no'
  | 'chien_tranh_ket_thuc'
  | 'npc_doat_co_duyen'
  | 'yeu_thu_chiem_dong'
  | 'the_luc_suy_tuyet'
  | 'cao_thu_van_lac'
  | 'npc_dot_pha'
  | 'the_luc_thang_cap'
  | 'player_cot_moc'
  | 'dau_gia_ket_thuc'
  | 'truyen_thua_doat'
  // Stage 11.5 Deep Living World event kinds
  | 'gia_toc_thanh_lap'
  | 'gia_toc_thua_ke'
  | 'gia_toc_chia_nhanh'
  | 'gia_toc_sat_nhap'
  | 'gia_toc_di_cu'
  | 'gia_toc_tuyet_tu'
  | 'gia_toc_phuc_hung'
  | 'npc_sinh_ha'
  | 'npc_ket_duyen'
  | 'npc_thu_de'
  | 'the_luc_ke_vi'
  | 'the_luc_noi_loan'
  | 'truyen_thua_tranh_chap';

export type WorldEventImportance = 'low' | 'normal' | 'major' | 'critical';

export interface WorldEventRecord {
  id: string;
  kind: WorldEventKind;
  title: string;
  summary: string;
  startDay: number;
  endDay?: number;
  locationId?: string;
  continentId?: string;
  status: 'active' | 'resolved' | 'expired';
  processed: boolean;
  affectedNpcIds?: string[];
  affectedFactionIds?: string[];
  outcome?: string;
  qiModifier?: number;
  dangerDelta?: number;
  importance?: WorldEventImportance;
  sourceInfo?: string;
  // Stage 11.5 Queryable World History & Fog-of-War fields
  affectedClanIds?: string[];
  cause?: string;
  stateDeltaSummary?: string;
  impactScore?: number; // 1..100
  playerKnown?: boolean; // undefined treated as true for legacy records
}

export interface WorldState {
  day: number; // starts at 1 (Năm 1, Tháng 1, Ngày 1)
  locationId: string;
  secretRealmOpenDays: number;
  secretRealmCooldown: number;
  sectWarActive: boolean;
  auctionDaysLeft: number;
  worldTension: number; // 0..100
  discoveredRuinBonus: boolean;
  factions?: Record<string, FactionState>;
  wars?: FactionWarState[];
  auction?: AuctionState | null;
  locationResources?: Record<string, number>; // 0..100 abundance of herbs/ores per location
  qiVolatility?: number; // 0.8..1.35 world qi tide multiplier
  worldEventsHistory?: { day: number; title: string; summary: string }[];
  lastWarDay?: number;
  auctionRound?: number;
  resourceGrowthCarry?: Record<string, number>;
  locationResourceCarry?: Record<string, number>;
  // Phase 4 fields
  secretRealms?: Record<string, SecretRealmWorldEntry>;
  worldImmortalRumors?: { day: number; text: string }[];
  // Phase 8A World Time System (optional for backward compatibility with existing saves)
  worldTime?: WorldTimeState;
  // Phase 8B Independent World Simulation fields (optional for backward compatibility)
  simRngState?: number;
  worldEvents?: WorldEventRecord[];
  processedEventIds?: string[];
  locationOccupiedUntilDay?: Record<string, number>;
  claimedWorldOpportunityIds?: string[];
  destroyedFactionIds?: string[];
  lastPlayerSectStipendDay?: number;
  playerSectMonthlyCarry?: number;
  // Stage 11 optional fields (schema v5 compatible)
  roamingBosses?: Record<string, RoamingBossState>;
  roamingBossSeed?: number;
  lastRoamingBossProcessedDay?: number;
  // Stage 11.2 optional teleport route overrides (schema v5 compatible)
  teleportRouteOverrides?: Record<string, { status: TeleportRouteStatus; reason?: string; updatedDay?: number }>;
  // Stage 11.5 Deep Living World optional state (schema v5 compatible)
  clans?: Record<string, ClanState>;
  inheritanceRecords?: InheritanceRecord[];
  successionRecords?: FactionSuccessionRecord[];
  nonSectFactions?: Record<string, NonSectFactionLiveState>;
  deepSimMeta?: DeepLivingWorldMeta;
  // Stage 12 Exploration & Dynamic Secret Realms world state (optional, schema v5 compatible)
  explorationWorld?: WorldExplorationState;
}

export interface GameSaveData {
  version: number;
  schemaVersion?: number;
  saveId: string;
  label: string;
  savedAt: string;
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  quests: QuestState[];
  logs: LogEntry[];
  gameOverReason: string | null;
  endingType: 'death' | 'lifespan' | 'ascension' | null;
  pendingCombatOutcome?: CombatState | null;
  // Stage 7 optional ending metadata (schema v5 compatible)
  endingId?: EndingId | null;
  endingSummary?: {
    title: string;
    subtitle: string;
    epilogue: string;
    worldOutcome: string;
    factionFateSummary: string[];
    npcFateSummary: string[];
  } | null;
}

export interface RealmDef {
  index: number;
  name: string;
  shortName: string;
  baseExpPerStage: number;
  lifespanGain: number;
  powerMultiplier: number;
  baseBreakthroughChance: number;
  hasTribulationOnBreak: boolean;
  tribulationWaves: number;
  statGrowth: {
    hp: number;
    mp: number;
    atk: number;
    def: number;
    spd: number;
    spiritSense: number;
  };
  description: string;
}

export interface SectBenefitsDetail {
  cultivationBonusPct: number;
  shopDiscountPct: number;
  monthlyStonesBase: number;
  monthlyContribBase: number;
  secretRealmAccess?: string;
  elderGuidanceNote: string;
  caveArrayBonusPct: number;
  rankPerks: string[];
}

export interface SectDef {
  id: string;
  name: string;
  locationId: string;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  description: string;
  ranks: string[];
  rankReqContrib: number[];
  joinMinRealm: number;
  perks: string;
  shopItems: { itemId: string; contribCost: number }[];
  // Stage 11.2 extended sect metadata (optional, schema v5 compatible)
  continentId?: string;
  regionId?: string;
  tier?: SectTier;
  archetype?: string;
  leaderName?: string;
  leaderRealm?: number;
  elders?: { name: string; role: string; realmIndex: number }[];
  discipleCount?: number;
  signatureTechniques?: string[];
  resources?: string[];
  industries?: string[];
  allies?: string[];
  rivals?: string[];
  developmentStatus?: 'hung_thinh' | 'on_dinh' | 'suy_yeu' | 'chien_tranh' | 'an_cu';
  questHooks?: string[];
  isNonSectFaction?: boolean;
  // Stage 11.3 rich dossier, location gating & comparison fields
  headquartersLocationId?: string;
  recruitmentLocationIds?: string[];
  controlledLocationIds?: string[];
  elderRealm?: number;
  eliteDiscipleRealm?: number;
  signatureSkills?: string[];
  aptitudeRequirement?: number;
  recommendedRoots?: string[];
  prerequisiteQuestIds?: string[];
  entryCost?: { spiritStones?: number; contrib?: number; note?: string };
  periodicCost?: { spiritStones?: number; duties?: string };
  rules?: string[];
  punishments?: string[];
  fameLevel?: string;
  dangerRating?: string;
  benefitsDetail?: SectBenefitsDetail;
  pros?: string[];
  cons?: string[];
  bestArchetype?: string;
  bestRootOrPhysique?: string;
  biggestBenefit?: string;
  biggestDrawback?: string;
  difficultyLabel?: 'Dễ' | 'Trung bình' | 'Khó' | 'Rất khó';
  // WCBR 1.0 optional disciple rank & treasury progression metadata
  rankReqRealms?: number[];
  rankReqAchievements?: string[];
  treasuryRankReq?: Record<number, number>;
  sectSetId?: string;
  starterManualId?: string;
}

// =========================================================================
// STAGE 11 TYPES: EQUIPMENT SETS, BREAKTHROUGH MATS, ROAMING BOSS, INN,
// QUEST PROGRESSION, SYNTHESIS & SALVAGE (SCHEMA V5 COMPATIBLE)
// =========================================================================

export type EquipmentSetTier = 'ha' | 'trung' | 'thuong';

export type EquipmentSetSourceType =
  | 'shop'
  | 'craft'
  | 'quest'
  | 'npc_trade'
  | 'monster'
  | 'auction'
  | 'ruin'
  | 'boss'
  | 'roaming_boss'
  | 'secret_realm'
  | 'story_boss';

export type EquipmentSetBonusKind =
  | 'stat_flat'
  | 'extended'
  | 'cultivation_pct'
  | 'breakthrough_pct'
  | 'boss_dmg_pct'
  | 'dmg_reduction_pct'
  | 'low_hp_shield'
  | 'crit_burst'
  | 'lifesteal_pulse'
  | 'tribulation_ward'
  | 'soul_guard'
  | 'first_turn_surge';

export interface EquipmentSetBonusMilestone {
  requiredPieces: 2 | 3 | 4 | 6 | 9 | 12;
  name: string;
  description: string;
  coreStats?: Partial<CoreStats>;
  extendedStats?: ExtendedStats;
  special?: {
    kind: EquipmentSetBonusKind;
    value: number;
    condition?: string;
    cooldownTurns?: number;
  };
}

export interface EquipmentSetDef {
  id: string;
  name: string;
  realmIndex: number; // 1..9 (Trúc Cơ → Đăng Tiên)
  tier: EquipmentSetTier;
  tierLabel: string; // 'Hạ cấp' | 'Trung cấp' | 'Thượng cấp'
  element: ElementType;
  archetype: string;
  lore: string;
  primarySources: string[];
  allowedSourceTypes: EquipmentSetSourceType[];
  pieceIds: string[]; // Always length 12, matching EQUIP_SLOT_ORDER
  milestones: EquipmentSetBonusMilestone[];
}

export type BreakthroughMaterialCategory =
  | 'linh_vat_ngu_hanh'
  | 'linh_thao_hiem'
  | 'yeu_thu_tinh_hoa'
  | 'boss_linh_hon'
  | 'khoang_thach_hiem'
  | 'than_hon_hu_khong'
  | 'dan_tran_phu_lieu'
  | 'tien_nguyen';

export interface BreakthroughRequirementBundle {
  targetRealmIndex: number; // 1..9 (break into this realm)
  spiritStones: number;
  materials: { itemId: string; qty: number; optionalAltItemIds?: string[] }[];
  note: string;
}

export interface RoamingBossDef {
  id: string;
  enemyId: string;
  name: string;
  title: string;
  realmIndex: number; // 1..9
  element: ElementType;
  description: string;
  validLocationIds: string[];
  stayMaxDays: number; // Always <= 30
  respawnMinDays: number;
  respawnMaxDays: number;
  guaranteedBreakthroughMatId: string;
  bonusBreakthroughMatIds: string[];
  exclusiveFoundationTreasureId?: string;
  upperSetId: string;
  upperSetDropChance: number; // 0..1
  fragmentItemId?: string;
  specialMechanic: string;
  phaseThresholds: number[];
  resistances: Partial<Record<ElementType, number>>;
}

export interface RoamingBossState {
  bossId: string;
  currentLocationId: string;
  arrivedDay: number;
  departDay: number; // arrivedDay + <= 30
  alive: boolean;
  respawnDay: number;
  inCombat?: boolean;
  defeatedCount: number;
  lastDefeatedDay?: number;
  cycleIndex: number;
}

export type InnServiceTier = 'full' | 'limited';

export type InnRumorTier = 'free' | 'low' | 'mid' | 'high' | 'quest';

export interface InnNpcDef {
  id: string;
  name: string;
  role: string;
  greeting: string;
  unlockQuestId?: string;
  rumorHint: string;
}

export interface InnDef {
  id: string;
  name: string;
  locationId: string;
  serviceTier: InnServiceTier;
  description: string;
  restCostPerDay: number;
  restHpPct: number;
  restMpPct: number;
  shopItemIds: string[];
  npcs: InnNpcDef[];
}

export interface InnRumorEntry {
  id: string;
  innId: string;
  locationId: string;
  tier: InnRumorTier;
  title: string;
  content: string;
  costStones: number;
  recordedDay: number;
  expiresDay: number;
  linkedBossId?: string;
  linkedLocationId?: string;
  linkedQuestId?: string;
  verified?: boolean;
}

export type QuestProgressionCategory =
  | 'survival'
  | 'onboarding'
  | 'gather'
  | 'combat'
  | 'social'
  | 'cultivation'
  | 'main'
  | 'side'
  | 'faction'
  | 'npc'
  | 'boss_hunt'
  | 'exploration'
  | 'opportunity'
  | 'timed'
  | 'hidden';

export interface QuestGenState {
  lastGeneratedDay: number;
  generatedQuestIds: string[];
  completedCountsByTemplate: Record<string, number>;
  cooldownUntilByTemplate: Record<string, number>;
  seed: number;
}

export type SynthesisCategory = 'technique' | 'equipment' | 'formation' | 'talisman' | 'material';

export interface SynthesisRecipeDef {
  id: string;
  name: string;
  category: SynthesisCategory;
  profession: 'luyen_dan' | 'luyen_khi' | 'tran_phap' | 'phu_luc';
  minRealm: number;
  stoneCost: number;
  daysCost: number;
  expGain: number;
  inputs: { itemId: string; qty: number }[];
  outputItemId: string;
  outputQty: number;
  baseSuccessPct: number;
  description: string;
  note?: string;
  tags?: string[];
  isSetCraft?: boolean;
  setTier?: EquipmentSetTier;
}

export interface SynthesisHistoryEntry {
  id: string;
  recipeId: string;
  recipeName: string;
  day: number;
  success: boolean;
  outputItemId: string;
  outputQty: number;
  note: string;
}

// =========================================================================
// STAGE 12 – EXPLORATION, SECRET REALMS, OPPORTUNITIES & INHERITANCES TYPES
// =========================================================================

export type CanonicalGradeTier =
  | 'pham'
  | 'hoang'
  | 'huyen'
  | 'dia'
  | 'thien'
  | 'thanh'
  | 'than'
  | 'tien';

export type Stage12RealmCategory =
  | 'tu_nhien'
  | 'co_tu'
  | 'di_tich_tong_mon'
  | 'dong_phu_truyen_thua'
  | 'hiem_dia'
  | 'dieu_kien_dac_biet'
  | 'gioi_han_thoi_gian'
  | 'su_kien_the_gioi';

export type Stage12SpawnMode = 'fixed' | 'timed' | 'event';

export type Stage12HazardKind =
  | 'linh_khi_hon_loan'
  | 'doc_khi'
  | 'han_khi'
  | 'hoa_vuc'
  | 'loi_vuc'
  | 'me_vu'
  | 'khong_gian_bat_on'
  | 'tran_phap_suy_yeu'
  | 'linh_hon_xam_thuc';

export type Stage12TrapCategory =
  | 'co_quan_co_hoc'
  | 'cam_che_phong_thu'
  | 'tran_phap_me_cung'
  | 'cam_che_linh_hon'
  | 'cam_che_ngu_hanh'
  | 'cam_che_cong_phap'
  | 'cam_che_vat_pham';

export type Stage12SecretKind =
  | 'dau_vet_linh_khi'
  | 'di_tich_chon_vui'
  | 'loi_di_bi_mat'
  | 'cam_che'
  | 'co_quan'
  | 'tan_tich_chien_truong'
  | 'mo_co'
  | 'dong_phu'
  | 'kho_bau'
  | 'manh_moi_truyen_thua'
  | 'tai_nguyen_hiem';

export type Stage12InheritancePath =
  | 'kiem_tu'
  | 'dan_tu'
  | 'tran_phap'
  | 'luyen_khi'
  | 'linh_hon'
  | 'the_tu'
  | 'ngu_hanh'
  | 'dac_biet';

export type Stage12OpportunityKind =
  | 'ngo_dao'
  | 'cong_phap'
  | 'truyen_nhan'
  | 'di_vat'
  | 'dong_phu'
  | 'manh_moi'
  | 'chi_diem'
  | 'tai_nguyen'
  | 'van_menh';

export interface Stage12RealmEntryConditions {
  minRealm?: number;
  maxRealm?: number;
  requiredClueIds?: string[];
  requiredItemId?: string;
  consumeKeyItem?: boolean;
  requiredElements?: ElementType[];
  requiredTechniqueCategories?: string[];
  minSpiritSense?: number;
  minComprehension?: number;
  minReputation?: number;
  minFactionRelation?: { factionId: string; minScore: number };
  celestialCondition?: 'linh_trieu_tang' | 'chi_ton_kiem_y' | 'none';
}

export interface Stage12EnvironmentalHazard {
  kind: Stage12HazardKind;
  label: string;
  warningText: string;
  recommendedCounter: string;
  counterElement?: ElementType;
  counterItemId?: string;
  severity: 1 | 2 | 3;
  hpLossPct: number;
  mpLossPct: number;
  stabilityDelta?: number;
  mindsetDelta?: number;
  toxinDelta?: number;
}

export interface Stage12ClueDef {
  id: string;
  title: string;
  detail: string;
  targetType: 'realm' | 'ruin' | 'inheritance' | 'secret_node';
  targetId: string;
  regionId?: string;
  locationId?: string;
  hintNote: string;
  gradeTier: CanonicalGradeTier;
}

export interface Stage12LocationSecretNodeDef {
  id: string;
  locationId: string;
  kind: Stage12SecretKind;
  title: string;
  layer: 1 | 2 | 3; // 1 = surface trace, 2 = deeper seal, 3 = hidden sanctuary
  minInspectCount: number;
  minSpiritSense?: number;
  requiredElement?: ElementType;
  requiredClueId?: string;
  requiredItemId?: string;
  requiredRealm?: number;
  trapCategory?: Stage12TrapCategory;
  hazardKind?: Stage12HazardKind;
  puzzleHint: string;
  clueRewardId?: string;
  unlockRealmId?: string;
  rewardStones?: number;
  rewardExp?: number;
  rewardItemId?: string;
  rewardItemQty?: number;
  revisitHint: string;
}

export interface Stage12TrapChallengeDef {
  id: string;
  category: Stage12TrapCategory;
  title: string;
  description: string;
  puzzleHint: string;
  minSense: number;
  minComprehension: number;
  favoredElements: ElementType[];
  favoredItemId?: string;
  requiredClueId?: string;
  failDamagePct: number;
  dangerLevel: number;
}

export interface Stage12OpportunityDef {
  id: string;
  kind: Stage12OpportunityKind;
  title: string;
  description: string;
  gradeTier: CanonicalGradeTier;
  minRealm: number;
  maxRealm?: number;
  locationId?: string;
  realmId?: string;
  requiredClueId?: string;
  minSpiritSense?: number;
  minComprehension?: number;
  minLuck?: number;
  requiredElements?: ElementType[];
  rewardExp: number;
  rewardStones: number;
  rewardItems?: { itemId: string; qty: number }[];
  teachTechniqueId?: string;
  enlightenmentGain?: number;
  mindsetDelta?: number;
  karmaDelta?: number;
  reputationDelta?: number;
  unlockClueId?: string;
  consequenceNote: string;
}

export interface Stage12InheritanceDef {
  id: string;
  path: Stage12InheritancePath;
  title: string;
  ancientMasterName: string;
  gradeTier: CanonicalGradeTier;
  minRealm: number;
  realmId?: string;
  ruinId?: string;
  locationId: string;
  clueId: string;
  minSpiritSense: number;
  minComprehension: number;
  favoredElements: ElementType[];
  stepsSummary: [string, string, string, string, string];
  meaningPrompt: string;
  acceptRewards: {
    exp: number;
    spiritStones: number;
    teachTechniqueId?: string;
    items?: { itemId: string; qty: number }[];
    statBonus?: Partial<CoreStats>;
    enlightenment?: number;
    reputation?: number;
  };
  declineRewards: {
    mindsetGain: number;
    reputationGain: number;
    karmaGain: number;
    unlockClueId?: string;
    note: string;
  };
}

export interface CollectedClueRecord {
  id: string;
  title: string;
  detail: string;
  targetType: 'realm' | 'ruin' | 'inheritance' | 'secret_node';
  targetId: string;
  regionId?: string;
  locationId?: string;
  sourceLabel: string;
  discoveredDay: number;
}

export interface LocationExplorationProgress {
  inspectCount: number;
  revealedNodeIds: string[];
  clearedNodeIds: string[];
  lastInspectedDay: number;
  revisitHints: string[];
}

export interface InheritanceChainProgress {
  inheritanceId: string;
  currentStep: 1 | 2 | 3 | 4 | 5;
  clueFound: boolean;
  siteFound: boolean;
  trialPassed: boolean;
  meaningUnderstood: boolean;
  outcome: 'in_progress' | 'accepted' | 'declined';
  resolvedDay?: number;
}

export interface ExplorationChoiceRecord {
  id: string;
  day: number;
  title: string;
  choiceLabel: string;
  outcomeSummary: string;
  locationId?: string;
  realmId?: string;
}

export interface ExplorationJournalEntry {
  id: string;
  day: number;
  kind: 'clue' | 'secret' | 'realm' | 'opportunity' | 'inheritance' | 'choice' | 'hazard';
  title: string;
  summary: string;
  locationId?: string;
  realmId?: string;
}

export interface PlayerExplorationState {
  discoveredRealmIds: string[];
  discoveredRuinIds: string[];
  suspectedRegionHints: Record<string, string[]>;
  collectedClues: Record<string, CollectedClueRecord>;
  locationSecrets: Record<string, LocationExplorationProgress>;
  triggeredOpportunityIds: string[];
  claimedOpportunityIds: string[];
  inheritanceChains: Record<string, InheritanceChainProgress>;
  majorChoices: ExplorationChoiceRecord[];
  journalEntries: ExplorationJournalEntry[];
  processedEventIds: string[];
}

export interface NpcRealmActivityRecord {
  npcId: string;
  realmId: string;
  day: number;
  status: 'exploring' | 'claimed' | 'injured' | 'missing' | 'dead';
  summary: string;
  claimedOpportunityId?: string;
}

export interface WorldExplorationState {
  npcRealmEvents: Record<string, NpcRealmActivityRecord>;
  factionRealmContests: Record<
    string,
    {
      factionId: string;
      rivalFactionId?: string;
      status: 'occupying' | 'clashing' | 'truce';
      untilDay: number;
      tollStones: number;
      note: string;
    }
  >;
  activeRealmAnomalies: Record<
    string,
    {
      realmId: string;
      hazardKind: Stage12HazardKind;
      severity: number;
      expiresDay: number;
    }
  >;
}


