// ============================================================================
// HIGH-DETAIL XIANXIA SPRITE SHEET REGISTRY (106 Canonical Sprites)
// Organized and tagged by CHỦNG TỘC (race) -> LOÀI (species) -> GIỚI TÍNH (gender)
// Extracted with clean alpha transparency into /public/assets/sprites/<id>/
// ============================================================================

import type { EntityGender, EntityRace, EntitySpecies } from '../types/game';
import {
  ENTITY_TAXONOMY,
  RACE_LABELS,
  SPECIES_LABELS,
  compareTaxonomy,
  sortByTaxonomy,
} from './entityTaxonomy';

export type SheetSpriteId =
  // ── NHÂN TỘC (nhan_toc) ────────────────────────────────────────────────────
  // Kiếm tu (kiem_tu)
  | 'cultivator_male'
  | 'cultivator_female'
  | 'immortal_sword'
  | 'npc_ice_sword'
  // Tiên nữ / Chiến thần
  | 'immortal_lotus'
  | 'immortal_war_god'
  // Các hệ phái nhân tộc khác
  | 'npc_daoist'
  | 'npc_poison_alchemist'
  | 'npc_thunder_mage'
  | 'npc_monk'
  | 'npc_assassin'
  // Sơn tặc / Đạo phỉ
  | 'bandit_chief'
  | 'bandit_mace'
  | 'bandit_dual_blade'
  | 'bandit_dart'
  | 'bandit_torch'
  | 'bandit_poison_girl'
  // ── YÊU THÚ / LINH THÚ (yeu_thu) ───────────────────────────────────────────
  | 'sprite_fox'
  | 'immortal_fox'
  | 'sprite_wolf'
  | 'sprite_hound'
  | 'sprite_tiger'
  | 'beast_gold_tiger'
  | 'boss_shadow_tiger'
  | 'boss_blood_tiger'
  | 'beast_snow_leopard'
  | 'beast_thunder_leopard'
  | 'sprite_ape'
  | 'beast_ice_ape'
  | 'beast_iron_bear'
  | 'beast_stone_bear'
  | 'beast_ice_bear'
  | 'boss_polar_bear'
  | 'demon_bull'
  | 'beast_lava_boar'
  | 'beast_rhino'
  | 'boss_mammoth'
  | 'sprite_qilin'
  | 'boss_ice_qilin'
  | 'beast_nine_tail_qilin'
  | 'sprite_bird'
  | 'boss_blood_bird'
  | 'bird_golden_hawk'
  | 'bird_ice_hawk'
  | 'bird_shadow_hawk'
  | 'bird_fire_swallow'
  | 'beast_roc'
  | 'beast_devourer'
  | 'beast_turtle_stone'
  | 'beast_turtle_ancient'
  | 'beast_turtle_iron'
  // ── LONG TỘC / XÀ GIAO (long_toc) ──────────────────────────────────────────
  | 'sprite_snake'
  | 'snake_jade'
  | 'snake_fire'
  | 'snake_ice'
  | 'snake_thunder'
  | 'snake_gold'
  | 'snake_hydra'
  | 'beast_water_dragon'
  | 'boss_fire_drake'
  | 'sea_dragon'
  // ── THỦY TỘC (thuy_toc) ────────────────────────────────────────────────────
  | 'beast_croc'
  | 'sea_crab'
  | 'sea_seahorse'
  | 'sea_jelly'
  | 'sea_shark'
  | 'sea_octopus'
  | 'sea_eel'
  | 'sea_turtle'
  | 'npc_mermaid_chief'
  // ── ĐỘC TRÙNG / CÔN TRÙNG (doc_trung) ──────────────────────────────────────
  | 'sprite_scorpion'
  | 'boss_scorpion'
  | 'sprite_spider'
  | 'beast_venom_spider'
  | 'insect_wasp'
  | 'insect_moth'
  // ── THỰC VẬT YÊU (thuc_vat) ────────────────────────────────────────────────
  | 'treant_ancient'
  | 'treant_flame_tree'
  | 'treant_blood_willow'
  | 'demon_flower'
  | 'treant_peach_spirit'
  | 'plant_seaweed'
  // ── MA TỘC / THI QUỶ (ma_toc) ──────────────────────────────────────────────
  | 'sprite_demon'
  | 'immortal_thunder_lord'
  | 'boss_demon_witch'
  | 'sprite_yaksha'
  | 'demon_lich'
  | 'immortal_bone_demon'
  | 'demon_bat'
  | 'demon_sand'
  | 'demon_ice_giant'
  // ── HỒN THỂ (hon_the) ──────────────────────────────────────────────────────
  | 'ruin_judge'
  | 'soul_sword_sovereign'
  | 'soul_sword_emperor'
  | 'soul_sword_remnant'
  | 'soul_flame_emperor'
  | 'soul_fairy_phantom'
  | 'soul_snow_spirit'
  // ── KHÔI LỖI / CƠ QUAN (khoi_loi) ──────────────────────────────────────────
  | 'sprite_golem'
  | 'ruin_wood_golem'
  | 'ruin_guardian'
  | 'ruin_bagua_spirit'
  | 'ruin_altar_beast'
  | 'ruin_clock_snake'
  // ── TIÊN LINH / THIÊN ĐẠO (tien_linh) ──────────────────────────────────────
  | 'ruin_thunder_spirit'
  | 'sprite_tribulation';

export interface SheetSpriteMeta {
  id: SheetSpriteId;
  label: string;
  race: EntityRace;
  species: EntitySpecies;
  gender: EntityGender;
  /** Natural horizontal orientation of the extracted PNG artwork */
  faces: 'left' | 'right';
  idle: string;
  skill?: string;
  hit?: string;
  dead?: string;
}

const spriteEntry = (
  id: SheetSpriteId,
  label: string,
  race: EntityRace,
  species: EntitySpecies,
  gender: EntityGender,
  faces: 'left' | 'right' = 'right'
): SheetSpriteMeta => ({
  id,
  label,
  race,
  species,
  gender,
  faces,
  idle: `/assets/sprites/${id}/idle.png`,
  hit: `/assets/sprites/${id}/hit.png`,
});

export const SHEET_SPRITE_REGISTRY: Record<SheetSpriteId, SheetSpriteMeta> = {
  // ── NHÂN TỘC (17 sprites) ──────────────────────────────────────────────────
  cultivator_male: {
    id: 'cultivator_male',
    label: 'Kiếm Tu Nam',
    race: 'nhan_toc',
    species: 'kiem_tu',
    gender: 'Nam',
    faces: 'right',
    idle: '/assets/sprites/cultivator_male/idle.png',
    skill: '/assets/sprites/cultivator_male/skill.png',
    hit: '/assets/sprites/cultivator_male/hit.png',
  },
  cultivator_female: {
    id: 'cultivator_female',
    label: 'Thanh Loan Kiếm Nữ',
    race: 'nhan_toc',
    species: 'kiem_tu',
    gender: 'Nữ',
    faces: 'right',
    idle: '/assets/sprites/cultivator_female/idle.png',
    skill: '/assets/sprites/cultivator_female/skill.png',
    hit: '/assets/sprites/cultivator_female/hit.png',
    dead: '/assets/sprites/cultivator_female/dead.png',
  },
  immortal_sword: spriteEntry('immortal_sword', 'Thanh Long Kiếm Tiên', 'nhan_toc', 'kiem_tu', 'Nam'),
  npc_ice_sword: spriteEntry('npc_ice_sword', 'Băng Tuyết Kiếm Cơ', 'nhan_toc', 'kiem_tu', 'Nữ', 'left'),
  immortal_lotus: spriteEntry('immortal_lotus', 'Hỏa Liên Tiên Tử', 'nhan_toc', 'tien_nu', 'Nữ'),
  immortal_war_god: spriteEntry('immortal_war_god', 'Kim Giáp Chiến Thần', 'nhan_toc', 'chien_than', 'Nam'),
  npc_daoist: spriteEntry('npc_daoist', 'Bát Quái Đạo Trưởng', 'nhan_toc', 'dao_si', 'Nam'),
  npc_poison_alchemist: spriteEntry('npc_poison_alchemist', 'Độc Cốc Dược Vương', 'nhan_toc', 'dan_su', 'Nam'),
  npc_thunder_mage: spriteEntry('npc_thunder_mage', 'Lôi Vân Pháp Sư', 'nhan_toc', 'phap_su', 'Nam'),
  npc_monk: spriteEntry('npc_monk', 'Phật Môn Kim Cương', 'nhan_toc', 'tang_nhan', 'Nam'),
  npc_assassin: spriteEntry('npc_assassin', 'Huyết Ảnh Thích Khách', 'nhan_toc', 'thich_khach', 'Nam'),
  bandit_chief: spriteEntry('bandit_chief', 'Hắc Hổ Đầu Lĩnh', 'nhan_toc', 'son_tac', 'Nam'),
  bandit_mace: spriteEntry('bandit_mace', 'Độc Nhãn Trại Chủ', 'nhan_toc', 'son_tac', 'Nam'),
  bandit_dual_blade: spriteEntry('bandit_dual_blade', 'Huyết Đao Thổ Phỉ', 'nhan_toc', 'son_tac', 'Nam'),
  bandit_dart: spriteEntry('bandit_dart', 'Phi Đao Tặc Thủ', 'nhan_toc', 'son_tac', 'Nam'),
  bandit_torch: spriteEntry('bandit_torch', 'Lôi Hỏa Bang Chúng', 'nhan_toc', 'son_tac', 'Nam'),
  bandit_poison_girl: spriteEntry('bandit_poison_girl', 'Độc Dược Trại Cô', 'nhan_toc', 'son_tac', 'Nữ'),

  // ── YÊU THÚ / LINH THÚ (34 sprites) ────────────────────────────────────────
  sprite_fox: {
    id: 'sprite_fox',
    label: 'Cửu Vĩ Linh Hồ',
    race: 'yeu_thu',
    species: 'ho_ly',
    gender: 'Vô tính',
    faces: 'left',
    idle: '/assets/sprites/sprite_fox/idle.png',
    skill: '/assets/sprites/sprite_fox/skill.png',
    hit: '/assets/sprites/sprite_fox/hit.png',
  },
  immortal_fox: spriteEntry('immortal_fox', 'Cửu Vĩ Yêu Hồ', 'yeu_thu', 'ho_ly', 'Vô tính'),
  sprite_wolf: {
    id: 'sprite_wolf',
    label: 'U Minh Huyết Lang',
    race: 'yeu_thu',
    species: 'lang',
    gender: 'Vô tính',
    faces: 'left',
    idle: '/assets/sprites/sprite_wolf/idle.png',
    skill: '/assets/sprites/sprite_wolf/skill.png',
    hit: '/assets/sprites/sprite_wolf/hit.png',
  },
  sprite_hound: spriteEntry('sprite_hound', 'Song Đầu Ma Khuyển', 'yeu_thu', 'khuyen', 'Vô tính'),
  sprite_tiger: spriteEntry('sprite_tiger', 'Lôi Văn Yêu Hổ', 'yeu_thu', 'ho', 'Vô tính'),
  beast_gold_tiger: spriteEntry('beast_gold_tiger', 'Kim Giáp Thần Hổ', 'yeu_thu', 'ho', 'Vô tính'),
  boss_shadow_tiger: spriteEntry('boss_shadow_tiger', 'U Minh Dạ Hổ', 'yeu_thu', 'ho', 'Vô tính'),
  boss_blood_tiger: spriteEntry('boss_blood_tiger', 'Huyết Giáp Ma Hổ', 'yeu_thu', 'ho', 'Vô tính'),
  beast_snow_leopard: spriteEntry('beast_snow_leopard', 'Báo Tuyết / Sa Mạc Báo', 'yeu_thu', 'bao', 'Vô tính'),
  beast_thunder_leopard: spriteEntry('beast_thunder_leopard', 'Lôi Huyết Ma Báo', 'yeu_thu', 'bao', 'Vô tính'),
  sprite_ape: spriteEntry('sprite_ape', 'Huyết Nhãn Ma Viên', 'yeu_thu', 'vien', 'Vô tính'),
  beast_ice_ape: spriteEntry('beast_ice_ape', 'Băng Sương Cự Viên', 'yeu_thu', 'vien', 'Vô tính'),
  beast_iron_bear: spriteEntry('beast_iron_bear', 'Thiết Giáp Cự Hùng', 'yeu_thu', 'hung', 'Vô tính'),
  beast_stone_bear: spriteEntry('beast_stone_bear', 'Thạch Khôi Hùng', 'yeu_thu', 'hung', 'Vô tính'),
  beast_ice_bear: spriteEntry('beast_ice_bear', 'Băng Nguyên Cự Hùng', 'yeu_thu', 'hung', 'Vô tính'),
  boss_polar_bear: spriteEntry('boss_polar_bear', 'Bắc Minh Hùng Vương', 'yeu_thu', 'hung', 'Vô tính'),
  demon_bull: spriteEntry('demon_bull', 'Lôi Đình Ngưu Ma', 'yeu_thu', 'nguu', 'Vô tính'),
  beast_lava_boar: spriteEntry('beast_lava_boar', 'Lợn Rừng Dung Nham', 'yeu_thu', 'tru', 'Vô tính'),
  beast_rhino: spriteEntry('beast_rhino', 'Xích Ma Độc Giác Thú', 'yeu_thu', 'te_giac', 'Vô tính'),
  boss_mammoth: spriteEntry('boss_mammoth', 'Lôi Đình Cuồng Tượng', 'yeu_thu', 'tuong', 'Vô tính'),
  sprite_qilin: spriteEntry('sprite_qilin', 'Hỏa Diễm Kỳ Lân', 'yeu_thu', 'ky_lan', 'Vô tính'),
  boss_ice_qilin: spriteEntry('boss_ice_qilin', 'Băng Tinh Kỳ Lân', 'yeu_thu', 'ky_lan', 'Vô tính'),
  beast_nine_tail_qilin: spriteEntry('beast_nine_tail_qilin', 'Cửu Vĩ Yêu Kỳ', 'yeu_thu', 'ky_lan', 'Vô tính'),
  sprite_bird: spriteEntry('sprite_bird', 'U Linh Cốt Điểu', 'yeu_thu', 'ung_dieu', 'Vô tính'),
  boss_blood_bird: spriteEntry('boss_blood_bird', 'Huyết Sát Ma Điểu', 'yeu_thu', 'ung_dieu', 'Vô tính'),
  bird_golden_hawk: spriteEntry('bird_golden_hawk', 'Thanh Kim Ưng', 'yeu_thu', 'ung_dieu', 'Vô tính'),
  bird_ice_hawk: spriteEntry('bird_ice_hawk', 'Tuyết Điêu', 'yeu_thu', 'ung_dieu', 'Vô tính'),
  bird_shadow_hawk: spriteEntry('bird_shadow_hawk', 'Hải Ô Điêu', 'yeu_thu', 'ung_dieu', 'Vô tính'),
  bird_fire_swallow: spriteEntry('bird_fire_swallow', 'Hỏa Yến', 'yeu_thu', 'yen', 'Vô tính'),
  beast_roc: spriteEntry('beast_roc', 'Cửu Thiên Kim Bằng', 'yeu_thu', 'bang_phuong', 'Vô tính'),
  beast_devourer: spriteEntry('beast_devourer', 'Thôn Thiên Cự Thú', 'yeu_thu', 'cu_thu', 'Vô tính'),
  beast_turtle_stone: spriteEntry('beast_turtle_stone', 'Huyền Vũ Thạch Quy', 'yeu_thu', 'quy', 'Vô tính'),
  beast_turtle_ancient: spriteEntry('beast_turtle_ancient', 'Thái Cổ Huyền Vũ', 'yeu_thu', 'quy', 'Vô tính'),
  beast_turtle_iron: spriteEntry('beast_turtle_iron', 'Thiết Giáp Quy', 'yeu_thu', 'quy', 'Vô tính'),

  // ── LONG TỘC / XÀ GIAO (10 sprites) ────────────────────────────────────────
  sprite_snake: spriteEntry('sprite_snake', 'Cửu Đầu Độc Mãng', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_jade: spriteEntry('snake_jade', 'Bích Lân Độc Mãng', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_fire: spriteEntry('snake_fire', 'Xích Hỏa Viêm Xà', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_ice: spriteEntry('snake_ice', 'Huyền Băng Hàn Mãng', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_thunder: spriteEntry('snake_thunder', 'Tử Lôi Phi Xà', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_gold: spriteEntry('snake_gold', 'Kim Giáp Đằng Xà', 'long_toc', 'xa_mang', 'Vô tính'),
  snake_hydra: spriteEntry('snake_hydra', 'Cửu Đầu Ác Giao', 'long_toc', 'giao_long', 'Vô tính'),
  beast_water_dragon: spriteEntry('beast_water_dragon', 'Hắc Thủy Giao Long', 'long_toc', 'giao_long', 'Vô tính'),
  boss_fire_drake: spriteEntry('boss_fire_drake', 'Xích Diễm Ma Giao', 'long_toc', 'giao_long', 'Vô tính'),
  sea_dragon: spriteEntry('sea_dragon', 'U Minh Hải Long', 'long_toc', 'hai_long', 'Vô tính'),

  // ── THỦY TỘC (9 sprites) ───────────────────────────────────────────────────
  beast_croc: spriteEntry('beast_croc', 'Thôn Thiên Cự Ngạc', 'thuy_toc', 'ngac', 'Vô tính'),
  sea_crab: spriteEntry('sea_crab', 'Huyết Giáp Cự Giải', 'thuy_toc', 'cua', 'Vô tính'),
  sea_seahorse: spriteEntry('sea_seahorse', 'Băng Tinh Hải Mã', 'thuy_toc', 'hai_ma', 'Vô tính'),
  sea_jelly: spriteEntry('sea_jelly', 'Thâm Hải Ma Sứa', 'thuy_toc', 'sua', 'Vô tính'),
  sea_shark: spriteEntry('sea_shark', 'Tây Hải Sa Ma', 'thuy_toc', 'ca_map', 'Vô tính'),
  sea_octopus: spriteEntry('sea_octopus', 'Thần Độc Cự Chương', 'thuy_toc', 'bach_tuoc', 'Vô tính'),
  sea_eel: spriteEntry('sea_eel', 'Lôi Mãn Hải Ngư', 'thuy_toc', 'ca_ngu', 'Vô tính'),
  sea_turtle: spriteEntry('sea_turtle', 'Thâm Hải Huyền Quy', 'thuy_toc', 'quy', 'Vô tính'),
  npc_mermaid_chief: spriteEntry('npc_mermaid_chief', 'Giao Nhi Tộc Trưởng', 'thuy_toc', 'giao_nhan', 'Nữ'),

  // ── ĐỘC TRÙNG / CÔN TRÙNG (6 sprites) ──────────────────────────────────────
  sprite_scorpion: spriteEntry('sprite_scorpion', 'Độc Ma Độc Hạt', 'doc_trung', 'bo_cap', 'Vô tính'),
  boss_scorpion: spriteEntry('boss_scorpion', 'Cửu Vĩ Ma Hạt', 'doc_trung', 'bo_cap', 'Vô tính'),
  sprite_spider: spriteEntry('sprite_spider', 'Huyết Ma Chu', 'doc_trung', 'nhen', 'Vô tính'),
  beast_venom_spider: spriteEntry('beast_venom_spider', 'U Minh Độc Tri Chu', 'doc_trung', 'nhen', 'Vô tính'),
  insect_wasp: spriteEntry('insect_wasp', 'Hoàng Kim Độc Phong', 'doc_trung', 'ong', 'Vô tính'),
  insect_moth: spriteEntry('insect_moth', 'Hàn Phong Băng Nga', 'doc_trung', 'buom', 'Vô tính'),

  // ── THỰC VẬT YÊU (6 sprites) ───────────────────────────────────────────────
  treant_ancient: spriteEntry('treant_ancient', 'Cổ Thụ Yêu Vương', 'thuc_vat', 'thu_yeu', 'Vô tính'),
  treant_flame_tree: spriteEntry('treant_flame_tree', 'Lôi Hỏa Thụ Yêu', 'thuc_vat', 'thu_yeu', 'Vô tính'),
  treant_blood_willow: spriteEntry('treant_blood_willow', 'Huyết Ma Liễu Yêu', 'thuc_vat', 'lieu_yeu', 'Vô tính'),
  demon_flower: spriteEntry('demon_flower', 'Độc Hoa Thụ Yêu', 'thuc_vat', 'hoa_yeu', 'Vô tính'),
  treant_peach_spirit: spriteEntry('treant_peach_spirit', 'Linh Đào Thụ Yêu', 'thuc_vat', 'dao_yeu', 'Nữ'),
  plant_seaweed: spriteEntry('plant_seaweed', 'Bích Hải Tảo Yêu', 'thuc_vat', 'tao_yeu', 'Vô tính'),

  // ── MA TỘC / THI QUỶ (9 sprites) ───────────────────────────────────────────
  sprite_demon: {
    id: 'sprite_demon',
    label: 'Huyết Sát Ma Tôn',
    race: 'ma_toc',
    species: 'ma_ton',
    gender: 'Nam',
    faces: 'right',
    idle: '/assets/sprites/sprite_demon/idle.png',
    skill: '/assets/sprites/sprite_demon/skill.png',
    hit: '/assets/sprites/sprite_demon/hit.png',
  },
  immortal_thunder_lord: spriteEntry('immortal_thunder_lord', 'Lôi Đình Ma Vương', 'ma_toc', 'ma_ton', 'Nam'),
  boss_demon_witch: spriteEntry('boss_demon_witch', 'Hàn Cốc Ma Cô', 'ma_toc', 'ma_co', 'Nữ'),
  sprite_yaksha: spriteEntry('sprite_yaksha', 'Phi Thiên Dạ Xoa', 'ma_toc', 'da_xoa', 'Nam'),
  demon_lich: spriteEntry('demon_lich', 'U Minh Thi Vương', 'ma_toc', 'cuong_thi', 'Nam'),
  immortal_bone_demon: spriteEntry('immortal_bone_demon', 'U Minh Cốt Ma', 'ma_toc', 'cot_ma', 'Vô tính'),
  demon_bat: spriteEntry('demon_bat', 'Huyết Ma Yêu', 'ma_toc', 'doi_ma', 'Vô tính'),
  demon_sand: spriteEntry('demon_sand', 'Hắc Sa Độc Yêu', 'ma_toc', 'sa_ma', 'Vô tính'),
  demon_ice_giant: spriteEntry('demon_ice_giant', 'Cực Băng Cự Ma', 'ma_toc', 'bang_ma', 'Vô tính'),

  // ── HỒN THỂ (7 sprites) ────────────────────────────────────────────────────
  ruin_judge: spriteEntry('ruin_judge', 'Lôi Kiếp Phán Quan', 'hon_the', 'phan_quan', 'Nam'),
  soul_sword_sovereign: spriteEntry('soul_sword_sovereign', 'Vạn Kiếm Kiếm Hồn', 'hon_the', 'kiem_hon', 'Nam'),
  soul_sword_emperor: spriteEntry('soul_sword_emperor', 'Kiếm Đế Tàn Ý', 'hon_the', 'kiem_hon', 'Nam'),
  soul_sword_remnant: spriteEntry('soul_sword_remnant', 'Vạn Kiếm Tàn Hồn', 'hon_the', 'kiem_hon', 'Vô tính'),
  soul_flame_emperor: spriteEntry('soul_flame_emperor', 'Viêm Đế Hỏa Ảnh', 'hon_the', 'tien_anh', 'Nam'),
  soul_fairy_phantom: spriteEntry('soul_fairy_phantom', 'Tiên Linh Hư Ảnh', 'hon_the', 'tien_anh', 'Nữ'),
  soul_snow_spirit: spriteEntry('soul_snow_spirit', 'Tuyết Vũ Hồn Linh', 'hon_the', 'tien_anh', 'Nữ'),

  // ── KHÔI LỖI / CƠ QUAN (6 sprites) ─────────────────────────────────────────
  sprite_golem: spriteEntry('sprite_golem', 'Băng Sương Thạch Nhân', 'khoi_loi', 'thach_nhan', 'Vô tính'),
  ruin_wood_golem: spriteEntry('ruin_wood_golem', 'Hắc Mộc Cương Thụ', 'khoi_loi', 'moc_nhan', 'Vô tính'),
  ruin_guardian: spriteEntry('ruin_guardian', 'Cổ Điện Thần Tướng', 'khoi_loi', 'than_tuong', 'Vô tính'),
  ruin_bagua_spirit: spriteEntry('ruin_bagua_spirit', 'Bát Quái Cổ Trận Linh', 'khoi_loi', 'tran_linh', 'Vô tính'),
  ruin_altar_beast: spriteEntry('ruin_altar_beast', 'Hỏa Diễm Tế Đàn Thú', 'khoi_loi', 'te_dan_thu', 'Vô tính'),
  ruin_clock_snake: spriteEntry('ruin_clock_snake', 'Cơ Quan Cổ Xà', 'khoi_loi', 'co_xa', 'Vô tính'),

  // ── TIÊN LINH / THIÊN ĐẠO (2 sprites) ──────────────────────────────────────
  ruin_thunder_spirit: spriteEntry('ruin_thunder_spirit', 'Cửu Thiên Lôi Linh', 'tien_linh', 'nguyen_to_linh', 'Vô tính'),
  sprite_tribulation: {
    id: 'sprite_tribulation',
    label: 'Thiên Kiếp',
    race: 'tien_linh',
    species: 'thien_dao',
    gender: 'Vô tính',
    faces: 'right',
    idle: '/assets/sprites/sprite_tribulation/idle.png',
    hit: '/assets/sprites/sprite_tribulation/hit.png',
  },
};

export const SHEET_SPRITE_IDS = sortByTaxonomy(
  Object.keys(SHEET_SPRITE_REGISTRY) as SheetSpriteId[],
  (id) => {
    const meta = SHEET_SPRITE_REGISTRY[id];
    return { race: meta.race, species: meta.species, gender: meta.gender };
  },
  (a, b) => a.localeCompare(b)
);

export interface EntityAssetAuditRow {
  entityId: string;
  entityName: string;
  entityType: 'beast' | 'enemy' | 'boss' | 'npc';
  race: EntityRace;
  raceLabel: string;
  species: EntitySpecies;
  speciesLabel: string;
  gender: EntityGender;
  spriteId: SheetSpriteId;
  spriteLabel: string;
  spriteRace: EntityRace;
  spriteSpecies: EntitySpecies;
  spriteGender: EntityGender;
  status: 'exact' | 'gender_mismatch' | 'species_mismatch' | 'race_mismatch';
  reason?: string;
}

export function auditEntityAssetAlignment(
  entities: Array<{ id: string; name: string; entityType: 'beast' | 'enemy' | 'boss' | 'npc' }>
): EntityAssetAuditRow[] {
  return sortByTaxonomy(
    entities.map((ent) => {
      const tax = ENTITY_TAXONOMY[ent.id];
      if (!tax) {
        throw new Error(`Entity ${ent.id} (${ent.name}) missing from ENTITY_TAXONOMY`);
      }
      const spriteId = EXACT_ENTITY_SPRITE_MAP[ent.id];
      const spriteMeta = SHEET_SPRITE_REGISTRY[spriteId];
      if (!spriteMeta) {
        throw new Error(`Entity ${ent.id} mapped to unknown sprite ${spriteId}`);
      }
      const cmp = compareTaxonomy(tax, {
        race: spriteMeta.race,
        species: spriteMeta.species,
        gender: spriteMeta.gender,
      });
      return {
        entityId: ent.id,
        entityName: ent.name,
        entityType: ent.entityType,
        race: tax.race,
        raceLabel: RACE_LABELS[tax.race],
        species: tax.species,
        speciesLabel: SPECIES_LABELS[tax.species],
        gender: tax.gender,
        spriteId,
        spriteLabel: spriteMeta.label,
        spriteRace: spriteMeta.race,
        spriteSpecies: spriteMeta.species,
        spriteGender: spriteMeta.gender,
        status: cmp.status,
        reason: cmp.reason,
      };
    }),
    (row) => ({ race: row.race, species: row.species, gender: row.gender }),
    (a, b) => a.entityId.localeCompare(b.entityId)
  );
}

// ============================================================================
// EXACT ID -> SPRITE MAP (162 explicit mappings)
// Grouped strictly by: CHỦNG TỘC -> LOÀI -> GIỚI TÍNH
// Human characters NEVER use ruin guardians, golems, or monster sprites.
// Gendered NPCs/bosses are aligned to matching gender wherever an asset exists.
// ============================================================================
export const EXACT_ENTITY_SPRITE_MAP: Record<string, SheetSpriteId> = {
  // ── 1. NHÂN TỘC (nhan_toc) ─────────────────────────────────────────────────
  // 1a. Kiếm tu — Nam
  ngoai_mon_khieu_chien: 'cultivator_male',
  npc_luc_han: 'cultivator_male',
  npc_tieu_viem: 'cultivator_male',
  w5_npc_10: 'immortal_sword',          // Băng Vô Trần (Nam — fixed from female npc_ice_sword!)
  w5_npc_19: 'immortal_sword',          // Kiếm Vô Ngân (Nam)
  w5_npc_23: 'immortal_sword',          // Ma Phong Tán Nhân (Nam)
  w5_b_tram_tien_kiem_chu: 'immortal_sword',
  rb_en_tram_tien: 'immortal_sword',
  // 1b. Kiếm tu — Nữ
  npc_lam_tuyet: 'cultivator_female',
  w5_npc_03: 'cultivator_female',       // Liễu Như Yên (Nữ)
  w5_npc_11: 'npc_ice_sword',           // Tuyết Linh Tiên Tử (Nữ)
  w5_npc_32: 'npc_ice_sword',           // Bạch Hạc Tiên Tử (Nữ)
  // 1c. Tiên nữ — Nữ
  npc_su_nu: 'immortal_lotus',          // Bạch Liên Tiên Tử (Nữ)
  w5_npc_25: 'immortal_lotus',          // Thương Hải Tiên Sứ (Nữ)
  w5_npc_30: 'immortal_lotus',          // Vân Hư Tiên Cô (Nữ)
  // 1d. Chiến thần / Thành chủ / Gia chủ — Nam
  w5_b_thuong_hai_de_ton: 'immortal_war_god',
  w5_npc_02: 'cultivator_male',         // Mạc Thanh Phong (Nam)
  w5_npc_07: 'immortal_war_god',        // Thạch Thiên Cương (Nam)
  w5_npc_16: 'immortal_war_god',        // Viêm Chấn Thiên (Nam)
  // 1e. Đạo sĩ / Trưởng lão / Trận sư / Thương nhân / Ngư phu — Nam
  npc_diep_phong: 'npc_daoist',
  npc_tran_lao: 'npc_daoist',
  w5_npc_04: 'npc_daoist',
  w5_npc_08: 'npc_daoist',
  w5_npc_09: 'npc_daoist',
  w5_npc_12: 'npc_daoist',
  w5_npc_20: 'npc_daoist',
  w5_npc_22: 'npc_daoist',
  w5_npc_27: 'npc_daoist',
  w5_npc_31: 'npc_daoist',
  // 1f. Trận sư / Thương nhân / Thợ săn / Dược sư — Nữ
  npc_to_nga: 'npc_ice_sword',          // Tô Nga (Nữ — missing dedicated female array master)
  w5_npc_13: 'cultivator_female',       // Cổ Tuyết Nương (Nữ — missing female merchant)
  w5_npc_26: 'cultivator_female',       // Thủy Nguyệt Chưởng Quỹ (Nữ — missing female merchant)
  w5_npc_05: 'bandit_poison_girl',      // Hồ Tam Nương (Nữ — missing female hunter)
  w5_npc_15: 'bandit_poison_girl',      // Chu Hỏa Linh (Nữ — missing female alchemist)
  w5_npc_18: 'bandit_poison_girl',      // Độc Cô U Lan (Nữ — missing female poison noble)
  // 1g. Đan sư / Dược sư — Nam
  huyen_am_lao_quai: 'npc_poison_alchemist',
  w5_b_van_doc_giao_chu: 'npc_poison_alchemist',
  w5_npc_01: 'npc_poison_alchemist',
  // 1h. Pháp sư / Lôi tu — Nam
  npc_co_thanh: 'npc_thunder_mage',
  w5_b_bac_huyen_dien_chu: 'npc_thunder_mage',
  w5_npc_29: 'npc_thunder_mage',
  // 1i. Thích khách — Nam
  npc_mac_van: 'npc_assassin',
  // 1j. Luyện khí sư / Thợ rèn — Nam (missing dedicated blacksmith sprites)
  w5_npc_06: 'bandit_mace',
  w5_npc_17: 'bandit_torch',
  w5_npc_21: 'bandit_mace',
  w5_npc_24: 'npc_monk',
  // 1k. Sơn tặc / Đạo phỉ — Nam
  son_tac_pham: 'bandit_dual_blade',
  tan_tu_cuop: 'bandit_dart',
  npc_vuong_ba: 'bandit_chief',
  w5_npc_14: 'bandit_chief',            // Sa Mạc Thương Vương (Nam — missing male merchant king)

  // ── 2. YÊU THÚ / LINH THÚ (yeu_thu) ────────────────────────────────────────
  // Hồ ly (ho_ly)
  xich_hoa_ho: 'sprite_fox',
  cuu_vi_hoa_ho: 'immortal_fox',
  w5_m_yt_thanh_ho: 'sprite_fox',
  w5_m_yt_tuyet_ho: 'sprite_fox',
  w5_b_thanh_ho_vuong: 'immortal_fox',
  // Lang / Sói (lang)
  huyet_lang: 'sprite_wolf',
  w5_m_yt_u_lang: 'sprite_wolf',
  w5_m_ht_cuong_phong_lang: 'sprite_wolf',
  w5_b_u_minh_lang_de: 'sprite_wolf',
  // Báo (bao)
  w5_m_yt_sa_mac_bao: 'beast_snow_leopard',
  w5_m_ht_huyet_vu_bao: 'beast_thunder_leopard',
  // Viên / Vượn (vien)
  w5_m_yt_thiet_vien: 'sprite_ape',
  w5_b_van_linh_thu_linh: 'sprite_ape', // Tùng Phong Cổ Viên (fixed from treant_ancient!)
  // Hùng / Gấu (hung)
  thiet_giap_hung: 'beast_iron_bear',
  w5_m_ht_thach_hung: 'beast_stone_bear',
  w5_m_ht_bang_nguyen_hung: 'beast_ice_bear',
  w5_b_tuyet_son_hung_vuong: 'boss_polar_bear',
  // Ngưu / Trâu (nguu)
  w5_m_yt_xich_diem_sieu: 'demon_bull',
  // Trư / Lợn rừng (tru)
  w5_m_ht_hoa_viem_sieu: 'beast_lava_boar',
  // Tê giác (te_giac)
  w5_m_ht_kim_cuong_te: 'beast_rhino',
  // Quy / Rùa (quy)
  huyen_vu_quy: 'beast_turtle_stone',
  thai_co_huyen_vu: 'beast_turtle_ancient',
  w5_m_ht_giap_quy: 'beast_turtle_iron',
  // Ưng / Điêu / Yến / Đại bằng
  tu_loi_dieu: 'sprite_bird',
  cuu_thien_loi_dieu: 'boss_blood_bird',
  w5_m_ph_thanh_ung: 'bird_golden_hawk',
  w5_m_ph_tuyet_dieu: 'bird_ice_hawk',
  w5_m_ph_hoa_yen: 'bird_fire_swallow',
  w5_m_ph_kim_du_ung: 'bird_golden_hawk',
  w5_m_ph_hai_o_dieu: 'bird_shadow_hawk',
  w5_m_ph_loi_bang_dieu: 'beast_roc',
  w5_m_di_co_hai_con: 'beast_roc',
  // Hổ / Kỳ lân / Cự thú
  rb_en_thanh_ho: 'boss_blood_tiger',
  // Kỳ lân (ky_lan)
  w5_m_di_suong_tuyet_ky: 'boss_ice_qilin',
  w5_m_di_dung_nham_ky: 'sprite_qilin',
  w5_m_di_thien_hoa_ky: 'sprite_qilin',
  rb_en_xich_viem: 'sprite_qilin',
  // Cự thú cổ đại (cu_thu)
  w5_m_di_bang_tram_thu: 'beast_devourer',
  w5_m_di_tram_tien_thu: 'beast_devourer',
  w5_b_thiet_linh_de_cuong: 'beast_devourer', // Huyền Thiết Cự Tôn (fixed from human immortal_war_god!)
  rb_en_hon_don: 'beast_devourer',

  // ── 3. LONG TỘC / XÀ GIAO (long_toc) ───────────────────────────────────────
  // Xà / Mãng (xa_mang)
  hoa_xa: 'snake_jade',
  // Giao long (giao_long)
  w5_m_tt_han_giao_con: 'beast_water_dragon',
  w5_b_bang_ho_giao_chu: 'beast_water_dragon', // fixed from snake_ice!
  rb_en_han_suong: 'beast_water_dragon',
  w5_b_xich_viem_co_long: 'boss_fire_drake',
  w5_b_loi_bao_thuy_long: 'beast_water_dragon',
  // Hải long (hai_long)
  w5_m_di_thien_hai_long: 'sea_dragon',
  w5_b_tham_hai_co_long: 'sea_dragon',
  rb_en_co_long: 'sea_dragon',
  w5_b_quan_dao_hai_vuong: 'sea_dragon',
  // Long nữ — Nữ (missing dedicated female dragon sprite; aligned to dragon race)
  w5_b_san_ho_long_nu: 'sea_dragon',           // fixed race from treant_peach_spirit!

  // ── 4. THỦY TỘC (thuy_toc) ─────────────────────────────────────────────────
  w5_m_tt_bang_ngan_ngu: 'sea_eel',
  w5_m_tt_thanh_lan_ca: 'sea_eel',
  w5_m_tt_loi_man_ngu: 'sea_eel',
  w5_m_tt_tham_hai_ma_ngu: 'sea_shark',
  w5_m_tt_san_ho_cua: 'sea_crab',
  w5_m_tt_huyen_quy: 'sea_turtle',
  w5_m_dt_hai_doc_thuy: 'sea_jelly',
  w5_npc_28: 'npc_mermaid_chief',

  // ── 5. ĐỘC TRÙNG / CÔN TRÙNG (doc_trung) ───────────────────────────────────
  w5_m_dt_xich_hat: 'sprite_scorpion',
  w5_b_xich_sa_hat_hau: 'boss_scorpion',
  w5_m_dt_hoang_phong: 'insect_wasp',
  w5_m_dt_luc_giac_trung: 'beast_venom_spider',// missing beetle sprite
  w5_m_dt_han_nga: 'insect_moth',
  w5_m_dt_van_doc_thien_cong: 'sprite_scorpion', // missing centipede sprite
  w5_m_dt_kim_tuc_trung: 'sprite_spider',      // missing metal beetle sprite

  // ── 6. THỰC VẬT YÊU (thuc_vat) ─────────────────────────────────────────────
  w5_m_tv_truong_dang: 'treant_blood_willow',  // missing vine sprite
  w5_m_tv_van_nien_co: 'treant_ancient',
  w5_m_tv_thuc_nhan_hoa: 'demon_flower',
  w5_m_tv_hoa_linh_thu: 'treant_flame_tree',
  w5_m_tv_doc_vu_man: 'demon_flower',          // missing poison vine sprite
  w5_m_tv_hai_tao_quai: 'plant_seaweed',
  w5_m_tv_tien_lien_ve: 'treant_peach_spirit', // missing lotus spirit sprite

  // ── 7. MA TỘC / THI QUỶ (ma_toc) ───────────────────────────────────────────
  co_thi_tu: 'demon_lich',
  w5_m_mv_co_thi_binh: 'demon_lich',           // fixed from immortal_bone_demon!
  xich_diem_yeu_vuong: 'sprite_demon',         // fixed from boss_fire_drake!
  van_kiep_ma_ton: 'immortal_thunder_lord',
  w5_m_mv_am_anh_ti: 'demon_bat',
  w5_m_mv_han_ma: 'demon_ice_giant',
  w5_m_mv_vinh_dong_ma: 'demon_ice_giant',
  w5_m_mv_chuong_khi_ma: 'demon_sand',
  w5_m_mv_viem_ma_binh: 'sprite_demon',
  w5_m_mv_huyet_chien_ma: 'sprite_demon',
  w5_m_mv_cuu_u_hoa_ma: 'sprite_demon',        // fixed from boss_fire_drake!
  w5_m_mv_huyet_de_ma: 'sprite_demon',
  w5_m_mv_vuc_sau_thuy_ma: 'demon_ice_giant',  // fixed race from sea_octopus!
  w5_b_han_coc_ma_co: 'boss_demon_witch',
  w5_b_hoa_son_yeu_vuong: 'sprite_demon',      // fixed from treant_flame_tree!
  w5_b_cuu_u_ma_ton: 'immortal_thunder_lord',  // fixed from beast_devourer!
  rb_en_xich_sa: 'sprite_demon',
  w5_b_huyet_sat_ma_tuong: 'sprite_demon',     // fixed from boss_blood_tiger!

  // ── 8. HỒN THỂ (hon_the) ───────────────────────────────────────────────────
  w5_m_hn_co_tu_hon: 'ruin_judge',             // fixed race from npc_daoist!
  w5_m_hn_suong_hon: 'ruin_judge',             // fixed race from npc_assassin!
  w5_m_hn_tuyet_vu_linh: 'soul_snow_spirit',
  w5_m_hn_kiem_linh_tan: 'soul_sword_remnant',
  w5_m_hn_chien_hon_tuong: 'ruin_judge',
  w5_m_hn_tien_linh_anh: 'soul_fairy_phantom',
  w5_m_hn_co_de_tan_hon: 'ruin_judge',
  w5_m_hn_ma_hoang_hon: 'ruin_judge',
  w5_m_hn_kiem_de_y: 'soul_sword_emperor',
  w5_b_huyen_am_chan_nhan: 'ruin_judge',       // fixed race from npc_daoist!
  w5_b_viem_de_phan_than: 'soul_flame_emperor',
  w5_b_van_kiem_kiem_hon: 'soul_sword_sovereign',
  rb_en_kiem_hon: 'soul_sword_sovereign',

  // ── 9. KHÔI LỖI / CƠ QUAN (khoi_loi) ───────────────────────────────────────
  thach_khoi_loi: 'sprite_golem',
  w5_m_th_thach_ve: 'ruin_guardian',
  w5_m_th_moc_nhan_ve: 'ruin_wood_golem',
  w5_m_th_bang_khoi_loi: 'sprite_golem',       // fixed race from demon_ice_giant!
  w5_m_th_hoa_giap_ve: 'ruin_altar_beast',
  w5_m_th_kiem_khoi_loi: 'ruin_guardian',      // missing sword puppet sprite
  w5_m_th_thien_co_ve: 'ruin_bagua_spirit',
  w5_m_di_co_xa_tu: 'ruin_clock_snake',
  w5_b_thach_mach_cu_nhan: 'sprite_golem',
  w5_b_co_tong_thu_ho: 'ruin_guardian',
  w5_b_vinh_dong_co_than: 'ruin_guardian',     // fixed race from ruin_judge!
  w5_b_thien_co_lao_to: 'ruin_bagua_spirit',

  // ── 10. TIÊN LINH / THIÊN ĐẠO (tien_linh) ──────────────────────────────────
  w5_m_di_huyen_bang_linh: 'ruin_thunder_spirit',
  w5_m_th_kim_loi_su: 'ruin_thunder_spirit',
  w5_m_el_kim_linh: 'ruin_thunder_spirit',
  w5_m_el_hoa_linh: 'ruin_thunder_spirit',
  w5_m_el_loi_linh: 'ruin_thunder_spirit',
  w5_m_el_quang_linh: 'ruin_thunder_spirit',
  w5_b_thien_dao_hoa_than: 'sprite_tribulation',
  rb_en_thien_dao: 'sprite_tribulation',

  // ── 11. QUÁI MỞ RỘNG KHU VỰC (Stage 11.4 Extended Reforge) ─────────────────
  w5_m_ex_ho_vuong_thu_linh: 'sprite_fox',
  w5_m_ex_lang_tinh_anh: 'sprite_wolf',
  w5_m_ex_bao_tuyet_tinh: 'beast_snow_leopard',
  w5_m_ex_sa_bao_thu_linh: 'beast_snow_leopard',
  w5_m_ex_kim_ho_tinh_anh: 'beast_gold_tiger',
  w5_m_ex_loi_ho_bien_di: 'sprite_tiger',
  w5_m_el_phong_linh: 'bird_golden_hawk',
  w5_m_ex_tien_dao_linh_hac: 'sprite_bird',
  w5_m_ex_hoa_ky_tinh_anh: 'sprite_qilin',
  w5_m_ex_doc_xa_bien_di: 'snake_jade',
  w5_m_ex_han_giao_bien_di: 'beast_water_dragon',
  w5_m_el_thuy_linh: 'sea_jelly',
  w5_m_ex_hai_sa_thu_linh: 'sea_shark',
  w5_m_ex_cua_san_ho_vuong: 'sea_crab',
  w5_m_ex_tham_hai_cua_chuong: 'sea_octopus',
  w5_m_ex_doc_chu_bien_di: 'beast_venom_spider',
  w5_m_el_moc_linh: 'treant_ancient',
  w5_m_el_am_linh: 'ruin_judge',
  w5_m_ex_kiem_hon_thu_linh: 'soul_sword_emperor',
  w5_m_el_tho_linh: 'sprite_golem',
  w5_m_ex_thach_tinh_ve: 'sprite_golem',
  w5_m_ex_hon_don_tien_ve: 'ruin_guardian',
};

// Ordered from human/outlaw archetypes first, then specific multi-word species,
// then broader species fallbacks.
const HUMAN_KEYWORDS: Array<{ id: SheetSpriteId; tokens: string[] }> = [
  { id: 'npc_mermaid_chief', tokens: ['giao nhi', 'giao nhân'] },
  { id: 'bandit_chief', tokens: ['đầu lĩnh', 'đại đương gia', 'bang chủ'] },
  { id: 'bandit_mace', tokens: ['trại chủ', 'độc nhãn', 'nhị đương gia'] },
  { id: 'bandit_dual_blade', tokens: ['huyết đao', 'thổ phỉ', 'sơn tặc', 'cướp'] },
  { id: 'bandit_dart', tokens: ['phi đao', 'tặc thủ', 'mật thám'] },
  { id: 'bandit_torch', tokens: ['lôi hỏa bang', 'bang chúng', 'lâu la'] },
  { id: 'bandit_poison_girl', tokens: ['trại cô', 'độc nữ', 'dược cô'] },
  { id: 'npc_ice_sword', tokens: ['băng tuyết kiếm cơ', 'kiếm cơ', 'hàn nữ', 'tiên tử'] },
  { id: 'immortal_lotus', tokens: ['tiên cô', 'tiên sứ', 'thánh nữ', 'phu nhân', 'nữ'] },
  { id: 'npc_thunder_mage', tokens: ['lôi vân pháp sư', 'pháp sư', 'phù sư', 'lôi tu'] },
  { id: 'npc_monk', tokens: ['phật môn', 'kim cương', 'cao tăng', 'hòa thượng', 'thiền sư'] },
  { id: 'npc_assassin', tokens: ['thích khách', 'huyết ảnh', 'sát thủ', 'ma tu'] },
  { id: 'npc_poison_alchemist', tokens: ['dược vương', 'độc cốc', 'đan sư', 'dược sư'] },
  { id: 'immortal_sword', tokens: ['kiếm tiên', 'kiếm khách', 'kiếm tu', 'kiếm chủ'] },
  { id: 'npc_daoist', tokens: ['đạo trưởng', 'lão tổ', 'lão nhân', 'trưởng lão', 'chưởng quỹ', 'trận sư', 'tán tu', 'tán nhân', 'đạo hữu', 'tu sĩ', 'đệ tử', 'đại sư'] },
];

const SHEET_KEYWORDS: Array<{ id: SheetSpriteId; tokens: string[] }> = [
  { id: 'boss_demon_witch', tokens: ['hàn cốc ma cô', 'ma cô'] },
  { id: 'soul_sword_sovereign', tokens: ['vạn kiếm kiếm hồn'] },
  { id: 'soul_sword_emperor', tokens: ['kiếm đế tàn ý', 'kiếm đế'] },
  { id: 'soul_sword_remnant', tokens: ['vạn kiếm tàn hồn', 'kiếm linh tàn'] },
  { id: 'soul_flame_emperor', tokens: ['viêm đế hỏa ảnh', 'viêm đế phân thân'] },
  { id: 'soul_fairy_phantom', tokens: ['tiên linh hư ảnh'] },
  { id: 'soul_snow_spirit', tokens: ['tuyết vũ hồn linh'] },
  ...HUMAN_KEYWORDS,
  { id: 'beast_turtle_stone', tokens: ['huyền vũ thạch quy'] },
  { id: 'beast_turtle_ancient', tokens: ['thái cổ huyền vũ'] },
  { id: 'beast_turtle_iron', tokens: ['thiết giáp quy'] },
  { id: 'sea_turtle', tokens: ['thâm hải huyền quy'] },
  { id: 'insect_wasp', tokens: ['hoàng kim độc phong', 'độc phong'] },
  { id: 'insect_moth', tokens: ['hàn phong băng nga', 'băng nga'] },
  { id: 'plant_seaweed', tokens: ['bích hải tảo yêu', 'hải tảo'] },
  { id: 'ruin_clock_snake', tokens: ['cơ quan cổ xà'] },
  { id: 'sea_eel', tokens: ['lôi mãn hải ngư', 'hải ngư', 'băng ngân ngư', 'thanh lân cá'] },
  { id: 'beast_iron_bear', tokens: ['thiết giáp cự hùng'] },
  { id: 'beast_stone_bear', tokens: ['thạch khôi hùng'] },
  { id: 'beast_ice_bear', tokens: ['băng nguyên cự hùng'] },
  { id: 'boss_polar_bear', tokens: ['bắc minh hùng vương', 'tuyết sơn hùng vương'] },
  { id: 'beast_snow_leopard', tokens: ['báo tuyết', 'sa mạc báo'] },
  { id: 'beast_thunder_leopard', tokens: ['lôi huyết ma báo', 'huyết vũ báo'] },
  { id: 'beast_lava_boar', tokens: ['lợn rừng dung nham', 'dung nham hung trư', 'hung trư'] },
  { id: 'bird_golden_hawk', tokens: ['thanh ưng', 'kim dực ưng', 'thanh kim ưng'] },
  { id: 'bird_ice_hawk', tokens: ['tuyết điêu'] },
  { id: 'bird_shadow_hawk', tokens: ['hải ô điêu'] },
  { id: 'bird_fire_swallow', tokens: ['hỏa yến'] },
  { id: 'beast_devourer', tokens: ['thôn thiên cự thú', 'cự thú'] },
  { id: 'boss_blood_tiger', tokens: ['huyết giáp ma hổ', 'ma hổ'] },
  { id: 'beast_nine_tail_qilin', tokens: ['cửu vĩ yêu kỳ', 'yêu kỳ'] },
  { id: 'beast_ice_ape', tokens: ['băng sương cự viên', 'băng viên', 'tuyết viên'] },
  { id: 'treant_ancient', tokens: ['cổ thụ yêu vương', 'cổ thụ yêu'] },
  { id: 'treant_blood_willow', tokens: ['huyết ma liễu', 'liễu yêu'] },
  { id: 'treant_flame_tree', tokens: ['lôi hỏa thụ yêu', 'hỏa thụ yêu'] },
  { id: 'treant_peach_spirit', tokens: ['linh đào thụ yêu', 'đào thụ', 'đào yêu'] },
  { id: 'boss_ice_qilin', tokens: ['băng tinh kỳ lân', 'băng kỳ lân', 'tuyết kỳ lân'] },
  { id: 'sprite_qilin', tokens: ['hỏa diễm kỳ lân', 'kỳ lân'] },
  { id: 'boss_fire_drake', tokens: ['xích diễm ma giao', 'hỏa giao', 'viêm long'] },
  { id: 'beast_water_dragon', tokens: ['hắc thủy giao long', 'thủy giao', 'băng long'] },
  { id: 'sea_dragon', tokens: ['u minh hải long', 'hải long', 'thương hải long', 'giao long'] },
  { id: 'boss_scorpion', tokens: ['cửu vĩ ma hạt', 'ma hạt'] },
  { id: 'boss_mammoth', tokens: ['cuồng tượng', 'ma tượng', 'voi', 'mammoth'] },
  { id: 'boss_shadow_tiger', tokens: ['u minh dạ hổ', 'dạ hổ', 'ám hổ', 'hắc hổ yêu'] },
  { id: 'beast_gold_tiger', tokens: ['kim giáp thần hổ', 'thần hổ', 'kim hổ'] },
  { id: 'boss_blood_bird', tokens: ['huyết sát ma điểu', 'ma điểu', 'huyết điểu', 'chu tước'] },
  { id: 'beast_roc', tokens: ['kim bằng', 'đại bằng', 'kim điểu', 'phượng'] },
  { id: 'beast_croc', tokens: ['cự ngạc', 'cá sấu', 'ngạc vương'] },
  { id: 'beast_rhino', tokens: ['độc giác thú', 'độc giác tê', 'tê giác'] },
  { id: 'beast_venom_spider', tokens: ['độc tri chu', 'tri chu'] },
  { id: 'snake_hydra', tokens: ['cửu đầu ác giao', 'ác giao', 'cửu đầu'] },
  { id: 'snake_gold', tokens: ['kim giáp đằng xà', 'đằng xà', 'kim xà'] },
  { id: 'snake_thunder', tokens: ['tử lôi phi xà', 'phi xà', 'lôi xà'] },
  { id: 'snake_ice', tokens: ['huyền băng hàn mãng', 'hàn mãng', 'băng xà'] },
  { id: 'snake_fire', tokens: ['xích hỏa viêm xà', 'viêm xà', 'hỏa xà'] },
  { id: 'snake_jade', tokens: ['bích lân độc mãng', 'độc mãng', 'bích lân'] },
  { id: 'sea_crab', tokens: ['cự giải', 'cua', 'giáp giải'] },
  { id: 'sea_seahorse', tokens: ['hải mã', 'cá ngựa'] },
  { id: 'sea_jelly', tokens: ['ma sứa', 'sứa'] },
  { id: 'sea_shark', tokens: ['sa ma', 'cá mập', 'sa ngư'] },
  { id: 'sea_octopus', tokens: ['cự chương', 'bạch tuộc', 'hải yêu'] },
  { id: 'ruin_bagua_spirit', tokens: ['bát quái cổ trận', 'trận linh', 'cổ trận'] },
  { id: 'ruin_altar_beast', tokens: ['tế đàn thú', 'tế đàn'] },
  { id: 'ruin_judge', tokens: ['phán quan', 'lôi kiếp'] },
  { id: 'ruin_wood_golem', tokens: ['mộc vệ', 'thụ yêu', 'đằng yêu', 'mộc khôi', 'cơ quan nhân'] },
  { id: 'ruin_thunder_spirit', tokens: ['lôi linh', 'tinh linh'] },
  { id: 'ruin_guardian', tokens: ['thần tướng', 'cổ điện', 'thủ vệ', 'khôi lỗi'] },
  { id: 'immortal_fox', tokens: ['cửu vĩ yêu hồ', 'yêu hồ'] },
  { id: 'immortal_war_god', tokens: ['chiến thần', 'kim giáp chiến'] },
  { id: 'immortal_thunder_lord', tokens: ['lôi đình ma vương', 'lôi vương', 'ma quân'] },
  { id: 'immortal_bone_demon', tokens: ['cốt ma', 'khô lâu', 'bạch cốt'] },
  { id: 'demon_bull', tokens: ['thần ngưu', 'hỏa ngưu', 'ngưu ma', 'trâu'] },
  { id: 'demon_sand', tokens: ['hắc sa', 'sa độc', 'sa yêu'] },
  { id: 'demon_lich', tokens: ['thi vương', 'cương thi', 'luyện thi'] },
  { id: 'demon_ice_giant', tokens: ['cực băng cự ma', 'băng ma', 'băng nguyên cự'] },
  { id: 'demon_bat', tokens: ['huyết ma yêu', 'huyết dực', 'dơi', 'bức'] },
  { id: 'demon_flower', tokens: ['phệ hồn ma hoa', 'thực nhân linh hoa', 'ma hoa', 'linh hoa', 'hoa yêu'] },
  { id: 'sprite_scorpion', tokens: ['cự hạt', 'bọ cạp', 'hạt vương', 'độc hạt', 'ngô công', 'rết', 'thiên công', 'độc trùng'] },
  { id: 'sprite_spider', tokens: ['ma chu', 'độc chu', 'nhện', 'chu vương', 'spider'] },
  { id: 'sprite_yaksha', tokens: ['dạ xoa', 'yaksha', 'phi thiên'] },
  { id: 'sprite_hound', tokens: ['khuyển', 'ma khuyển', 'song đầu', 'chó', 'hound'] },
  { id: 'sprite_tiger', tokens: ['hổ', 'yêu hổ', 'lôi hổ', 'báo', 'sư tử', 'tiger'] },
  { id: 'sprite_ape', tokens: ['viên', 'ma viên', 'khỉ', 'hùng', 'gấu', 'vượn', 'ape', 'bear'] },
  { id: 'sprite_snake', tokens: ['mãng', 'xà', 'rắn', 'snake'] },
  { id: 'sprite_qilin', tokens: ['long', 'rồng', 'giao', 'dragon'] },
  { id: 'sprite_golem', tokens: ['thạch nhân', 'thạch', 'khôi', 'quy', 'rùa', 'huyền vũ', 'băng sương', 'cự nhân', 'golem'] },
  { id: 'sprite_bird', tokens: ['điểu', 'cốt điểu', 'phượng', 'phuong', 'ưng', 'linh hạc', 'tiên hạc', 'bạch hạc', 'hạc ', 'chim', 'yêu cầm', 'băng nga', 'độc phong'] },
  { id: 'sprite_fox', tokens: ['cửu vĩ', 'hồ ly', 'ho_ly', 'linh hồ', 'tuyết hồ', 'văn hồ', 'hồ vương', 'fox'] },
  { id: 'sprite_wolf', tokens: ['lang', 'sói', 'huyết lang', 'yêu lang', 'wolf'] },
  { id: 'sprite_demon', tokens: ['ma tôn', 'ma vương', 'ma tướng', 'yêu vương', 'quỷ', 'thi', 'demon'] },
];

export function resolveSheetSpriteId(
  idOrName: string,
  isTribulation = false,
  isHumanNpc = false
): SheetSpriteId {
  if (isTribulation) return 'sprite_tribulation';

  const trimmed = idOrName.trim();
  const leadingToken = trimmed.split(/\s+/)[0]?.toLowerCase() ?? '';
  if (leadingToken && Object.prototype.hasOwnProperty.call(EXACT_ENTITY_SPRITE_MAP, leadingToken)) {
    return EXACT_ENTITY_SPRITE_MAP[leadingToken];
  }

  const s = trimmed.toLowerCase();
  if (isHumanNpc) {
    for (const entry of HUMAN_KEYWORDS) {
      if (entry.tokens.some((tok) => s.includes(tok))) return entry.id;
    }
    return 'npc_daoist';
  }

  for (const entry of SHEET_KEYWORDS) {
    if (entry.tokens.some((tok) => s.includes(tok))) return entry.id;
  }
  return 'sprite_demon';
}
