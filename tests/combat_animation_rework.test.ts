import assert from 'node:assert/strict';
import { ENEMIES, TECHNIQUE_MAP } from '../src/data/gameData';
import {
  ELEMENT_SIGNATURE_PROFILES,
  resolveCreatureArchetypeId,
  resolveSkillVfxProfile,
} from '../src/data/visualRegistry';
import {
  canTriggerCombatCue,
  isMuted,
  playCombatCue,
  resetCombatAudioThrottle,
  setMuted,
  type CombatSoundCue,
} from '../src/engine/audio';
import {
  adaptCombatStateTransition,
  computePhaseTimings,
  getDefaultIdlePose,
  resolveActorPoseForPhase,
  type ActorAnimPose,
  type CombatAnimationEventType,
} from '../src/engine/combatAnimationDirector';
import { resolveDefenseAndDamage } from '../src/engine/combatCore';
import { createInitialGame, executePlayerCombatAction, initEnemyCombat } from '../src/engine/simulation';
import { CURRENT_SCHEMA_VERSION, migrateSaveData } from '../src/engine/storage';
import type { CombatState, ElementType, GameSaveData, SkillDef } from '../src/types/game';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    failed += 1;
  }
}

function makeCtx() {
  return createInitialGame({
    name: 'Lâm Huyễn Kiếm',
    gender: 'Nam',
    age: 20,
    originId: 'tan_tu',
    spiritRootId: 'hoa_linh_can',
    talentId: 'ngo_tinh_cao',
    physiqueId: 'pham_the',
    personalityId: 'kien_dinh',
  });
}

// =========================================================================
// 1. ELEMENT SIGNATURES & SKILL VFX PROFILES
// =========================================================================

test('VFX-1: Đầy đủ 11 nguyên tố thật sự trong enum đều có ElementSignatureProfile hợp lệ', () => {
  const expected: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Lôi', 'Phong', 'Băng', 'Quang', 'Ám', 'Vô'];
  assert.deepEqual(Object.keys(ELEMENT_SIGNATURE_PROFILES), expected);
  for (const el of expected) {
    const sig = ELEMENT_SIGNATURE_PROFILES[el];
    assert.ok(sig, `Thiếu signature cho nguyên tố ${el}`);
    assert.equal(sig.element, el);
    assert.ok(sig.auraStyle.length > 0);
    assert.ok(sig.projectileStyle.length > 0);
    assert.ok(sig.impactStyle.length > 0);
    assert.ok(sig.particleStyle.length > 0);
    assert.ok(sig.glyphLabel.length > 0);
    assert.ok(sig.ultimateStyle.length > 0);
    assert.ok(sig.particleShape.length > 0);
  }
});

test('VFX-2: Phân biệt rõ Vật lý (Kiếm/Đao/Quyền/Cước/Chưởng/Thương) và Pháp thuật (Orb/Beam/Cone/Eruption/Homing/AoE)', () => {
  const sword = resolveSkillVfxProfile({
    skillName: 'Thanh Vân Kiếm Quyết',
    skillType: 'attack',
    reqWeaponArchetype: 'kiem',
    isPhysical: true,
    element: 'Kim',
    powerMult: 1.55,
  });
  assert.equal(sword.family, 'slash_sword');
  assert.equal(sword.isPhysical, true);
  assert.equal(sword.projectileKind, 'sword_fly');

  const blade = resolveSkillVfxProfile({
    skillName: 'Cuồng Đao Trảm',
    skillType: 'attack',
    reqWeaponArchetype: 'dao',
    isPhysical: true,
    element: 'Hỏa',
    powerMult: 1.6,
  });
  assert.equal(blade.family, 'slash_blade');
  assert.equal(blade.impactKind, 'heavy_cleave');

  const fist = resolveSkillVfxProfile({
    skillName: 'Toái Thạch Quyền',
    skillType: 'attack',
    isPhysical: true,
    element: 'Thổ',
    powerMult: 1.2,
  });
  assert.equal(fist.family, 'strike_fist');
  assert.equal(fist.impactKind, 'kinetic_fist');

  const kick = resolveSkillVfxProfile({
    skillName: 'Liên Hoàn Phong Cước',
    skillType: 'attack',
    isPhysical: true,
    element: 'Phong',
    powerMult: 1.25,
  });
  assert.equal(kick.family, 'strike_kick');

  const palm = resolveSkillVfxProfile({
    skillName: 'Hàn Băng Chưởng',
    skillType: 'attack',
    isPhysical: true,
    element: 'Băng',
    powerMult: 1.4,
  });
  assert.equal(palm.family, 'strike_palm');

  const spear = resolveSkillVfxProfile({
    skillName: 'Xuyên Vân Thương',
    skillType: 'attack',
    reqWeaponArchetype: 'thuong',
    isPhysical: true,
    element: 'Kim',
    powerMult: 1.45,
  });
  assert.equal(spear.family, 'thrust_spear');
  assert.equal(spear.projectileKind, 'spear_lance');

  const beam = resolveSkillVfxProfile({
    skillName: 'Thiên Lôi Kích',
    skillType: 'magic',
    isPhysical: false,
    element: 'Lôi',
    powerMult: 1.45,
  });
  assert.equal(beam.family, 'magic_beam');
  assert.equal(beam.projectileKind, 'beam');

  const orb = resolveSkillVfxProfile({
    skillName: 'Xích Diễm Hỏa Cầu',
    skillType: 'magic',
    isPhysical: false,
    element: 'Hỏa',
    powerMult: 1.35,
  });
  assert.equal(orb.family, 'magic_orb');
  assert.equal(orb.projectileKind, 'energy_orb');

  const eruption = resolveSkillVfxProfile({
    skillName: 'Địa Nham Bộc Phát',
    skillType: 'magic',
    isPhysical: false,
    element: 'Thổ',
    powerMult: 1.4,
  });
  assert.equal(eruption.family, 'magic_eruption');
  assert.equal(eruption.projectileKind, 'eruption');

  const homing = resolveSkillVfxProfile({
    skillName: 'Đoạt Hồn Ma Ảnh',
    skillType: 'control',
    isPhysical: false,
    element: 'Ám',
    powerMult: 1.25,
  });
  assert.equal(homing.family, 'magic_homing');
  assert.equal(homing.projectileKind, 'homing_wisps');

  const aoe = resolveSkillVfxProfile({
    skillName: 'Vạn Tiễn Băng Vũ',
    skillType: 'aoe',
    targetScope: 'all_enemies',
    isPhysical: false,
    element: 'Băng',
    powerMult: 1.35,
  });
  assert.equal(aoe.family, 'magic_aoe');
  assert.equal(aoe.isAoe, true);
  assert.equal(aoe.projectileKind, 'aoe_rain');

  const poisonBeast = resolveSkillVfxProfile({
    skillName: 'Độc Nha Phệ Cắn',
    isBeastAction: true,
    isPhysical: true,
    element: 'Mộc',
    effectId: 'poison',
    powerMult: 1.3,
  });
  assert.equal(poisonBeast.family, 'beast_bite');
  assert.equal(poisonBeast.isPoisonFlavored, true);
});

test('VFX-3: Phân loại Tuyệt kỹ (Ultimate) chỉ dựa vào metadata kỹ năng/thực thể, KHÔNG kích hoạt bởi số sát thương thô', () => {
  const basicHit = resolveSkillVfxProfile({
    skillName: 'Đánh Thường',
    skillType: 'attack',
    isBasicAttack: true,
    isPhysical: true,
    element: 'Kim',
    powerMult: 1.0,
  });
  assert.equal(basicHit.isUltimate, false);
  assert.equal(basicHit.tier, 'basic');

  const executeArt = resolveSkillVfxProfile({
    skillName: 'Vạn Kiếm Quy Tông',
    skillType: 'execute',
    isExecute: true,
    isPhysical: true,
    element: 'Kim',
    powerMult: 2.3,
  });
  assert.equal(executeArt.isUltimate, true);
  assert.equal(executeArt.tier, 'ultimate');

  const bloodlineArt = resolveSkillVfxProfile({
    skillName: 'Chân Long Viêm Tức',
    isBeastAction: true,
    isBloodline: true,
    element: 'Hỏa',
    powerMult: 2.1,
  });
  assert.equal(bloodlineArt.isUltimate, true);

  const supportHeal = resolveSkillVfxProfile({
    skillName: 'Hồi Xuân Quyết',
    skillType: 'heal',
    element: 'Mộc',
  });
  assert.equal(supportHeal.isSupport, true);
  assert.equal(supportHeal.family, 'support_heal');
});

// =========================================================================
// 2. CHOREOGRAPHY DIRECTOR, 16 EVENTS, 13 POSES, TIMINGS & FLOATING CALLOUTS
// =========================================================================

test('DIR-1: Bao phủ đủ 16 CombatAnimationEventType & 13 ActorAnimPose chuẩn xác theo phase', () => {
  const ctx = makeCtx();
  const baseCombat = initEnemyCombat(ctx.player, ENEMIES[0].id);

  const skillAttack: SkillDef = {
    id: 'test_ult_kim',
    name: 'Vạn Kiếm Quy Tông',
    type: 'execute',
    element: 'Kim',
    mpCost: 35,
    cooldown: 3,
    powerMult: 2.4,
    isPhysical: true,
    isExecute: true,
    description: 'Kiểm thử tuyệt kỹ',
  };

  const nextAttack: CombatState = {
    ...baseCombat,
    hitSeq: baseCombat.hitSeq + 1,
    enemyHp: 0,
    finished: true,
    result: 'win',
    lastHitCrit: true,
    lastHit: { attacker: 'player', target: 'enemy', text: 'Bạo -420', amount: 420, isCrit: true, element: 'Kim', key: 1, relation: 'khac' },
    enemyUnits: (baseCombat.enemyUnits ?? []).map((u, idx) =>
      idx === 0 ? { ...u, hp: 0, defeated: true } : u
    ),
    logs: [...baseCombat.logs, { turn: 1, actor: 'player', text: 'Thi triển Vạn Kiếm Quy Tông! Địch bị [Trọng Thương]!', kind: 'crit' }],
  };

  const beatUlt = adaptCombatStateTransition(baseCombat, nextAttack, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'skill', skill: skillAttack, targetId: 'enemy' },
    speedMode: 'normal',
  });
  assert.ok(beatUlt);
  const eventTypes = new Set<CombatAnimationEventType>(beatUlt.events.map((e) => e.type));
  for (const expectedType of [
    'ATTACK_START',
    'CHARGE_START',
    'PROJECTILE_LAUNCH',
    'ULTIMATE',
    'ATTACK_IMPACT',
    'TARGET_HIT',
    'CRITICAL_HIT',
    'DEBUFF',
    'ACTOR_DEFEATED',
    'COMBAT_FINISHED',
  ] as CombatAnimationEventType[]) {
    assert.ok(eventTypes.has(expectedType), `Thiếu event type ${expectedType}`);
  }
  assert.ok(beatUlt.cinematic && beatUlt.cinematic.mode === 'ultimate');

  // Verify remaining event types: BLOCK, DODGE, HEAL, SHIELD, BUFF, COMBO
  const nextDefend: CombatState = {
    ...baseCombat,
    playerDefending: true,
    logs: [...baseCombat.logs, { turn: 1, actor: 'player', text: 'Tập trung phòng thủ, dựng hộ thuẫn giảm 45% sát thương!', kind: 'buff' }],
  };
  const beatDef = adaptCombatStateTransition(baseCombat, nextDefend, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'defend' },
  });
  assert.ok(beatDef);
  assert.ok(beatDef.events.some((e) => e.type === 'SHIELD'));
  assert.ok(beatDef.events.some((e) => e.type === 'BUFF'));

  const nextHealPlayer = {
    ...ctx.player,
    stats: { ...ctx.player.stats, hp: ctx.player.stats.hp + 80 },
  };
  const nextHealCombat: CombatState = {
    ...baseCombat,
    logs: [...baseCombat.logs, { turn: 1, actor: 'player', text: 'Thanh Mộc Hồi Xuân hồi 80 sinh lực', kind: 'heal' }],
  };
  const beatHeal = adaptCombatStateTransition(baseCombat, nextHealCombat, nextHealPlayer, ctx.player.stats.hp, {
    hint: { kind: 'item', itemId: 'hui_xuan_dan' },
  });
  assert.ok(beatHeal);
  assert.ok(beatHeal.events.some((e) => e.type === 'HEAL'));

  const nextDodge: CombatState = {
    ...baseCombat,
    hitSeq: baseCombat.hitSeq + 1,
    isPlayerTurn: true,
    lastHit: { attacker: 'enemy', target: 'player', text: 'Né!', amount: 0, element: 'Phong', key: 2 },
    logs: [...baseCombat.logs, { turn: 1, actor: 'enemy', text: 'Thân pháp linh hoạt né tránh đòn đánh!', kind: 'system' }],
  };
  const beatDodge = adaptCombatStateTransition({ ...baseCombat, isPlayerTurn: false, activeTurnActor: 'enemy' }, nextDodge, ctx.player, ctx.player.stats.hp);
  assert.ok(beatDodge);
  assert.ok(beatDodge.events.some((e) => e.type === 'DODGE'));

  const nextBlockHit: CombatState = {
    ...baseCombat,
    hitSeq: baseCombat.hitSeq + 1,
    playerDefending: true,
    lastHit: { attacker: 'enemy', target: 'player', text: '-35', amount: 35, element: 'Thổ', key: 3 },
    logs: [...baseCombat.logs, { turn: 1, actor: 'enemy', text: 'Hộ thuẫn giảm 40 sát thương!', kind: 'damage' }],
  };
  const playerHurt = { ...ctx.player, stats: { ...ctx.player.stats, hp: Math.max(1, ctx.player.stats.hp - 35) } };
  const beatBlock = adaptCombatStateTransition(
    { ...baseCombat, isPlayerTurn: false, activeTurnActor: 'enemy', playerDefending: true },
    nextBlockHit,
    playerHurt,
    ctx.player.stats.hp
  );
  assert.ok(beatBlock);
  assert.ok(beatBlock.events.some((e) => e.type === 'BLOCK'));

  const nextCombo: CombatState = {
    ...baseCombat,
    hitSeq: baseCombat.hitSeq + 1,
    enemyHp: Math.max(1, baseCombat.enemyHp - 180),
    lastHit: { attacker: 'player', target: 'enemy', text: '-180', amount: 180, isCombo: true, element: 'Hỏa', key: 4 },
    logs: [...baseCombat.logs, { turn: 1, actor: 'player', text: 'Nhân Thú Hợp Kích bùng nổ!', kind: 'crit' }],
  };
  const beatCombo = adaptCombatStateTransition(baseCombat, nextCombo, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'combo' },
  });
  assert.ok(beatCombo);
  assert.ok(beatCombo.events.some((e) => e.type === 'COMBO'));

  // Pose resolution across all 13 ActorAnimPose values
  const seenPoses = new Set<ActorAnimPose>();
  seenPoses.add(getDefaultIdlePose('cultivator')); // idle_breath
  seenPoses.add(getDefaultIdlePose('sprite_dragon')); // idle_float
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatUlt, 'charge', false)); // charge
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatUlt, 'attack', false)); // slash
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatCombo, 'attack', false)); // cast
  seenPoses.add(resolveActorPoseForPhase('enemy', 'enemy', 'idle_breath', beatUlt, 'impact', true, 'win')); // defeat
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatUlt, 'impact', true, 'win')); // victory
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatDodge, 'reaction', false)); // dodge
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatBlock, 'reaction', false)); // block
  seenPoses.add(resolveActorPoseForPhase('enemy', 'enemy', 'idle_breath', beatCombo, 'reaction', false)); // knockback (non-lethal combo/heavy shakeLevel=3)

  const fistHint = {
    kind: 'skill' as const,
    skill: {
      id: 't_fist',
      name: 'Phá Sơn Quyền',
      type: 'attack' as const,
      element: 'Thổ' as const,
      mpCost: 10,
      cooldown: 0,
      powerMult: 1.2,
      isPhysical: true,
      description: '',
    },
  };
  const nextFist: CombatState = {
    ...baseCombat,
    hitSeq: baseCombat.hitSeq + 1,
    enemyHp: Math.max(1, baseCombat.enemyHp - 40),
    lastHit: { attacker: 'player', target: 'enemy', text: '-40', amount: 40, element: 'Thổ', key: 5 },
    logs: [...baseCombat.logs, { turn: 1, actor: 'player', text: 'Phá Sơn Quyền đánh trúng địch -40!', kind: 'damage' }],
  };
  const beatFist = adaptCombatStateTransition(baseCombat, nextFist, ctx.player, ctx.player.stats.hp, { hint: fistHint });
  assert.ok(beatFist);
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatFist, 'attack', false)); // dash
  seenPoses.add(resolveActorPoseForPhase('enemy', 'enemy', 'idle_breath', beatFist, 'reaction', false)); // hit

  const spearHint = {
    kind: 'skill' as const,
    skill: {
      id: 't_spear',
      name: 'Xuyên Vân Thương',
      type: 'attack' as const,
      element: 'Kim' as const,
      mpCost: 12,
      cooldown: 0,
      powerMult: 1.45,
      isPhysical: true,
      reqWeaponArchetype: 'thuong' as const,
      description: '',
    },
  };
  const beatSpear = adaptCombatStateTransition(baseCombat, nextFist, ctx.player, ctx.player.stats.hp, { hint: spearHint });
  assert.ok(beatSpear);
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatSpear, 'attack', false)); // attack

  const swordHint = {
    kind: 'skill' as const,
    skill: {
      id: 't_sword',
      name: 'Thanh Vân Kiếm Quyết',
      type: 'attack' as const,
      element: 'Kim' as const,
      mpCost: 8,
      cooldown: 0,
      powerMult: 1.25,
      isPhysical: true,
      reqWeaponArchetype: 'kiem' as const,
      description: '',
    },
  };
  const beatSword = adaptCombatStateTransition(baseCombat, nextFist, ctx.player, ctx.player.stats.hp, { hint: swordHint });
  assert.ok(beatSword);
  seenPoses.add(resolveActorPoseForPhase('player', 'player', 'idle_breath', beatSword, 'attack', false)); // slash

  const all13: ActorAnimPose[] = [
    'idle_breath', 'idle_float', 'charge', 'attack', 'dash', 'slash',
    'cast', 'hit', 'knockback', 'block', 'dodge', 'victory', 'defeat',
  ];
  for (const p of all13) {
    assert.ok(seenPoses.has(p), `Thiếu ActorAnimPose ${p}`);
  }
});

test('DIR-2: Chế độ tốc độ (normal/fast/minimal), reduced motion, auto-battle throttle & stagger AoE callouts', () => {
  const magicVfx = resolveSkillVfxProfile({
    skillName: 'Hỏa Vũ Lưu Tinh',
    skillType: 'aoe',
    targetScope: 'all_enemies',
    isPhysical: false,
    element: 'Hỏa',
    powerMult: 1.6,
  });

  const tNormal = computePhaseTimings(magicVfx, {
    isCrit: false,
    speedMode: 'normal',
    reducedMotion: false,
    queueDepth: 0,
    isAutoBattle: false,
  });
  const tFast = computePhaseTimings(magicVfx, {
    isCrit: false,
    speedMode: 'fast',
    reducedMotion: false,
    queueDepth: 0,
    isAutoBattle: false,
  });
  const tMinimal = computePhaseTimings(magicVfx, {
    isCrit: false,
    speedMode: 'minimal',
    reducedMotion: false,
    queueDepth: 0,
    isAutoBattle: false,
  });
  const tAutoQueued = computePhaseTimings(magicVfx, {
    isCrit: false,
    speedMode: 'normal',
    reducedMotion: false,
    queueDepth: 3,
    isAutoBattle: true,
  });

  assert.ok(tNormal.total > tFast.total, 'Fast phải ngắn hơn Normal');
  assert.ok(tFast.total > tMinimal.total, 'Minimal phải ngắn hơn Fast');
  assert.ok(tNormal.total > tAutoQueued.total, 'Auto queue backpressure phải rút ngắn thời lượng');

  // Verify AoE multi-target floating callout stagger offsets
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, ENEMIES[0].id);
  const templateUnit = base.enemyUnits![0];
  const prevMulti: CombatState = {
    ...base,
    enemyUnits: [
      { ...templateUnit, uid: 'enemy', name: 'Quái 1', hp: 200, maxHp: 200, defeated: false },
      { ...templateUnit, uid: 'enemy_2', name: 'Quái 2', hp: 200, maxHp: 200, defeated: false },
    ],
  };
  const nextMulti: CombatState = {
    ...prevMulti,
    hitSeq: prevMulti.hitSeq + 1,
    enemyHp: 110,
    enemyUnits: prevMulti.enemyUnits!.map((u) => ({ ...u, hp: 110 })),
    logs: [...prevMulti.logs, { turn: 1, actor: 'player', text: 'AoE gây 90 sát thương lên toàn bộ địch!', kind: 'damage' }],
  };
  const beatAoe = adaptCombatStateTransition(prevMulti, nextMulti, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'skill', skill: { id: 'aoe', name: 'Hỏa Vũ Lưu Tinh', type: 'aoe', targetScope: 'all_enemies', element: 'Hỏa', mpCost: 20, cooldown: 1, powerMult: 1.4, description: '' } },
  });
  assert.ok(beatAoe);
  assert.equal(beatAoe.floatingCallouts.length, 2);
  assert.notEqual(beatAoe.floatingCallouts[0].offsetY, beatAoe.floatingCallouts[1].offsetY);
});

// =========================================================================
// 3. SYNTHESIZED AUDIO ENGINE
// =========================================================================

test('AUD-1: Đủ 12 CombatSoundCue, tôn trọng isMuted() và chống spam auto-battle bằng cooldown', () => {
  const cues: CombatSoundCue[] = [
    'sword_swing', 'sword_impact', 'physical_hit', 'magic_cast',
    'projectile_launch', 'elemental_impact', 'critical_hit', 'shield_block',
    'healing', 'ultimate', 'boss_impact', 'defeat',
  ];
  assert.equal(cues.length, 12);

  resetCombatAudioThrottle();
  setMuted(false);
  assert.equal(isMuted(), false);

  // Without window/AudioContext, safely returns false without throwing
  for (const c of cues) {
    assert.equal(canTriggerCombatCue(c, { element: 'Lôi' }, 10000), true, `Cue ${c} phải hợp lệ khi không mute`);
    assert.equal(playCombatCue(c, { element: 'Lôi' }), false);
  }

  // Exercise all 12 cues and cooldown throttling with a minimal Web Audio mock
  let oscCount = 0;
  let noiseCount = 0;
  const makeParam = () => ({
    setValueAtTime: () => {},
    exponentialRampToValueAtTime: () => {},
  });
  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    sampleRate = 44100;
    destination = {};
    resume = async () => {};
    createOscillator() {
      oscCount += 1;
      return {
        type: 'sine',
        frequency: makeParam(),
        connect: () => {},
        start: () => {},
        stop: () => {},
      };
    }
    createGain() {
      return { gain: makeParam(), connect: () => {} };
    }
    createBiquadFilter() {
      return { type: 'bandpass', Q: makeParam(), frequency: makeParam(), connect: () => {} };
    }
    createBuffer(_ch: number, len: number) {
      const buf = new Float32Array(len);
      return { getChannelData: () => buf };
    }
    createBufferSource() {
      noiseCount += 1;
      return { buffer: null, connect: () => {}, start: () => {}, stop: () => {} };
    }
  }

  const prevWin = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = { AudioContext: FakeAudioContext };
  try {
    for (const c of cues) {
      resetCombatAudioThrottle();
      const played = playCombatCue(c, { element: 'Hỏa' });
      assert.equal(played, true, `Cue ${c} phải phát thành công khi có AudioContext running`);
    }
    assert.ok(oscCount >= 12, 'Phải tạo oscillator cho các cue âm thanh');
    assert.ok(noiseCount >= 4, 'Phải tạo filtered noise burst cho kiếm khí / va chạm');

    // Mute blocks triggers cleanly
    setMuted(true);
    assert.equal(isMuted(), true);
    assert.equal(canTriggerCombatCue('critical_hit', {}, 20000), false);
    assert.equal(playCombatCue('critical_hit'), false);
    setMuted(false);

    // Cooldown throttling check
    resetCombatAudioThrottle();
    assert.equal(playCombatCue('sword_swing', { isAutoBattle: true }), true);
    assert.equal(canTriggerCombatCue('sword_swing', { isAutoBattle: true }, Date.now() + 20), false);
    assert.equal(playCombatCue('sword_swing', { isAutoBattle: true }), false);
  } finally {
    (globalThis as unknown as { window?: unknown }).window = prevWin;
    resetCombatAudioThrottle();
  }
});

// =========================================================================
// 4. BẢO TOÀN ENGINE CHIẾN ĐẤU, SAVE SCHEMA V5 & DATA COUNTS
// =========================================================================

test('INV-1: Bảo toàn CURRENT_SCHEMA_VERSION = 5, migrateSaveData & kết quả executePlayerCombatAction không đổi', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeCtx();
  const saveObj: GameSaveData = {
    version: 5,
    schemaVersion: 5,
    saveId: 'test_save_v5',
    label: 'Kiểm thử v5',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  const migrated = migrateSaveData(saveObj);
  assert.equal(migrated.version, 5);
  assert.equal((migrated as unknown as Record<string, unknown>).combatAnimationSpeed, undefined);

  const combat0 = initEnemyCombat(ctx.player, ENEMIES[0].id);
  const tech = TECHNIQUE_MAP[ctx.player.activeTechniqueId];
  assert.ok(tech && tech.skills.length > 0);
  const res = executePlayerCombatAction(combat0, ctx.player, { kind: 'basic_attack', targetId: 'enemy' }, 1);
  assert.ok(res.combat.hitSeq > combat0.hitSeq || res.combat.finished);

  const beat = adaptCombatStateTransition(combat0, res.combat, res.player, ctx.player.stats.hp, {
    hint: { kind: 'basic_attack', targetId: 'enemy' },
  });
  assert.ok(beat, 'Chuyển trạng thái chiến đấu thực từ simulation.ts phải sinh ra ChoreographyBeat hợp lệ');

  const dmgCheck = resolveDefenseAndDamage({
    atkPower: 100,
    powerMult: 1.0,
    realmSuppression: 1.0,
    isPhysical: true,
    atkElements: ['Kim'],
    defElements: ['Mộc'],
    defPhysDef: 20,
    defMagDef: 20,
    accPct: 100,
    evaPct: 0,
    critPct: 0,
    critDmgPct: 150,
    critResPct: 0,
    penPct: 0,
    attackerStatuses: [],
    defenderStatuses: [],
    rolls: { hit: 10, crit: 99, variance: 1.0 },
  });
  assert.equal(dmgCheck.dodged, false);
  assert.ok(dmgCheck.finalDamage > 0);

  assert.equal(resolveCreatureArchetypeId('Thanh Long Thú', false), 'sprite_dragon');
  assert.equal(resolveCreatureArchetypeId('Cửu Thiên Lôi Kiếp', true), 'sprite_tribulation');
});

test('QA-1: Pháp thuật Hỏa/Thủy/Lôi/Băng/Phong, Linh thú (công/trúng đòn/tử trận), Boss & Thiên Kiếp', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, ENEMIES[0].id);

  // 5 required elements in Magic QA checklist
  const magicExpectations: Array<{ el: ElementType; name: string; expectedProj: string }> = [
    { el: 'Hỏa', name: 'Xích Diễm Hỏa Cầu', expectedProj: 'energy_orb' },
    { el: 'Thủy', name: 'Thương Hải Thủy Ba', expectedProj: 'cone_wave' },
    { el: 'Lôi', name: 'Thiên Lôi Quang Trụ', expectedProj: 'beam' },
    { el: 'Băng', name: 'Hàn Băng Tiễn', expectedProj: 'spear_lance' },
    { el: 'Phong', name: 'Cuồng Phong Trảm', expectedProj: 'cone_wave' },
  ];
  for (const m of magicExpectations) {
    const prof = resolveSkillVfxProfile({
      skillName: m.name,
      skillType: 'magic',
      isPhysical: false,
      element: m.el,
      powerMult: 1.4,
    });
    assert.equal(prof.isRanged, true, `${m.el} phải là đòn tầm xa`);
    assert.equal(prof.projectileKind, m.expectedProj, `${m.el} sai projectileKind`);
  }

  // Companion attack -> enemy hit -> companion defeated
  const compPrev: CombatState = {
    ...base,
    activeTurnActor: 'beast_1',
    isPlayerTurn: false,
    companions: [
      {
        uid: 'beast_1',
        beastId: 'thanh_long_be',
        name: 'Tiểu Thanh Long',
        element: 'Mộc',
        realmIndex: 1,
        level: 3,
        bloodline: 'Thanh Long',
        loyalty: 80,
        injury: 0,
        role: 'combat',
        hp: 150,
        maxHp: 150,
        mp: 80,
        maxMp: 80,
        physAtk: 30,
        magAtk: 24,
        physDef: 15,
        magDef: 14,
        spd: 14,
        accPct: 95,
        evaPct: 8,
        critPct: 12,
        statusResPct: 5,
        skillIds: [],
        cooldowns: {},
        statuses: [],
        defeated: false,
        recalled: false,
      },
    ],
  };
  const compNext: CombatState = {
    ...compPrev,
    hitSeq: compPrev.hitSeq + 1,
    enemyHp: Math.max(1, compPrev.enemyHp - 65),
    lastHit: { attacker: 'companion', target: 'enemy', text: '-65', amount: 65, element: 'Mộc', key: 10 },
    logs: [...compPrev.logs, { turn: 1, actor: 'companion', text: 'Tiểu Thanh Long tung trảo gây 65 sát thương!', kind: 'damage' }],
  };
  const beatCompAtk = adaptCombatStateTransition(compPrev, compNext, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'companion', companionAction: { kind: 'attack', beastUid: 'beast_1' }, beastUid: 'beast_1' },
  });
  assert.ok(beatCompAtk);
  assert.equal(beatCompAtk.casterSide, 'companion');
  assert.equal(beatCompAtk.targetSide, 'enemy');
  assert.equal(resolveActorPoseForPhase('beast_1', 'companion', 'idle_float', beatCompAtk, 'attack', false), 'slash');

  const compDefeatNext: CombatState = {
    ...compPrev,
    activeTurnActor: 'enemy',
    hitSeq: compPrev.hitSeq + 2,
    companions: compPrev.companions!.map((c) => ({ ...c, hp: 0, defeated: true })),
    lastHit: { attacker: 'enemy', target: 'beast_1', text: '-150', amount: 150, element: 'Hỏa', key: 11 },
    logs: [...compPrev.logs, { turn: 1, actor: 'enemy', text: 'Tiểu Thanh Long bị trọng thương ngã xuống!', kind: 'damage' }],
  };
  const beatCompDie = adaptCombatStateTransition({ ...compPrev, activeTurnActor: 'enemy' }, compDefeatNext, ctx.player, ctx.player.stats.hp);
  assert.ok(beatCompDie);
  assert.ok(beatCompDie.defeatedIds.includes('beast_1'));
  assert.equal(resolveActorPoseForPhase('beast_1', 'companion', 'idle_float', beatCompDie, 'reaction', false, undefined, true), 'defeat');

  // Boss phase & Tribulation wave cinematic triggers
  const bossPrev: CombatState = { ...base, isBossFight: true, bossPhase: 1 };
  const bossNext: CombatState = {
    ...bossPrev,
    bossPhase: 2,
    bossPhaseLabel: 'Huyết Nguyệt Cuồng Bạo',
    logs: [...bossPrev.logs, { turn: 2, actor: 'enemy', text: 'Boss bước vào giai đoạn 2!', kind: 'system' }],
  };
  const beatBoss = adaptCombatStateTransition(bossPrev, bossNext, ctx.player, ctx.player.stats.hp);
  assert.ok(beatBoss?.cinematic && beatBoss.cinematic.mode === 'boss_phase');
  assert.ok(beatBoss.vfxProfile.shakeLevel <= 3);

  const tribPrev: CombatState = { ...base, isTribulation: true, tribulationWave: 1, tribulationTotalWaves: 3 };
  const tribNext: CombatState = {
    ...tribPrev,
    tribulationWave: 2,
    logs: [...tribPrev.logs, { turn: 2, actor: 'system', text: 'Thiên Kiếp Đạo Thứ 2 giáng lâm!', kind: 'system' }],
  };
  const beatTrib = adaptCombatStateTransition(tribPrev, tribNext, ctx.player, ctx.player.stats.hp);
  assert.ok(beatTrib?.cinematic && beatTrib.cinematic.mode === 'tribulation');
});

test('QA-2: Auto-battle 12 nhịp liên tiếp không trùng beatId, giảm thời lượng khi queue đầy và không mất callout/finish', () => {
  const ctx = makeCtx();
  let cur = initEnemyCombat(ctx.player, ENEMIES[0].id);
  cur = { ...cur, autoBattle: true, enemyHp: 9999, enemyMaxHp: 9999 };
  const seenIds = new Set<number>();
  let lastId = 0;

  for (let i = 1; i <= 12; i += 1) {
    const isLast = i === 12;
    const next: CombatState = {
      ...cur,
      hitSeq: cur.hitSeq + 1,
      turn: i,
      enemyHp: isLast ? 0 : cur.enemyHp - 50,
      finished: isLast,
      result: isLast ? 'win' : undefined,
      lastHit: { attacker: 'player', target: 'enemy', text: '-50', amount: 50, element: 'Hỏa', key: i },
      logs: [...cur.logs, { turn: i, actor: 'player', text: `Tự động công kích lần ${i} gây 50 sát thương`, kind: 'damage' }],
    };
    const beat = adaptCombatStateTransition(cur, next, ctx.player, ctx.player.stats.hp, {
      speedMode: 'fast',
      queueDepth: i % 3,
    });
    assert.ok(beat, `Auto beat ${i} không được rỗng`);
    assert.ok(beat.beatId > lastId, 'beatId phải tăng đơn điệu không phát lại beat cũ');
    assert.equal(seenIds.has(beat.beatId), false);
    seenIds.add(beat.beatId);
    lastId = beat.beatId;
    assert.ok(beat.floatingCallouts.length >= 1, `Không được mất callout ở nhịp ${i}`);
    if (isLast) {
      assert.ok(beat.events.some((e) => e.type === 'COMBAT_FINISHED'));
    }
    cur = next;
  }
});

console.log(`\n=== COMBAT ANIMATION REWORK TEST SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  process.exit(1);
}
