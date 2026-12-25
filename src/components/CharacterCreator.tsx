import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Dices,
  Eye,
  Lock,
  Play,
  Scale,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  PERSONALITY_MAP,
  PHYSIQUES,
  PHYSIQUE_MAP,
  RARITY_COLOR,
  SPIRIT_ROOTS,
  SPIRIT_ROOT_MAP,
  TALENTS,
  TALENT_MAP,
} from '../data/gameData';
import { SPIRIT_ROOT_QUALITY_META } from '../data/cultivationOverhaulData';
import { rollDeterministicTalentBundle } from '../engine/cultivationSystem';
import { createInitialGame, type CreateCharacterInput } from '../engine/simulation';
import { rollNarrativeOrigin } from '../engine/narrativeEngine';
import { FATE_BOONS, NARRATIVE_ORIGIN_MAP } from '../data/storyBible';
import type {
  CoreStats,
  FateBoonId,
  Gender,
  NarrativeOriginId,
  PhysiqueDef,
  SpiritRootDef,
  TalentDef,
  TraitPctBonuses,
} from '../types/game';
import { CultivatorPortrait } from './ArtworkBadge';
import { CultivatorSprite } from './BattleActors';

interface Props {
  onBack: () => void;
  onStart: (input: CreateCharacterInput) => void;
}

const RANDOM_MALE = ['Lâm Phong', 'Tiêu Vũ', 'Diệp Thần', 'Lục Minh', 'Tô Hàn', 'Mộ Thanh', 'Cố Hiên', 'Trần Mặc'];
const RANDOM_FEMALE = ['Lâm Tuyết', 'Bạch Liên', 'Tô Dao', 'Diệp Linh', 'Vân Nhi', 'Mộ Khanh', 'Thanh Y', 'Hạ Vy'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatFlatStatPills(statBonus?: Partial<CoreStats>): string[] {
  if (!statBonus) return [];
  const out: string[] = [];
  if (statBonus.maxHp) out.push(`+${statBonus.maxHp} Sinh mệnh`);
  if (statBonus.maxMp) out.push(`+${statBonus.maxMp} Linh lực`);
  if (statBonus.atk) out.push(`+${statBonus.atk} Công kích`);
  if (statBonus.def) out.push(`+${statBonus.def} Phòng ngự`);
  if (statBonus.spd) out.push(`+${statBonus.spd} Tốc độ`);
  if (statBonus.spiritSense) out.push(`+${statBonus.spiritSense} Thần thức`);
  if (statBonus.comprehension) out.push(`+${statBonus.comprehension} Ngộ tính`);
  if (statBonus.rootBone) out.push(`+${statBonus.rootBone} Căn cốt`);
  if (statBonus.luck) out.push(`+${statBonus.luck} Khí vận`);
  return out;
}

function formatPctBonusPills(pct?: TraitPctBonuses): string[] {
  if (!pct) return [];
  const out: string[] = [];
  if (pct.maxHpPct) out.push(`+${pct.maxHpPct}% HP`);
  if (pct.maxMpPct) out.push(`+${pct.maxMpPct}% MP`);
  if (pct.atkPct) out.push(`+${pct.atkPct}% Công`);
  if (pct.defPct) out.push(`+${pct.defPct}% Thủ`);
  if (pct.spdPct) out.push(`+${pct.spdPct}% Tốc độ`);
  if (pct.critPct) out.push(`+${pct.critPct}% Bạo kích`);
  if (pct.evaPct) out.push(`+${pct.evaPct}% Né tránh`);
  if (pct.elemResPct) out.push(`+${pct.elemResPct}% Kháng ngũ hành`);
  if (pct.lifestealPct) out.push(`+${pct.lifestealPct}% Hút sinh mệnh`);
  return out;
}

export const CharacterCreator: React.FC<Props> = ({ onBack, onStart }) => {
  const [name, setName] = useState('Lâm Phong');
  const [gender, setGender] = useState<Gender>('Nam');
  const [age, setAge] = useState(17);
  const [rollCount, setRollCount] = useState(1);
  const [spinKey, setSpinKey] = useState(0);
  // Single deterministic synchronized talent roll (no per-trait lock / cherry-pick reroll)
  const [bundle, setBundle] = useState(() => rollDeterministicTalentBundle());
  const [narrativeRoll, setNarrativeRoll] = useState<{ originId: NarrativeOriginId; seed: number }>(() =>
    rollNarrativeOrigin()
  );
  const [fateId, setFateId] = useState<FateBoonId>('khong_nhan_co_duyen');
  const [inspectTrait, setInspectTrait] = useState<{ kind: 'root' | 'physique' | 'talent'; id: string } | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogTab, setCatalogTab] = useState<'root' | 'physique' | 'talent'>('root');
  const [compareId, setCompareId] = useState<string | null>(null);

  const narrativeOrigin = NARRATIVE_ORIGIN_MAP[narrativeRoll.originId];
  const root = SPIRIT_ROOT_MAP[bundle.spiritRootId] ?? SPIRIT_ROOT_MAP.tam_linh_can;
  const talent = TALENT_MAP[bundle.talentId] ?? TALENT_MAP.hoang_co_tam;
  const physique = PHYSIQUE_MAP[bundle.physiqueId] ?? PHYSIQUE_MAP.pham_the;
  const personality = PERSONALITY_MAP[bundle.personalityId] ?? PERSONALITY_MAP.chinh_truc;

  const preview = useMemo(() => {
    return createInitialGame({
      name,
      gender,
      age,
      originId: 'han_mon',
      spiritRootId: bundle.spiritRootId,
      talentId: bundle.talentId,
      physiqueId: bundle.physiqueId,
      personalityId: bundle.personalityId,
      bonusStats: bundle.bonusStats,
      narrativeOriginId: narrativeRoll.originId,
      fateId,
      originRollSeed: narrativeRoll.seed,
      talentGenerationSeed: bundle.seed,
      spiritRoots: bundle.spiritRoots,
      rootAptitude: bundle.rootAptitude,
      talentRarityTier: bundle.rarityTier,
    }).player;
  }, [name, gender, age, bundle, narrativeRoll, fateId]);

  const handleRerollAll = useCallback(() => {
    setBundle(rollDeterministicTalentBundle());
    setRollCount((c) => c + 1);
    setSpinKey((k) => k + 1);
  }, []);

  const handleRandomName = () => {
    const pool = gender === 'Nam' ? RANDOM_MALE : RANDOM_FEMALE;
    setName(pickRandom(pool));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      name: name.trim() || 'Vô Danh Đạo Nhân',
      gender,
      age,
      originId: 'han_mon',
      spiritRootId: bundle.spiritRootId,
      talentId: bundle.talentId,
      physiqueId: bundle.physiqueId,
      personalityId: bundle.personalityId,
      bonusStats: bundle.bonusStats,
      narrativeOriginId: narrativeRoll.originId,
      fateId,
      originRollSeed: narrativeRoll.seed,
      talentGenerationSeed: bundle.seed,
      spiritRoots: bundle.spiritRoots,
      rootAptitude: bundle.rootAptitude,
      talentRarityTier: bundle.rarityTier,
    });
  };

  const rarityColor = RARITY_COLOR[bundle.rarityTier] ?? '#d4a853';
  const qualityMeta = SPIRIT_ROOT_QUALITY_META[bundle.spiritRoots.overallQuality];

  return (
    <div className="min-h-screen bg-[#0c0b09] pb-24 text-[#ede4d3] lg:pb-8">
      <header className="sticky top-0 z-20 border-b border-[#574534]/50 bg-[#13110e]/95 px-3 py-2.5 sm:px-8 sm:py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#574534] px-3 text-xs font-medium text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3] sm:text-sm whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại</span>
          </button>
          <h1 className="font-display text-base font-bold text-[#f2d99b] sm:text-2xl whitespace-nowrap">
            Khởi Tạo Thiên Mệnh
          </h1>
          <span className="text-xs text-[#9d8e76] font-tabular whitespace-nowrap shrink-0">
            Lần quay {rollCount}
          </span>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-3 py-4 sm:gap-6 sm:px-8 sm:py-6 lg:grid-cols-12"
      >
        {/* Left: Compact Visual Preview + Stats */}
        <aside className="lg:col-span-4">
          <div className="surface-panel overflow-hidden rounded-xl">
            <div className="flex items-center gap-3 p-3 sm:block sm:p-0">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-[#a87f31]/40 sm:h-60 sm:w-full sm:rounded-none sm:border-0">
                <CultivatorPortrait
                  gender={gender}
                  name={name || 'Đạo Hữu'}
                  className="h-full w-full"
                />
                <div className="pointer-events-none hidden sm:block absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#13110e] via-[#13110e]/70 to-transparent p-4">
                  <div className="font-display text-2xl font-bold text-[#f4ecdd]">
                    {name.trim() || 'Vô Danh Đạo Nhân'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#c8ba9f] font-tabular">
                    {gender} · {age} tuổi · Thọ nguyên {preview.lifespan} năm
                  </div>
                </div>
              </div>

              <div className="min-w-0 flex-1 sm:hidden">
                <div className="truncate font-display text-lg font-bold text-[#f4ecdd]">
                  {name.trim() || 'Vô Danh Đạo Nhân'}
                </div>
                <div className="text-xs text-[#c8ba9f] font-tabular">
                  {gender} · {age} tuổi · Thọ {preview.lifespan} năm
                </div>
                <div className="mt-1 text-xs font-semibold" style={{ color: rarityColor }}>
                  Tư chất phẩm {bundle.rarityTier} · Điểm {bundle.rarityScore}
                </div>
              </div>

              <div className="shrink-0 sm:hidden">
                <CultivatorSprite
                  gender={gender}
                  element={root.elements[0] ?? 'Vô'}
                  className="h-20 w-16 animate-idle-breath"
                />
              </div>
            </div>

            <div className="space-y-3 p-3.5 sm:p-4">
              <div className="hidden sm:flex items-center justify-between text-xs border-b border-[#574534]/35 pb-2">
                <span className="text-[#9d8e76]">Tổng phẩm tư chất</span>
                <span className="font-semibold" style={{ color: rarityColor }}>
                  {bundle.rarityTier} phẩm ({bundle.rarityScore})
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-tabular sm:grid-cols-2 sm:gap-x-4 sm:gap-y-2">
                {[
                  ['Sinh mệnh', `${preview.stats.maxHp}`],
                  ['Linh lực', `${preview.stats.maxMp}`],
                  ['Công kích', `${preview.stats.atk}`],
                  ['Phòng ngự', `${preview.stats.def}`],
                  ['Tốc độ', `${preview.stats.spd}`],
                  ['Thần thức', `${preview.stats.spiritSense}`],
                  ['Ngộ tính', `${preview.stats.comprehension}`],
                  ['Căn cốt', `${preview.stats.rootBone}`],
                  ['Khí vận', `${preview.stats.luck}`],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="flex flex-col rounded bg-[#0c0b09]/70 px-2 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:rounded-none sm:border-b sm:border-[#574534]/30 sm:bg-transparent sm:px-0 sm:py-1"
                  >
                    <span className="text-[11px] text-[#9d8e76] sm:text-xs">{label}</span>
                    <span className="font-semibold text-[#ede4d3]">{val}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-2.5 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#9d8e76]">Căn cơ</span>
                  <span className="font-semibold text-[#f2d99b]">
                    {bundle.rootAptitude.score}/100 · {bundle.rootAptitude.tierLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9d8e76]">Độ tương hợp linh căn</span>
                  <span className="font-semibold text-[#4fd1b0]">{bundle.spiritRoots.harmonyPct}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9d8e76]">Hệ số hấp thu linh khí</span>
                  <span className="font-semibold text-[#4fd1b0]">×{bundle.spiritRoots.cultivationMult.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="hidden h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#d4a853] px-5 text-sm font-semibold text-[#0c0b09] transition-colors hover:bg-[#e8c474] lg:inline-flex"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Chốt mệnh cách &amp; Bắt đầu</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right: Identity + Single Origin + Synchronized Destiny Bundle */}
        <section className="space-y-4 sm:space-y-5 lg:col-span-8">
          {/* Identity Box */}
          <div className="surface-panel rounded-xl p-4 sm:p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-[#f2d99b] sm:text-lg">
              01. Danh tính
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="char-name" className="mb-1 block text-xs text-[#c8ba9f]">
                  Đạo hiệu / Họ tên
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="char-name"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-lg border border-[#574534] bg-[#0c0b09] px-3 text-sm text-[#ede4d3] focus:border-[#d4a853]"
                    placeholder="Nhập tên..."
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#574534] bg-[#181511] text-[#d4a853] hover:border-[#d4a853]"
                    title="Tên ngẫu nhiên"
                    aria-label="Tên ngẫu nhiên"
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div>
                <span className="mb-1 block text-xs text-[#c8ba9f]">Giới tính</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Nam', 'Nữ'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`h-10 rounded-lg border text-sm font-medium transition-colors ${
                        gender === g
                          ? 'border-[#d4a853] bg-[#d4a853]/18 text-[#f2d99b]'
                          : 'border-[#574534] bg-[#0c0b09] text-[#9d8e76] hover:text-[#ede4d3]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="char-age" className="mb-1 block text-xs text-[#c8ba9f] font-tabular">
                  Tuổi khởi đầu ({age})
                </label>
                <input
                  id="char-age"
                  type="range"
                  min={14}
                  max={38}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="mt-2.5 h-2 w-full accent-[#d4a853]"
                />
              </div>
            </div>
          </div>

          {/* Unified Section 02: Thiên Mệnh & Khởi Nguyên */}
          <div className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 border-b border-[#574534]/40 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#f2d99b] sm:text-lg">
                  02. Thiên Mệnh &amp; Khởi Nguyên
                </h2>
                <p className="mt-0.5 text-xs text-[#9d8e76]">
                  Xuất thân cốt truyện duy nhất (mục A) tách biệt với mệnh cách bẩm sinh đồng bộ (mục B). Mỗi lần quay sẽ sinh lại toàn bộ căn cơ, linh căn, thể chất, thiên phú và tính cách cùng lúc.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRerollAll}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2da687] px-5 text-sm font-semibold text-[#0c0b09] transition-colors hover:bg-[#4fd1b0] whitespace-nowrap"
              >
                <Dices key={spinKey} className={`h-4 w-4 ${spinKey > 0 ? 'animate-roll-spin' : ''}`} />
                <span>Quay đồng bộ mệnh cách</span>
              </button>
            </div>

            {/* Subsection A: Xuất thân cốt truyện (SINGLE source of origin) */}
            <div className="mb-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#d4a853]">
                  A. Xuất thân cốt truyện
                </h3>
                <button
                  type="button"
                  onClick={() => setNarrativeRoll(rollNarrativeOrigin())}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#2da687]/70 bg-[#144d3e]/40 px-3 text-xs font-medium text-[#7ee3c7] hover:bg-[#2da687]/35"
                >
                  <Dices className="h-3.5 w-3.5" />
                  <span>Gieo lại xuất thân</span>
                </button>
              </div>
              {narrativeOrigin && (
                <div className="rounded-lg border border-[#d4a853]/55 bg-[#0c0b09]/75 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#f2d99b]">{narrativeOrigin.name}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#9d8e76]">
                      <Lock className="h-3 w-3" />
                      <span>Khóa sau khi bắt đầu</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#c8ba9f]">{narrativeOrigin.summary}</p>
                  <div className="mt-1.5 text-[11px] text-[#4fd1b0]">{narrativeOrigin.startingCircumstance}</div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-[#574534]/35 pt-2.5 text-[11px] sm:grid-cols-2">
                    <div>
                      <div className="font-medium text-[#4fd1b0]">Lợi thế</div>
                      <ul className="mt-0.5 space-y-0.5 text-[#c8ba9f]">
                        {narrativeOrigin.advantages.map((a, i) => (
                          <li key={i}>• {a}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-medium text-[#df6464]">Hạn chế / Rủi ro</div>
                      <ul className="mt-0.5 space-y-0.5 text-[#c8ba9f]">
                        {narrativeOrigin.disadvantages.map((d, i) => (
                          <li key={i}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Subsection B: Synchronized Deterministic Talent Bundle */}
            <div className="mb-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#d4a853]">
                  B. Mệnh cách bẩm sinh (đồng bộ · không khóa lẻ)
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogTab('root');
                      setCompareId(null);
                      setCatalogOpen(true);
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded border border-[#a87f31]/65 bg-[#1b150e] px-2.5 text-[11px] font-semibold text-[#f2d99b] hover:border-[#d4a853]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Bách khoa &amp; So sánh (40)</span>
                  </button>
                  <span className="text-[11px] font-semibold" style={{ color: rarityColor }}>
                    <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                    Bậc {bundle.rarityTier} · Mã gieo #{bundle.seed}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {/* Căn cơ */}
                <div className="rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#9d8e76]">Căn cơ</span>
                    <span className="font-semibold text-[#f2d99b]">
                      {bundle.rootAptitude.score}/100 · {bundle.rootAptitude.tierLabel}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1612]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#a87f31] to-[#f2d99b]"
                      style={{ width: `${bundle.rootAptitude.score}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] text-[#c8ba9f]">
                    Độ tinh thuần nền tảng {bundle.rootAptitude.purityPct}% · Tiềm năng tu luyện {bundle.rootAptitude.cultivationPotentialPct}% · Ổn định đột phá {bundle.rootAptitude.stabilityBonus >= 0 ? `+${bundle.rootAptitude.stabilityBonus}` : bundle.rootAptitude.stabilityBonus}%
                  </div>
                </div>

                {/* Linh căn chi tiết */}
                <div className="rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#9d8e76]">Linh căn · {bundle.spiritRoots.entries.length} hệ</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#4fd1b0]">
                        {qualityMeta.label} {bundle.spiritRoots.isMutated ? '· Biến dị' : ''} · Tương hợp {bundle.spiritRoots.harmonyPct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectTrait({ kind: 'root', id: root.id })}
                        className="inline-flex items-center gap-1 rounded border border-[#574534] bg-[#16120e] px-2 py-0.5 text-[10px] font-semibold text-[#f2d99b] hover:border-[#d4a853]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Chi tiết</span>
                      </button>
                    </div>
                  </div>
                  <div className="mt-0.5 font-display text-base font-bold text-[#f4ecdd]">{root.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9d8e76]">{root.description}</p>
                  {root.specialEffectDesc && (
                    <div className="mt-1 text-[11px] text-[#7ee3c7]">{root.specialEffectDesc}</div>
                  )}
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {bundle.spiritRoots.entries.map((entry, idx) => {
                      const eMeta = SPIRIT_ROOT_QUALITY_META[entry.quality];
                      return (
                        <div
                          key={`${entry.element}-${idx}`}
                          className="rounded border border-[#574534]/45 bg-[#14110e] px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#ede4d3]">
                              Hệ {entry.element}{entry.mutated ? ' (Dị)' : ''}
                            </span>
                            <span className="text-[#4fd1b0]">{eMeta.label}</span>
                          </div>
                          <div className="text-[#9d8e76]">Tinh thuần {entry.purityPct}%</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 text-xs text-[#4fd1b0]">
                    Hệ số hấp thu linh khí: ×{bundle.spiritRoots.cultivationMult.toFixed(2)} · Đột phá: {bundle.spiritRoots.breakthroughBonus >= 0 ? `+${bundle.spiritRoots.breakthroughBonus}%` : `${bundle.spiritRoots.breakthroughBonus}%`}
                  </div>
                </div>

                {/* Thể chất · Thiên phú · Tính cách */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="flex flex-col justify-between rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#9d8e76]">Thể chất</span>
                        <span style={{ color: RARITY_COLOR[physique.rarity] ?? '#c8ba9f' }}>{physique.rarity} phẩm</span>
                      </div>
                      <div className="mt-0.5 font-display text-sm font-bold text-[#f4ecdd]">{physique.name}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#9d8e76]">{physique.description}</p>
                      <div className="mt-1 text-[11px] text-[#4fd1b0]">
                        HP ×{physique.hpMult.toFixed(2)} · DEF ×{physique.defMult.toFixed(2)}
                      </div>
                      {physique.specialEffectDesc && (
                        <div className="mt-0.5 text-[10px] text-[#7ee3c7]">{physique.specialEffectDesc}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectTrait({ kind: 'physique', id: physique.id })}
                      className="mt-2 inline-flex h-7 items-center justify-center gap-1 rounded border border-[#574534] bg-[#16120e] px-2 text-[10px] font-semibold text-[#f2d99b] hover:border-[#d4a853]"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Chi tiết thể chất</span>
                    </button>
                  </div>

                  <div className="flex flex-col justify-between rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#9d8e76]">Thiên phú</span>
                        <span style={{ color: RARITY_COLOR[talent.rarity] ?? '#c8ba9f' }}>{talent.rarity} phẩm</span>
                      </div>
                      <div className="mt-0.5 font-display text-sm font-bold text-[#f4ecdd]">{talent.name}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#9d8e76]">{talent.description}</p>
                      <div className="mt-1 text-[11px] text-[#4fd1b0]">
                        {talent.cultivationBonus ? `Tu luyện +${Math.round(talent.cultivationBonus * 100)}%` : 'Cộng chỉ số thực chiến'}
                        {talent.lifespanBonus ? ` · Thọ +${talent.lifespanBonus}` : ''}
                      </div>
                      {talent.specialEffectDesc && (
                        <div className="mt-0.5 text-[10px] text-[#7ee3c7]">{talent.specialEffectDesc}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectTrait({ kind: 'talent', id: talent.id })}
                      className="mt-2 inline-flex h-7 items-center justify-center gap-1 rounded border border-[#574534] bg-[#16120e] px-2 text-[10px] font-semibold text-[#f2d99b] hover:border-[#d4a853]"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Chi tiết thiên phú</span>
                    </button>
                  </div>

                  <div className="rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#9d8e76]">Tính cách</span>
                      <span className="text-[#c8ba9f]">
                        Nhân quả {personality.karmaShift >= 0 ? `+${personality.karmaShift}` : personality.karmaShift}
                      </span>
                    </div>
                    <div className="mt-0.5 font-display text-sm font-bold text-[#f4ecdd]">{personality.name}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#9d8e76]">{personality.description}</p>
                    <div className="mt-1 text-[11px] text-[#d4a853]">{personality.eventNote}</div>
                  </div>
                </div>

                {/* Strengths / Weaknesses & Real Impact Summary */}
                <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#a87f31]/40 bg-[#14110e] p-3 text-[11px] sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center gap-1 font-semibold text-[#4fd1b0]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Ưu thế mệnh cách</span>
                    </div>
                    <ul className="space-y-0.5 text-[#c8ba9f]">
                      {bundle.strengths.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                    <div className="mt-1.5 text-[#9d8e76]">
                      <strong className="text-[#ede4d3]">Tu luyện:</strong> {bundle.cultivationSummary}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center gap-1 font-semibold text-[#df6464]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Hạn chế / Thử thách</span>
                    </div>
                    <ul className="space-y-0.5 text-[#c8ba9f]">
                      {bundle.weaknesses.map((w, i) => (
                        <li key={i}>• {w}</li>
                      ))}
                    </ul>
                    <div className="mt-1.5 text-[#9d8e76]">
                      <strong className="text-[#ede4d3]">Chiến đấu:</strong> {bundle.combatSummary}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Subsection C: Cơ duyên khởi đầu */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#d4a853]">
                C. Cơ duyên khởi đầu (tùy chọn)
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {FATE_BOONS.map((fb) => {
                  const active = fateId === fb.id;
                  return (
                    <button
                      key={fb.id}
                      type="button"
                      onClick={() => setFateId(fb.id)}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#d4a853] bg-[#d4a853]/14'
                          : 'border-[#574534]/50 bg-[#0c0b09]/65 hover:border-[#a87f31]/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className={`font-semibold ${active ? 'text-[#f2d99b]' : 'text-[#ede4d3]'}`}>
                          {fb.name}
                        </span>
                        <span className="text-[10px] text-[#4fd1b0]">{fb.subtitle}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#c8ba9f]">
                        <span className="text-[#4fd1b0]">Lợi ích:</span> {fb.actualAbility}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#9d8e76]">
                        <span className="text-[#df6464]">Rủi ro:</span> {fb.costOrRisk}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Compact Mobile Sticky Footer Action Bar */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[#574534]/60 bg-[#13110e]/95 px-3 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={handleRerollAll}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#2da687]/70 bg-[#144d3e]/50 px-4 text-xs font-semibold text-[#7ee3c7] whitespace-nowrap shrink-0"
          >
            <Dices className="h-4 w-4" />
            <span>Quay đồng bộ</span>
          </button>
          <button
            type="submit"
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#d4a853] px-4 text-sm font-semibold text-[#0c0b09] hover:bg-[#e8c474] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Bắt đầu tu tiên</span>
          </button>
        </div>
      </form>

      {/* Detail Inspector Modal */}
      {inspectTrait && (() => {
        const traitObj: SpiritRootDef | PhysiqueDef | TalentDef | undefined =
          inspectTrait.kind === 'root'
            ? SPIRIT_ROOT_MAP[inspectTrait.id]
            : inspectTrait.kind === 'physique'
              ? PHYSIQUE_MAP[inspectTrait.id]
              : TALENT_MAP[inspectTrait.id];
        if (!traitObj) return null;
        const flatPills = formatFlatStatPills(traitObj.statBonus);
        const pctPills = formatPctBonusPills(traitObj.pctBonus);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#d4a853]/50 bg-[#14110e] p-5 text-xs shadow-2xl space-y-3">
              <div className="flex items-start justify-between gap-3 border-b border-[#574534]/50 pb-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[#d4a853]">
                    {inspectTrait.kind === 'root' ? 'Chi tiết Linh Căn' : inspectTrait.kind === 'physique' ? 'Chi tiết Thể Chất' : 'Chi tiết Thiên Phú'}
                  </div>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-[#f4ecdd]">{traitObj.name}</h3>
                  <div className="mt-1 text-[#7ee3c7]">
                    {inspectTrait.kind === 'root'
                      ? `${(traitObj as SpiritRootDef).grade} · Hệ: ${(traitObj as SpiritRootDef).elements.join(', ')}`
                      : `${(traitObj as PhysiqueDef | TalentDef).rarity} phẩm`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectTrait(null)}
                  className="rounded-lg border border-[#574534] p-1.5 text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-[#ede4d3] leading-relaxed">{traitObj.description}</p>
              {traitObj.lore && (
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3 italic text-[#9d8e76]">
                  “{traitObj.lore}”
                </div>
              )}

              <div className="rounded-lg border border-[#2da687]/40 bg-[#0f241f]/50 p-3 space-y-2">
                <div className="font-semibold text-[#7ee3c7]">Hiệu ứng thực tế trong engine</div>
                {traitObj.specialEffectDesc && <div className="text-[#ede4d3]">{traitObj.specialEffectDesc}</div>}
                <div className="flex flex-wrap gap-1.5">
                  {inspectTrait.kind === 'root' && (
                    <>
                      <span className="rounded bg-[#1a2c26] px-2 py-0.5 text-[#7ee3c7]">
                        Hấp thu ×{(traitObj as SpiritRootDef).cultivationMult.toFixed(2)}
                      </span>
                      <span className="rounded bg-[#1a2c26] px-2 py-0.5 text-[#7ee3c7]">
                        Đột phá {(traitObj as SpiritRootDef).breakthroughBonus >= 0 ? `+${(traitObj as SpiritRootDef).breakthroughBonus}` : (traitObj as SpiritRootDef).breakthroughBonus}%
                      </span>
                    </>
                  )}
                  {inspectTrait.kind === 'physique' && (
                    <>
                      <span className="rounded bg-[#1a2c26] px-2 py-0.5 text-[#7ee3c7]">
                        HP ×{(traitObj as PhysiqueDef).hpMult.toFixed(2)}
                      </span>
                      <span className="rounded bg-[#1a2c26] px-2 py-0.5 text-[#7ee3c7]">
                        DEF ×{(traitObj as PhysiqueDef).defMult.toFixed(2)}
                      </span>
                    </>
                  )}
                  {flatPills.map((p) => (
                    <span key={p} className="rounded border border-[#574534]/60 bg-[#0c0b09] px-2 py-0.5 text-[#f2d99b]">{p}</span>
                  ))}
                  {pctPills.map((p) => (
                    <span key={p} className="rounded border border-[#2da687]/50 bg-[#10211d] px-2 py-0.5 text-[#4fd1b0]">{p}</span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-[#2da687]/40 bg-[#0c0b09]/70 p-2.5">
                  <div className="mb-1 font-semibold text-[#4fd1b0]">Ưu điểm</div>
                  <ul className="space-y-1 text-[#c8ba9f]">
                    {(traitObj.strengths ?? ['Ổn định toàn diện']).map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#752727]/60 bg-[#1c0f0f]/60 p-2.5">
                  <div className="mb-1 font-semibold text-[#df6464]">Nhược điểm / Hạn chế</div>
                  <ul className="space-y-1 text-[#c8ba9f]">
                    {(traitObj.drawbacks ?? ['Không có hạn chế nghiêm trọng']).map((d, i) => (
                      <li key={i}>• {d}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {traitObj.activationCondition && (
                <div className="text-[11px] text-[#9d8e76]">
                  <strong className="text-[#d4a853]">Điều kiện kích hoạt:</strong> {traitObj.activationCondition}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 40-Trait Encyclopedia & Side-by-Side Comparison Modal */}
      {catalogOpen && (() => {
        const currentTraitId =
          catalogTab === 'root' ? root.id : catalogTab === 'physique' ? physique.id : talent.id;
        const list: Array<SpiritRootDef | PhysiqueDef | TalentDef> =
          catalogTab === 'root' ? SPIRIT_ROOTS : catalogTab === 'physique' ? PHYSIQUES : TALENTS;
        const activeCompareId = compareId && list.some((it) => it.id === compareId) ? compareId : list[0]?.id;
        const leftItem = list.find((it) => it.id === currentTraitId) ?? list[0];
        const rightItem = list.find((it) => it.id === activeCompareId) ?? list[0];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5">
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[#d4a853]/55 bg-[#14110e] p-4 sm:p-5 text-xs shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/50 pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                    Bách Khoa &amp; So Sánh Thiên Mệnh (14 Linh Căn · 12 Thể Chất · 14 Thiên Phú)
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#9d8e76]">
                    Tra cứu đầy đủ toàn bộ 40 mệnh cách và so sánh trực tiếp với mệnh cách đang quay (chỉ đọc, không tự chọn đè kết quả quay).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogOpen(false)}
                  className="rounded-lg border border-[#574534] p-1.5 text-[#c8ba9f] hover:border-[#d4a853]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  { id: 'root' as const, label: `Linh căn (${SPIRIT_ROOTS.length})` },
                  { id: 'physique' as const, label: `Thể chất (${PHYSIQUES.length})` },
                  { id: 'talent' as const, label: `Thiên phú (${TALENTS.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setCatalogTab(t.id);
                      setCompareId(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                      catalogTab === t.id
                        ? 'bg-[#d4a853] text-[#0c0b09]'
                        : 'border border-[#574534] bg-[#0c0b09] text-[#c8ba9f] hover:border-[#a87f31]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Side-by-side comparison */}
              {leftItem && rightItem && (
                <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-[#2da687]/45 bg-[#0e1e1a]/60 p-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#7ee3c7]">
                      <span>Đang sở hữu</span>
                      <Scale className="h-3.5 w-3.5" />
                    </div>
                    <div className="mt-0.5 font-display text-sm font-bold text-[#f4ecdd]">{leftItem.name}</div>
                    <div className="mt-1 text-[11px] text-[#c8ba9f]">{leftItem.specialEffectDesc ?? leftItem.description}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {formatFlatStatPills(leftItem.statBonus).concat(formatPctBonusPills(leftItem.pctBonus)).map((p) => (
                        <span key={p} className="rounded bg-[#0c0b09] px-1.5 py-0.5 text-[10px] text-[#f2d99b]">{p}</span>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-[#574534]/40 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                    <div className="text-[11px] text-[#d4a853]">Đang chọn so sánh</div>
                    <div className="mt-0.5 font-display text-sm font-bold text-[#f4ecdd]">{rightItem.name}</div>
                    <div className="mt-1 text-[11px] text-[#c8ba9f]">{rightItem.specialEffectDesc ?? rightItem.description}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {formatFlatStatPills(rightItem.statBonus).concat(formatPctBonusPills(rightItem.pctBonus)).map((p) => (
                        <span key={p} className="rounded bg-[#0c0b09] px-1.5 py-0.5 text-[10px] text-[#7ee3c7]">{p}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Scrollable item cards */}
              <div className="mt-3 grid flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {list.map((entry) => {
                  const isCurrent = entry.id === currentTraitId;
                  const isSelected = entry.id === activeCompareId;
                  const badge =
                    catalogTab === 'root'
                      ? (entry as SpiritRootDef).grade
                      : `${(entry as PhysiqueDef | TalentDef).rarity} phẩm`;
                  return (
                    <div
                      key={entry.id}
                      onClick={() => setCompareId(entry.id)}
                      className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                        isSelected
                          ? 'border-[#d4a853] bg-[#211a12]'
                          : isCurrent
                            ? 'border-[#2da687]/70 bg-[#10211d]/70'
                            : 'border-[#574534]/50 bg-[#0c0b09]/70 hover:border-[#a87f31]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f4ecdd]">{entry.name}</span>
                        <span className="text-[11px] font-semibold text-[#f2d99b]">{badge}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9d8e76]">{entry.description}</p>
                      {entry.specialEffectDesc && (
                        <div className="mt-1 text-[11px] text-[#7ee3c7]">{entry.specialEffectDesc}</div>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {isCurrent ? (
                          <span className="text-[10px] font-semibold text-[#4fd1b0]">Đang quay trúng</span>
                        ) : (
                          <span className="text-[10px] text-[#9aa6b2]">Nhấn để so sánh</span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectTrait({ kind: catalogTab, id: entry.id });
                          }}
                          className="rounded border border-[#574534] px-2 py-0.5 text-[10px] text-[#f2d99b] hover:border-[#d4a853]"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
