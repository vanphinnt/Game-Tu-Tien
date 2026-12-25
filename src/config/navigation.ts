import type { ActiveTab } from '../types/game';

export type NavSectionId = 'overview' | 'character' | 'world' | 'combat' | 'explore';

export type CharacterSubTab = 'tu_luyen' | 'dao_tam' | 'tui_do' | 'trang_bi' | 'linh_thu' | 'che_tao';
export type WorldSubTab = 'ban_do' | 'dong_phu' | 'bi_canh' | 'lich_su';
export type CombatSubTab = 'san_dau' | 'ky_nang' | 'linh_thu_chien' | 'nhat_ky_chien';
export type ExploreSubTab = 'nhiem_vu' | 'cot_truyen' | 'npc' | 'tong_mon' | 'dau_gia' | 'nhat_ky';

export type SubTabId = CharacterSubTab | WorldSubTab | CombatSubTab | ExploreSubTab;

export interface NavRoute {
  section: NavSectionId;
  subTab?: SubTabId;
}

export interface SubTabConfig {
  id: SubTabId;
  label: string;
  description: string;
}

export interface NavSectionConfig {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  description: string;
  defaultSubTab?: SubTabId;
  subTabs: SubTabConfig[];
}

export const NAV_SECTIONS: NavSectionConfig[] = [
  {
    id: 'overview',
    label: 'Tổng quan',
    shortLabel: 'Tổng quan',
    description: 'Trạng thái nhân vật, vị trí hiện tại, nhiệm vụ đang làm và diễn biến thế giới.',
    subTabs: [],
  },
  {
    id: 'character',
    label: 'Nhân vật',
    shortLabel: 'Nhân vật',
    description: 'Tu luyện, đạo tâm, kho đồ, trang bị, linh thú và chế tạo.',
    defaultSubTab: 'tu_luyen',
    subTabs: [
      { id: 'tu_luyen', label: 'Tu luyện', description: 'Cảnh giới, đột phá, công pháp và bí thuật.' },
      { id: 'dao_tam', label: 'Đạo tâm', description: 'Thần thức, nhân quả và quan hệ thế lực.' },
      { id: 'tui_do', label: 'Túi đồ', description: 'Vật phẩm, đan dược, pháp bảo rèn đúc.' },
      { id: 'trang_bi', label: 'Trang bị', description: '12 ô trang bị, cường hóa, tinh luyện, khảm đá.' },
      { id: 'linh_thu', label: 'Linh thú', description: 'Nuôi dưỡng, vai trò và tiến hóa linh thú.' },
      { id: 'che_tao', label: 'Chế tạo', description: 'Luyện đan, luyện khí, trận pháp và phù lục.' },
    ],
  },
  {
    id: 'world',
    label: 'Thế giới',
    shortLabel: 'Thế giới',
    description: 'Bản đồ đại châu, động phủ và bí cảnh cổ xưa.',
    defaultSubTab: 'ban_do',
    subTabs: [
      { id: 'ban_do', label: 'Bản đồ', description: 'Di chuyển, tài nguyên, săn yêu và Boss khu vực.' },
      { id: 'dong_phu', label: 'Động phủ', description: 'Công trình, dược viên và bế quan trường kỳ.' },
      { id: 'bi_canh', label: 'Bí cảnh', description: 'Bí cảnh mở theo chu kỳ và di tích truyền thừa.' },
      { id: 'lich_su', label: 'Lịch sử thế giới', description: 'Biên niên sử biến động các đại châu, tông môn, chiến sự và tu sĩ.' },
    ],
  },
  {
    id: 'combat',
    label: 'Chiến đấu',
    shortLabel: 'Chiến đấu',
    description: 'Trận chiến hiện tại, kỹ năng, linh thú tham chiến và nhật ký giao chiến.',
    defaultSubTab: 'san_dau',
    subTabs: [
      { id: 'san_dau', label: 'Trận chiến', description: 'Quay lại trận đang diễn ra hoặc khiêu chiến địa phương.' },
      { id: 'ky_nang', label: 'Kỹ năng', description: 'Chỉ số chiến đấu thực tế và chiêu thức công pháp.' },
      { id: 'linh_thu_chien', label: 'Linh thú chiến', description: 'Tình trạng sẵn sàng chiến đấu của linh thú.' },
      { id: 'nhat_ky_chien', label: 'Nhật ký', description: 'Lịch sử giao chiến, thiên kiếp và tâm ma.' },
    ],
  },
  {
    id: 'explore',
    label: 'Khám phá',
    shortLabel: 'Khám phá',
    description: 'Nhiệm vụ, nhân mạch, tông môn, đấu giá và nhật ký hành trình.',
    defaultSubTab: 'nhiem_vu',
    subTabs: [
      { id: 'nhiem_vu', label: 'Nhiệm vụ', description: 'Chủ tuyến, tông môn, truy nã và chuỗi nhiệm vụ.' },
      { id: 'cot_truyen', label: 'Cốt truyện', description: 'Thiên Diễn Đại Trận, xuất thân, cơ duyên, manh mối và các kết cục.' },
      { id: 'npc', label: 'Nhân mạch', description: 'Tu sĩ thế giới mở, giao dịch và tỷ thí.' },
      { id: 'tong_mon', label: 'Tông môn', description: 'Tông môn, đệ tử, ngoại giao và chiến sự.' },
      { id: 'dau_gia', label: 'Đấu giá', description: 'Phiên đấu giá phường thị theo chu kỳ.' },
      { id: 'nhat_ky', label: 'Nhật ký', description: 'Ghi chép toàn bộ hành trình tu tiên.' },
    ],
  },
];

export const NAV_SECTION_MAP: Record<NavSectionId, NavSectionConfig> = Object.fromEntries(
  NAV_SECTIONS.map((s) => [s.id, s])
) as Record<NavSectionId, NavSectionConfig>;

export function getDefaultSubTab(section: NavSectionId): SubTabId | undefined {
  return NAV_SECTION_MAP[section].defaultSubTab;
}

export function normalizeRoute(route: NavRoute): NavRoute {
  const cfg = NAV_SECTION_MAP[route.section];
  if (cfg.subTabs.length === 0) {
    return { section: route.section };
  }
  const valid = route.subTab && cfg.subTabs.some((t) => t.id === route.subTab);
  return {
    section: route.section,
    subTab: valid ? route.subTab : cfg.defaultSubTab ?? cfg.subTabs[0].id,
  };
}

export function mapLegacyTabToRoute(tab: ActiveTab): NavRoute {
  switch (tab) {
    case 'overview':
      return { section: 'overview' };
    case 'cultivation':
      return { section: 'character', subTab: 'tu_luyen' };
    case 'karma':
      return { section: 'character', subTab: 'dao_tam' };
    case 'inventory':
      return { section: 'character', subTab: 'tui_do' };
    case 'crafting':
      return { section: 'character', subTab: 'che_tao' };
    case 'map':
      return { section: 'world', subTab: 'ban_do' };
    case 'dong_phu':
      return { section: 'world', subTab: 'dong_phu' };
    case 'bi_canh':
      return { section: 'world', subTab: 'bi_canh' };
    case 'quests':
      return { section: 'explore', subTab: 'nhiem_vu' };
    case 'npcs':
      return { section: 'explore', subTab: 'npc' };
    case 'sect':
      return { section: 'explore', subTab: 'tong_mon' };
    case 'auction':
      return { section: 'explore', subTab: 'dau_gia' };
    case 'log':
      return { section: 'explore', subTab: 'nhat_ky' };
    default:
      return { section: 'overview' };
  }
}

export function isSameRoute(a: NavRoute, b: NavRoute): boolean {
  return a.section === b.section && a.subTab === b.subTab;
}

export function getRouteLabel(route: NavRoute): string {
  const cfg = NAV_SECTION_MAP[route.section];
  if (!route.subTab) return cfg.label;
  const sub = cfg.subTabs.find((t) => t.id === route.subTab);
  return sub ? `${cfg.label} · ${sub.label}` : cfg.label;
}
