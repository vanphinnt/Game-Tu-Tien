// ============================================================================
// DEDICATED MONSTER & BOSS LOOT TABLE REGISTRY
// Centralizes all post-battle drop profiles so monsters & bosses reliably
// drop materials, pills, talismans, socket stones, gear, and technique manuals
// instead of only spirit stones and EXP.
// ============================================================================

import type { ElementType, MonsterEcosystemGroup } from '../types/game';
import type { GradeTier } from './tierSystem';

export interface LootRollEntry {
  itemId: string;
  chance: number; // 0..1
  minQty: number;
  maxQty: number;
  label?: string;
}

export interface EnemyLootProfile {
  /** Guaranteed material drops (pick 1+ always on kill) */
  guaranteedMaterials: string[];
  /** Bonus pill/talisman/stone pools scaled by realm */
  bonusConsumables: LootRollEntry[];
  /** Chance to drop 1 realm-matched equipment item */
  equipmentDropChance: number;
  /** Chance to drop 1 realm/element-matched technique manual */
  manualDropChance: number;
  /** Guaranteed extra equipment drops for bosses */
  bossGuaranteedEquipment?: number;
  /** Guaranteed extra manual drops on boss first kill */
  bossFirstKillManuals?: number;
}

/** Realm index (0..8) -> corresponding grade tier for gear & manuals */
export function getTierForRealm(realmIndex: number): GradeTier {
  if (realmIndex <= 0) return 'pham';
  if (realmIndex === 1) return 'hoang';
  if (realmIndex === 2) return 'huyen';
  if (realmIndex === 3 || realmIndex === 4) return 'dia';
  if (realmIndex === 5) return 'thien';
  if (realmIndex === 6) return 'thanh';
  if (realmIndex === 7) return 'than';
  return 'tien';
}

/** Realm-tiered pill & recovery drop pools (guaranteed IDs from gameData/pillData) */
export const REALM_PILL_DROPS: Record<number, string[]> = {
  0: ['hoi_xuan_dan', 'tu_khi_dan', 'thanh_tam_thao'],
  1: ['tu_khi_dan', 'hoan_linh_dan', 'bo_huyet_dan', 'hoa_dan_phu'],
  2: ['bo_huyet_dan', 'truc_co_dan', 'hoa_dan_phu', 'kim_cang_phu'],
  3: ['truc_co_dan', 'ket_dan_dan', 'kim_cang_phu'],
  4: ['ket_dan_dan', 'dien_tho_dan'],
  5: ['ket_dan_dan', 'dien_tho_dan'],
  6: ['dien_tho_dan'],
  7: ['dien_tho_dan'],
  8: ['dien_tho_dan'],
};

/** Socketable stone drops by element affinity */
export const ELEMENT_STONE_DROPS: Partial<Record<ElementType, string>> = {
  Kim: 'kham_kim_tinh',
  Mộc: 'kham_moc_tam',
  Thủy: 'kham_thuy_phach',
  Băng: 'kham_thuy_phach',
  Hỏa: 'kham_hoa_hon',
  Thổ: 'kham_tho_huyen',
  Lôi: 'kham_loi_linh',
};

/** Realm-tiered material, forging ore, alchemy/talisman/formation, relic & specialty drops */
export const REALM_DIVERSITY_LOOT_POOLS: Record<number, string[]> = {
  0: ['s114_quang_huyen_thiet_manh', 's114_nl_thanh_moc_tuy', 's114_tb_thanh_lan_mat', 'tinh_thiet', 'linh_cuc_thao', 'phu_chi'],
  1: ['s114_quang_tinh_ngan_sa', 's114_nl_phong_linh_vu', 's114_nl_chu_sa_tinh_hoa', 's114_dv_co_tong_an_manh', 's114_tb_bang_tuyen_tuu', 'yeu_dan_1', 'xich_linh_chi'],
  2: ['s114_quang_xich_dong_tinh', 's114_nl_han_bang_tinh_phien', 's114_dv_huyen_am_bia_tan', 's114_tb_hoa_linh_chi', 'han_ngoc', 'yeu_dan_2'],
  3: ['s114_nl_tran_van_ngoc_ban', 's114_quang_xich_dong_tinh', 's114_dv_huyen_am_bia_tan', 's114_tb_hoa_linh_chi', 'thien_nien_sam', 'yeu_dan_2'],
  4: ['s114_quang_canh_kim_mau', 's114_nl_loi_van_hach', 's114_dv_viem_de_ngoc_phu', 's114_tb_ngu_hanh_tinh_qua', 'loi_kim', 'yeu_dan_3'],
  5: ['s114_quang_canh_kim_mau', 's114_nl_u_minh_hon_thach', 's114_dv_kiem_y_cot_bai', 's114_tb_ngu_hanh_tinh_qua', 'w5_nl_hu_khong_thiet', 'yeu_dan_3'],
  6: ['s114_quang_thai_at_tinh_kim', 's114_nl_quang_minh_linh_thach', 's114_tb_thai_co_linh_tuy', 's114_dv_kiem_y_cot_bai', 'w5_nl_long_hon_thach'],
  7: ['s114_quang_thai_at_tinh_kim', 's114_nl_hon_nguyen_linh_dich', 's114_tb_thai_co_linh_tuy', 'w5_nl_thai_at_ngoc_lo'],
  8: ['s114_dv_tien_gioi_tan_gian', 's114_nl_hon_nguyen_linh_dich', 's114_nl_quang_minh_linh_thach', 'w5_nl_tien_van_ngoc'],
};

/** Element-aligned craft & spiritual material pools by enemy element */
export const ELEMENT_CRAFT_MATERIAL_POOLS: Partial<Record<ElementType, string[]>> = {
  Kim: ['s114_quang_huyen_thiet_manh', 's114_quang_tinh_ngan_sa', 's114_quang_canh_kim_mau', 's114_quang_thai_at_tinh_kim'],
  Mộc: ['s114_nl_thanh_moc_tuy', 's114_tb_thanh_lan_mat', 'linh_cuc_thao', 'thanh_tam_thao'],
  Thủy: ['han_ngoc', 's114_nl_han_bang_tinh_phien', 'w5_ly_suong_tuyen_thuy', 'w5_ly_bich_hai_tuy'],
  Băng: ['s114_nl_han_bang_tinh_phien', 's114_tb_bang_tuyen_tuu', 'han_ngoc', 'w5_li_han_tinh'],
  Hỏa: ['s114_nl_chu_sa_tinh_hoa', 's114_quang_xich_dong_tinh', 's114_tb_hoa_linh_chi', 'w5_kt_xich_nang_thach'],
  Thổ: ['tinh_thiet', 's114_nl_tran_van_ngoc_ban', 'w5_kt_thanh_thach', 'w5_kt_huyen_am_thach'],
  Lôi: ['loi_kim', 's114_nl_loi_van_hach', 'w5_li_loi_tinh', 'w5_lq_loi_van_qua'],
  Phong: ['s114_nl_phong_linh_vu', 'w5_yt_loi_dieu_vu', 'w5_lt_kim_phong_cuc'],
  Quang: ['s114_nl_quang_minh_linh_thach', 's114_tb_thai_co_linh_tuy', 'w5_nl_tien_van_ngoc'],
  Ám: ['s114_nl_u_minh_hon_thach', 'w5_kt_huyen_am_thach', 'w5_yt_ma_huyet_tinh'],
  Vô: ['s114_tb_ngu_hanh_tinh_qua', 's114_nl_hon_nguyen_linh_dich', 'bt_ngu_hanh_lo'],
};

/** Common cultivation materials, relic fragments & beast cores by ecosystem group */
export const ECOSYSTEM_MATERIAL_POOLS: Partial<Record<MonsterEcosystemGroup, string[]>> = {
  yeu_thu: ['yeu_dan_1', 'linh_cuc_thao', 'tinh_thiet', 's114_tb_thanh_lan_mat', 's114_tb_bang_tuyen_tuu'],
  hung_thu: ['yeu_dan_1', 'tinh_thiet', 'xich_linh_chi', 's114_quang_huyen_thiet_manh', 's114_quang_canh_kim_mau'],
  doc_trung: ['thanh_tam_thao', 'yeu_dan_1', 'xich_linh_chi', 's114_nl_chu_sa_tinh_hoa', 's114_tb_hoa_linh_chi'],
  yeu_thuc_vat: ['thanh_tam_thao', 'xich_linh_chi', 'linh_cuc_thao', 's114_nl_thanh_moc_tuy', 's114_tb_ngu_hanh_tinh_qua'],
  thuy_toc: ['han_ngoc', 'yeu_dan_1', 'thanh_tam_thao', 's114_nl_han_bang_tinh_phien', 's114_tb_bang_tuyen_tuu'],
  phi_hanh: ['yeu_dan_1', 'tinh_thiet', 'xich_linh_chi', 's114_nl_phong_linh_vu', 's114_nl_loi_van_hach'],
  di_thu_co: ['han_ngoc', 'xich_linh_chi', 'loi_kim', 's114_tb_thai_co_linh_tuy', 's114_nl_hon_nguyen_linh_dich'],
  ma_vat: ['yeu_dan_1', 'tinh_thiet', 'loi_kim', 's114_nl_u_minh_hon_thach', 's114_dv_huyen_am_bia_tan'],
  hon_the: ['han_ngoc', 'ngoc_gian_thai_co', 'lenh_bai_co_tong', 's114_dv_kiem_y_cot_bai', 's114_nl_u_minh_hon_thach'],
  thu_ho_di_tich: ['tinh_thiet', 'lenh_bai_co_tong', 'ngoc_gian_thai_co', 's114_dv_co_tong_an_manh', 's114_dv_viem_de_ngoc_phu', 's114_nl_tran_van_ngoc_ban'],
};

/** Hand-crafted explicit bonus loot for core early/mid/late enemies */
export const EXPLICIT_ENEMY_LOOT_OVERRIDES: Record<string, Partial<EnemyLootProfile>> = {
  son_tac_pham: {
    guaranteedMaterials: ['tinh_thiet', 's114_quang_huyen_thiet_manh', 'hoi_xuan_dan'],
    bonusConsumables: [
      { itemId: 'hoi_xuan_dan', chance: 0.7, minQty: 1, maxQty: 2 },
      { itemId: 'hoa_dan_phu', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    equipmentDropChance: 0.42,
    manualDropChance: 0.14,
  },
  hoa_xa: {
    guaranteedMaterials: ['thanh_tam_thao', 's114_nl_thanh_moc_tuy', 'yeu_dan_1'],
    bonusConsumables: [{ itemId: 'hoi_xuan_dan', chance: 0.6, minQty: 1, maxQty: 2 }],
    equipmentDropChance: 0.28,
    manualDropChance: 0.1,
  },
  tan_tu_cuop: {
    guaranteedMaterials: ['tinh_thiet', 's114_quang_huyen_thiet_manh', 'hoa_dan_phu'],
    bonusConsumables: [
      { itemId: 'tu_khi_dan', chance: 0.65, minQty: 1, maxQty: 2 },
      { itemId: 'hoan_linh_dan', chance: 0.45, minQty: 1, maxQty: 1 },
    ],
    equipmentDropChance: 0.48,
    manualDropChance: 0.22,
  },
  ngoai_mon_khieu_chien: {
    guaranteedMaterials: ['tu_khi_dan', 'tinh_thiet', 's114_quang_tinh_ngan_sa'],
    bonusConsumables: [{ itemId: 'hoan_linh_dan', chance: 0.6, minQty: 1, maxQty: 1 }],
    equipmentDropChance: 0.45,
    manualDropChance: 0.25,
  },
  huyet_lang: {
    guaranteedMaterials: ['yeu_dan_1', 's114_tb_thanh_lan_mat', 'bo_huyet_dan'],
    equipmentDropChance: 0.35,
    manualDropChance: 0.12,
  },
  thiet_giap_hung: {
    guaranteedMaterials: ['tinh_thiet', 's114_quang_tinh_ngan_sa', 'yeu_dan_1'],
    equipmentDropChance: 0.38,
    manualDropChance: 0.12,
  },
  thach_khoi_loi: {
    guaranteedMaterials: ['lenh_bai_co_tong', 's114_nl_tran_van_ngoc_ban', 'tinh_thiet'],
    equipmentDropChance: 0.55,
    manualDropChance: 0.24,
  },
  xich_diem_yeu_vuong: {
    guaranteedMaterials: ['ngoc_gian_thai_co', 's114_dv_viem_de_ngoc_phu', 'xich_linh_chi'],
    equipmentDropChance: 0.9,
    manualDropChance: 0.55,
    bossGuaranteedEquipment: 1,
    bossFirstKillManuals: 1,
  },
  van_kiep_ma_ton: {
    guaranteedMaterials: ['loi_kim', 's114_nl_u_minh_hon_thach', 'ngoc_gian_thai_co'],
    equipmentDropChance: 1.0,
    manualDropChance: 0.8,
    bossGuaranteedEquipment: 2,
    bossFirstKillManuals: 1,
  },
};

export const DEFAULT_REGULAR_LOOT_RATES = {
  equipmentDropChance: 0.3,
  manualDropChance: 0.12,
  pillDropChance: 0.65,
  stoneDropChance: 0.28,
};

export const DEFAULT_BOSS_LOOT_RATES = {
  bossGuaranteedEquipment: 1,
  bossFirstKillManuals: 1,
  bossRepeatManualChance: 0.45,
  pillDropChance: 1.0,
  stoneDropChance: 0.85,
};
