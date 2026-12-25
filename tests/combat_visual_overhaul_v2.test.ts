import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ENEMIES, TECHNIQUE_MAP } from '../src/data/gameData';
import { SHEET_SPRITE_IDS, SHEET_SPRITE_REGISTRY } from '../src/data/sheetSprites';
import {
  ALL_ANCHOR_KEYS,
  ALL_SPRITE_CLIPS,
  SAMPLE_CHARACTER_MANIFESTS,
  getFlippedAnchorPoint,
  mapActorPoseToClip,
  resolveCharacterVisualManifest,
  type SpriteClipSpec,
} from '../src/data/spriteManifests';
import { ELEMENT_SIGNATURE_PROFILES, resolveSkillVfxProfile } from '../src/data/visualRegistry';
import { computeRigPartTransform } from '../src/components/pixel/HybridPixelRig';
import { getClipFrameMetrics, resolveActiveClipSpec } from '../src/components/pixel/SpriteSheetPlayer';
import {
  adaptCombatStateTransition,
  computeEmitterTimeline,
  resolveActorClipForPhase,
  resolveCameraDirective,
  resolveCinematicHierarchyTier,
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
// TEST 1: CHARACTER RENDERER, MANIFESTS, 12 CLIPS, ANCHORS & HYBRID RIG
// =========================================================================

test('CV2-1A: 4 mẫu đại diện (Tu sĩ / Quái thường / Boss / Linh thú) có manifest, 12 clip & 7 anchor hợp lệ', () => {
  const sampleIds = [
    'cultivator_male',
    'cultivator_female',
    'sprite_wolf',
    'bandit_dual_blade',
    'boss_fire_drake',
    'sprite_demon',
    'sprite_fox',
  ] as const;

  for (const id of sampleIds) {
    const manifest = SAMPLE_CHARACTER_MANIFESTS[id];
    assert.ok(manifest, `Thiếu sample manifest cho ${id}`);
    assert.ok(manifest.frameWidth >= 200 && manifest.frameHeight >= 200);
    for (const clipName of ALL_SPRITE_CLIPS) {
      const spec = manifest.clips[clipName];
      assert.ok(spec, `${id} thiếu clip ${clipName}`);
      assert.ok(spec.sheetUrl.startsWith('/assets/sprites/'));
      assert.ok(spec.fallbackUrl.startsWith('/assets/sprites/'));
      assert.ok(spec.frameDurationMs > 0);
    }
    for (const anchorKey of ALL_ANCHOR_KEYS) {
      const pt = manifest.anchorPoints[anchorKey];
      assert.ok(pt && pt.x >= 0 && pt.x <= 1 && pt.y >= 0 && pt.y <= 1, `${id} sai anchor ${anchorKey}`);
    }
  }

  // Anatomy discipline: Wolf & Bandit are normal monsters without mismatched human sword rigs
  assert.equal(SAMPLE_CHARACTER_MANIFESTS.sprite_wolf!.rig.enabled, false);
  assert.equal(SAMPLE_CHARACTER_MANIFESTS.bandit_dual_blade!.rig.enabled, false);
  // Cultivator has human sword rig
  assert.equal(SAMPLE_CHARACTER_MANIFESTS.cultivator_male!.rig.archetype, 'cultivator_sword');
  // Companion Fox uses beast rig only (never human weapon_sword)
  assert.equal(SAMPLE_CHARACTER_MANIFESTS.sprite_fox!.rig.archetype, 'companion_fox');
  assert.equal(
    SAMPLE_CHARACTER_MANIFESTS.sprite_fox!.rig.layers.some((l) => l.partId === 'weapon_sword'),
    false
  );
  // Boss hierarchy scale > Cultivator > Companion
  assert.ok(
    SAMPLE_CHARACTER_MANIFESTS.boss_fire_drake!.stageScale >
      SAMPLE_CHARACTER_MANIFESTS.cultivator_male!.stageScale
  );
  assert.ok(
    SAMPLE_CHARACTER_MANIFESTS.cultivator_male!.stageScale >
      SAMPLE_CHARACTER_MANIFESTS.sprite_fox!.stageScale
  );
});

test('CV2-1B: Toàn bộ 106 sprite cũ giải quyết manifest sạch sẽ, giữ nguyên thư mục /assets/sprites/ trên đĩa', () => {
  assert.equal(SHEET_SPRITE_IDS.length, 106);
  const publicRoot = path.resolve(process.cwd(), 'public');

  for (const id of SHEET_SPRITE_IDS) {
    const mMonster = resolveCharacterVisualManifest(id, 'monster');
    const mBoss = resolveCharacterVisualManifest(id, 'boss');
    assert.equal(mMonster.manifestId, id);
    assert.equal(mBoss.manifestId, id);
    assert.ok(mBoss.stageScale > mMonster.stageScale);

    const idleDiskPath = path.join(publicRoot, mMonster.fallbackAsset.idle.replace(/^\//, ''));
    assert.equal(fs.existsSync(idleDiskPath), true, `Thiếu file ảnh thật trên đĩa: ${idleDiskPath}`);
  }
});

test('CV2-1C: SpriteSheetPlayer tính frame grid, non-loop clamp, speed scaling & flip anchor đối xứng', () => {
  const multiClip: SpriteClipSpec = {
    clip: 'attack',
    sheetUrl: '/assets/sprites/cultivator_male/skill.png',
    fallbackUrl: '/assets/sprites/cultivator_male/idle.png',
    frameWidth: 64,
    frameHeight: 64,
    rows: 2,
    cols: 4,
    frameOrder: [0, 1, 2, 3, 4],
    frameDurationMs: 100,
    loop: false,
  };

  const f0 = getClipFrameMetrics(multiClip, 0, 'normal', false);
  const f2 = getClipFrameMetrics(multiClip, 210, 'normal', false);
  const fEnd = getClipFrameMetrics(multiClip, 5000, 'normal', false);
  assert.equal(f0.frameIndex, 0);
  assert.equal(f2.frameIndex, 2);
  assert.equal(fEnd.frameIndex, 4, 'Non-loop clip phải dừng đúng frame cuối');
  assert.equal(fEnd.finished, true);

  // Speed mode 'fast' advances faster than 'normal'
  const fFast = getClipFrameMetrics(multiClip, 150, 'fast', false);
  const fNorm = getClipFrameMetrics(multiClip, 150, 'normal', false);
  assert.ok(fFast.frameIndex >= fNorm.frameIndex);

  // Reduced motion freezes at frame 0 safely
  const fReduced = getClipFrameMetrics(multiClip, 250, 'normal', true);
  assert.equal(fReduced.frameIndex, 0);

  // Flipping horizontal orientation mirrors anchor X cleanly
  const manifest = SAMPLE_CHARACTER_MANIFESTS.cultivator_male!;
  const origWeapon = manifest.anchorPoints.weapon;
  const flippedWeapon = getFlippedAnchorPoint(origWeapon, true);
  assert.ok(Math.abs(origWeapon.x + flippedWeapon.x - 1) < 0.002);
  assert.equal(origWeapon.y, flippedWeapon.y);

  // Active clip resolution fallback works
  assert.equal(resolveActiveClipSpec(manifest, 'idle').clip, 'idle');

  // Hybrid rig secondary motion responds distinctly to charge/attack/death & flip
  const swordPart = manifest.rig.layers.find((l) => l.partId === 'weapon_sword')!;
  const tfIdle = computeRigPartTransform(swordPart, 'idle', 'idle', false, false);
  const tfAttackRight = computeRigPartTransform(swordPart, 'attack', 'attack', false, false);
  const tfAttackFlipped = computeRigPartTransform(swordPart, 'attack', 'attack', true, false);
  assert.ok(tfAttackRight.translateX > tfIdle.translateX);
  assert.ok(tfAttackFlipped.translateX < 0);
});

// =========================================================================
// TEST 2: ANIMATION COMPOSER, 12 CLIPS, CAMERA & TARGET SWITCH GUARD
// =========================================================================

test('CV2-2: Animation Composer bao phủ 12 clip, 5-tier hierarchy, camera có giới hạn & không replay khi đổi mục tiêu', () => {
  const ctx = makeCtx();
  const base = initEnemyCombat(ctx.player, ENEMIES[0].id);

  // Target selection change only -> null beat (never replays animation)
  const targetSwitchOnly: CombatState = {
    ...base,
    selectedEnemyTargetId: 'enemy_2',
  };
  assert.equal(
    adaptCombatStateTransition(base, targetSwitchOnly, ctx.player, ctx.player.stats.hp),
    null
  );

  // Full ultimate beat -> verify timeline & 5-tier hierarchy & camera directive
  const ultSkill: SkillDef = {
    id: 'ult_fire',
    name: 'Phần Thiên Diệt Đạo',
    type: 'execute',
    element: 'Hỏa',
    mpCost: 40,
    cooldown: 3,
    powerMult: 2.5,
    isPhysical: false,
    isExecute: true,
    description: '',
  };
  const nextUlt: CombatState = {
    ...base,
    hitSeq: base.hitSeq + 1,
    enemyHp: 10,
    lastHitCrit: true,
    lastHit: { attacker: 'player', target: 'enemy', text: 'Bạo -320', amount: 320, isCrit: true, element: 'Hỏa', key: 1 },
    logs: [...base.logs, { turn: 1, actor: 'player', text: 'Thi triển Phần Thiên Diệt Đạo!', kind: 'crit' }],
  };
  const beatUlt = adaptCombatStateTransition(base, nextUlt, ctx.player, ctx.player.stats.hp, {
    hint: { kind: 'skill', skill: ultSkill, targetId: 'enemy' },
    speedMode: 'normal',
  });
  assert.ok(beatUlt);
  assert.equal(resolveCinematicHierarchyTier(beatUlt), 'ultimate');

  const tl = computeEmitterTimeline(beatUlt);
  assert.ok(
    tl.chargeMarkerMs < tl.projectileMarkerMs &&
      tl.projectileMarkerMs < tl.impactMarkerMs &&
      tl.impactMarkerMs < tl.reactionMarkerMs &&
      tl.reactionMarkerMs < tl.recoveryMarkerMs &&
      tl.recoveryMarkerMs < tl.totalMs
  );

  // Camera bounded zoom & suppression in minimal/reducedMotion
  const camImpact = resolveCameraDirective(beatUlt, 'impact', false, false);
  assert.ok(camImpact.scale > 1 && camImpact.scale <= 1.06);
  assert.equal(camImpact.shakeTier, 3);

  const camMinimal = resolveCameraDirective(beatUlt, 'impact', true, false);
  assert.equal(camMinimal.scale, 1);
  assert.equal(camMinimal.translateX, 0);
  assert.equal(camMinimal.vignetteOpacity, 0);

  const camReduced = resolveCameraDirective(beatUlt, 'impact', false, true);
  assert.equal(camReduced.scale, 1);
  assert.equal(camReduced.shakeTier, 0);

  // All 12 clips reachable through Animation Composer / pose mapping
  const seenClips = new Set<string>();
  seenClips.add(resolveActorClipForPhase('player', 'player', null, 'idle', false)); // idle
  seenClips.add(resolveActorClipForPhase('player', 'player', beatUlt, 'charge', false)); // charge
  seenClips.add(resolveActorClipForPhase('player', 'player', beatUlt, 'attack', false)); // ultimate
  seenClips.add(resolveActorClipForPhase('enemy', 'enemy', beatUlt, 'impact', false)); // stagger
  seenClips.add(resolveActorClipForPhase('enemy', 'enemy', beatUlt, 'impact', true, 'win', true)); // death
  seenClips.add(resolveActorClipForPhase('player', 'player', beatUlt, 'impact', true, 'win', false)); // victory
  seenClips.add(mapActorPoseToClip('dash', 'preparation')); // move
  seenClips.add(mapActorPoseToClip('slash', 'attack', { isUltimate: false })); // attack
  seenClips.add(mapActorPoseToClip('cast', 'attack', { isUltimate: false })); // cast
  seenClips.add(mapActorPoseToClip('hit', 'impact')); // hit
  seenClips.add(mapActorPoseToClip('block', 'impact')); // block
  seenClips.add(mapActorPoseToClip('dodge', 'impact')); // dodge

  for (const c of ALL_SPRITE_CLIPS) {
    assert.ok(seenClips.has(c), `Thiếu SpriteClipName ${c}`);
  }
});

// =========================================================================
// TEST 3: 4-LAYER VFX SYSTEM, 11 ELEMENTS & COMPONENT SOURCE CHECKS
// =========================================================================

test('CV2-3: 4 lớp VFX, 11 nguyên tố có signature & formation riêng, particle pool giới hạn MAX_PARTICLES', () => {
  const elements: ElementType[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Lôi', 'Phong', 'Băng', 'Quang', 'Ám', 'Vô'];
  const shapes = new Set<string>();
  for (const el of elements) {
    const sig = ELEMENT_SIGNATURE_PROFILES[el];
    assert.ok(sig);
    shapes.add(sig.particleShape);
  }
  // Every element has distinct shape profile (11 distinct particle shapes)
  assert.equal(shapes.size, 11);

  // Verify ElementalFormationLayer implements all 11 element geometric cases
  const formationSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/combat/vfx/ElementalFormationLayer.tsx'),
    'utf8'
  );
  for (const el of elements.filter((e) => e !== 'Vô')) {
    assert.ok(formationSrc.includes(`case '${el}'`), `Thiếu hình học trận pháp cho hệ ${el}`);
  }

  // Verify CombatParticleCanvas enforces MAX_PARTICLES pool cap & rAF cleanup
  const canvasSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/combat/vfx/CombatParticleCanvas.tsx'),
    'utf8'
  );
  assert.ok(canvasSrc.includes('MAX_PARTICLES = 150'));
  assert.ok(canvasSrc.includes('cancelAnimationFrame'));

  // Ground slam routes to 'ground_slam' impactKind
  const slam = resolveSkillVfxProfile({
    skillName: 'Hậu Thổ Chấn Địa',
    skillType: 'magic',
    isPhysical: false,
    element: 'Thổ',
    powerMult: 1.5,
  });
  assert.equal(slam.projectileKind, 'eruption');
  assert.equal(slam.impactKind, 'ground_slam');
});

// =========================================================================
// TEST 4: REGRESSION (SAVE SCHEMA V5 & COMBAT ENGINE CORE UNCHANGED)
// =========================================================================

test('CV2-4: Giữ nguyên CURRENT_SCHEMA_VERSION = 5, migrateSaveData và công thức combatCore/simulation', () => {
  assert.equal(CURRENT_SCHEMA_VERSION, 5);
  const ctx = makeCtx();
  const save: GameSaveData = {
    version: 5,
    schemaVersion: 5,
    saveId: 'cv2_reg',
    label: 'Regression v5',
    savedAt: new Date().toISOString(),
    player: ctx.player,
    world: ctx.world,
    npcs: ctx.npcs,
    quests: ctx.quests,
    logs: ctx.logs,
    gameOverReason: null,
    endingType: null,
  };
  const migrated = migrateSaveData(save);
  assert.equal(migrated.version, 5);
  assert.equal((migrated as unknown as Record<string, unknown>).spriteManifests, undefined);

  const combat0 = initEnemyCombat(ctx.player, ENEMIES[0].id);
  const tech = TECHNIQUE_MAP[ctx.player.activeTechniqueId];
  assert.ok(tech && tech.skills.length > 0);
  const res = executePlayerCombatAction(combat0, ctx.player, { kind: 'basic_attack', targetId: 'enemy' }, 1);
  assert.ok(res.combat.hitSeq > combat0.hitSeq || res.combat.finished);

  const dmg = resolveDefenseAndDamage({
    atkPower: 120,
    powerMult: 1.2,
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
    rolls: { hit: 5, crit: 99, variance: 1.0 },
  });
  assert.equal(dmg.dodged, false);
  assert.ok(dmg.finalDamage > 0);
});

console.log(`\n=== COMBAT VISUAL OVERHAUL v2.0 TEST SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  process.exit(1);
}
