import type { QuestDef } from '../types/game';
import { computeBalancedQuestRewardsV2 } from './quests/rewardBalance';

/**
 * Balanced economic reward formula helper:
 * accounts for realm scaling, travel cost, pill cost and quest type multiplier.
 * Uses piecewise scaling (1.0 -> 29.0) to prevent late-game reward inflation.
 */
export function computeBalancedQuestRewards(
  realmIndex: number,
  category: 'easy' | 'normal' | 'hard' | 'boss' | 'story'
): { spiritStones: number; exp: number; reputation: number; sectContrib: number } {
  const mappedCategory =
    category === 'story'
      ? 'main_story'
      : category === 'boss'
        ? 'bounty'
        : 'side';
  const mappedDiff =
    category === 'easy'
      ? 'easy'
      : category === 'normal'
        ? 'normal'
        : category === 'hard'
          ? 'hard'
          : category === 'boss'
            ? 'boss'
            : 'hard';
  return computeBalancedQuestRewardsV2(realmIndex, {
    category: mappedCategory,
    difficulty: mappedDiff,
  });
}

/**
 * Stage 11 Realm-Based Progression Quests:
 * - Rich Luyện Khí (realm 0) onboarding/survival/gather/combat/social/cultivation quests
 * - Trúc Cơ → Đăng Tiên (realms 1..9) tied to Story Bible, factions, bosses & exploration
 * All IDs are new and unique (never mutating or deleting legacy quest IDs).
 */
export const STAGE11_QUESTS: QuestDef[] = [
  // === LUYỆN KHÍ (Realm 0) — 8 diverse starter quests ===
  {
    id: 'q_s11_lk_survival_1',
    title: 'An thân lập mệnh',
    type: 'explore',
    description: 'Từ Thanh Khê Thôn di chuyển tới Đại thành Bình An Thành để nắm rõ nhịp sống tu chân giới.',
    goalType: 'visit',
    targetId: 'pham_nhan_thanh',
    targetCount: 1,
    minRealm: 0,
    requiredLocationId: 'pham_nhan_thanh',
    rewards: { ...computeBalancedQuestRewards(0, 'easy'), items: [{ itemId: 'hoi_xuan_dan', qty: 2 }] },
  },
  {
    id: 'q_s11_lk_rumor_inn',
    title: 'Nghe ngóng phong vân',
    type: 'npc',
    description: 'Đặt chân tới phường thị để kết nối nhân mạch và nghe ngóng tung tích cơ duyên.',
    goalType: 'visit',
    targetId: 'phuong_thi',
    targetCount: 1,
    minRealm: 0,
    requiredLocationId: 'phuong_thi',
    rewards: { ...computeBalancedQuestRewards(0, 'easy'), items: [{ itemId: 'tu_khi_dan', qty: 1 }] },
  },
  {
    id: 'q_s11_lk_gather_herb',
    title: 'Thu hái dược liệu sơ cấp',
    type: 'explore',
    description: 'Thu thập linh thảo 2 lần để tự cung cấp nguyên liệu luyện đan.',
    goalType: 'gather',
    targetCount: 2,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'easy'), items: [{ itemId: 'linh_cuc_thao', qty: 3 }] },
  },
  {
    id: 'q_s11_lk_combat_1',
    title: 'Luyện đao thực chiến',
    type: 'bounty',
    description: 'Chiến thắng 1 trận giao đấu với yêu thú hoặc tán tu để kiểm nghiệm công pháp.',
    goalType: 'combat_win',
    targetCount: 1,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'normal'), items: [{ itemId: 'bt_tuc_mach_thao', qty: 1 }] },
  },
  {
    id: 'q_s11_lk_social_npc',
    title: 'Đạo hữu sơ giao',
    type: 'npc',
    description: 'Tạo dựng thiện cảm với 1 tu sĩ bất kỳ lên mức 25 trở lên.',
    goalType: 'npc_relation',
    targetCount: 25,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'easy'), items: [{ itemId: 'thanh_tam_thao', qty: 2 }] },
  },
  {
    id: 'q_s11_lk_cult_stage5',
    title: 'Tích lũy trung kỳ',
    type: 'main',
    description: 'Tu luyện vững vàng đạt tới Luyện Khí tầng 5 để chuẩn bị tranh đoạt tài nguyên.',
    goalType: 'realm',
    targetCount: 5,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'normal'), items: [{ itemId: 'bt_ngu_hanh_lo', qty: 1 }] },
  },
  {
    id: 'q_s11_lk_craft_entry',
    title: 'Khởi đầu bách nghệ',
    type: 'explore',
    description: 'Luyện chế hoặc hợp thành thành công 1 vật phẩm.',
    goalType: 'craft',
    targetCount: 1,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'normal'), items: [{ itemId: 'tinh_thiet', qty: 2 }] },
  },
  {
    id: 'q_s11_lk_prep_foundation',
    title: 'Chuẩn bị Trúc Cơ',
    type: 'main',
    description: 'Đạt Luyện Khí tầng 8 để bắt đầu thu thập Tức Mạch Thảo, Ngũ Hành Linh Lộ và Sơ Giai Yêu Tinh.',
    goalType: 'realm',
    targetCount: 8,
    minRealm: 0,
    rewards: { ...computeBalancedQuestRewards(0, 'hard'), items: [{ itemId: 'bt_yeu_tinh_so_giai', qty: 1 }] },
  },

  // === TRÚC CƠ (Realm 1) ===
  {
    id: 'q_s11_tc_hunt_tiger',
    title: 'Săn lùng Huyết Văn Thanh Hổ',
    type: 'boss',
    description: 'Truy tìm và tiêu diệt Boss lưu động cấp Trúc Cơ hoặc đánh thắng 3 trận thực chiến.',
    goalType: 'combat_win',
    targetCount: 3,
    minRealm: 1,
    layerId: 'tan_tich',
    rewards: { ...computeBalancedQuestRewards(1, 'boss'), items: [{ itemId: 'bt_kim_tam_tinh', qty: 1 }] },
  },
  {
    id: 'q_s11_tc_old_ruin',
    title: 'Dấu vết Cổ Phái',
    type: 'ruin',
    description: 'Khám phá Cổ Tông Đài hoặc vùng di tích Đông Lâm để lần theo Thiên Diễn Đại Trận.',
    goalType: 'visit',
    targetId: 'loc_dl_co_tong_dai',
    targetCount: 1,
    minRealm: 1,
    requiredLocationId: 'loc_dl_co_tong_dai',
    layerId: 'tan_tich',
    rewards: { ...computeBalancedQuestRewards(1, 'story'), items: [{ itemId: 'bt_ngung_dan_chi', qty: 1 }] },
  },
  {
    id: 'q_s11_tc_craft_gear',
    title: 'Rèn đúc linh khí',
    type: 'faction',
    description: 'Hoàn tất 2 lần chế tạo/hợp thành để chuẩn bị cho hành trình Kim Đan.',
    goalType: 'craft',
    targetCount: 2,
    minRealm: 1,
    rewards: { ...computeBalancedQuestRewards(1, 'normal'), items: [{ itemId: 'set_r1_ha_tv_weapon', qty: 1 }] },
  },

  // === KIM ĐAN (Realm 2) ===
  {
    id: 'q_s11_kd_north_march',
    title: 'Bắc tiến Băng Hồ',
    type: 'explore',
    description: 'Đặt chân tới Tuyết Ngân Thành tại Bắc Huyền Băng Vực để dò xét dị biến.',
    goalType: 'visit',
    targetId: 'loc_bh_tuyet_ngan_thanh',
    targetCount: 1,
    minRealm: 2,
    requiredLocationId: 'loc_bh_tuyet_ngan_thanh',
    layerId: 'di_bien',
    rewards: { ...computeBalancedQuestRewards(2, 'story'), items: [{ itemId: 'bt_hoa_anh_ngoc', qty: 1 }] },
  },
  {
    id: 'q_s11_kd_boss_purge',
    title: 'Trấn áp thú triều',
    type: 'boss',
    description: 'Chiến thắng 4 trận tại các vùng nguy hiểm để giữ vững trật tự đại châu.',
    goalType: 'combat_win',
    targetCount: 4,
    minRealm: 2,
    layerId: 'di_bien',
    deadlineDays: 120,
    rewards: { ...computeBalancedQuestRewards(2, 'boss'), items: [{ itemId: 'bt_lan_giap_hon', qty: 1 }] },
  },
  {
    id: 'q_s11_kd_realm_na',
    title: 'Phá đan thành anh',
    type: 'main',
    description: 'Vượt qua tâm ma và thiên kiếp để bước vào cảnh giới Nguyên Anh.',
    goalType: 'realm',
    targetCount: 31,
    minRealm: 2,
    layerId: 'thuong_co',
    rewards: { ...computeBalancedQuestRewards(2, 'story'), items: [{ itemId: 'bt_thien_hon_thao', qty: 1 }] },
  },

  // === NGUYÊN ANH (Realm 3) ===
  {
    id: 'q_s11_na_south_fire',
    title: 'Dị hỏa Nam Viêm',
    type: 'explore',
    description: 'Tiến vào Ốc Đảo Thành ở Nam Viêm Hỏa Vực để truy vết Nghịch Thiên Giả.',
    goalType: 'visit',
    targetId: 'loc_nv_oc_dao_thanh',
    targetCount: 1,
    minRealm: 3,
    requiredLocationId: 'loc_nv_oc_dao_thanh',
    layerId: 'nghich_thien',
    rewards: { ...computeBalancedQuestRewards(3, 'story'), items: [{ itemId: 'bt_phuong_hoa_tuy', qty: 1 }] },
  },
  {
    id: 'q_s11_na_gather_rare',
    title: 'Tích trữ thần thảo',
    type: 'explore',
    description: 'Thu thập tài nguyên 4 lần tại Bắc Huyền hoặc Nam Viêm.',
    goalType: 'gather',
    targetCount: 4,
    minRealm: 3,
    rewards: { ...computeBalancedQuestRewards(3, 'normal'), items: [{ itemId: 'bt_than_vuc_tinh', qty: 1 }] },
  },

  // === HÓA THẦN (Realm 4) ===
  {
    id: 'q_s11_ht_west_sword',
    title: 'Kiếm ý Tây Kim',
    type: 'ruin',
    description: 'Đặt chân tới Kiếm Tông Tây Kim để khám phá bí mật Thủ Thiên Giả.',
    goalType: 'visit',
    targetId: 'loc_tk_kiem_tong',
    targetCount: 1,
    minRealm: 4,
    requiredLocationId: 'loc_tk_kiem_tong',
    layerId: 'thien_dien',
    rewards: { ...computeBalancedQuestRewards(4, 'story'), items: [{ itemId: 'bt_hu_khong_thiet_tinh', qty: 1 }] },
  },
  {
    id: 'q_s11_ht_combat_trial',
    title: 'Thí luyện cổ chiến trường',
    type: 'boss',
    description: 'Đánh bại 5 cường địch để rèn giũa thần vực.',
    goalType: 'combat_win',
    targetCount: 5,
    minRealm: 4,
    layerId: 'thien_dien',
    rewards: { ...computeBalancedQuestRewards(4, 'boss'), items: [{ itemId: 'bt_ma_tuong_hon', qty: 1 }] },
  },

  // === LUYỆN HƯ (Realm 5) ===
  {
    id: 'q_s11_lh_sea_port',
    title: 'Vượt sóng Thương Hải',
    type: 'explore',
    description: 'Cập bến Vạn Tinh Cảng để tìm manh mối về Ngoại Kiếp.',
    goalType: 'visit',
    targetId: 'loc_th_van_tinh_cang',
    targetCount: 1,
    minRealm: 5,
    requiredLocationId: 'loc_th_van_tinh_cang',
    layerId: 'ngoai_kiep',
    rewards: { ...computeBalancedQuestRewards(5, 'story'), items: [{ itemId: 'bt_dung_dao_ngoc', qty: 1 }] },
  },
  {
    id: 'q_s11_lh_realm_up',
    title: 'Thần thân hợp nhất',
    type: 'main',
    description: 'Đột phá cảnh giới Hợp Thể để chống đỡ phong ba biển sâu.',
    goalType: 'realm',
    targetCount: 61,
    minRealm: 5,
    layerId: 'ngoai_kiep',
    rewards: { ...computeBalancedQuestRewards(5, 'story'), items: [{ itemId: 'bt_co_long_tinh_huyet', qty: 1 }] },
  },

  // === HỢP THỂ (Realm 6) ===
  {
    id: 'q_s11_hth_storm_sea',
    title: 'Chinh phục Lôi Bạo Hải Vực',
    type: 'boss',
    description: 'Đánh bại 5 cường địch cấp cao để đoạt lấy tinh huyết cổ long.',
    goalType: 'combat_win',
    targetCount: 5,
    minRealm: 6,
    layerId: 'ngoai_kiep',
    rewards: { ...computeBalancedQuestRewards(6, 'boss'), items: [{ itemId: 'bt_dai_thua_dao_qua', qty: 1 }] },
  },

  // === ĐẠI THỪA (Realm 7) ===
  {
    id: 'q_s11_dt_final_truth',
    title: 'Chân tướng đại trận',
    type: 'hidden',
    description: 'Tiến vào Trảm Tiên Cấm Vực để hoàn tất hồ sơ về Thiên Diễn Đại Trận.',
    goalType: 'visit',
    targetId: 'loc_tk_tram_tien_vuc',
    targetCount: 1,
    minRealm: 7,
    requiredLocationId: 'loc_tk_tram_tien_vuc',
    layerId: 'dai_dao',
    rewards: { ...computeBalancedQuestRewards(7, 'story'), items: [{ itemId: 'bt_thien_kiep_loi_tinh', qty: 1 }] },
  },

  // === ĐỘ KIẾP (Realm 8) ===
  {
    id: 'q_s11_dk_penglai',
    title: 'Tiến vào Bồng Lai',
    type: 'main',
    description: 'Đặt chân tới Bồng Lai Đảo chuẩn bị cho lôi kiếp cuối cùng.',
    goalType: 'visit',
    targetId: 'loc_th_bong_lai_dao',
    targetCount: 1,
    minRealm: 8,
    requiredLocationId: 'loc_th_bong_lai_dao',
    layerId: 'dai_dao',
    rewards: { ...computeBalancedQuestRewards(8, 'story'), items: [{ itemId: 'bt_tien_nguyen_chau', qty: 1 }] },
  },

  // === ĐĂNG TIÊN (Realm 9) ===
  {
    id: 'q_s11_td_ascend',
    title: 'Nghịch thiên phi thăng',
    type: 'main',
    description: 'Chinh phục Phi Thăng Đài, hội tụ Thái Sơ và Đạo Tổ Bản Nguyên để thành tiên.',
    goalType: 'visit',
    targetId: 'loc_th_phi_thang_dai',
    targetCount: 1,
    minRealm: 9,
    requiredLocationId: 'loc_th_phi_thang_dai',
    layerId: 'dai_dao',
    rewards: { ...computeBalancedQuestRewards(9, 'boss'), items: [{ itemId: 'bt_dao_to_ban_nguyen', qty: 1 }] },
  },
];
