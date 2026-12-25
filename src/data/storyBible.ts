// ============================================================================
// STAGE 7 – STORY BIBLE, WORLD LORE, ORIGINS & FATE BOONS
// Anchored strictly to the canonical 5 continents, 25 regions, 109 locations,
// existing sects/factions, and NPCs of NGHỊCH THIÊN TU TIÊN.
// Philosophy: "Thiên địa có quy tắc của Thiên địa. Chúng sinh có con đường của
// chúng sinh. Không ai sinh ra đã được định sẵn là nhân vật chính."
// ============================================================================

import type {
  CoreStats,
  FateBoonId,
  NarrativeOriginId,
  StoryEraId,
  StoryLayerId,
} from '../types/game';

export interface StoryEraDef {
  id: StoryEraId;
  order: number;
  name: string;
  timeframe: string;
  context: string;
  keyEvents: string[];
  prominentForces: string[];
  keyFigures: string[];
  legacy: string;
  unsolvedMysteries: string[];
}

export interface StoryLayerDef {
  id: StoryLayerId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  themeColor: string;
  relatedLocations: string[];
  hintWhenHidden: string;
}

export interface StoryClueDef {
  id: string;
  layerId: StoryLayerId;
  title: string;
  defaultTruthLevel: 'rumor' | 'suspected' | 'verified';
  summary: string;
  sourceHint: string;
  contradictsClueId?: string;
}

export interface FactionLoreDef {
  id: string;
  name: string;
  continentId: string;
  hqLocationId: string;
  alignment: 'Chính đạo' | 'Trung lập' | 'Ma đạo';
  history: string;
  goal: string;
  powerStructure: string;
  allies: string[];
  rivals: string[];
  coreResources: string[];
  internalSecret: string;
  internalConflict: string;
  joinCondition: string;
  playerInfluencePaths: string[];
  linkedSectId?: string;
  linkedNpcIds: string[];
}

export interface NarrativeOriginDef {
  id: NarrativeOriginId;
  name: string;
  linkedLegacyOriginId: string; // Maps seamlessly to existing ORIGINS
  spawnLocationId: string;
  summary: string;
  startingCircumstance: string;
  familyOrTies: string;
  startingStonesDelta: number;
  statDelta: Partial<CoreStats>;
  startingItems: { itemId: string; qty: number }[];
  advantages: string[];
  disadvantages: string[];
  relatedNpcIds: string[];
  originQuestId: string;
  discoverableSecret: string;
}

export interface FateBoonDef {
  id: FateBoonId;
  name: string;
  subtitle: string;
  originLore: string;
  actualAbility: string;
  limits: string;
  costOrRisk: string;
  growthCondition: string;
  unsolvedSecret: string;
  relatedQuestId?: string;
  initialStatBonus?: Partial<CoreStats>;
  initialItems?: { itemId: string; qty: number }[];
  initialFlag?: string;
}

// ---------------------------------------------------------------------------
// 1. SIX HISTORICAL ERAS
// ---------------------------------------------------------------------------
export const STORY_ERAS: StoryEraDef[] = [
  {
    id: 'hong_mong',
    order: 1,
    name: 'Hồng Mông Kỷ',
    timeframe: 'Không thể khảo chứng',
    context: 'Thiên địa chưa phân thanh trọc, linh khí nguyên thủy cuồn cuộn giữa hỗn mang vô biên.',
    keyEvents: [
      'Bản nguyên thiên địa tự ngưng kết thành ngũ hành quy tắc.',
      'Những dị象 đầu tiên tách rời mặt đất và biển sao Thương Hải.',
    ],
    prominentForces: ['Tiên Linh Cổ Mạch (truyền thuyết)', 'Nguyên Thủy Hung Thú'],
    keyFigures: ['Hỗn Độn Sơ Linh (chưa rõ thực hư)'],
    legacy: 'Đá mảnh Hồng Mông và dị hỏa sơ khai ẩn dưới lõi Nam Viêm và đáy Thương Hải.',
    unsolvedMysteries: [
      'Vì sao quy tắc thiên địa lại mang dấu vết nhân tạo giống một trận bàn khổng lồ?',
    ],
  },
  {
    id: 'thai_co',
    order: 2,
    name: 'Thái Cổ Kỷ',
    timeframe: 'Ước tính trên trăm vạn năm trước',
    context: 'Yêu tộc, Long tộc và Thủy tộc thống trị ngũ đại châu. Nhân tộc còn nhỏ yếu, sống nương tựa theo linh mạch.',
    keyEvents: [
      'Thái Cổ Long Đình chế ngự Thương Hải Vô Biên.',
      'Yêu Hoàng và Huyền Băng Cổ Thần phân chia Bắc Huyền — Đông Lâm.',
      'Bắt đầu xuất hiện những tu sĩ Nhân tộc đầu tiên mượn trận văn ngộ đạo.',
    ],
    prominentForces: ['Thái Cổ Long Đình', 'Vạn Yêu Cổ Triều', 'Huyền Băng Cổ Điện'],
    keyFigures: ['Thương Hải Cổ Long', 'Vĩnh Đống Cổ Thần'],
    legacy: 'Thâm Hải Long Mộ, Băng Phong Cổ Thành và huyết mạch linh thú cổ đại.',
    unsolvedMysteries: [
      'Thái Cổ Long Đình sụp đổ vì nội chiến hay vì "Thiên Ngoại Họa" đầu tiên?',
    ],
  },
  {
    id: 'thuong_co',
    order: 3,
    name: 'Thượng Cổ Kỷ',
    timeframe: 'Ba mươi vạn đến mười vạn năm trước',
    context: 'Đỉnh cao đạo thống tu tiên. Hàng loạt đại năng đồng tâm dựng nên Thiên Diễn Đại Trận để chặn tai họa Ngoại Vực và điều hòa linh khí.',
    keyEvents: [
      'Dựng năm Trận Nhãn Ngũ Châu nối liền Đông Lâm, Bắc Huyền, Nam Viêm, Tây Kim và Thương Hải.',
      'Lập nên Thiên Đạo Quy Ước — ranh giới giữa phòng hộ thế giới và trói buộc phi thăng.',
      'Tiên Kinh Các và Viêm Đế Cổ Điện đạt đến đỉnh phong đan đạo — khí đạo.',
    ],
    prominentForces: ['Thượng Cổ Thiên Diễn Minh', 'Vạn Kiếm Cổ Tông', 'Viêm Đế Hỏa Điện', 'Thiên Cơ Cổ Các'],
    keyFigures: ['Thiên Cơ Lão Tổ (tiền thân)', 'Viêm Đế', 'Vạn Kiếm Đế Tôn'],
    legacy: 'Kiếm Bi Thần Quật, Viêm Đế Cổ Điện, Tiên Kinh Tàn Các và các tàn quyển trận đồ.',
    unsolvedMysteries: [
      'Ai là người đầu tiên sửa đổi trận nhãn để hấp thu ngược bản nguyên tu sĩ phi thăng?',
    ],
  },
  {
    id: 'dai_kiep',
    order: 4,
    name: 'Đại Kiếp Kỷ',
    timeframe: 'Khoảng năm vạn năm trước',
    context: 'Hai phe Nghịch Thiên Giả và Thủ Thiên Giả khai chiến toàn diện. Núi sông vỡ vụn, biển lớn nuốt chửng nhiều linh mạch thượng phẩm.',
    keyEvents: [
      'Trận đại chiến Tây Kim Chiến Khư chém nát ba đại kiếm tông.',
      'Bắc Huyền bị băng phong vĩnh cửu để trấn áp vết nứt Ngoại Vực.',
      'Đường phi thăng bị phong tỏa một phần; hàng loạt đại năng vẫn lạc hóa thành tàn hồn.',
    ],
    prominentForces: ['Nghịch Thiên Minh', 'Thủ Thiên Điện', 'U Minh Ma Triều'],
    keyFigures: ['Vạn Kiếp Ma Tôn', 'Huyền Âm Chân Nhân', 'Phi Thăng Đạo Chủ (tiền nhiệm)'],
    legacy: 'Các cấm địa tại 5 đại châu, Tàn Hồn cổ tu và vô số mảnh vỡ pháp bảo (Fragments).',
    unsolvedMysteries: [
      'Phe Nghịch Thiên thực sự thất bại, hay đã bí mật để lại mồi lửa chờ người đời sau?',
    ],
  },
  {
    id: 'tan_co',
    order: 5,
    name: 'Tàn Cổ Kỷ',
    timeframe: 'Mười ngàn đến hai ngàn năm trước',
    context: 'Linh khí suy thoái chậm rãi, tông môn thượng cổ tan rã thành các môn phái và thế gia vừa và nhỏ của hiện tại.',
    keyEvents: [
      'Thanh Vân Tông lập sơn môn trên mảnh linh mạch sót lại của Đông Lâm.',
      'Huyết Nguyệt Minh trỗi dậy từ mạng lưới thương hội và ám vệ phường thị.',
      'Huyền Băng Tông và Xích Viêm Tông thiết lập biên giới kiểm soát Bắc Huyền và Nam Viêm.',
    ],
    prominentForces: ['Thanh Vân Tông (sơ lập)', 'Huyết Nguyệt Minh', 'Thạch Gia Bảo', 'Vạn Tinh Minh'],
    keyFigures: ['Thanh Vân Khai Sơn Tổ Sư', 'Bạch Lão Trận Sư (tiền bối)'],
    legacy: 'Hệ thống truyền tống liên châu dang dở và các bí cảnh mở theo chu kỳ.',
    unsolvedMysteries: [
      'Vì sao các bí cảnh lại đồng loạt mở rộng chu kỳ gần đây như đang chờ đợi một biến cố?',
    ],
  },
  {
    id: 'hien_dai',
    order: 6,
    name: 'Hiện Đại Kỷ',
    timeframe: 'Thời điểm hiện tại (Năm 1 trở đi)',
    context: 'Thế giới vận hành tự nhiên giữa tranh đoạt tài nguyên, tông môn đại chiến và những lời đồn về Thiên Diễn Đại Trận rục rịch biến dị.',
    keyEvents: [
      'Linh triều biến động bất thường tại các khu vực cổ tích.',
      'Những mảnh bia cổ và tàn quyển xuất hiện dày đặc hơn tại phường thị và đấu giá.',
      'Không ai được định sẵn là anh hùng — mọi tu sĩ đều chỉ là một biến số trong thời cuộc.',
    ],
    prominentForces: ['Thanh Vân Tông', 'Huyết Nguyệt Minh', 'Huyền Băng Tông', 'Xích Viêm Tông', 'Thiên Kiếm Thành', 'Vạn Tinh Minh'],
    keyFigures: ['Cố Thanh Dương', 'Bạch Liên Tiên Tử', 'Tuyết Linh Tiên Tử', 'Viêm Chấn Thiên', 'Vân Hư Tiên Cô'],
    legacy: 'Vận mệnh đại châu đang ở thế giằng co — duy trì, phá bỏ hay cải tạo đều có cái giá không thể đảo ngược.',
    unsolvedMysteries: [
      'Liệu Thiên Diễn Đại Trận sụp đổ là giải thoát cho chúng sinh, hay mở toang cánh cửa cho Ngoại Kiếp?',
    ],
  },
];

// ---------------------------------------------------------------------------
// 2. CENTRAL MYSTERY – THIÊN DIỄN ĐẠI TRẬN
// ---------------------------------------------------------------------------
export const THIEN_DIEN_LORE = {
  title: 'Thiên Diễn Đại Trận',
  summary:
    'Thiên Đạo không hẳn là một vị thần có thiện ác. Nó giống một hệ thống quy tắc khổng lồ do các đại năng Thượng Cổ dựng lên để ngăn Ngoại Vực xâm thực, ổn định linh khí và điều tiết bản nguyên ngũ đại châu.',
  dilemma:
    'Sau hàng vạn năm vận hành, đại trận biến dị: bắt đầu siết chặt đường phi thăng và hút ngược bản nguyên của cường giả. Phá hủy trận pháp giải phóng chúng sinh nhưng làm mất lớp khiên hộ thế; duy trì trận pháp bảo vệ thế giới nhưng giam cầm đại đạo; cải tạo trận pháp đòi hỏi tri thức thượng cổ và cái giá khôn lường.',
  factionsPhilosophy: [
    {
      stance: 'nghich_thien' as const,
      name: 'Nghịch Thiên Giả',
      argument: 'Một lồng giam dù mạ vàng cũng vẫn là lồng giam. Tha thà đón Ngoại Kiếp để giành lấy tự do thực sự còn hơn làm nhiên liệu cho đại trận.',
      flaw: 'Nếu phá trận mà chưa có phương án thay thế, phàm nhân và tu sĩ bậc thấp sẽ là những kẻ chết đầu tiên.',
    },
    {
      stance: 'thu_thien' as const,
      name: 'Thủ Thiên Giả',
      argument: 'Không có Thiên Diễn Đại Trận, ngũ đại châu đã tan rã từ thời Đại Kiếp. Giới hạn phi thăng là cái giá cần thiết để bảo tồn sinh cơ.',
      flaw: 'Bảo thủ quá mức khiến linh khí ngày càng cạn kiệt; trận pháp rồi cũng sẽ tự vỡ hoặc nuốt chửng tất cả.',
    },
    {
      stance: 'cai_tao' as const,
      name: 'Cải Thiên Giả (Đạo Thứ Ba)',
      argument: 'Dùng tri thức Ngũ Châu tái cấu trúc các Trận Nhãn, tách chức năng phòng hộ khỏi xiềng xích trói buộc bản nguyên.',
      flaw: 'Vô cùng khó khăn, đòi hỏi manh mối nhiều tầng và sự hợp tác (hoặc trả giá đắt) với các thế lực vốn nghi kỵ lẫn nhau.',
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. SEVEN DISCOVERY LAYERS (NON-LINEAR, NOT FORCED CHAPTERS)
// ---------------------------------------------------------------------------
export const STORY_LAYERS: StoryLayerDef[] = [
  {
    id: 'tan_tich',
    order: 1,
    name: 'Tàn Tích',
    subtitle: 'Dấu vết người đi trước',
    description: 'Những mảnh bia vỡ, pháp khí hỏng và lời đồn tại Đông Lâm chỉ ra rằng thế giới hiện tại được dựng trên tro tàn của một kỷ nguyên vĩ đại hơn nhiều.',
    themeColor: '#c8ba9f',
    relatedLocations: ['loc_dl_co_tong_dai', 'di_tich', 'pham_nhan_thanh'],
    hintWhenHidden: 'Khảo sát Cổ Tông Phế Điện, Thái Cổ Di Tích hoặc hỏi chuyện tu sĩ bản địa.',
  },
  {
    id: 'di_bien',
    order: 2,
    name: 'Dị Biến',
    subtitle: 'Linh khí mất cân bằng',
    description: 'Bí cảnh lệch chu kỳ, thú triều bất thường và linh mạch suy kiệt không còn là ngẫu nhiên mà đều hướng về các điểm nút cổ trận.',
    themeColor: '#4fd1b0',
    relatedLocations: ['u_minh_lam', 'bi_canh', 'loc_bh_tuyet_ngan_thanh'],
    hintWhenHidden: 'Quan sát biến động thế giới, săn thú triều hoặc thâm nhập các bí cảnh.',
  },
  {
    id: 'thuong_co',
    order: 3,
    name: 'Thượng Cổ',
    subtitle: 'Ngũ châu trận nhãn',
    description: 'Năm đại châu từng liên kết thành một đại trận thống nhất thời Thượng Cổ. Mỗi di tích lớn đều chứa một phần sơ đồ hoặc bí mật bảo vệ trận nhãn.',
    themeColor: '#d4a853',
    relatedLocations: ['loc_bh_bang_thanh_khuc', 'loc_nv_viem_de_dien', 'loc_tk_kiem_bi_di_tich'],
    hintWhenHidden: 'Giải mã di tích tại Bắc Huyền, Nam Viêm hoặc Tây Kim.',
  },
  {
    id: 'nghich_thien',
    order: 4,
    name: 'Nghịch Thiên',
    subtitle: 'Vết sẹo Đại Kiếp',
    description: 'Đại Kiếp không chỉ là cuộc chiến chính – tà. Nó là nội chiến giữa những kẻ muốn phá vỡ và những kẻ muốn giữ lại trật tự do đại năng lập ra.',
    themeColor: '#df6464',
    relatedLocations: ['cam_dia', 'loc_tk_ma_phong_linh', 'loc_bh_vinh_dong_uyen'],
    hintWhenHidden: 'Tiếp cận Cố Thanh Dương, cấm địa hoặc tàn hồn từ thời Đại Kiếp.',
  },
  {
    id: 'thien_dien',
    order: 5,
    name: 'Thiên Diễn',
    subtitle: 'Sự thật sau Thiên Đạo',
    description: 'Thiên Diễn Đại Trận hấp thu bản nguyên người phi thăng để vá những lỗ hổng vô hình — nhưng quyền lực kiểm soát nó lại bị tha hóa theo thời gian.',
    themeColor: '#a78bfa',
    relatedLocations: ['loc_tk_co_xa_bi_canh', 'loc_th_luu_ly_cung'],
    hintWhenHidden: 'Chạm tới Thiên Cơ Mê Cung hoặc nối liền các manh mối Thượng Cổ & Nghịch Thiên.',
  },
  {
    id: 'ngoai_kiep',
    order: 6,
    name: 'Ngoại Kiếp',
    subtitle: 'Bóng tối ngoài giới',
    description: 'Nỗi sợ của Thủ Thiên Giả không hoàn toàn bịa đặt. Phía ngoài lớp màn bảo hộ thực sự tồn tại những vết rạn không gian và tai họa Ngoại Vực.',
    themeColor: '#38bdf8',
    relatedLocations: ['loc_th_u_minh_hai_thap', 'loc_bh_vinh_dong_uyen'],
    hintWhenHidden: 'Điều tra Trấn Uyên Hải Tháp và những vết nứt sâu dưới Thương Hải.',
  },
  {
    id: 'dai_dao',
    order: 7,
    name: 'Đại Đạo',
    subtitle: 'Lựa chọn của chính ngươi',
    description: 'Không ai bắt ngươi phải chọn đúng hay sai. Phá trận, thủ trận, cải tạo, xưng bá hay ẩn cư vô danh đều là con đường có thật.',
    themeColor: '#f2d99b',
    relatedLocations: ['loc_th_tien_kinh_cac', 'loc_th_phi_thang_dai'],
    hintWhenHidden: 'Đạt cảnh giới cao hoặc nắm giữ đủ chân tướng từ các tầng bí mật.',
  },
];

// ---------------------------------------------------------------------------
// 4. STORY CLUES LIBRARY (MIX OF RUMOR, SUSPECTED & VERIFIED TRUTH)
// ---------------------------------------------------------------------------
export const STORY_CLUE_DEFS: Record<string, StoryClueDef> = {
  clue_tan_tich_bia: {
    id: 'clue_tan_tich_bia',
    layerId: 'tan_tich',
    title: 'Bia đá khắc ngược trên Cổ Tông',
    defaultTruthLevel: 'suspected',
    summary: 'Các trận văn ở Cổ Tông Phế Điện không hướng vào trong tụ linh mà quay ngược ra ngoài như thể đang kìm giữ thứ gì đó dưới lòng đất.',
    sourceHint: 'Khảo sát Cổ Tông Phế Điện hoặc nói chuyện với Bạch Lão Trận Sư.',
  },
  clue_rumor_thien_dao: {
    id: 'clue_rumor_thien_dao',
    layerId: 'tan_tich',
    title: 'Lời đồn: Thiên Đạo giáng phạt kẻ nghịch thiên',
    defaultTruthLevel: 'rumor',
    summary: 'Dân gian truyền tai nhau rằng Đại Kiếp năm xưa do ma tu phá hoại nên Thiên Đạo nổi giận. (Thông tin dân gian — chưa được kiểm chứng!)',
    sourceHint: 'Nghe kể tại phường thị Bình An Thành.',
    contradictsClueId: 'clue_dai_kiep_su_that',
  },
  clue_di_bien_mach: {
    id: 'clue_di_bien_mach',
    layerId: 'di_bien',
    title: 'Dòng chảy linh mạch lệch nhịp',
    defaultTruthLevel: 'suspected',
    summary: 'Ba đợt suy kiệt linh mạch gần đây đều trùng chu kỳ mở của các bí cảnh cổ tại Đông Lâm và Bắc Huyền.',
    sourceHint: 'Theo dõi biến động thế giới hoặc khảo sát U Minh Yêu Lâm.',
  },
  clue_thuong_co_ngu_chau: {
    id: 'clue_thuong_co_ngu_chau',
    layerId: 'thuong_co',
    title: 'Sơ đồ Ngũ Châu Trận Nhãn',
    defaultTruthLevel: 'verified',
    summary: 'Năm đại châu nối nhau bằng một mạch trận cổ vạn dặm: Đông Lâm sinh mộc dưỡng mạch, Bắc Huyền phong ấn hàn khí, Nam Viêm luyện hóa tạp chất, Tây Kim trảm phá kiếp lực, Thương Hải cân bằng thủy triều.',
    sourceHint: 'Tàn tích Bắc Huyền, Nam Viêm hoặc Tô Nga.',
  },
  clue_dai_kiep_su_that: {
    id: 'clue_dai_kiep_su_that',
    layerId: 'nghich_thien',
    title: 'Chân tướng một nửa về Đại Kiếp',
    defaultTruthLevel: 'verified',
    summary: 'Đại Kiếp không chỉ do "ma tu". Rất nhiều tông môn chính đạo thời đó đã tự chia rẽ thành Nghịch Thiên Giả và Thủ Thiên Giả vì phát hiện đường phi thăng bị cắt giảm.',
    sourceHint: 'Đối thoại sâu với Cố Thanh Dương hoặc khám phá Kiếm Bi Thần Quật.',
  },
  clue_thien_dien_loi: {
    id: 'clue_thien_dien_loi',
    layerId: 'thien_dien',
    title: 'Lõi hút bản nguyên của Thiên Diễn Đại Trận',
    defaultTruthLevel: 'verified',
    summary: 'Một mạch phụ của đại trận âm thầm thu thập linh hồn và bản nguyên khi tu sĩ đột phá cảnh giới cao, làm nhiên liệu vá lỗ hổng Ngoại Vực.',
    sourceHint: 'Mật điện Thiên Cơ hoặc Lưu Ly Long Cung.',
  },
  clue_rumor_co_nhan: {
    id: 'clue_rumor_co_nhan',
    layerId: 'thien_dien',
    title: 'Nghi vấn: Có kẻ đứng sau thao túng trận pháp?',
    defaultTruthLevel: 'rumor',
    summary: 'Một số tán tu nghi ngờ vẫn còn một "Chủ Trận Nhân" cổ đại ẩn nấp ở Bồng Lai để độc chiếm con đường trường sinh.',
    sourceHint: 'Tàn quyển mật hội hoặc Huyết Nguyệt Minh.',
  },
  clue_ngoai_kiep_vet_nut: {
    id: 'clue_ngoai_kiep_vet_nut',
    layerId: 'ngoai_kiep',
    title: 'Vết rạn không gian đáy Thương Hải',
    defaultTruthLevel: 'verified',
    summary: 'Dưới đáy Trấn Uyên Hải Tháp thực sự tồn tại lực ăn mòn khác hẳn linh khí lẫn ma khí — nếu mất hoàn toàn đại trận, nó sẽ tràn vào thế giới này.',
    sourceHint: 'Khảo sát Trấn Uyên Hải Tháp hoặc hỏi Huyền Quy Lão Tổ.',
  },
  clue_cai_tao_phuong_phap: {
    id: 'clue_cai_tao_phuong_phap',
    layerId: 'dai_dao',
    title: 'Pháp môn Tách Mạch (Cải Tạo Trận Nhãn)',
    defaultTruthLevel: 'verified',
    summary: 'Có thể chuyển hóa nguồn nuôi đại trận từ bản nguyên tu sĩ sang tinh hạch linh mạch tự nhiên ngũ châu — nhưng cần sức mạnh Hóa Thần+ hoặc đồng thuận từ nhiều thế lực.',
    sourceHint: 'Tổng hợp manh mối Thượng Cổ, Thiên Diễn và Ngoại Kiếp tại Tiên Kinh Tàn Các.',
  },
};

// ---------------------------------------------------------------------------
// 5. FACTION LORE PROFILES (ANCHORED TO EXISTING WORLD FACTIONS)
// ---------------------------------------------------------------------------
export const FACTION_LORE_LIST: FactionLoreDef[] = [
  {
    id: 'thanh_van',
    name: 'Thanh Vân Tông',
    continentId: 'chau_dong_lam',
    hqLocationId: 'thanh_van_tong',
    alignment: 'Chính đạo',
    history: 'Thành lập đầu kỷ Tàn Cổ trên linh mạch sót lại của Đông Lâm. Tự nhận là hậu duệ hộ đạo nhưng đã đánh mất hơn nửa trận đồ nguyên thủy.',
    goal: 'Duy trì trật tự Đông Lâm, bồi dưỡng thế hệ kiếm tu kế thừa và bảo vệ linh mạch Thanh Vân.',
    powerStructure: 'Thái thượng trưởng lão (Diệp Phong Lão Tổ) — Chưởng môn — Chấp sự các phong (Vân Tuyền Phong...) — Chân truyền — Nội môn — Ngoại môn.',
    allies: ['Huyền Băng Tông', 'Thanh Lâm Thành'],
    rivals: ['Huyết Nguyệt Minh'],
    coreResources: ['Linh mạch kiếm đạo', 'Thanh Vân Thảo', 'Tử Vân Ngọc'],
    internalSecret: 'Một số trưởng lão nắm giữ mật ước cũ của Thủ Thiên Giả nhưng giấu kín với đệ tử bình thường.',
    internalConflict: 'Phái bảo thủ muốn khóa cửa bảo toàn linh mạch; phái trẻ muốn mở rộng sang Bắc Huyền để tìm nguồn tài nguyên mới.',
    joinCondition: 'Đạt Luyện Khí trở lên, không bị Thanh Vân Tông liệt vào danh sách thù địch.',
    playerInfluencePaths: ['Gia nhập và thăng tiến chức vị', 'Giúp giữ linh mạch trong chiến tranh', 'Tiết lộ hoặc che giấu mật ước cổ tông'],
    linkedSectId: 'thanh_van',
    linkedNpcIds: ['npc_diep_phong', 'w5_npc_03'],
  },
  {
    id: 'huyet_nguyet',
    name: 'Huyết Nguyệt Minh',
    continentId: 'chau_dong_lam',
    hqLocationId: 'phuong_thi',
    alignment: 'Trung lập',
    history: 'Khởi nguồn từ một hội thương nhân và ám vệ bị tông môn lớn chèn ép, dần phát triển thành mạng lưới tình báo và giao dịch ngầm lớn nhất Đông Lâm.',
    goal: 'Chi phối dòng chảy linh thạch, tự do giao dịch không bị chính đạo kiểm duyệt và thu thập tàn quyển cấm kỵ.',
    powerStructure: 'Minh chủ (ẩn diện) — Phó minh chủ — Đường chủ — Hộ pháp — Ám vệ — Tán khách.',
    allies: ['Hắc Thị Bắc Huyền', 'Xích Sa Thương Hội'],
    rivals: ['Thanh Vân Tông'],
    coreResources: ['Thông tin mật', 'Phường thị & Đấu giá', 'Dược liệu hiếm & Phù lục'],
    internalSecret: 'Âm thầm mua lại mọi mảnh vỡ pháp bảo thời Đại Kiếp cho một vị cổ tu bí ẩn.',
    internalConflict: 'Phe thương nhân muốn hòa hoãn làm ăn; phe ám vệ muốn hạ bệ Thanh Vân Tông để chiếm độc quyền linh mạch.',
    joinCondition: 'Chấp nhận quy tắc sòng phẳng, có thể gia nhập từ Luyện Khí.',
    playerInfluencePaths: ['Tham gia đấu giá & nhiệm vụ tình báo', 'Đứng giữa trung gian hòa giải hoặc châm ngòi chiến tranh với Thanh Vân'],
    linkedSectId: 'huyet_nguyet',
    linkedNpcIds: ['npc_tran_lao'],
  },
  {
    id: 'huyen_bang',
    name: 'Huyền Băng Tông',
    continentId: 'chau_bac_huyen',
    hqLocationId: 'loc_bh_huyen_bang_tong',
    alignment: 'Chính đạo',
    history: 'Trấn giữ biên giới băng giá Bắc Huyền suốt hàng ngàn năm, gánh trách nhiệm canh gác Vĩnh Đống Cấm Uyên.',
    goal: 'Ngăn chặn hàn triều và các vết nứt cấm uyên lan xuống Đông Lâm.',
    powerStructure: 'Tông chủ — Thánh nữ (Tuyết Linh Tiên Tử) — Thành chủ Băng Ngân (Băng Vô Trần).',
    allies: ['Thanh Vân Tông', 'Tuyết Ẩn Gia'],
    rivals: ['Hắc Thị Bắc Huyền'],
    coreResources: ['Hàn Thiết Thạch', 'Băng Tâm Liên', 'Băng Phách'],
    internalSecret: 'Linh lực trấn áp Vĩnh Đống đang suy giảm từng thập kỷ; tông môn buộc phải chấp nhận hy sinh ngầm.',
    internalConflict: 'Tuyết Linh Tiên Tử tìm cách cứu vãn không hy sinh người vô tội, trong khi lão phái muốn phong bế toàn bộ băng nguyên.',
    joinCondition: 'Thân thiết với tu sĩ Bắc Huyền hoặc hỗ trợ phòng tuyến Băng Ngân.',
    playerInfluencePaths: ['Giải mã mảnh bia Bắc Huyền', 'Hợp tác phong ấn hoặc khai mở Vĩnh Đống'],
    linkedNpcIds: ['w5_npc_10', 'w5_npc_11'],
  },
  {
    id: 'xich_viem',
    name: 'Xích Viêm Tông',
    continentId: 'chau_nam_viem',
    hqLocationId: 'loc_nv_xich_viem_tong',
    alignment: 'Trung lập',
    history: 'Kế thừa một phần thuật luyện khí và đan đạo của Viêm Đế Cổ Điện, nổi danh cương mãnh và trọng thực tài.',
    goal: 'Thu phục dị hỏa Kim Ô và nâng cấp toàn bộ hệ thống lò đan — lò khí Nam Viêm.',
    powerStructure: 'Tông chủ (Viêm Chấn Thiên) — Luyện khí đại sư (Thiết Hỏa) — Trưởng lão hỏa mạch.',
    allies: ['Xích Sa Thương Hội'],
    rivals: ['Độc Cô Gia (cạnh tranh dược liệu)', 'Vạn Độc Giáo (ma đạo)'],
    coreResources: ['Dị hỏa', 'Xích Năng Thạch', 'Đan phương cổ'],
    internalSecret: 'Viêm Chấn Thiên từng thử nối lại Trận Nhãn Nam Viêm và suýt mất kiểm soát địa hỏa.',
    internalConflict: 'Tranh chấp giữa nhánh đan sư thực dụng và nhánh hiếu chiến muốn thôn tính địa bàn Xích Sa.',
    joinCondition: 'Có uy vọng tại Nam Viêm hoặc đạt Kim Đan trở lên.',
    playerInfluencePaths: ['Cung cấp nguyên liệu dị hỏa', 'Ảnh hưởng lựa chọn bảo vệ hay ép khai thác hỏa mạch'],
    linkedNpcIds: ['w5_npc_16', 'w5_npc_17'],
  },
  {
    id: 'thien_kiem',
    name: 'Thiên Kiếm Thành',
    continentId: 'chau_tay_kim',
    hqLocationId: 'loc_tk_kiem_tong',
    alignment: 'Chính đạo',
    history: 'Lập trên chiến trường cổ Tây Kim, nơi còn lưu lại vô số kiếm ý thời Đại Kiếp.',
    goal: 'Tái hiện Vạn Kiếm Quy Tông và bảo toàn mảnh kiếm bi thượng cổ.',
    powerStructure: 'Thành chủ (Kiếm Vô Ngân) — Thủ mộ Kiếm Bi — Thần Binh Hội liên minh.',
    allies: ['Thần Binh Hội'],
    rivals: ['Ma Phong tán tu hiếu chiến'],
    coreResources: ['Kiếm Tinh Thạch', 'Tinh Thần Kim', 'Kiếm Bi Tàn Văn'],
    internalSecret: 'Kiếm ý trong Kiếm Bi Thực chất là lời cảnh báo do một Nghịch Thiên Giả để lại trước khi tử trận.',
    internalConflict: 'Nhiều đệ tử trẻ bị kiếm ý mê hoặc, khao khát phá bỏ Thiên Đạo dù chưa hiểu hậu quả.',
    joinCondition: 'Có thực lực Nguyên Anh hoặc am hiểu kiếm đạo.',
    playerInfluencePaths: ['Chứng đạo tại Kiếm Bi', 'Định hướng kiếm tu theo Thủ Thiên hay Nghịch Thiên'],
    linkedNpcIds: ['w5_npc_19', 'w5_npc_20'],
  },
  {
    id: 'van_tinh',
    name: 'Vạn Tinh Minh',
    continentId: 'chau_thuong_hai',
    hqLocationId: 'loc_th_van_tinh_cang',
    alignment: 'Trung lập',
    history: 'Liên minh các thuyền chủ, thương hội biển và tán tu Hóa Thần mở đường xuyên Thương Hải.',
    goal: 'Thu thập trọn bộ Hải Đồ Thượng Cổ và khai thông tuyến đường tới Bồng Lai.',
    powerStructure: 'Chủ cảng (Hải Vân Đạo Trưởng) — Hội đồng chưởng quỹ — Sứ giả hải vực.',
    allies: ['Thủy Tộc Ôn Hòa'],
    rivals: ['Hải ma vực sâu'],
    coreResources: ['Hải Vân Trúc', 'Huyền Hải Châu Quả', 'Hải Đồ Thượng Cổ'],
    internalSecret: 'Hải Vân Đạo Trưởng biết rõ Trấn Uyên Hải Tháp đang rạn nứt nhưng giấu kín sợ hoảng loạn thương lộ.',
    internalConflict: 'Nên phong tỏa biển khơi để giữ an toàn hay tiếp tục tiến về Bồng Lai tìm đường sống mới.',
    joinCondition: 'Đạt Hóa Thần hoặc kết giao sâu với hải cảng.',
    playerInfluencePaths: ['Giải mã Hải Đồ', 'Liên kết với Thủy Tộc ứng phó Ngoại Kiếp'],
    linkedNpcIds: ['w5_npc_22', 'w5_npc_25', 'w5_npc_26'],
  },
];

// ---------------------------------------------------------------------------
// 6. NARRATIVE ORIGINS (6 RANDOMIZABLE, FIXED AFTER CONFIRMATION)
// ---------------------------------------------------------------------------
export const NARRATIVE_ORIGINS: NarrativeOriginDef[] = [
  {
    id: 'pham_nhan_cau_dao',
    name: 'Phàm Nhân Cầu Đạo',
    linkedLegacyOriginId: 'han_mon',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Xuất thân từ gia đình phàm nhân nghèo khó ven Bình An Thành, không chỗ dựa, chỉ có ý chí sắt đá bước vào tiên lộ.',
    startingCircumstance: 'Mang theo ít linh thảo tích góp và kỷ vật gia đình.',
    familyOrTies: 'Người thân phàm tục tuổi già sức yếu — một ràng buộc dịu dàng nhưng mong manh trước thời gian.',
    startingStonesDelta: 0,
    statDelta: { rootBone: 2, spiritSense: 2 },
    startingItems: [{ itemId: 'hoi_xuan_dan', qty: 1 }],
    advantages: ['Tâm cảnh ổn định, dễ thấu hiểu góc nhìn phàm nhân', 'Không mang sẵn ân oán tông môn'],
    disadvantages: ['Ít linh thạch khởi đầu', 'Thế lực lớn ban đầu khinh thị'],
    relatedNpcIds: ['w5_npc_01', 'npc_vuong_ba'],
    originQuestId: 'q7_org_pham_nhan',
    discoverableSecret: 'Tấm bùa gỗ cũ ở nhà thực ra mang trận văn bảo vệ thời Tàn Cổ.',
  },
  {
    id: 'tong_mon_ngoai_mon',
    name: 'Tông Môn Ngoại Môn',
    linkedLegacyOriginId: 'co_nhi_tong_mon',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Từng là tạp dịch/ngoại môn dưới chân Thanh Vân Tông, hiểu quy củ sơn môn nhưng cũng thấy rõ mặt tối phân biệt đối xử.',
    startingCircumstance: 'Được tạm thả xuống núi lịch luyện vì tư chất bình thường.',
    familyOrTies: 'Quen biết sơ với một số chấp sự và đồng môn cũ.',
    startingStonesDelta: 15,
    statDelta: { comprehension: 2, def: 2 },
    startingItems: [{ itemId: 'thanh_tam_thao', qty: 2 }],
    advantages: ['Quen thuộc môi trường tông môn & dễ tạo thiện cảm với Thanh Vân Tông', 'Am hiểu lễ nghi giới tu chân'],
    disadvantages: ['Bị nội môn xem thường', 'Phải thận trọng trước mâu thuẫn phe phái'],
    relatedNpcIds: ['npc_diep_phong', 'w5_npc_03'],
    originQuestId: 'q7_org_ngoai_mon',
    discoverableSecret: 'Một góc sổ sách ngoại môn ghi chép những đệ tử đột nhiên "mất tích" sau khi lên cảnh giới cao.',
  },
  {
    id: 'tu_tien_gia_toc',
    name: 'Tu Tiên Gia Tộc',
    linkedLegacyOriginId: 'gia_toc',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Thứ tử của một nhánh tu tiên thế gia đang suy vi, quen mùi linh đan nhưng gánh nặng danh dự và tranh đoạt nội tộc.',
    startingCircumstance: 'Rời gia tộc tự lập sau khi không muốn bị ép hôn ước chính trị.',
    familyOrTies: 'Nội tộc phân chia hai phe; có cả đồng minh lẫn kẻ muốn đoạt suất thừa kế.',
    startingStonesDelta: 30,
    statDelta: { comprehension: 2, spiritSense: 4 },
    startingItems: [{ itemId: 'tu_khi_dan', qty: 1 }],
    advantages: ['Nhiều linh thạch và hiểu biết cơ bản về thương hội', 'Dễ đàm phán lợi ích với thế lực'],
    disadvantages: ['Dễ bị kẻ tham lam dòm ngó', 'Đạo tâm đôi khi vướng bận thể diện gia tộc'],
    relatedNpcIds: ['npc_tran_lao', 'w5_npc_07'],
    originQuestId: 'q7_org_gia_toc',
    discoverableSecret: 'Gia phả suy vi vì một giao ước vay mượn với Huyết Nguyệt Minh ba đời trước.',
  },
  {
    id: 'tan_tu_luu_lac',
    name: 'Tán Tu Lưu Lạc',
    linkedLegacyOriginId: 'tan_tu',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Sống cảnh lang bạt phường thị từ bé, học cách đọc người qua từng ánh mắt và giao dịch sòng phẳng giữa sống còn.',
    startingCircumstance: 'Một mình xoay xở giữa chợ đen, không nợ ân tình ai.',
    familyOrTies: 'Quen biết rời rạc nhiều thương nhân và thợ săn yêu thú.',
    startingStonesDelta: 20,
    statDelta: { luck: 3, spd: 2 },
    startingItems: [{ itemId: 'don_phu', qty: 1 }],
    advantages: ['Nhạy bén với cơ duyên & giá cả chợ đen', 'Khí vận và thân pháp nhỉnh hơn'],
    disadvantages: ['Không có hậu thuẫn lớn', 'Khó được các đại tông môn tin cậy ngay'],
    relatedNpcIds: ['npc_tieu_viem', 'w5_npc_04'],
    originQuestId: 'q7_org_tan_tu',
    discoverableSecret: 'Mảnh bản đồ xé góc mua rẻ ở chợ đêm dẫn tới một địa đạo cũ dưới U Minh Lâm.',
  },
  {
    id: 'ke_bi_truc_xuat',
    name: 'Kẻ Bị Trục Xuất',
    linkedLegacyOriginId: 'han_mon',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Từng bị đuổi khỏi một môn phái nhỏ vì bất đồng chính kiến hoặc gánh tội thay kẻ khác. Danh tiếng đầu đời nhuốm vết nhơ.',
    startingCircumstance: 'Bắt đầu lại với bàn tay trắng và mối nghi kỵ thường trực.',
    familyOrTies: 'Có cả kẻ thù cũ lẫn một người bằng hữu âm thầm tin tưởng.',
    startingStonesDelta: 10,
    statDelta: { atk: 3, rootBone: 2 },
    startingItems: [{ itemId: 'hoa_dan_phu', qty: 1 }],
    advantages: ['Tính cách rắn rỏi, hiểu rõ bản chất lạnh lùng của cường giả', 'Dễ bắt nhịp với thế lực trung lập/ma đạo'],
    disadvantages: ['Danh vọng khởi đầu bất lợi (-10 với chính đạo địa phương)', 'Cần nỗ lực nhiều hơn để xây dựng lòng tin'],
    relatedNpcIds: ['npc_mac_van', 'npc_tieu_viem'],
    originQuestId: 'q7_org_truc_xuat',
    discoverableSecret: 'Kẻ đổ tội năm xưa thực ra đang làm tay sai cho một đường dây thu gom tàn hồn.',
  },
  {
    id: 'nguoi_mang_bi_mat',
    name: 'Người Mang Bí Mật',
    linkedLegacyOriginId: 'co_nhi_tong_mon',
    spawnLocationId: 'loc_dl_binh_an_thon',
    summary: 'Tỉnh dậy sau một biến cố mơ hồ với ký ức thiếu hụt và một mảnh ký hiệu lạ không thể giải thích.',
    startingCircumstance: 'Không rõ thân thế thật, chỉ biết có kẻ đang âm thầm lần theo dấu vết.',
    familyOrTies: 'Không rõ ràng — mọi mối quan hệ đều phải tự tay xây dựng.',
    startingStonesDelta: 15,
    statDelta: { spiritSense: 5, comprehension: 2 },
    startingItems: [{ itemId: 'phu_chi', qty: 2 }],
    advantages: ['Nhạy cảm với trận văn & dị tượng cổ', 'Mở sớm manh mối tầng Tàn Tích'],
    disadvantages: ['Thiếu gốc rễ xã hội', 'Dễ trở thành mục tiêu dò xét của các tổ chức cổ'],
    relatedNpcIds: ['npc_to_nga', 'w5_npc_08'],
    originQuestId: 'q7_org_bi_mat',
    discoverableSecret: 'Ký hiệu trong trí nhớ tương ứng với một nhánh bị xóa bỏ của Thiên Diễn Đại Trận.',
  },
];

// ---------------------------------------------------------------------------
// 7. OPTIONAL FATE BOONS (CHOICE, NOT MANDATORY; "NONE" IS COMPLETELY VALID)
// ---------------------------------------------------------------------------
export const FATE_BOONS: FateBoonDef[] = [
  {
    id: 'co_ngoc_tan_khuyet',
    name: 'Cổ Ngọc Tàn Khuyết',
    subtitle: 'Vật dẫn mạch cổ trận',
    originLore: 'Một miếng ngọc xám nứt làm đôi nhặt được từ phế tích, lạnh lẽo bất thường.',
    actualAbility: 'Hỗ trợ ổn định đạo tâm nhẹ và nhạy bén hơn khi khảo sát di tích cổ.',
    limits: 'Không tự tăng sức chiến đấu trực tiếp; chỉ phát huy rõ khi gần trận nhãn.',
    costOrRisk: 'Có thể thu hút sự chú ý của tu sĩ tham lam hoặc tổ chức sưu tầm cổ vật.',
    growthCondition: 'Khám phá di tích và thu thập thêm manh mối tầng Thượng Cổ.',
    unsolvedSecret: 'Miếng ngọc này là chìa khóa mở phòng hộ hay một mảnh ấn phong ấn?',
    relatedQuestId: 'q7_fate_co_ngoc',
    initialStatBonus: { spiritSense: 6 },
    initialFlag: 'has_co_ngoc',
  },
  {
    id: 'thien_dien_co_thu',
    name: 'Thiên Diễn Cổ Thư',
    subtitle: 'Tàn quyển suy diễn nhân quả',
    originLore: 'Cuốn sách tre khuyết mất phần lớn trang, chữ bên trên tự đổi khác theo thời cuộc.',
    actualAbility: 'Giúp ngộ tính sắc bén hơn và dễ phân biệt lời đồn thật – giả khi đối thoại.',
    limits: 'Không tiên tri được tương lai tuyệt đối; càng đọc sâu càng tiêu hao tâm thần.',
    costOrRisk: 'Đôi khi dẫn tới những suy diễn lệch lạc nếu thiếu manh mối kiểm chứng.',
    growthCondition: 'Tích lũy các manh mối đã xác minh (verified clues).',
    unsolvedSecret: 'Ai là người chép lại những trang cuối cùng bị xé rách?',
    relatedQuestId: 'q7_fate_co_thu',
    initialStatBonus: { comprehension: 4 },
    initialFlag: 'has_co_thu',
  },
  {
    id: 'thong_u_linh_muc',
    name: 'Thông U Linh Mục',
    subtitle: 'Đôi mắt nhìn thấu tàn hồn',
    originLore: 'Sau một cơn bạo bệnh thuở nhỏ, đôi mắt có thể thoáng thấy linh quang và âm khí mà người thường bỏ sót.',
    actualAbility: 'Dễ phát hiện tàn hồn, cạm bẫy trận pháp và ý đồ ẩn giấu của một số NPC.',
    limits: 'Nhìn quá lâu vào cấm địa dễ chịu áp lực lên thần thức.',
    costOrRisk: 'Tâm ma hoặc âm linh dễ nhận ra sự hiện diện của ngươi.',
    growthCondition: 'Thăm dò các khu vực có tàn hồn hoặc giải quyết tâm ma.',
    unsolvedSecret: 'Vì sao đôi mắt lại cộng hưởng với các vết nứt Ngoại Kiếp?',
    relatedQuestId: 'q7_fate_linh_muc',
    initialStatBonus: { spiritSense: 5, luck: 2 },
    initialFlag: 'has_linh_muc',
  },
  {
    id: 'sinh_sinh_linh_chung',
    name: 'Sinh Sinh Linh Chủng',
    subtitle: 'Hạt giống linh mạch ẩn mình',
    originLore: 'Một hạt giống cổ không tên nảy mầm nhẹ trong thức hải, mang hơi thở sinh cơ thời Thái Cổ.',
    actualAbility: 'Hỗ trợ căn cốt bền vững hơn và tăng nhẹ khả năng sinh tồn/hồi phục tự nhiên.',
    limits: 'Không giúp đột phá thần tốc; cần thời gian và linh khí tinh khiết mới nở rộ.',
    costOrRisk: 'Các thế lực đan đạo hoặc tà tu có thể xem ngươi là "dược nhân".',
    growthCondition: 'Thu thập linh dược hiếm và duy trì căn cơ ổn định.',
    unsolvedSecret: 'Nó có liên hệ gì với linh mạch Đông Lâm đang cạn dần?',
    relatedQuestId: 'q7_fate_linh_chung',
    initialStatBonus: { rootBone: 3, maxHp: 20, hp: 20 },
    initialFlag: 'has_linh_chung',
  },
  {
    id: 'tan_kiem_co_linh',
    name: 'Tàn Kiếm Cổ Linh',
    subtitle: 'Ý chí kiếm tu còn sót lại',
    originLore: 'Một đoạn kiếm gỉ sét ẩn chứa tàn ý lạnh lẽo từ chiến trường Đại Kiếp.',
    actualAbility: 'Tăng nhẹ công kích và mở khóa những lựa chọn sắc bén khi luận kiếm đạo.',
    limits: 'Ý chí cổ kiếm khá cố chấp; không phải lúc nào cũng đưa ra lời khuyên khôn ngoan.',
    costOrRisk: 'Dễ kích phát sát ý nếu lạm dụng sức mạnh.',
    growthCondition: 'Chiến thắng tỷ thí hoặc khám phá Kiếm Bi Thần Quật.',
    unsolvedSecret: 'Chủ nhân cũ của thanh kiếm thuộc phe Nghịch Thiên hay Thủ Thiên?',
    relatedQuestId: 'q7_fate_tan_kiem',
    initialStatBonus: { atk: 4 },
    initialFlag: 'has_tan_kiem',
  },
  {
    id: 'tinh_la_menh_ban',
    name: 'Tinh La Mệnh Bàn',
    subtitle: 'La bàn chỉ hướng cơ duyên',
    originLore: 'Chiếc bàn xoay bằng đồng cũ không chỉ nam bắc mà khẽ rung khi có biến động khí vận gần đó.',
    actualAbility: 'Tăng nhẹ khí vận và độ nhạy khi tìm tài nguyên, di tích và thương lộ.',
    limits: 'Không bảo đảm an toàn — cơ duyên cũng có thể là cạm bẫy.',
    costOrRisk: 'Đôi khi chỉ thẳng vào nơi đang có đại năng tranh đoạt.',
    growthCondition: 'Du ngoạn nhiều đại châu và tham gia sự kiện thế giới.',
    unsolvedSecret: 'Kim bàn luôn run rẩy khi hướng về vùng biển Thương Hải Vô Biên.',
    relatedQuestId: 'q7_fate_menh_ban',
    initialStatBonus: { luck: 4, spd: 2 },
    initialFlag: 'has_menh_ban',
  },
  {
    id: 'khong_nhan_co_duyen',
    name: 'Không nhận cơ duyên',
    subtitle: 'Tự thân cầu đạo, vô câu vô thúc',
    originLore: 'Không dựa vào bảo vật thần bí hay định mệnh sắp sẵn. Ta đi trên con đường này bằng chính sức lực và lựa chọn của mình.',
    actualAbility: 'Hoàn toàn không mang gánh nặng hay rắc rối ẩn từ ngoại vật; được cộng nhẹ đạo tâm và điểm tự do.',
    limits: 'Không có nhiệm vụ độc quyền của cơ duyên, nhưng vẫn có thể khám phá 100% cốt truyện thế giới và mọi kết cục.',
    costOrRisk: 'Không bị phạt ngầm — con đường thuần túy, trong sáng và công bằng.',
    growthCondition: 'Trưởng thành qua thực chiến, lựa chọn nhân quả và trải nghiệm thế giới.',
    unsolvedSecret: 'Có lẽ tự do không bị ràng buộc bởi bất kỳ vật dẫn nào mới là biến số khó lường nhất.',
    initialStatBonus: { rootBone: 2, comprehension: 2, luck: 2 },
    initialFlag: 'fate_declined',
  },
];

export const STORY_LAYER_MAP = Object.fromEntries(STORY_LAYERS.map((l) => [l.id, l])) as Record<StoryLayerId, StoryLayerDef>;
export const FACTION_LORE_MAP = Object.fromEntries(FACTION_LORE_LIST.map((f) => [f.id, f])) as Record<string, FactionLoreDef>;
export const NARRATIVE_ORIGIN_MAP = Object.fromEntries(NARRATIVE_ORIGINS.map((o) => [o.id, o])) as Record<NarrativeOriginId, NarrativeOriginDef>;
export const FATE_BOON_MAP = Object.fromEntries(FATE_BOONS.map((f) => [f.id, f])) as Record<FateBoonId, FateBoonDef>;
