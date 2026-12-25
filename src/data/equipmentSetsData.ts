import type {
  CoreStats,
  ElementType,
  EquipSlot,
  EquipmentQuality9,
  EquipmentSetBonusMilestone,
  EquipmentSetDef,
  EquipmentSetSourceType,
  EquipmentSetTier,
  ExtendedStats,
  ItemDef,
  Rarity,
  WeaponArchetype,
} from '../types/game';
import { EQUIP_SLOT_ORDER } from './equipmentData';

interface RealmSetTemplate {
  realmIndex: number;
  realmLabel: string;
  baseScale: number;
  basePrice: number;
  element: ElementType;
  tiers: Record<
    EquipmentSetTier,
    {
      prefix: string;
      name: string;
      archetype: string;
      element: ElementType;
      lore: string;
      primarySources: string[];
      allowedSourceTypes: EquipmentSetSourceType[];
      quality9: EquipmentQuality9;
      rarity: Rarity;
      statMult: number;
      priceMult: number;
      upgradeMatId: string;
      weaponArchetype: WeaponArchetype;
    }
  >;
}

const SLOT_NOUN: Record<EquipSlot, string> = {
  weapon: 'Kiếm',
  offhand: 'Khiên',
  helmet: 'Đạo Quan',
  armor: 'Đạo Bào',
  gloves: 'Hộ Uyển',
  pants: 'Chiến Khố',
  boots: 'Bộ Ngoa',
  necklace: 'Hạng Liên',
  ring_left: 'Linh Giới',
  ring_right: 'Thánh Giới',
  jade: 'Ngọc Bội',
  treasure: 'Hộ Đạo Bảo',
};

const REALM_TEMPLATES: RealmSetTemplate[] = [
  {
    realmIndex: 1,
    realmLabel: 'Trúc Cơ',
    baseScale: 1.0,
    basePrice: 180,
    element: 'Mộc',
    tiers: {
      ha: {
        prefix: 'tv',
        name: 'Thanh Vân',
        archetype: 'Cân bằng tu luyện & sinh tồn',
        element: 'Mộc',
        lore: 'Bộ trang bị nhập môn của tu sĩ Trúc Cơ Đông Lâm, ôn dưỡng linh mạch.',
        primarySources: ['Phường thị', 'Chế tạo', 'Nhiệm vụ Trúc Cơ', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'trung_pham',
        rarity: 'Hoàng',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_tuc_mach_thao',
        weaponArchetype: 'kiem',
      },
      trung: {
        prefix: 'hb',
        name: 'Huyền Bích',
        archetype: 'Phòng ngự & bền bỉ',
        element: 'Thủy',
        lore: 'Trang bị khắc trận hộ thể từ ngọc bích cổ mạch, chịu đòn cực tốt.',
        primarySources: ['Yêu thú tinh anh', 'Đấu giá', 'Chế tạo trung cấp', 'Di tích cổ phái'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'thuong_pham',
        rarity: 'Huyền',
        statMult: 1.2,
        priceMult: 1.65,
        upgradeMatId: 'bt_ngu_hanh_lo',
        weaponArchetype: 'khien',
      },
      thuong: {
        prefix: 'ln',
        name: 'Linh Nghịch',
        archetype: 'Bạo kích & trảm Boss',
        element: 'Phong',
        lore: 'Bộ bảo khí hiếm chỉ rơi từ Boss lưu động hoặc bí cảnh sơ khai.',
        primarySources: ['Boss lưu động Thanh Hổ', 'Bí cảnh Thanh Dược Cốc', 'Boss khu vực Đông Lâm'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'boss'],
        quality9: 'cuc_pham',
        rarity: 'Huyền',
        statMult: 1.42,
        priceMult: 2.5,
        upgradeMatId: 'bt_yeu_tinh_so_giai',
        weaponArchetype: 'phi_kiem',
      },
    },
  },
  {
    realmIndex: 2,
    realmLabel: 'Kim Đan',
    baseScale: 1.85,
    basePrice: 440,
    element: 'Hỏa',
    tiers: {
      ha: {
        prefix: 'xd',
        name: 'Xích Đan',
        archetype: 'Hỏa công & đan đạo',
        element: 'Hỏa',
        lore: 'Trang bị rèn bằng đan hỏa sơ cấp, phù hợp tu sĩ vừa kết Kim Đan.',
        primarySources: ['Phường thị', 'Chế tạo', 'Nhiệm vụ Kim Đan', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'thuong_pham',
        rarity: 'Huyền',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_ngung_dan_chi',
        weaponArchetype: 'dao',
      },
      trung: {
        prefix: 'bt',
        name: 'Băng Tâm',
        archetype: 'Linh lực & tốc độ',
        element: 'Băng',
        lore: 'Trang bị hàn ngọc từ Thiên Băng Hồ giúp điều tức linh lực nhanh chóng.',
        primarySources: ['Thủy yêu Bắc Huyền', 'Đấu giá', 'Chế tạo trung cấp', 'Di tích cổ'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'cuc_pham',
        rarity: 'Huyền',
        statMult: 1.2,
        priceMult: 1.65,
        upgradeMatId: 'bt_kim_tam_tinh',
        weaponArchetype: 'cung',
      },
      thuong: {
        prefix: 'kd',
        name: 'Kim Diễm',
        archetype: 'Ngũ hành & hộ kiếp',
        element: 'Kim',
        lore: 'Thượng phẩm Kim Đan do cường giả luyện đúc, chỉ rơi từ Boss lớn.',
        primarySources: ['Boss lưu động Xích Viêm', 'Bí cảnh Bắc Huyền', 'Boss cốt truyện'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'story_boss', 'boss'],
        quality9: 'linh_khi',
        rarity: 'Địa',
        statMult: 1.44,
        priceMult: 2.55,
        upgradeMatId: 'bt_lan_giap_hon',
        weaponArchetype: 'phi_kiem',
      },
    },
  },
  {
    realmIndex: 3,
    realmLabel: 'Nguyên Anh',
    baseScale: 3.1,
    basePrice: 1050,
    element: 'Lôi',
    tiers: {
      ha: {
        prefix: 'ta',
        name: 'Thái An',
        archetype: 'Dưỡng hồn & ổn định đạo tâm',
        element: 'Thổ',
        lore: 'Trang bị hộ thân giúp nguyên anh mới hình thành không bị ngoại ma xâm nhập.',
        primarySources: ['Phường thị', 'Chế tạo', 'Nhiệm vụ Nguyên Anh', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'cuc_pham',
        rarity: 'Huyền',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_dan_hoa_tinh',
        weaponArchetype: 'phap_truong',
      },
      trung: {
        prefix: 'lt',
        name: 'Lôi Tùng',
        archetype: 'Phản kích & xuyên giáp',
        element: 'Lôi',
        lore: 'Khắc lôi văn phá giáp, từng được trưởng lão Bắc Huyền ưa chuộng.',
        primarySources: ['Yêu thú Hàn Phong', 'Đấu giá', 'Chế tạo cao cấp', 'Di tích Tuyết Vực'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'linh_khi',
        rarity: 'Địa',
        statMult: 1.21,
        priceMult: 1.7,
        upgradeMatId: 'bt_hoa_anh_ngoc',
        weaponArchetype: 'thuong',
      },
      thuong: {
        prefix: 'ah',
        name: 'Anh Hồn',
        archetype: 'Thần hồn & hút sinh lực',
        element: 'Ám',
        lore: 'Trang bị thượng cổ chứa tàn ý Nguyên Anh, chỉ thu được từ Boss và bí cảnh.',
        primarySources: ['Boss lưu động Hàn Sương', 'Bí cảnh Tuyết Nữ', 'Boss khu vực Bắc Huyền'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'boss'],
        quality9: 'bao_khi',
        rarity: 'Địa',
        statMult: 1.44,
        priceMult: 2.6,
        upgradeMatId: 'bt_thien_hon_thao',
        weaponArchetype: 'kiem',
      },
    },
  },
  {
    realmIndex: 4,
    realmLabel: 'Hóa Thần',
    baseScale: 5.0,
    basePrice: 2400,
    element: 'Hỏa',
    tiers: {
      ha: {
        prefix: 'ht',
        name: 'Huyền Thần',
        archetype: 'Cân bằng pháp tắc & tu luyện',
        element: 'Quang',
        lore: 'Giáp trụ chuẩn mực của tu sĩ Hóa Thần tại các thành trì Nam Viêm và Tây Kim.',
        primarySources: ['Phường thị lớn', 'Chế tạo', 'Nhiệm vụ Hóa Thần', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'linh_khi',
        rarity: 'Địa',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_than_vuc_tinh',
        weaponArchetype: 'kiem',
      },
      trung: {
        prefix: 'vl',
        name: 'Vạn Luyện',
        archetype: 'Chiến trận & kháng hiệu ứng',
        element: 'Kim',
        lore: 'Tôi luyện trong chiến trường cổ Tây Kim, kiên cường trước đòn khống chế.',
        primarySources: ['Quái vật Cổ Huyết', 'Đấu giá', 'Chế tạo cao cấp', 'Thiên Cơ Cổ Điện'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'bao_khi',
        rarity: 'Địa',
        statMult: 1.22,
        priceMult: 1.72,
        upgradeMatId: 'bt_phuong_hoa_tuy',
        weaponArchetype: 'kich',
      },
      thuong: {
        prefix: 'ch',
        name: 'Chu Tước',
        archetype: 'Bộc phát hỏa thần & trảm Boss',
        element: 'Hỏa',
        lore: 'Bảo bộ tàn lưu từ di tích Viêm Đế, chỉ có thể đoạt từ Boss cường đại.',
        primarySources: ['Boss lưu động Xích Sa', 'Bí cảnh Thanh Liên Hỏa Trì', 'Boss cốt truyện'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'story_boss', 'boss'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.45,
        priceMult: 2.65,
        upgradeMatId: 'bt_ma_tuong_hon',
        weaponArchetype: 'dao',
      },
    },
  },
  {
    realmIndex: 5,
    realmLabel: 'Luyện Hư',
    baseScale: 8.1,
    basePrice: 5200,
    element: 'Phong',
    tiers: {
      ha: {
        prefix: 'pk',
        name: 'Phá Không',
        archetype: 'Thân pháp & né tránh',
        element: 'Phong',
        lore: 'Trang bị nhẹ như hư vô, hỗ trợ xé không gian di chuyển.',
        primarySources: ['Phường thị lớn', 'Chế tạo', 'Nhiệm vụ Luyện Hư', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'bao_khi',
        rarity: 'Địa',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_hu_khong_thiet_tinh',
        weaponArchetype: 'phi_kiem',
      },
      trung: {
        prefix: 'tc',
        name: 'Thiên Cơ',
        archetype: 'Trận pháp & giảm sát thương',
        element: 'Kim',
        lore: 'Thiết kế của Thiên Cơ Cổ Điện, tự động điều tiết khí thuẫn.',
        primarySources: ['Khôi lỗi Tây Kim', 'Đấu giá', 'Chế tạo cao cấp', 'Di tích Thiên Cơ'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.22,
        priceMult: 1.75,
        upgradeMatId: 'bt_thai_hu_linh_diep',
        weaponArchetype: 'phap_truong',
      },
      thuong: {
        prefix: 'hk',
        name: 'Hư Không Đế',
        archetype: 'Xuyên giáp & đột phá',
        element: 'Lôi',
        lore: 'Thánh giáp khắc hư không đạo văn, chỉ rơi từ Boss lưu động & bí cảnh.',
        primarySources: ['Boss lưu động Kiếm Hồn', 'Bí cảnh Cơ Xá', 'Boss khu vực Tây Kim'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'boss'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.46,
        priceMult: 2.7,
        upgradeMatId: 'bt_tran_van_ban_nguyen',
        weaponArchetype: 'kiem',
      },
    },
  },
  {
    realmIndex: 6,
    realmLabel: 'Hợp Thể',
    baseScale: 13.0,
    basePrice: 11200,
    element: 'Thủy',
    tiers: {
      ha: {
        prefix: 'th',
        name: 'Thương Hải',
        archetype: 'Cân bằng & linh lực dồi dào',
        element: 'Thủy',
        lore: 'Trang bị lưu truyền khắp Vạn Tinh Quần Đảo, điều hòa thân hồn.',
        primarySources: ['Thương cảng Thương Hải', 'Chế tạo', 'Nhiệm vụ Hợp Thể', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'bao_khi',
        rarity: 'Địa',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_dung_dao_ngoc',
        weaponArchetype: 'thuong',
      },
      trung: {
        prefix: 'll',
        name: 'Lưu Ly',
        archetype: 'Hồi phục & kháng kiếp',
        element: 'Quang',
        lore: 'Ánh sáng lưu ly đáy biển ngăn trừ độc tố và ma khí.',
        primarySources: ['Thủy tộc San Hô', 'Đấu giá', 'Chế tạo cao cấp', 'Di tích Hải Uyên'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.22,
        priceMult: 1.75,
        upgradeMatId: 'bt_co_long_tinh_huyet',
        weaponArchetype: 'phap_truong',
      },
      thuong: {
        prefix: 'cl',
        name: 'Cổ Long',
        archetype: 'Bá đạo thể phách & khiên nguy cấp',
        element: 'Lôi',
        lore: 'Long lân kết hợp thiên lôi, chỉ xuất hiện nơi Boss cổ long ngự trị.',
        primarySources: ['Boss lưu động Cổ Long', 'Bí cảnh U Minh Hải Tháp', 'Boss cốt truyện'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'story_boss', 'boss'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.46,
        priceMult: 2.75,
        upgradeMatId: 'bt_linh_van_tam',
        weaponArchetype: 'kich',
      },
    },
  },
  {
    realmIndex: 7,
    realmLabel: 'Đại Thừa',
    baseScale: 20.5,
    basePrice: 23000,
    element: 'Quang',
    tiers: {
      ha: {
        prefix: 'dt',
        name: 'Đạo Tâm',
        archetype: 'Tu luyện & ổn định thần hồn',
        element: 'Quang',
        lore: 'Trang bị của bậc Đại Thừa hộ pháp, giữ tâm bất động giữa thiên uy.',
        primarySources: ['Thương cảng cấp cao', 'Chế tạo', 'Nhiệm vụ Đại Thừa', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_cuu_u_huyen_thuy',
        weaponArchetype: 'kiem',
      },
      trung: {
        prefix: 'hv',
        name: 'Huyền Vũ',
        archetype: 'Thiết bích phòng ngự & phản chấn',
        element: 'Thổ',
        lore: 'Nặng như thái sơn, cản phá cả công kích hủy diệt từ ma tôn.',
        primarySources: ['Cổ thú Hải Uyên', 'Đấu giá', 'Chế tạo đỉnh cấp', 'Trảm Tiên Cấm Vực'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.22,
        priceMult: 1.78,
        upgradeMatId: 'bt_dai_thua_dao_qua',
        weaponArchetype: 'dao',
      },
      thuong: {
        prefix: 'tt',
        name: 'Trảm Tiên',
        archetype: 'Tuyệt sát bạo kích & phá Boss',
        element: 'Kim',
        lore: 'Di vật sót lại từ Trảm Tiên Cấm Vực, tuyệt đối không bán tại phường thị.',
        primarySources: ['Boss lưu động Trảm Tiên', 'Bí cảnh Cửu U', 'Boss cấm địa'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'boss'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.47,
        priceMult: 2.8,
        upgradeMatId: 'bt_van_kiep_phu_core',
        weaponArchetype: 'phi_kiem',
      },
    },
  },
  {
    realmIndex: 8,
    realmLabel: 'Độ Kiếp',
    baseScale: 32.0,
    basePrice: 46000,
    element: 'Lôi',
    tiers: {
      ha: {
        prefix: 'lk',
        name: 'Lôi Kiếp',
        archetype: 'Kháng lôi & phòng thủ kiếp nạn',
        element: 'Lôi',
        lore: 'Trang bị chuyên dụng giúp tu sĩ Độ Kiếp chống đỡ lôi vân liên hoàn.',
        primarySources: ['Phường thị cao giai', 'Chế tạo', 'Nhiệm vụ Độ Kiếp', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'dao_khi',
        rarity: 'Thiên',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_thien_kiep_loi_tinh',
        weaponArchetype: 'thuong',
      },
      trung: {
        prefix: 'bd',
        name: 'Bất Diệt',
        archetype: 'Sinh tồn & hồi phục liên tục',
        element: 'Mộc',
        lore: 'Dệt từ linh khí sinh mệnh, tái sinh khí huyết giữa biển lửa thiên kiếp.',
        primarySources: ['Quái vật Bồng Lai', 'Đấu giá', 'Chế tạo đỉnh cấp', 'Tiên Kinh Các'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.23,
        priceMult: 1.8,
        upgradeMatId: 'bt_bat_diet_than_thao',
        weaponArchetype: 'phap_truong',
      },
      thuong: {
        prefix: 'hd',
        name: 'Hỗn Độn',
        archetype: 'Toàn diện & nghịch thiên độ kiếp',
        element: 'Vô',
        lore: 'Trang bị truyền thuyết hộ đạo chống Cửu Trọng Thiên Kiếp.',
        primarySources: ['Boss lưu động Hỗn Độn', 'Bồng Lai Tiên Vực', 'Boss cốt truyện'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'story_boss', 'boss'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.48,
        priceMult: 2.9,
        upgradeMatId: 'bt_hon_don_hon_an',
        weaponArchetype: 'kiem',
      },
    },
  },
  {
    realmIndex: 9,
    realmLabel: 'Đăng Tiên',
    baseScale: 50.0,
    basePrice: 88000,
    element: 'Quang',
    tiers: {
      ha: {
        prefix: 'bl',
        name: 'Bồng Lai',
        archetype: 'Tiên khí & dưỡng đạo',
        element: 'Quang',
        lore: 'Tiên y chuẩn bị bước lên Phi Thăng Đài, tỏa ánh hào quang thanh khiết.',
        primarySources: ['Tiên phường Bồng Lai', 'Chế tạo tiên đạo', 'Nhiệm vụ Đăng Tiên', 'Thương nhân NPC'],
        allowedSourceTypes: ['shop', 'craft', 'quest', 'npc_trade'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.0,
        priceMult: 1.0,
        upgradeMatId: 'bt_tien_nguyen_chau',
        weaponArchetype: 'phi_kiem',
      },
      trung: {
        prefix: 'ts',
        name: 'Thái Sơ',
        archetype: 'Ngũ hành hỗn nguyên & tốc độ tối thượng',
        element: 'Vô',
        lore: 'Ngưng tụ từ tiên khí thái sơ, vượt ngoài phạm trù phàm nhân.',
        primarySources: ['Thủ hộ tiên đảo', 'Đấu giá truyền thuyết', 'Chế tạo tiên đạo', 'Di tích tiên giới'],
        allowedSourceTypes: ['monster', 'auction', 'craft', 'ruin'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.24,
        priceMult: 1.85,
        upgradeMatId: 'bt_thai_so_chi_tinh',
        weaponArchetype: 'phap_truong',
      },
      thuong: {
        prefix: 'td',
        name: 'Thiên Đạo',
        archetype: 'Tối thượng nghịch thiên & chưởng đạo',
        element: 'Lôi',
        lore: 'Bộ thần trang chí tôn chỉ rơi từ Boss Đăng Tiên và trận chiến cuối cùng.',
        primarySources: ['Boss lưu động Thiên Đạo', 'Phi Thăng Đài', 'Boss cốt truyện cuối'],
        allowedSourceTypes: ['roaming_boss', 'secret_realm', 'story_boss', 'boss'],
        quality9: 'tien_khi',
        rarity: 'Tiên',
        statMult: 1.5,
        priceMult: 3.0,
        upgradeMatId: 'bt_dao_to_ban_nguyen',
        weaponArchetype: 'kiem',
      },
    },
  },
];

function computeSlotStats(slot: EquipSlot, scale: number): { core: Partial<CoreStats>; ext: ExtendedStats } {
  const s = (n: number) => Math.max(1, Math.round(n * scale));
  switch (slot) {
    case 'weapon':
      return { core: { atk: s(18), spd: s(2.5) }, ext: { critPct: Math.min(18, Math.round(2 + scale * 0.35)), accPct: 4 } };
    case 'offhand':
      return { core: { def: s(14), maxHp: s(55) }, ext: { critResPct: Math.min(14, Math.round(2 + scale * 0.28)) } };
    case 'helmet':
      return { core: { def: s(9), spiritSense: s(5), maxMp: s(35) }, ext: { statusResPct: Math.min(16, Math.round(2 + scale * 0.3)) } };
    case 'armor':
      return { core: { def: s(16), maxHp: s(95) }, ext: { elementResPct: Math.min(16, Math.round(2 + scale * 0.3)) } };
    case 'gloves':
      return { core: { atk: s(9), def: s(6) }, ext: { armorPenPct: Math.min(16, Math.round(2 + scale * 0.28)) } };
    case 'pants':
      return { core: { def: s(11), maxHp: s(65), spd: s(1.5) }, ext: { evaPct: Math.min(14, Math.round(2 + scale * 0.25)) } };
    case 'boots':
      return { core: { spd: s(6), def: s(5) }, ext: { evaPct: Math.min(16, Math.round(3 + scale * 0.28)) } };
    case 'necklace':
      return { core: { maxMp: s(65), spiritSense: s(4), atk: s(4) }, ext: { skillDmgPct: Math.min(18, Math.round(2 + scale * 0.3)) } };
    case 'ring_left':
      return { core: { atk: s(8), maxMp: s(30) }, ext: { critPct: Math.min(12, Math.round(1.5 + scale * 0.22)) } };
    case 'ring_right':
      return { core: { atk: s(7), def: s(5), luck: s(2) }, ext: { elementDmgPct: Math.min(16, Math.round(2 + scale * 0.28)) } };
    case 'jade':
      return { core: { comprehension: s(3), maxMp: s(45) }, ext: { cultivationPct: Math.min(15, Math.round(2 + scale * 0.2)) } };
    case 'treasure':
      return { core: { maxHp: s(85), def: s(10), spiritSense: s(4) }, ext: { tribulationResistPct: Math.min(18, Math.round(2 + scale * 0.3)) } };
  }
}

function buildMilestones(
  tierName: string,
  tier: EquipmentSetTier,
  realmIndex: number,
  scale: number
): [
  EquipmentSetBonusMilestone,
  EquipmentSetBonusMilestone,
  EquipmentSetBonusMilestone,
  EquipmentSetBonusMilestone,
] {
  const tierFactor = tier === 'ha' ? 1.0 : tier === 'trung' ? 1.2 : 1.45;
  const s = (n: number) => Math.max(2, Math.round(n * scale * tierFactor));
  const m3: EquipmentSetBonusMilestone = {
    requiredPieces: 3,
    name: `${tierName} · Khởi Thế (3/12)`,
    description: `ATK +${s(10)}, DEF +${s(8)}, Sinh mệnh +${s(75)}`,
    coreStats: { atk: s(10), def: s(8), maxHp: s(75) },
  };
  const m6: EquipmentSetBonusMilestone = {
    requiredPieces: 6,
    name: `${tierName} · Thông Mạch (6/12)`,
    description:
      tier === 'ha'
        ? `Tu luyện +${6 + realmIndex}% · Kháng hiệu ứng +${5 + realmIndex}%`
        : tier === 'trung'
          ? `ST kỹ năng +${8 + realmIndex}% · Giảm ST nhận +${4 + Math.floor(realmIndex / 2)}%`
          : `Bạo kích +${6 + realmIndex}% · ST lên Boss +${8 + realmIndex}%`,
    extendedStats:
      tier === 'ha'
        ? { cultivationPct: 6 + realmIndex, statusResPct: 5 + realmIndex }
        : tier === 'trung'
          ? { skillDmgPct: 8 + realmIndex, elementResPct: 5 + realmIndex }
          : { critPct: 6 + realmIndex, armorPenPct: 6 + realmIndex },
    special:
      tier === 'ha'
        ? { kind: 'cultivation_pct', value: 6 + realmIndex }
        : tier === 'trung'
          ? { kind: 'dmg_reduction_pct', value: 4 + Math.floor(realmIndex / 2) }
          : { kind: 'boss_dmg_pct', value: 8 + realmIndex, condition: 'Mục tiêu Boss' },
  };
  const m9: EquipmentSetBonusMilestone = {
    requiredPieces: 9,
    name: `${tierName} · Đạo Vận (9/12)`,
    description:
      tier === 'ha'
        ? `HP +${s(180)}, MP +${s(120)} · Kháng kiếp +${5 + realmIndex}%`
        : tier === 'trung'
          ? `ATK +${s(24)}, SPD +${s(6)} · Hồi chiêu 4 lượt: Hấp huyết ${5 + Math.floor(realmIndex / 2)}%`
          : `ATK +${s(32)}, Thần thức +${s(10)} · Khi HP < 35%: Tạo khiên ${14 + realmIndex}% Max HP (hồi 5 lượt)`,
    coreStats:
      tier === 'ha'
        ? { maxHp: s(180), maxMp: s(120) }
        : tier === 'trung'
          ? { atk: s(24), spd: s(6) }
          : { atk: s(32), spiritSense: s(10) },
    extendedStats:
      tier === 'ha'
        ? { tribulationResistPct: 5 + realmIndex }
        : tier === 'trung'
          ? { lifestealPct: 4 + Math.floor(realmIndex / 2) }
          : { critDmgPct: 12 + realmIndex * 2 },
    special:
      tier === 'ha'
        ? { kind: 'tribulation_ward', value: 5 + realmIndex }
        : tier === 'trung'
          ? { kind: 'lifesteal_pulse', value: 5 + Math.floor(realmIndex / 2), cooldownTurns: 4 }
          : { kind: 'low_hp_shield', value: 14 + realmIndex, condition: 'HP < 35%', cooldownTurns: 5 },
  };
  const m12: EquipmentSetBonusMilestone = {
    requiredPieces: 12,
    name: `${tierName} · Viên Mãn (12/12)`,
    description:
      tier === 'ha'
        ? `Đột phá +${3 + Math.floor(realmIndex / 3)}% · Toàn thuộc tính chiến đấu +${s(18)}`
        : tier === 'trung'
          ? `Ổn định thần hồn · Lượt đầu +${12 + realmIndex}% sát thương (hồi 6 lượt)`
          : `Chân Ý Thượng Cấp · ST Boss +${12 + realmIndex}%, Giảm ST nhận ${7 + Math.floor(realmIndex / 2)}%, Kháng kiếp +${8 + realmIndex}%`,
    coreStats: { atk: s(18), def: s(18), maxHp: s(220), maxMp: s(140) },
    extendedStats:
      tier === 'ha'
        ? { cultivationPct: 6, statusResPct: 6 }
        : tier === 'trung'
          ? { elementDmgPct: 8 + realmIndex, critResPct: 6 + realmIndex }
          : { tribulationResistPct: 8 + realmIndex, skillDmgPct: 10 + realmIndex },
    special:
      tier === 'ha'
        ? { kind: 'breakthrough_pct', value: 3 + Math.floor(realmIndex / 3) }
        : tier === 'trung'
          ? { kind: 'first_turn_surge', value: 12 + realmIndex, condition: 'Lượt 1', cooldownTurns: 6 }
          : { kind: 'dmg_reduction_pct', value: 7 + Math.floor(realmIndex / 2) },
  };

  return [m3, m6, m9, m12];
}

const TIER_LABEL: Record<EquipmentSetTier, string> = {
  ha: 'Hạ cấp',
  trung: 'Trung cấp',
  thuong: 'Thượng cấp',
};

const generatedSets: EquipmentSetDef[] = [];
const generatedItems: ItemDef[] = [];

for (const tmpl of REALM_TEMPLATES) {
  for (const tier of ['ha', 'trung', 'thuong'] as EquipmentSetTier[]) {
    const t = tmpl.tiers[tier];
    const setId = `set_r${tmpl.realmIndex}_${tier}_${t.prefix}`;
    const totalScale = tmpl.baseScale * t.statMult;
    const pieceIds: string[] = [];

    for (const slot of EQUIP_SLOT_ORDER) {
      const itemId = `${setId}_${slot}`;
      pieceIds.push(itemId);
      const { core, ext } = computeSlotStats(slot, totalScale);
      const slotName = SLOT_NOUN[slot];
      const safeWeaponArchetype: WeaponArchetype =
        slot === 'weapon'
          ? (t.weaponArchetype === ('khiem' as WeaponArchetype) ? 'kiem' : t.weaponArchetype)
          : slot === 'offhand'
            ? 'khien'
            : slot === 'ring_left' || slot === 'ring_right'
              ? 'nhan'
              : slot === 'jade'
                ? 'ngoc_boi'
                : slot === 'treasure'
                  ? 'ho_than'
                  : 'giap';

      const slotPriceMult = slot === 'weapon' || slot === 'armor' || slot === 'treasure' ? 1.25 : 0.92;
      const price = Math.round(tmpl.basePrice * t.priceMult * slotPriceMult);
      const primarySourceType = t.allowedSourceTypes[0];

      generatedItems.push({
        id: itemId,
        name: `${t.name} ${slotName}`,
        category: 'phap_bao',
        rarity: t.rarity,
        price,
        description: `[Bộ ${t.name} · ${TIER_LABEL[tier]} · ${tmpl.realmLabel}] ${t.lore}`,
        lore: t.lore,
        equipSlot: slot,
        acceptDualRing: slot === 'ring_left' || slot === 'ring_right',
        weaponArchetype: safeWeaponArchetype,
        equipmentQuality9: t.quality9,
        element: t.element,
        minRealm: tmpl.realmIndex,
        recommendedRealm: tmpl.realmIndex,
        effectiveMaxRealm: Math.min(9, tmpl.realmIndex + 2),
        maxDurability: 95 + tmpl.realmIndex * 28 + (tier === 'thuong' ? 40 : tier === 'trung' ? 20 : 0),
        maxSockets: tmpl.realmIndex >= 5 ? 3 : tmpl.realmIndex >= 3 ? 2 : 1,
        statBonus: core,
        extendedStats: ext,
        setId,
        setTier: tier,
        setSourceType: primarySourceType,
        upgradeMaterialId: t.upgradeMatId,
        acquisitionSources: t.primarySources,
      });
    }

    generatedSets.push({
      id: setId,
      name: `${t.name} (${tmpl.realmLabel})`,
      realmIndex: tmpl.realmIndex,
      tier,
      tierLabel: TIER_LABEL[tier],
      element: t.element,
      archetype: t.archetype,
      lore: t.lore,
      primarySources: t.primarySources,
      allowedSourceTypes: t.allowedSourceTypes,
      pieceIds,
      milestones: buildMilestones(t.name, tier, tmpl.realmIndex, tmpl.baseScale),
    });
  }
}

export const EQUIPMENT_SETS: EquipmentSetDef[] = generatedSets;
export const EQUIPMENT_SET_ITEMS: ItemDef[] = generatedItems;

export const EQUIPMENT_SET_MAP: Record<string, EquipmentSetDef> = Object.fromEntries(
  EQUIPMENT_SETS.map((s) => [s.id, s])
);

export const EQUIPMENT_SET_ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(
  EQUIPMENT_SET_ITEMS.map((i) => [i.id, i])
);

export function registerExternalEquipmentSets(
  sets: EquipmentSetDef[],
  items: ItemDef[]
): void {
  for (const s of sets) {
    if (EQUIPMENT_SET_MAP[s.id]) continue;
    EQUIPMENT_SETS.push(s);
    EQUIPMENT_SET_MAP[s.id] = s;
  }
  for (const it of items) {
    if (EQUIPMENT_SET_ITEM_MAP[it.id]) continue;
    EQUIPMENT_SET_ITEMS.push(it);
    EQUIPMENT_SET_ITEM_MAP[it.id] = it;
  }
}

