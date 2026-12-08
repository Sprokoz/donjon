import { soundEngine } from './soundEngine';
import { getSkillEffectPalette } from './cosmetics';
import {
  AmbientMote,
  BOONS_CATALOG,
  BoonDef,
  BoonId,
  Boss,
  BossChannelKind,
  BOSS_ARENA_HEIGHT,
  BOSS_ARENA_WIDTH,
  BOSS_VARIANTS,
  BossProjectile,
  BossType,
  BossVariantDef,
  BossVariantId,
  CameraState,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CheatsConfig,
  ChestDrop,
  ChestLootEntry,
  ChestRarity,
  clampPlayerToArenaAndHallways,
  ClassSkillDef,
  CoinBurstEvent,
  ComicSlash,
  ControlsConfig,
  CosmeticId,
  DeathEffect,
  DEFAULT_CHEATS,
  DIFFICULTY_SETTINGS,
  DifficultyConfig,
  DifficultyKey,
  DUNGEON_ARENA_HEIGHT,
  DUNGEON_ARENA_WIDTH,
  DungeonGate,
  EclipseBeacon,
  EclipseMirror,
  EclipsePrison,
  EclipsePylon,
  Enemy,
  EnemyType,
  EnergyWave,
  FinalVoteState,
  FloatingText,
  FloorMapHudSnapshot,
  GameMode,
  GateDir,
  getDifficultyLootMultiplier,
  getGateHallwayBounds,
  getScrollUpgradeSummary,
  GroundLootDrop,
  HERO_CLASSES,
  HeroClassId,
  HollowBeamEffect,
  HudSnapshot,
  InvaderHandState,
  Knife,
  LeaderboardEntry,
  LOOT_CATALOG,
  LOOT_RARITY_META,
  LootItem,
  LootRarity,
  MAX_INVENTORY_SLOTS,
  Medkit,
  OniCursedZone,
  OniShrine,
  OniSpiritBomb,
  Particle,
  Player,
  PlayerHudState,
  PlayerId,
  PlayerMatchRecord,
  PlayerMatchStats,
  PlayerProjectile,
  PvpHudState,
  PvpPlayerStanding,
  RECALL_SHARDS_REQUIRED,
  computeRecallYieldMultiplier,
  normalizeRelicQualities,
  RelicDrop,
  RelicType,
  RoomKind,
  RunSummary,
  ShopItem,
  ShopNpc,
  SkillEffectId,
  SkillScrollDrop,
  SkillScrollItem,
  SkillZone,
  SlashArc,
  StageKey,
  TelegraphLine,
  VoidDecoy,
  VoidRift,
  VoidTentacle,
  WEAPONS_CATALOG,
  WeaponClassId,
  WeaponDrop,
  WeaponId,
} from './types';

export interface PersistedRoomState {
  key: string;
  gx: number;
  gy: number;
  kind: RoomKind;
  stage: StageKey;
  bossStage?: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss';
  bossVariantId?: BossVariantId;
  label: string;
  connections: Partial<Record<GateDir, string>>;
  visited: boolean;
  cleared: boolean;
  revealed: boolean;
  enemies: Enemy[];
  chests: ChestDrop[];
  weaponDrops: WeaponDrop[];
  scrollDrops: SkillScrollDrop[];
  lootDrops: GroundLootDrop[];
  shopItems: ShopItem[];
  medkits: Medkit[];
  relics: RelicDrop[];
  nextFloorPortalOpen?: boolean;
}

export interface SafeZone {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface GameRuntime {
  difficulty: DifficultyKey;
  diffSettings: DifficultyConfig;
  mode: GameMode;
  numPlayers: number;
  isOnlineCampaign: boolean;
  isLocalCoop?: boolean;
  isTeamworkPractice: boolean;
  roomKind: RoomKind;
  roomDepth: number;
  roomWave: number;
  roomTotalWaves: number;
  floorNumber: number;
  loopLevel: number;
  currentRoomKey: string;
  floorGrid: Record<string, PersistedRoomState>;
  floorMapRev: number;
  bossesDefeatedCount: number;
  chests: ChestDrop[];
  weaponDrops: WeaponDrop[];
  scrollDrops: SkillScrollDrop[];
  lootDrops: GroundLootDrop[];
  coinBursts: CoinBurstEvent[];
  skillZones: SkillZone[];
  gates: DungeonGate[];
  shopItems: ShopItem[];
  shopNpc: ShopNpc | null;
  lastKilledPos: { x: number; y: number } | null;
  finalVote: FinalVoteState | null;
  finalVoteResolveDelay: number;
  recallCraftAnimTimer: number;
  recallCraftInitiatorName: string | null;
  recallCraftShardsUsed?: number;
  recallChannelTimer: number;
  recallChannelMax: number;
  pendingRecallQuality?: number;
  extractionLootMultiplier?: number;
  pingByPlayer: Record<number, number | null>;
  playerNames: Record<number, string>;
  playerColors: Record<number, string>;
  playerClasses: Record<number, HeroClassId>;
  playerCosmetics: Record<number, CosmeticId | null>;
  playerSkillEffects: Record<number, SkillEffectId | null>;
  stage: StageKey;
  waveNumber: number;
  bossType: BossType;
  lastBossVariantId?: BossVariantId;
  isBossLevel: boolean;
  arenaWidth: number;
  arenaHeight: number;
  camera: CameraState;
  bossVoiceLine: string | null;
  bossVoiceTimer: number;
  players: Player[];
  playerProjectiles: PlayerProjectile[];
  voidDecoys: VoidDecoy[];
  telegraphLines: TelegraphLine[];
  knives: Knife[];
  enemies: Enemy[];
  boss: Boss;
  bossProjectiles: BossProjectile[];
  voidTentacles: VoidTentacle[];
  oniShrines: OniShrine[];
  oniCursedZones: OniCursedZone[];
  oniSpiritBombs: OniSpiritBomb[];
  eclipseBeacons: EclipseBeacon[];
  eclipsePylons: EclipsePylon[];
  eclipsePrison: EclipsePrison | null;
  eclipseMirrors: EclipseMirror[];
  eclipseMarkedBy: PlayerId | null;
  eclipseMarkTimer: number;
  eclipseCounterFlashTimer: number;
  eclipseSyncTimer: number;
  eclipseTetherTimer: number;
  eclipseSanctuaryActive: boolean;
  floorRoomsVisitedCount: number;
  invaderSpawnedThisFloor: boolean;
  invaderStairsCount?: number;
  invaderHands: InvaderHandState[];
  invaderEyeAngle: number;
  invaderEyeCharge: number;
  medkits: Medkit[];
  relics: RelicDrop[];
  dustParticles: Particle[];
  deathEffects: DeathEffect[];
  slashArcs: SlashArc[];
  floatingTexts: FloatingText[];
  comicSlashes: ComicSlash[];
  voidRifts: VoidRift[];
  energyWaves: EnergyWave[];
  hollowBeams: HollowBeamEffect[];
  ambientMotes: AmbientMote[];
  activeBoons: BoonId[];
  score: number;
  stylePoints: number;
  grazes: number;
  kills: number;
  elapsedSeconds: number;
  stageElapsed: number;
  maxCombo: number;
  playerCombos: Record<number, { count: number; timer: number }>;
  medkitSpawnTimer: number;
  relicSpawnTimer: number;
  medkitInventoryCount: number;
  medkitNotif: string | null;
  medkitNotifTimer: number;
  phaseAnnounce: { text: string; color: string } | null;
  phaseAnnounceTimer: number;
  screenShake: number;
  freezeTime: number;
  hitstopCooldown: number;
  introPlaying: boolean;
  introTimer: number;
  fadeOpacity: number;
  warningFlash: number;
  timeScale: number;
  landingSlowRemaining: number;
  bossNameReveal: boolean;
  bossDeadTimer: number;
  bossDeadBeat: number;
  gameOver: boolean;
  victory: boolean;
  extracted?: boolean;
  nextUid: number;
  p1SafeZone: SafeZone;
  p2SafeZone: SafeZone;
  isTutorial: boolean;
  tutorialStep: number;
  tutorialSkillUses: number;
  tutorialGrazesStart: number;
  tutorialDashDodges: number;
  tutorialKillsStart: number;
  tutorialFireTimer: number;
  tutorialWeapon: WeaponId;
  tutorialCounterDone: boolean;
  tutorialBeacons: { x: number; y: number; reached: boolean; label: string }[];
  tutorialChestStage: number;
  tutorialStepDelayTimer: number;
  practiceAttackTimer: number;
  practiceWeapon: WeaponId;
  cheats: CheatsConfig;
  cheatsUsed: boolean;
  bossHitCooldowns: Record<number, number>;
  bossProjBurstCooldowns: Record<number, number>;
  dungeonCleanDodgeTimer: number;
  pvpSeed?: number;
  pvpDuration?: number;
  pvpTimeRemaining?: number;
  pvpLocalPoints?: number;
  pvpMatchEnded?: boolean;
  pvpState?: PvpHudState | null;
  pvpAiRivals?: Array<{
    id: PlayerId;
    name: string;
    color: string;
    heroClass: HeroClassId;
    weapon: WeaponId;
    points: number;
    floorNumber: number;
    roomDepth: number;
    kills: number;
    bossesSlain: number;
    chestsOpened: number;
    deaths: number;
    nextTick: number;
  }>;
  pendingEvent:
    | null
    | { type: 'STAGE_CLEARED'; clearedStage: StageKey; nextStage: StageKey; offerBoons: boolean }
    | { type: 'GAME_OVER' }
    | { type: 'VICTORY' };
}

function usesWeaponSystem(rt: GameRuntime): boolean {
  return rt.isOnlineCampaign || rt.isTeamworkPractice || rt.mode === 'boss_rush' || rt.mode === 'pvp';
}

const INTRO_DURATION = 2.2;
const LANDING_TARGET_Y = 100;
const REVIVE_TIME = 3.2;
const BOSS_DEAD_DELAY = 4.2;
const MAX_PARTICLES = 120;
const MAX_BOSS_PROJECTILES = 160;
const MAX_SLASH_ARCS = 30;
const MAX_ENERGY_WAVES = 24;
const MAX_DEATH_EFFECTS = 44;
const MAX_ZODIAC_STAMPS = 8;
const MAX_COMIC_SLASHES = 12;
const MAX_VOID_RIFTS = 12;
const MAX_PLAYER_PROJECTILES = 88;
const MAX_SKILL_ZONES = 16;
const MAX_VOID_DECOYS = 16;
const MAX_FLOATING_TEXTS = 22;
const MAX_TELEGRAPH_LINES = 40;
const MAX_ONI_CURSED_ZONES = 28;
const MAX_BOSS_PROJECTILES_HARD = 220;
const MAX_COIN_BURSTS = 16;
const MAX_DASH_TRAIL = 10;
const MAX_GRAZED_IDS = 140;

export const LEADERBOARD_KEY = 'dungeon_bouncer_leaderboard_v3';

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(summary: RunSummary): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const entry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    score: Math.round(summary.score),
    rank: summary.rank,
    difficulty: summary.difficulty,
    mode: summary.mode,
    numPlayers: summary.numPlayers,
    elapsedSeconds: summary.elapsedSeconds,
    maxCombo: summary.maxCombo,
    victory: summary.victory,
    date: new Date().toLocaleDateString(),
    cheated: summary.cheated,
  };
  const updated = [...existing, entry].sort((a, b) => b.score - a.score).slice(0, 8);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function computeRank(summary: Omit<RunSummary, 'rank'>): 'S' | 'A' | 'B' | 'C' {
  if (!summary.victory) return summary.score > 4500 ? 'B' : 'C';
  const parTime = summary.mode === 'boss_rush' ? 140 : 210;
  let pts = 0;
  if (summary.elapsedSeconds <= parTime) pts += 2;
  else if (summary.elapsedSeconds <= parTime * 1.45) pts += 1;
  if (summary.maxCombo >= 8) pts += 2;
  else if (summary.maxCombo >= 4) pts += 1;
  if (summary.grazes >= 6) pts += 1;
  if (pts >= 4) return 'S';
  if (pts >= 3) return 'A';
  if (pts >= 1) return 'B';
  return 'C';
}

function getStyleRank(pts: number): HudSnapshot['styleRank'] {
  if (pts >= 90) return 'SSS';
  if (pts >= 70) return 'SS';
  if (pts >= 50) return 'S';
  if (pts >= 35) return 'A';
  if (pts >= 20) return 'B';
  if (pts >= 8) return 'C';
  return 'D';
}

export function createEmptyPlayerStats(): PlayerMatchStats {
  return {
    damageDealt: 0,
    bossDamageDealt: 0,
    healingDone: 0,
    damageTaken: 0,
    kills: 0,
    bossesSlain: 0,
    deaths: 0,
    revives: 0,
    grazes: 0,
    chestsOpened: 0,
    coinsCollected: 0,
    biggestHit: 0,
  };
}

function ensurePlayerStats(p: Player): PlayerMatchStats {
  if (!p.stats) {
    p.stats = createEmptyPlayerStats();
  }
  return p.stats;
}

function addPvpPoints(rt: GameRuntime, pts: number, label?: string, color = '#fbbf24') {
  if (rt.mode !== 'pvp' || rt.pvpMatchEnded) return;
  rt.pvpLocalPoints = Math.max(0, Math.round((rt.pvpLocalPoints || 0) + pts));
  rt.score = rt.pvpLocalPoints;
  if (label) {
    const target = rt.players.find((pl) => pl.state === 'alive') || rt.players[0];
    if (target) {
      addFloatingText(rt, target.x + target.size / 2, target.y - 26, label, color, 1.05);
    }
  }
}

function recordDamageStat(
  rt: GameRuntime,
  ownerId: PlayerId,
  dmg: number,
  opts?: { isBoss?: boolean; isKill?: boolean; isBossKill?: boolean; isElite?: boolean }
) {
  const pl = rt.players.find((p) => p.id === ownerId);
  const amount = Math.max(0, Math.round(dmg));
  if (pl) {
    const st = ensurePlayerStats(pl);
    if (amount > 0) {
      st.damageDealt += amount;
      if (opts?.isBoss) st.bossDamageDealt += amount;
      if (amount > st.biggestHit) st.biggestHit = amount;
    }
    if (opts?.isKill) st.kills += 1;
    if (opts?.isBossKill) st.bossesSlain += 1;
  }
  if (rt.mode === 'pvp') {
    if (opts?.isBoss && amount > 0) addPvpPoints(rt, 35 * Math.min(8, amount));
    if (opts?.isBossKill) addPvpPoints(rt, 1500, 'BOSS SLAIN +1500 PTS!', '#fbbf24');
    else if (opts?.isKill) addPvpPoints(rt, opts?.isElite ? 250 : 100);
  }
}

export function buildLocalPvpStanding(rt: GameRuntime): PvpPlayerStanding {
  const pl = rt.players.find((p) => !p.isBot && p.state !== 'spectator') || rt.players[0];
  const pid = pl?.id ?? 1;
  const st = pl?.stats;
  return {
    playerId: pid,
    name: pl?.name || `Player ${pid}`,
    color: pl?.color || '#ef4444',
    heroClass: pl?.heroClass || 'ronin',
    weapon: pl?.weapon || 'none',
    cosmeticId: rt.playerCosmetics?.[pid] ?? null,
    skillEffectId: rt.playerSkillEffects?.[pid] ?? null,
    points: Math.round(rt.pvpLocalPoints ?? rt.score ?? 0),
    kills: st?.kills ?? rt.kills,
    bossesSlain: st?.bossesSlain ?? rt.bossesDefeatedCount,
    chestsOpened: st?.chestsOpened ?? 0,
    floorNumber: rt.floorNumber,
    roomDepth: rt.roomDepth,
    deaths: st?.deaths ?? 0,
    hp: Math.round(pl?.hp ?? 0),
    maxHp: Math.round(pl?.maxHp ?? 100),
    alive: pl ? pl.state === 'alive' : false,
    finished: Boolean(rt.pvpMatchEnded),
    isBot: false,
  };
}

export function buildPlayerMatchRecords(rt: GameRuntime): PlayerMatchRecord[] {
  const rows: PlayerMatchRecord[] = [];
  for (const p of rt.players) {
    if (p.isBot) continue;
    const st = { ...createEmptyPlayerStats(), ...(p.stats || {}) };
    const touched =
      p.state !== 'spectator' ||
      st.damageDealt > 0 ||
      st.healingDone > 0 ||
      st.kills > 0 ||
      st.damageTaken > 0 ||
      st.chestsOpened > 0;
    if (!touched) continue;
    rows.push({
      ...st,
      playerId: p.id,
      name: p.name || `Player ${p.id}`,
      heroClass: p.heroClass,
      weapon: p.weapon,
      color: p.color,
      cosmeticId: rt.playerCosmetics?.[p.id] ?? null,
      skillEffectId: rt.playerSkillEffects?.[p.id] ?? null,
      isBot: false,
      pvpPoints: rt.mode === 'pvp' ? Math.round(rt.pvpLocalPoints ?? rt.score ?? 0) : undefined,
      floorReached: rt.floorNumber,
      awards: [],
    });
  }
  if (rows.length === 0 && rt.players[0]) {
    const p = rt.players[0];
    const st = { ...createEmptyPlayerStats(), ...(p.stats || {}) };
    rows.push({
      ...st,
      playerId: p.id,
      name: p.name || 'Player 1',
      heroClass: p.heroClass,
      weapon: p.weapon,
      color: p.color,
      cosmeticId: rt.playerCosmetics?.[p.id] ?? null,
      skillEffectId: rt.playerSkillEffects?.[p.id] ?? null,
      isBot: false,
      pvpPoints: rt.mode === 'pvp' ? Math.round(rt.pvpLocalPoints ?? rt.score ?? 0) : undefined,
      floorReached: rt.floorNumber,
      awards: [],
    });
  }
  const maxVal = (fn: (r: PlayerMatchRecord) => number) =>
    rows.reduce((m, r) => Math.max(m, fn(r)), 0);
  const topDmg = maxVal((r) => r.damageDealt);
  const topBossDmg = maxVal((r) => r.bossDamageDealt);
  const topHeal = maxVal((r) => r.healingDone);
  const topGrazes = maxVal((r) => r.grazes);
  const topChests = maxVal((r) => r.chestsOpened);
  const topRevives = maxVal((r) => r.revives);
  const minTaken = rows.reduce((m, r) => Math.min(m, r.damageTaken), Infinity);

  rows.forEach((r) => {
    const awards = r.awards || (r.awards = []);
    if (topDmg > 0 && r.damageDealt === topDmg) awards.push('TOP DMG');
    if (topBossDmg > 0 && r.bossDamageDealt === topBossDmg && (rows.length > 1 || r.bossesSlain > 0)) {
      awards.push('BOSS SLAYER');
    }
    if (topHeal > 0 && r.healingDone === topHeal) awards.push('TOP HEALER');
    if (topRevives > 0 && r.revives === topRevives) awards.push('CLUTCH MEDIC');
    if (topGrazes >= 3 && r.grazes === topGrazes) awards.push('DODGE MASTER');
    if (topChests > 0 && r.chestsOpened === topChests) awards.push('LOOT HUNTER');
    if (r.deaths === 0 && r.damageTaken === minTaken && (r.damageDealt > 0 || r.healingDone > 0)) {
      awards.push('UNTOUCHABLE');
    }
  });
  return rows;
}

function createAmbientMotes(count = 28, width = CANVAS_WIDTH, height = CANVAS_HEIGHT): AmbientMote[] {
  const motes: AmbientMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 20,
      vy: -10 - Math.random() * 24,
      size: 1.5 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return motes;
}

function createPlayer(
  id: PlayerId,
  heroClass: HeroClassId,
  x: number,
  y: number,
  color: string,
  diffSettings: DifficultyConfig,
  numPlayers: number,
  usesWeapons: boolean,
  playerName?: string,
  isBot = false,
  cosmeticId: CosmeticId | null = null,
  skillEffectId: SkillEffectId | null = null
): Player {
  const classDef = HERO_CLASSES.find((c) => c.id === heroClass) || HERO_CLASSES[0];
  const isActive = id <= numPlayers;
  const maxHp = usesWeapons ? diffSettings.baseMaxHp : diffSettings.baseMaxHp + classDef.bonusHp;

  const sMax: [number, number, number, number] = usesWeapons
    ? [12, 16, 20, 26]
    : [
        classDef.skills[0].cooldown,
        classDef.skills[1].cooldown,
        classDef.skills[2].cooldown,
        classDef.skills[3].cooldown,
      ];

  return {
    id,
    name: (playerName || `Player ${id}`).trim().slice(0, 14) || `Player ${id}`,
    isBot,
    heroClass,
    weapon: 'none',
    scrollBag: [],
    lootBag: [],
    recallRelics: 0,
    recallRelicQualities: [],
    recallShards: 0,
    potions: usesWeapons ? 1 : 0,
    potionCooldownTimer: 0,
    swapCooldownTimer: 0,
    coins: 0,
    x,
    y,
    vx: 0,
    vy: 0,
    facingAngle: Math.PI / 2,
    size: 38,
    speed: usesWeapons ? 5.2 : classDef.baseSpeed,
    color,
    hasKnife: false,
    state: isActive ? 'alive' : 'spectator',
    reviveProgress: 0,
    invulnerable: true,
    inSafeZone: true,
    safeZoneClosed: false,
    dashReady: true,
    dashTime: !usesWeapons && heroClass === 'ronin' ? 0.18 : 0.16,
    dashCooldown: usesWeapons ? 8.8 : classDef.dashCooldown,
    dashImmune: false,
    dashTrail: [],
    dashTimeLeft: 0,
    dashCooldownTimer: 0,
    postDashInvulnerability: 0,
    hp: maxHp,
    maxHp,
    bonusMaxHp: 0,
    dash2Ready: false,
    dash2CooldownTimer: 0,
    dash2Active: false,
    usingDash2: false,
    invulnFrames: 0,
    _lastDashPressed: false,
    _lastAbilityPressed: false,
    _lastSkill2Pressed: false,
    _lastSkill3Pressed: false,
    _lastSkill4Pressed: false,
    _lastPotionPressed: false,
    unlockedSkillTier: 1,
    learnedSkills: {},
    skillLevels: {},
    skillCooldowns: [0, 0, 0, 0],
    skillMaxCooldowns: sMax,
    weaponCooldowns: {},
    tankShieldReady: true,
    abilityReady: usesWeapons ? false : true,
    abilityCooldown: usesWeapons ? 12.0 : classDef.skillCooldown,
    abilityCooldownTimer: 0,
    cloakTimer: 0,
    empoweredStrike: false,
    shieldRegenTimer: !usesWeapons && heroClass === 'vanguard' ? 28 : 0,
    bladeHealCd: 0,
    whirlwindTimer: 0,
    fortifyTimer: 0,
    frontShieldTimer: 0,
    bloodlustTimer: 0,
    chargeTimer: 0,
    critBuffTimer: 0,
    berserkTimer: 0,
    assassinUltCharges: 0,
    assassinUltTimer: 0,
    assassinUltBladeGranted: false,
    sealed: false,
    sealTimer: 0,
    hasShield: !usesWeapons && heroClass === 'vanguard',
    overdriveTimer: 0,
    magnetTimer: 0,
    grazedIds: new Set<number>(),
    dashDirX: 0,
    dashDirY: 1,
    animTime: Math.random() * 10,
    attackAnimTimer: 0,
    hurtAnimTimer: 0,
    cleanDodgeFailed: false,
    cosmeticId,
    skillEffectId,
    stats: createEmptyPlayerStats(),
  };
}

function createEmptyBoss(): Boss {
  return {
    x: CANVAS_WIDTH / 2 - 52,
    y: -150,
    size: 104,
    health: 30,
    maxHealth: 30,
    state: 'idle',
    stateTimer: 1,
    attackPattern: 'rotary_spiral',
    attackLabel: '',
    attackTimer: 0,
    targetX: CANVAS_WIDTH / 2 - 52,
    targetY: 80,
    animationTimer: 0,
    pulseSize: 1,
    rotationAngle: 0,
    flashIntensity: 0,
    weakenedHits: 0,
    maxWeakenedHits: 4,
    entryPhase: 0,
    originalY: 80,
    shakeIntensity: 0,
    phase: 1,
    attacksBeforeVulnerable: 0,
    attacksNeeded: 2,
    posture: 0,
    maxPosture: 100,
    postureDecayGrace: 0,
    postureUnlocked: false,
    wallDirection: null,
    variantId: 'mecha_bastion',
    channelKind: null,
    channelTimer: 0,
    channelMaxTimer: 0,
    channelHits: 0,
    channelHitsNeeded: 1,
    channelLabel: '',
    channelSafeX: 0,
    channelSafeY: 0,
    channelSafeR: 92,
    channelAngle: 0,
    channelTargetPlayerId: undefined,
    channelTetherPair: undefined,
    channelNodes: [],
    channelSeqCount: 0,
  };
}

function spawnKnivesForPlayers(
  players: Player[],
  playerColors: Record<number, string>,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT
): Knife[] {
  const active = players.filter((p) => p.state !== 'spectator');
  const count = Math.max(1, active.length);
  return active.map((pl, idx) => {
    const bandWidth = (width * 0.72) / count;
    const xStart = width * 0.14 + idx * bandWidth;
    return {
      x: xStart + Math.random() * Math.max(24, bandWidth - 24),
      y: height * 0.25 + Math.random() * (height * 0.5),
      size: 26,
      color: playerColors[pl.id] || pl.color || '#ef4444',
      owner: pl.id,
      bobPhase: idx * 1.1,
      luckyTimer: 0,
    };
  });
}

function spawnKnives(
  numPlayers: number,
  playerColors: Record<number, string>,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT
): Knife[] {
  const knives: Knife[] = [];
  for (let i = 1; i <= numPlayers; i++) {
    const pid = i as PlayerId;
    const bandWidth = (width * 0.72) / Math.max(1, numPlayers);
    const xStart = width * 0.14 + (i - 1) * bandWidth;
    knives.push({
      x: xStart + Math.random() * Math.max(24, bandWidth - 24),
      y: height * 0.25 + Math.random() * (height * 0.5),
      size: 26,
      color: playerColors[pid] || '#ef4444',
      owner: pid,
      bobPhase: (i - 1) * 1.1,
      luckyTimer: 0,
    });
  }
  return knives;
}

function getStandardKnifePos(rt: GameRuntime, size: number): { x: number; y: number } {
  let kx = 120 + Math.random() * (rt.arenaWidth - 240);
  let ky = 140 + Math.random() * (rt.arenaHeight - 280);
  if (rt.isBossLevel && rt.boss.health > 0) {
    const bcx = rt.boss.x + rt.boss.size / 2;
    const bcy = rt.boss.y + rt.boss.size / 2;
    const d = Math.hypot(kx + size / 2 - bcx, ky + size / 2 - bcy);
    if (d < rt.boss.size * 0.72) {
      const ang = Math.random() * Math.PI * 2;
      kx = Math.max(80, Math.min(rt.arenaWidth - 80 - size, bcx + Math.cos(ang) * (rt.boss.size * 0.9 + 50)));
      ky = Math.max(90, Math.min(rt.arenaHeight - 90 - size, bcy + Math.sin(ang) * (rt.boss.size * 0.9 + 50)));
    }
  }
  return { x: kx, y: ky };
}

function repositionKnifeForPlayer(rt: GameRuntime, player: Player) {
  const knife = rt.knives.find((k) => k.owner === player.id);
  if (!knife) return;
  if (player.state === 'alive' && Math.random() < 0.48) {
    const px = player.x + player.size / 2;
    const py = player.y + player.size / 2;
    const minDist = 56;
    const maxDist = 140;
    let bestX = px;
    let bestY = py;
    for (let attempt = 0; attempt < 8; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const cx = Math.max(60, Math.min(rt.arenaWidth - 60 - knife.size, px + Math.cos(ang) * dist - knife.size / 2));
      const cy = Math.max(80, Math.min(rt.arenaHeight - 80 - knife.size, py + Math.sin(ang) * dist - knife.size / 2));
      bestX = cx;
      bestY = cy;
      if (!rt.isBossLevel || rt.boss.health <= 0) break;
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y + rt.boss.size / 2;
      if (Math.hypot(cx + knife.size / 2 - bcx, cy + knife.size / 2 - bcy) >= rt.boss.size * 0.72) {
        break;
      }
    }
    knife.x = bestX;
    knife.y = bestY;
    knife.luckyTimer = 6.5;
    return;
  }

  const pos = getStandardKnifePos(rt, knife.size);
  knife.x = pos.x;
  knife.y = pos.y;
  knife.luckyTimer = 0;
}

function getSpawnXForPlayer(id: number, numPlayers: number, arenaWidth: number, isBossStart: boolean, isOnlineCampaign: boolean): number {
  if (!isBossStart && !isOnlineCampaign) {
    return id === 1 ? 130 : 630;
  }
  const activeCount = Math.max(1, numPlayers);
  if (activeCount === 2 && isBossStart) {
    return id === 1 ? Math.round(arenaWidth * 0.34) : Math.round(arenaWidth * 0.64);
  }
  const spacing = isOnlineCampaign ? 86 : 110;
  const offset = (id - 1 - (activeCount - 1) / 2) * spacing;
  return Math.round(arenaWidth / 2 - 19 + offset);
}

export function createInitialGameRuntime(params: {
  difficulty: DifficultyKey;
  mode: GameMode;
  numPlayers: number;
  playerColors: Record<number, string>;
  playerClasses: Record<number, HeroClassId>;
  playerWeapons?: Record<number, WeaponClassId>;
  playerNames?: Record<number, string>;
  playerCosmetics?: Record<number, CosmeticId | null>;
  playerSkillEffects?: Record<number, SkillEffectId | null>;
  isOnlineCampaign?: boolean;
  isLocalCoop?: boolean;
  activePlayerIds?: PlayerId[];
  localPlayerId?: PlayerId;
  pvpSeed?: number;
  pvpDuration?: number;
  pvpParticipants?: PvpPlayerStanding[];
  cheats?: CheatsConfig;
}): GameRuntime {
  const isPvp = params.mode === 'pvp';
  const soloCheatsAllowed =
    !isPvp &&
    !params.isLocalCoop &&
    params.numPlayers <= 1 &&
    (!params.activePlayerIds || params.activePlayerIds.length <= 1);
  const activeCheats: CheatsConfig = soloCheatsAllowed
    ? { ...DEFAULT_CHEATS, ...(params.cheats || {}) }
    : { ...DEFAULT_CHEATS };
  const anyCheat = soloCheatsAllowed && Object.values(activeCheats).some(Boolean);
  const diffSettings = DIFFICULTY_SETTINGS[params.difficulty];
  const isTutorial = params.mode === 'tutorial';
  const isTeamworkPractice = params.mode === 'teamwork_practice';
  const isBossRush = params.mode === 'boss_rush';
  const isBossStart = isBossRush || isTeamworkPractice;
  const isOnlineCampaign = params.mode === 'campaign' || isPvp;
  const usesWeapons = isOnlineCampaign || isTeamworkPractice || isBossRush;
  const startW = isBossStart ? BOSS_ARENA_WIDTH : isOnlineCampaign ? DUNGEON_ARENA_WIDTH : CANVAS_WIDTH;
  const startH = isBossStart ? BOSS_ARENA_HEIGHT : isOnlineCampaign ? DUNGEON_ARENA_HEIGHT : CANVAS_HEIGHT;

  const pvpLocalId = params.localPlayerId || params.activePlayerIds?.[0] || 1;
  const activeSet = isPvp
    ? new Set<PlayerId>([pvpLocalId])
    : params.activePlayerIds && params.activePlayerIds.length > 0
    ? new Set(params.activePlayerIds)
    : null;
  const spawnSoloDummies = isTeamworkPractice && params.numPlayers === 1;
  const effectiveNumPlayers = isPvp ? 1 : spawnSoloDummies ? 3 : params.numPlayers;
  const maxActiveId = activeSet ? Math.max(...Array.from(activeSet)) : effectiveNumPlayers;
  const slotCount =
    isOnlineCampaign || isTeamworkPractice || isBossRush
      ? Math.max(1, Math.min(5, Math.max(effectiveNumPlayers, maxActiveId)))
      : Math.max(2, Math.min(5, Math.max(effectiveNumPlayers, maxActiveId)));
  const players: Player[] = [];
  for (let i = 1; i <= slotCount; i++) {
    const pid = i as PlayerId;
    const isBot = spawnSoloDummies && i >= 2 && i <= 3;
    const isIncluded = isBot ? true : activeSet ? activeSet.has(pid) : i <= effectiveNumPlayers;
    const xPos = getSpawnXForPlayer(pid, effectiveNumPlayers, startW, isBossStart, isOnlineCampaign);
    const botColor = i === 2 ? '#34d399' : '#fde047';
    const botName = i === 2 ? 'Dummy Ranger' : 'Dummy Cleric';
    const pl = createPlayer(
      pid,
      params.playerClasses[pid] || 'ronin',
      xPos,
      -60,
      isBot ? botColor : params.playerColors[pid] || '#ef4444',
      diffSettings,
      isIncluded ? Math.max(effectiveNumPlayers, pid) : 0,
      usesWeapons,
      isBot ? botName : params.playerNames?.[pid],
      isBot,
      isBot ? null : params.playerCosmetics?.[pid] || null,
      isBot ? null : params.playerSkillEffects?.[pid] || null
    );
    if (!isIncluded) {
      pl.state = 'spectator';
      pl.hasKnife = false;
      pl.hp = 0;
    }
    players.push(pl);
  }

  const startStage: StageKey = isBossStart ? 'mechaBoss' : 'ironDungeon';
  const resolvedPvpSeed = isPvp ? params.pvpSeed ?? Math.floor(100000 + Math.random() * 899999) : undefined;
  const resolvedPvpDuration = isPvp ? params.pvpDuration ?? 180 : undefined;
  const soloPvpRivals =
    isPvp && (!params.pvpParticipants || params.pvpParticipants.length <= 1)
      ? [
          {
            id: 2 as PlayerId,
            name: 'Vex Shadow',
            color: '#ef4444',
            heroClass: 'phantom' as HeroClassId,
            weapon: 'assassin_blades' as WeaponId,
            points: 0,
            floorNumber: 1,
            roomDepth: 1,
            kills: 0,
            bossesSlain: 0,
            chestsOpened: 0,
            deaths: 0,
            nextTick: 1.4,
          },
          {
            id: 3 as PlayerId,
            name: 'Kael Nova',
            color: '#38bdf8',
            heroClass: 'volt' as HeroClassId,
            weapon: 'ranger_bow' as WeaponId,
            points: 0,
            floorNumber: 1,
            roomDepth: 1,
            kills: 0,
            bossesSlain: 0,
            chestsOpened: 0,
            deaths: 0,
            nextTick: 1.9,
          },
        ]
      : undefined;

  const runtime: GameRuntime = {
    difficulty: params.difficulty,
    diffSettings,
    mode: params.mode,
    numPlayers: effectiveNumPlayers,
    isOnlineCampaign,
    isLocalCoop: Boolean(params.isLocalCoop),
    isTeamworkPractice,
    roomKind: 'combat',
    roomDepth: 1,
    roomWave: 1,
    roomTotalWaves: 1,
    floorNumber: 1,
    loopLevel: 1,
    currentRoomKey: '2,2',
    floorGrid: {},
    floorMapRev: 1,
    bossesDefeatedCount: 0,
    chests: [],
    weaponDrops: [],
    scrollDrops: [],
    lootDrops: [],
    skillZones: [],
    gates: [],
    shopItems: [],
    shopNpc: null,
    lastKilledPos: null,
    finalVote: null,
    finalVoteResolveDelay: 0,
    recallCraftAnimTimer: 0,
    recallCraftInitiatorName: null,
    recallCraftShardsUsed: RECALL_SHARDS_REQUIRED,
    recallChannelTimer: 0,
    recallChannelMax: 2.4,
    pendingRecallQuality: RECALL_SHARDS_REQUIRED,
    extractionLootMultiplier: 1,
    pingByPlayer: { 1: 1 },
    playerNames: { ...(params.playerNames || {}) },
    playerColors: { ...params.playerColors },
    playerClasses: { ...params.playerClasses },
    playerCosmetics: { ...(params.playerCosmetics || {}) },
    playerSkillEffects: { ...(params.playerSkillEffects || {}) },
    stage: startStage,
    waveNumber: 1,
    bossType: 'mecha',
    lastBossVariantId: undefined,
    isBossLevel: isBossStart,
    arenaWidth: startW,
    arenaHeight: startH,
    camera: isBossStart
      ? { x: startW / 2, y: startH * 0.52, zoom: 0.65 }
      : isOnlineCampaign
      ? { x: startW / 2, y: startH * 0.45, zoom: 0.72 }
      : { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, zoom: 1 },
    bossVoiceLine: null,
    bossVoiceTimer: 0,
    players,
    playerProjectiles: [],
    voidDecoys: [],
    telegraphLines: [],
    knives: spawnKnivesForPlayers(players, params.playerColors, startW, startH),
    enemies: [],
    boss: createEmptyBoss(),
    bossProjectiles: [],
    voidTentacles: [],
    oniShrines: [],
    oniCursedZones: [],
    oniSpiritBombs: [],
    eclipseBeacons: [],
    eclipsePylons: [],
    eclipsePrison: null,
    eclipseMirrors: [],
    eclipseMarkedBy: null,
    eclipseMarkTimer: 0,
    eclipseCounterFlashTimer: 0,
    eclipseSyncTimer: 0,
    eclipseTetherTimer: 0,
    eclipseSanctuaryActive: false,
    floorRoomsVisitedCount: 0,
    invaderSpawnedThisFloor: false,
    invaderStairsCount: 0,
    invaderHands: [],
    invaderEyeAngle: Math.PI / 2,
    invaderEyeCharge: 0,
    medkits: [],
    relics: [],
    coinBursts: [],
    dustParticles: [],
    deathEffects: [],
    slashArcs: [],
    floatingTexts: [],
    comicSlashes: [],
    voidRifts: [],
    energyWaves: [],
    hollowBeams: [],
    ambientMotes: createAmbientMotes(isBossStart || isOnlineCampaign ? 48 : 28, startW, startH),
    activeBoons: [],
    score: 0,
    stylePoints: 0,
    grazes: 0,
    kills: 0,
    elapsedSeconds: 0,
    stageElapsed: 0,
    maxCombo: 0,
    playerCombos: {
      1: { count: 0, timer: 0 },
      2: { count: 0, timer: 0 },
      3: { count: 0, timer: 0 },
      4: { count: 0, timer: 0 },
      5: { count: 0, timer: 0 },
    },
    medkitSpawnTimer: 22,
    relicSpawnTimer: 11,
    medkitInventoryCount: 0,
    medkitNotif: null,
    medkitNotifTimer: 0,
    phaseAnnounce: null,
    phaseAnnounceTimer: 0,
    screenShake: 0,
    freezeTime: 0,
    hitstopCooldown: 0,
    introPlaying: true,
    introTimer: 0,
    fadeOpacity: 1,
    warningFlash: 0,
    timeScale: 1,
    landingSlowRemaining: 0,
    bossNameReveal: false,
    bossDeadTimer: 0,
    bossDeadBeat: 0,
    gameOver: false,
    victory: false,
    extracted: false,
    nextUid: 1,
    p1SafeZone: isOnlineCampaign
      ? { x: Math.round(startW / 2 - 230), y: 40, width: 460, height: 185, color: 'rgba(56, 189, 248, 0.12)' }
      : { x: 50, y: 50, width: 200, height: 185, color: 'rgba(56, 189, 248, 0.12)' },
    p2SafeZone: isOnlineCampaign
      ? { x: Math.round(startW / 2 - 230), y: 40, width: 460, height: 185, color: 'rgba(244, 63, 94, 0.12)' }
      : { x: 550, y: 50, width: 200, height: 185, color: 'rgba(244, 63, 94, 0.12)' },
    isTutorial,
    tutorialStep: 1,
    tutorialSkillUses: 0,
    tutorialGrazesStart: 0,
    tutorialDashDodges: 0,
    tutorialKillsStart: 0,
    tutorialFireTimer: 0.8,
    tutorialWeapon: 'none',
    tutorialCounterDone: false,
    tutorialBeacons: isTutorial
      ? [
          { x: 220, y: 270, reached: false, label: 'WALK HERE (1/2)' },
          { x: 580, y: 230, reached: false, label: 'WALK HERE (2/2)' },
        ]
      : [],
    tutorialChestStage: 0,
    tutorialStepDelayTimer: 0,
    practiceAttackTimer: 1.5,
    practiceWeapon: 'tank_shield',
    cheats: activeCheats,
    cheatsUsed: anyCheat,
    bossHitCooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    bossProjBurstCooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    dungeonCleanDodgeTimer: 0,
    pvpSeed: resolvedPvpSeed,
    pvpDuration: resolvedPvpDuration,
    pvpTimeRemaining: resolvedPvpDuration,
    pvpLocalPoints: isPvp ? 0 : undefined,
    pvpMatchEnded: false,
    pvpAiRivals: soloPvpRivals,
    pvpState: isPvp
      ? {
          seed: resolvedPvpSeed || 100001,
          durationSeconds: resolvedPvpDuration || 180,
          timeRemaining: resolvedPvpDuration || 180,
          localPoints: 0,
          standings:
            params.pvpParticipants && params.pvpParticipants.length > 0
              ? params.pvpParticipants.map((s) => ({ ...s }))
              : [
                  {
                    playerId: pvpLocalId,
                    name: params.playerNames?.[pvpLocalId] || `Player ${pvpLocalId}`,
                    color: params.playerColors[pvpLocalId] || '#ef4444',
                    heroClass: params.playerClasses[pvpLocalId] || 'ronin',
                    weapon: 'none',
                    cosmeticId: params.playerCosmetics?.[pvpLocalId] ?? null,
                    skillEffectId: params.playerSkillEffects?.[pvpLocalId] ?? null,
                    points: 0,
                    kills: 0,
                    bossesSlain: 0,
                    chestsOpened: 0,
                    floorNumber: 1,
                    roomDepth: 1,
                    deaths: 0,
                    hp: players[Math.max(0, pvpLocalId - 1)]?.maxHp ?? diffSettings.baseMaxHp,
                    maxHp: players[Math.max(0, pvpLocalId - 1)]?.maxHp ?? diffSettings.baseMaxHp,
                    alive: true,
                    isBot: false,
                  },
                  ...(soloPvpRivals || []).map((r) => ({
                    playerId: r.id,
                    name: r.name,
                    color: r.color,
                    heroClass: r.heroClass,
                    weapon: r.weapon,
                    points: 0,
                    kills: 0,
                    bossesSlain: 0,
                    chestsOpened: 0,
                    floorNumber: 1,
                    roomDepth: 1,
                    deaths: 0,
                    hp: 100,
                    maxHp: 100,
                    alive: true,
                    isBot: true,
                  })),
                ],
        }
      : null,
    pendingEvent: null,
  };

  if (activeCheats.allRelics) {
    applyCheatAllRelics(runtime);
  }
  if (activeCheats.alwaysArmed) {
    runtime.players.forEach((p) => {
      if (p.state === 'alive') p.hasKnife = true;
    });
  }

  if (isTutorial) {
    soundEngine.setMusicTrack('ironDungeon', false);
    setTutorialStep(runtime, 1);
  } else if (isTeamworkPractice) {
    setupBossStage(runtime, 'mechaBoss');
    skipBossIntro(runtime);
    runtime.introPlaying = false;
    runtime.fadeOpacity = 0;
    const defaultRoleList: WeaponClassId[] = ['tank_shield', 'ranger_bow', 'holy_staff', 'warrior_greatsword', 'assassin_blades'];
    runtime.players.forEach((pl, idx) => {
      if (pl.state === 'spectator') return;
      WEAPONS_CATALOG.forEach((w) => {
        pl.learnedSkills[w.id] = [1, 2, 3, 4];
      });
      pl.potions = 2;
      const wId = defaultRoleList[idx % defaultRoleList.length];
      equipWeapon(runtime, pl, wId);
      pl.unlockedSkillTier = 4;
      pl.y = Math.round(runtime.arenaHeight * 0.7);
      pl.invulnerable = false;
    });
    showPhaseAnnounce(
      rtOrNull(runtime),
      'BOSS TEAMWORK PRACTICE · SWAP WEAPONS & COUNTER BOSS MECHANICS!',
      '#38bdf8',
      3.4
    );
  } else if (isBossStart) {
    setupBossStage(runtime, 'mechaBoss');
    const fallbackWeapons: WeaponClassId[] = ['warrior_greatsword', 'assassin_blades', 'tank_shield', 'holy_staff', 'ranger_bow'];
    runtime.players.forEach((pl, idx) => {
      if (pl.state === 'spectator') return;
      const wId = params.playerWeapons?.[pl.id] || fallbackWeapons[idx % fallbackWeapons.length];
      pl.learnedSkills[wId] = [1, 2, 3, 4];
      equipWeapon(runtime, pl, wId);
      pl.unlockedSkillTier = 4;
      pl.potions = 2;
    });
    showPhaseAnnounce(rtOrNull(runtime), 'BOSS RUSH · ALL 4 SKILLS UNLOCKED!', '#fbbf24', 3.0);
  } else if (isOnlineCampaign) {
    generateFloorGrid(runtime);
    soundEngine.setMusicTrack('ironDungeon', false);
    showPhaseAnnounce(
      rtOrNull(runtime),
      isPvp
        ? 'PVP ARENA · RACE YOUR OWN DUNGEON & FARM POINTS!'
        : 'FLOOR 1 · CLEAR ENTRY HALL FOR CHEST & MAP GATES',
      isPvp ? '#f43f5e' : '#fbbf24',
      3.0
    );
  } else {
    soundEngine.setMusicTrack('ironDungeon', false);
  }

  return runtime;
}

function applyCheatAllRelics(rt: GameRuntime) {
  BOONS_CATALOG.forEach((b) => {
    if (!rt.activeBoons.includes(b.id)) {
      applyBoon(rt, b.id);
    }
  });
  rt.players.forEach((p) => {
    if (p.state !== 'spectator') p.hasShield = true;
  });
}

export function isLootBlockedByCheats(rt: GameRuntime): boolean {
  return Boolean(rt.cheatsUsed || Object.values(rt.cheats).some(Boolean));
}

function purgePartyLootIfCheated(rt: GameRuntime) {
  if (!isLootBlockedByCheats(rt)) return;
  rt.players.forEach((pl) => {
    if (pl.lootBag.length > 0) pl.lootBag = [];
  });
  rt.lootDrops = rt.lootDrops.filter((ld) => Boolean(ld.recallRelic || ld.recallShard));
  rt.chests.forEach((ch) => {
    if (ch.entries && ch.entries.length > 0) {
      ch.entries = ch.entries.filter((e) => e.kind !== 'loot');
    }
  });
}

export function setRuntimeCheats(rt: GameRuntime, cheats: CheatsConfig) {
  const canCheatSolo =
    !rt.isLocalCoop &&
    rt.players.filter((pl) => pl.state !== 'spectator' && !pl.isBot).length <= 1;
  if (!canCheatSolo) {
    rt.cheats = { ...DEFAULT_CHEATS };
    return;
  }
  rt.cheats = { ...cheats };
  if (Object.values(cheats).some(Boolean)) {
    rt.cheatsUsed = true;
    purgePartyLootIfCheated(rt);
  }
  if (cheats.allRelics) {
    applyCheatAllRelics(rt);
  }
  if (cheats.alwaysArmed) {
    rt.players.forEach((p) => {
      if (p.state === 'alive') p.hasKnife = true;
    });
  }
}

export function cheatHealParty(rt: GameRuntime) {
  rt.cheatsUsed = true;
  purgePartyLootIfCheated(rt);
  rt.medkitInventoryCount += 10;
  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.hp = p.maxHp;
    p.hasShield = true;
    p.sealed = false;
    p.sealTimer = 0;
    p.reviveProgress = 0;
    addFloatingText(rt, p.x + p.size / 2, p.y - 16, 'CHEAT HEAL!', '#34d399', 1.15);
  });
  soundEngine.playMedkit();
}

export function cheatClearOrExpose(rt: GameRuntime) {
  rt.cheatsUsed = true;
  purgePartyLootIfCheated(rt);
  rt.enemies = [];
  rt.bossProjectiles = [];
  rt.telegraphLines = [];
  rt.oniCursedZones = [];
  rt.oniSpiritBombs = [];
  if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'dead') {
    rt.boss.state = 'weakened';
    rt.boss.stateTimer = 6.0;
    rt.boss.weakenedHits = 0;
    rt.boss.attackLabel = '';
    soundEngine.playBossWeakened();
    addFloatingText(rt, rt.boss.x + rt.boss.size / 2, rt.boss.y - 20, 'BOSS EXPOSED!', '#fbbf24', 1.25);
  } else {
    soundEngine.playShockwave();
  }
}

export function cheatWarpBoss(rt: GameRuntime, stage: StageKey) {
  rt.cheatsUsed = true;
  purgePartyLootIfCheated(rt);
  transitionToStage(rt, stage);
}

export function adminSpawnInvader(rt: GameRuntime) {
  rt.cheatsUsed = true;
  purgePartyLootIfCheated(rt);
  triggerInvaderAmbush(rt, true);
}

export function adminUnlockAllSkillsAndLoot(rt: GameRuntime) {
  rt.cheatsUsed = true;
  purgePartyLootIfCheated(rt);
  const fallbackWeapons: WeaponClassId[] = [
    'warrior_greatsword',
    'assassin_blades',
    'tank_shield',
    'holy_staff',
    'ranger_bow',
  ];
  rt.players.forEach((p, idx) => {
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.hp = p.maxHp;
    p.hasShield = true;
    p.hasKnife = true;
    p.potions = 2;
    p.potionCooldownTimer = 0;
    p.coins += 5000;
    if (p.id === 1) {
      p.recallRelics = Math.max(3, p.recallRelics || 0);
      p.recallRelicQualities = normalizeRelicQualities(p.recallRelics, p.recallRelicQualities);
      p.recallShards = Math.max(RECALL_SHARDS_REQUIRED, p.recallShards || 0);
    }
    if (p.weapon === 'none') {
      equipWeapon(rt, p, fallbackWeapons[idx % fallbackWeapons.length]);
    }
    WEAPONS_CATALOG.forEach((w) => {
      p.learnedSkills[w.id] = [1, 2, 3, 4];
      p.skillLevels = p.skillLevels || {};
      p.skillLevels[w.id] = [5, 5, 5, 5];
    });
    p.unlockedSkillTier = 4;
    p.skillCooldowns = [0, 0, 0, 0];
    p.abilityCooldownTimer = 0;
    p.abilityReady = true;
    addFloatingText(rt, p.x + p.size / 2, p.y - 22, 'ADMIN: MAX SKILLS & 5000g!', '#fbbf24', 1.25);
  });
  soundEngine.playBoonSelect();
}

export function skipBossIntro(rt: GameRuntime) {
  if (!rt.isBossLevel || rt.boss.state !== 'comic_intro') return;
  const b = rt.boss;
  const landTarget = Math.round(rt.arenaHeight * 0.7);
  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    p.y = landTarget;
    p.invulnerable = false;
  });
  rt.introPlaying = false;
  rt.introTimer = INTRO_DURATION;
  rt.fadeOpacity = 0;
  rt.warningFlash = 0;
  rt.timeScale = 1;
  rt.landingSlowRemaining = 0;
  rt.bossNameReveal = false;
  rt.comicSlashes = [];
  rt.telegraphLines = [];
  b.x = b.targetX;
  b.y = b.originalY;
  b.entryPhase = 1;
  b.shakeIntensity = 0;
  b.state = 'idle';
  b.stateTimer = rt.bossType === 'invader' ? 0.75 : 1.6;
  b.attackLabel = '';
  if (rt.bossType === 'invader' && !rt.enemies.some((e) => e.bladeOnly)) {
    spawnInvaderBouncers(rt, b.phase === 2);
  }
  soundEngine.stopBossIntroAudio();
  soundEngine.playUiClick();
}

function getDiffScale(rt: GameRuntime): { spd: number; pace: number } {
  const loopBoost = 1 + Math.max(0, rt.loopLevel - 1) * 0.15;
  return {
    spd: rt.diffSettings.bulletSpeedMult * loopBoost,
    pace: rt.diffSettings.cadenceMult * loopBoost,
  };
}

function isNightmarePlus(rt: GameRuntime): boolean {
  return rt.difficulty === 'hard' || rt.difficulty === 'cataclysm';
}

function isCataclysm(rt: GameRuntime): boolean {
  return rt.difficulty === 'cataclysm';
}

function getScoreMult(rt: GameRuntime): number {
  return rt.diffSettings.scoreMultiplier * (1 + Math.max(0, rt.loopLevel - 1) * 0.5);
}

function triggerBossExposedWindow(rt: GameRuntime, message = 'BOSS EXPOSED — 2X DAMAGE!') {
  const b = rt.boss;
  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  b.state = 'weakened';
  b.stateTimer =
    rt.difficulty === 'cataclysm'
      ? isP2
        ? 3.8
        : 4.4
      : rt.difficulty === 'hard'
      ? isP2
        ? 4.8
        : 5.4
      : rt.difficulty === 'medium'
      ? isP2
        ? 5.5
        : 6.1
      : isP2
      ? 6.0
      : 6.6;
  b.weakenedHits = 0;
  b.attacksBeforeVulnerable = 0;
  b.attacksNeeded = isCataclysm(rt)
    ? isP2
      ? 4
      : 3
    : rt.difficulty === 'hard'
    ? 3
    : rt.bossType === 'void' && !isP2
    ? 3
    : 2;
  b.posture = 0;
  b.postureUnlocked = false;
  b.postureDecayGrace = 0;
  b.attackTimer = 0;
  b.entryPhase = 0;
  b.channelKind = null;
  b.channelTimer = 0;
  b.channelLabel = '';
  b.channelNodes = [];
  b.channelTargetPlayerId = undefined;
  b.channelTetherPair = undefined;
  b.attackLabel = 'WEAKENED · 2X CRITICAL DMG';
  rt.telegraphLines = [];
  rt.oniCursedZones = rt.oniCursedZones.filter((z) => !(z.telegraphTimer && z.telegraphTimer > 0));
  soundEngine.playBossWeakened();
  rt.screenShake = Math.max(rt.screenShake, 14);
  rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 340, alpha: 0.9, speed: 460, color: '#22d3ee' });
  addFloatingText(rt, cx, cy - 64, message, '#22d3ee', 1.25);
}

function emitBossWeakenedSparks(rt: GameRuntime) {
  const b = rt.boss;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  if (Math.random() < 0.35) {
    const a = Math.random() * Math.PI * 2;
    addParticle(rt, {
      x: cx + (Math.random() - 0.5) * b.size * 0.6,
      y: cy + (Math.random() - 0.5) * b.size * 0.6,
      dx: Math.cos(a) * 140,
      dy: Math.sin(a) * 140,
      alpha: 0.9,
      size: 3.5,
      color: '#22d3ee',
    });
  }
}

function awardCleanDodge(rt: GameRuntime, player: Player) {
  rt.grazes++;
  ensurePlayerStats(player).grazes += 1;
  if (rt.mode === 'pvp') addPvpPoints(rt, 40);
  rt.stylePoints = Math.min(100, rt.stylePoints + 8);
  rt.score += Math.round(150 * getScoreMult(rt));
  const shave = hasBoon(rt, 'blade_magnet') ? 2.5 : 1.5;
  player.dashCooldownTimer = Math.max(0, player.dashCooldownTimer - shave);
  if (!player.dashReady && player.dashCooldownTimer <= 0) {
    player.dashReady = true;
  }
  const newlyEmpowered = !player.empoweredStrike;
  player.empoweredStrike = true;
  soundEngine.playGraze();
  addFloatingText(
    rt,
    player.x + player.size / 2,
    player.y - 16,
    newlyEmpowered ? 'CLEAN DODGE · EMPOWERED!' : 'CLEAN DODGE +150',
    newlyEmpowered ? '#fde047' : '#22d3ee',
    0.95
  );

  // Volt class passive: Static Arc bolt on Clean Dodge (Classic modes only)!
  if (!usesWeaponSystem(rt) && player.heroClass === 'volt') {
    let ang = player.facingAngle;
    if (rt.isBossLevel) {
      ang = Math.atan2(
        rt.boss.y + rt.boss.size / 2 - (player.y + player.size / 2),
        rt.boss.x + rt.boss.size / 2 - (player.x + player.size / 2)
      );
    } else if (rt.enemies.length > 0) {
      let best = rt.enemies[0];
      let bestD = Infinity;
      for (const en of rt.enemies) {
        const ed = Math.hypot(en.x - player.x, en.y - player.y);
        if (ed < bestD) {
          bestD = ed;
          best = en;
        }
      }
      ang = Math.atan2(
        best.y + best.size / 2 - (player.y + player.size / 2),
        best.x + best.size / 2 - (player.x + player.size / 2)
      );
    }
    rt.playerProjectiles.push({
      uid: rt.nextUid++,
      ownerId: player.id,
      kind: 'arc_bolt',
      x: player.x + player.size / 2,
      y: player.y + player.size / 2,
      dx: Math.cos(ang) * 10,
      dy: Math.sin(ang) * 10,
      angle: ang,
      radius: 14,
      color: '#facc15',
      lifetime: 1.0,
      pierce: 1,
    });
  }
}

function partyHasTank(rt: GameRuntime): boolean {
  return rt.players.some(
    (p) =>
      p.state === 'alive' &&
      (usesWeaponSystem(rt) ? p.weapon === 'tank_shield' : p.heroClass === 'vanguard')
  );
}

function wrapAngleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function isTeamworkChaosActive(rt: GameRuntime): boolean {
  return !rt.isTutorial;
}

function getTeamworkDiffScale(rt: GameRuntime): {
  durMult: number;
  interruptMult: number;
  dmgMult: number;
  hitScale: number;
  projSpdMult: number;
} {
  if (rt.difficulty === 'easy') {
    return { durMult: 1.38, interruptMult: 1.35, dmgMult: 0.54, hitScale: 0.7, projSpdMult: 0.78 };
  }
  if (rt.difficulty === 'medium') {
    return { durMult: 1.22, interruptMult: 1.15, dmgMult: 0.72, hitScale: 0.82, projSpdMult: 0.88 };
  }
  if (rt.difficulty === 'cataclysm') {
    return { durMult: 0.84, interruptMult: 0.56, dmgMult: 1.24, hitScale: 1.18, projSpdMult: 1.18 };
  }
  // Nightmare: eased general damage/speed slightly, but tight fast-reaction interrupt windows
  return { durMult: 1.0, interruptMult: 0.62, dmgMult: 0.9, hitScale: 0.95, projSpdMult: 0.96 };
}

function rollFloorBossVariant(
  rt: GameRuntime,
  bossType: BossType,
  avoidVariantId?: BossVariantId
): BossVariantId {
  const all = BOSS_VARIANTS.filter((v) => v.bossType === bossType);
  const filtered = avoidVariantId && all.length > 1 ? all.filter((v) => v.id !== avoidVariantId) : all;
  const equipped = new Set(
    rt.players
      .filter((p) => p.state !== 'spectator' && p.weapon !== 'none')
      .map((p) => p.weapon as WeaponClassId)
  );
  if (equipped.size === 0) {
    return filtered[Math.floor(Math.random() * filtered.length)]?.id || all[0].id;
  }
  const weighted = filtered.map((v) => {
    const overlap = v.suggestedWeapons.filter((w) => equipped.has(w)).length;
    return { v, w: 1 + overlap * 3 };
  });
  const total = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.v.id;
  }
  return filtered[0]?.id || all[0].id;
}

function aimTankAtThreat(rt: GameRuntime, p: Player) {
  // If tank isn't holding a movement direction, face boss or nearest foe automatically
  if (Math.abs(p.vx) > 0.1 || Math.abs(p.vy) > 0.1) return;
  const pcx = p.x + p.size / 2;
  const pcy = p.y + p.size / 2;
  if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'dead') {
    const bcx = rt.boss.x + rt.boss.size / 2;
    const bcy = rt.boss.y + rt.boss.size / 2;
    p.facingAngle = Math.atan2(bcy - pcy, bcx - pcx);
    return;
  }
  if (rt.enemies.length > 0) {
    let best = rt.enemies[0];
    let bestD = Infinity;
    for (const e of rt.enemies) {
      const ed = Math.hypot(e.x + e.size / 2 - pcx, e.y + e.size / 2 - pcy);
      if (ed < bestD) {
        bestD = ed;
        best = e;
      }
    }
    p.facingAngle = Math.atan2(best.y + best.size / 2 - pcy, best.x + best.size / 2 - pcx);
  }
}

function doesFrontShieldInterceptPoint(tank: Player, px: number, py: number, extraRadius = 0): boolean {
  if (tank.state !== 'alive' || tank.frontShieldTimer <= 0) return false;
  const tcx = tank.x + tank.size / 2;
  const tcy = tank.y + tank.size / 2;
  const dx = px - tcx;
  const dy = py - tcy;
  const dist = Math.hypot(dx, dy);
  if (dist < 6 || dist > 106 + extraRadius) return false;
  const ang = Math.atan2(dy, dx);
  return Math.abs(wrapAngleDiff(ang, tank.facingAngle)) <= 1.32;
}

function isBehindTankShield(rt: GameRuntime, ally: Player, threatX: number, threatY: number): boolean {
  if (ally.state !== 'alive') return false;
  const acx = ally.x + ally.size / 2;
  const acy = ally.y + ally.size / 2;

  // Tank themselves facing the threat
  if (ally.frontShieldTimer > 0) {
    const angToThreat = Math.atan2(threatY - acy, threatX - acx);
    if (Math.abs(wrapAngleDiff(angToThreat, ally.facingAngle)) <= 1.38) {
      return true;
    }
  }

  // Allied players standing inside the Tank's expanded protective rear shadow cone or close aura
  for (const tank of rt.players) {
    if (tank.state !== 'alive' || tank.frontShieldTimer <= 0 || tank.id === ally.id) continue;
    const tcx = tank.x + tank.size / 2;
    const tcy = tank.y + tank.size / 2;
    const toAllyX = acx - tcx;
    const toAllyY = acy - tcy;
    const dist = Math.hypot(toAllyX, toAllyY);
    if (dist <= 94) return true;
    const angToThreat = Math.atan2(threatY - tcy, threatX - tcx);
    if (Math.abs(wrapAngleDiff(angToThreat, tank.facingAngle)) > 1.38) continue;

    if (dist > 360) continue;

    const fx = Math.cos(tank.facingAngle);
    const fy = Math.sin(tank.facingAngle);
    // Behind tank = negative dot with facing direction (generous front tolerance of +24px right at the wall)
    const alongBack = -(toAllyX * fx + toAllyY * fy);
    const perp = Math.abs(-toAllyX * fy + toAllyY * fx);
    if (alongBack >= -24 && perp <= 135 + alongBack * 0.42) {
      return true;
    }
  }
  return false;
}

function doesTankInterceptLine(
  rt: GameRuntime,
  bx: number,
  by: number,
  tx: number,
  ty: number
): boolean {
  const angBossToLine = Math.atan2(ty - by, tx - bx);
  return rt.players.some((tank) => {
    if (tank.state !== 'alive' || tank.frontShieldTimer <= 0) return false;
    const tcx = tank.x + tank.size / 2;
    const tcy = tank.y + tank.size / 2;
    const distToSeg = pointToSegmentDist(tcx, tcy, bx, by, tx, ty);
    if (distToSeg > 84) return false;
    return Math.abs(wrapAngleDiff(tank.facingAngle, angBossToLine + Math.PI)) <= 1.35;
  });
}

export function getBossVariantDef(bossType: BossType, variantId?: BossVariantId): BossVariantDef {
  if (variantId) {
    const exact = BOSS_VARIANTS.find((v) => v.id === variantId);
    if (exact) return exact;
  }
  return BOSS_VARIANTS.find((v) => v.bossType === bossType) || BOSS_VARIANTS[0];
}

export function getBossTeamworkPool(bossType: BossType, variantId?: BossVariantId): BossChannelKind[] {
  const v = getBossVariantDef(bossType, variantId);
  if (v && v.channelPool.length > 0) return v.channelPool;
  if (bossType === 'mecha') return ['cursed_floor', 'siege_beam'];
  if (bossType === 'void') return ['hunter_mark', 'gravity_storm', 'abyss_tether'];
  if (bossType === 'oni') return ['cursed_floor', 'demon_seal_purge', 'meteor_soak'];
  if (bossType === 'invader') return ['invader_summons'];
  return ['meteor_soak', 'siege_beam', 'interrupt'];
}

function startBossCounterChannel(
  rt: GameRuntime,
  forcedKind?: BossChannelKind
) {
  const b = rt.boss;
  if (b.health <= 0 || b.state === 'dead' || b.state === 'weakened' || b.channelKind) return;
  const alive = rt.players.filter((p) => p.state === 'alive');
  if (alive.length === 0) return;

  const hasTank = partyHasTank(rt);
  const hasBow = alive.some((pl) => pl.weapon === 'ranger_bow');
  const hasAssassin = alive.some((pl) => pl.weapon === 'assassin_blades');
  const hasStaff = alive.some((pl) => pl.weapon === 'holy_staff');
  const hasGreatsword = alive.some((pl) => pl.weapon === 'warrior_greatsword');
  const tw = getTeamworkDiffScale(rt);
  const pool = getBossTeamworkPool(rt.bossType, b.variantId);
  const seq = b.channelSeqCount || 0;
  b.channelSeqCount = seq + 1;
  const kind: BossChannelKind =
    forcedKind ||
    pool[(seq + rt.bossesDefeatedCount) % pool.length];

  const bx = b.x + b.size / 2;
  const by = b.y + b.size / 2;
  b.channelNodes = [];
  b.channelTargetPlayerId = undefined;
  b.channelTetherPair = undefined;

  if (kind === 'cursed_floor') {
    const dur = (rt.loopLevel >= 2 ? 4.3 : 4.6) * tw.durMult;
    const safeR = rt.difficulty === 'easy' ? 114 : rt.difficulty === 'medium' ? 104 : 98;
    const side = (b.attacksBeforeVulnerable + Math.floor(Math.random() * 2)) % 2 === 0 ? -1 : 1;
    const safeX = Math.max(180, Math.min(rt.arenaWidth - 180, rt.arenaWidth * 0.5 + side * (rt.arenaWidth * 0.21)));
    const safeY = Math.max(210, Math.min(rt.arenaHeight - 155, rt.arenaHeight * 0.66));

    b.channelKind = 'cursed_floor';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelSafeX = safeX;
    b.channelSafeY = safeY;
    b.channelSafeR = safeR;
    b.channelHits = 0;
    b.channelHitsNeeded = 1;
    b.attackTimer = 0.6 * tw.durMult;
    b.channelLabel = hasTank
      ? 'MOLTEN LOCKDOWN — ONLY 1 SAFE ISLAND! TANK [E] SHIELD BOSS BARRAGE!'
      : 'MOLTEN LOCKDOWN — ONLY 1 SAFE ISLAND! WEAVE BARRAGE (HARD WITHOUT TANK)!';

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#fbbf24', 3.2);
    addFloatingText(rt, safeX, safeY - safeR - 14, 'ONLY SAFE ISLAND!', '#34d399', 1.25);
  } else if (kind === 'siege_beam') {
    const dur = (rt.loopLevel >= 2 ? 3.3 : 3.6) * tw.durMult;
    const avgX = alive.reduce((sum, pl) => sum + pl.x + pl.size / 2, 0) / alive.length;
    const avgY = alive.reduce((sum, pl) => sum + pl.y + pl.size / 2, 0) / alive.length;
    const coneAngle = Math.atan2(avgY - by, avgX - bx);

    b.channelKind = 'siege_beam';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelAngle = coneAngle;
    b.channelHits = 0;
    b.channelHitsNeeded = 1;
    b.attackTimer = 0.4 * tw.durMult;
    b.channelLabel = hasTank
      ? 'APOCALYPSE CONE — TANK [E] FRONT SHIELD & ALLIES CROWD BEHIND!'
      : 'APOCALYPSE BARRAGE — NO TANK! WEAVE THROUGH CONE LANES!';

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, hasTank ? '#38bdf8' : '#f43f5e', 3.0);
    addFloatingText(rt, bx, by - 46, 'APOCALYPSE SIEGE LOCK!', '#f43f5e', 1.25);
  } else if (kind === 'gravity_storm') {
    const dur = (rt.loopLevel >= 2 ? 3.8 : 4.1) * tw.durMult;
    b.channelKind = 'gravity_storm';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = 1;
    b.attackTimer = 0.45 * tw.durMult;
    b.channelLabel = hasTank
      ? 'SOUL MAELSTROM — FIGHT GRAVITY PULL & SHELTER BEHIND TANK [E]/[R]!'
      : 'SOUL MAELSTROM — DASH OUTWARD AGAINST GRAVITY VORTEX!';

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#a855f7', 3.0);
    addFloatingText(rt, bx, by - 46, 'GRAVITY VORTEX PULL!', '#c084fc', 1.25);
  } else if (kind === 'hunter_mark') {
    const nonTankAlive = alive.filter((pl) => pl.weapon !== 'tank_shield' && pl.heroClass !== 'vanguard');
    const target =
      (nonTankAlive.length > 0 ? nonTankAlive : alive)[
        Math.floor(Math.random() * (nonTankAlive.length > 0 ? nonTankAlive.length : alive.length))
      ];
    const needed = Math.max(1, Math.round((alive.length >= 3 ? 2 : 1) * tw.hitScale));
    const dur = 3.5 * tw.interruptMult;

    b.channelKind = 'hunter_mark';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelTargetPlayerId = target.id;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.channelLabel = hasTank
      ? `EXECUTION LOCK: ${target.name.toUpperCase()} — TANK [E] INTERCEPT BEAM OR STAGGER BOSS!`
      : `EXECUTION LOCK: ${target.name.toUpperCase()} — LAND SKILLS TO STAGGER BOSS (${needed}X)!`;

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#ef4444', 3.1);
    addFloatingText(rt, target.x + target.size / 2, target.y - 24, 'EXECUTION TARGET!', '#ef4444', 1.25);
  } else if (kind === 'bow_weakpoint') {
    const dur = 5.0 * tw.durMult;
    const needed = Math.max(3, Math.round((hasBow ? 4 : 6) * tw.hitScale));
    b.channelKind = 'bow_weakpoint';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.6 * tw.durMult;
    b.channelLabel = hasBow
      ? 'OVERHEATED CORE EXPOSED — RANGER BOW ARROWS DEAL 3X CRITICAL DMG!'
      : 'CORE EXPOSED (SHOCK AURA) — NO BOW! USE RANGED SKILLS ONLY!';

    soundEngine.playBossAttackExecuteSfx('bow_weakpoint');
    showPhaseAnnounce(rt, b.channelLabel, '#34d399', 3.2);
    addFloatingText(rt, bx, by - 46, 'CORE EXPOSED · BOW 3X!', '#34d399', 1.3);
  } else if (kind === 'sky_battery') {
    const dur = 5.4 * tw.durMult;
    const needed = 4;
    const padX = Math.max(150, rt.arenaWidth * 0.16);
    const padY = Math.max(150, rt.arenaHeight * 0.22);
    b.channelNodes = [
      { x: padX, y: padY, r: 28, activated: false },
      { x: rt.arenaWidth - padX, y: padY, r: 28, activated: false },
      { x: padX, y: rt.arenaHeight - padY, r: 28, activated: false },
      { x: rt.arenaWidth - padX, y: rt.arenaHeight - padY, r: 28, activated: false },
    ];
    b.channelKind = 'sky_battery';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.65 * tw.durMult;
    b.channelLabel = hasBow
      ? 'SKY BATTERY TURRETS — RANGER BOW SNIPES TURRETS OR CORE (3X)!'
      : 'SKY BATTERY TURRETS — SHOCK AURA! DESTROY 4 TURRETS WITH SKILLS!';

    soundEngine.playBossAttackExecuteSfx('sky_battery');
    showPhaseAnnounce(rt, b.channelLabel, '#34d399', 3.2);
    addFloatingText(rt, bx, by - 46, 'SKY BATTERIES DEPLOYED!', '#34d399', 1.3);
  } else if (kind === 'emp_interrupt') {
    const dur = 4.0 * tw.interruptMult;
    const needed = Math.max(3, Math.round(4 * tw.hitScale));
    b.channelKind = 'emp_interrupt';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.9 * tw.durMult;
    b.channelLabel = hasAssassin
      ? 'UNAVOIDABLE EMP PULSE — ASSASSIN SKILL [E/Q/R/F] BREAKS IN 1 HIT!'
      : `UNAVOIDABLE EMP — NO ASSASSIN! LAND ${needed} WEAPON SKILLS (NO BASIC)!`;

    soundEngine.playBossAttackExecuteSfx('emp_interrupt');
    showPhaseAnnounce(rt, b.channelLabel, '#e879f9', 3.2);
    addFloatingText(rt, bx, by - 46, 'UNAVOIDABLE EMP CHARGING!', '#f43f5e', 1.3);
  } else if (kind === 'mirage_ambush') {
    const dur = 4.2 * tw.interruptMult;
    const needed = Math.max(3, Math.round(4 * tw.hitScale));
    b.channelKind = 'mirage_ambush';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.72 * tw.durMult;
    b.channelLabel = hasAssassin
      ? 'SHADOW COUNTER DOME — ASSASSIN SKILLS [E/Q/R/F] SHATTER! BASIC ATTACKS PARRIED!'
      : `SHADOW COUNTER — BASIC BLADES PARRIED! HIT ${needed}X WITH SKILLS!`;

    soundEngine.playBossAttackExecuteSfx('mirage_ambush');
    showPhaseAnnounce(rt, b.channelLabel, '#c084fc', 3.2);
    addFloatingText(rt, bx, by - 46, 'COUNTER DOME · USE SKILLS!', '#c084fc', 1.3);
  } else if (kind === 'cursed_miasma') {
    const dur = (rt.loopLevel >= 2 ? 4.4 : 4.7) * tw.interruptMult;
    const needed = hasStaff ? 1 : Math.max(2, Math.round((alive.length >= 3 ? 4 : 3) * tw.hitScale));
    b.channelKind = 'cursed_miasma';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 1.0 * tw.durMult;
    b.channelLabel = hasStaff
      ? 'PLAGUE MIASMA — HOLY STAFF SKILL [E/Q/R/F] PURIFIES ARENA IN 1 CAST!'
      : `PLAGUE MIASMA — NO HOLY STAFF! LAND ${needed}X SKILLS TO DISPEL!`;

    soundEngine.playBossAttackExecuteSfx('cursed_miasma');
    showPhaseAnnounce(rt, b.channelLabel, '#a3e635', 3.2);
    addFloatingText(rt, bx, by - 46, 'PLAGUE MIASMA!', '#a3e635', 1.3);
  } else if (kind === 'blood_curse') {
    const dur = 4.5 * tw.interruptMult;
    const needed = hasStaff ? 1 : Math.max(2, Math.round(3 * tw.hitScale));
    b.channelKind = 'blood_curse';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.95 * tw.durMult;
    b.channelLabel = hasStaff
      ? 'CRIMSON BLOOD CURSE — HOLY STAFF SKILL [E/Q/R/F] CLEANSES PARTY!'
      : `CRIMSON BLOOD CURSE — NO STAFF! USE ${needed}X SKILLS OR SHELTER IN DOME!`;

    soundEngine.playBossAttackExecuteSfx('blood_curse');
    showPhaseAnnounce(rt, b.channelLabel, '#fb7185', 3.2);
    addFloatingText(rt, bx, by - 46, 'BLOOD CURSE BRAND!', '#fb7185', 1.3);
  } else if (kind === 'iron_carapace') {
    const dur = (rt.loopLevel >= 2 ? 4.4 : 4.7) * tw.interruptMult;
    const needed = Math.max(3, Math.round((alive.length >= 3 ? 6 : 5) * tw.hitScale));
    b.channelKind = 'iron_carapace';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.78 * tw.durMult;
    b.channelLabel = hasGreatsword
      ? `IRON CARAPACE (50% ARMOR) — GREATSWORD SHATTERS 3X FASTER (${needed})!`
      : `IRON CARAPACE — ONLY GREATSWORD OR SKILLS CRACK ARMOR (${needed})!`;

    soundEngine.playBossAttackExecuteSfx('iron_carapace');
    showPhaseAnnounce(rt, b.channelLabel, '#fb7185', 3.2);
    addFloatingText(rt, bx, by - 46, 'ARMORED CARAPACE!', '#fb7185', 1.3);
  } else if (kind === 'obsidian_phalanx') {
    const dur = 4.8 * tw.interruptMult;
    const needed = Math.max(4, Math.round((alive.length >= 3 ? 7 : 6) * tw.hitScale));
    b.channelKind = 'obsidian_phalanx';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.attackTimer = 0.8 * tw.durMult;
    b.channelLabel = hasGreatsword
      ? `OBSIDIAN PHALANX (75% ARMOR) — GREATSWORD CLEAVES SHATTER (${needed})!`
      : `OBSIDIAN PHALANX (75% ARMOR) — BASIC DEFLECTED! USE SKILLS (${needed})!`;

    soundEngine.playBossAttackExecuteSfx('obsidian_phalanx');
    showPhaseAnnounce(rt, b.channelLabel, '#f43f5e', 3.2);
    addFloatingText(rt, bx, by - 46, 'OBSIDIAN PHALANX 75%!', '#f43f5e', 1.3);
  } else if (kind === 'abyss_tether') {
    const dur = 4.4 * tw.durMult;
    let pA = alive[0];
    let pB = alive.length >= 2 ? alive[alive.length - 1] : undefined;
    if (rt.isTeamworkPractice && alive.length >= 2) {
      const human = alive.find((pl) => pl.id === 1) || alive[0];
      const partner = alive.find((pl) => pl.id !== human.id && !pl.weapon.includes('tank')) || alive.find((pl) => pl.id !== human.id);
      pA = human;
      pB = partner;
    }
    b.channelKind = 'abyss_tether';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelTetherPair = pB ? [pA.id, pB.id] : [pA.id, pA.id];
    b.channelHits = 0;
    b.channelHitsNeeded = 1;
    b.attackTimer = 0.8 * tw.durMult;
    b.channelLabel = pB
      ? `SOUL TETHER (${pA.name.toUpperCase()} & ${pB.name.toUpperCase()}) — SPRINT >340px APART OR TANK [E] PURGE!`
      : `ABYSSAL CHAIN — SPRINT >340px AWAY FROM BOSS TO SNAP TETHER!`;

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#c084fc', 3.2);
    addFloatingText(rt, pA.x + pA.size / 2, pA.y - 20, 'SOUL TETHERED!', '#c084fc', 1.2);
    if (pB) addFloatingText(rt, pB.x + pB.size / 2, pB.y - 20, 'RUN APART >340px!', '#c084fc', 1.2);
  } else if (kind === 'demon_seal_purge') {
    const dur = 4.5 * tw.interruptMult;
    const candidates = alive.filter((pl) => pl.weapon !== 'tank_shield' && pl.heroClass !== 'vanguard');
    const poolPlayers = candidates.length > 0 ? candidates : alive;
    const maxSeals = alive.length <= 1 ? 1 : Math.min(2, alive.length - 1);
    const chosen = [...poolPlayers].sort(() => Math.random() - 0.5).slice(0, maxSeals);
    chosen.forEach((tp) => {
      tp.sealed = true;
      tp.sealTimer = dur + 0.5;
      addFloatingText(rt, tp.x + tp.size / 2, tp.y - 24, 'DEMON SEALED!', '#fb923c', 1.2);
    });
    b.channelKind = 'demon_seal_purge';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = chosen.length;
    b.attackTimer = 0.55 * tw.durMult;
    b.channelLabel =
      alive.length <= 1
        ? 'CURSED SEAL — MASH [SPACE] TO STRUGGLE FREE BEFORE DETONATION!'
        : hasTank
        ? 'DEMON SEAL SACRIFICE — TANK [E] PURGE OR ALLIES TOUCH SEALED TEAMMATES!'
        : 'DEMON SEAL SACRIFICE — RUN UP TO RESCUE SEALED TEAMMATES BEFORE 0s!';

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#fb923c', 3.2);
  } else if (kind === 'meteor_soak') {
    const dur = 3.9 * tw.durMult;
    const nonTank = alive.filter((pl) => pl.weapon !== 'tank_shield' && pl.heroClass !== 'vanguard');
    const target =
      (nonTank.length > 0 ? nonTank : alive)[
        Math.floor(Math.random() * (nonTank.length > 0 ? nonTank.length : alive.length))
      ];
    const tx = target.x + target.size / 2;
    const ty = target.y + target.size / 2;
    b.channelKind = 'meteor_soak';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelTargetPlayerId = target.id;
    b.channelSafeX = tx;
    b.channelSafeY = ty;
    b.channelSafeR = rt.difficulty === 'easy' ? 160 : 142;
    b.channelHits = 0;
    b.channelHitsNeeded = 1;
    b.attackTimer = 0.55 * tw.durMult;
    b.channelLabel = hasTank
      ? `METEOR SOAK ON ${target.name.toUpperCase()} — STACK IN GOLD RING & TANK [E]/[R] TO NEUTRALIZE!`
      : `METEOR SOAK ON ${target.name.toUpperCase()} — STACK INSIDE RING TOGETHER TO SPLIT DMG!`;

    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#fbbf24', 3.2);
    addFloatingText(rt, tx, target.y - 26, 'STACK IN METEOR RING!', '#fbbf24', 1.25);
  } else {
    const rawNeeded = alive.length <= 2 ? 2 : Math.min(4, alive.length >= 4 ? 4 : 3);
    const needed = Math.max(2, Math.round(rawNeeded * tw.hitScale));
    const dur = (rt.loopLevel >= 2 ? 3.5 : 3.8) * tw.interruptMult;
    b.channelKind = 'interrupt';
    b.channelTimer = dur;
    b.channelMaxTimer = dur;
    b.channelHits = 0;
    b.channelHitsNeeded = needed;
    b.channelLabel = `OBLIVION RITUAL — LAND WEAPON SKILLS (${needed}X) TO INTERRUPT!`;
    soundEngine.playBossTelegraph();
    showPhaseAnnounce(rt, b.channelLabel, '#c084fc', 2.8);
    addFloatingText(rt, bx, by - 46, 'INTERRUPT RITUAL!', '#c084fc', 1.25);
  }
}

function registerMiasmaPurge(rt: GameRuntime, player: Player, isStaffCast: boolean) {
  const b = rt.boss;
  if ((b.channelKind !== 'cursed_miasma' && b.channelKind !== 'blood_curse') || (b.channelTimer || 0) <= 0) return;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const isBlood = b.channelKind === 'blood_curse';
  const step = isStaffCast || player.weapon === 'holy_staff' ? b.channelHitsNeeded || 1 : 1;
  b.channelHits = Math.min(b.channelHitsNeeded || 1, (b.channelHits || 0) + step);
  if ((b.channelHits || 0) >= (b.channelHitsNeeded || 1)) {
    b.channelKind = null;
    b.channelTimer = 0;
    b.channelLabel = '';
    b.channelNodes = [];
    b.channelTargetPlayerId = undefined;
    b.channelTetherPair = undefined;
    b.health = Math.max(1, b.health - 1);
    rt.score += Math.round(480 * getScoreMult(rt));
    rt.tutorialCounterDone = true;
    soundEngine.playMedkit();
    addFloatingText(
      rt,
      cx,
      cy - 52,
      player.weapon === 'holy_staff'
        ? `${player.name.toUpperCase()} PURIFIED ${isBlood ? 'BLOOD CURSE' : 'MIASMA'}!`
        : `${player.name.toUpperCase()} DISPELLED ${isBlood ? 'CURSE' : 'BLIGHT'}!`,
      isBlood ? '#fda4af' : '#a3e635',
      1.3
    );
    triggerBossExposedWindow(rt, isBlood ? 'BLOOD CURSE CLEANSED — 2X STAGGER!' : 'MIASMA PURIFIED — 2X STAGGER!');
  } else {
    addFloatingText(
      rt,
      cx,
      cy - 44,
      `${isBlood ? 'CURSE CLEANSE' : 'BLIGHT DISPEL'} ${b.channelHits}/${b.channelHitsNeeded}!`,
      isBlood ? '#fda4af' : '#a3e635',
      1.15
    );
  }
}

function registerCarapaceBreak(rt: GameRuntime, player: Player, rawHits = 1) {
  const b = rt.boss;
  if ((b.channelKind !== 'iron_carapace' && b.channelKind !== 'obsidian_phalanx') || (b.channelTimer || 0) <= 0) return;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const isPhalanx = b.channelKind === 'obsidian_phalanx';
  const hits = player.weapon === 'warrior_greatsword' ? Math.max(rawHits, 3) : rawHits;
  b.channelHits = Math.min(b.channelHitsNeeded || 5, (b.channelHits || 0) + hits);
  if ((b.channelHits || 0) >= (b.channelHitsNeeded || 5)) {
    b.channelKind = null;
    b.channelTimer = 0;
    b.channelLabel = '';
    b.channelNodes = [];
    b.channelTargetPlayerId = undefined;
    b.channelTetherPair = undefined;
    b.health = Math.max(1, b.health - 1);
    rt.score += Math.round(540 * getScoreMult(rt));
    rt.tutorialCounterDone = true;
    soundEngine.playShockwave();
    addFloatingText(
      rt,
      cx,
      cy - 52,
      `${player.name.toUpperCase()} SHATTERED ${isPhalanx ? 'PHALANX' : 'CARAPACE'}!`,
      '#fb7185',
      1.32
    );
    triggerBossExposedWindow(rt, isPhalanx ? 'PHALANX SHATTERED — 2X STAGGER!' : 'CARAPACE SHATTERED — 2X STAGGER!');
  } else {
    addFloatingText(
      rt,
      cx,
      cy - 44,
      player.weapon === 'warrior_greatsword'
        ? `HEAVY CRACK ${b.channelHits}/${b.channelHitsNeeded}!`
        : `ARMOR CRACK ${b.channelHits}/${b.channelHitsNeeded}`,
      '#fda4af',
      1.1
    );
  }
}

function registerBossInterrupt(rt: GameRuntime, player: Player, amount = 1) {
  const b = rt.boss;
  if (b.channelKind === 'cursed_miasma' || b.channelKind === 'blood_curse') {
    registerMiasmaPurge(rt, player, player.weapon === 'holy_staff');
    return;
  }
  if (b.channelKind === 'iron_carapace' || b.channelKind === 'obsidian_phalanx') {
    registerCarapaceBreak(rt, player, amount);
    return;
  }
  if (
    (b.channelKind !== 'interrupt' &&
      b.channelKind !== 'hunter_mark' &&
      b.channelKind !== 'emp_interrupt' &&
      b.channelKind !== 'mirage_ambush') ||
    (b.channelTimer || 0) <= 0
  ) {
    return;
  }
  const effectiveAmount =
    (b.channelKind === 'emp_interrupt' || b.channelKind === 'mirage_ambush') && player.weapon === 'assassin_blades'
      ? Math.max(amount, b.channelHitsNeeded || 3)
      : amount;
  b.channelHits = Math.min(b.channelHitsNeeded || 1, (b.channelHits || 0) + effectiveAmount);
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  if ((b.channelHits || 0) >= (b.channelHitsNeeded || 1)) {
    const prevKind = b.channelKind;
    b.channelKind = null;
    b.channelTimer = 0;
    b.channelLabel = '';
    b.channelNodes = [];
    b.channelTargetPlayerId = undefined;
    b.channelTetherPair = undefined;
    b.health = Math.max(1, b.health - 1);
    rt.score += Math.round(480 * getScoreMult(rt));
    rt.tutorialCounterDone = true;
    addFloatingText(
      rt,
      cx,
      cy - 52,
      prevKind === 'hunter_mark'
        ? `${player.name.toUpperCase()} BROKE LOCK!`
        : prevKind === 'emp_interrupt'
        ? `${player.name.toUpperCase()} COUNTERED EMP!`
        : prevKind === 'mirage_ambush'
        ? `${player.name.toUpperCase()} SHATTERED MIRAGE!`
        : `${player.name.toUpperCase()} INTERRUPTED!`,
      prevKind === 'emp_interrupt' || prevKind === 'mirage_ambush' ? '#e879f9' : '#c084fc',
      1.3
    );
    triggerBossExposedWindow(
      rt,
      prevKind === 'hunter_mark'
        ? 'SNIPER LOCK STAGGERED!'
        : prevKind === 'emp_interrupt'
        ? 'UNAVOIDABLE EMP INTERRUPTED — 2X STAGGER!'
        : prevKind === 'mirage_ambush'
        ? 'SHADOW COUNTER BROKEN — 2X STAGGER!'
        : 'RITUAL INTERRUPTED — 2X CRITICAL DMG!'
    );
  } else {
    addFloatingText(
      rt,
      cx,
      cy - 44,
      b.channelKind === 'emp_interrupt'
        ? `EMP BREAK ${b.channelHits}/${b.channelHitsNeeded}!`
        : b.channelKind === 'mirage_ambush'
        ? `MIRAGE BREAK ${b.channelHits}/${b.channelHitsNeeded}!`
        : `STAGGER ${b.channelHits}/${b.channelHitsNeeded}!`,
      '#e879f9',
      1.15
    );
  }
}

function updateBossCounterChannel(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  if (!b.channelKind || b.health <= 0 || b.state === 'dead' || b.state === 'weakened') {
    if (b.state === 'weakened' || b.state === 'dead') {
      b.channelKind = null;
      b.channelTimer = 0;
      b.channelLabel = '';
      b.channelNodes = [];
      b.channelTargetPlayerId = undefined;
      b.channelTetherPair = undefined;
    }
    return;
  }

  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const hasTank = partyHasTank(rt);
  const tw = getTeamworkDiffScale(rt);
  const prevTimer = b.channelTimer || 0;

  if (b.channelKind === 'cursed_floor') {
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (hasTank ? 0.14 : 0.23) * tw.durMult;
      const sx = b.channelSafeX ?? rt.arenaWidth / 2;
      const sy = b.channelSafeY ?? rt.arenaHeight * 0.66;
      const baseAng = Math.atan2(sy - cy, sx - cx);
      const count = hasTank ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const spread =
          hasTank
            ? (i === 0 ? -0.07 : 0.07) + Math.sin(rt.elapsedSeconds * 11 + i) * 0.04
            : Math.sin(rt.elapsedSeconds * 7.5) * 0.18;
        const ang = baseAng + spread;
        const spd = (hasTank ? 7.6 : 6.4) * tw.projSpdMult;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * spd,
          dy: Math.sin(ang) * spd,
          size: 14,
          speed: 1,
          color: '#fb923c',
          damage: Math.max(6, Math.round(18 * tw.dmgMult)),
          shape: 'ember',
        });
      }
      soundEngine.playBossShoot();
    }

    const nextTimerTmp = Math.max(0, prevTimer - dt);
    const maxDur = b.channelMaxTimer || 4.6;
    const lavaStep = 0.55 * tw.durMult;
    if (nextTimerTmp <= maxDur - lavaStep && Math.floor(prevTimer / lavaStep) !== Math.floor(nextTimerTmp / lavaStep)) {
      const sx = b.channelSafeX ?? rt.arenaWidth / 2;
      const sy = b.channelSafeY ?? rt.arenaHeight * 0.66;
      const safeR = b.channelSafeR ?? 98;
      rt.players.forEach((p) => {
        if (p.state !== 'alive') return;
        const pcx = p.x + p.size / 2;
        const pcy = p.y + p.size / 2;
        const onIsland = Math.hypot(pcx - sx, pcy - sy) <= safeR + 10;
        const inSanctuary = rt.skillZones.some(
          (z) =>
            (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
            Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 10
        );
        if (!onIsland && !inSanctuary) {
          damagePlayer(rt, p, Math.max(5, Math.round(14 * tw.dmgMult)));
        }
      });
    }
  } else if (b.channelKind === 'siege_beam') {
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (hasTank ? 0.32 : 0.42) * tw.durMult;
      const baseAng = b.channelAngle || Math.PI / 2;
      const count = hasTank ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const offset = ((i / Math.max(1, count - 1)) - 0.5) * (hasTank ? 0.44 : 0.88);
        const ang = baseAng + offset + Math.sin(rt.elapsedSeconds * 5 + i) * 0.06;
        const spd = (hasTank ? 6.6 : 7.0) * tw.projSpdMult;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * spd,
          dy: Math.sin(ang) * spd,
          size: 14,
          speed: 1,
          color: '#f43f5e',
          damage: Math.max(6, Math.round(16 * tw.dmgMult)),
          shape: 'lance',
        });
      }
      soundEngine.playBossShoot();
    }
  } else if (b.channelKind === 'gravity_storm') {
    rt.players.forEach((p) => {
      if (p.state !== 'alive' || p.dashImmune) return;
      const pcx = p.x + p.size / 2;
      const pcy = p.y + p.size / 2;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 10
      );
      if (inSanctuary) return;
      const dx = cx - pcx;
      const dy = cy - pcy;
      const d = Math.hypot(dx, dy);
      if (d > 48) {
        const pull = 108 * tw.projSpdMult * dt;
        p.x = Math.max(0, Math.min(rt.arenaWidth - p.size, p.x + (dx / d) * pull));
        p.y = Math.max(0, Math.min(rt.arenaHeight - p.size, p.y + (dy / d) * pull));
      }
    });
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 0.42 * tw.durMult;
      const count = rt.difficulty === 'easy' ? 6 : 8;
      const rot = rt.elapsedSeconds * 2.2;
      for (let i = 0; i < count; i++) {
        const ang = rot + (i / count) * Math.PI * 2;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 5.2 * tw.projSpdMult,
          dy: Math.sin(ang) * 5.2 * tw.projSpdMult,
          size: 14,
          speed: 1,
          color: '#c084fc',
          damage: Math.max(6, Math.round(15 * tw.dmgMult)),
          shape: 'shard',
        });
      }
      soundEngine.playBossShoot();
    }
  } else if (b.channelKind === 'bow_weakpoint' || b.channelKind === 'sky_battery') {
    const isBattery = b.channelKind === 'sky_battery';
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (isBattery ? 0.8 : 0.62) * tw.durMult;
      const shockR = 148;
      rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: shockR, alpha: 0.72, speed: 340, color: '#fbbf24' });
      rt.players.forEach((pl) => {
        if (pl.state !== 'alive' || pl.dashImmune) return;
        const pcx = pl.x + pl.size / 2;
        const pcy = pl.y + pl.size / 2;
        if (Math.hypot(pcx - cx, pcy - cy) <= shockR) {
          damagePlayer(rt, pl, Math.max(4, Math.round(9 * tw.dmgMult)));
          addFloatingText(rt, pcx, pl.y - 16, 'MELEE SHOCK! STAY RANGED', '#fbbf24', 0.95);
        }
      });
      if (isBattery && b.channelNodes && b.channelNodes.length > 0) {
        const tp = getRandomAlivePlayer(rt);
        const tpx = tp.x + tp.size / 2;
        const tpy = tp.y + tp.size / 2;
        b.channelNodes.forEach((node) => {
          if (node.activated) return;
          const ang = Math.atan2(tpy - node.y, tpx - node.x);
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: node.x,
            y: node.y,
            dx: Math.cos(ang) * 4.8 * tw.projSpdMult,
            dy: Math.sin(ang) * 4.8 * tw.projSpdMult,
            size: 13,
            speed: 1,
            color: '#34d399',
            damage: Math.max(5, Math.round(13 * tw.dmgMult)),
            shape: 'lance',
          });
        });
      } else {
        const orbs = rt.difficulty === 'easy' ? 4 : 6;
        const rot = rt.elapsedSeconds * 1.5;
        for (let i = 0; i < orbs; i++) {
          const ang = rot + (i / orbs) * Math.PI * 2;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 4.4 * tw.projSpdMult,
            dy: Math.sin(ang) * 4.4 * tw.projSpdMult,
            size: 13,
            speed: 1,
            color: '#34d399',
            damage: Math.max(5, Math.round(13 * tw.dmgMult)),
            shape: 'shard',
          });
        }
      }
    }
  } else if (b.channelKind === 'emp_interrupt' || b.channelKind === 'mirage_ambush') {
    const isMirage = b.channelKind === 'mirage_ambush';
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (isMirage ? 0.68 : 0.75) * tw.durMult;
      rt.energyWaves.push({ x: cx, y: cy, radius: 16, maxRadius: 210, alpha: 0.75, speed: 380, color: isMirage ? '#c084fc' : '#e879f9' });
      if (isMirage) {
        const blades = rt.difficulty === 'easy' ? 5 : 8;
        const rot = rt.elapsedSeconds * 2.1;
        for (let i = 0; i < blades; i++) {
          const ang = rot + (i / blades) * Math.PI * 2;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 5.1 * tw.projSpdMult,
            dy: Math.sin(ang) * 5.1 * tw.projSpdMult,
            size: 13,
            speed: 1,
            color: '#e879f9',
            damage: Math.max(5, Math.round(14 * tw.dmgMult)),
            shape: 'shard',
          });
        }
      }
    }
  } else if (b.channelKind === 'cursed_miasma' || b.channelKind === 'blood_curse') {
    const isBlood = b.channelKind === 'blood_curse';
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (isBlood ? 0.98 : 1.08) * tw.durMult;
      rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: 420, alpha: 0.72, speed: 460, color: isBlood ? '#fb7185' : '#a3e635' });
      rt.players.forEach((pl) => {
        if (pl.state !== 'alive' || pl.dashImmune) return;
        const pcx = pl.x + pl.size / 2;
        const pcy = pl.y + pl.size / 2;
        const inHolyGround = rt.skillZones.some(
          (z) =>
            (z.kind === 'holy_ground' || (isBlood && z.kind === 'sanctuary_dome')) &&
            Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 12
        );
        if (!inHolyGround) {
          damagePlayer(rt, pl, Math.max(4, Math.round((isBlood ? 9 : 8) * tw.dmgMult)));
        }
      });
      const orbs = rt.difficulty === 'easy' ? 4 : 6;
      const rot = rt.elapsedSeconds * 1.4;
      for (let i = 0; i < orbs; i++) {
        const ang = rot + (i / orbs) * Math.PI * 2;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 4.2 * tw.projSpdMult,
          dy: Math.sin(ang) * 4.2 * tw.projSpdMult,
          size: 13,
          speed: 1,
          color: isBlood ? '#fb7185' : '#a3e635',
          damage: Math.max(5, Math.round(12 * tw.dmgMult)),
          shape: 'orb',
        });
      }
    }
  } else if (b.channelKind === 'iron_carapace' || b.channelKind === 'obsidian_phalanx') {
    const isPhalanx = b.channelKind === 'obsidian_phalanx';
    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = (isPhalanx ? 0.78 : 0.85) * tw.durMult;
      const shards = rt.difficulty === 'easy' ? 5 : isPhalanx ? 10 : 8;
      const rot = rt.elapsedSeconds * (isPhalanx ? 2.2 : 1.9);
      for (let i = 0; i < shards; i++) {
        const ang = rot + (i / shards) * Math.PI * 2;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * (isPhalanx ? 5.4 : 5.0) * tw.projSpdMult,
          dy: Math.sin(ang) * (isPhalanx ? 5.4 : 5.0) * tw.projSpdMult,
          size: 14,
          speed: 1,
          color: isPhalanx ? '#f43f5e' : '#fb7185',
          damage: Math.max(5, Math.round((isPhalanx ? 16 : 14) * tw.dmgMult)),
          shape: 'lance',
        });
      }
      soundEngine.playBossShoot();
    }
  } else if (b.channelKind === 'abyss_tether' && b.channelTetherPair) {
    const [idA, idB] = b.channelTetherPair;
    const pA = rt.players.find((pl) => pl.id === idA && pl.state === 'alive');
    const pB = idB !== idA ? rt.players.find((pl) => pl.id === idB && pl.state === 'alive') : undefined;
    if (!pA || (idB !== idA && !pB)) {
      triggerBossExposedWindow(rt, 'TETHER DISSIPATED — BOSS EXPOSED!');
      return;
    }
    const ax = pA.x + pA.size / 2;
    const ay = pA.y + pA.size / 2;
    const bxT = pB ? pB.x + pB.size / 2 : cx;
    const byT = pB ? pB.y + pB.size / 2 : cy;
    const dist = Math.hypot(bxT - ax, byT - ay);

    // Tank [E] Shield or Sanctuary Dome near either bound ally also purifies the tether!
    const purifiedByTank = rt.players.some((t) => {
      if (t.state !== 'alive' || t.frontShieldTimer <= 0) return false;
      const tx = t.x + t.size / 2;
      const ty = t.y + t.size / 2;
      return Math.hypot(tx - ax, ty - ay) <= 98 || (pB ? Math.hypot(tx - bxT, ty - byT) <= 98 : false);
    });

    if (dist >= 340 || purifiedByTank) {
      soundEngine.playParry();
      rt.score += 480;
      rt.tutorialCounterDone = true;
      rt.energyWaves.push({ x: (ax + bxT) / 2, y: (ay + byT) / 2, radius: 14, maxRadius: 210, alpha: 0.9, speed: 500, color: '#c084fc' });
      addFloatingText(
        rt,
        (ax + bxT) / 2,
        (ay + byT) / 2 - 20,
        purifiedByTank ? 'TANK SEVERED TETHER!' : 'SOUL TETHER SNAPPED!',
        '#22d3ee',
        1.25
      );
      triggerBossExposedWindow(rt, 'TETHER SNAPPED — 2X CRITICAL DMG!');
      return;
    }

    b.attackTimer = (b.attackTimer || 0) - dt;
    if (b.attackTimer <= 0) {
      b.attackTimer = 0.78 * tw.durMult;
      const tDmg = Math.max(4, Math.round(7 * tw.dmgMult));
      damagePlayer(rt, pA, tDmg);
      if (pB) damagePlayer(rt, pB, tDmg);
    }
  } else if (b.channelKind === 'demon_seal_purge') {
    rt.players.forEach((pl) => {
      if (pl.state !== 'alive' || !pl.sealed) return;
      const px = pl.x + pl.size / 2;
      const py = pl.y + pl.size / 2;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(px - z.x, py - z.y) <= z.radius + 14
      );
      const nearTankShield = rt.players.some(
        (t) =>
          t.state === 'alive' &&
          t.frontShieldTimer > 0 &&
          Math.hypot(px - (t.x + t.size / 2), py - (t.y + t.size / 2)) <= 120
      );
      if (inSanctuary || nearTankShield) {
        pl.sealed = false;
        pl.sealTimer = 0;
        addFloatingText(rt, px, pl.y - 24, 'SEAL PURGED!', '#22d3ee', 1.05);
      }
    });
    const stillSealed = rt.players.filter((pl) => pl.state === 'alive' && pl.sealed);
    b.channelHits = (b.channelHitsNeeded || 1) - stillSealed.length;
    if (stillSealed.length === 0) {
      soundEngine.playParry();
      rt.score += 460;
      rt.tutorialCounterDone = true;
      triggerBossExposedWindow(rt, 'ALL SEALS PURGED — ONI STAGGERED!');
      return;
    }
  } else if (b.channelKind === 'meteor_soak') {
    const target = rt.players.find((pl) => pl.id === b.channelTargetPlayerId && pl.state === 'alive');
    if (target) {
      b.channelSafeX = target.x + target.size / 2;
      b.channelSafeY = target.y + target.size / 2;
    }
  } else if (b.channelKind === 'invader_summons') {
    const remainingBladeOnly = rt.enemies.filter((e) => e.bladeOnly).length;
    const totalNeeded = Math.max(1, b.channelHitsNeeded || 3);
    b.channelHits = Math.max(0, totalNeeded - remainingBladeOnly);
    if (remainingBladeOnly === 0) {
      shatterInvaderWard(rt);
      return;
    }
    b.channelTimer = Math.max(2.0, prevTimer - dt);
    return;
  }

  b.channelTimer = Math.max(0, prevTimer - dt);
  if (b.channelTimer > 0) return;

  const kind = b.channelKind;
  const savedAngle = b.channelAngle || Math.PI / 2;
  const savedSafeX = b.channelSafeX ?? rt.arenaWidth * 0.5;
  const savedSafeY = b.channelSafeY ?? rt.arenaHeight * 0.66;
  const savedSafeR = b.channelSafeR ?? 98;
  const savedTargetId = b.channelTargetPlayerId;
  const savedTetherPair = b.channelTetherPair;
  b.channelKind = null;
  b.channelLabel = '';
  b.channelNodes = [];
  b.channelTargetPlayerId = undefined;
  b.channelTetherPair = undefined;
  if (b.state !== 'phase_transition') {
    b.state = 'idle';
    b.stateTimer = rt.isTeamworkPractice ? 2.4 : 2.0;
  }

  if (kind === 'cursed_floor') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 22);
    rt.warningFlash = 0.42;
    rt.energyWaves.push({ x: cx, y: cy, radius: 24, maxRadius: 1200, alpha: 0.9, speed: 880, color: '#ef4444' });
    rt.energyWaves.push({ x: savedSafeX, y: savedSafeY, radius: savedSafeR, maxRadius: savedSafeR + 120, alpha: 0.95, speed: 340, color: '#34d399' });

    let survivedCount = 0;
    rt.players.forEach((p) => {
      if (p.state !== 'alive') return;
      const pcx = p.x + p.size / 2;
      const pcy = p.y + p.size / 2;
      const insideIsland = Math.hypot(pcx - savedSafeX, pcy - savedSafeY) <= savedSafeR + 14;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 14
      );
      if (insideIsland || inSanctuary) {
        survivedCount++;
        addFloatingText(rt, pcx, p.y - 16, 'PARTY SURVIVED!', '#34d399', 1.15);
      } else {
        damagePlayer(rt, p, Math.max(8, Math.round(24 * tw.dmgMult)));
      }
    });
    if (survivedCount > 0) {
      rt.score += survivedCount * 200;
      soundEngine.playParry();
    }
  } else if (kind === 'siege_beam') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 26);
    rt.warningFlash = 0.45;
    rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: 950, alpha: 0.92, speed: 920, color: '#f43f5e' });

    if (hasTank) {
      let blockedCount = 0;
      rt.players.forEach((p) => {
        if (p.state !== 'alive') return;
        const pcx = p.x + p.size / 2;
        const pcy = p.y + p.size / 2;
        const angToPlayer = Math.atan2(pcy - cy, pcx - cx);
        const insideCone = Math.abs(wrapAngleDiff(angToPlayer, savedAngle)) <= 0.64;
        if (!insideCone) return;

        const inSanctuary = rt.skillZones.some(
          (z) =>
            (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
            Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 12
        );
        if (inSanctuary || isBehindTankShield(rt, p, cx, cy)) {
          blockedCount++;
          rt.tutorialCounterDone = true;
          addFloatingText(rt, pcx, p.y - 16, 'AEGIS COVER!', '#38bdf8', 1.15);
        } else {
          damagePlayer(rt, p, Math.max(10, Math.round(34 * tw.dmgMult)));
        }
      });
      if (blockedCount > 0) {
        rt.score += blockedCount * 240;
        soundEngine.playParry();
        addFloatingText(rt, cx, cy - 42, 'SIEGE CONE DEFLECTED!', '#38bdf8', 1.25);
      }
    } else {
      const waveShots = rt.difficulty === 'easy' ? 10 : 14;
      for (let i = 0; i < waveShots; i++) {
        if (i % 5 === 2) continue;
        const spread = ((i / (waveShots - 1)) - 0.5) * 1.18;
        const ang = savedAngle + spread;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 7.8 * tw.projSpdMult,
          dy: Math.sin(ang) * 7.8 * tw.projSpdMult,
          size: 15,
          speed: 1,
          color: '#fb7185',
          damage: Math.max(8, Math.round(24 * tw.dmgMult)),
          shape: 'lance',
        });
      }
      addFloatingText(rt, cx, cy - 42, 'CONE BARRAGE UNLEASHED!', '#fb7185', 1.2);
    }
  } else if (kind === 'gravity_storm') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 24);
    rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 420, alpha: 0.94, speed: 640, color: '#c084fc' });
    rt.players.forEach((p) => {
      if (p.state !== 'alive') return;
      const pcx = p.x + p.size / 2;
      const pcy = p.y + p.size / 2;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 14
      );
      if (Math.hypot(pcx - cx, pcy - cy) <= 230) {
        if (inSanctuary || isBehindTankShield(rt, p, cx, cy)) {
          addFloatingText(rt, pcx, p.y - 16, 'VORTEX GUARDED!', '#38bdf8', 1.1);
        } else {
          damagePlayer(rt, p, Math.max(9, Math.round(28 * tw.dmgMult)));
        }
      }
    });
    const orbCount = rt.difficulty === 'easy' ? 8 : 12;
    for (let i = 0; i < orbCount; i++) {
      const ang = (i / orbCount) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 5.8 * tw.projSpdMult,
        dy: Math.sin(ang) * 5.8 * tw.projSpdMult,
        size: 15,
        speed: 1,
        color: '#c084fc',
        damage: Math.max(7, Math.round(18 * tw.dmgMult)),
        shape: 'orb',
      });
    }
  } else if (kind === 'hunter_mark') {
    const target = rt.players.find((pl) => pl.id === savedTargetId && pl.state === 'alive');
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 22);
    if (target) {
      const tx = target.x + target.size / 2;
      const ty = target.y + target.size / 2;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(tx - z.x, ty - z.y) <= z.radius + 12
      );
      const intercepted =
        inSanctuary || isBehindTankShield(rt, target, cx, cy) || doesTankInterceptLine(rt, cx, cy, tx, ty);
      rt.comicSlashes.push({
        x: cx,
        y: cy,
        angle: Math.atan2(ty - cy, tx - cx),
        length: Math.hypot(tx - cx, ty - cy) + 40,
        alpha: 0.95,
        thickness: 8,
        timer: 0,
        lifetime: 0.45,
      });
      if (intercepted) {
        soundEngine.playParry();
        rt.score += 360;
        addFloatingText(rt, tx, target.y - 20, 'SNIPER INTERCEPTED BY TANK!', '#38bdf8', 1.25);
      } else {
        damagePlayer(rt, target, Math.max(12, Math.round(42 * tw.dmgMult)));
        addFloatingText(rt, tx, target.y - 20, 'EXECUTION SHOT!', '#ef4444', 1.25);
      }
    }
  } else if (kind === 'bow_weakpoint' || kind === 'sky_battery') {
    const isBattery = kind === 'sky_battery';
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 20);
    rt.energyWaves.push({ x: cx, y: cy, radius: 20, maxRadius: 520, alpha: 0.9, speed: 620, color: '#34d399' });
    addFloatingText(rt, cx, cy - 40, isBattery ? 'SKY BATTERY OVERLOAD!' : 'CORE VENTED!', '#34d399', 1.2);
    if (isBattery) {
      rt.players.forEach((p) => {
        if (p.state === 'alive') {
          damagePlayer(rt, p, Math.max(7, Math.round(22 * tw.dmgMult)));
        }
      });
    }
    const burst = rt.difficulty === 'easy' ? 8 : 14;
    for (let i = 0; i < burst; i++) {
      const ang = (i / burst) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 5.8 * tw.projSpdMult,
        dy: Math.sin(ang) * 5.8 * tw.projSpdMult,
        size: 14,
        speed: 1,
        color: '#34d399',
        damage: Math.max(6, Math.round(16 * tw.dmgMult)),
        shape: 'shard',
      });
    }
  } else if (kind === 'emp_interrupt' || kind === 'mirage_ambush') {
    const isMirage = kind === 'mirage_ambush';
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 28);
    rt.warningFlash = 0.55;
    rt.energyWaves.push({ x: cx, y: cy, radius: 24, maxRadius: 1200, alpha: 0.96, speed: 940, color: '#f43f5e' });
    rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 960, alpha: 0.9, speed: 740, color: '#e879f9' });
    addFloatingText(
      rt,
      cx,
      cy - 44,
      isMirage ? 'SHADOW AMBUSH DETONATION!' : 'UNAVOIDABLE EMP DETONATION!',
      '#f43f5e',
      1.35
    );
    const loopDmgMult = 1 + Math.max(0, rt.loopLevel - 1) * 0.16;
    rt.players.forEach((p) => {
      if (p.state !== 'alive' || p.invulnerable || rt.cheats.godMode) return;
      const pcx = p.x + p.size / 2;
      const pcy = p.y + p.size / 2;
      const inSanctuary = rt.skillZones.some(
        (z) =>
          (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
          Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 14
      );
      const baseEmp = inSanctuary ? 16 : isMirage ? 30 : 34;
      const empDmg = Math.max(7, Math.round(baseEmp * tw.dmgMult * loopDmgMult));
      p.hp = Math.max(0, p.hp - empDmg);
      p.cleanDodgeFailed = true;
      soundEngine.playPlayerHit();
      addFloatingText(rt, pcx, p.y - 18, `${isMirage ? 'AMBUSH' : 'EMP'} -${empDmg}`, '#f43f5e', 1.25);
      if (p.hp <= 0) {
        p.state = 'down';
        p.hp = 0;
        p.reviveProgress = 0;
        p.hasKnife = false;
      }
    });
  } else if (kind === 'cursed_miasma' || kind === 'blood_curse') {
    const isBlood = kind === 'blood_curse';
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 22);
    rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: 720, alpha: 0.92, speed: 620, color: isBlood ? '#fb7185' : '#a3e635' });
    addFloatingText(rt, cx, cy - 44, isBlood ? 'BLOOD CURSE ERUPTION!' : 'PLAGUE ERUPTION!', isBlood ? '#fb7185' : '#a3e635', 1.25);
    if (isBlood) {
      const heal = Math.max(1, Math.round(b.maxHealth * (rt.difficulty === 'easy' ? 0.02 : 0.04)));
      b.health = Math.min(b.maxHealth, b.health + heal);
    }
    rt.players.forEach((p) => {
      if (p.state !== 'alive') return;
      const pcx = p.x + p.size / 2;
      const pcy = p.y + p.size / 2;
      const inHolyGround = rt.skillZones.some(
        (z) =>
          (z.kind === 'holy_ground' || (isBlood && z.kind === 'sanctuary_dome')) &&
          Math.hypot(pcx - z.x, pcy - z.y) <= z.radius + 14
      );
      if (!inHolyGround) {
        damagePlayer(rt, p, Math.max(7, Math.round((isBlood ? 24 : 22) * tw.dmgMult)));
      } else {
        addFloatingText(rt, pcx, p.y - 18, 'BLESSED WARD!', '#fde047', 1.1);
      }
    });
    const orbs = rt.difficulty === 'easy' ? 7 : 10;
    for (let i = 0; i < orbs; i++) {
      const ang = (i / orbs) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 4.8 * tw.projSpdMult,
        dy: Math.sin(ang) * 4.8 * tw.projSpdMult,
        size: 14,
        speed: 1,
        color: isBlood ? '#fb7185' : '#a3e635',
        damage: Math.max(6, Math.round(16 * tw.dmgMult)),
        shape: 'orb',
      });
    }
  } else if (kind === 'iron_carapace' || kind === 'obsidian_phalanx') {
    const isPhalanx = kind === 'obsidian_phalanx';
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 24);
    rt.energyWaves.push({ x: cx, y: cy, radius: 24, maxRadius: 680, alpha: 0.94, speed: 700, color: '#fb7185' });
    addFloatingText(
      rt,
      cx,
      cy - 44,
      isPhalanx ? 'PHALANX SHATTER WAVE!' : 'CARAPACE SHRAPNEL BLAST!',
      '#fb7185',
      1.25
    );
    rt.players.forEach((p) => {
      if (p.state !== 'alive') return;
      if (Math.hypot(p.x + p.size / 2 - cx, p.y + p.size / 2 - cy) <= (isPhalanx ? 300 : 270)) {
        damagePlayer(rt, p, Math.max(8, Math.round((isPhalanx ? 28 : 26) * tw.dmgMult)));
      }
    });
    const shrapnel = rt.difficulty === 'easy' ? 8 : isPhalanx ? 14 : 12;
    for (let i = 0; i < shrapnel; i++) {
      const ang = (i / shrapnel) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 5.6 * tw.projSpdMult,
        dy: Math.sin(ang) * 5.6 * tw.projSpdMult,
        size: 15,
        speed: 1,
        color: '#fb7185',
        damage: Math.max(6, Math.round(17 * tw.dmgMult)),
        shape: 'lance',
      });
    }
  } else if (kind === 'abyss_tether') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 22);
    const [idA, idB] = savedTetherPair || [1, 1];
    rt.players.forEach((pl) => {
      if (pl.state === 'alive' && (pl.id === idA || pl.id === idB)) {
        damagePlayer(rt, pl, Math.max(10, Math.round(32 * tw.dmgMult)));
        addFloatingText(rt, pl.x + pl.size / 2, pl.y - 18, 'TETHER COLLAPSE!', '#c084fc', 1.2);
      }
    });
    const orbs = rt.difficulty === 'easy' ? 7 : 10;
    for (let i = 0; i < orbs; i++) {
      const ang = (i / orbs) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 5.2 * tw.projSpdMult,
        dy: Math.sin(ang) * 5.2 * tw.projSpdMult,
        size: 14,
        speed: 1,
        color: '#c084fc',
        damage: Math.max(6, Math.round(16 * tw.dmgMult)),
        shape: 'shard',
      });
    }
  } else if (kind === 'demon_seal_purge') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 22);
    rt.players.forEach((pl) => {
      if (pl.state === 'alive' && pl.sealed) {
        pl.sealed = false;
        pl.sealTimer = 0;
        const px = pl.x + pl.size / 2;
        const py = pl.y + pl.size / 2;
        damagePlayer(rt, pl, Math.max(11, Math.round(36 * tw.dmgMult)));
        rt.energyWaves.push({ x: px, y: py, radius: 14, maxRadius: 180, alpha: 0.92, speed: 460, color: '#f97316' });
        addFloatingText(rt, px, pl.y - 20, 'SEAL DETONATED!', '#f97316', 1.25);
        rt.oniCursedZones.push({
          x: px,
          y: py,
          radius: 42,
          maxRadius: 96,
          growthRate: 60,
          lifetime: 4.5,
          damageTimer: 0,
          alpha: 0.72,
          color: '#f97316',
        });
      }
    });
  } else if (kind === 'meteor_soak') {
    soundEngine.playShockwave();
    rt.screenShake = Math.max(rt.screenShake, 26);
    rt.warningFlash = 0.42;
    const soakR = savedSafeR || 142;
    rt.energyWaves.push({ x: savedSafeX, y: savedSafeY, radius: 18, maxRadius: soakR + 110, alpha: 0.96, speed: 620, color: '#fbbf24' });
    const inside = rt.players.filter(
      (pl) =>
        pl.state === 'alive' &&
        Math.hypot(pl.x + pl.size / 2 - savedSafeX, pl.y + pl.size / 2 - savedSafeY) <= soakR + 14
    );
    const hasShieldInRing = inside.some(
      (pl) =>
        pl.frontShieldTimer > 0 ||
        rt.skillZones.some(
          (z) =>
            (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
            Math.hypot(pl.x + pl.size / 2 - z.x, pl.y + pl.size / 2 - z.y) <= z.radius + 16
        )
    );
    if (hasShieldInRing) {
      soundEngine.playParry();
      rt.score += inside.length * 240;
      rt.tutorialCounterDone = true;
      addFloatingText(rt, savedSafeX, savedSafeY - 30, 'METEOR AEGIS GUARDED (0 DMG)!', '#38bdf8', 1.3);
    } else if (inside.length > 0) {
      const splitDmg = Math.max(8, Math.round((68 * tw.dmgMult) / inside.length));
      inside.forEach((pl) => {
        damagePlayer(rt, pl, splitDmg);
        addFloatingText(
          rt,
          pl.x + pl.size / 2,
          pl.y - 16,
          inside.length >= 2 ? `SHARED SOAK -${splitDmg}` : `UNSHARED CRUSH -${splitDmg}!`,
          inside.length >= 2 ? '#fbbf24' : '#ef4444',
          1.15
        );
      });
      if (inside.length >= 2) rt.score += 320;
    }
  } else if (kind === 'interrupt') {
    const heal = Math.max(2, Math.round(b.maxHealth * (rt.difficulty === 'easy' ? 0.03 : 0.06)));
    b.health = Math.min(b.maxHealth, b.health + heal);
    soundEngine.playBossPhase2();
    rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 440, alpha: 0.9, speed: 460, color: '#c084fc' });
    addFloatingText(rt, cx, cy - 44, `RITUAL COMPLETE (+${heal} BOSS HP)`, '#f43f5e', 1.2);
    const shards = rt.difficulty === 'easy' ? 9 : 14;
    for (let i = 0; i < shards; i++) {
      const ang = (i / shards) * Math.PI * 2;
      pushBossProj(rt, {
        uid: rt.nextUid++,
        x: cx,
        y: cy,
        dx: Math.cos(ang) * 4.8 * tw.projSpdMult,
        dy: Math.sin(ang) * 4.8 * tw.projSpdMult,
        size: 15,
        speed: 1,
        color: '#c084fc',
        damage: Math.max(6, Math.round(18 * tw.dmgMult)),
        shape: 'shard',
      });
    }
  }
}

function completeBossAttackCycle(rt: GameRuntime, isP2: boolean) {
  const b = rt.boss;
  rt.players.forEach((p) => {
    if (p.state === 'alive' && !p.cleanDodgeFailed) {
      awardCleanDodge(rt, p);
    }
    p.cleanDodgeFailed = false;
  });

  b.attacksBeforeVulnerable++;
  b.attackLabel = '';
  if (b.attacksBeforeVulnerable >= b.attacksNeeded) {
    triggerBossExposedWindow(rt);
    return;
  }

  // Trigger Nightmare / Loop 2+ All-Boss Teamwork Mechanics
  if (!b.channelKind && isTeamworkChaosActive(rt) && b.attacksBeforeVulnerable >= 1) {
    startBossCounterChannel(rt);
  }

  const { pace } = getDiffScale(rt);
  b.state = 'idle';
  b.stateTimer =
    rt.difficulty === 'cataclysm'
      ? isP2
        ? 1.15
        : 1.5
      : rt.difficulty === 'hard'
      ? isP2
        ? 1.65
        : 2.1
      : (isP2 ? 1.85 : 2.45) / Math.min(1.25, pace);
}

function rtOrNull(rt: GameRuntime): GameRuntime {
  return rt;
}

export function switchTutorialClass(rt: GameRuntime, heroClass: HeroClassId) {
  if (!rt.isTutorial) return;
  const p = rt.players[0];
  const def = HERO_CLASSES.find((c) => c.id === heroClass) || HERO_CLASSES[0];
  if (rt.tutorialStep < 4) {
    rt.isOnlineCampaign = false;
  }
  rt.tutorialWeapon = 'none';
  p.weapon = 'none';
  p.heroClass = heroClass;
  p.unlockedSkillTier = 4;
  p.speed = def.baseSpeed;
  p.dashCooldown = def.dashCooldown;
  p.skillMaxCooldowns = [
    def.skills[0].cooldown,
    def.skills[1].cooldown,
    def.skills[2].cooldown,
    def.skills[3].cooldown,
  ];
  p.skillCooldowns = [0, 0, 0, 0];
  p.abilityCooldown = def.skillCooldown;
  p.dashTime = heroClass === 'ronin' ? 0.18 : 0.16;
  p.maxHp = rt.diffSettings.baseMaxHp + def.bonusHp + (p.bonusMaxHp || 0);
  p.hp = p.maxHp;
  p.hasShield = heroClass === 'vanguard';
  p.shieldRegenTimer = heroClass === 'vanguard' ? 24 : 0;
  p.dashReady = true;
  p.dashCooldownTimer = 0;
  p.abilityReady = true;
  p.abilityCooldownTimer = 0;
  p.cloakTimer = 0;
  p.overdriveTimer = 0;
  rt.playerClasses[1] = heroClass;
  soundEngine.playBoonSelect();
  addFloatingText(rt, p.x + p.size / 2, p.y - 18, `${def.name} EQUIPPED`, def.accent, 1.1);
}

export function switchTutorialWeapon(rt: GameRuntime, weaponId: WeaponId) {
  if (!rt.isTutorial) return;
  const p = rt.players[0];
  rt.tutorialWeapon = weaponId;
  if (weaponId === 'none') {
    switchTutorialClass(rt, p.heroClass);
    return;
  }
  rt.isOnlineCampaign = true;
  p.learnedSkills[weaponId] = [1, 2, 3, 4];
  if (p.weaponCooldowns) delete p.weaponCooldowns[weaponId];
  p.tankShieldReady = true;
  p.shieldRegenTimer = 0;
  equipWeapon(rt, p, weaponId);
  p.unlockedSkillTier = 4;
  p.learnedSkills[weaponId] = [1, 2, 3, 4];
  p.skillCooldowns = [0, 0, 0, 0];
  if (p.weaponCooldowns) p.weaponCooldowns[weaponId] = [0, 0, 0, 0];
  p.abilityReady = true;
  p.abilityCooldownTimer = 0;
  p.hp = p.maxHp;
}

export function switchPracticeWeapon(rt: GameRuntime, playerId: PlayerId, weaponId: WeaponClassId) {
  if (!rt.isTeamworkPractice) return;
  const p = rt.players.find((pl) => pl.id === playerId && pl.state !== 'spectator');
  if (!p) return;
  p.weapon = 'none';
  p.learnedSkills[weaponId] = [1, 2, 3, 4];
  if (p.weaponCooldowns) delete p.weaponCooldowns[weaponId];
  p.tankShieldReady = true;
  p.shieldRegenTimer = 0;
  equipWeapon(rt, p, weaponId);
  p.unlockedSkillTier = 4;
  p.learnedSkills[weaponId] = [1, 2, 3, 4];
  p.skillCooldowns = [0, 0, 0, 0];
  if (p.weaponCooldowns) p.weaponCooldowns[weaponId] = [0, 0, 0, 0];
  p.abilityReady = true;
  p.abilityCooldownTimer = 0;
  p.hp = p.maxHp;
  if (playerId === 1) rt.practiceWeapon = weaponId;
}

export function triggerPracticeAttack(
  rt: GameRuntime,
  kind?: BossChannelKind
) {
  if (!rt.isTeamworkPractice) return;
  rt.boss.channelKind = null;
  rt.boss.channelTimer = 0;
  rt.boss.channelLabel = '';
  rt.boss.channelNodes = [];
  rt.boss.channelTargetPlayerId = undefined;
  rt.boss.channelTetherPair = undefined;
  rt.bossProjectiles = [];
  rt.telegraphLines = [];
  rt.players.forEach((pl) => {
    pl.sealed = false;
    pl.sealTimer = 0;
    if (pl.state === 'alive') {
      pl.skillCooldowns = [0, 0, 0, 0];
      pl.weaponCooldowns = {};
      pl.abilityReady = true;
      pl.abilityCooldownTimer = 0;
    }
  });
  if (rt.boss.state === 'weakened' || rt.boss.state === 'phase_transition') {
    rt.boss.state = 'idle';
    rt.boss.stateTimer = 1.6;
  }
  const pool = getBossTeamworkPool(rt.bossType, rt.boss.variantId);
  const seq = rt.boss.channelSeqCount || 0;
  const chosenKind = kind || pool[seq % pool.length];
  startBossCounterChannel(rt, chosenKind);
  rt.practiceAttackTimer = 5.5;
}

export function switchPracticeBoss(
  rt: GameRuntime,
  stage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss',
  variantId?: BossVariantId
) {
  if (!rt.isTeamworkPractice) return;
  setupBossStage(rt, stage, variantId);
  skipBossIntro(rt);
  rt.introPlaying = false;
  rt.fadeOpacity = 0;
  rt.players.forEach((pl) => {
    if (pl.state === 'spectator') return;
    pl.state = 'alive';
    pl.hp = pl.maxHp;
    pl.y = Math.round(rt.arenaHeight * 0.7);
    pl.invulnerable = false;
    pl.sealed = false;
    pl.sealTimer = 0;
    pl.skillCooldowns = [0, 0, 0, 0];
    pl.abilityReady = true;
    pl.abilityCooldownTimer = 0;
  });
  rt.practiceAttackTimer = 1.5;
}

export function setTutorialStep(rt: GameRuntime, targetStep: number) {
  if (!rt.isTutorial) return;
  const step = Math.max(1, Math.min(7, Math.floor(targetStep)));
  rt.tutorialStep = step;
  rt.bossProjectiles = [];
  rt.telegraphLines = [];
  rt.enemies = [];
  rt.skillZones = [];
  rt.chests = [];
  rt.lootDrops = [];
  rt.weaponDrops = [];
  rt.scrollDrops = [];
  rt.medkits = [];
  rt.relics = [];
  rt.playerProjectiles = [];
  rt.voidDecoys = [];
  rt.slashArcs = [];
  rt.isBossLevel = false;
  rt.boss = createEmptyBoss();
  rt.boss.channelKind = null;
  rt.boss.channelTimer = 0;
  rt.tutorialSkillUses = 0;
  rt.tutorialDashDodges = 0;
  rt.tutorialKillsStart = rt.kills;
  rt.tutorialCounterDone = false;
  rt.tutorialGrazesStart = rt.grazes;
  rt.tutorialFireTimer = 0.55;
  rt.tutorialBeacons = [];
  rt.tutorialChestStage = 0;
  rt.tutorialStepDelayTimer = 0;
  rt.bossDeadTimer = 0;
  rt.bossDeadBeat = 0;

  const p = rt.players[0];
  const def = HERO_CLASSES.find((c) => c.id === p.heroClass) || HERO_CLASSES[0];
  p.state = 'alive';
  p.hp = p.maxHp;
  p.invulnerable = false;
  p.invulnFrames = 0.8;
  p.abilityReady = true;
  p.abilityCooldownTimer = 0;
  p.skillCooldowns = [0, 0, 0, 0];
  p.dashReady = true;
  p.dashCooldownTimer = 0;
  p.dashCooldown = step === 2 ? 1.5 : def.dashCooldown;
  p.cleanDodgeFailed = false;
  p.empoweredStrike = false;
  p.x = Math.round(rt.arenaWidth * 0.5 - p.size / 2);
  p.y = Math.round(rt.arenaHeight * 0.72);
  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);

  if (step === 1) {
    rt.isOnlineCampaign = false;
    p.hasKnife = false;
    rt.tutorialBeacons = [
      { x: 220, y: 270, reached: false, label: 'WALK HERE (1/2)' },
      { x: 580, y: 230, reached: false, label: 'WALK HERE (2/2)' },
    ];
  } else if (step === 2) {
    rt.isOnlineCampaign = false;
    p.hasKnife = false;
  } else if (step === 3) {
    rt.isOnlineCampaign = false;
    rt.tutorialWeapon = 'none';
    p.weapon = 'none';
    p.hasKnife = false;
    p.x = 530;
    p.y = 370;
    if (rt.knives[0]) {
      rt.knives[0].x = 225;
      rt.knives[0].y = 375;
    }
    spawnTrainingDummy(rt, 400, 175);
    if (rt.enemies[0]) {
      rt.enemies[0].speed = 0.25;
    }
  } else if (step === 4) {
    rt.isOnlineCampaign = true;
    const activeWeapon: WeaponClassId =
      p.weapon !== 'none' ? (p.weapon as WeaponClassId) : 'warrior_greatsword';
    p.learnedSkills[activeWeapon] = [1, 2, 3, 4];
    equipWeapon(rt, p, activeWeapon);
    rt.tutorialWeapon = activeWeapon;
    p.unlockedSkillTier = 4;
    p.skillCooldowns = [0, 0, 0, 0];
    p.abilityReady = true;
    p.hp = p.maxHp;
    spawnTrainingDummy(rt, 270, 185);
    spawnTrainingDummy(rt, 510, 185);
  } else if (step === 5) {
    rt.isOnlineCampaign = true;
    p.potions = Math.max(2, p.potions);
    if (p.weapon === 'none') {
      p.learnedSkills.warrior_greatsword = [1, 2, 3, 4];
      equipWeapon(rt, p, 'warrior_greatsword');
      rt.tutorialWeapon = 'warrior_greatsword';
      p.unlockedSkillTier = 4;
    }
    rt.chests.push({
      id: rt.nextUid++,
      x: 400,
      y: 245,
      size: 40,
      opened: false,
      openAnim: 0,
      lootSpawned: false,
      rewardKind: 'treasure',
      rarity: 'epic',
      coinsTotal: 25,
    });
  } else if (step === 6) {
    rt.isOnlineCampaign = true;
    if (p.weapon === 'none') {
      p.learnedSkills.warrior_greatsword = [1, 2, 3, 4];
      equipWeapon(rt, p, 'warrior_greatsword');
      rt.tutorialWeapon = 'warrior_greatsword';
      p.unlockedSkillTier = 4;
    }
    p.hasKnife = true;
    rt.isBossLevel = true;
    rt.bossType = 'mecha';
    rt.boss = {
      ...createEmptyBoss(),
      variantId: 'mecha_bastion',
      x: Math.round(rt.arenaWidth / 2 - 58),
      y: 120,
      targetX: Math.round(rt.arenaWidth / 2 - 58),
      originalY: 120,
      size: 116,
      health: 14,
      maxHealth: 14,
      state: 'attacking',
      stateTimer: 2.8,
      attackPattern: 'tutorial_volley',
      attackLabel: 'GUARDED · DODGE ATTACKS OR CHIP',
      maxWeakenedHits: 99,
      attacksNeeded: 1,
    };
    rt.tutorialFireTimer = 0.7;
  } else if (step === 7) {
    rt.isOnlineCampaign = true;
    p.potions = Math.max(2, p.potions);
    if (p.weapon === 'none') {
      p.learnedSkills.warrior_greatsword = [1, 2, 3, 4];
      equipWeapon(rt, p, 'warrior_greatsword');
      rt.tutorialWeapon = 'warrior_greatsword';
      p.unlockedSkillTier = 4;
    }
    p.hasKnife = true;
    spawnTrainingDummy(rt, 270, 185);
    spawnTrainingDummy(rt, 510, 185);
  }

  soundEngine.playParry();

  const titles: Record<number, string> = {
    1: 'DRILL 1/7 · MOVE AROUND THE ARENA',
    2: 'DRILL 2/7 · DASH [SPACE] & DODGE BULLETS',
    3: 'DRILL 3/7 · PICK UP BLADE ORB TO ATTACK!',
    4: 'DRILL 4/7 · CAST SKILLS [E / Q / R / F]',
    5: 'DRILL 5/7 · CHESTS [E], LOOT BAG [I] & SOULS',
    6: 'DRILL 6/7 · BOSS WEAKENED WINDOW (2X DMG!)',
    7: 'DRILL 7/7 · TRAINING COMPLETE · FREE SANDBOX!',
  };
  showPhaseAnnounce(rt, titles[step] || 'TRAINING DRILL', '#fbbf24', 2.6);
}

export function advanceTutorialStep(rt: GameRuntime) {
  if (!rt.isTutorial) return;
  const next = rt.tutorialStep < 7 ? rt.tutorialStep + 1 : 1;
  if (next === 1) {
    rt.kills = 0;
  }
  setTutorialStep(rt, next);
}

function swapRemove<T>(arr: T[], idx: number): void {
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
}

function pushBossProj(rt: GameRuntime, proj: BossProjectile) {
  const cap =
    rt.difficulty === 'cataclysm' ? 280 : rt.difficulty === 'hard' ? 210 : MAX_BOSS_PROJECTILES;
  if (rt.bossProjectiles.length >= cap) {
    swapRemove(rt.bossProjectiles, 0);
  }
  rt.bossProjectiles.push(proj);
}

function addParticle(rt: GameRuntime, p: Particle) {
  if (rt.dustParticles.length >= MAX_PARTICLES) return;
  rt.dustParticles.push(p);
}

function addFloatingText(rt: GameRuntime, x: number, y: number, text: string, color: string, scale = 1) {
  if (rt.floatingTexts.length >= MAX_FLOATING_TEXTS) swapRemove(rt.floatingTexts, 0);
  rt.floatingTexts.push({
    x,
    y,
    dy: -48,
    text,
    color,
    alpha: 1,
    lifetime: 0.85,
    scale,
  });
}

function resolveFxColor(rt: GameRuntime, effectId: SkillEffectId | null | undefined, fallback: string): string {
  if (!effectId) return fallback;
  return getSkillEffectPalette(effectId, rt.elapsedSeconds * 1000)?.primary || fallback;
}

function getOwnerSkillEffect(rt: GameRuntime, ownerId: PlayerId): SkillEffectId | null {
  const pl = rt.players.find((p) => p.id === ownerId);
  return pl?.skillEffectId || rt.playerSkillEffects?.[ownerId] || null;
}

function pushZodiacStamp(
  rt: GameRuntime,
  x: number,
  y: number,
  radius: number,
  color: string,
  lifetime: number,
  effectId: SkillEffectId,
  dedupeDistSq = 0
) {
  let stampCount = 0;
  let oldestStampIdx = -1;
  for (let i = 0; i < rt.deathEffects.length; i++) {
    const d = rt.deathEffects[i];
    if (d.type !== 'zodiac_stamp') continue;
    stampCount++;
    if (oldestStampIdx === -1) oldestStampIdx = i;
    if (
      dedupeDistSq > 0 &&
      d.effectId === effectId &&
      d.lifetime > (d.maxLifetime || 0.45) * 0.55
    ) {
      const dx = d.x - x;
      const dy = d.y - y;
      if (dx * dx + dy * dy <= dedupeDistSq) {
        d.lifetime = Math.max(d.lifetime, lifetime);
        d.alpha = 1;
        if (radius > (d.radius || 0)) d.radius = radius;
        return;
      }
    }
  }
  if (stampCount >= MAX_ZODIAC_STAMPS && oldestStampIdx !== -1) {
    rt.deathEffects.splice(oldestStampIdx, 1);
  }
  if (rt.deathEffects.length >= MAX_DEATH_EFFECTS) {
    rt.deathEffects.shift();
  }
  rt.deathEffects.push({
    type: 'zodiac_stamp',
    x,
    y,
    radius,
    alpha: 1,
    color,
    lifetime,
    maxLifetime: lifetime,
    effectId,
  });
}

function trimFxArrays(rt: GameRuntime) {
  if (rt.dustParticles.length > MAX_PARTICLES) rt.dustParticles.splice(0, rt.dustParticles.length - MAX_PARTICLES);
  if (rt.slashArcs.length > MAX_SLASH_ARCS) rt.slashArcs.splice(0, rt.slashArcs.length - MAX_SLASH_ARCS);
  if (rt.energyWaves.length > MAX_ENERGY_WAVES) rt.energyWaves.splice(0, rt.energyWaves.length - MAX_ENERGY_WAVES);
  if (rt.deathEffects.length > MAX_DEATH_EFFECTS) rt.deathEffects.splice(0, rt.deathEffects.length - MAX_DEATH_EFFECTS);
  if (rt.comicSlashes.length > MAX_COMIC_SLASHES) rt.comicSlashes.splice(0, rt.comicSlashes.length - MAX_COMIC_SLASHES);
  if (rt.voidRifts.length > MAX_VOID_RIFTS) rt.voidRifts.splice(0, rt.voidRifts.length - MAX_VOID_RIFTS);
  if (rt.hollowBeams.length > 24) rt.hollowBeams.splice(0, rt.hollowBeams.length - 24);
  if (rt.playerProjectiles.length > MAX_PLAYER_PROJECTILES) {
    rt.playerProjectiles.splice(0, rt.playerProjectiles.length - MAX_PLAYER_PROJECTILES);
  }
  if (rt.bossProjectiles.length > MAX_BOSS_PROJECTILES_HARD) {
    rt.bossProjectiles.splice(0, rt.bossProjectiles.length - MAX_BOSS_PROJECTILES_HARD);
  }
  if (rt.skillZones.length > MAX_SKILL_ZONES) rt.skillZones.splice(0, rt.skillZones.length - MAX_SKILL_ZONES);
  if (rt.voidDecoys.length > MAX_VOID_DECOYS) rt.voidDecoys.splice(0, rt.voidDecoys.length - MAX_VOID_DECOYS);
  if (rt.floatingTexts.length > MAX_FLOATING_TEXTS) rt.floatingTexts.splice(0, rt.floatingTexts.length - MAX_FLOATING_TEXTS);
  if (rt.telegraphLines.length > MAX_TELEGRAPH_LINES) {
    rt.telegraphLines.splice(0, rt.telegraphLines.length - MAX_TELEGRAPH_LINES);
  }
  if (rt.oniCursedZones.length > MAX_ONI_CURSED_ZONES) {
    rt.oniCursedZones.splice(0, rt.oniCursedZones.length - MAX_ONI_CURSED_ZONES);
  }
  if (rt.coinBursts.length > MAX_COIN_BURSTS) {
    rt.coinBursts.splice(0, rt.coinBursts.length - MAX_COIN_BURSTS);
  }
  for (let i = 0; i < rt.players.length; i++) {
    const p = rt.players[i];
    if (p.dashTrail.length > MAX_DASH_TRAIL) {
      p.dashTrail.splice(0, p.dashTrail.length - MAX_DASH_TRAIL);
    }
    if (p.grazedIds.size > MAX_GRAZED_IDS) {
      p.grazedIds.clear();
    }
  }
}

function addSlashArc(
  rt: GameRuntime,
  x: number,
  y: number,
  angle: number,
  color: string,
  radius = 44,
  effectId?: SkillEffectId | null
) {
  if (rt.slashArcs.length >= MAX_SLASH_ARCS) swapRemove(rt.slashArcs, 0);
  const resolvedEffect = effectId || null;
  rt.slashArcs.push({
    x,
    y,
    angle,
    radius: Math.max(8, radius),
    color: resolvedEffect ? resolveFxColor(rt, resolvedEffect, color) : color,
    alpha: 1,
    lifetime: 0.24,
    timer: 0,
    effectId: resolvedEffect,
  });
}

function showPhaseAnnounce(rt: GameRuntime, text: string, color: string, duration = 2.2) {
  rt.phaseAnnounce = { text, color };
  rt.phaseAnnounceTimer = duration;
}

function hasBoon(rt: GameRuntime, boon: BoonId): boolean {
  return rt.activeBoons.includes(boon);
}

export function getBoonChoices(rt: GameRuntime): BoonDef[] {
  const available = BOONS_CATALOG.filter((b) => !rt.activeBoons.includes(b.id));
  const pool = available.length >= 3 ? available : BOONS_CATALOG;
  return [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
}

export function applyBoon(rt: GameRuntime, boonId: BoonId) {
  if (!rt.activeBoons.includes(boonId)) {
    rt.activeBoons.push(boonId);
  }
  soundEngine.playBoonSelect();

  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    if (!usesWeaponSystem(rt) && p.unlockedSkillTier < 4) {
      p.unlockedSkillTier++;
    }
    if (boonId === 'phantom_step') {
      p.dashCooldown *= 0.72;
      p.abilityCooldown *= 0.72;
      p.skillMaxCooldowns = [
        p.skillMaxCooldowns[0] * 0.78,
        p.skillMaxCooldowns[1] * 0.78,
        p.skillMaxCooldowns[2] * 0.78,
        p.skillMaxCooldowns[3] * 0.78,
      ];
    } else if (boonId === 'vampiric_edge') {
      p.hp = Math.min(p.maxHp, p.hp + 25);
    } else if (boonId === 'twin_spark') {
      p.speed *= 1.18;
    } else if (boonId === 'aegis_core') {
      p.hasShield = true;
    }
  });
}

function getEnemyScaleMult(rt: GameRuntime): number {
  const loopMult = 1 + Math.max(0, rt.loopLevel - 1) * 0.45;
  if (!rt.isOnlineCampaign) return loopMult;
  const activeCount = Math.max(1, rt.players.filter((p) => p.state !== 'spectator').length);
  return (1 + Math.max(0, activeCount - 1) * 0.5) * loopMult;
}

function getBossHpMult(rt: GameRuntime): number {
  const loopMult = 1 + Math.max(0, rt.loopLevel - 1) * 0.85;
  const partyMult = rt.numPlayers <= 1 ? 1 : rt.numPlayers === 2 ? 2.25 : 1 + (rt.numPlayers - 1) * 0.92;
  return partyMult * loopMult;
}

function getCampaignDungeonStage(bossesDefeatedCount: number): StageKey {
  if (bossesDefeatedCount === 0) return 'ironDungeon';
  if (bossesDefeatedCount === 1) return 'voidDungeon';
  return 'oniDungeon';
}

function getNextCampaignBossStage(bossesDefeatedCount: number): {
  stage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss';
  label: string;
} {
  if (bossesDefeatedCount === 0) return { stage: 'mechaBoss', label: 'IRON DESTROYER' };
  if (bossesDefeatedCount === 1) return { stage: 'voidBoss', label: 'VOID PHANTOM' };
  if (bossesDefeatedCount === 2) return { stage: 'oniBoss', label: 'YAMATA-ONI' };
  return { stage: 'eclipseBoss', label: 'ECLIPSE SOVEREIGNS' };
}

function pickRandomWeaponId(rt: GameRuntime, avoidHeld = true): WeaponClassId {
  const held = new Set(rt.players.map((p) => p.weapon).filter((w): w is WeaponClassId => w !== 'none'));
  const dropped = new Set(rt.weaponDrops.map((d) => d.weaponId));
  let candidates = WEAPONS_CATALOG.map((w) => w.id).filter((id) =>
    avoidHeld ? !held.has(id) && !dropped.has(id) : true
  );
  if (candidates.length === 0) {
    candidates = WEAPONS_CATALOG.map((w) => w.id).filter((id) => !dropped.has(id));
  }
  if (candidates.length === 0) {
    candidates = WEAPONS_CATALOG.map((w) => w.id);
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getLearnedSlots(p: Player, weaponId: WeaponClassId): number[] {
  const existing = p.learnedSkills?.[weaponId];
  if (Array.isArray(existing) && existing.length > 0) {
    return existing.includes(1) ? existing : [1, ...existing];
  }
  return [1];
}

export function hasLearnedSlot(p: Player, weaponId: WeaponClassId, slot: number): boolean {
  if (slot === 1) return true;
  return getLearnedSlots(p, weaponId).includes(slot);
}

export function getSkillLevel(p: Player, weaponId: WeaponClassId, slot: number): number {
  const arr = p.skillLevels?.[weaponId];
  if (Array.isArray(arr) && typeof arr[slot - 1] === 'number' && arr[slot - 1] >= 1) {
    return Math.min(5, Math.max(1, arr[slot - 1]));
  }
  return hasLearnedSlot(p, weaponId, slot) ? 1 : 0;
}

const WEAPON_DAMAGE_BUFF_MULT = 1.25;
const weaponDamageCarry = new WeakMap<Player, number>();

function resolveWeaponDamageInt(
  p: Player | undefined,
  exactDmg: number,
  isWeaponEquipped = true
): number {
  if (!p || !isWeaponEquipped) return Math.max(1, Math.round(exactDmg));
  const prev = weaponDamageCarry.get(p) ?? 0.5;
  const total = prev + Math.max(0, exactDmg);
  const whole = Math.floor(total + 1e-6);
  const rem = Math.max(0, total - whole);
  weaponDamageCarry.set(p, rem > 0.999 ? 0 : rem);
  return Math.max(1, whole);
}

export function getSkillDamageMultiplier(p: Player, weaponId: WeaponClassId | undefined, slot: 1 | 2 | 3 | 4): number {
  if (!weaponId) return 1;
  const lv = Math.max(1, getSkillLevel(p, weaponId, slot));
  return WEAPON_DAMAGE_BUFF_MULT * (1 + (lv - 1) * 0.35);
}

function ensureSkillLevelEntry(p: Player, weaponId: WeaponClassId): [number, number, number, number] {
  if (!p.skillLevels) p.skillLevels = {};
  if (!Array.isArray(p.skillLevels[weaponId])) {
    p.skillLevels[weaponId] = [1, 1, 1, 1];
  }
  return p.skillLevels[weaponId]!;
}

function unlockSkillSlot(p: Player, weaponId: WeaponClassId, slot: 2 | 3 | 4): boolean {
  const current = getLearnedSlots(p, weaponId);
  if (current.includes(slot)) return false;
  p.learnedSkills[weaponId] = [...current, slot].sort((a, b) => a - b);
  const levels = ensureSkillLevelEntry(p, weaponId);
  levels[slot - 1] = Math.max(1, levels[slot - 1] || 1);
  return true;
}

function upgradeSkillSlot(p: Player, weaponId: WeaponClassId, slot: 2 | 3 | 4): number | null {
  if (!hasLearnedSlot(p, weaponId, slot)) return null;
  const levels = ensureSkillLevelEntry(p, weaponId);
  const cur = Math.max(1, levels[slot - 1] || 1);
  if (cur >= 5) return null;
  const next = cur + 1;
  levels[slot - 1] = next;
  return next;
}

function pickSpecificScrollTarget(
  rt: GameRuntime,
  excludeKeys?: Set<string>
): { targetWeapon: WeaponClassId; skillSlot: 2 | 3 | 4 } {
  const allWeapons = WEAPONS_CATALOG.map((w) => w.id);
  const slots: (2 | 3 | 4)[] = [2, 3, 4];
  const activeParty = rt.players.filter((p) => p.state !== 'spectator');

  // Collect slots needed by alive teammates for their equipped weapons first
  const heldCandidates: { targetWeapon: WeaponClassId; skillSlot: 2 | 3 | 4 }[] = [];
  for (const pl of activeParty) {
    if (pl.weapon === 'none') continue;
    const w = pl.weapon as WeaponClassId;
    for (const sl of slots) {
      const key = `${w}:${sl}`;
      const inBag = pl.scrollBag.some((sb) => sb.targetWeapon === w && sb.skillSlot === sl);
      if (!hasLearnedSlot(pl, w, sl) && !inBag && (!excludeKeys || !excludeKeys.has(key))) {
        heldCandidates.push({ targetWeapon: w, skillSlot: sl });
      }
    }
  }
  if (heldCandidates.length > 0 && Math.random() < 0.72) {
    return heldCandidates[Math.floor(Math.random() * heldCandidates.length)];
  }

  // Otherwise pick any unlearned weapon+slot combo
  const allCandidates: { targetWeapon: WeaponClassId; skillSlot: 2 | 3 | 4 }[] = [];
  for (const w of allWeapons) {
    for (const sl of slots) {
      const key = `${w}:${sl}`;
      if (!excludeKeys || !excludeKeys.has(key)) {
        allCandidates.push({ targetWeapon: w, skillSlot: sl });
      }
    }
  }
  const pool =
    allCandidates.length > 0
      ? allCandidates
      : [{ targetWeapon: allWeapons[0], skillSlot: 2 as const }];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function equipWeapon(
  rt: GameRuntime,
  p: Player,
  weaponId: WeaponClassId,
  dropPos?: { x: number; y: number }
) {
  const wDef = WEAPONS_CATALOG.find((w) => w.id === weaponId);
  if (!wDef) return;

  if (!p.weaponCooldowns) p.weaponCooldowns = {};

  // Strictly 1 weapon at a time: save active cooldowns & drop previously equipped weapon back onto floor
  if (p.weapon !== 'none' && p.weapon !== weaponId) {
    const oldId = p.weapon;
    p.weaponCooldowns[oldId] = [
      p.skillCooldowns[0] || 0,
      p.skillCooldowns[1] || 0,
      p.skillCooldowns[2] || 0,
      p.skillCooldowns[3] || 0,
    ];
    let dropX = dropPos ? dropPos.x : p.x + p.size / 2;
    let dropY = dropPos ? dropPos.y : p.y + p.size / 2;
    const overlapChest = rt.chests.find((ch) => Math.hypot(ch.x - dropX, ch.y - dropY) < 30);
    if (overlapChest) {
      dropX = Math.max(70, Math.min(rt.arenaWidth - 70, overlapChest.x + (dropX >= overlapChest.x ? 42 : -42)));
      dropY = Math.max(80, Math.min(rt.arenaHeight - 80, overlapChest.y + 32));
    }
    rt.weaponDrops.push({
      id: rt.nextUid++,
      weaponId: oldId,
      x: dropX,
      y: dropY,
      size: 28,
      bob: 0,
      swapLockTimer: 0.85,
    });
  }

  p.weapon = weaponId;
  const learned = getLearnedSlots(p, weaponId);
  p.learnedSkills[weaponId] = learned;
  p.unlockedSkillTier = learned.length;

  p.speed = 5.2 * wDef.speedMult * (hasBoon(rt, 'twin_spark') ? 1.18 : 1.0);
  p.dashCooldown = wDef.dashCooldown * (hasBoon(rt, 'phantom_step') ? 0.72 : 1.0);
  const cdFactor = hasBoon(rt, 'phantom_step') ? 0.78 : 1.0;
  p.skillMaxCooldowns = [
    wDef.skills[0].cooldown * cdFactor,
    wDef.skills[1].cooldown * cdFactor,
    wDef.skills[2].cooldown * cdFactor,
    wDef.skills[3].cooldown * cdFactor,
  ];
  p.abilityCooldown = p.skillMaxCooldowns[0];

  // Restore saved cooldowns for this weapon instead of resetting to 0 (prevents unequip/re-equip CD exploit)
  const savedCds = p.weaponCooldowns[weaponId];
  p.skillCooldowns = savedCds
    ? [
        Math.max(0, Math.min(p.skillMaxCooldowns[0], savedCds[0] || 0)),
        Math.max(0, Math.min(p.skillMaxCooldowns[1], savedCds[1] || 0)),
        Math.max(0, Math.min(p.skillMaxCooldowns[2], savedCds[2] || 0)),
        Math.max(0, Math.min(p.skillMaxCooldowns[3], savedCds[3] || 0)),
      ]
    : [0, 0, 0, 0];
  p.weaponCooldowns[weaponId] = [...p.skillCooldowns] as [number, number, number, number];
  p.abilityCooldownTimer = p.skillCooldowns[0];
  p.abilityReady = p.skillCooldowns[0] <= 0;

  // Preserve proportional HP across weapon bonusHp swaps (prevents drop + pickup healing exploit)
  const prevMaxHp = Math.max(1, p.maxHp);
  const targetMaxHp = rt.diffSettings.baseMaxHp + (p.bonusMaxHp || 0) + wDef.bonusHp;
  if (targetMaxHp !== prevMaxHp) {
    const ratio = Math.max(0, Math.min(1, p.hp / prevMaxHp));
    p.maxHp = targetMaxHp;
    p.hp = p.state === 'alive' ? Math.max(1, Math.min(targetMaxHp, Math.round(ratio * targetMaxHp))) : 0;
  }

  // Only grant passive tank shield if its recharge timer has finished (prevents shield reset exploit)
  if (weaponId === 'tank_shield') {
    const ready = p.tankShieldReady !== false && p.shieldRegenTimer <= 0;
    p.hasShield = ready || hasBoon(rt, 'aegis_core');
    if (!ready && p.shieldRegenTimer <= 0) {
      p.shieldRegenTimer = 26;
    }
  } else {
    p.hasShield = hasBoon(rt, 'aegis_core');
  }

  soundEngine.playBoonSelect();
  rt.energyWaves.push({
    x: p.x + p.size / 2,
    y: p.y + p.size / 2,
    radius: 10,
    maxRadius: 96,
    alpha: 0.85,
    speed: 320,
    color: wDef.accent,
  });
  addFloatingText(
    rt,
    p.x + p.size / 2,
    p.y - 18,
    learned.length > 1
      ? `${wDef.shortTag} EQUIPPED · LEARNED (${learned.length}/4)!`
      : `${wDef.shortTag} EQUIPPED · BASE SKILL [E] (1/4)`,
    wDef.accent,
    1.15
  );
}

export function dropEquippedWeapon(rt: GameRuntime, p: Player) {
  if (p.state !== 'alive' || p.weapon === 'none') return;
  const oldId = p.weapon;
  const wDef = WEAPONS_CATALOG.find((w) => w.id === oldId);

  // Persist active cooldowns before unequipping so re-equipping keeps remaining timers
  if (!p.weaponCooldowns) p.weaponCooldowns = {};
  p.weaponCooldowns[oldId] = [
    p.skillCooldowns[0] || 0,
    p.skillCooldowns[1] || 0,
    p.skillCooldowns[2] || 0,
    p.skillCooldowns[3] || 0,
  ];

  let dropX = Math.max(60, Math.min(rt.arenaWidth - 60, p.x + p.size / 2 + Math.cos(p.facingAngle) * 28));
  let dropY = Math.max(70, Math.min(rt.arenaHeight - 70, p.y + p.size / 2 + Math.sin(p.facingAngle) * 28));
  const overlapChest = rt.chests.find((ch) => Math.hypot(ch.x - dropX, ch.y - dropY) < 30);
  if (overlapChest) {
    dropX = Math.max(70, Math.min(rt.arenaWidth - 70, overlapChest.x + (dropX >= overlapChest.x ? 42 : -42)));
    dropY = Math.max(80, Math.min(rt.arenaHeight - 80, overlapChest.y + 32));
  }
  rt.weaponDrops.push({
    id: rt.nextUid++,
    weaponId: oldId,
    x: dropX,
    y: dropY,
    size: 28,
    bob: 0,
    swapLockTimer: 0.95,
  });
  p.weapon = 'none';
  p.unlockedSkillTier = 1;
  p.abilityReady = false;
  p.abilityCooldownTimer = 0;
  p.skillCooldowns = [0, 0, 0, 0];
  p.hasShield = false;
  // Do NOT wipe p.shieldRegenTimer or p.tankShieldReady so broken shields cannot reset on drop
  p.frontShieldTimer = 0;
  p.fortifyTimer = 0;
  p.speed = 5.2 * (hasBoon(rt, 'twin_spark') ? 1.18 : 1.0);
  p.dashCooldown = 8.8 * (hasBoon(rt, 'phantom_step') ? 0.72 : 1.0);
  const prevMaxHp = Math.max(1, p.maxHp);
  const baseMax = rt.diffSettings.baseMaxHp + (p.bonusMaxHp || 0);
  const ratio = Math.max(0, Math.min(1, p.hp / prevMaxHp));
  p.maxHp = baseMax;
  p.hp = p.state === 'alive' ? Math.max(1, Math.min(baseMax, Math.round(ratio * baseMax))) : 0;
  soundEngine.playUiClick();
  addFloatingText(rt, p.x + p.size / 2, p.y - 16, `DROPPED ${wDef?.shortTag || 'WEAPON'}`, '#94a3b8', 1.05);
}

export function getUsedInventorySlots(p: Player): number {
  return (p.lootBag?.length || 0) + (p.scrollBag?.length || 0);
}

function canAddLootToBag(p: Player, item: LootItem): boolean {
  if (p.lootBag.some((x) => x.templateId === item.templateId && x.soulValue === item.soulValue)) {
    return true;
  }
  return getUsedInventorySlots(p) < MAX_INVENTORY_SLOTS;
}

function addLootToBag(p: Player, item: LootItem): boolean {
  const qty = Math.max(1, item.quantity || 1);
  const existing = p.lootBag.find((x) => x.templateId === item.templateId && x.soulValue === item.soulValue);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + qty;
    return true;
  }
  if (getUsedInventorySlots(p) >= MAX_INVENTORY_SLOTS) return false;
  p.lootBag.push({ ...item, quantity: qty });
  return true;
}

function canAddScrollToBag(p: Player, targetWeapon: WeaponClassId, skillSlot: 2 | 3 | 4): boolean {
  if (p.scrollBag.some((s) => s.targetWeapon === targetWeapon && s.skillSlot === skillSlot)) {
    return true;
  }
  return getUsedInventorySlots(p) < MAX_INVENTORY_SLOTS;
}

function addScrollToBag(rt: GameRuntime, p: Player, targetWeapon: WeaponClassId, skillSlot: 2 | 3 | 4): boolean {
  const existing = p.scrollBag.find((s) => s.targetWeapon === targetWeapon && s.skillSlot === skillSlot);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
    return true;
  }
  if (getUsedInventorySlots(p) >= MAX_INVENTORY_SLOTS) return false;
  p.scrollBag.push({ id: rt.nextUid++, targetWeapon, skillSlot, quantity: 1 });
  return true;
}

export function useBagScroll(rt: GameRuntime, p: Player, scrollId: number): boolean {
  if (p.state !== 'alive') return false;
  const idx = p.scrollBag.findIndex((s) => s.id === scrollId);
  if (idx === -1) return false;
  const item = p.scrollBag[idx];
  const wDef = WEAPONS_CATALOG.find((w) => w.id === item.targetWeapon);
  const sk = wDef?.skills[item.skillSlot - 1];
  const newlyUnlocked = unlockSkillSlot(p, item.targetWeapon, item.skillSlot);
  let upgradedLevel: number | null = null;
  if (!newlyUnlocked) {
    upgradedLevel = upgradeSkillSlot(p, item.targetWeapon, item.skillSlot);
    if (upgradedLevel === null) {
      addFloatingText(
        rt,
        p.x + p.size / 2,
        p.y - 16,
        `${wDef?.shortTag || 'SKILL'} [${sk?.keyLabel || 'Q'}] ALREADY MAX LV.5!`,
        '#94a3b8',
        1.0
      );
      return false;
    }
  }
  if ((item.quantity || 1) > 1) {
    item.quantity = (item.quantity || 1) - 1;
  } else {
    p.scrollBag.splice(idx, 1);
  }
  if (p.weapon === item.targetWeapon) {
    p.unlockedSkillTier = getLearnedSlots(p, item.targetWeapon).length;
  }
  soundEngine.playBoonSelect();
  rt.energyWaves.push({
    x: p.x + p.size / 2,
    y: p.y + p.size / 2,
    radius: 10,
    maxRadius: 110,
    alpha: 0.9,
    speed: 360,
    color: wDef?.accent || '#c084fc',
  });
  addFloatingText(
    rt,
    p.x + p.size / 2,
    p.y - 18,
    newlyUnlocked
      ? `LEARNED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}]: ${sk?.name.toUpperCase() || 'SKILL'}!`
      : `UPGRADED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}] -> LV.${upgradedLevel ?? 2} (${getScrollUpgradeSummary(item.targetWeapon, item.skillSlot, upgradedLevel ?? 2)})!`,
    wDef?.accent || '#c084fc',
    1.22
  );
  return true;
}

export function dropBagScroll(rt: GameRuntime, p: Player, scrollId: number, dropAll = false): boolean {
  if (p.state !== 'alive') return false;
  const idx = p.scrollBag.findIndex((s) => s.id === scrollId);
  if (idx === -1) return false;
  const item = p.scrollBag[idx];
  const qty = Math.max(1, item.quantity || 1);
  const countToDrop = dropAll ? qty : 1;
  if (dropAll || qty <= 1) {
    p.scrollBag.splice(idx, 1);
  } else {
    item.quantity = qty - 1;
  }
  for (let d = 0; d < countToDrop; d++) {
    const spread = countToDrop > 1 ? (d - (countToDrop - 1) / 2) * 10 : 0;
    const dropX = Math.max(60, Math.min(rt.arenaWidth - 60, p.x + p.size / 2 + Math.cos(p.facingAngle) * 26 + spread));
    const dropY = Math.max(70, Math.min(rt.arenaHeight - 70, p.y + p.size / 2 + Math.sin(p.facingAngle) * 26));
    rt.scrollDrops.push({
      id: rt.nextUid++,
      targetWeapon: item.targetWeapon,
      skillSlot: item.skillSlot,
      x: dropX,
      y: dropY,
      size: 26,
      bob: 0,
      lockTimer: 0.95,
    });
  }
  const wDef = WEAPONS_CATALOG.find((w) => w.id === item.targetWeapon);
  const sk = wDef?.skills[item.skillSlot - 1];
  soundEngine.playUiClick();
  addFloatingText(
    rt,
    p.x + p.size / 2,
    p.y - 16,
    `DROPPED ${countToDrop > 1 ? `${countToDrop}x ` : ''}${wDef?.shortTag || ''} [${sk?.keyLabel || ''}] SCROLL`,
    '#fbbf24',
    1.0
  );
  return true;
}

export function dropBagLoot(rt: GameRuntime, p: Player, lootUid: number, dropAll = false): boolean {
  if (p.state !== 'alive') return false;
  const idx = p.lootBag.findIndex((l) => l.uid === lootUid);
  if (idx === -1) return false;
  const item = p.lootBag[idx];
  const qty = Math.max(1, item.quantity || 1);
  let droppedItem: LootItem;
  if (dropAll || qty <= 1) {
    p.lootBag.splice(idx, 1);
    droppedItem = { ...item, quantity: qty };
  } else {
    item.quantity = qty - 1;
    droppedItem = { ...item, uid: rt.nextUid++, quantity: 1 };
  }
  const dropX = Math.max(60, Math.min(rt.arenaWidth - 60, p.x + p.size / 2 + Math.cos(p.facingAngle) * 28));
  const dropY = Math.max(70, Math.min(rt.arenaHeight - 70, p.y + p.size / 2 + Math.sin(p.facingAngle) * 28));
  rt.lootDrops.push({
    id: rt.nextUid++,
    lootItem: droppedItem,
    x: dropX,
    y: dropY,
    bob: 0,
    lockTimer: 0.95,
  });
  soundEngine.playUiClick();
  addFloatingText(
    rt,
    p.x + p.size / 2,
    p.y - 16,
    `DROPPED ${droppedItem.quantity && droppedItem.quantity > 1 ? `${droppedItem.quantity}x ` : ''}${item.name.toUpperCase()}`,
    LOOT_RARITY_META[item.rarity].color,
    1.0
  );
  return true;
}

export function dropRecallRelic(rt: GameRuntime, p: Player): boolean {
  if (p.id !== 1 || p.state !== 'alive' || (p.recallRelics || 0) <= 0) return false;
  const qs = normalizeRelicQualities(p.recallRelics || 0, p.recallRelicQualities);
  if (qs.length <= 0) return false;
  let minIdx = 0;
  for (let i = 1; i < qs.length; i++) {
    if (qs[i] < qs[minIdx]) minIdx = i;
  }
  const droppedQuality = qs.splice(minIdx, 1)[0];
  p.recallRelicQualities = qs;
  p.recallRelics = qs.length;
  const dropX = Math.max(60, Math.min(rt.arenaWidth - 60, p.x + p.size / 2 + Math.cos(p.facingAngle) * 28));
  const dropY = Math.max(70, Math.min(rt.arenaHeight - 70, p.y + p.size / 2 + Math.sin(p.facingAngle) * 28));
  rt.lootDrops.push({
    id: rt.nextUid++,
    recallRelic: true,
    relicQuality: droppedQuality,
    x: dropX,
    y: dropY,
    bob: 0,
    lockTimer: 0.95,
  });
  soundEngine.playUiClick();
  const yieldPct = Math.round(computeRecallYieldMultiplier(droppedQuality) * 100);
  addFloatingText(
    rt,
    p.x + p.size / 2,
    p.y - 16,
    droppedQuality < RECALL_SHARDS_REQUIRED ? `DROPPED UNSTABLE RELIC (${yieldPct}%)` : 'DROPPED RECALL RELIC',
    droppedQuality < RECALL_SHARDS_REQUIRED ? '#f59e0b' : '#22d3ee',
    1.0
  );
  return true;
}

function activateChestOpen(rt: GameRuntime, ch: ChestDrop, opener?: Player): void {
  if (ch.lootSpawned) return;
  ch.opened = true;
  ch.openAnim = 1;
  ch.lootSpawned = true;
  soundEngine.playBoonSelect();
  const rarityCol =
    ch.rarity === 'mythical'
      ? '#f43f5e'
      : ch.rarity === 'legendary'
      ? '#fbbf24'
      : ch.rarity === 'epic'
      ? '#a855f7'
      : '#94a3b8';
  rt.energyWaves.push({ x: ch.x, y: ch.y - 4, radius: 10, maxRadius: 175, alpha: 0.95, speed: 360, color: rarityCol });
  for (let k = 0; k < 18; k++) {
    const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 0.9;
    const sp = 95 + Math.random() * 190;
    addParticle(rt, {
      x: ch.x + (Math.random() - 0.5) * 14,
      y: ch.y - 8,
      dx: Math.cos(a) * sp,
      dy: Math.sin(a) * sp - 35,
      alpha: 1,
      size: 3 + Math.random() * 2.5,
      color: k % 3 === 0 ? '#ffffff' : k % 2 === 0 ? rarityCol : '#fbbf24',
    });
  }

  const activeParty = rt.players.filter((pl) => pl.state !== 'spectator');
  const perPlayer = Math.max(4, Math.round((ch.coinsTotal || 14) / Math.max(1, activeParty.length)));
  activeParty.forEach((pl) => {
    pl.coins += perPlayer;
    ensurePlayerStats(pl).coinsCollected += perPlayer;
  });
  if (opener) {
    ensurePlayerStats(opener).chestsOpened += 1;
  } else if (activeParty[0]) {
    ensurePlayerStats(activeParty[0]).chestsOpened += 1;
  }
  if (rt.mode === 'pvp') {
    addPvpPoints(rt, 180);
  }
  rt.coinBursts.push({
    id: rt.nextUid++,
    x: ch.x,
    y: ch.y - 12,
    amount: perPlayer,
    ttl: 0.85,
  });

  populateChestEntries(rt, ch);
  const rarityLabel = ch.rarity.toUpperCase();
  addFloatingText(
    rt,
    ch.x,
    ch.y - 28,
    `${rarityLabel} CHEST OPENED! +${perPlayer}g`,
    rarityCol,
    1.25
  );
}

export function openChestById(rt: GameRuntime, p: Player, chestId: number): boolean {
  if (p.state !== 'alive') return false;
  const ch = rt.chests.find((c) => c.id === chestId);
  if (!ch) return false;
  if (Math.hypot(p.x + p.size / 2 - ch.x, p.y + p.size / 2 - ch.y) > 108) return false;
  if (!ch.opened || !ch.lootSpawned) {
    activateChestOpen(rt, ch, p);
  } else {
    populateChestEntries(rt, ch);
  }
  return true;
}

export function claimChestEntry(
  rt: GameRuntime,
  p: Player,
  chestId: number,
  entryId: number,
  swapDropLootUid?: number
): { ok: boolean; reason?: 'not_found' | 'not_owner' | 'already_claimed' | 'bag_full' | 'scroll_bag_full' | 'flasks_full' } {
  if (p.state !== 'alive') return { ok: false, reason: 'not_found' };
  const ch = rt.chests.find((c) => c.id === chestId);
  if (!ch) return { ok: false, reason: 'not_found' };
  if (!ch.opened) {
    ch.opened = true;
    ch.openAnim = 1;
    ch.lootSpawned = true;
  }
  const entry = ch.entries?.find((e) => e.id === entryId);
  if (!entry) return { ok: false, reason: 'not_found' };
  if (entry.ownerId !== p.id) return { ok: false, reason: 'not_owner' };
  if (entry.claimed) return { ok: false, reason: 'already_claimed' };

  if (entry.kind === 'loot' && entry.lootItem) {
    if (isLootBlockedByCheats(rt)) {
      addFloatingText(rt, p.x + p.size / 2, p.y - 18, 'CHEATS ACTIVE · NO LOOT!', '#f43f5e', 1.15);
      return { ok: false, reason: 'not_found' };
    }
    if (!canAddLootToBag(p, entry.lootItem)) {
      if (swapDropLootUid === undefined) {
        return { ok: false, reason: 'bag_full' };
      }
      const dropIdx = p.lootBag.findIndex((x) => x.uid === swapDropLootUid);
      if (dropIdx === -1) return { ok: false, reason: 'bag_full' };
      const dropped = p.lootBag.splice(dropIdx, 1)[0];
      rt.lootDrops.push({
        id: rt.nextUid++,
        lootItem: dropped,
        x: Math.max(60, Math.min(rt.arenaWidth - 60, p.x + p.size / 2 + (Math.random() - 0.5) * 32)),
        y: Math.max(70, Math.min(rt.arenaHeight - 70, p.y + p.size / 2 + 24)),
        bob: 0,
        lockTimer: 1.0,
      });
    }
    addLootToBag(p, entry.lootItem);
    entry.claimed = true;
    soundEngine.playPowerup();
    addFloatingText(
      rt,
      p.x + p.size / 2,
      p.y - 18,
      `+${entry.lootItem.name.toUpperCase()} (${entry.lootItem.soulValue}S)`,
      LOOT_RARITY_META[entry.lootItem.rarity].color,
      1.12
    );
    return { ok: true };
  }

  if (entry.kind === 'weapon' && entry.weaponId) {
    entry.claimed = true;
    equipWeapon(rt, p, entry.weaponId);
    return { ok: true };
  }

  if (entry.kind === 'skill_scroll' && entry.targetWeapon && entry.skillSlot) {
    const wDef = WEAPONS_CATALOG.find((w) => w.id === entry.targetWeapon);
    const sk = wDef?.skills[entry.skillSlot - 1];
    if (addScrollToBag(rt, p, entry.targetWeapon, entry.skillSlot)) {
      entry.claimed = true;
      soundEngine.playPowerup();
      addFloatingText(
        rt,
        p.x + p.size / 2,
        p.y - 18,
        `+SCROLL: ${wDef?.shortTag || ''} [${sk?.keyLabel || 'Q'}] -> BAG [I]`,
        wDef?.accent || '#c084fc',
        1.14
      );
      return { ok: true };
    }
    // Bag full: try immediate learn or skill upgrade
    if (unlockSkillSlot(p, entry.targetWeapon, entry.skillSlot)) {
      if (p.weapon === entry.targetWeapon) p.unlockedSkillTier = getLearnedSlots(p, entry.targetWeapon).length;
      entry.claimed = true;
      soundEngine.playBoonSelect();
      addFloatingText(rt, p.x + p.size / 2, p.y - 18, `LEARNED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}]!`, wDef?.accent || '#c084fc', 1.15);
      return { ok: true };
    }
    const lv = upgradeSkillSlot(p, entry.targetWeapon, entry.skillSlot);
    if (lv !== null) {
      entry.claimed = true;
      soundEngine.playBoonSelect();
      addFloatingText(rt, p.x + p.size / 2, p.y - 18, `UPGRADED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}] -> LV.${lv}!`, wDef?.accent || '#c084fc', 1.18);
      return { ok: true };
    }
    return { ok: false, reason: 'scroll_bag_full' };
  }

  if (entry.kind === 'recall_shard') {
    if (p.id !== 1) {
      addFloatingText(rt, p.x + p.size / 2, p.y - 18, 'HOST ONLY RELIC SHARD!', '#f43f5e', 1.1);
      return { ok: false, reason: 'not_owner' };
    }
    p.recallShards = (p.recallShards || 0) + 1;
    entry.claimed = true;
    soundEngine.playPowerup();
    addFloatingText(
      rt,
      p.x + p.size / 2,
      p.y - 20,
      `+1 RELIC SHARD (${p.recallShards}/${RECALL_SHARDS_REQUIRED})!`,
      '#22d3ee',
      1.18
    );
    return { ok: true };
  }

  if (entry.kind === 'recall_relic') {
    if (p.id !== 1) {
      addFloatingText(rt, p.x + p.size / 2, p.y - 18, 'HOST ONLY RECALL RELIC!', '#f43f5e', 1.1);
      return { ok: false, reason: 'not_owner' };
    }
    const qs = normalizeRelicQualities(p.recallRelics || 0, p.recallRelicQualities);
    qs.push(RECALL_SHARDS_REQUIRED);
    p.recallRelicQualities = qs;
    p.recallRelics = qs.length;
    entry.claimed = true;
    soundEngine.playBoonSelect();
    addFloatingText(rt, p.x + p.size / 2, p.y - 20, '+1 RECALL RELIC (EXTRACT VOTE [I])!', '#22d3ee', 1.18);
    return { ok: true };
  }

  if (entry.kind === 'potion') {
    if (p.potions < 2) {
      p.potions++;
      entry.claimed = true;
      soundEngine.playMedkit();
      addFloatingText(rt, p.x + p.size / 2, p.y - 16, `+1 FLASK (${p.potions}/2)`, '#34d399', 1.05);
      return { ok: true };
    }
    if (p.hp < p.maxHp) {
      const prevHp = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 35);
      ensurePlayerStats(p).healingDone += Math.max(0, Math.round(p.hp - prevHp));
      entry.claimed = true;
      soundEngine.playMedkit();
      addFloatingText(rt, p.x + p.size / 2, p.y - 16, '+35 HP FLASK', '#34d399', 1.05);
      return { ok: true };
    }
    return { ok: false, reason: 'flasks_full' };
  }

  return { ok: false, reason: 'not_found' };
}

export function isActiveFightInProgress(rt: GameRuntime): boolean {
  if (rt.isBossLevel) return true;
  if (rt.enemies.length > 0) return true;
  if (rt.isOnlineCampaign) {
    const room = rt.floorGrid[rt.currentRoomKey];
    if (room && (room.kind === 'combat' || room.kind === 'start') && !room.cleared) {
      return true;
    }
  }
  return false;
}

export function craftRecallRelic(rt: GameRuntime, p: Player): boolean {
  if (!rt.isOnlineCampaign || rt.gameOver || rt.victory || (rt.recallChannelTimer || 0) > 0) return false;
  if (p.id !== 1 || p.state !== 'alive') {
    addFloatingText(rt, p.x + p.size / 2, p.y - 18, 'ONLY HOST CAN CRAFT RELIC!', '#f43f5e', 1.1);
    return false;
  }
  const availableShards = Math.floor(p.recallShards || 0);
  if (availableShards < 1) {
    addFloatingText(
      rt,
      p.x + p.size / 2,
      p.y - 18,
      `NEED AT LEAST 1 SHARD (0/${RECALL_SHARDS_REQUIRED})!`,
      '#94a3b8',
      1.1
    );
    return false;
  }
  const usedShards = Math.min(RECALL_SHARDS_REQUIRED, availableShards);
  const isUnstable = usedShards < RECALL_SHARDS_REQUIRED;
  const yieldPct = Math.round(computeRecallYieldMultiplier(usedShards) * 100);
  p.recallShards = Math.max(0, availableShards - usedShards);
  const qs = normalizeRelicQualities(p.recallRelics || 0, p.recallRelicQualities);
  qs.push(usedShards);
  p.recallRelicQualities = qs;
  p.recallRelics = qs.length;
  rt.recallCraftAnimTimer = 2.6;
  rt.recallCraftInitiatorName = p.name || 'HOST';
  rt.recallCraftShardsUsed = usedShards;
  soundEngine.playCoopResonance();
  const primaryCol = isUnstable ? '#f59e0b' : '#22d3ee';
  const secondaryCol = isUnstable ? '#fb7185' : '#fde047';
  rt.players.forEach((pl) => {
    if (pl.state === 'spectator') return;
    const pcx = pl.x + pl.size / 2;
    const pcy = pl.y + pl.size / 2;
    rt.energyWaves.push({ x: pcx, y: pcy, radius: 14, maxRadius: 170, alpha: 0.96, speed: 340, color: primaryCol });
    rt.energyWaves.push({ x: pcx, y: pcy, radius: 10, maxRadius: 120, alpha: 0.92, speed: 260, color: secondaryCol });
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      addParticle(rt, {
        x: pcx,
        y: pcy,
        dx: Math.cos(a) * 140,
        dy: Math.sin(a) * 140 - 30,
        alpha: 1,
        size: 3.5,
        color: k % 2 === 0 ? primaryCol : secondaryCol,
      });
    }
  });
  showPhaseAnnounce(
    rt,
    isUnstable
      ? `${(p.name || 'HOST').toUpperCase()} FORGED UNSTABLE RELIC (${usedShards}/${RECALL_SHARDS_REQUIRED} · ${yieldPct}% LOOT & SOULS)!`
      : `${(p.name || 'HOST').toUpperCase()} FORGED A RECALL RELIC!`,
    primaryCol,
    3.0
  );
  return true;
}

export function initiateRecallVote(rt: GameRuntime, p: Player): boolean {
  if (!rt.isOnlineCampaign || rt.gameOver || rt.victory || rt.finalVote?.active || (rt.recallChannelTimer || 0) > 0) {
    return false;
  }
  if (p.id !== 1) {
    addFloatingText(rt, p.x + p.size / 2, p.y - 20, 'ONLY HOST CAN RECALL PARTY!', '#f43f5e', 1.15);
    return false;
  }
  if (isActiveFightInProgress(rt)) {
    soundEngine.playUiClick();
    addFloatingText(rt, p.x + p.size / 2, p.y - 22, 'CANNOT RECALL IN FIGHT!', '#f43f5e', 1.2);
    showPhaseAnnounce(rt, 'CANNOT RECALL DURING ACTIVE FIGHT!', '#f43f5e', 2.2);
    return false;
  }
  const qs = normalizeRelicQualities(p.recallRelics || 0, p.recallRelicQualities);
  if (qs.length <= 0) return false;
  let bestIdx = 0;
  for (let i = 1; i < qs.length; i++) {
    if (qs[i] > qs[bestIdx]) bestIdx = i;
  }
  const consumedQuality = qs.splice(bestIdx, 1)[0];
  p.recallRelicQualities = qs;
  p.recallRelics = qs.length;
  const yieldMult = computeRecallYieldMultiplier(consumedQuality);
  const yieldPct = Math.round(yieldMult * 100);
  rt.pendingRecallQuality = consumedQuality;
  soundEngine.playCoopResonance();
  const activeParty = rt.players.filter((pl) => pl.state !== 'spectator' && !pl.isBot);
  if (activeParty.length <= 1) {
    rt.finalVote = null;
    rt.extractionLootMultiplier = yieldMult;
    rt.recallChannelTimer = 2.4;
    rt.recallChannelMax = 2.4;
    showPhaseAnnounce(
      rt,
      yieldPct < 100
        ? `UNSTABLE RECALL (${yieldPct}% LOOT & SOULS)!`
        : 'RECALLING — RETURNING WITH LOOT!',
      yieldPct < 100 ? '#f59e0b' : '#22d3ee',
      2.6
    );
    return true;
  }
  rt.finalVote = {
    active: true,
    timer: 16,
    votes: { [p.id]: 'end' },
    loopLevel: rt.loopLevel,
    voteKind: 'recall',
    initiatorName: p.name,
    recallYieldPct: yieldPct,
  };
  rt.finalVoteResolveDelay = 0;
  showPhaseAnnounce(
    rt,
    yieldPct < 100
      ? `${(p.name || `P${p.id}`).toUpperCase()} ACTIVATED UNSTABLE RELIC (${yieldPct}% LOOT & SOULS)!`
      : `${(p.name || `P${p.id}`).toUpperCase()} ACTIVATED A RECALL RELIC!`,
    yieldPct < 100 ? '#f59e0b' : '#22d3ee',
    2.8
  );
  return true;
}

export function purchaseShopItemById(rt: GameRuntime, p: Player, itemId: number): boolean {
  if (p.state !== 'alive') return false;
  const item = rt.shopItems.find((s) => s.id === itemId);
  if (!item) return false;
  return purchaseShopItem(rt, p, item);
}

export function usePlayerPotion(rt: GameRuntime, p: Player) {
  if (p.state !== 'alive' || p.potionCooldownTimer > 0) return;
  if (p.potions <= 0) {
    addFloatingText(rt, p.x + p.size / 2, p.y - 14, 'NO FLASKS LEFT!', '#94a3b8', 0.9);
    return;
  }
  if (p.hp >= p.maxHp) {
    addFloatingText(rt, p.x + p.size / 2, p.y - 14, 'HP ALREADY FULL!', '#34d399', 0.9);
    return;
  }
  p.potions--;
  p.potionCooldownTimer = 90;
  const prevHp = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + 45);
  ensurePlayerStats(p).healingDone += Math.max(0, Math.round(p.hp - prevHp));
  soundEngine.playMedkit();
  rt.energyWaves.push({
    x: p.x + p.size / 2,
    y: p.y + p.size / 2,
    radius: 10,
    maxRadius: 95,
    alpha: 0.9,
    speed: 340,
    color: '#34d399',
  });
  addFloatingText(rt, p.x + p.size / 2, p.y - 18, `+45 HP FLASK (${p.potions}/2 · 90s CD)`, '#34d399', 1.15);
}

function spawnSkillScroll(
  rt: GameRuntime,
  x: number,
  y: number,
  targetWeapon?: WeaponClassId,
  skillSlot?: 2 | 3 | 4,
  popOpts?: {
    popFromX: number;
    popFromY: number;
    popDuration?: number;
    popArcHeight?: number;
    lockTimer?: number;
  }
) {
  const sx = Math.max(85, Math.min(rt.arenaWidth - 85, x));
  const sy = Math.max(95, Math.min(rt.arenaHeight - 95, y));
  const picked = targetWeapon && skillSlot
    ? { targetWeapon, skillSlot }
    : pickSpecificScrollTarget(rt);
  const popDuration = popOpts?.popDuration ?? 0;
  rt.scrollDrops.push({
    id: rt.nextUid++,
    targetWeapon: targetWeapon || picked.targetWeapon,
    skillSlot: skillSlot || picked.skillSlot,
    x: sx,
    y: sy,
    size: 26,
    bob: Math.random() * Math.PI * 2,
    lockTimer: popOpts?.lockTimer ?? 0,
    popTimer: popDuration > 0 ? popDuration : undefined,
    popDuration: popDuration > 0 ? popDuration : undefined,
    popFromX: popOpts?.popFromX,
    popFromY: popOpts?.popFromY,
    popArcHeight: popOpts?.popArcHeight,
  });
}

function rollChestRarity(rt: GameRuntime, forcedKind?: 'coins' | 'weapon' | 'treasure'): ChestRarity {
  const r = Math.random();
  const depthBoost = Math.min(0.08, Math.max(0, (rt.floorNumber - 1) * 0.02 + (rt.loopLevel - 1) * 0.04));
  if (forcedKind === 'treasure') {
    if (r < 0.08 + depthBoost * 0.4) return 'mythical';
    if (r < 0.28 + depthBoost) return 'legendary';
    if (r < 0.64 + depthBoost) return 'epic';
    return 'small';
  }
  if (forcedKind === 'weapon') {
    if (r < 0.14 + depthBoost * 0.4) return 'mythical';
    if (r < 0.52 + depthBoost) return 'legendary';
    return 'epic';
  }
  if (r < 0.025 + depthBoost * 0.25) return 'mythical';
  if (r < 0.105 + depthBoost * 0.6) return 'legendary';
  if (r < 0.33 + depthBoost) return 'epic';
  return 'small';
}

function rollLootRarityForChest(chestRarity: ChestRarity, difficulty: DifficultyKey): LootRarity {
  const diffLuck =
    difficulty === 'cataclysm' ? 0.04 : difficulty === 'hard' ? 0.02 : difficulty === 'easy' ? -0.02 : 0;
  // Bias roll slightly upward on harder difficulties so rarer items feel noticeably more rewarding
  const r = Math.max(0, Math.min(0.9999, Math.random() - diffLuck));
  if (chestRarity === 'small') {
    if (r < 0.004) return 'mythical';
    if (r < 0.028) return 'legendary';
    if (r < 0.105) return 'epic';
    if (r < 0.32) return 'rare';
    if (r < 0.68) return 'uncommon';
    return 'common';
  }
  if (chestRarity === 'epic') {
    if (r < 0.016) return 'mythical';
    if (r < 0.09) return 'legendary';
    if (r < 0.36) return 'epic';
    if (r < 0.78) return 'rare';
    return 'uncommon';
  }
  if (chestRarity === 'legendary') {
    if (r < 0.055) return 'mythical';
    if (r < 0.34) return 'legendary';
    if (r < 0.78) return 'epic';
    return 'rare';
  }
  // Mythical Chest: high quantity + significantly higher Mythical/Legendary odds (never guaranteed)
  if (r < 0.13) return 'mythical';
  if (r < 0.48) return 'legendary';
  if (r < 0.84) return 'epic';
  return 'rare';
}

function createLootItemFromTemplate(rt: GameRuntime, rarity: LootRarity): LootItem {
  const pool = LOOT_CATALOG.filter((item) => item.rarity === rarity);
  const picked = pool[Math.floor(Math.random() * pool.length)] || LOOT_CATALOG[0];
  const diffMult = getDifficultyLootMultiplier(rt.difficulty);
  return {
    uid: rt.nextUid++,
    templateId: picked.id,
    name: picked.name,
    rarity: picked.rarity,
    soulValue: Math.max(4, Math.round(picked.soulValue * diffMult)),
    icon: picked.icon,
    desc: picked.desc,
    quantity: 1,
  };
}

function pickScrollForPlayer(p: Player, rt: GameRuntime): { targetWeapon: WeaponClassId; skillSlot: 2 | 3 | 4 } {
  const allWeapons = WEAPONS_CATALOG.map((w) => w.id);
  const slots: (2 | 3 | 4)[] = [2, 3, 4];
  if (p.weapon !== 'none') {
    const w = p.weapon as WeaponClassId;
    const unlearned = slots.filter((sl) => !hasLearnedSlot(p, w, sl));
    if (unlearned.length > 0 && Math.random() < 0.65) {
      return { targetWeapon: w, skillSlot: unlearned[Math.floor(Math.random() * unlearned.length)] };
    }
    const upgradable = slots.filter((sl) => getSkillLevel(p, w, sl) < 5);
    if (upgradable.length > 0 && Math.random() < 0.55) {
      return { targetWeapon: w, skillSlot: upgradable[Math.floor(Math.random() * upgradable.length)] };
    }
  }
  if (Math.random() < 0.5) return pickSpecificScrollTarget(rt);
  return {
    targetWeapon: allWeapons[Math.floor(Math.random() * allWeapons.length)],
    skillSlot: slots[Math.floor(Math.random() * slots.length)],
  };
}

function populateChestEntries(rt: GameRuntime, ch: ChestDrop) {
  if (ch.entries && ch.entries.length > 0) return;
  const activeParty = rt.players.filter((pl) => pl.state !== 'spectator' && !pl.isBot);
  const targetParty = activeParty.length > 0 ? activeParty : rt.players.filter((pl) => pl.state !== 'spectator');
  if (targetParty.length === 0) return;

  if (rt.isTutorial) {
    const tp = targetParty[0];
    ch.entries = [
      {
        id: rt.nextUid++,
        ownerId: tp.id,
        ownerName: tp.name || 'Trainee',
        kind: 'loot',
        claimed: false,
        lootItem: {
          uid: rt.nextUid++,
          templateId: 'tutorial_soul_shard',
          name: 'Astral Soul Shard',
          rarity: 'epic',
          soulValue: 45,
          icon: '✦',
          desc: 'Refined astral relic. Converts into +45 Souls when you finish or extract.',
          quantity: 1,
        },
      },
      {
        id: rt.nextUid++,
        ownerId: tp.id,
        ownerName: tp.name || 'Trainee',
        kind: 'skill_scroll',
        claimed: false,
        targetWeapon: 'warrior_greatsword',
        skillSlot: 2,
      },
    ];
    return;
  }

  const entries: ChestLootEntry[] = [];
  const partyCount = targetParty.length;
  const shuffledParty = [...targetParty].sort(() => Math.random() - 0.5);

  // 1. Single-Chest Weapon Roll: normally 1 weapon max (very rarely 2), given to ONE player only
  const unarmed = shuffledParty.filter((pl) => pl.weapon === 'none');
  const firstWeaponChance =
    ch.rewardKind === 'weapon'
      ? 1.0
      : unarmed.length > 0
      ? 0.72
      : ch.rarity === 'mythical'
      ? 0.58
      : ch.rarity === 'legendary'
      ? 0.42
      : ch.rarity === 'epic'
      ? 0.28
      : 0.18;

  if (Math.random() < firstWeaponChance) {
    const owner1 = unarmed.length > 0 ? unarmed[0] : shuffledParty[0];
    const wid1 =
      ch.rewardKind === 'weapon' && ch.weaponId && owner1.weapon === 'none'
        ? ch.weaponId
        : pickRandomWeaponId(rt, true);
    entries.push({
      id: rt.nextUid++,
      ownerId: owner1.id,
      ownerName: owner1.name || `P${owner1.id}`,
      kind: 'weapon',
      claimed: false,
      weaponId: wid1,
    });

    // Very rare 2nd weapon roll (never duplicated to every player — assigned to 1 player)
    const secondWeaponChance = ch.rarity === 'mythical' ? 0.065 : ch.rarity === 'legendary' ? 0.05 : 0.025;
    if (Math.random() < secondWeaponChance) {
      const otherCandidates = shuffledParty.filter((pl) => pl.id !== owner1.id);
      const owner2 =
        otherCandidates.length > 0
          ? otherCandidates[Math.floor(Math.random() * otherCandidates.length)]
          : owner1;
      entries.push({
        id: rt.nextUid++,
        ownerId: owner2.id,
        ownerName: owner2.name || `P${owner2.id}`,
        kind: 'weapon',
        claimed: false,
        weaponId: pickRandomWeaponId(rt, true),
      });
    }
  }

  // 2. Single-Chest Skill Scroll Roll (20% rarer; does NOT multiply by party count)
  const scrollChance =
    ch.rarity === 'mythical'
      ? 0.7
      : ch.rarity === 'legendary'
      ? 0.54
      : ch.rarity === 'epic'
      ? 0.35
      : ch.rewardKind === 'treasure'
      ? 0.29
      : 0.19;
  if ((ch.bonusScrollWeapon && Math.random() < 0.8) || Math.random() < scrollChance) {
    const sOwner = shuffledParty[Math.floor(Math.random() * shuffledParty.length)];
    const pickedScroll =
      ch.bonusScrollWeapon && Math.random() < 0.55
        ? { targetWeapon: ch.bonusScrollWeapon, skillSlot: (ch.bonusScrollSlot || 2) as 2 | 3 | 4 }
        : pickScrollForPlayer(sOwner, rt);
    entries.push({
      id: rt.nextUid++,
      ownerId: sOwner.id,
      ownerName: sOwner.name || `P${sOwner.id}`,
      kind: 'skill_scroll',
      claimed: false,
      targetWeapon: pickedScroll.targetWeapon,
      skillSlot: pickedScroll.skillSlot,
    });

    // Occasional 2nd scroll in Epic+ chests for another player
    const secondScrollChance =
      ch.rarity === 'mythical' ? 0.36 : ch.rarity === 'legendary' ? 0.22 : ch.rarity === 'epic' ? 0.11 : 0;
    if (Math.random() < secondScrollChance) {
      const sOwner2 = shuffledParty[(shuffledParty.indexOf(sOwner) + 1) % partyCount];
      const picked2 = pickScrollForPlayer(sOwner2, rt);
      entries.push({
        id: rt.nextUid++,
        ownerId: sOwner2.id,
        ownerName: sOwner2.name || `P${sOwner2.id}`,
        kind: 'skill_scroll',
        claimed: false,
        targetWeapon: picked2.targetWeapon,
        skillSlot: picked2.skillSlot,
      });
    }
  }

  // 3. Shared Sellable Loot Pool (suppressed completely when Cheats are active/used)
  if (!isLootBlockedByCheats(rt)) {
    const baseLootPerPlayer =
      ch.rarity === 'mythical'
        ? 10 + Math.floor(Math.random() * 4) // 10-13 per player -> 20-26 in 2P, 30-39 in 3P!
        : ch.rarity === 'legendary'
        ? 6 + Math.floor(Math.random() * 3) // 6-8 per player
        : ch.rarity === 'epic'
        ? 5 + Math.floor(Math.random() * 2) // 5-6 per player
        : 4 + Math.floor(Math.random() * 2); // 4-5 per player

    const totalLootCount = baseLootPerPlayer * partyCount;
    const rolledLoots: LootItem[] = [];
    for (let i = 0; i < totalLootCount; i++) {
      const lr = rollLootRarityForChest(ch.rarity, rt.difficulty);
      rolledLoots.push(createLootItemFromTemplate(rt, lr));
    }

    rolledLoots.sort((a, b) => LOOT_RARITY_META[b.rarity].order - LOOT_RARITY_META[a.rarity].order);
    const assignCounts: Record<number, number> = {};
    for (const pl of shuffledParty) assignCounts[pl.id] = 0;

    let rrIdx = Math.floor(Math.random() * partyCount);
    for (const lootItem of rolledLoots) {
      let chosen: Player | undefined;
      if (lootItem.rarity === 'mythical' || lootItem.rarity === 'legendary') {
        const eligible = shuffledParty.filter((pl) => assignCounts[pl.id] < baseLootPerPlayer);
        if (eligible.length > 0) {
          chosen = eligible[Math.floor(Math.random() * eligible.length)];
        }
      }
      if (!chosen) {
        for (let step = 0; step < partyCount; step++) {
          const cand = shuffledParty[(rrIdx + step) % partyCount];
          if (assignCounts[cand.id] < baseLootPerPlayer) {
            chosen = cand;
            rrIdx = (rrIdx + step + 1) % partyCount;
            break;
          }
        }
      }
      const finalOwner = chosen || shuffledParty[rrIdx % partyCount];
      assignCounts[finalOwner.id] = (assignCounts[finalOwner.id] || 0) + 1;
      entries.push({
        id: rt.nextUid++,
        ownerId: finalOwner.id,
        ownerName: finalOwner.name || `P${finalOwner.id}`,
        kind: 'loot',
        claimed: false,
        lootItem,
      });
    }
  }

  // 4. Recall Relic Shards (rare, strictly Host-only — 10 shards craft 1 Recall Relic)
  const hostPlayer = targetParty.find((pl) => pl.id === 1);
  if (!isLootBlockedByCheats(rt) && hostPlayer) {
    const shardChance =
      ch.rarity === 'mythical'
        ? 0.38
        : ch.rarity === 'legendary'
        ? 0.25
        : ch.rarity === 'epic'
        ? 0.15
        : ch.rewardKind === 'treasure'
        ? 0.14
        : 0.08;
    if (Math.random() < shardChance) {
      entries.push({
        id: rt.nextUid++,
        ownerId: hostPlayer.id,
        ownerName: hostPlayer.name || 'Host',
        kind: 'recall_shard',
        claimed: false,
      });
    }
  }

  // 5. Bonus Crimson Flask(s)
  const flaskCount =
    ch.bonusPotions && ch.bonusPotions > 0
      ? Math.min(partyCount, ch.bonusPotions)
      : Math.random() < (ch.rarity === 'mythical' || ch.rarity === 'legendary' ? 0.55 : 0.32)
      ? 1
      : 0;
  for (let f = 0; f < flaskCount; f++) {
    const fOwner = shuffledParty[(f + Math.floor(Math.random() * partyCount)) % partyCount];
    entries.push({
      id: rt.nextUid++,
      ownerId: fOwner.id,
      ownerName: fOwner.name || `P${fOwner.id}`,
      kind: 'potion',
      claimed: false,
    });
  }

  ch.entries = entries;
}

function spawnRoomChest(
  rt: GameRuntime,
  x: number,
  y: number,
  forcedKind?: 'coins' | 'weapon' | 'treasure'
) {
  const activeCount = Math.max(1, rt.players.filter((p) => p.state !== 'spectator').length);
  const noWeaponHeld = rt.players.some((p) => p.state !== 'spectator' && p.weapon === 'none');
  const rewardKind: 'coins' | 'weapon' | 'treasure' =
    forcedKind || (Math.random() < (noWeaponHeld ? 0.36 : 0.22) ? 'weapon' : 'coins');

  const rarity = rollChestRarity(rt, forcedKind);
  const cx = Math.max(100, Math.min(rt.arenaWidth - 100, x));
  const cy = Math.max(120, Math.min(rt.arenaHeight - 120, y));

  const rarityCoinMult =
    rarity === 'mythical' ? 2.1 : rarity === 'legendary' ? 1.65 : rarity === 'epic' ? 1.3 : 1.0;

  const basePerPlayer = Math.round(
    ((rewardKind === 'treasure' ? 16 : rewardKind === 'coins' ? 10 : 6) +
      Math.floor(Math.random() * 3) * 2 +
      Math.min(10, Math.floor(rt.roomDepth * 1.2)) +
      Math.max(0, rt.loopLevel - 1) * 6) *
      rarityCoinMult
  );

  const scrollRollChance = rewardKind === 'treasure' ? 0.19 : 0.08;
  const scrollPick = Math.random() < scrollRollChance ? pickSpecificScrollTarget(rt) : undefined;
  const weaponId = rewardKind === 'weapon' ? pickRandomWeaponId(rt, true) : undefined;

  rt.chests.push({
    id: rt.nextUid++,
    x: cx,
    y: cy,
    size: rarity === 'mythical' || rarity === 'legendary' ? 42 : rarity === 'epic' ? 39 : 36,
    opened: false,
    openAnim: 0,
    rarity,
    rewardKind,
    weaponId,
    coinsTotal: basePerPlayer * activeCount,
    bonusPotions: rewardKind === 'treasure' ? (Math.random() < 0.55 ? 1 : 0) : Math.random() < 0.28 ? 1 : 0,
    bonusScrollWeapon: scrollPick?.targetWeapon,
    bonusScrollSlot: scrollPick?.skillSlot,
    entries: [],
  });
}

const OPPOSITE_DIR: Record<GateDir, GateDir> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const DIR_DELTA: Record<GateDir, { dx: number; dy: number }> = {
  top: { dx: 0, dy: -1 },
  bottom: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

function generateFloorGrid(rt: GameRuntime) {
  // Deterministic PRNG when playing PvP so every rival shares the exact fair dungeon layout per floor
  let seedState = rt.pvpSeed ? ((rt.pvpSeed + rt.floorNumber * 9973) >>> 0) || 1 : 0;
  const rng = (): number => {
    if (!rt.pvpSeed) return Math.random();
    seedState = (seedState + 0x6d2b79f5) | 0;
    let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const combatStage = getCampaignDungeonStage(rt.bossesDefeatedCount);
  const nextBoss = getNextCampaignBossStage(rt.bossesDefeatedCount);
  const startKey = '2,2';

  const coords: Record<string, { gx: number; gy: number; dist: number; connections: Partial<Record<GateDir, string>> }> = {
    [startKey]: { gx: 2, gy: 2, dist: 0, connections: {} },
  };
  const keysList: string[] = [startKey];

  // Expand a balanced 10-room Soul-Knight floor on a 6x6 grid
  let guard = 0;
  while (keysList.length < 10 && guard < 360) {
    guard++;
    const baseKey = keysList[Math.floor(rng() * keysList.length)];
    const base = coords[baseKey];
    const dirs: GateDir[] = (['top', 'bottom', 'left', 'right'] as GateDir[]).sort(() => rng() - 0.5);
    for (const dir of dirs) {
      const nx = base.gx + DIR_DELTA[dir].dx;
      const ny = base.gy + DIR_DELTA[dir].dy;
      if (nx < 0 || nx > 5 || ny < 0 || ny > 5) continue;
      const nKey = `${nx},${ny}`;
      if (!coords[nKey]) {
        coords[nKey] = { gx: nx, gy: ny, dist: base.dist + 1, connections: {} };
        coords[baseKey].connections[dir] = nKey;
        coords[nKey].connections[OPPOSITE_DIR[dir]] = baseKey;
        keysList.push(nKey);
        break;
      }
    }
  }

  // Add 1 shortcut link between non-leaf rooms so dungeon wings flow naturally
  let shortcuts = 0;
  for (const k of keysList) {
    if (shortcuts >= 1) break;
    const node = coords[k];
    if (Object.keys(node.connections).length <= 1) continue;
    for (const dir of ['right', 'bottom'] as GateDir[]) {
      const nx = node.gx + DIR_DELTA[dir].dx;
      const ny = node.gy + DIR_DELTA[dir].dy;
      const nKey = `${nx},${ny}`;
      if (
        coords[nKey] &&
        Object.keys(coords[nKey].connections).length > 1 &&
        !node.connections[dir] &&
        k !== startKey &&
        nKey !== startKey &&
        rng() < 0.35
      ) {
        node.connections[dir] = nKey;
        coords[nKey].connections[OPPOSITE_DIR[dir]] = k;
        shortcuts++;
      }
    }
  }

  // BFS distances from startKey
  const distMap: Record<string, number> = { [startKey]: 0 };
  const queue = [startKey];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cNode = coords[cur];
    Object.values(cNode.connections).forEach((nk) => {
      if (nk && distMap[nk] === undefined) {
        distMap[nk] = distMap[cur] + 1;
        queue.push(nk);
      }
    });
  }

  const others = keysList.filter((k) => k !== startKey).sort((a, b) => (distMap[b] || 0) - (distMap[a] || 0));
  const leafOthers = others.filter((k) => Object.keys(coords[k].connections).length === 1);
  const bossKey = leafOthers[0] || others[0];
  const nonBossOthers = others.filter((k) => k !== bossKey).sort(() => rng() - 0.5);
  const shopKeys = new Set(nonBossOthers.slice(0, 1));
  const vaultCount = rng() < 0.55 ? 1 : 0;
  const treasureKeys = new Set(nonBossOthers.slice(shopKeys.size, shopKeys.size + vaultCount));

  const grid: Record<string, PersistedRoomState> = {};
  const bossTypeForFloor: BossType =
    nextBoss.stage === 'mechaBoss'
      ? 'mecha'
      : nextBoss.stage === 'voidBoss'
      ? 'void'
      : nextBoss.stage === 'oniBoss'
      ? 'oni'
      : 'eclipse';
  const rolledBossVariantId = rollFloorBossVariant(rt, bossTypeForFloor, rt.lastBossVariantId);

  for (const k of keysList) {
    const c = coords[k];
    let kind: RoomKind = 'combat';
    let label = 'DUNGEON CHAMBER';
    let stage: StageKey = combatStage;
    let bossStage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss' | undefined;
    let bossVariantId: BossVariantId | undefined;

    if (k === startKey) {
      kind = 'start';
      label = 'ENTRY HALL';
    } else if (k === bossKey) {
      kind = 'boss';
      label = nextBoss.label;
      stage = nextBoss.stage;
      bossStage = nextBoss.stage;
      bossVariantId = rolledBossVariantId;
    } else if (shopKeys.has(k)) {
      kind = 'shop';
      label = 'MERCHANT SHOP';
    } else if (treasureKeys.has(k)) {
      kind = 'treasure';
      label = 'TREASURE VAULT';
    }

    grid[k] = {
      key: k,
      gx: c.gx,
      gy: c.gy,
      kind,
      stage,
      bossStage,
      bossVariantId,
      label,
      connections: c.connections,
      visited: k === startKey,
      cleared: false,
      revealed: k === startKey || Object.values(coords[startKey].connections).includes(k),
      enemies: [],
      chests: [],
      weaponDrops: [],
      scrollDrops: [],
      lootDrops: [],
      shopItems: [],
      medkits: [],
      relics: [],
      nextFloorPortalOpen: false,
    };
  }

  rt.floorGrid = grid;
  rt.floorMapRev++;
  rt.currentRoomKey = startKey;
  rt.roomKind = 'start';
  rt.roomDepth = 1;
}

function saveCurrentRoomState(rt: GameRuntime) {
  const room = rt.floorGrid[rt.currentRoomKey];
  if (!room) return;
  room.enemies = [...rt.enemies];
  room.chests = [...rt.chests];
  room.weaponDrops = [...rt.weaponDrops];
  room.scrollDrops = [...rt.scrollDrops];
  room.lootDrops = [...rt.lootDrops];
  room.shopItems = [...rt.shopItems];
  room.medkits = [...rt.medkits];
  room.relics = [...rt.relics];
}

function getRoomGateMeta(target: PersistedRoomState): {
  label: string;
  subLabel: string;
  accent: string;
  bossVariantLabel?: string;
  suggestedRoles?: WeaponId[];
} {
  if (!target.revealed && !target.visited) {
    return { label: 'UNKNOWN', subLabel: 'UNEXPLORED ROOM', accent: '#94a3b8' };
  }
  if (target.kind === 'boss') {
    if (!target.cleared && target.bossVariantId) {
      const bType: BossType =
        target.bossStage === 'voidBoss'
          ? 'void'
          : target.bossStage === 'oniBoss'
          ? 'oni'
          : target.bossStage === 'eclipseBoss'
          ? 'eclipse'
          : 'mecha';
      const vDef = getBossVariantDef(bType, target.bossVariantId);
      return {
        label: 'BOSS SANCTUM',
        subLabel: `${vDef.shortName} · ${vDef.suggestedLabel}`,
        bossVariantLabel: vDef.shortName,
        suggestedRoles: [...vDef.suggestedWeapons],
        accent: '#f43f5e',
      };
    }
    return {
      label: 'BOSS SANCTUM',
      subLabel: target.cleared ? 'CLEARED SANCTUM' : target.label,
      accent: '#f43f5e',
    };
  }
  if (target.kind === 'shop') {
    return { label: 'MERCHANT SHOP', subLabel: 'TALK TO BROKER VEX', accent: '#fbbf24' };
  }
  if (target.kind === 'treasure') {
    return {
      label: 'TREASURE VAULT',
      subLabel: target.cleared ? 'VISITED VAULT' : 'CHESTS & RARE SCROLL',
      accent: '#34d399',
    };
  }
  if (target.kind === 'start') {
    return { label: 'ENTRY HALL', subLabel: target.cleared ? 'CLEARED · SAFE' : 'SPAWN HALL', accent: '#38bdf8' };
  }
  return {
    label: 'DUNGEON ROOM',
    subLabel: target.cleared ? 'CLEARED CHAMBER' : 'COMBAT + CHEST',
    accent: '#a855f7',
  };
}

function spawnConnectedGates(rt: GameRuntime, room: PersistedRoomState) {
  rt.gates = [];
  const w = rt.arenaWidth;
  const h = rt.arenaHeight;
  const dirGeom: Record<GateDir, { x: number; y: number; width: number; height: number }> = {
    top: { x: Math.round(w / 2 - 74), y: 0, width: 148, height: 34 },
    bottom: { x: Math.round(w / 2 - 74), y: h - 34, width: 148, height: 34 },
    left: { x: 0, y: Math.round(h / 2 - 74), width: 34, height: 148 },
    right: { x: w - 34, y: Math.round(h / 2 - 74), width: 34, height: 148 },
  };

  let hasUnvisitedDungeonNeighbor = false;

  (['top', 'bottom', 'left', 'right'] as GateDir[]).forEach((dir) => {
    const targetKey = room.connections[dir];
    if (!targetKey) return;
    const target = rt.floorGrid[targetKey];
    if (!target) return;
    target.revealed = true;
    if (target.kind !== 'boss' && !target.visited) {
      hasUnvisitedDungeonNeighbor = true;
    }
    const meta = getRoomGateMeta(target);
    const geom = dirGeom[dir];
    rt.gates.push({
      id: `gate-${dir}`,
      dir,
      targetRoomKey: targetKey,
      visitedTarget: target.visited,
      clearedTarget: target.cleared,
      x: geom.x,
      y: geom.y,
      width: geom.width,
      height: geom.height,
      corridorDepth: 162,
      roomType: target.kind,
      targetStage: target.stage,
      label: meta.label,
      subLabel: meta.subLabel,
      bossVariantLabel: meta.bossVariantLabel,
      suggestedRoles: meta.suggestedRoles,
      accent: meta.accent,
      playersInside: [],
      holdProgress: 0,
    });
  });

  // Offer Stairs Down when players are not ready to enter the Boss or finished unvisited rooms
  if (room.kind !== 'boss' && !room.nextFloorPortalOpen && !hasUnvisitedDungeonNeighbor) {
    const freeDirs = (['top', 'bottom', 'left', 'right'] as GateDir[]).filter((d) => !room.connections[d]);
    if (freeDirs.length > 0) {
      const stairsDir = freeDirs[0];
      const geom = dirGeom[stairsDir];
      const nextFloorNum = rt.floorNumber + 1;
      const nextChancePct = Math.round(
        Math.min(0.45, Math.max(0, (nextFloorNum - 1) * 0.04) + Math.min(0.24, ((rt.invaderStairsCount || 0) + 1) * 0.04)) * 100
      );
      rt.gates.push({
        id: `gate-stairs-${stairsDir}`,
        dir: stairsDir,
        isStairsDown: true,
        x: geom.x,
        y: geom.y,
        width: geom.width,
        height: geom.height,
        corridorDepth: 132,
        roomType: 'combat',
        targetStage: getCampaignDungeonStage(rt.bossesDefeatedCount),
        label: 'STAIRS DOWN',
        subLabel: `DESCEND F${nextFloorNum} · KRAX ${nextChancePct}%`,
        accent: '#a855f7',
        playersInside: [],
        holdProgress: 0,
      });
    }
  }

  if (room.nextFloorPortalOpen) {
    const nextBoss = getNextCampaignBossStage(rt.bossesDefeatedCount);
    rt.gates.push({
      id: 'gate-next-floor',
      dir: 'top',
      isNextFloorPortal: true,
      x: Math.round(w / 2 - 90),
      y: Math.round(h * 0.28),
      width: 180,
      height: 68,
      roomType: 'combat',
      targetStage: getCampaignDungeonStage(rt.bossesDefeatedCount),
      label: `FLOOR ${rt.floorNumber + 1} PORTAL`,
      subLabel: `NEXT ACT: ${nextBoss.label}`,
      accent: '#22d3ee',
      playersInside: [],
      holdProgress: 0,
    });
  }
}

function createShopNpc(rt: GameRuntime): ShopNpc {
  return {
    x: Math.round(rt.arenaWidth / 2),
    y: Math.round(rt.arenaHeight * 0.36),
    name: 'GILDED BROKER VEX',
    radius: 54,
  };
}

function spawnShopItems(rt: GameRuntime) {
  const npc = createShopNpc(rt);
  rt.shopNpc = npc;
  const crateWeapon = pickRandomWeaponId(rt, true);
  const pickA = pickSpecificScrollTarget(rt);
  const defA = WEAPONS_CATALOG.find((w) => w.id === pickA.targetWeapon)!;
  const skA = defA.skills[pickA.skillSlot - 1];

  const items: ShopItem[] = [
    {
      id: rt.nextUid++,
      kind: 'potion',
      label: 'CRIMSON FLASK (MAX 2)',
      subLabel: '+35 HP & +1 BAG FLASK (90s CD)',
      cost: 65,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: '#34d399',
      purchasedBy: [],
    },
    {
      id: rt.nextUid++,
      kind: 'potion_pack',
      label: 'SANGUINE DRAUGHT',
      subLabel: 'RESTORE +65 HP INSTANTLY',
      cost: 60,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: '#10b981',
      purchasedBy: [],
    },
    {
      id: rt.nextUid++,
      kind: 'max_hp',
      label: 'VITALITY TONIC',
      subLabel: '+20 MAX HP & +35 HP',
      cost: 95,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: '#f43f5e',
      purchasedBy: [],
    },
    {
      id: rt.nextUid++,
      kind: 'shield',
      label: 'AEGIS SHIELD CORE',
      subLabel: 'REACTIVE ENERGY SHIELD',
      cost: 75,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: '#38bdf8',
      purchasedBy: [],
    },
  ];

  // Rare skill scroll (60% stocked, 1 max per shop)
  if (Math.random() < 0.6) {
    items.push({
      id: rt.nextUid++,
      kind: 'skill_scroll',
      label: `${defA.shortTag} [${skA.keyLabel}] SCROLL`,
      subLabel: `LEARN: ${skA.name.toUpperCase()}`,
      cost: 145,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: defA.accent,
      targetWeapon: pickA.targetWeapon,
      skillSlot: pickA.skillSlot,
      purchasedBy: [],
    });
  }

  // Weapon crate (65% stocked)
  if (Math.random() < 0.65) {
    items.push({
      id: rt.nextUid++,
      kind: 'weapon_crate',
      label: `ARMORY: ${WEAPONS_CATALOG.find((w) => w.id === crateWeapon)?.shortTag || 'WEAPON'}`,
      subLabel: 'DROPS WEAPON FOR PARTY',
      cost: 135,
      x: npc.x,
      y: npc.y,
      size: 36,
      accent: '#fbbf24',
      weaponId: crateWeapon,
      purchasedBy: [],
      globalSold: false,
    });
  }

  rt.shopItems = items;
}

function resetFloorWorkspace(rt: GameRuntime, combatStage: StageKey, healBonus: number) {
  rt.chests = [];
  rt.weaponDrops = [];
  rt.scrollDrops = [];
  rt.lootDrops = [];
  rt.coinBursts = [];
  rt.skillZones = [];
  rt.gates = [];
  rt.shopItems = [];
  rt.shopNpc = null;
  rt.lastKilledPos = null;
  rt.enemies = [];
  rt.bossProjectiles = [];
  rt.playerProjectiles = [];
  rt.voidDecoys = [];
  rt.telegraphLines = [];
  rt.dustParticles = [];
  rt.deathEffects = [];
  rt.slashArcs = [];
  rt.energyWaves = [];
  rt.comicSlashes = [];
  rt.voidRifts = [];
  rt.floatingTexts = [];
  rt.oniCursedZones = [];
  rt.oniSpiritBombs = [];
  rt.oniShrines = [];
  rt.voidTentacles = [];
  rt.medkits = [];
  rt.relics = [];
  rt.stageElapsed = 0;
  rt.isBossLevel = false;
  rt.floorRoomsVisitedCount = 0;
  rt.invaderSpawnedThisFloor = false;
  rt.invaderHands = [];
  rt.invaderEyeCharge = 0;
  rt.arenaWidth = DUNGEON_ARENA_WIDTH;
  rt.arenaHeight = DUNGEON_ARENA_HEIGHT;
  rt.stage = combatStage;
  generateFloorGrid(rt);
  rt.ambientMotes = createAmbientMotes(48, rt.arenaWidth, rt.arenaHeight);

  rt.players.forEach((p, idx) => {
    p.dashTrail = [];
    p.grazedIds.clear();
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.invulnerable = false;
    p.invulnFrames = 1.6;
    p.dashImmune = false;
    p.dashTimeLeft = 0;
    p.cloakTimer = 0;
    p.postDashInvulnerability = 0;
    if (healBonus > 0) {
      p.hp = Math.min(p.maxHp, p.hp + healBonus);
    }
    const spread = (idx - (rt.numPlayers - 1) / 2) * 76;
    p.x = Math.round(rt.arenaWidth / 2 - 19 + spread);
    p.y = Math.round(rt.arenaHeight / 2);
    p.safeZoneClosed = true;
    p.inSafeZone = false;
    p.hasKnife = false;
    p.sealed = false;
    p.sealTimer = 0;
  });

  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.camera = { x: rt.arenaWidth / 2, y: rt.arenaHeight / 2, zoom: 0.72 };
  soundEngine.setMusicTrack(combatStage, false);
  rt.roomTotalWaves = rt.isOnlineCampaign && rt.loopLevel >= 2 ? Math.min(3, rt.loopLevel) : 1;
  rt.roomWave = 1;
  rt.waveNumber = 1;
  spawnWaveEnemies(rt, combatStage, 1);
}

export function getInvaderSpawnChance(rt: GameRuntime): number {
  if (rt.floorNumber <= 1) return 0; // Early game Floor 1 is safe from surprise Dread Warden ambushes
  const depthChance = (rt.floorNumber - 1) * 0.04; // +4% per floor descended (Floor 2 = 4%, Floor 3 = 8%...)
  const greedBonus = Math.min(0.24, (rt.invaderStairsCount || 0) * 0.04); // +4% per Stairs Down taken without defeating a boss
  return Math.min(0.45, depthChance + greedBonus); // Capped at 45% per eligible combat room
}

function descendStairsToSubFloor(rt: GameRuntime) {
  const prevBoss = Object.values(rt.floorGrid).find((r) => r.kind === 'boss');
  if (prevBoss?.bossVariantId) {
    rt.lastBossVariantId = prevBoss.bossVariantId;
  }
  rt.floorNumber++;
  rt.invaderStairsCount = (rt.invaderStairsCount || 0) + 1;
  const combatStage = getCampaignDungeonStage(rt.bossesDefeatedCount);
  resetFloorWorkspace(rt, combatStage, 12);
  const newBoss = Object.values(rt.floorGrid).find((r) => r.kind === 'boss');
  const vDef = newBoss?.bossVariantId
    ? getBossVariantDef(
        newBoss.bossStage === 'voidBoss' ? 'void' : newBoss.bossStage === 'oniBoss' ? 'oni' : newBoss.bossStage === 'eclipseBoss' ? 'eclipse' : 'mecha',
        newBoss.bossVariantId
      )
    : null;
  const kraxPct = Math.round(getInvaderSpawnChance(rt) * 100);
  showPhaseAnnounce(
    rt,
    vDef
      ? `FLOOR ${rt.floorNumber} · BOSS: ${vDef.shortName}${kraxPct > 0 ? ` · KRAX ${kraxPct}%` : ''}`
      : `DESCENDED TO FLOOR ${rt.floorNumber}${kraxPct > 0 ? ` · KRAX RISK ${kraxPct}%` : ''}`,
    '#a855f7',
    3.4
  );
}

function advanceToNextFloor(rt: GameRuntime) {
  rt.floorNumber++;
  rt.invaderStairsCount = 0;
  const combatStage = getCampaignDungeonStage(rt.bossesDefeatedCount);
  resetFloorWorkspace(rt, combatStage, 25);
  const kraxPct = Math.round(getInvaderSpawnChance(rt) * 100);
  showPhaseAnnounce(
    rt,
    `FLOOR ${rt.floorNumber} · FRESH DUNGEON WING${kraxPct > 0 ? ` · KRAX RISK ${kraxPct}%` : ''}`,
    '#22d3ee',
    3.0
  );
}

export function advanceToNextLoop(rt: GameRuntime) {
  rt.loopLevel++;
  rt.floorNumber++;
  rt.invaderStairsCount = 0;
  rt.bossesDefeatedCount = 0;
  rt.finalVote = null;
  rt.finalVoteResolveDelay = 0;
  rt.pendingEvent = null;
  rt.victory = false;
  rt.bossDeadTimer = 0;
  rt.bossDeadBeat = 0;
  rt.chests = [];
  rt.weaponDrops = [];
  rt.scrollDrops = [];
  rt.lootDrops = [];
  rt.coinBursts = [];
  rt.skillZones = [];
  rt.gates = [];
  rt.shopItems = [];
  rt.shopNpc = null;
  rt.lastKilledPos = null;
  rt.enemies = [];
  rt.bossProjectiles = [];
  rt.playerProjectiles = [];
  rt.voidDecoys = [];
  rt.telegraphLines = [];
  rt.dustParticles = [];
  rt.deathEffects = [];
  rt.slashArcs = [];
  rt.energyWaves = [];
  rt.comicSlashes = [];
  rt.voidRifts = [];
  rt.floatingTexts = [];
  rt.oniCursedZones = [];
  rt.oniSpiritBombs = [];
  rt.oniShrines = [];
  rt.voidTentacles = [];
  rt.medkits = [];
  rt.relics = [];
  rt.stageElapsed = 0;
  rt.isBossLevel = false;
  rt.floorRoomsVisitedCount = 0;
  rt.invaderSpawnedThisFloor = false;
  rt.invaderHands = [];
  rt.invaderEyeCharge = 0;
  rt.arenaWidth = DUNGEON_ARENA_WIDTH;
  rt.arenaHeight = DUNGEON_ARENA_HEIGHT;
  rt.stage = 'ironDungeon';
  generateFloorGrid(rt);
  rt.ambientMotes = createAmbientMotes(54, rt.arenaWidth, rt.arenaHeight);

  rt.players.forEach((p, idx) => {
    p.dashTrail = [];
    p.grazedIds.clear();
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.invulnerable = false;
    p.invulnFrames = 2.0;
    p.dashImmune = false;
    p.dashTimeLeft = 0;
    p.cloakTimer = 0;
    p.frontShieldTimer = 0;
    p.postDashInvulnerability = 0;
    p.hp = Math.min(p.maxHp, Math.max(Math.round(p.maxHp * 0.6), p.hp + 45));
    const spread = (idx - (rt.numPlayers - 1) / 2) * 76;
    p.x = Math.round(rt.arenaWidth / 2 - 19 + spread);
    p.y = Math.round(rt.arenaHeight / 2);
    p.safeZoneClosed = true;
    p.inSafeZone = false;
    p.hasKnife = false;
    p.sealed = false;
    p.sealTimer = 0;
  });

  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.camera = { x: rt.arenaWidth / 2, y: rt.arenaHeight / 2, zoom: 0.72 };
  soundEngine.setMusicTrack('ironDungeon', false);
  rt.roomTotalWaves = Math.min(3, rt.loopLevel);
  rt.roomWave = 1;
  rt.waveNumber = 1;
  spawnWaveEnemies(rt, 'ironDungeon', 1);
  showPhaseAnnounce(rt, `ABYSSAL LOOP ${rt.loopLevel} · ${rt.roomTotalWaves} WAVES & MULTI-HP FOES!`, '#f43f5e', 3.4);
}

export function castFinalVote(rt: GameRuntime, playerId: PlayerId, choice: 'end' | 'deeper') {
  if (!rt.finalVote || !rt.finalVote.active) return;
  rt.finalVote.votes[playerId] = choice;
  soundEngine.playUiClick();
  const activeParty = rt.players.filter((p) => p.state !== 'spectator');
  if (activeParty.every((p) => rt.finalVote!.votes[p.id])) {
    rt.finalVoteResolveDelay = 0.75;
  }
}

function enterDungeonGate(rt: GameRuntime, gate: DungeonGate) {
  if (gate.isNextFloorPortal) {
    advanceToNextFloor(rt);
    return;
  }
  if (gate.isStairsDown) {
    descendStairsToSubFloor(rt);
    return;
  }

  saveCurrentRoomState(rt);
  const targetKey = gate.targetRoomKey;

  if (!targetKey || !rt.floorGrid[targetKey]) return;

  const targetRoom = rt.floorGrid[targetKey];
  const isFirstRoomVisit = !targetRoom.visited;
  rt.currentRoomKey = targetKey;
  rt.roomDepth++;
  rt.roomKind = targetRoom.kind;
  targetRoom.visited = true;
  targetRoom.revealed = true;
  if (isFirstRoomVisit && targetRoom.kind !== 'boss' && targetRoom.kind !== 'start') {
    rt.floorRoomsVisitedCount++;
  }
  Object.values(targetRoom.connections).forEach((nk) => {
    if (nk && rt.floorGrid[nk]) rt.floorGrid[nk].revealed = true;
  });
  rt.floorMapRev++;

  rt.chests = [];
  rt.weaponDrops = [];
  rt.scrollDrops = [];
  rt.lootDrops = [];
  rt.coinBursts = [];
  rt.skillZones = [];
  rt.gates = [];
  rt.shopItems = [];
  rt.shopNpc = null;
  rt.lastKilledPos = null;
  rt.enemies = [];
  rt.bossProjectiles = [];
  rt.playerProjectiles = [];
  rt.voidDecoys = [];
  rt.telegraphLines = [];
  rt.dustParticles = [];
  rt.deathEffects = [];
  rt.slashArcs = [];
  rt.energyWaves = [];
  rt.comicSlashes = [];
  rt.voidRifts = [];
  rt.floatingTexts = [];
  rt.oniCursedZones = [];
  rt.oniSpiritBombs = [];
  rt.oniShrines = [];
  rt.voidTentacles = [];
  rt.invaderHands = [];
  rt.invaderEyeCharge = 0;
  rt.medkits = [];
  rt.relics = [];
  rt.stageElapsed = 0;
  for (let i = 0; i < rt.players.length; i++) {
    rt.players[i].dashTrail = [];
    rt.players[i].grazedIds.clear();
  }

  if (targetRoom.kind === 'boss' && !targetRoom.cleared) {
    rt.arenaWidth = BOSS_ARENA_WIDTH;
    rt.arenaHeight = BOSS_ARENA_HEIGHT;
    rt.players.forEach((p) => {
      if (p.state === 'spectator') return;
      p.state = 'alive';
      p.hp = Math.min(p.maxHp, p.hp + 20);
      p.x = getSpawnXForPlayer(p.id, rt.numPlayers, rt.arenaWidth, true, false);
      p.y = -180;
      p.hasKnife = false;
      p.sealed = false;
      p.sealTimer = 0;
      p.dashImmune = false;
      p.dashTimeLeft = 0;
      p.cloakTimer = 0;
      p.postDashInvulnerability = 0;
      p.invulnerable = true;
      p.inSafeZone = false;
      p.safeZoneClosed = true;
    });
    rt.introPlaying = true;
    rt.introTimer = 0;
    rt.fadeOpacity = 1;
    const bossStage = targetRoom.bossStage || getNextCampaignBossStage(rt.bossesDefeatedCount).stage;
    setupBossStage(rt, bossStage, targetRoom.bossVariantId);
    rt.lastBossVariantId = rt.boss.variantId;
    return;
  }

  rt.isBossLevel = false;
  rt.arenaWidth = targetRoom.kind === 'boss' ? BOSS_ARENA_WIDTH : DUNGEON_ARENA_WIDTH;
  rt.arenaHeight = targetRoom.kind === 'boss' ? BOSS_ARENA_HEIGHT : DUNGEON_ARENA_HEIGHT;
  const combatStage = getCampaignDungeonStage(rt.bossesDefeatedCount);
  rt.stage = combatStage;
  rt.ambientMotes = createAmbientMotes(48, rt.arenaWidth, rt.arenaHeight);

  const spawnXCenter =
    gate.dir === 'left'
      ? rt.arenaWidth - 88
      : gate.dir === 'right'
      ? 52
      : Math.round(rt.arenaWidth / 2 - 18);
  const spawnYBase =
    gate.dir === 'top'
      ? rt.arenaHeight - 88
      : gate.dir === 'bottom'
      ? 52
      : Math.round(rt.arenaHeight / 2 - 18);

  rt.players.forEach((p, idx) => {
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.invulnerable = false;
    p.invulnFrames = 1.45;
    p.dashImmune = false;
    p.dashTimeLeft = 0;
    p.cloakTimer = 0;
    p.postDashInvulnerability = 0;
    const spread = (idx - (rt.numPlayers - 1) / 2) * 34;
    if (gate.dir === 'left' || gate.dir === 'right') {
      p.x = spawnXCenter;
      p.y = Math.max(85, Math.min(rt.arenaHeight - 125, spawnYBase + spread));
    } else {
      p.x = Math.max(85, Math.min(rt.arenaWidth - 125, spawnXCenter + spread));
      p.y = spawnYBase;
    }
    p.safeZoneClosed = true;
    p.inSafeZone = false;
    p.hasKnife = false;
    p.sealed = false;
    p.sealTimer = 0;
  });

  rt.p1SafeZone = {
    x: Math.max(40, spawnXCenter - 210),
    y: Math.max(40, spawnYBase - 90),
    width: 420,
    height: 185,
    color: 'rgba(56, 189, 248, 0.08)',
  };
  rt.p2SafeZone = { ...rt.p1SafeZone };
  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.camera = { x: rt.arenaWidth / 2, y: rt.arenaHeight / 2, zoom: 0.72 };
  soundEngine.setMusicTrack(combatStage, false);

  if (targetRoom.cleared) {
    rt.chests = [...targetRoom.chests];
    rt.weaponDrops = [...targetRoom.weaponDrops];
    rt.scrollDrops = [...targetRoom.scrollDrops];
    rt.lootDrops = [...(targetRoom.lootDrops || [])];
    rt.shopItems = [...targetRoom.shopItems];
    if (targetRoom.kind === 'shop') {
      rt.shopNpc = createShopNpc(rt);
    }
    rt.medkits = [...targetRoom.medkits];
    rt.relics = [...targetRoom.relics];
    spawnConnectedGates(rt, targetRoom);
    showPhaseAnnounce(rt, `REVISITED · ${targetRoom.label}`, '#94a3b8', 2.0);
    return;
  }

  const invaderChance = getInvaderSpawnChance(rt);
  if (
    rt.isOnlineCampaign &&
    rt.mode !== 'pvp' &&
    isFirstRoomVisit &&
    targetRoom.kind === 'combat' &&
    !rt.invaderSpawnedThisFloor &&
    rt.floorRoomsVisitedCount >= 4 &&
    !targetRoom.cleared &&
    invaderChance > 0 &&
    Math.random() < invaderChance
  ) {
    triggerInvaderAmbush(rt, false);
    return;
  }

  if (targetRoom.kind === 'shop') {
    targetRoom.cleared = true;
    spawnShopItems(rt);
    spawnConnectedGates(rt, targetRoom);
    showPhaseAnnounce(rt, `MERCHANT BROKER VEX · WALK UP & PRESS [E] TO BROWSE`, '#fbbf24', 2.8);
  } else if (targetRoom.kind === 'treasure') {
    targetRoom.cleared = true;
    rt.floorMapRev++;
    spawnRoomChest(rt, Math.round(rt.arenaWidth / 2 - 110), Math.round(rt.arenaHeight / 2), 'treasure');
    spawnRoomChest(rt, Math.round(rt.arenaWidth / 2 + 110), Math.round(rt.arenaHeight / 2), 'coins');
    if (Math.random() < 0.2) {
      const vaultScroll = pickSpecificScrollTarget(rt);
      spawnSkillScroll(
        rt,
        Math.round(rt.arenaWidth / 2),
        Math.round(rt.arenaHeight / 2 - 75),
        vaultScroll.targetWeapon,
        vaultScroll.skillSlot
      );
    }
    spawnConnectedGates(rt, targetRoom);
    soundEngine.playBoonSelect();
    showPhaseAnnounce(rt, `ANCIENT TREASURE VAULT · GOLD & LOOT CHESTS!`, '#34d399', 2.8);
  } else {
    rt.roomTotalWaves = rt.loopLevel >= 2 ? Math.min(3, rt.loopLevel) : 1;
    rt.roomWave = 1;
    rt.waveNumber = 1;
    spawnWaveEnemies(rt, combatStage, 1);
    showPhaseAnnounce(
      rt,
      rt.roomTotalWaves > 1
        ? `FLOOR ${rt.floorNumber} · ${targetRoom.label} (${rt.roomTotalWaves} WAVES)`
        : `FLOOR ${rt.floorNumber} · ${targetRoom.label} (${Math.round(getEnemyScaleMult(rt) * 10) / 10}X)`,
      '#38bdf8',
      2.6
    );
  }
}

function spawnWaveEnemies(rt: GameRuntime, stage: StageKey, wave: number) {
  rt.enemies = [];
  rt.roomWave = wave;
  const alive = rt.players.filter((p) => p.state === 'alive');

  const pickSafePos = (size: number) => {
    let ex = rt.arenaWidth / 2;
    let ey = rt.arenaHeight / 2;
    for (let att = 0; att < 50; att++) {
      ex = 48 + Math.random() * (rt.arenaWidth - 96 - size);
      ey = 68 + Math.random() * (rt.arenaHeight - 136 - size);
      const farEnough = alive.every((p) => Math.hypot(ex - p.x, ey - p.y) > 175);
      if (farEnough) break;
    }
    return { ex, ey };
  };

  let baseRoster: EnemyType[] = [];
  if (stage === 'ironDungeon') {
    baseRoster =
      wave === 1
        ? ['bouncer', 'bouncer', 'bouncer', 'bouncer', 'splitter', 'splitter', 'charger']
        : ['bouncer', 'bouncer', 'splitter', 'splitter', 'charger', 'charger', 'charger'];
  } else if (stage === 'voidDungeon') {
    baseRoster = ['void_stalker', 'void_stalker', 'void_stalker', 'void_stalker', 'charger', 'charger', 'splitter'];
  } else if (stage === 'oniDungeon') {
    baseRoster = ['oni_acolyte', 'oni_acolyte', 'oni_acolyte', 'oni_acolyte', 'charger', 'charger', 'bouncer'];
  }

  const mult = getEnemyScaleMult(rt);
  const targetCount = Math.max(baseRoster.length, Math.round(baseRoster.length * mult));
  const roster: EnemyType[] = [];
  for (let i = 0; i < targetCount; i++) {
    roster.push(baseRoster[i % baseRoster.length]);
  }

  const loopSpeedBoost = 1 + Math.max(0, rt.loopLevel - 1) * 0.14;
  const enemySpdMult =
    (rt.difficulty === 'cataclysm'
      ? 1.44
      : rt.difficulty === 'hard'
      ? 1.24
      : rt.difficulty === 'medium'
      ? 1.15
      : 1.05) * loopSpeedBoost;
  const diffHpScale =
    rt.difficulty === 'cataclysm'
      ? 1.12
      : rt.difficulty === 'hard'
      ? 0.90
      : rt.difficulty === 'medium'
      ? 0.72
      : 0.58;
  const activePartyCount = Math.max(
    1,
    rt.players.filter((pl) => pl.state !== 'spectator').length || rt.numPlayers || 1
  );
  const floorHpMult = rt.isTutorial ? 1 : 1 + Math.max(0, rt.floorNumber - 1) * 0.28;
  const depthHpMult = rt.isTutorial ? 1 : 1 + Math.max(0, rt.roomDepth - 1) * 0.06;
  const loopHpMult = rt.isTutorial ? 1 : 1 + Math.max(0, rt.loopLevel - 1) * 0.4;
  const timeHpMult = rt.isTutorial ? 1 : 1 + Math.min(2.2, (rt.elapsedSeconds || 0) / 180);
  const partyHpMult = rt.isTutorial ? 1 : 1 + Math.max(0, activePartyCount - 1) * 0.4;
  const combinedHpScale = diffHpScale * floorHpMult * depthHpMult * loopHpMult * timeHpMult * partyHpMult;
  const baseMobHpMap: Record<EnemyType, number> = {
    bouncer: 2,
    void_stalker: 3,
    oni_acolyte: 3,
    splitter: 3,
    charger: 3,
    mini_spark: 1,
  };

  roster.forEach((type, idx) => {
    const isElite =
      (rt.loopLevel >= 2 && idx % 4 === 2) ||
      (rt.loopLevel === 1 && rt.isOnlineCampaign && rt.roomDepth >= 3 && idx === targetCount - 1);
    const baseSize = type === 'splitter' ? 36 : type === 'charger' ? 32 : 30;
    const size = baseSize + (isElite ? 6 : 0);
    const { ex, ey } = pickSafePos(size);
    const angle = Math.random() * Math.PI * 2;
    const baseSpeed =
      (type === 'charger'
        ? 2.2
        : type === 'void_stalker'
        ? 3.2
        : type === 'oni_acolyte'
        ? 2.1
        : 2.7 + Math.random() * 1.2) * enemySpdMult;

    const rawHp = (baseMobHpMap[type] ?? 2) + (isElite ? 2 : 0);
    const hpMax = rt.isTutorial ? Math.max(1, Math.round(rawHp * 0.6)) : Math.max(2, Math.round(rawHp * combinedHpScale));

    rt.enemies.push({
      id: rt.nextUid++,
      type,
      x: ex,
      y: ey,
      size,
      speed: baseSpeed,
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      rotation: Math.random() * Math.PI * 2,
      hp: hpMax,
      maxHp: hpMax,
      isElite,
      hitFlashTimer: 0,
      chargeState: type === 'charger' ? 'roam' : undefined,
      chargeTimer: type === 'charger' ? (1.4 + Math.random() * 1.6) / enemySpdMult : undefined,
      blinkTimer: type === 'void_stalker' ? (2 + Math.random() * 2) / enemySpdMult : undefined,
      alpha: 1,
      shootTimer: type === 'oni_acolyte' ? (1.8 + Math.random() * 1.5) / enemySpdMult : undefined,
    });
  });

  soundEngine.playEnemySpawn();
}

export function transitionToStage(rt: GameRuntime, targetStage: StageKey) {
  rt.pendingEvent = null;
  rt.stageElapsed = 0;
  rt.enemies = [];
  rt.chests = [];
  rt.weaponDrops = [];
  rt.scrollDrops = [];
  rt.lootDrops = [];
  rt.skillZones = [];
  rt.gates = [];
  rt.shopItems = [];
  rt.shopNpc = null;
  rt.lastKilledPos = null;
  rt.bossProjectiles = [];
  rt.playerProjectiles = [];
  rt.voidDecoys = [];
  rt.telegraphLines = [];
  rt.comicSlashes = [];
  rt.voidRifts = [];
  rt.energyWaves = [];
  rt.hollowBeams = [];
  rt.oniShrines = [];
  rt.oniSpiritBombs = [];
  rt.oniCursedZones = [];
  rt.voidTentacles = [];
  rt.eclipseBeacons = [];
  rt.eclipsePylons = [];
  rt.eclipsePrison = null;
  rt.eclipseMirrors = [];
  rt.eclipseMarkedBy = null;
  rt.eclipseMarkTimer = 0;
  rt.eclipseCounterFlashTimer = 0;
  rt.eclipseSyncTimer = 0;
  rt.eclipseTetherTimer = 0;
  rt.eclipseSanctuaryActive = false;
  rt.medkits = [];
  rt.relics = [];
  rt.bossNameReveal = false;
  rt.bossDeadTimer = 0;
  rt.bossDeadBeat = 0;
  rt.bossVoiceLine = null;
  rt.bossVoiceTimer = 0;
  rt.waveNumber = 1;

  const isBossTarget =
    targetStage === 'mechaBoss' ||
    targetStage === 'voidBoss' ||
    targetStage === 'oniBoss' ||
    targetStage === 'eclipseBoss' ||
    targetStage === 'invaderBoss';
  rt.arenaWidth = isBossTarget ? BOSS_ARENA_WIDTH : rt.isOnlineCampaign ? DUNGEON_ARENA_WIDTH : CANVAS_WIDTH;
  rt.arenaHeight = isBossTarget ? BOSS_ARENA_HEIGHT : rt.isOnlineCampaign ? DUNGEON_ARENA_HEIGHT : CANVAS_HEIGHT;
  rt.ambientMotes = createAmbientMotes(isBossTarget ? 52 : 28, rt.arenaWidth, rt.arenaHeight);

  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    p.state = 'alive';
    p.invulnerable = true;
    p.invulnFrames = 0;
    p.dashImmune = false;
    p.dashTimeLeft = 0;
    p.postDashInvulnerability = 0;
    p.x = getSpawnXForPlayer(p.id, rt.numPlayers, rt.arenaWidth, isBossTarget, rt.isOnlineCampaign);
    p.y = -220;
    p.hp = Math.min(p.maxHp, p.hp + 30);
    p.dashReady = true;
    p.dashCooldownTimer = 0;
    p.dash2Active = false;
    p.dash2Ready = false;
    p.dash2CooldownTimer = 0;
    p.abilityReady = usesWeaponSystem(rt) ? p.weapon !== 'none' : true;
    p.abilityCooldownTimer = 0;
    p.skillCooldowns = [0, 0, 0, 0];
    p.cloakTimer = 0;
    p.whirlwindTimer = 0;
    p.fortifyTimer = 0;
    p.frontShieldTimer = 0;
    p.bloodlustTimer = 0;
    p.chargeTimer = 0;
    p.critBuffTimer = 0;
    p.berserkTimer = 0;
    p.empoweredStrike = false;
    p.dashTrail = [];
    p.safeZoneClosed = false;
    p.inSafeZone = true;
    p.hasKnife = false;
    p.sealed = false;
    p.sealTimer = 0;
    p.overdriveTimer = 0;
    p.magnetTimer = 0;
    p.cleanDodgeFailed = false;
    if (rt.mode === 'boss_rush') {
      p.potions = Math.min(2, p.potions + 1);
      p.unlockedSkillTier = 4;
      if (p.weapon !== 'none') {
        p.learnedSkills[p.weapon] = [1, 2, 3, 4];
      }
    }
    if (hasBoon(rt, 'aegis_core') || (!usesWeaponSystem(rt) && p.heroClass === 'vanguard') || p.weapon === 'tank_shield') {
      p.hasShield = true;
    }
  });

  rt.p1SafeZone = { x: 50, y: 50, width: 200, height: 185, color: 'rgba(56, 189, 248, 0.12)' };
  rt.p2SafeZone = { x: 550, y: 50, width: 200, height: 185, color: 'rgba(244, 63, 94, 0.12)' };
  rt.camera = { x: rt.arenaWidth / 2, y: rt.arenaHeight / 2, zoom: isBossTarget ? 0.65 : rt.isOnlineCampaign ? 0.72 : 1 };

  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.introPlaying = true;
  rt.introTimer = 0;
  rt.fadeOpacity = 1;
  rt.landingSlowRemaining = 0;
  rt.timeScale = 1;
  rt.screenShake = 0;
  rt.freezeTime = 0;

  if (isBossTarget) {
    setupBossStage(rt, targetStage);
  } else {
    rt.stage = targetStage;
    rt.isBossLevel = false;
    soundEngine.setMusicTrack(targetStage, false);
  }
}

function setupBossStage(
  rt: GameRuntime,
  stage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss' | 'invaderBoss',
  forcedVariantId?: BossVariantId
) {
  rt.stage = stage;
  rt.isBossLevel = true;
  rt.arenaWidth = BOSS_ARENA_WIDTH;
  rt.arenaHeight = BOSS_ARENA_HEIGHT;
  rt.bossProjectiles = [];
  rt.telegraphLines = [];
  rt.comicSlashes = [];
  rt.voidRifts = [];
  rt.energyWaves = [];
  rt.eclipseBeacons = [];
  rt.eclipsePylons = [];
  rt.eclipsePrison = null;
  rt.eclipseMirrors = [];
  rt.eclipseMarkedBy = null;
  rt.eclipseMarkTimer = 0;
  rt.eclipseCounterFlashTimer = 0;
  rt.eclipseSyncTimer = 0;
  rt.eclipseTetherTimer = 0;
  rt.eclipseSanctuaryActive = false;
  rt.bossNameReveal = false;
  rt.bossDeadTimer = 0;
  rt.bossDeadBeat = 0;
  rt.bossVoiceLine = null;
  rt.bossVoiceTimer = 0;
  rt.ambientMotes = createAmbientMotes(52, rt.arenaWidth, rt.arenaHeight);

  // Position players cleanly; safeZone is closed in boss stages so players aren't permanently shielded
  const landY = Math.round(rt.arenaHeight * 0.7);
  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    p.x = getSpawnXForPlayer(p.id, rt.numPlayers, rt.arenaWidth, true, false);
    if (rt.introPlaying) p.y = -180;
    p.safeZoneClosed = true;
    p.inSafeZone = false;
    p.invulnerable = rt.introPlaying;
    p.dashImmune = false;
    p.dashTimeLeft = 0;
    p.invulnFrames = 0;
    if (hasBoon(rt, 'aegis_core') || (!usesWeaponSystem(rt) && p.heroClass === 'vanguard') || p.weapon === 'tank_shield') {
      p.hasShield = true;
    }
  });
  rt.p1SafeZone =
    rt.numPlayers > 2
      ? {
          x: Math.round(rt.arenaWidth * 0.2),
          y: landY - 75,
          width: Math.round(rt.arenaWidth * 0.6),
          height: 190,
          color: 'rgba(56, 189, 248, 0.1)',
        }
      : {
          x: Math.round(rt.arenaWidth * 0.34) - 80,
          y: landY - 75,
          width: 210,
          height: 190,
          color: 'rgba(56, 189, 248, 0.1)',
        };
  rt.p2SafeZone =
    rt.numPlayers > 2
      ? { ...rt.p1SafeZone }
      : {
          x: Math.round(rt.arenaWidth * 0.64) - 80,
          y: landY - 75,
          width: 210,
          height: 190,
          color: 'rgba(244, 63, 94, 0.1)',
        };
  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.camera = { x: rt.arenaWidth / 2, y: rt.arenaHeight * 0.52, zoom: 0.64 };

  rt.players.forEach((p) => {
    if (p.state !== 'spectator') p.cleanDodgeFailed = false;
  });
  rt.bossHitCooldowns = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const bx = Math.round(rt.arenaWidth / 2 - 58);
  const duoHpMult = getBossHpMult(rt);
  const bossTypeForStage: BossType =
    stage === 'mechaBoss'
      ? 'mecha'
      : stage === 'voidBoss'
      ? 'void'
      : stage === 'oniBoss'
      ? 'oni'
      : stage === 'invaderBoss'
      ? 'invader'
      : 'eclipse';
  const stageVariants = BOSS_VARIANTS.filter((v) => v.bossType === bossTypeForStage);
  const chosenVariant =
    (forcedVariantId && stageVariants.find((v) => v.id === forcedVariantId)) ||
    stageVariants[(rt.loopLevel + rt.bossesDefeatedCount + (isNightmarePlus(rt) ? 1 : 0)) % Math.max(1, stageVariants.length)] ||
    stageVariants[0];

  if (stage === 'mechaBoss') {
    rt.bossType = 'mecha';
    const hp = Math.round(rt.diffSettings.mechaHP * duoHpMult);
    rt.boss = {
      ...createEmptyBoss(),
      variantId: chosenVariant?.id || 'mecha_bastion',
      x: bx,
      y: -260,
      targetX: bx,
      size: 116,
      health: hp,
      maxHealth: hp,
      state: 'comic_intro',
      stateTimer: 7.4,
      attackPattern: 'rotary_spiral',
      originalY: 140,
      maxWeakenedHits: 4,
      attacksNeeded: isNightmarePlus(rt) ? 3 : 2,
    };
  } else if (stage === 'voidBoss') {
    rt.bossType = 'void';
    const hp = Math.round(rt.diffSettings.bossHP * duoHpMult);
    rt.boss = {
      ...createEmptyBoss(),
      variantId: chosenVariant?.id || 'void_reaper',
      x: bx,
      y: 160,
      targetX: bx,
      size: 116,
      health: hp,
      maxHealth: hp,
      state: 'comic_intro',
      stateTimer: 7.4,
      attackPattern: 'void_rifts',
      originalY: 160,
      maxWeakenedHits: 5,
      attacksNeeded: 3,
    };
    initVoidTentacles(rt);
  } else if (stage === 'oniBoss') {
    rt.bossType = 'oni';
    const hp = Math.round(rt.diffSettings.oniHP * duoHpMult);
    const oniY = Math.round(rt.arenaHeight * 0.34);
    rt.boss = {
      ...createEmptyBoss(),
      variantId: chosenVariant?.id || 'oni_shogun',
      x: bx,
      y: oniY,
      targetX: bx,
      size: 116,
      health: hp,
      maxHealth: hp,
      state: 'comic_intro',
      stateTimer: 7.4,
      attackPattern: 'iaijutsu_cut',
      originalY: oniY,
      maxWeakenedHits: 4,
      attacksNeeded: isNightmarePlus(rt) ? 3 : 2,
    };
  } else if (stage === 'invaderBoss') {
    rt.bossType = 'invader';
    const hp = Math.round(rt.diffSettings.invaderHP * duoHpMult);
    const invY = Math.round(rt.arenaHeight * 0.28);
    rt.boss = {
      ...createEmptyBoss(),
      variantId: chosenVariant?.id || 'invader_krax',
      x: bx - 4,
      y: invY,
      targetX: bx - 4,
      size: 124,
      health: hp,
      maxHealth: hp,
      state: 'comic_intro',
      stateTimer: 4.8,
      attackPattern: 'hand_slam',
      originalY: invY,
      maxWeakenedHits: 7,
      attacksNeeded: 2,
    };
    rt.invaderEyeAngle = Math.PI / 2;
    rt.invaderEyeCharge = 0;
    initInvaderHands(rt);
  } else {
    rt.bossType = 'eclipse';
    const hp = Math.round(rt.diffSettings.eclipseHP * duoHpMult);
    const ecY = Math.round(rt.arenaHeight * 0.28);
    rt.boss = {
      ...createEmptyBoss(),
      variantId: chosenVariant?.id || 'eclipse_bastion',
      x: bx - 8,
      y: ecY,
      targetX: bx - 8,
      size: 132,
      health: hp,
      maxHealth: hp,
      state: 'comic_intro',
      stateTimer: 7.4,
      attackPattern: 'eclipse_nova',
      originalY: ecY,
      maxWeakenedHits: 4,
      attacksNeeded: isNightmarePlus(rt) ? 3 : 2,
    };
  }

  soundEngine.setMusicTrack(stage, false);
}

function initVoidTentacles(rt: GameRuntime) {
  rt.voidTentacles = [];
  const isP2 = rt.boss.phase === 2;
  const count = isP2 ? 8 : 6;
  for (let i = 0; i < count; i++) {
    rt.voidTentacles.push({
      baseAngle: (i / count) * Math.PI * 2,
      segments: 8,
      segLength: 24 + Math.random() * 8,
      waveOffset: Math.random() * Math.PI * 2,
      waveSpeed: 1.6 + Math.random() * 0.9,
      thickness: 8 + Math.random() * 4,
      extendFactor: 0,
      extending: false,
      retractTimer: 0,
      damageEnabled: false,
      color: isP2 ? '#a855f7' : '#9333ea',
      glowColor: isP2 ? '#e879f9' : '#c084fc',
    });
  }
}

export function getTentacleSegments(
  t: VoidTentacle,
  cx: number,
  cy: number,
  bossSize: number,
  pulseSize: number,
  animTimer: number
) {
  const segs: { x: number; y: number }[] = [];
  const radius = (bossSize / 2) * pulseSize;
  const baseX = cx + Math.cos(t.baseAngle + animTimer * 0.5) * radius * 0.7;
  const baseY = cy + Math.sin(t.baseAngle + animTimer * 0.5) * radius * 0.7;
  segs.push({ x: baseX, y: baseY });
  let curAng = t.baseAngle + animTimer * 0.5;
  for (let s = 1; s <= t.segments; s++) {
    const wave = Math.sin(t.waveOffset + s * 0.7) * 0.4;
    const extend = t.extendFactor;
    const segLen = t.segLength * (0.5 + extend * 0.5) * (1 - s / (t.segments * 1.5)) * extend;
    curAng += wave * 0.25;
    const prev = segs[segs.length - 1];
    segs.push({
      x: prev.x + Math.cos(curAng) * segLen,
      y: prev.y + Math.sin(curAng) * segLen,
    });
  }
  return segs;
}

function strikeTentacles(rt: GameRuntime, count: number) {
  const shuffled = [...rt.voidTentacles].sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(count, shuffled.length); i++) {
    const t = shuffled[i];
    t.extending = true;
    t.extendFactor = 0;
    t.retractTimer = 1.15 + Math.random() * 0.35;
    t.damageEnabled = false;
  }
}

function getRandomAlivePlayer(rt: GameRuntime): Player {
  let aliveCount = 0;
  for (let i = 0; i < rt.players.length; i++) {
    if (rt.players[i].state === 'alive') aliveCount++;
  }
  if (aliveCount > 0) {
    let pick = Math.floor(Math.random() * aliveCount);
    for (let i = 0; i < rt.players.length; i++) {
      if (rt.players[i].state === 'alive') {
        if (pick === 0) return rt.players[i];
        pick--;
      }
    }
  }
  for (let i = 0; i < rt.players.length; i++) {
    if (rt.players[i].state !== 'spectator') return rt.players[i];
  }
  return rt.players[0];
}

function createDeathEffect(rt: GameRuntime, x: number, y: number, size: number, color: string) {
  rt.deathEffects.push({
    type: 'shockwave',
    x: x + size / 2,
    y: y + size / 2,
    radius: 0,
    maxRadius: 85,
    alpha: 1,
    color,
    lifetime: 0.7,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sp = 110 + Math.random() * 140;
    rt.deathEffects.push({
      type: 'particle',
      x: x + size / 2,
      y: y + size / 2,
      dx: Math.cos(a) * sp,
      dy: Math.sin(a) * sp,
      size: 4 + Math.random() * 3,
      alpha: 1,
      color,
      lifetime: 0.85,
    });
  }
}

function updateCombo(rt: GameRuntime, playerId: PlayerId) {
  if (!rt.playerCombos[playerId]) {
    rt.playerCombos[playerId] = { count: 0, timer: 0 };
  }
  const c = rt.playerCombos[playerId];
  c.count++;
  c.timer = 2.6;
  if (c.count > rt.maxCombo) rt.maxCombo = c.count;
  rt.stylePoints = Math.min(100, rt.stylePoints + 8);
  const styleMult = 1 + Math.floor(rt.stylePoints / 20) * 0.15;
  rt.score += Math.round((130 + c.count * 35) * getScoreMult(rt) * styleMult);

  if (hasBoon(rt, 'vampiric_edge') && c.count > 0 && c.count % 6 === 0) {
    const player = rt.players.find((p) => p.id === playerId);
    if (player && player.state === 'alive' && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 15);
      addFloatingText(rt, player.x + player.size / 2, player.y - 14, '+15 HP HARVEST', '#f43f5e', 1.1);
      soundEngine.playMedkit();
    }
  }
}

function damagePlayer(rt: GameRuntime, player: Player, rawDamage = 18) {
  if (
    rt.cheats.godMode ||
    player.invulnFrames > 0 ||
    player.postDashInvulnerability > 0 ||
    player.invulnerable ||
    player.dashImmune ||
    player.cloakTimer > 0
  ) {
    return;
  }

  if (player.hasShield) {
    player.hasShield = false;
    if (player.weapon === 'tank_shield' || (!usesWeaponSystem(rt) && player.heroClass === 'vanguard')) {
      player.tankShieldReady = false;
      player.shieldRegenTimer = player.weapon === 'tank_shield' ? 26 : 24;
    }
    player.invulnFrames = 1.0;
    rt.screenShake = Math.max(rt.screenShake, 10);
    soundEngine.playParry();
    addFloatingText(rt, player.x + player.size / 2, player.y - 12, 'SHIELD BLOCK!', '#38bdf8', 1.1);
    rt.energyWaves.push({
      x: player.x + player.size / 2,
      y: player.y + player.size / 2,
      radius: 10,
      maxRadius: 120,
      alpha: 0.9,
      speed: 280,
      color: '#38bdf8',
    });
    return;
  }

  const loopDmgMult = 1 + Math.max(0, rt.loopLevel - 1) * 0.18;
  const fortifyFactor = player.fortifyTimer > 0 ? 0.5 : 1.0;
  const dmg = Math.max(
    4,
    Math.round(rawDamage * (rt.isTutorial ? 0.8 : rt.diffSettings.damageMultiplier * loopDmgMult) * fortifyFactor)
  );
  const prevHp = player.hp;
  player.hp = Math.max(0, player.hp - dmg);
  ensurePlayerStats(player).damageTaken += Math.max(0, Math.round(prevHp - player.hp));
  player.hurtAnimTimer = 0.32;
  player.cleanDodgeFailed = true;
  player.invulnFrames = 0.95;
  rt.stylePoints = Math.max(0, rt.stylePoints - 18);
  rt.screenShake = Math.max(rt.screenShake, dmg >= 28 ? 16 : 11);
  soundEngine.playPlayerHit();
  createDeathEffect(rt, player.x, player.y, player.size, player.color);
  addFloatingText(
    rt,
    player.x + player.size / 2,
    player.y - 12,
    player.fortifyTimer > 0 ? `-${dmg} ARMORED` : `-${dmg} HP`,
    dmg >= 28 ? '#ef4444' : '#fb7185',
    dmg >= 28 ? 1.25 : 1.05
  );

  if (player.fortifyTimer > 0) {
    const cx = player.x + player.size / 2;
    const cy = player.y + player.size / 2;
    rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 145, alpha: 0.85, speed: 420, color: '#38bdf8' });
    rt.enemies.forEach((e) => {
      if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 150) {
        e.stunTimer = 1.4;
      }
    });
  }

  if (player.hp <= 0) {
    if (rt.isTutorial) {
      player.hp = player.maxHp;
      player.invulnFrames = 1.5;
      addFloatingText(rt, player.x + player.size / 2, player.y - 26, 'TRAINING RECOVERY!', '#34d399', 1.15);
    } else {
      ensurePlayerStats(player).deaths += 1;
      if (rt.mode === 'pvp') {
        addPvpPoints(rt, -150, '-150 PTS (DOWNED)', '#f43f5e');
      }
      player.state = 'down';
      player.reviveProgress = 0;
      player.hasKnife = false;
      repositionKnifeForPlayer(rt, player);
    }
  }
}

function shouldAllowArenaCombatSpawns(rt: GameRuntime): boolean {
  if (rt.isTutorial || rt.introPlaying || rt.bossDeadTimer > 0) return false;
  if (rt.isBossLevel) {
    return rt.boss.health > 0 && rt.boss.state !== 'dead';
  }
  if (rt.isOnlineCampaign) {
    const room = rt.floorGrid[rt.currentRoomKey];
    if (rt.gates.length > 0) return false;
    if (room && (room.cleared || room.kind === 'shop' || room.kind === 'treasure')) return false;
    return rt.enemies.length > 0;
  }
  return rt.enemies.length > 0;
}

function spawnMedkit(rt: GameRuntime) {
  if (!shouldAllowArenaCombatSpawns(rt)) return;
  if (rt.medkits.length >= 2) return;
  rt.medkits.push({
    x: 90 + Math.random() * (rt.arenaWidth - 180),
    y: 110 + Math.random() * (rt.arenaHeight - 220),
    size: 24,
    bob: Math.random() * Math.PI * 2,
  });
  rt.medkitNotif = 'ESTUS KIT DROPPED';
  rt.medkitNotifTimer = 2.4;
}

function spawnRelic(rt: GameRuntime) {
  if (!shouldAllowArenaCombatSpawns(rt)) return;
  if (rt.relics.length >= 2) return;
  const types: RelicType[] = ['overdrive', 'shield', 'magnet', 'nova'];
  const type = types[Math.floor(Math.random() * types.length)];
  rt.relics.push({
    id: rt.nextUid++,
    type,
    x: 100 + Math.random() * (rt.arenaWidth - 200),
    y: 120 + Math.random() * (rt.arenaHeight - 240),
    size: 26,
    lifetime: 14,
    bob: Math.random() * Math.PI * 2,
  });
}

function purchaseShopItem(rt: GameRuntime, p: Player, item: ShopItem): boolean {
  if (item.globalSold || item.purchasedBy.includes(p.id)) return false;
  if (item.kind === 'skill_scroll') {
    const tw = item.targetWeapon || (p.weapon !== 'none' ? p.weapon : undefined);
    const slot = item.skillSlot || 2;
    if (!tw) {
      if (getUsedInventorySlots(p) >= MAX_INVENTORY_SLOTS) {
        addFloatingText(rt, p.x + p.size / 2, p.y - 20, 'INVENTORY FULL (40/40)!', '#94a3b8', 0.9);
        return false;
      }
    } else if (hasLearnedSlot(p, tw, slot) && getSkillLevel(p, tw, slot) >= 5 && !canAddScrollToBag(p, tw, slot)) {
      const wDef = WEAPONS_CATALOG.find((w) => w.id === tw);
      addFloatingText(rt, p.x + p.size / 2, p.y - 20, `${wDef?.shortTag || 'SKILL'} MAX LV.5!`, '#c084fc', 0.9);
      return false;
    }
  }
  if (p.coins < item.cost) {
    addFloatingText(rt, p.x + p.size / 2, p.y - 20, `NEED ${item.cost}g`, '#f43f5e', 0.9);
    return false;
  }

  p.coins -= item.cost;
  soundEngine.playBoonSelect();

  if (item.kind === 'potion') {
    item.purchasedBy.push(p.id);
    p.hp = Math.min(p.maxHp, p.hp + 35);
    const prevPot = p.potions;
    p.potions = Math.min(2, p.potions + 1);
    addFloatingText(
      rt,
      p.x + p.size / 2,
      p.y - 16,
      prevPot >= 2 ? '+35 HP (BELT MAX 2 FLASKS)' : '+35 HP & +1 FLASK (MAX 2)!',
      '#34d399',
      1.15
    );
  } else if (item.kind === 'potion_pack') {
    item.purchasedBy.push(p.id);
    p.hp = Math.min(p.maxHp, p.hp + 65);
    addFloatingText(rt, p.x + p.size / 2, p.y - 16, '+65 HP SANGUINE DRAUGHT!', '#10b981', 1.15);
  } else if (item.kind === 'max_hp') {
    item.purchasedBy.push(p.id);
    p.bonusMaxHp += 20;
    p.maxHp += 20;
    p.hp = Math.min(p.maxHp, p.hp + 35);
    addFloatingText(rt, p.x + p.size / 2, p.y - 16, '+20 MAX HP!', '#f43f5e', 1.15);
  } else if (item.kind === 'skill_scroll') {
    const tw = (item.targetWeapon || 'tank_shield') as WeaponClassId;
    const slot = item.skillSlot || 2;
    item.purchasedBy.push(p.id);
    const wDef = WEAPONS_CATALOG.find((w) => w.id === tw);
    const sk = wDef?.skills[slot - 1];
    if (!hasLearnedSlot(p, tw, slot)) {
      unlockSkillSlot(p, tw, slot);
      if (p.weapon === tw) {
        p.unlockedSkillTier = getLearnedSlots(p, tw).length;
      }
      addFloatingText(
        rt,
        p.x + p.size / 2,
        p.y - 20,
        `LEARNED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}]: ${sk?.name.toUpperCase() || ''}!`,
        wDef?.accent || '#c084fc',
        1.15
      );
    } else if (addScrollToBag(rt, p, tw, slot)) {
      addFloatingText(
        rt,
        p.x + p.size / 2,
        p.y - 20,
        `STORED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}] IN BAG [I]!`,
        wDef?.accent || '#c084fc',
        1.1
      );
    } else {
      const nextLv = upgradeSkillSlot(p, tw, slot);
      if (nextLv !== null) {
        addFloatingText(
          rt,
          p.x + p.size / 2,
          p.y - 20,
          `UPGRADED ${wDef?.shortTag || ''} [${sk?.keyLabel || ''}] -> LV.${nextLv}!`,
          wDef?.accent || '#c084fc',
          1.2
        );
      }
    }
  } else if (item.kind === 'shield') {
    item.purchasedBy.push(p.id);
    p.hasShield = true;
    addFloatingText(rt, p.x + p.size / 2, p.y - 16, 'AEGIS SHIELD!', '#38bdf8', 1.15);
  } else if (item.kind === 'weapon_crate') {
    item.globalSold = true;
    const wid = item.weaponId || pickRandomWeaponId(rt, true);
    rt.weaponDrops.push({
      id: rt.nextUid++,
      weaponId: wid,
      x: p.x + p.size / 2 + 48,
      y: p.y + p.size / 2 + 12,
      size: 28,
      bob: 0,
      swapLockTimer: 0.4,
    });
    addFloatingText(rt, p.x + p.size / 2, p.y - 20, 'ARMORY WEAPON DROPPED!', '#fbbf24', 1.2);
  }
  return true;
}

function triggerSkillSlot(rt: GameRuntime, p: Player, slot: 1 | 2 | 3 | 4) {
  const cx = p.x + p.size / 2;
  const cy = p.y + p.size / 2;
  const idx = slot - 1;

  if (usesWeaponSystem(rt) && p.weapon === 'none') {
    addFloatingText(rt, cx, p.y - 14, 'FIND A WEAPON FIRST!', '#94a3b8', 0.9);
    return;
  }

  if (usesWeaponSystem(rt)) {
    if (!hasLearnedSlot(p, p.weapon as WeaponClassId, slot)) {
      const wDef = WEAPONS_CATALOG.find((w) => w.id === p.weapon);
      const sk = wDef?.skills[slot - 1];
      addFloatingText(rt, cx, p.y - 14, `LOCKED · NEED [${sk?.keyLabel || 'SCRL'}] SCROLL`, '#c084fc', 0.9);
      return;
    }
  } else if (slot > p.unlockedSkillTier) {
    addFloatingText(rt, cx, p.y - 14, `LOCKED · CLEAR STAGE (${slot}/4)`, '#c084fc', 0.9);
    return;
  }

  if (p.skillCooldowns[idx] > 0 && !rt.cheats.zeroCooldowns) {
    return;
  }

  const rawCd = p.skillMaxCooldowns[idx] || 14;
  const baseCd = slot !== 4 && p.berserkTimer > 0 ? Math.max(1.5, Math.round(rawCd * 0.55 * 10) / 10) : rawCd;
  const cd = rt.isTutorial && rt.tutorialStep === 4 ? Math.min(2.2, baseCd) : baseCd;
  p.skillCooldowns[idx] = cd;
  p.attackAnimTimer = 0.30;
  if (slot === 1) {
    p.abilityReady = false;
    p.abilityCooldownTimer = cd;
  }
  if (rt.isTutorial && rt.tutorialStep === 4) {
    rt.tutorialSkillUses++;
  }

// Tank exclusive utility: purges enemy projectiles, cursed zones, spirit bombs, telegraphs & ally Seals
function purgeEnemyEffectsInRadius(
  rt: GameRuntime,
  cx: number,
  cy: number,
  radius: number,
  shieldRadius = radius
): { purgedCount: number; cleansedCount: number } {
  let purgedCount = 0;
  let cleansedCount = 0;

  rt.bossProjectiles = rt.bossProjectiles.filter((bp) => {
    if (bp.type === 'phantom_clone') return true;
    if (Math.hypot(bp.x + bp.size / 2 - cx, bp.y + bp.size / 2 - cy) <= radius) {
      purgedCount++;
      return false;
    }
    return true;
  });

  if (rt.oniCursedZones.length > 0) {
    rt.oniCursedZones = rt.oniCursedZones.filter((z) => {
      if (Math.hypot(z.x - cx, z.y - cy) <= radius + z.radius * 0.45) {
        purgedCount++;
        return false;
      }
      return true;
    });
  }

  if (rt.oniSpiritBombs.length > 0) {
    rt.oniSpiritBombs = rt.oniSpiritBombs.filter((b) => {
      if (Math.hypot(b.x - cx, b.y - cy) <= radius) {
        purgedCount++;
        return false;
      }
      return true;
    });
  }

  rt.enemies.forEach((e) => {
    if (Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= radius) {
      if (e.type === 'charger' && e.chargeState === 'telegraph') {
        e.chargeState = 'roam';
        e.chargeTimer = 2.0;
        purgedCount++;
      }
      if (e.type === 'oni_acolyte' && (e.shootTimer || 0) < 1.2) {
        e.shootTimer = 2.6;
        purgedCount++;
      }
    }
  });

  rt.players.forEach((ally) => {
    if (ally.state !== 'alive') return;
    const d = Math.hypot(ally.x + ally.size / 2 - cx, ally.y + ally.size / 2 - cy);
    if (d <= shieldRadius) {
      if (!ally.hasShield) {
        ally.hasShield = true;
        addFloatingText(rt, ally.x + ally.size / 2, ally.y - 12, 'SHIELDED!', '#38bdf8', 0.95);
      }
      if (ally.sealed) {
        ally.sealed = false;
        ally.sealTimer = 0;
        cleansedCount++;
        addFloatingText(rt, ally.x + ally.size / 2, ally.y - 24, 'SEAL PURGED!', '#22d3ee', 1.0);
      }
    }
  });

  if (purgedCount > 0) {
    rt.score += purgedCount * 35;
  }
  return { purgedCount, cleansedCount };
}

  const fxId = p.skillEffectId || null;
  const fxCol = (fallback: string) => resolveFxColor(rt, fxId, fallback);
  const projAng = p.aimAngle !== undefined && Number.isFinite(p.aimAngle) ? p.aimAngle : p.facingAngle;
  const skillDamageMult = getSkillDamageMultiplier(
    p,
    usesWeaponSystem(rt) && p.weapon !== 'none' ? (p.weapon as WeaponClassId) : undefined,
    slot
  );

  if (usesWeaponSystem(rt)) {
    // === HOLY STAFF (RADIANT CLERIC: HEALING POOL + SINGLE-TARGET HOLLOW BEAM + MIASMA PURIFIER) ===
    if (p.weapon === 'holy_staff') {
      if (
        rt.isBossLevel &&
        (rt.boss.channelKind === 'cursed_miasma' || rt.boss.channelKind === 'blood_curse') &&
        (rt.boss.channelTimer || 0) > 0
      ) {
        registerMiasmaPurge(rt, p, true);
      }
      if (slot === 1) {
        soundEngine.playMedkit();
        rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 280, alpha: 0.9, speed: 460, color: fxCol('#fde047'), effectId: fxId });
        let count = 0;
        const healScale = skillDamageMult / WEAPON_DAMAGE_BUFF_MULT;
        const healAmt = Math.round(16 * healScale);
        rt.players.forEach((ally) => {
          if (ally.state === 'spectator') return;
          if (Math.hypot(ally.x + ally.size / 2 - cx, ally.y + ally.size / 2 - cy) <= 280) {
            if (ally.state === 'alive') {
              const prevHp = ally.hp;
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              ensurePlayerStats(p).healingDone += Math.max(0, Math.round(ally.hp - prevHp));
              count++;
              addFloatingText(rt, ally.x + ally.size / 2, ally.y - 14, `+${healAmt} HP`, '#fde047', 1.0);
              if (fxId?.startsWith('zodiac_') && ally.id !== p.id) {
                rt.deathEffects.push({
                  type: 'zodiac_link',
                  x: cx,
                  y: cy,
                  targetX: ally.x + ally.size / 2,
                  targetY: ally.y + ally.size / 2,
                  alpha: 1,
                  color: fxCol('#fde047'),
                  lifetime: 0.6,
                  maxLifetime: 0.6,
                  effectId: fxId,
                });
              }
            } else if (ally.state === 'down') {
              ally.reviveProgress = Math.min(REVIVE_TIME, ally.reviveProgress + REVIVE_TIME * 0.3);
              if (ally.reviveProgress >= REVIVE_TIME) {
                ally.state = 'alive';
                ally.hp = Math.min(ally.maxHp, Math.round(ally.maxHp * 0.5));
                ally.reviveProgress = 0;
                ally.invulnFrames = 2.0;
                ensurePlayerStats(p).revives += 1;
                soundEngine.playRevive();
              }
              count++;
              addFloatingText(rt, ally.x + ally.size / 2, ally.y - 14, '+30% REVIVE', '#34d399', 1.0);
              if (fxId?.startsWith('zodiac_') && ally.id !== p.id) {
                rt.deathEffects.push({
                  type: 'zodiac_link',
                  x: cx,
                  y: cy,
                  targetX: ally.x + ally.size / 2,
                  targetY: ally.y + ally.size / 2,
                  alpha: 1,
                  color: fxCol('#fde047'),
                  lifetime: 0.6,
                  maxLifetime: 0.6,
                  effectId: fxId,
                });
              }
            }
          }
        });
        addFloatingText(rt, cx, p.y - 24, `SANCTUARY HYMN (${count})`, '#fde047', 1.1);
      } else if (slot === 2) {
        soundEngine.playCoopResonance();
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'holy_ground',
          x: cx,
          y: cy,
          radius: 235,
          timer: 6.5,
          maxTimer: 6.5,
          tickTimer: 0.35,
          triggered: false,
          color: fxCol('#fde047'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        addFloatingText(rt, cx, p.y - 20, 'SANCTUM POOL (+6 HP)!', '#fde047', 1.18);
      } else if (slot === 3) {
        // Seraphic Retribution: Strictly single-target Hollow Light Beam on nearest foe or boss (non-AoE)
        soundEngine.playShockwave();
        const bossActive =
          rt.isBossLevel &&
          rt.boss.health > 0 &&
          rt.boss.state !== 'comic_intro' &&
          rt.boss.state !== 'phase_transition' &&
          rt.boss.state !== 'dead';
        const candidates: { x: number; y: number; dist: number; isBoss: boolean; enemyId?: number }[] = [];
        for (const e of rt.enemies) {
          const ex = e.x + e.size / 2;
          const ey = e.y + e.size / 2;
          const d = Math.hypot(ex - cx, ey - cy);
          if (d <= 540) candidates.push({ x: ex, y: ey, dist: d, isBoss: false, enemyId: e.id });
        }
        if (bossActive) {
          const bcx = rt.boss.x + rt.boss.size / 2;
          const bcy = rt.boss.y + rt.boss.size / 2;
          const bd = Math.hypot(bcx - cx, bcy - cy);
          if (bd <= 580) candidates.push({ x: bcx, y: bcy, dist: bd, isBoss: true });
        }
        candidates.sort((a, b) => a.dist - b.dist);
        const target =
          candidates[0] || {
            x: Math.max(60, Math.min(rt.arenaWidth - 60, cx + Math.cos(projAng) * 180)),
            y: Math.max(60, Math.min(rt.arenaHeight - 60, cy + Math.sin(projAng) * 180)),
            dist: 180,
            isBoss: false,
          };

        rt.screenShake = Math.max(rt.screenShake, 7);
        rt.hollowBeams.push({
          id: rt.nextUid++,
          x: target.x,
          y: target.y,
          radius: 30,
          timer: 0.56,
          maxTimer: 0.56,
          color: fxCol('#fde047'),
          effectId: fxId,
        });
        rt.energyWaves.push({
          x: target.x,
          y: target.y,
          radius: 8,
          maxRadius: 48,
          alpha: 0.85,
          speed: 260,
          color: fxCol('#fef08a'),
          effectId: fxId,
        });
        if (target.enemyId !== undefined) {
          const ei = rt.enemies.findIndex((e) => e.id === target.enemyId);
          if (ei !== -1) {
            if (!rt.enemies[ei].bladeOnly) {
              rt.enemies[ei].stunTimer = Math.max(rt.enemies[ei].stunTimer || 0, 1.1);
            }
            damageEnemy(
              rt,
              ei,
              p.id,
              resolveWeaponDamageInt(p, 3 * skillDamageMult, true),
              Math.PI / 2,
              fxCol('#fde047')
            );
          }
        } else if (target.isBoss) {
          handleBossHit(
            rt,
            p,
            false,
            Math.max(0, resolveWeaponDamageInt(p, 2 * skillDamageMult, true) - 1)
          );
          registerBossInterrupt(rt, p, 1);
        }
        addFloatingText(rt, cx, p.y - 24, 'HOLLOW BEAM (SINGLE)!', '#fde047', 1.12);
      } else {
        soundEngine.playCoopResonance();
        rt.energyWaves.push({ x: cx, y: cy, radius: 20, maxRadius: 460, alpha: 0.96, speed: 600, color: fxCol('#fde047'), effectId: fxId });
        const healScale = skillDamageMult / WEAPON_DAMAGE_BUFF_MULT;
        const reviveHeal = Math.round(24 * healScale);
        rt.players.forEach((ally) => {
          if (ally.state === 'alive') {
            const prevHp = ally.hp;
            ally.hp = Math.min(ally.maxHp, ally.hp + reviveHeal);
            ensurePlayerStats(p).healingDone += Math.max(0, Math.round(ally.hp - prevHp));
            addFloatingText(rt, ally.x + ally.size / 2, ally.y - 14, `+${reviveHeal} HP DAWN!`, '#fef08a', 1.05);
            if (fxId?.startsWith('zodiac_') && ally.id !== p.id) {
              rt.deathEffects.push({
                type: 'zodiac_link',
                x: cx,
                y: cy,
                targetX: ally.x + ally.size / 2,
                targetY: ally.y + ally.size / 2,
                alpha: 1,
                color: fxCol('#fde047'),
                lifetime: 0.72,
                maxLifetime: 0.72,
                effectId: fxId,
              });
            }
          } else if (ally.state === 'down') {
            ally.reviveProgress = Math.min(REVIVE_TIME, ally.reviveProgress + REVIVE_TIME * 0.7);
            if (ally.reviveProgress >= REVIVE_TIME) {
              ally.state = 'alive';
              ally.hp = Math.min(ally.maxHp, Math.round(ally.maxHp * 0.65));
              ally.reviveProgress = 0;
              ally.invulnFrames = 2.0;
              ensurePlayerStats(p).revives += 1;
              soundEngine.playRevive();
            }
            addFloatingText(rt, ally.x + ally.size / 2, ally.y - 14, '+70% REVIVE!', '#34d399', 1.1);
            if (fxId?.startsWith('zodiac_') && ally.id !== p.id) {
              rt.deathEffects.push({
                type: 'zodiac_link',
                x: cx,
                y: cy,
                targetX: ally.x + ally.size / 2,
                targetY: ally.y + ally.size / 2,
                alpha: 1,
                color: fxCol('#fde047'),
                lifetime: 0.72,
                maxLifetime: 0.72,
                effectId: fxId,
              });
            }
          }
        });
        addFloatingText(rt, cx, p.y - 26, 'SERAPHIC REVIVAL!', '#fde047', 1.2);
      }
      return;
    }

    // === TANK SHIELD (WIDE FRONTLINE SHIELD + ALBION-STYLE VACUUM PULL + BASTION DOME) ===
    if (p.weapon === 'tank_shield') {
      const tankSlotLv = Math.max(1, getSkillLevel(p, 'tank_shield', slot));
      const lvBonus = Math.max(0, tankSlotLv - 1);
      if (slot === 1) {
        aimTankAtThreat(rt, p);
        soundEngine.playParry();
        const wallDur = 4.0 + lvBonus * 0.4;
        const stunDur = 1.6 + lvBonus * 0.25;
        p.frontShieldTimer = wallDur;
        p.hasShield = true;
        if (p.sealed) {
          p.sealed = false;
          p.sealTimer = 0;
        }
        const sx = cx + Math.cos(p.facingAngle) * 52;
        const sy = cy + Math.sin(p.facingAngle) * 52;
        rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 280, alpha: 0.9, speed: 620, color: fxCol('#38bdf8'), effectId: fxId });
        const { purgedCount, cleansedCount } = purgeEnemyEffectsInRadius(rt, sx, sy, 155, 280);
        rt.enemies.forEach((e) => {
          if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - sx, e.y + e.size / 2 - sy) <= 165) {
            e.stunTimer = Math.max(e.stunTimer || 0, stunDur);
          }
        });
        const total = purgedCount + cleansedCount;
        addFloatingText(
          rt,
          cx,
          p.y - 18,
          total > 0 ? `FRONTLINE AEGIS ${wallDur.toFixed(1)}s (PURGED ${total})` : `FRONTLINE AEGIS (${wallDur.toFixed(1)}s)!`,
          '#38bdf8',
          1.18
        );
      } else if (slot === 2) {
        // Mobile Albion-style Tank Vacuum Pull (follows casting player smoothly for 0.82s before yanking)
        soundEngine.playCloak();
        p.invulnFrames = Math.max(p.invulnFrames, 0.35);
        p.hasShield = true;
        rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 295, alpha: 0.72, speed: 520, color: fxCol('#38bdf8'), effectId: fxId });
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'tank_vacuum',
          x: cx,
          y: cy,
          radius: 295,
          timer: 0.82,
          maxTimer: 0.82,
          tickTimer: 0.2,
          color: fxCol('#38bdf8'),
          triggered: false,
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        addFloatingText(rt, cx, p.y - 22, 'MOBILE VORTEX! (0.8s)', '#38bdf8', 1.15);
      } else if (slot === 3) {
        soundEngine.playShockwave();
        const domeDur = 4.5 + lvBonus * 0.45;
        p.fortifyTimer = domeDur;
        p.hasShield = true;
        rt.screenShake = Math.max(rt.screenShake, 14);
        rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 290, alpha: 0.96, speed: 640, color: fxCol('#22d3ee'), effectId: fxId });
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'sanctuary_dome',
          x: cx,
          y: cy,
          radius: 280,
          timer: domeDur,
          maxTimer: domeDur,
          tickTimer: 0.5,
          color: fxCol('#22d3ee'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        const { purgedCount, cleansedCount } = purgeEnemyEffectsInRadius(rt, cx, cy, 290, 280);
        const domeDmg = resolveWeaponDamageInt(p, 1 * skillDamageMult, true);
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (e && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 280) {
            if (!e.bladeOnly) e.stunTimer = Math.max(e.stunTimer || 0, 2.4 + lvBonus * 0.25);
            damageEnemy(rt, ei, p.id, domeDmg, Math.PI / 2, fxCol('#22d3ee'));
          }
        }
        if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
          if (Math.hypot(rt.boss.x + rt.boss.size / 2 - cx, rt.boss.y + rt.boss.size / 2 - cy) <= 285) {
            handleBossHit(
              rt,
              p,
              false,
              Math.max(0, resolveWeaponDamageInt(p, 1 * skillDamageMult, true) - 1)
            );
            registerBossInterrupt(rt, p, 1);
          }
        }
        const total = purgedCount + cleansedCount;
        addFloatingText(rt, cx, p.y - 20, total > 0 ? `BASTION DOME! (PURGED ${total})` : 'BASTION DOME!', '#22d3ee', 1.18);
      } else {
        soundEngine.playShockwave();
        const sancDur = 5.0 + lvBonus * 0.5;
        const colStun = 3.8 + lvBonus * 0.35;
        rt.screenShake = Math.max(rt.screenShake, 24);
        rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: 400, alpha: 0.98, speed: 700, color: fxCol('#38bdf8'), effectId: fxId });
        rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 320, alpha: 0.9, speed: 560, color: '#ffffff', effectId: fxId });
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'sanctuary_dome',
          x: cx,
          y: cy,
          radius: 345,
          timer: sancDur,
          maxTimer: sancDur,
          tickTimer: 0.5,
          color: fxCol('#38bdf8'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        const { purgedCount } = purgeEnemyEffectsInRadius(rt, cx, cy, 400, 9999);
        const colDmg = resolveWeaponDamageInt(p, 2 * skillDamageMult, true);
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (e && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 400) {
            if (!e.bladeOnly) e.stunTimer = colStun;
            damageEnemy(rt, ei, p.id, colDmg, Math.PI / 2, fxCol('#38bdf8'));
          }
        }
        if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
          if (Math.hypot(rt.boss.x + rt.boss.size / 2 - cx, rt.boss.y + rt.boss.size / 2 - cy) <= 405) {
            handleBossHit(
              rt,
              p,
              false,
              Math.max(0, resolveWeaponDamageInt(p, 2 * skillDamageMult, true) - 1)
            );
            registerBossInterrupt(rt, p, 2);
          }
        }
        addFloatingText(
          rt,
          cx,
          p.y - 22,
          purgedCount > 0 ? `COLOSSUS SANCTUARY (${purgedCount} WIPED!)` : 'COLOSSUS SANCTUARY!',
          '#38bdf8',
          1.25
        );
      }
      return;
    }

    // === ASSASSIN BLADES (100% DASH CRIT + BENEDETTA ULT SLASH TRAIL + BUFFED KUNAI) ===
    if (p.weapon === 'assassin_blades') {
      if (
        rt.isBossLevel &&
        (rt.boss.channelKind === 'emp_interrupt' || rt.boss.channelKind === 'mirage_ambush') &&
        (rt.boss.channelTimer || 0) > 0 &&
        Math.hypot(rt.boss.x + rt.boss.size / 2 - cx, rt.boss.y + rt.boss.size / 2 - cy) <= 460
      ) {
        registerBossInterrupt(rt, p, 3);
      }
      if (slot === 1) {
        soundEngine.playCloak();
        p.cloakTimer = 1.3;
        p.empoweredStrike = true;
        p.critBuffTimer = Math.max(p.critBuffTimer, 3.2);
        p.dashCooldownTimer = Math.max(0, p.dashCooldownTimer - 3.0);
        if (p.dashCooldownTimer <= 0) p.dashReady = true;
        rt.voidDecoys.push({ x: cx, y: cy, timer: 0.5, maxTimer: 0.5, color: fxCol('#a855f7'), ownerId: p.id, effectId: fxId });
        addFloatingText(rt, cx, p.y - 14, 'SHADOW EXECUTION (100% CRIT)!', '#c084fc', 1.15);
      } else if (slot === 2) {
        soundEngine.playCrescentWave();
        const kunaiFanId = rt.nextUid++;
        for (const off of [-0.34, -0.17, 0, 0.17, 0.34]) {
          const ang = projAng + off;
          rt.playerProjectiles.push({
            uid: rt.nextUid++,
            ownerId: p.id,
            kind: 'shadow_kunai',
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 15,
            dy: Math.sin(ang) * 15,
            angle: ang,
            radius: 17,
            color: fxCol('#c084fc'),
            lifetime: 0.95,
            pierce: 3,
            bossDamage: 2,
            skillDamageMult,
            effectId: fxId,
            startX: cx,
            startY: cy,
            spawnTag: `kunai_${kunaiFanId}`,
          });
        }
        addFloatingText(rt, cx, p.y - 16, p.critBuffTimer > 0 ? 'CRIT KUNAI FAN!' : 'KUNAI FAN!', '#c084fc', 1.12);
      } else if (slot === 3) {
        // Benedetta-style Ult: long invulnerable sword-intent dash leaving a rapid-slashing corridor!
        soundEngine.playShockwave();
        const startX = cx;
        const startY = cy;
        p.x = Math.max(18, Math.min(rt.arenaWidth - p.size - 18, p.x + Math.cos(projAng) * 265));
        p.y = Math.max(18, Math.min(rt.arenaHeight - p.size - 18, p.y + Math.sin(projAng) * 265));
        const endX = p.x + p.size / 2;
        const endY = p.y + p.size / 2;
        p.invulnFrames = Math.max(p.invulnFrames, 0.65);
        p.dashReady = true;
        p.dashCooldownTimer = 0;
        p.critBuffTimer = Math.max(p.critBuffTimer, 3.2);
        p.hasKnife = true;
        rt.screenShake = Math.max(rt.screenShake, 12);
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'shadow_slash_trail',
          x: startX,
          y: startY,
          x2: endX,
          y2: endY,
          radius: 76,
          timer: 2.0,
          maxTimer: 2.0,
          tickTimer: 0.08,
          color: fxCol('#e879f9'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        for (let step = 0; step < 4; step++) {
          const t = step / 3;
          const sx = startX + (endX - startX) * t;
          const sy = startY + (endY - startY) * t;
          addSlashArc(rt, sx, sy, projAng + (step % 2 === 0 ? 0.5 : -0.5), fxCol('#e879f9'), 64, fxId);
          rt.comicSlashes.push({
            x: sx,
            y: sy,
            angle: projAng + (Math.random() - 0.5) * 1.4,
            length: 130,
            alpha: 0.95,
            thickness: 3.5,
            timer: 0,
            lifetime: 0.34,
          });
        }
        rt.bossProjectiles = rt.bossProjectiles.filter(
          (bp) => bp.type === 'phantom_clone' || pointToSegmentDist(bp.x + bp.size / 2, bp.y + bp.size / 2, startX, startY, endX, endY) > 76
        );
        const trailBurst = resolveWeaponDamageInt(p, 1 * skillDamageMult, true);
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (!e) continue;
          if (pointToSegmentDist(e.x + e.size / 2, e.y + e.size / 2, startX, startY, endX, endY) <= 76 + e.size * 0.4) {
            damageEnemy(rt, ei, p.id, trailBurst, projAng, fxCol('#e879f9'), false);
          }
        }
        addFloatingText(rt, endX, p.y - 18, 'ALECTO SLASH TRAIL!', '#e879f9', 1.2);
      } else {
        soundEngine.playSurge();
        p.assassinUltCharges = 10;
        p.assassinUltTimer = 10.0;
        p.dashReady = true;
        p.dashCooldownTimer = 0;
        p.critBuffTimer = Math.max(p.critBuffTimer, 10.0);
        p.hasKnife = true;
        rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 185, alpha: 0.95, speed: 540, color: fxCol('#e879f9'), effectId: fxId });
        addFloatingText(rt, cx, p.y - 22, 'PHANTOM RUSH: 10x DASH (10s)!', '#e879f9', 1.25);
      }
      return;
    }

    // === WARRIOR GREATSWORD (HEAVY MELEE + 15s BERSERK MODE ON [F] 50s CD) ===
    if (p.weapon === 'warrior_greatsword') {
      if (slot === 1) {
        soundEngine.playCrescentWave();
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'crescent',
          x: cx,
          y: cy,
          dx: Math.cos(projAng) * 12,
          dy: Math.sin(projAng) * 12,
          angle: projAng,
          radius: 40,
          color: fxCol(p.color),
          lifetime: 1.25,
          pierce: 99,
          skillDamageMult,
          effectId: fxId,
        });
        addSlashArc(rt, cx, cy, projAng, fxCol('#ef4444'), 58, fxId);
        addFloatingText(rt, cx, p.y - 14, 'CRESCENT CLEAVE!', '#ef4444', 1.1);
      } else if (slot === 2) {
        soundEngine.playSlash(3);
        p.whirlwindTimer = 2.6;
        addFloatingText(rt, cx, p.y - 16, 'WHIRLWIND TEMPEST!', '#f87171', 1.15);
      } else if (slot === 3) {
        soundEngine.playSurge();
        rt.screenShake = Math.max(rt.screenShake, 12);
        p.bloodlustTimer = 4.5;
        p.empoweredStrike = true;
        rt.energyWaves.push({ x: cx, y: cy, radius: 12, maxRadius: 160, alpha: 0.9, speed: 460, color: fxCol('#fb923c'), effectId: fxId });
        for (const off of [-0.26, 0, 0.26]) {
          const ang = projAng + off;
          rt.playerProjectiles.push({
            uid: rt.nextUid++,
            ownerId: p.id,
            kind: 'crescent',
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 12.5,
            dy: Math.sin(ang) * 12.5,
            angle: ang,
            radius: 34,
            color: fxCol('#fb923c'),
            lifetime: 1.2,
            pierce: 99,
            skillDamageMult,
            effectId: fxId,
            startX: cx,
            startY: cy,
            spawnTag: 'warcry',
          });
        }
        addFloatingText(rt, cx, p.y - 18, 'BLOODLUST ROAR!', '#fb923c', 1.18);
      } else {
        soundEngine.playShockwave();
        rt.screenShake = Math.max(rt.screenShake, 26);
        p.berserkTimer = 15.0;
        p.empoweredStrike = true;
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          if (p.skillCooldowns[sIdx] > 0) {
            p.skillCooldowns[sIdx] = Math.round(p.skillCooldowns[sIdx] * 0.55 * 10) / 10;
          }
        }
        rt.energyWaves.push({ x: cx, y: cy, radius: 16, maxRadius: 210, alpha: 0.96, speed: 540, color: fxCol('#ef4444'), effectId: fxId });
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'cataclysm',
          x: cx,
          y: cy,
          dx: Math.cos(projAng) * 16.0,
          dy: Math.sin(projAng) * 16.0,
          angle: projAng,
          radius: 78,
          color: fxCol('#ef4444'),
          lifetime: 1.55,
          pierce: 99,
          bossDamage: 6,
          skillDamageMult,
          effectId: fxId,
          startX: cx,
          startY: cy,
          spawnTag: 'cataclysm',
        });
        for (const off of [-0.2, 0.2]) {
          const ang = projAng + off;
          rt.playerProjectiles.push({
            uid: rt.nextUid++,
            ownerId: p.id,
            kind: 'crescent',
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 14,
            dy: Math.sin(ang) * 14,
            angle: ang,
            radius: 46,
            color: fxCol('#fb923c'),
            lifetime: 1.3,
            pierce: 99,
            bossDamage: 3,
            skillDamageMult,
            effectId: fxId,
          });
        }
        const catDmg = resolveWeaponDamageInt(p, 6 * skillDamageMult, true);
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (e && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 185) {
            damageEnemy(rt, ei, p.id, catDmg, projAng, fxCol('#ef4444'));
          }
        }
        addSlashArc(rt, cx, cy, projAng, fxCol('#fde047'), 92, fxId);
        addFloatingText(rt, cx, p.y - 24, 'CATACLYSM · BERSERK MODE (15s)!', '#fde047', 1.28);
      }
      return;
    }

    // === RANGER BOW (BUFFED ARSENAL) ===
    if (p.weapon === 'ranger_bow') {
      if (slot === 1) {
        soundEngine.playSurge();
        p.overdriveTimer = 3.5;
        for (const offset of [-0.24, -0.08, 0.08, 0.24]) {
          const ang = projAng + offset;
          rt.playerProjectiles.push({
            uid: rt.nextUid++,
            ownerId: p.id,
            kind: 'ranger_arrow',
            x: cx,
            y: cy,
            dx: Math.cos(ang) * 14.5,
            dy: Math.sin(ang) * 14.5,
            angle: ang,
            radius: 17,
            color: fxCol('#34d399'),
            lifetime: 1.2,
            pierce: 2,
            skillDamageMult,
            effectId: fxId,
          });
        }
        const knife = rt.knives.find((k) => k.owner === p.id);
        if (knife && !p.hasKnife) {
          knife.x = cx - knife.size / 2;
          knife.y = cy - knife.size / 2;
        }
        addFloatingText(rt, cx, p.y - 14, 'STORM VOLLEY!', '#34d399', 1.12);
      } else if (slot === 2) {
        soundEngine.playPowerup();
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'frost_trap',
          x: cx,
          y: cy,
          radius: 165,
          timer: 6.0,
          maxTimer: 6.0,
          tickTimer: 0.35,
          color: fxCol('#38bdf8'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        addFloatingText(rt, cx, p.y - 16, 'FROST SNARE TRAP!', '#38bdf8', 1.12);
      } else if (slot === 3) {
        soundEngine.playShockwave();
        rt.screenShake = Math.max(rt.screenShake, 15);
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'sniper_arrow',
          x: cx,
          y: cy,
          dx: Math.cos(projAng) * 22.0,
          dy: Math.sin(projAng) * 22.0,
          angle: projAng,
          radius: 26,
          color: fxCol('#fde047'),
          lifetime: 1.05,
          pierce: 99,
          bossDamage: 4,
          skillDamageMult,
          effectId: fxId,
          startX: cx,
          startY: cy,
          spawnTag: 'railshot',
        });
        addFloatingText(rt, cx, p.y - 20, 'PIERCING RAILSHOT!', '#fde047', 1.24);
      } else {
        soundEngine.playCrescentWave();
        const tx = Math.max(120, Math.min(rt.arenaWidth - 120, cx + Math.cos(projAng) * 165));
        const ty = Math.max(120, Math.min(rt.arenaHeight - 120, cy + Math.sin(projAng) * 165));
        rt.skillZones.push({
          id: rt.nextUid++,
          ownerId: p.id,
          kind: 'arrow_rain',
          x: tx,
          y: ty,
          radius: 200,
          timer: 4.2,
          maxTimer: 4.2,
          tickTimer: 0.18,
          color: fxCol('#34d399'),
          effectId: fxId,
          damageMult: skillDamageMult,
        });
        addFloatingText(rt, tx, ty - 20, 'TEMPEST ARROW RAIN!', '#34d399', 1.24);
      }
      return;
    }
  }

  // === CLASSIC SOLO / 2P / BOSS RUSH HERO CLASS 4-SKILL SUPPORT ===
  if (p.heroClass === 'ronin') {
    if (slot === 1) {
      soundEngine.playCrescentWave();
      rt.playerProjectiles.push({
        uid: rt.nextUid++,
        ownerId: p.id,
        kind: 'crescent',
        x: cx,
        y: cy,
        dx: Math.cos(projAng) * 11.5,
        dy: Math.sin(projAng) * 11.5,
        angle: projAng,
        radius: 28,
        color: fxCol(p.color),
        lifetime: 1.15,
        pierce: 99,
        skillDamageMult,
        effectId: fxId,
      });
      addSlashArc(rt, cx, cy, projAng, p.color, 46, fxId);
      addFloatingText(rt, cx, p.y - 12, 'CRESCENT WAVE!', p.color, 1.0);
    } else if (slot === 2) {
      soundEngine.playSlash(3);
      p.whirlwindTimer = 2.4;
      addFloatingText(rt, cx, p.y - 14, 'BLADE WHIRL!', p.color, 1.1);
    } else if (slot === 3) {
      soundEngine.playCrescentWave();
      for (const off of [-0.24, 0, 0.24]) {
        const ang = projAng + off;
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'crescent',
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 12,
          dy: Math.sin(ang) * 12,
          angle: ang,
          radius: 30,
          color: fxCol(p.color),
          lifetime: 1.15,
          pierce: 99,
          skillDamageMult,
          effectId: fxId,
        });
      }
      addFloatingText(rt, cx, p.y - 16, 'TRIPLE GALE!', p.color, 1.15);
    } else {
      soundEngine.playShockwave();
      rt.screenShake = Math.max(rt.screenShake, 24);
      p.berserkTimer = 15.0;
      p.empoweredStrike = true;
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        if (p.skillCooldowns[sIdx] > 0) p.skillCooldowns[sIdx] = Math.round(p.skillCooldowns[sIdx] * 0.55 * 10) / 10;
      }
      rt.energyWaves.push({ x: cx, y: cy, radius: 16, maxRadius: 200, alpha: 0.96, speed: 520, color: fxCol('#ef4444'), effectId: fxId });
      rt.playerProjectiles.push({
        uid: rt.nextUid++,
        ownerId: p.id,
        kind: 'cataclysm',
        x: cx,
        y: cy,
        dx: Math.cos(projAng) * 16.0,
        dy: Math.sin(projAng) * 16.0,
        angle: projAng,
        radius: 76,
        color: fxCol('#ef4444'),
        lifetime: 1.5,
        pierce: 99,
        bossDamage: 6,
        skillDamageMult,
        effectId: fxId,
      });
      const catDmg = Math.max(6, Math.round(6 * skillDamageMult));
      for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
        const e = rt.enemies[ei];
        if (e && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 180) {
          damageEnemy(rt, ei, p.id, catDmg, projAng, fxCol('#ef4444'));
        }
      }
      addSlashArc(rt, cx, cy, projAng, fxCol('#fde047'), 90, fxId);
      addFloatingText(rt, cx, p.y - 22, 'HEAVENLY SEVER · BERSERK 15s!', '#fde047', 1.26);
    }
  } else if (p.heroClass === 'phantom') {
    if (slot === 1) {
      soundEngine.playCloak();
      p.cloakTimer = 1.4;
      p.empoweredStrike = true;
      p.critBuffTimer = Math.max(p.critBuffTimer, 3.2);
      addFloatingText(rt, cx, p.y - 12, 'SHADOW CLOAK (100% CRIT)!', '#c084fc', 1.1);
    } else if (slot === 2) {
      soundEngine.playCrescentWave();
      const pKunaiFanId = rt.nextUid++;
      for (const off of [-0.34, -0.17, 0, 0.17, 0.34]) {
        const ang = projAng + off;
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'shadow_kunai',
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 15,
          dy: Math.sin(ang) * 15,
          angle: ang,
          radius: 16,
          color: fxCol('#c084fc'),
          lifetime: 0.95,
          pierce: 3,
          bossDamage: 2,
          skillDamageMult,
          effectId: fxId,
          startX: cx,
          startY: cy,
          spawnTag: `kunai_${pKunaiFanId}`,
        });
      }
      addFloatingText(rt, cx, p.y - 14, p.critBuffTimer > 0 ? 'CRIT KUNAI SPREAD!' : 'KUNAI SPREAD!', '#c084fc', 1.12);
    } else if (slot === 3) {
      soundEngine.playShockwave();
      const startX = cx;
      const startY = cy;
      p.x = Math.max(18, Math.min(rt.arenaWidth - p.size - 18, p.x + Math.cos(projAng) * 255));
      p.y = Math.max(18, Math.min(rt.arenaHeight - p.size - 18, p.y + Math.sin(projAng) * 255));
      const endX = p.x + p.size / 2;
      const endY = p.y + p.size / 2;
      p.invulnFrames = Math.max(p.invulnFrames, 0.6);
      p.dashReady = true;
      p.dashCooldownTimer = 0;
      p.critBuffTimer = Math.max(p.critBuffTimer, 3.2);
      p.hasKnife = true;
      rt.skillZones.push({
        id: rt.nextUid++,
        ownerId: p.id,
        kind: 'shadow_slash_trail',
        x: startX,
        y: startY,
        x2: endX,
        y2: endY,
        radius: 74,
        timer: 2.0,
        maxTimer: 2.0,
        tickTimer: 0.08,
        color: fxCol('#e879f9'),
        effectId: fxId,
        damageMult: skillDamageMult,
      });
      const trailDmg = resolveWeaponDamageInt(p, 1 * skillDamageMult, p.weapon !== 'none');
      for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
        const e = rt.enemies[ei];
        if (e && pointToSegmentDist(e.x + e.size / 2, e.y + e.size / 2, startX, startY, endX, endY) <= 74 + e.size * 0.4) {
          damageEnemy(rt, ei, p.id, trailDmg, projAng, fxCol('#e879f9'), false);
        }
      }
      addFloatingText(rt, endX, p.y - 18, 'ALECTO SLASH TRAIL!', '#e879f9', 1.18);
    } else {
      soundEngine.playSurge();
      p.assassinUltCharges = 10;
      p.assassinUltTimer = 10.0;
      p.dashReady = true;
      p.dashCooldownTimer = 0;
      p.critBuffTimer = Math.max(p.critBuffTimer, 10.0);
      p.hasKnife = true;
      rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 185, alpha: 0.95, speed: 540, color: fxCol('#e879f9'), effectId: fxId });
      addFloatingText(rt, cx, p.y - 22, 'PHANTOM RUSH: 10x DASH (10s)!', '#e879f9', 1.25);
    }
  } else if (p.heroClass === 'vanguard') {
    if (slot === 1) {
      aimTankAtThreat(rt, p);
      soundEngine.playParry();
      p.frontShieldTimer = 4.0;
      p.hasShield = true;
      const sx = cx + Math.cos(p.facingAngle) * 52;
      const sy = cy + Math.sin(p.facingAngle) * 52;
      rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 280, alpha: 0.9, speed: 620, color: fxCol('#38bdf8'), effectId: fxId });
      const { purgedCount, cleansedCount } = purgeEnemyEffectsInRadius(rt, sx, sy, 155, 280);
      rt.enemies.forEach((e) => {
        if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - sx, e.y + e.size / 2 - sy) <= 165) {
          e.stunTimer = Math.max(e.stunTimer || 0, 1.6);
        }
      });
      const total = purgedCount + cleansedCount;
      addFloatingText(rt, cx, p.y - 16, total > 0 ? `VANGUARD BULWARK 4s (PURGED ${total})` : 'VANGUARD BULWARK (280px SHIELD)!', '#38bdf8', 1.15);
    } else if (slot === 2) {
      soundEngine.playCloak();
      p.invulnFrames = Math.max(p.invulnFrames, 0.35);
      p.hasShield = true;
      rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 295, alpha: 0.72, speed: 520, color: fxCol('#38bdf8'), effectId: fxId });
      rt.skillZones.push({
        id: rt.nextUid++,
        ownerId: p.id,
        kind: 'tank_vacuum',
        x: cx,
        y: cy,
        radius: 295,
        timer: 0.82,
        maxTimer: 0.82,
        tickTimer: 0.2,
        color: fxCol('#38bdf8'),
        triggered: false,
        effectId: fxId,
        damageMult: skillDamageMult,
      });
      addFloatingText(rt, cx, p.y - 20, 'MOBILE VORTEX! (0.8s)', '#38bdf8', 1.15);
    } else if (slot === 3) {
      soundEngine.playShockwave();
      p.fortifyTimer = 4.5;
      p.hasShield = true;
      rt.screenShake = Math.max(rt.screenShake, 12);
      rt.energyWaves.push({ x: cx, y: cy, radius: 12, maxRadius: 275, alpha: 0.95, speed: 560, color: fxCol('#22d3ee'), effectId: fxId });
      rt.skillZones.push({
        id: rt.nextUid++,
        ownerId: p.id,
        kind: 'sanctuary_dome',
        x: cx,
        y: cy,
        radius: 265,
        timer: 4.5,
        maxTimer: 4.5,
        tickTimer: 0.5,
        color: fxCol('#22d3ee'),
        effectId: fxId,
        damageMult: skillDamageMult,
      });
      const { purgedCount } = purgeEnemyEffectsInRadius(rt, cx, cy, 265, 265);
      rt.enemies.forEach((e) => {
        if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 265) e.stunTimer = 2.2;
      });
      if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
        if (Math.hypot(rt.boss.x + rt.boss.size / 2 - cx, rt.boss.y + rt.boss.size / 2 - cy) <= 270) {
          handleBossHit(rt, p, false, Math.max(1, Math.round(1 * skillDamageMult)));
          registerBossInterrupt(rt, p, 1);
        }
      }
      addFloatingText(rt, cx, p.y - 16, purgedCount > 0 ? `BASTION DOME! (${purgedCount} CLEARED)` : 'BASTION DOME!', '#0ea5e9', 1.15);
    } else {
      soundEngine.playShockwave();
      rt.screenShake = Math.max(rt.screenShake, 20);
      rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 360, alpha: 0.98, speed: 660, color: fxCol('#22d3ee'), effectId: fxId });
      rt.skillZones.push({
        id: rt.nextUid++,
        ownerId: p.id,
        kind: 'sanctuary_dome',
        x: cx,
        y: cy,
        radius: 330,
        timer: 5.0,
        maxTimer: 5.0,
        tickTimer: 0.5,
        color: fxCol('#38bdf8'),
        effectId: fxId,
        damageMult: skillDamageMult,
      });
      rt.bossProjectiles = rt.bossProjectiles.filter(
        (bp) => bp.type === 'phantom_clone' || Math.hypot(bp.x + bp.size / 2 - cx, bp.y + bp.size / 2 - cy) > 360
      );
      rt.players.forEach((ally) => {
        if (ally.state === 'alive' && Math.hypot(ally.x - p.x, ally.y - p.y) <= 320) ally.hasShield = true;
      });
      rt.enemies.forEach((e) => {
        if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - cx, e.y + e.size / 2 - cy) <= 360) e.stunTimer = 3.2;
      });
      if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
        if (Math.hypot(rt.boss.x + rt.boss.size / 2 - cx, rt.boss.y + rt.boss.size / 2 - cy) <= 365) {
          handleBossHit(rt, p, false, Math.max(2, Math.round(2 * skillDamageMult)));
          registerBossInterrupt(rt, p, 2);
        }
      }
      addFloatingText(rt, cx, p.y - 20, 'SKYBREAKER SLAM!', '#22d3ee', 1.25);
    }
  } else if (p.heroClass === 'volt') {
    if (slot === 1) {
      soundEngine.playSurge();
      p.overdriveTimer = 4.2;
      p.dashReady = true;
      p.dashCooldownTimer = 0;
      const knife = rt.knives.find((k) => k.owner === p.id);
      if (knife && !p.hasKnife) {
        knife.x = cx - knife.size / 2;
        knife.y = cy - knife.size / 2;
      }
      rt.energyWaves.push({ x: cx, y: cy, radius: 8, maxRadius: 120, alpha: 0.9, speed: 360, color: fxCol('#facc15'), effectId: fxId });
      addFloatingText(rt, cx, p.y - 14, 'OVERCHARGE SURGE!', '#facc15', 1.1);
    } else if (slot === 2) {
      soundEngine.playCrescentWave();
      for (const off of [-0.32, -0.16, 0, 0.16, 0.32]) {
        const ang = projAng + off;
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'arc_bolt',
          x: cx,
          y: cy,
          dx: Math.cos(ang) * 12,
          dy: Math.sin(ang) * 12,
          angle: ang,
          radius: 14,
          color: fxCol('#facc15'),
          lifetime: 1.0,
          pierce: 2,
          skillDamageMult,
          effectId: fxId,
        });
      }
      addFloatingText(rt, cx, p.y - 14, 'ARC SCATTER!', '#facc15', 1.1);
    } else if (slot === 3) {
      soundEngine.playPowerup();
      rt.skillZones.push({
        id: rt.nextUid++,
        ownerId: p.id,
        kind: 'frost_trap',
        x: cx,
        y: cy,
        radius: 150,
        timer: 5.0,
        maxTimer: 5.0,
        tickTimer: 0.35,
        color: fxCol('#facc15'),
        effectId: fxId,
        damageMult: skillDamageMult,
      });
      addFloatingText(rt, cx, p.y - 16, 'STATIC FIELD!', '#facc15', 1.15);
    } else {
      soundEngine.playShockwave();
      p.overdriveTimer = Math.max(p.overdriveTimer, 2.5);
      rt.playerProjectiles.push({
        uid: rt.nextUid++,
        ownerId: p.id,
        kind: 'sniper_arrow',
        x: cx,
        y: cy,
        dx: Math.cos(projAng) * 21,
        dy: Math.sin(projAng) * 21,
        angle: projAng,
        radius: 22,
        color: fxCol('#facc15'),
        lifetime: 1.0,
        pierce: 99,
        bossDamage: 3,
        skillDamageMult,
        effectId: fxId,
      });
      addFloatingText(rt, cx, p.y - 20, 'RAILGUN OVERLOAD!', '#fde047', 1.25);
    }
  }
}

export interface TouchInputState {
  x: number;
  y: number;
  dash: boolean;
  ability: boolean;
  skill2?: boolean;
  skill3?: boolean;
  skill4?: boolean;
  usePotion?: boolean;
  cycleWeapon?: boolean;
  selectWeaponSlot?: number;
  aimAngle?: number;
}

function updatePracticeBot(rt: GameRuntime, bot: Player, dt: number) {
  if (bot.state !== 'alive') return;
  bot.animTime += dt;
  if (bot.postDashInvulnerability > 0) bot.postDashInvulnerability -= dt;
  if (bot.invulnFrames > 0) bot.invulnFrames -= dt;
  if (bot.overdriveTimer > 0) bot.overdriveTimer -= dt;
  if (bot.cloakTimer > 0) bot.cloakTimer -= dt;
  if (bot.whirlwindTimer > 0) bot.whirlwindTimer = Math.max(0, bot.whirlwindTimer - dt);
  if (bot.fortifyTimer > 0) bot.fortifyTimer = Math.max(0, bot.fortifyTimer - dt);
  if (bot.frontShieldTimer > 0) bot.frontShieldTimer = Math.max(0, bot.frontShieldTimer - dt);
  if (bot.bloodlustTimer > 0) bot.bloodlustTimer = Math.max(0, bot.bloodlustTimer - dt);
  if (bot.potionCooldownTimer > 0) bot.potionCooldownTimer = Math.max(0, bot.potionCooldownTimer - dt);

  for (let sIdx = 0; sIdx < 4; sIdx++) {
    if (bot.skillCooldowns[sIdx] > 0) {
      bot.skillCooldowns[sIdx] = Math.max(0, bot.skillCooldowns[sIdx] - dt);
    }
  }
  bot.abilityCooldownTimer = bot.skillCooldowns[0];
  bot.abilityReady = bot.skillCooldowns[0] <= 0;

  const b = rt.boss;
  const bcx = b.x + b.size / 2;
  const bcy = b.y + b.size / 2;

  // Dynamic 1P Practice Tank AI Swap: keep a Dummy Tank whenever Player 1 swaps to a non-Tank weapon
  if (rt.numPlayers === 1 && bot.id === 2) {
    const human = rt.players[0];
    if (human && human.weapon !== 'tank_shield' && bot.weapon !== 'tank_shield') {
      switchPracticeWeapon(rt, 2, 'tank_shield');
    } else if (human && human.weapon === 'tank_shield' && bot.weapon === 'tank_shield') {
      switchPracticeWeapon(rt, 2, 'ranger_bow');
    }
  }

  const tankAlly = rt.players.find(
    (pl) => pl.state === 'alive' && pl.id !== bot.id && pl.weapon === 'tank_shield'
  );
  const human = rt.players.find((pl) => pl.id === 1 && pl.state === 'alive');

  let targetX = rt.arenaWidth * 0.5 + Math.sin(rt.elapsedSeconds * 1.15 + bot.id * 2.1) * 190;
  let targetY = rt.arenaHeight * 0.72 + Math.cos(rt.elapsedSeconds * 0.8 + bot.id) * 35;

  if (b.channelKind === 'cursed_floor') {
    const sx = b.channelSafeX ?? rt.arenaWidth / 2;
    const sy = b.channelSafeY ?? rt.arenaHeight * 0.66;
    if (bot.weapon === 'tank_shield') {
      const angBoss = Math.atan2(bcy - sy, bcx - sx);
      targetX = sx + Math.cos(angBoss) * 34;
      targetY = sy + Math.sin(angBoss) * 34;
    } else if (tankAlly && Math.hypot(tankAlly.x + tankAlly.size / 2 - sx, tankAlly.y + tankAlly.size / 2 - sy) <= 130) {
      const tcx = tankAlly.x + tankAlly.size / 2;
      const tcy = tankAlly.y + tankAlly.size / 2;
      const angFromBoss = Math.atan2(tcy - bcy, tcx - bcx);
      targetX = tcx + Math.cos(angFromBoss) * (bot.id === 2 ? 42 : 54) + (bot.id === 2 ? -14 : 14);
      targetY = tcy + Math.sin(angFromBoss) * (bot.id === 2 ? 42 : 54);
    } else {
      targetX = sx + (bot.id === 2 ? -22 : 22);
      targetY = sy + 14;
    }
  } else if (b.channelKind === 'siege_beam') {
    if (bot.weapon === 'tank_shield' && human) {
      const hcx = human.x + human.size / 2;
      const hcy = human.y + human.size / 2;
      const angBossToHuman = Math.atan2(hcy - bcy, hcx - bcx);
      targetX = hcx - Math.cos(angBossToHuman) * 58;
      targetY = hcy - Math.sin(angBossToHuman) * 58;
    } else if (tankAlly) {
      const tcx = tankAlly.x + tankAlly.size / 2;
      const tcy = tankAlly.y + tankAlly.size / 2;
      const angFromBoss = Math.atan2(tcy - bcy, tcx - bcx);
      targetX = tcx + Math.cos(angFromBoss) * 44 + (bot.id === 2 ? -16 : 16);
      targetY = tcy + Math.sin(angFromBoss) * 44;
    } else {
      targetX = rt.arenaWidth * (bot.id === 2 ? 0.25 : 0.75);
      targetY = rt.arenaHeight * 0.76;
    }
  } else if (b.channelKind === 'hunter_mark') {
    const marked = rt.players.find((pl) => pl.id === b.channelTargetPlayerId && pl.state === 'alive');
    if (bot.weapon === 'tank_shield' && marked) {
      const mcx = marked.x + marked.size / 2;
      const mcy = marked.y + marked.size / 2;
      const angBossToMarked = Math.atan2(mcy - bcy, mcx - bcx);
      targetX = mcx - Math.cos(angBossToMarked) * 54;
      targetY = mcy - Math.sin(angBossToMarked) * 54;
    } else if (tankAlly) {
      const tcx = tankAlly.x + tankAlly.size / 2;
      const tcy = tankAlly.y + tankAlly.size / 2;
      const angFromBoss = Math.atan2(tcy - bcy, tcx - bcx);
      targetX = tcx + Math.cos(angFromBoss) * 44;
      targetY = tcy + Math.sin(angFromBoss) * 44;
    }
  } else if (b.channelKind === 'gravity_storm') {
    const curAng = Math.atan2(bot.y - bcy, bot.x - bcx);
    targetX = bcx + Math.cos(curAng) * 420;
    targetY = bcy + Math.sin(curAng) * 420;
  } else if (b.channelKind === 'bow_weakpoint' || b.channelKind === 'sky_battery') {
    const awayAng = Math.atan2(bot.y + bot.size / 2 - bcy, bot.x + bot.size / 2 - bcx);
    targetX = bcx + Math.cos(awayAng) * 280;
    targetY = bcy + Math.sin(awayAng) * 280;
  } else if (b.channelKind === 'emp_interrupt' || b.channelKind === 'mirage_ambush') {
    if (bot.weapon === 'assassin_blades') {
      targetX = bcx;
      targetY = bcy + 95;
      if (Math.hypot(bcx - (bot.x + bot.size / 2), bcy - (bot.y + bot.size / 2)) <= 260 && bot.skillCooldowns[0] <= 0) {
        bot.skillCooldowns[0] = 4;
        registerBossInterrupt(rt, bot, 3);
      }
    } else {
      targetX = bcx + (bot.id === 2 ? -140 : 140);
      targetY = bcy + 140;
    }
  } else if (b.channelKind === 'abyss_tether' && b.channelTetherPair) {
    const [idA, idB] = b.channelTetherPair;
    if (bot.id === idA || bot.id === idB) {
      const otherId = bot.id === idA ? idB : idA;
      const other = rt.players.find((pl) => pl.id === otherId && pl.state === 'alive');
      if (other) {
        const ocx = other.x + other.size / 2;
        const ocy = other.y + other.size / 2;
        const awayAng = Math.atan2(bot.y + bot.size / 2 - ocy, bot.x + bot.size / 2 - ocx);
        targetX = ocx + Math.cos(awayAng) * 430;
        targetY = ocy + Math.sin(awayAng) * 430;
      }
    } else if (bot.weapon === 'tank_shield') {
      const partner = rt.players.find((pl) => (pl.id === idA || pl.id === idB) && pl.state === 'alive');
      if (partner) {
        targetX = partner.x + partner.size / 2;
        targetY = partner.y + partner.size / 2;
      }
    }
  } else if (b.channelKind === 'demon_seal_purge') {
    const sealedAlly = rt.players.find((pl) => pl.state === 'alive' && pl.sealed && pl.id !== bot.id);
    if (sealedAlly) {
      targetX = sealedAlly.x + sealedAlly.size / 2;
      targetY = sealedAlly.y + sealedAlly.size / 2;
    }
  } else if (b.channelKind === 'meteor_soak') {
    targetX = (b.channelSafeX ?? rt.arenaWidth * 0.5) + (bot.id === 2 ? -24 : 24);
    targetY = (b.channelSafeY ?? rt.arenaHeight * 0.7) + 12;
  }

  const dx = targetX - (bot.x + bot.size / 2);
  const dy = targetY - (bot.y + bot.size / 2);
  const dist = Math.hypot(dx, dy);
  if (dist > 8) {
    const baseSpd = bot.speed * 1.05;
    const step = Math.min(dist, baseSpd * (dt * 60));
    bot.vx = (dx / dist) * Math.min(baseSpd, dist);
    bot.vy = (dy / dist) * Math.min(baseSpd, dist);
    bot.x += (dx / dist) * step;
    bot.y += (dy / dist) * step;
  } else {
    bot.vx = 0;
    bot.vy = 0;
  }
  bot.x = Math.max(16, Math.min(rt.arenaWidth - bot.size - 16, bot.x));
  bot.y = Math.max(16, Math.min(rt.arenaHeight - bot.size - 16, bot.y));
  bot.facingAngle = Math.atan2(bcy - (bot.y + bot.size / 2), bcx - (bot.x + bot.size / 2));

  // Auto-break ally Seals on touch in demon_seal_purge
  if (b.channelKind === 'demon_seal_purge') {
    rt.players.forEach((ally) => {
      if (ally.state === 'alive' && ally.sealed && ally.id !== bot.id) {
        if (Math.hypot(ally.x + ally.size / 2 - (bot.x + bot.size / 2), ally.y + ally.size / 2 - (bot.y + bot.size / 2)) < bot.size * 1.45) {
          ally.sealed = false;
          ally.sealTimer = 0;
          soundEngine.playRevive();
          addFloatingText(rt, ally.x + ally.size / 2, ally.y - 16, 'BOT BROKE SEAL!', '#34d399', 1.1);
        }
      }
    });
  }

  // Smart Tank Bot raises [E] Front Shield during teamwork danger windows
  if (bot.weapon === 'tank_shield' && bot.skillCooldowns[0] <= 0 && bot.frontShieldTimer <= 0.1) {
    const dangerChannel =
      b.channelKind === 'cursed_floor' ||
      b.channelKind === 'siege_beam' ||
      b.channelKind === 'hunter_mark' ||
      b.channelKind === 'gravity_storm' ||
      b.channelKind === 'meteor_soak' ||
      b.channelKind === 'demon_seal_purge';
    if (dangerChannel && dist < 85) {
      bot.vx = 0;
      bot.vy = 0;
      triggerSkillSlot(rt, bot, 1);
    }
  }

  if (bot.weapon === 'holy_staff' && bot.skillCooldowns[0] <= 0) {
    const hurtAlly = rt.players.some(
      (pl) => pl.state === 'alive' && pl.hp < pl.maxHp * 0.85
    );
    if (hurtAlly || b.channelKind === 'cursed_miasma' || b.channelKind === 'blood_curse') {
      triggerSkillSlot(rt, bot, 1);
    }
  }

  if (
    bot.weapon === 'warrior_greatsword' &&
    bot.skillCooldowns[0] <= 0 &&
    (b.channelKind === 'iron_carapace' || b.channelKind === 'obsidian_phalanx')
  ) {
    triggerSkillSlot(rt, bot, 1);
  }
}

function updatePlayer(
  rt: GameRuntime,
  p: Player,
  dt: number,
  keys: Record<string, boolean>,
  controls: ControlsConfig['p1'],
  touchInput?: TouchInputState
) {
  if (p.state !== 'alive') return;
  p.animTime += dt;
  if (p.attackAnimTimer && p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
  if (p.hurtAnimTimer && p.hurtAnimTimer > 0) p.hurtAnimTimer = Math.max(0, p.hurtAnimTimer - dt);
  if (p.postDashInvulnerability > 0) p.postDashInvulnerability -= dt;
  if (p.invulnFrames > 0) p.invulnFrames -= dt;
  if (p.overdriveTimer > 0) p.overdriveTimer -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
  if (p.cloakTimer > 0) p.cloakTimer -= dt;
  if (p.bladeHealCd > 0) p.bladeHealCd = Math.max(0, p.bladeHealCd - dt);
  if (p.whirlwindTimer > 0) p.whirlwindTimer = Math.max(0, p.whirlwindTimer - dt);
  if (p.fortifyTimer > 0) p.fortifyTimer = Math.max(0, p.fortifyTimer - dt);
  if (p.frontShieldTimer > 0) p.frontShieldTimer = Math.max(0, p.frontShieldTimer - dt);
  if (p.bloodlustTimer > 0) p.bloodlustTimer = Math.max(0, p.bloodlustTimer - dt);
  if (p.chargeTimer > 0) p.chargeTimer = Math.max(0, p.chargeTimer - dt);
  if (p.critBuffTimer > 0) p.critBuffTimer = Math.max(0, p.critBuffTimer - dt);
  if (p.berserkTimer > 0) p.berserkTimer = Math.max(0, p.berserkTimer - dt);
  if (p.assassinUltTimer > 0) {
    p.assassinUltTimer = Math.max(0, p.assassinUltTimer - dt);
    if (p.assassinUltTimer <= 0) {
      p.assassinUltCharges = 0;
      if (p.assassinUltBladeGranted) {
        p.assassinUltBladeGranted = false;
        if (p.hasKnife && !rt.cheats.alwaysArmed) {
          p.hasKnife = false;
          repositionKnifeForPlayer(rt, p);
        }
      }
      addFloatingText(rt, p.x + p.size / 2, p.y - 16, 'PHANTOM RUSH EXPIRED', '#a855f7', 0.95);
    }
  }
  p.aimAngle = touchInput?.aimAngle !== undefined && Number.isFinite(touchInput.aimAngle) ? touchInput.aimAngle : undefined;
  if (p.potionCooldownTimer > 0) p.potionCooldownTimer = Math.max(0, p.potionCooldownTimer - dt);
  if (p.swapCooldownTimer > 0) p.swapCooldownTimer = Math.max(0, p.swapCooldownTimer - dt);

  // Forbidden Cheat Overrides
  if (rt.cheats.zeroCooldowns) {
    p.dashReady = true;
    p.dashCooldownTimer = 0;
    p.dash2Ready = true;
    p.dash2CooldownTimer = 0;
    p.abilityReady = true;
    p.abilityCooldownTimer = 0;
    p.skillCooldowns = [0, 0, 0, 0];
    p.weaponCooldowns = {};
    p.tankShieldReady = true;
    p.shieldRegenTimer = 0;
  }
  if (rt.cheats.alwaysArmed) {
    p.hasKnife = true;
  }
  if (rt.cheats.permanentOverdrive) {
    p.overdriveTimer = Math.max(p.overdriveTimer, 1.5);
  }
  if (rt.cheats.vitalityRegen) {
    p.hp = Math.min(p.maxHp, p.hp + 25 * dt);
  }

  // Vanguard / Tank Shield passive shield regen (keeps ticking even if unarmed/swapped)
  const hasShieldRegen = (!usesWeaponSystem(rt) && p.heroClass === 'vanguard') || p.weapon === 'tank_shield';
  if (!p.hasShield && p.shieldRegenTimer > 0) {
    p.shieldRegenTimer -= dt;
    if (p.shieldRegenTimer <= 0) {
      p.shieldRegenTimer = 0;
      p.tankShieldReady = true;
      if (hasShieldRegen) {
        p.hasShield = true;
        soundEngine.playPowerup();
        addFloatingText(rt, p.x + p.size / 2, p.y - 12, 'SHIELD RECHARGED', '#38bdf8', 0.95);
      }
    }
  } else if (hasShieldRegen && !p.hasShield && p.shieldRegenTimer <= 0) {
    p.shieldRegenTimer = p.weapon === 'tank_shield' ? 26 : 24;
  }

  const isVoidP2 = rt.bossType === 'void' && rt.isBossLevel && rt.boss.phase === 2;
  if (isVoidP2 && !p.dash2Active) {
    p.dash2Active = true;
    p.dash2Ready = true;
  }

  const allowArrowMirror = rt.numPlayers === 1 || (!rt.isLocalCoop && usesWeaponSystem(rt));
  const mirrorAllowed = (mirrorKey: string, actionKey: string): boolean => {
    if (!allowArrowMirror || touchInput) return false;
    const boundElsewhere =
      controls.up === mirrorKey ||
      controls.down === mirrorKey ||
      controls.left === mirrorKey ||
      controls.right === mirrorKey ||
      controls.dash === mirrorKey ||
      controls.ability === mirrorKey ||
      controls.skill2 === mirrorKey ||
      controls.skill3 === mirrorKey ||
      controls.skill4 === mirrorKey ||
      controls.potion === mirrorKey ||
      controls.bag === mirrorKey;
    return !boundElsewhere || actionKey === mirrorKey;
  };
  const upPressed = !!keys[controls.up] || (mirrorAllowed('arrowup', controls.up) && !!keys['arrowup']);
  const downPressed = !!keys[controls.down] || (mirrorAllowed('arrowdown', controls.down) && !!keys['arrowdown']);
  const leftPressed = !!keys[controls.left] || (mirrorAllowed('arrowleft', controls.left) && !!keys['arrowleft']);
  const rightPressed = !!keys[controls.right] || (mirrorAllowed('arrowright', controls.right) && !!keys['arrowright']);
  const dashPressed =
    !!keys[controls.dash] ||
    !!touchInput?.dash ||
    (mirrorAllowed('shift', controls.dash) && !!keys['shift']) ||
    (mirrorAllowed('enter', controls.dash) && !!keys['enter']);
  const abilityPressed =
    !!keys[controls.ability] ||
    !!touchInput?.ability ||
    (mirrorAllowed('1', controls.ability) && !!keys['1']);
  const skill2Pressed =
    !!touchInput?.skill2 ||
    !!keys[controls.skill2] ||
    (mirrorAllowed('2', controls.skill2) && !!keys['2']);
  const skill3Pressed =
    !!touchInput?.skill3 ||
    !!keys[controls.skill3] ||
    (mirrorAllowed('3', controls.skill3) && !!keys['3']);
  const skill4Pressed =
    !!touchInput?.skill4 ||
    !!keys[controls.skill4] ||
    (mirrorAllowed('4', controls.skill4) && !!keys['4']);
  const potionPressed =
    !!touchInput?.usePotion ||
    !!keys[controls.potion] ||
    (mirrorAllowed('h', controls.potion) && !!keys['h']);

  if (p.sealed) {
    if (!rt.isBossLevel || rt.boss.health <= 0 || rt.boss.state === 'dead') {
      p.sealed = false;
      p.sealTimer = 0;
    } else {
      p.dashImmune = false;
      p.dashTimeLeft = 0;
      p.dashTrail.forEach((t) => (t.alpha -= dt * 3));
      p.dashTrail = p.dashTrail.filter((t) => t.alpha > 0);
      const hasUnsealedBuddy = rt.players.some((op) => op.id !== p.id && op.state === 'alive' && !op.sealed);
      if ((rt.numPlayers === 1 || !hasUnsealedBuddy) && dashPressed && !p._lastDashPressed) {
        p.sealTimer -= 0.5;
        addFloatingText(rt, p.x + p.size / 2, p.y - 10, 'STRUGGLE!', '#fbbf24', 0.85);
        if (p.sealTimer <= 0) {
          p.sealed = false;
          p.sealTimer = 0;
          addFloatingText(rt, p.x + p.size / 2, p.y - 14, 'SEAL BROKEN!', '#34d399', 1.1);
        }
      }
      p._lastDashPressed = dashPressed;
      p._lastAbilityPressed = abilityPressed;
      p._lastSkill2Pressed = skill2Pressed;
      p._lastSkill3Pressed = skill3Pressed;
      p._lastSkill4Pressed = skill4Pressed;
      if (rt.numPlayers >= 2) {
        const other = rt.players.find((op) => op.id !== p.id && op.state === 'alive' && !op.sealed);
        if (other) {
          const dist = Math.hypot(other.x + other.size / 2 - (p.x + p.size / 2), other.y + other.size / 2 - (p.y + p.size / 2));
          if (dist < p.size * 1.35) {
            p.sealed = false;
            p.sealTimer = 0;
            soundEngine.playRevive();
            addFloatingText(rt, p.x + p.size / 2, p.y - 14, 'SEAL BROKEN!', '#34d399', 1.15);
          }
        }
      }
      return;
    }
  }

  let dirX = (rightPressed ? 1 : 0) - (leftPressed ? 1 : 0);
  let dirY = (downPressed ? 1 : 0) - (upPressed ? 1 : 0);
  if (dirX === 0 && dirY === 0 && touchInput && (touchInput.x !== 0 || touchInput.y !== 0)) {
    dirX = touchInput.x;
    dirY = touchInput.y;
  }
  if (dirX !== 0 || dirY !== 0) {
    const len = Math.sqrt(dirX * dirX + dirY * dirY);
    if (len > 0) {
      dirX /= len;
      dirY /= len;
    }
    p.facingAngle = Math.atan2(dirY, dirX);
    p.dashDirX = dirX;
    p.dashDirY = dirY;
  }

  // Trigger Weapon Swap or Skill 1 on [E] (Merchant Shop modal handled cleanly in UI on [E])
  if (abilityPressed && !p._lastAbilityPressed) {
    const pcx = p.x + p.size / 2;
    const pcy = p.y + p.size / 2;
    let interacted = false;

    const nearMerchant =
      rt.isOnlineCampaign &&
      rt.shopNpc &&
      Math.hypot(rt.shopNpc.x - pcx, rt.shopNpc.y - pcy) <= 95;
    if (nearMerchant) {
      interacted = true;
    }

    const nearChest =
      rt.isOnlineCampaign && rt.chests.length > 0
        ? rt.chests.reduce<{ chest: ChestDrop; dist: number } | null>((best, ch) => {
            const d = Math.hypot(ch.x - pcx, ch.y - pcy);
            if (d <= 58 && (!best || d < best.dist)) return { chest: ch, dist: d };
            return best;
          }, null)
        : null;

    const nearDrop =
      rt.isOnlineCampaign && rt.weaponDrops.length > 0
        ? rt.weaponDrops.reduce<{ idx: number; drop: WeaponDrop; dist: number } | null>((best, w, idx) => {
            if (w.swapLockTimer > 0) return best;
            const d = Math.hypot(w.x - pcx, w.y - pcy);
            if (d <= 48 && (!best || d < best.dist)) return { idx, drop: w, dist: d };
            return best;
          }, null)
        : null;

    // Prioritize weapon pickup/swap when standing directly over a drop under/near a chest or closer to the drop
    const pickWeaponFirst =
      !interacted &&
      nearDrop !== null &&
      (!nearChest ||
        p.weapon === 'none' ||
        nearDrop.dist <= 36 ||
        nearDrop.dist <= nearChest.dist + 8 ||
        nearChest.chest.opened);

    if (pickWeaponFirst && nearDrop) {
      rt.weaponDrops.splice(nearDrop.idx, 1);
      equipWeapon(rt, p, nearDrop.drop.weaponId, { x: nearDrop.drop.x, y: nearDrop.drop.y });
      interacted = true;
    } else if (!interacted && nearChest) {
      if (!nearChest.chest.opened) {
        nearChest.chest.opened = true;
        nearChest.chest.openAnim = 0;
        nearChest.chest.lootSpawned = false;
        soundEngine.playUiClick();
      }
      interacted = true;
    }

    if (!interacted && p.skillCooldowns[0] <= 0) {
      triggerSkillSlot(rt, p, 1);
    }
  }
  p._lastAbilityPressed = abilityPressed;

  // Trigger Skills 2 / 3 / 4 ([Q] / [R] / [F])
  if (skill2Pressed && !p._lastSkill2Pressed) {
    triggerSkillSlot(rt, p, 2);
  }
  p._lastSkill2Pressed = skill2Pressed;

  if (skill3Pressed && !p._lastSkill3Pressed) {
    triggerSkillSlot(rt, p, 3);
  }
  p._lastSkill3Pressed = skill3Pressed;

  if (skill4Pressed && !p._lastSkill4Pressed) {
    triggerSkillSlot(rt, p, 4);
  }
  p._lastSkill4Pressed = skill4Pressed;

  // Trigger Crimson Flask [C/H]
  if (potionPressed && !p._lastPotionPressed) {
    usePlayerPotion(rt, p);
  }
  p._lastPotionPressed = potionPressed;

  // Trigger Dash
  if (dashPressed && !p._lastDashPressed) {
    const triggerDash = (isSecond: boolean, isUltCharge = false) => {
      if (isUltCharge) {
        p.assassinUltCharges = Math.max(0, p.assassinUltCharges - 1);
        p.hasKnife = true;
        p.assassinUltBladeGranted = true;
        p.dashReady = true;
        p.dashCooldownTimer = 0;
        soundEngine.playBladePickup();
        addFloatingText(rt, p.x + p.size / 2, p.y - 28, `BLADE + (${p.assassinUltCharges}x LEFT)`, '#c084fc', 0.95);
      } else if (isSecond) {
        p.dash2Ready = false;
        p.dash2CooldownTimer = hasBoon(rt, 'phantom_step') ? p.dashCooldown * 0.75 : p.dashCooldown;
      } else {
        p.dashReady = false;
        p.dashCooldownTimer = p.dashCooldown;
      }
      p.dashImmune = true;
      p.dashTimeLeft = p.dashTime;
      p.usingDash2 = isSecond;
      p.grazedIds.clear();
      soundEngine.playDash();

      if ((!usesWeaponSystem(rt) && p.heroClass === 'phantom') || p.weapon === 'assassin_blades') {
        p.hasKnife = true;
        p.critBuffTimer = Math.max(p.critBuffTimer, 3.2);
        if (!isUltCharge) {
          soundEngine.playBladePickup();
          addFloatingText(rt, p.x + p.size / 2, p.y - 16, 'BLADE + KUNAI CRIT!', '#e879f9', 0.96);
        }
        rt.voidDecoys.push({
          x: p.x + p.size / 2,
          y: p.y + p.size / 2,
          timer: 0.55,
          maxTimer: 0.55,
          color: resolveFxColor(rt, p.skillEffectId, '#a855f7'),
          ownerId: p.id,
          effectId: p.skillEffectId || null,
        });
      }
      if (p.weapon === 'ranger_bow') {
        const snapAng = p.aimAngle !== undefined && Number.isFinite(p.aimAngle) ? p.aimAngle : p.facingAngle;
        rt.playerProjectiles.push({
          uid: rt.nextUid++,
          ownerId: p.id,
          kind: 'ranger_arrow',
          x: p.x + p.size / 2,
          y: p.y + p.size / 2,
          dx: Math.cos(snapAng) * 14.5,
          dy: Math.sin(snapAng) * 14.5,
          angle: snapAng,
          radius: 15,
          color: resolveFxColor(rt, p.skillEffectId, '#34d399'),
          lifetime: 0.95,
          pierce: 2,
          effectId: p.skillEffectId || null,
        });
      }
    };

    if (p.assassinUltTimer > 0 && p.assassinUltCharges > 0 && !p.dashImmune) {
      triggerDash(false, true);
    } else if (p.dashReady) {
      triggerDash(false, false);
    } else if (p.dash2Active && p.dash2Ready) {
      triggerDash(true, false);
    }
  }
  p._lastDashPressed = dashPressed;

  const speedMult =
    (p.overdriveTimer > 0 ? 1.32 : 1.0) *
    (p.cloakTimer > 0 ? 1.26 : 1.0) *
    (p.bloodlustTimer > 0 ? 1.3 : 1.0) *
    (p.berserkTimer > 0 ? 1.18 : 1.0) *
    (p.fortifyTimer > 0 ? 0.88 : 1.0);

  if (p.chargeTimer > 0) {
    const chargeSpeed = 16.5;
    p.vx = p.dashDirX * chargeSpeed;
    p.vy = p.dashDirY * chargeSpeed;
    p.x += p.vx * (dt * 60);
    p.y += p.vy * (dt * 60);
    if (p.dashTrail.length < 10) {
      p.dashTrail.push({ x: p.x, y: p.y, alpha: 0.75, color: resolveFxColor(rt, p.skillEffectId, '#38bdf8'), angle: p.facingAngle });
    }
  } else if (p.dashImmune && p.dashTimeLeft > 0) {
    const ds = 18.0 * (p.overdriveTimer > 0 ? 1.15 : 1.0);
    const moveX = dirX !== 0 || dirY !== 0 ? dirX : p.dashDirX;
    const moveY = dirX !== 0 || dirY !== 0 ? dirY : p.dashDirY;
    p.x += moveX * ds * (dt * 60);
    p.y += moveY * ds * (dt * 60);
    p.vx = moveX * ds;
    p.vy = moveY * ds;
    if (p.dashTrail.length < 10) {
      p.dashTrail.push({ x: p.x, y: p.y, alpha: 0.85, color: resolveFxColor(rt, p.skillEffectId, p.color), angle: p.facingAngle });
    }
    p.dashTimeLeft -= dt;
    if (p.dashTimeLeft <= 0) {
      p.dashImmune = false;
      p.postDashInvulnerability = hasBoon(rt, 'phantom_step') ? 0.36 : 0.25;
    }
  } else {
    // Deterministic guard so dashImmune can never linger if dashTimeLeft <= 0
    if (p.dashImmune && p.dashTimeLeft <= 0) {
      p.dashImmune = false;
    }
    const moveSpeed = p.speed * speedMult;
    p.vx = dirX * moveSpeed;
    p.vy = dirY * moveSpeed;
    p.x += p.vx * (dt * 60);
    p.y += p.vy * (dt * 60);
  }

  clampPlayerToArenaAndHallways(p, rt.arenaWidth, rt.arenaHeight, rt.gates);

  if (rt.eclipsePrison && rt.eclipsePrison.targetPlayerId === p.id) {
    const px = p.x + p.size / 2;
    const py = p.y + p.size / 2;
    const dxC = px - rt.eclipsePrison.x;
    const dyC = py - rt.eclipsePrison.y;
    const dC = Math.hypot(dxC, dyC);
    const maxR = 22;
    if (dC > maxR && dC > 0) {
      p.x = rt.eclipsePrison.x + (dxC / dC) * maxR - p.size / 2;
      p.y = rt.eclipsePrison.y + (dyC / dC) * maxR - p.size / 2;
    }
  }

  const baseCdRate = (p.overdriveTimer > 0 ? 1.8 : 1.0) * (p.bloodlustTimer > 0 ? 1.45 : 1.0) * dt;
  const cdRate = baseCdRate * (p.berserkTimer > 0 ? 1.25 : 1.0);
  if (!p.dashReady) {
    p.dashCooldownTimer -= cdRate;
    if (p.dashCooldownTimer <= 0) {
      p.dashCooldownTimer = 0;
      p.dashReady = true;
    }
  }
  if (isVoidP2 && !p.dash2Ready && p.dash2CooldownTimer > 0) {
    p.dash2CooldownTimer -= cdRate;
    if (p.dash2CooldownTimer <= 0) {
      p.dash2CooldownTimer = 0;
      p.dash2Ready = true;
    }
  }
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    if (p.skillCooldowns[sIdx] > 0) {
      const slotRate = sIdx === 3 ? baseCdRate : cdRate;
      p.skillCooldowns[sIdx] = Math.max(0, p.skillCooldowns[sIdx] - slotRate);
    }
  }
  if (p.weaponCooldowns) {
    for (const wKey of Object.keys(p.weaponCooldowns) as WeaponClassId[]) {
      const cds = p.weaponCooldowns[wKey];
      if (!cds) continue;
      if (wKey === p.weapon) {
        cds[0] = p.skillCooldowns[0];
        cds[1] = p.skillCooldowns[1];
        cds[2] = p.skillCooldowns[2];
        cds[3] = p.skillCooldowns[3];
      } else {
        for (let i = 0; i < 4; i++) {
          if (cds[i] > 0) cds[i] = Math.max(0, cds[i] - cdRate);
        }
      }
    }
  }
  p.abilityCooldownTimer = p.skillCooldowns[0];
  p.abilityReady = (!usesWeaponSystem(rt) || p.weapon !== 'none') && p.skillCooldowns[0] <= 0;

  for (let ti = p.dashTrail.length - 1; ti >= 0; ti--) {
    p.dashTrail[ti].alpha -= dt * 4.2;
    if (p.dashTrail[ti].alpha <= 0) p.dashTrail.splice(ti, 1);
  }
}

function handleBossHit(
  rt: GameRuntime,
  player: Player,
  consumeKnife = true,
  bonusDamage = 0,
  isBowAttack = false,
  isKunaiAttack = false
): 'hit' | 'phase_transition' | 'dead' {
  const b = rt.boss;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const tw = getTeamworkDiffScale(rt);
  const isWeakened = b.state === 'weakened';
  const wasEmpowered = player.empoweredStrike;
  const isAssassin =
    player.weapon === 'assassin_blades' || (!usesWeaponSystem(rt) && player.heroClass === 'phantom');
  const isAssassinCrit = player.critBuffTimer > 0 && isAssassin;
  const rawBladeDmg = consumeKnife ? (isAssassin ? 1 : 2) : 1;
  const scaledBladeDmg =
    consumeKnife && player.weapon !== 'none'
      ? resolveWeaponDamageInt(player, rawBladeDmg * WEAPON_DAMAGE_BUFF_MULT, true)
      : rawBladeDmg;
  let baseDmg =
    scaledBladeDmg +
    (hasBoon(rt, 'berserker_blade') ? 1 : 0) +
    bonusDamage;
  if (wasEmpowered) {
    baseDmg += isAssassin && !isKunaiAttack ? 1 : consumeKnife ? 2 : 1;
    player.empoweredStrike = false;
  }
  if (isAssassinCrit) {
    if (isKunaiAttack) {
      baseDmg = Math.max(baseDmg + 1, Math.round(baseDmg * 1.75));
    } else {
      baseDmg = Math.max(baseDmg, Math.round(baseDmg * 1.2));
    }
  }

  const aliveCoopCount = rt.players.filter((pl) => pl.state === 'alive').length;

  // Anti-Cheese Enforcement: basic Blade Orbs (consumeKnife === true) do NOT break role/skill boss channels!
  if (consumeKnife && b.channelKind === 'mirage_ambush' && (b.channelTimer || 0) > 0) {
    soundEngine.playArmorClang();
    damagePlayer(rt, player, Math.max(6, Math.round(18 * tw.dmgMult)));
    addFloatingText(rt, player.x + player.size / 2, player.y - 20, 'PARRIED! USE SKILLS!', '#e879f9', 1.15);
  } else if (
    consumeKnife &&
    (b.channelKind === 'bow_weakpoint' || b.channelKind === 'sky_battery') &&
    (b.channelTimer || 0) > 0
  ) {
    soundEngine.playArmorClang();
    damagePlayer(rt, player, Math.max(4, Math.round(12 * tw.dmgMult)));
    addFloatingText(rt, player.x + player.size / 2, player.y - 20, 'SHOCKED! USE RANGED SKILLS!', '#fbbf24', 1.1);
  } else if (
    !consumeKnife &&
    (b.channelKind === 'interrupt' ||
      b.channelKind === 'hunter_mark' ||
      b.channelKind === 'emp_interrupt' ||
      b.channelKind === 'mirage_ambush' ||
      b.channelKind === 'cursed_miasma' ||
      b.channelKind === 'blood_curse')
  ) {
    registerBossInterrupt(rt, player, 1);
  }

  const carapaceActive =
    (b.channelKind === 'iron_carapace' || b.channelKind === 'obsidian_phalanx') &&
    (b.channelTimer || 0) > 0;
  const isPhalanx = b.channelKind === 'obsidian_phalanx';
  const basicDeflectedByArmor = carapaceActive && consumeKnife && player.weapon !== 'warrior_greatsword';
  if (carapaceActive) {
    if (!basicDeflectedByArmor) {
      registerCarapaceBreak(rt, player, player.weapon === 'warrior_greatsword' ? 3 : bonusDamage > 0 ? 2 : 1);
    } else {
      soundEngine.playArmorClang();
      addFloatingText(
        rt,
        cx,
        cy - 44,
        isPhalanx ? 'PHALANX DEFLECTED! USE SKILLS!' : 'ARMOR DEFLECTED! USE SKILLS!',
        '#fda4af',
        1.05
      );
    }
  }

  const isCoreOrBattery = b.channelKind === 'bow_weakpoint' || b.channelKind === 'sky_battery';
  const bowCoreBonus = isCoreOrBattery && isBowAttack;
  if (isCoreOrBattery && (b.channelTimer || 0) > 0) {
    const coreStep = isBowAttack ? 1 : !consumeKnife && bonusDamage > 0 ? 1 : 0;
    if (coreStep > 0) {
      b.channelHits = Math.min(b.channelHitsNeeded || 4, (b.channelHits || 0) + coreStep);
      if ((b.channelHits || 0) >= (b.channelHitsNeeded || 4)) {
        const wasBattery = b.channelKind === 'sky_battery';
        b.channelKind = null;
        b.channelTimer = 0;
        b.channelLabel = '';
        b.channelNodes = [];
        triggerBossExposedWindow(
          rt,
          wasBattery ? 'SKY BATTERIES SHATTERED — 2X STAGGER!' : 'AERIAL CORE SHATTERED — 2X STAGGER!'
        );
      }
    }
  }

  const bothAliveCoop = rt.numPlayers >= 2 && aliveCoopCount >= 2;
  let crossDetonated = false;
  if (rt.bossType === 'eclipse' && bothAliveCoop) {
    if (rt.eclipseMarkedBy === null) {
      rt.eclipseMarkedBy = player.id;
      rt.eclipseMarkTimer = 3.2;
      addFloatingText(
        rt,
        cx,
        cy - 48,
        player.id % 2 === 1 ? 'SOLAR MARK! ALLY STRIKE!' : 'LUNAR MARK! ALLY STRIKE!',
        player.id % 2 === 1 ? '#fbbf24' : '#38bdf8',
        1.15
      );
    } else if (rt.eclipseMarkedBy !== player.id) {
      rt.eclipseMarkedBy = null;
      rt.eclipseMarkTimer = 0;
      baseDmg += 1;
      crossDetonated = true;
    }
  }

  const invaderWardActive =
    rt.bossType === 'invader' && rt.enemies.some((e) => e.bladeOnly) && !rt.cheats.oneHitKill;
  if (invaderWardActive && !consumeKnife) {
    soundEngine.playArmorClang();
    if (!rt.floatingTexts.some((ft) => ft.text === 'WARD ACTIVE! SLICE BOUNCERS!' && ft.lifetime > 0.6)) {
      addFloatingText(rt, cx, cy - 38, 'WARD ACTIVE! SLICE BOUNCERS!', '#f43f5e', 1.15);
    }
    return 'hit';
  }

  let dmg = isWeakened ? baseDmg * 2 : baseDmg;
  if (invaderWardActive) {
    dmg = 1;
  }
  if (bowCoreBonus) {
    dmg *= 3;
  }
  if (carapaceActive && player.weapon !== 'warrior_greatsword') {
    dmg = Math.max(1, Math.floor(dmg * (isPhalanx || basicDeflectedByArmor ? 0.25 : 0.5)));
  }
  if (rt.cheats.oneHitKill) {
    dmg = Math.max(dmg, b.health);
  }
  b.health = Math.max(0, b.health - dmg);
  b.flashIntensity = 1;
  player.attackAnimTimer = consumeKnife ? 0.28 : 0.22;
  recordDamageStat(rt, player.id, dmg, {
    isBoss: true,
    isBossKill: b.health <= 0,
  });
  if (isWeakened) {
    b.weakenedHits++;
  }
  if (consumeKnife) {
    rt.bossHitCooldowns[player.id] = 0.30;
    player.postDashInvulnerability = Math.max(
      player.postDashInvulnerability,
      rt.numPlayers === 1 ? 0.36 : 0.26
    );
    if (!rt.cheats.alwaysArmed) {
      player.hasKnife = false;
      player.assassinUltBladeGranted = false;
      repositionKnifeForPlayer(rt, player);
    }
  }
  rt.screenShake = Math.max(rt.screenShake, crossDetonated ? 20 : isWeakened ? 16 : 12);
  if (rt.hitstopCooldown <= 0 || crossDetonated) {
    if (rt.bossProjectiles.length <= 55 && rt.enemies.length <= 16 && rt.numPlayers <= 2) {
      rt.freezeTime = Math.min(0.06, crossDetonated ? 0.06 : isWeakened ? 0.045 : 0.035);
    }
    rt.hitstopCooldown = 0.45;
  }
  rt.stylePoints = Math.min(100, rt.stylePoints + (crossDetonated ? 20 : isWeakened ? 14 : 10));
  rt.score += Math.round((260 * dmg + (crossDetonated ? 450 : 0)) * getScoreMult(rt));
  if (crossDetonated) {
    soundEngine.playCoopResonance();
    rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 420, alpha: 0.95, speed: 460, color: resolveFxColor(rt, player.skillEffectId, '#fbbf24'), effectId: player.skillEffectId || null });
    rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 360, alpha: 0.9, speed: 390, color: '#38bdf8' });
    addFloatingText(rt, cx, cy - 52, `TWIN ECLIPSE FINISHER! -${dmg}`, '#fde047', 1.3);
  } else if (bowCoreBonus) {
    soundEngine.playBossDamaged();
    addFloatingText(rt, cx + (Math.random() - 0.5) * 30, cy - 30, `BOW CORE 3X! -${dmg}`, '#34d399', 1.32);
  } else if (isWeakened) {
    soundEngine.playBossDamaged();
    addFloatingText(rt, cx + (Math.random() - 0.5) * 30, cy - 28, `WEAKENED 2X! -${dmg}`, '#22d3ee', 1.3);
  } else if (!basicDeflectedByArmor) {
    soundEngine.playBossDamaged();
    addFloatingText(
      rt,
      cx + (Math.random() - 0.5) * 30,
      cy - 25,
      isAssassinCrit ? `CRIT! -${dmg}` : `-${dmg} HIT`,
      isAssassinCrit ? '#e879f9' : '#fbbf24',
      isAssassinCrit ? 1.25 : 1.1
    );
  }
  addSlashArc(rt, cx, cy, player.facingAngle, isWeakened ? '#22d3ee' : player.color, crossDetonated ? 84 : isWeakened ? 68 : 54, player.skillEffectId);
  if (isWeakened && player.skillEffectId?.startsWith('zodiac_')) {
    pushZodiacStamp(
      rt,
      cx,
      cy,
      crossDetonated ? 82 : 66,
      resolveFxColor(rt, player.skillEffectId, '#22d3ee'),
      0.45,
      player.skillEffectId,
      20 * 20
    );
  }

  const bossAccent =
    rt.bossType === 'mecha'
      ? '#38bdf8'
      : rt.bossType === 'void'
      ? '#c084fc'
      : rt.bossType === 'eclipse'
      ? '#fbbf24'
      : rt.bossType === 'invader'
      ? '#f43f5e'
      : '#f97316';

  for (let i = 0; i < 12; i++) {
    addParticle(rt, {
      x: cx,
      y: cy,
      dx: (Math.random() - 0.5) * 240,
      dy: (Math.random() - 0.5) * 240,
      alpha: 1,
      size: 4,
      color: bossAccent,
    });
  }

  const duoHpMult = getBossHpMult(rt);
  const p2Threshold =
    (rt.bossType === 'mecha'
      ? rt.diffSettings.mechaPhase2HP
      : rt.bossType === 'void'
      ? rt.diffSettings.phase2HP
      : rt.bossType === 'eclipse'
      ? rt.diffSettings.eclipsePhase2HP
      : rt.bossType === 'invader'
      ? Math.round(rt.diffSettings.invaderHP * 0.5)
      : rt.diffSettings.oniPhase2HP) * duoHpMult;

  if (b.health > 0 && b.health <= p2Threshold && b.phase === 1) {
    b.phase = 2;
    b.state = 'phase_transition';
    b.stateTimer = 2.4;
    b.attackLabel = '';
    b.posture = 0;
    b.postureUnlocked = false;
    b.postureDecayGrace = 0;
    b.attacksBeforeVulnerable = 0;
    b.channelKind = null;
    b.channelTimer = 0;
    b.channelLabel = '';
    b.channelNodes = [];
    b.channelTargetPlayerId = undefined;
    b.channelTetherPair = undefined;
    rt.telegraphLines = [];
    rt.oniCursedZones = [];
    rt.bossProjectiles = [];
    rt.eclipseBeacons = [];
    rt.eclipsePylons = [];
    rt.eclipsePrison = null;
    rt.eclipseMirrors = [];
    rt.eclipseMarkedBy = null;
    rt.eclipseMarkTimer = 0;
    rt.eclipseCounterFlashTimer = 0;
    rt.eclipseTetherTimer = 0;
    rt.eclipseSanctuaryActive = false;
    rt.screenShake = Math.max(rt.screenShake, 18);
    rt.warningFlash = 0.22;
    soundEngine.playBossPhase2();
    soundEngine.setMusicTrack(soundEngine.getBossMusicStage(rt.bossType), true);

    const p2Color =
      rt.bossType === 'mecha'
        ? '#f59e0b'
        : rt.bossType === 'void'
        ? '#c084fc'
        : rt.bossType === 'eclipse'
        ? '#fbbf24'
        : rt.bossType === 'invader'
        ? '#f43f5e'
        : '#fb923c';

    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      addParticle(rt, {
        x: cx,
        y: cy,
        dx: Math.cos(a) * (180 + Math.random() * 140),
        dy: Math.sin(a) * (180 + Math.random() * 140),
        alpha: 1,
        size: 4 + Math.random() * 3,
        color: p2Color,
      });
    }

    if (rt.bossType === 'mecha') {
      showPhaseAnnounce(rt, 'OVERCLOCK PROTOCOL ENGAGED · PHASE II', '#f59e0b', 2.6);
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 540, alpha: 0.9, speed: 340, color: '#f59e0b' });
    } else if (rt.bossType === 'void') {
      showPhaseAnnounce(rt, 'ABYSS AWAKENED · DOUBLE DASH UNLOCKED', '#c084fc', 2.8);
      rt.players.forEach((p) => {
        if (p.state !== 'spectator') {
          p.dash2Active = true;
          p.dash2Ready = true;
        }
      });
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 560, alpha: 0.9, speed: 350, color: '#c084fc' });
    } else if (rt.bossType === 'eclipse') {
      showPhaseAnnounce(rt, 'ASTRAL CONVERGENCE · ECLIPSE UNBOUND', '#fbbf24', 2.8);
      rt.players.forEach((p) => {
        if (p.state !== 'spectator') {
          p.dash2Active = true;
          p.dash2Ready = true;
        }
      });
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 580, alpha: 0.92, speed: 340, color: '#fbbf24' });
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 460, alpha: 0.85, speed: 280, color: '#38bdf8' });
    } else if (rt.bossType === 'invader') {
      showPhaseAnnounce(rt, 'DREAD WARDEN UNCHAINED · PHASE II!', '#f43f5e', 2.6);
      rt.invaderEyeCharge = 0;
      initInvaderHands(rt);
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 560, alpha: 0.92, speed: 360, color: '#f43f5e' });
    } else {
      showPhaseAnnounce(rt, 'SHOGUN WRATH UNLEASHED · PHASE II', '#fb923c', 2.6);
      rt.players.forEach((p) => {
        p.sealed = false;
        p.sealTimer = 0;
      });
      rt.oniSpiritBombs = [];
      rt.oniCursedZones = [];
      rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 560, alpha: 0.9, speed: 350, color: '#fb923c' });
    }
    return 'phase_transition';
  }

  if (b.health <= 0) {
    b.state = 'dead';
    b.attackLabel = '';
    b.channelKind = null;
    b.channelTimer = 0;
    b.channelLabel = '';
    b.channelNodes = [];
    b.shakeIntensity = 28;
    rt.bossDeadTimer = 0;
    rt.bossDeadBeat = 0;
    rt.timeScale = 0.22;
    rt.players.forEach((pl) => {
      pl.sealed = false;
      pl.sealTimer = 0;
    });
    rt.bossProjectiles = [];
    rt.telegraphLines = [];
    rt.oniShrines = [];
    rt.oniSpiritBombs = [];
    rt.oniCursedZones = [];
    rt.eclipseBeacons = [];
    rt.eclipsePylons = [];
    rt.eclipsePrison = null;
    rt.eclipseMirrors = [];
    rt.eclipseMarkedBy = null;
    rt.eclipseMarkTimer = 0;
    rt.eclipseCounterFlashTimer = 0;
    rt.eclipseTetherTimer = 0;
    rt.eclipseSanctuaryActive = false;
    rt.score += Math.round(1600 * rt.diffSettings.scoreMultiplier);
    rt.screenShake = Math.max(rt.screenShake, 30);
    rt.warningFlash = 0.65;
    soundEngine.playBossDefeated(rt.bossType);
    rt.comicSlashes.push({ x: cx - 320, y: cy - 220, angle: 0.6, length: 780, alpha: 1, thickness: 9, timer: 0, lifetime: 0.85 });
    rt.comicSlashes.push({ x: cx - 320, y: cy + 220, angle: -0.6, length: 780, alpha: 1, thickness: 9, timer: 0, lifetime: 0.85 });
    rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 420, alpha: 0.96, speed: 440, color: '#ffffff' });
    rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 560, alpha: 0.92, speed: 340, color: bossAccent });
    for (let i = 0; i < 48; i++) {
      addParticle(rt, {
        x: cx,
        y: cy,
        dx: (Math.random() - 0.5) * 560,
        dy: (Math.random() - 0.5) * 560,
        alpha: 1,
        size: 5,
        color: i % 3 === 0 ? '#ffffff' : bossAccent,
      });
    }
    return 'dead';
  }
  return 'hit';
}

function triggerBossVoice(rt: GameRuntime, pattern: string) {
  const voiceMap: Record<string, string[]> = {
    twin_railgun: ['Target locked. Vaporize.', 'Railguns charged.'],
    orbital_crosshair: ['Orbital strike engaged.', 'Nowhere to run!'],
    rotary_spiral: ['Spin the rotary core!', 'Hail of iron!'],
    cannon_spread: ['Artillery salvo, fire!', 'Shatter them!'],
    forge_laser_grid: ['Deploying Ion Laser Matrix!', 'Grid locked. Vaporize!'],
    siege_mortars: ['Orbital shells inbound!', 'Rain plasma!'],
    pincer_barrage: ['Crush them in the pincer!', 'Close the trap!'],
    missile_barrage: ['Seekers launched.', 'Evade this!'],
    laser_sweep: ['Overclock active. Burn!', 'Maximum output!'],
    emp_cross: ['Discharge EMP rings!', 'Overload!'],
    void_rifts: ['Rend the fabric!', 'Tear reality!'],
    abyss_blink: ['Behind you, mortal.', 'Vanish into dark!'],
    gravity_ring: ['The abyss closes in!', 'Swallow them whole!'],
    spectral_cross: ['Witness the void cross!', 'Shatter!'],
    tentacle_slash: ['Rise from the abyss!', 'Tear them apart!'],
    void_drain: ['Feel the horizon pull!', 'Come into the dark!'],
    wall: ['No escape from the void!', 'Walls of shadow!'],
    boomerang: ['Reap their souls!', 'Umbral blades!'],
    clone: ['Which one is real?', 'Phantoms, strike!'],
    tentacle_slam: ['Crush them!', 'Abyssal wrath!'],
    void_vortex: ['Drown in the vortex!', 'Consume all!'],
    sniper: ['I see your every move.', 'Piercing dark!'],
    iaijutsu_cut: ['Face my blade!', 'Flash of steel!'],
    thunder_step: ['Too slow!', 'Thunder step!'],
    hellfire_pillars: ['Burn to ash!', 'Hellfire eruption!'],
    eight_gate_lotus: ['Eight Gates, bloom!', 'Crimson lotus!'],
    shrine_shatter: ['Break the seals if you dare!', 'Torii ritual!'],
    katana_wave: ['Sweeping blades!', 'Cut the sky!'],
    oni_barrage: ['Unleash the eight serpents!', 'Oni storm!'],
    spirit_bomb: ['Cursed spirits, hunt!', 'Devour them!'],
    cursed_zone: ['Bleed on consecrated ground!', 'Blood sigils!'],
    soul_seal_combo: ['Your soul is bound!', 'Kneel!'],
    bow_weakpoint: ['Aim true—or feel the core surge!', 'Core exposed! Keep your distance!'],
    sky_battery: ['Sky Batteries armed! Shoot them down!', 'Turrets locked—stay back or burn!'],
    emp_interrupt: ['Arena EMP charging—silence me or fall!', 'Unblockable surge! Interrupt it now!'],
    mirage_ambush: ['Strike blindly and be parried!', 'Shadow counter ready! Show your skill!'],
    obsidian_phalanx: ['Obsidian Phalanx raised! Shatter if you can!', 'Your light blades bounce like sparks!'],
    blood_curse: ['Drink deep of the Blood Curse!', 'Let your veins wither without faith!'],
    eclipse_tether: ['Share one sanctuary, or burn!', 'Eclipse Judgment!'],
    twin_pylons: ['Shatter both pillars in unison!', 'One dies, the other rises!'],
    eclipse_prison: ['Save your ally before the light falls!', 'Astral Stasis!'],
    eclipse_prism_beam: ['Charge the twin mirrors or perish!', 'Eclipse Cataclysm!'],
    celestial_guillotine: ['Twin arcs cleave the sky!', 'Celestial guillotine!'],
    starfall_meteors: ['Heavens fall to ash!', 'Starfall judgment!'],
    eclipse_nova: ['Sun and Moon collide!', 'Bow before the Eclipse!'],
    eclipse_convergence: ['Astral Convergence!', 'Light and dark as one!'],
    solar_lunar_nova: ['Solar flare and lunar tide!', 'Dance in the eclipse!'],
    eclipse_cross_sweep: ['Cross-blades of twilight!', 'Cut through the dusk!'],
    coop_punishment: ['Bond shattered! Witness Eclipse Judgment!', 'Fail together, burn together!', 'Betrayal answered with Cataclysm!'],
    invader_intro: ['Greedily looting every floor? How pathetic!', 'You dare stall before the Boss? Krax claims your hide!'],
    hand_slam: ['KNEEL BEFORE MY GAUNTLETS!', 'FLATTENED LIKE VERMIN!', 'FIST OF THE WARDEN!'],
    eye_laser: ['MY GAZE INCINERATES ALL!', 'NOWHERE TO HIDE FROM MY EYE!', 'OBLIVION OPTIC FIRE!'],
    summon_bouncers: ['Skills? Cute! Try slicing MY BOUNCERS with BLADES!', 'Arise, Bouncers! Let us see you dance for a Blade!'],
    invader_summons: ['Slice my Bouncers with BLADE ORBS or your skills hit NOTHING!'],
    warden_cataclysm: ['NO MORE STALLING! CRUSH AND BURN!', 'WARDEN OVERDRIVE — TREMBLING YET?!'],
  };
  const lines = voiceMap[pattern] || ['Fall to ash!'];
  const line = lines[Math.floor(Math.random() * lines.length)];
  rt.bossVoiceLine = line;
  rt.bossVoiceTimer = 2.4;
  soundEngine.playBossVoiceTelegraph(rt.bossType, pattern, line);
}

function spawnRailgunTelegraphs(rt: GameRuntime, cx: number, cy: number, count: number, telegraphDur = 0.9) {
  const targets = rt.players.filter((p) => p.state === 'alive');
  for (let i = 0; i < count; i++) {
    const tp = targets[i % Math.max(1, targets.length)] || rt.players[0];
    const baseAngle = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
    const offset = i === 0 ? 0 : (i % 2 === 1 ? 1 : -1) * 0.24 * Math.ceil(i / 2);
    const ang = baseAngle + offset;
    rt.telegraphLines.push({
      x1: cx,
      y1: cy,
      x2: cx + Math.cos(ang) * 1650,
      y2: cy + Math.sin(ang) * 1650,
      timer: telegraphDur,
      maxTimer: telegraphDur,
      width: 15,
      color: '#ef4444',
      kind: 'railgun',
      triggered: false,
    });
  }
}

function updateMechaBoss(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  if (b.health <= 0) return;
  const isP2 = b.phase === 2;
  b.animationTimer += dt;
  b.stateTimer -= dt;
  if (b.flashIntensity > 0) b.flashIntensity = Math.max(0, b.flashIntensity - dt * 6.5);
  b.pulseSize = 1 + Math.sin(b.animationTimer * 3) * 0.06;
  b.rotationAngle += dt * (isP2 ? 3.5 : 2);
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;

  // Tick Orbital Plasma Salvo target locks & impact zones
  for (let zi = rt.oniCursedZones.length - 1; zi >= 0; zi--) {
    const zone = rt.oniCursedZones[zi];
    if (zone.telegraphTimer && zone.telegraphTimer > 0) {
      zone.telegraphTimer -= dt;
      if (zone.telegraphTimer <= 0) {
        zone.telegraphTimer = 0;
        const burstCount = zone.detonateProjCount ?? 6;
        const burstSpeed = zone.detonateProjSpeed ?? 4.2;
        const burstColor = zone.detonateProjColor ?? '#fbbf24';
        const burstDamage = zone.detonateProjDamage ?? 16;
        const spinOffset = b.attackTimer;
        for (let r = 0; r < burstCount; r++) {
          const ang = (r / burstCount) * Math.PI * 2 + spinOffset;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: zone.x,
            y: zone.y,
            dx: Math.cos(ang) * burstSpeed,
            dy: Math.sin(ang) * burstSpeed,
            size: 14,
            speed: 1,
            color: burstColor,
            damage: burstDamage,
            shape: 'ember',
          });
        }
        rt.energyWaves.push({
          x: zone.x,
          y: zone.y,
          radius: 12,
          maxRadius: zone.maxRadius * 1.35,
          alpha: 0.9,
          speed: 360,
          color: '#f97316',
        });
        rt.screenShake = Math.max(rt.screenShake, 6);
        soundEngine.playBossAttackExecuteSfx('siege_mortars');
      }
      continue;
    }
    zone.lifetime -= dt;
    if (zone.lifetime <= 0) {
      rt.oniCursedZones.splice(zi, 1);
      continue;
    }
    zone.alpha = Math.min(1, zone.lifetime / 1.1) * 0.68;
    if (zone.radius < zone.maxRadius) zone.radius += zone.growthRate * dt;
    zone.damageTimer += dt;
    if (zone.damageTimer > 0.78) {
      zone.damageTimer = 0;
      rt.players.forEach((p) => {
        if (p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.cloakTimer <= 0) {
          if (Math.hypot(p.x + p.size / 2 - zone.x, p.y + p.size / 2 - zone.y) < zone.radius) {
            damagePlayer(rt, p, 20);
          }
        }
      });
    }
  }

  if (b.channelKind) {
    b.pulseSize = 1.08 + Math.sin(b.animationTimer * 12) * 0.1;
    b.attackLabel = '';
    return;
  }

  switch (b.state) {
    case 'comic_intro':
      if (b.entryPhase === 0) {
        soundEngine.playBossCinematicIntro('mecha', 'Protocol: Extermination. All targets marked for annihilation.');
        b.entryPhase = 1;
        rt.screenShake = Math.max(rt.screenShake, 10);
      } else if (b.entryPhase === 1) {
        // Act I: Orbital satellite lock sweeps over drop zone while mecha drops slowly above radar horizon
        b.y = Math.min(b.originalY - 230, b.y + 32 * dt);
        if (Math.random() < 0.72) {
          addParticle(rt, {
            x: cx + (Math.random() - 0.5) * 90,
            y: b.originalY + b.size / 2,
            dx: (Math.random() - 0.5) * 140,
            dy: -90 - Math.random() * 120,
            alpha: 0.92,
            size: 3.5,
            color: Math.random() < 0.55 ? '#ef4444' : '#38bdf8',
          });
        }
        if (b.stateTimer <= 4.55) {
          b.entryPhase = 2;
        }
      } else if (b.entryPhase === 2) {
        // Act II: Supersonic drop slam
        b.y += 1280 * dt;
        if (Math.random() < 0.9) {
          addParticle(rt, {
            x: cx + (Math.random() - 0.5) * 80,
            y: b.y,
            dx: (Math.random() - 0.5) * 160,
            dy: -240 - Math.random() * 160,
            alpha: 0.95,
            size: 4.5,
            color: Math.random() < 0.55 ? '#38bdf8' : '#f97316',
          });
        }
        if (b.y >= b.originalY) {
          b.y = b.originalY;
          b.entryPhase = 3;
          b.shakeIntensity = 30;
          rt.screenShake = Math.max(rt.screenShake, 28);
          rt.warningFlash = 0.44;
          soundEngine.playLanding();
          rt.energyWaves.push({ x: cx, y: b.originalY + b.size / 2, radius: 16, maxRadius: 680, alpha: 0.96, speed: 420, color: '#38bdf8' });
          rt.energyWaves.push({ x: cx, y: b.originalY + b.size / 2, radius: 16, maxRadius: 500, alpha: 0.92, speed: 320, color: '#ef4444' });
          rt.comicSlashes.push({ x: cx - 380, y: b.originalY + b.size / 2, angle: 0, length: 760, alpha: 0.96, thickness: 7, timer: 0, lifetime: 0.55 });
          for (let i = 0; i < 36; i++) {
            const a = (i / 36) * Math.PI * 2;
            const sp = 220 + Math.random() * 160;
            addParticle(rt, { x: cx, y: b.originalY + b.size / 2, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, alpha: 1, size: 4.5, color: i % 2 === 0 ? '#fbbf24' : '#38bdf8' });
          }
        }
      } else {
        // Act III: True Dreadnought reveal + anime title card glare
        b.shakeIntensity = Math.max(0, b.shakeIntensity - dt * 28);
        if (Math.random() < 0.4) {
          const a = Math.random() * Math.PI * 2;
          addParticle(rt, { x: cx + Math.cos(a) * 68, y: cy + Math.sin(a) * 68, dx: Math.cos(a) * 140, dy: Math.sin(a) * 140, alpha: 0.85, size: 3.5, color: '#38bdf8' });
        }
      }
      rt.bossNameReveal = b.stateTimer <= 3.1 && b.stateTimer > 0.3;
      if (b.stateTimer <= 0) {
        b.y = b.originalY;
        b.state = 'idle';
        b.stateTimer = 1.5;
        rt.bossNameReveal = false;
      }
      break;

    case 'phase_transition':
      b.pulseSize = 1.1 + Math.sin(b.animationTimer * 6) * 0.08;
      if (Math.random() < 0.6) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * 200, dy: Math.sin(a) * 200, alpha: 1, size: 4, color: '#f59e0b' });
      }
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.6;
      }
      break;

    case 'idle':
      if (b.stateTimer <= 0) {
        const isNightmare = isNightmarePlus(rt);
        const isExtreme = isCataclysm(rt);
        const { pace: diffPace } = getDiffScale(rt);
        b.state = 'telegraph';
        b.stateTimer = isExtreme ? (isP2 ? 0.82 : 1.0) : isNightmare ? (isP2 ? 1.02 : 1.22) : (isP2 ? 1.1 : 1.35) / Math.min(1.25, diffPace);
        const p1 = ['twin_railgun', 'rotary_spiral', 'cannon_spread', 'forge_laser_grid', 'missile_barrage', 'pincer_barrage', 'siege_mortars'];
        const p2 = ['twin_railgun', 'orbital_crosshair', 'rotary_spiral', 'forge_laser_grid', 'laser_sweep', 'emp_cross', 'missile_barrage', 'pincer_barrage', 'siege_mortars'];
        const pool = isP2 ? p2 : p1;
        b.attackPattern = pool[Math.floor(Math.random() * pool.length)];
        const labelMap: Record<string, string> = {
          twin_railgun: isNightmare ? 'OMEGA RAILGUN LOCK' : 'TWIN RAILGUN LOCK',
          orbital_crosshair: isNightmare ? 'HYPER ORBITAL STRIKE' : 'ORBITAL RAIL STRIKE',
          rotary_spiral: isNightmare ? 'COUNTER-ROTARY HELIX' : 'ROTARY HELIX',
          cannon_spread: isNightmare ? 'STAGGERED SHRAPNEL STORM' : 'HEAVY SHRAPNEL FAN',
          forge_laser_grid: isNightmare ? 'OMEGA ION MATRIX' : 'ANVIL LASER MATRIX',
          siege_mortars: isNightmare ? 'HELLFIRE PLASMA SALVO' : 'ORBITAL PLASMA SALVO',
          pincer_barrage: isNightmare ? 'TWIN TITAN PINCER' : 'TITAN PINCER VOLLEY',
          missile_barrage: isNightmare ? 'FLANKING SEEKER SALVO' : 'SEEKER WARHEADS',
          laser_sweep: isNightmare ? 'OVERCLOCK HYPER-SWEEP' : 'OVERCLOCK SWEEP',
          emp_cross: isNightmare ? 'CONCENTRIC EMP MATRIX' : 'EMP SHOCK RINGS',
        };
        b.attackLabel = labelMap[b.attackPattern] || '';
        triggerBossVoice(rt, b.attackPattern);
        if (b.attackPattern === 'twin_railgun' || b.attackPattern === 'orbital_crosshair') {
          const beamCount = b.attackPattern === 'orbital_crosshair' ? (isNightmare ? 6 : 4) : isNightmare ? (isP2 ? 5 : 4) : isP2 ? 3 : 2;
          const railDur = b.attackPattern === 'orbital_crosshair'
            ? (isNightmare ? 0.86 : 1.0 / diffPace)
            : (isNightmare ? 0.74 : 0.9 / diffPace);
          spawnRailgunTelegraphs(rt, cx, cy, beamCount, railDur);
        } else if (b.attackPattern === 'forge_laser_grid') {
          const gridDur = isNightmare ? 0.74 : 0.88 / diffPace;
          for (let g = 0; g < 3; g++) {
            const horiz = g % 2 === 0;
            const pos = horiz ? 190 + g * 190 : 250 + g * 290;
            rt.telegraphLines.push({
              x1: horiz ? 0 : pos,
              y1: horiz ? pos : 0,
              x2: horiz ? rt.arenaWidth : pos,
              y2: horiz ? pos : rt.arenaHeight,
              timer: gridDur,
              maxTimer: gridDur,
              width: 15,
              color: '#38bdf8',
              kind: 'railgun',
              triggered: false,
            });
          }
        }
      }
      break;

    case 'telegraph':
      b.pulseSize = 1 + Math.sin(b.animationTimer * 10) * 0.2;
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.stateTimer = isCataclysm(rt) ? (isP2 ? 3.2 : 3.5) : rt.difficulty === 'hard' ? (isP2 ? 2.8 : 3.1) : isP2 ? 2.6 : 3.0;
        b.attackTimer = 0;
      }
      break;

    case 'attacking': {
      b.attackTimer += dt;
      const isNightmare = isNightmarePlus(rt);
      const isExtreme = isCataclysm(rt);
      const { spd: diffSpd, pace: diffPace } = getDiffScale(rt);
      const spdMult = (isP2 ? 1.32 : 1.05) * (isExtreme ? 1.26 : isNightmare ? 1.08 : diffSpd);

      // Subtle lateral patrol in bigger arena
      b.x += Math.cos(b.animationTimer * (isNightmare ? 1.45 : 1.1)) * (isNightmare ? 120 : 90) * dt;
      b.x = Math.max(180, Math.min(rt.arenaWidth - b.size - 180, b.x));

      if (b.attackPattern === 'twin_railgun' || b.attackPattern === 'orbital_crosshair') {
        const interval = isNightmare
          ? (b.attackPattern === 'orbital_crosshair' ? 0.94 : 0.88)
          : (b.attackPattern === 'orbital_crosshair' ? 1.05 : 1.1) / diffPace;
        if (Math.floor(b.attackTimer / interval) > Math.floor((b.attackTimer - dt) / interval)) {
          const beamCount = b.attackPattern === 'orbital_crosshair' ? (isNightmare ? 6 : 4) : isNightmare ? (isP2 ? 5 : 4) : isP2 ? 3 : 2;
          const railDur = b.attackPattern === 'orbital_crosshair'
            ? (isNightmare ? 0.86 : 1.0 / diffPace)
            : (isNightmare ? 0.74 : 0.9 / diffPace);
          spawnRailgunTelegraphs(rt, cx, cy, beamCount, railDur);
          if (isNightmare) {
            for (let ri = 0; ri < 10; ri++) {
              const ang = (ri / 10) * Math.PI * 2 + b.attackTimer;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.9, dy: Math.sin(ang) * 4.9, size: 14, speed: 1, color: '#38bdf8', damage: 16, shape: 'orb' });
            }
          }
        }
      } else if (b.attackPattern === 'forge_laser_grid') {
        const iv = isNightmare ? 0.76 : 0.95 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const step = Math.floor(b.attackTimer / iv);
          const gridDur = isNightmare ? 0.72 : 0.86 / diffPace;
          const horiz = step % 2 === 0;
          const linesCount = isNightmare ? 4 : 3;
          for (let li = 0; li < linesCount; li++) {
            const laneBase = horiz
              ? 135 + (li / linesCount) * (rt.arenaHeight - 270)
              : 170 + (li / linesCount) * (rt.arenaWidth - 340);
            const pos = laneBase + (step % 3) * 32;
            rt.telegraphLines.push({
              x1: horiz ? 0 : pos,
              y1: horiz ? pos : 0,
              x2: horiz ? rt.arenaWidth : pos,
              y2: horiz ? pos : rt.arenaHeight,
              timer: gridDur,
              maxTimer: gridDur,
              width: 15,
              color: step % 2 === 0 ? '#38bdf8' : '#f97316',
              kind: 'railgun',
              triggered: false,
            });
          }
          const orbN = isNightmare ? 16 : 12;
          for (let ri = 0; ri < orbN; ri++) {
            const ang = (ri / orbN) * Math.PI * 2 + step * 0.28;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang) * 4.7 * spdMult,
              dy: Math.sin(ang) * 4.7 * spdMult,
              size: 14,
              speed: 1,
              color: '#38bdf8',
              damage: 16,
              shape: 'orb',
            });
          }
          soundEngine.playBossAttackExecuteSfx('forge_laser_grid');
        }
      } else if (b.attackPattern === 'rotary_spiral') {
        const iv = isExtreme ? 0.11 : isNightmare ? 0.13 : 0.16 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const arms = (isP2 ? 4 : 3) + (isExtreme ? 1 : 0);
          const baseAng = b.attackTimer * (isExtreme ? 3.15 : isNightmare ? 2.85 : 2.6);
          for (let i = 0; i < arms; i++) {
            const ang = baseAng + (i / arms) * Math.PI * 2;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang) * 5.2 * spdMult,
              dy: Math.sin(ang) * 5.2 * spdMult,
              size: 14,
              speed: 1,
              color: isP2 ? '#f97316' : '#38bdf8',
              damage: 14,
              shape: 'orb',
            });
          }
          // Nightmare+ counter-rotating outer helix creates weaving dodge lanes without inflating boss HP
          if (isNightmare) {
            const counterArms = (isP2 ? 4 : 3) + (isExtreme ? 1 : 0);
            const revAng = -b.attackTimer * 2.05;
            for (let i = 0; i < counterArms; i++) {
              const ang = revAng + (i / counterArms) * Math.PI * 2;
              pushBossProj(rt, {
                uid: rt.nextUid++,
                x: cx,
                y: cy,
                dx: Math.cos(ang) * 4.25 * spdMult,
                dy: Math.sin(ang) * 4.25 * spdMult,
                size: 13,
                speed: 1,
                color: '#ef4444',
                damage: 14,
                shape: 'shard',
              });
            }
          }
          if (Math.random() < 0.4) soundEngine.playBossAttackExecuteSfx('rotary_spiral');
        }
      } else if (b.attackPattern === 'cannon_spread') {
        const iv = isExtreme ? 0.36 : isNightmare ? 0.42 : 0.6 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const wave = Math.floor(b.attackTimer / iv);
          const np = isExtreme ? 17 : isNightmare ? (isP2 ? 15 : 13) : isP2 ? 13 : 10;
          const shift = (wave % 2) * 0.09;
          for (let i = 0; i < np; i++) {
            const ang = Math.PI * 0.08 + shift + (i / (np - 1)) * Math.PI * 0.84;
            const sp = (wave % 2 === 0 ? 5.5 : 4.6) * spdMult;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * sp, dy: Math.sin(ang) * sp, size: 15, speed: 1, color: wave % 2 === 0 ? '#38bdf8' : '#fbbf24', damage: 16, shape: 'orb' });
          }
          if (isNightmare) {
            const tp = getRandomAlivePlayer(rt);
            const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
            for (const off of [-0.26, 0.26]) {
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(aim + off) * 7.6, dy: Math.sin(aim + off) * 7.6, size: 15, speed: 1, color: '#ef4444', damage: 18, shape: 'lance' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('cannon_spread');
        }
      } else if (b.attackPattern === 'pincer_barrage') {
        const iv = isNightmare ? 0.17 : 0.24 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const sweep = Math.sin(b.attackTimer * (isNightmare ? 3.5 : 3.0)) * 0.42;
          const leftAng = Math.PI * 0.4 + sweep;
          const rightAng = Math.PI * 0.6 - sweep;
          pushBossProj(rt, { uid: rt.nextUid++, x: cx - 55, y: cy, dx: Math.cos(leftAng) * 6.0 * spdMult, dy: Math.sin(leftAng) * 6.0 * spdMult, size: 15, speed: 1, color: '#38bdf8', damage: 18, shape: 'lance' });
          pushBossProj(rt, { uid: rt.nextUid++, x: cx + 55, y: cy, dx: Math.cos(rightAng) * 6.0 * spdMult, dy: Math.sin(rightAng) * 6.0 * spdMult, size: 15, speed: 1, color: '#f97316', damage: 18, shape: 'lance' });
          if (isNightmare) {
            pushBossProj(rt, { uid: rt.nextUid++, x: cx - 75, y: cy, dx: Math.cos(leftAng - 0.25) * 4.8 * spdMult, dy: Math.sin(leftAng - 0.25) * 4.8 * spdMult, size: 14, speed: 1, color: '#fbbf24', damage: 16, shape: 'orb' });
            pushBossProj(rt, { uid: rt.nextUid++, x: cx + 75, y: cy, dx: Math.cos(rightAng + 0.25) * 4.8 * spdMult, dy: Math.sin(rightAng + 0.25) * 4.8 * spdMult, size: 14, speed: 1, color: '#fbbf24', damage: 16, shape: 'orb' });
          }
          if (Math.random() < 0.5) soundEngine.playBossAttackExecuteSfx('pincer_barrage');
        }
      } else if (b.attackPattern === 'siege_mortars') {
        const iv = isNightmare ? 0.72 : 0.92 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const mx = Math.max(110, Math.min(rt.arenaWidth - 110, tp.x + tp.size / 2 + (Math.random() - 0.5) * 180));
          const my = Math.max(130, Math.min(rt.arenaHeight - 110, tp.y + tp.size / 2 + (Math.random() - 0.5) * 160));
          const lockDur = isNightmare ? 0.9 : 1.05;
          rt.oniCursedZones.push({
            x: mx,
            y: my,
            radius: 26,
            maxRadius: isNightmare ? 110 : isP2 ? 98 : 84,
            growthRate: isNightmare ? 56 : 46,
            alpha: 0.75,
            lifetime: 2.9,
            color: 'rgba(249, 115, 22, 0.85)',
            damageTimer: 0,
            telegraphTimer: lockDur,
            maxTelegraphTimer: lockDur,
            detonateProjCount: isNightmare ? 10 : 6,
            detonateProjSpeed: (isNightmare ? 4.4 : 3.9) * spdMult,
            detonateProjColor: '#fbbf24',
            detonateProjDamage: 16,
          });
          const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const halfFan = isNightmare ? 3 : 2;
          for (let k = -halfFan; k <= halfFan; k++) {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(aim + k * 0.2) * 5.6 * spdMult,
              dy: Math.sin(aim + k * 0.2) * 5.6 * spdMult,
              size: 15,
              speed: 1,
              color: Math.abs(k) % 2 === 0 ? '#f97316' : '#38bdf8',
              damage: 18,
              shape: 'lance',
            });
          }
          soundEngine.playBossAttackExecuteSfx('rotary_spiral');
        }
      } else if (b.attackPattern === 'missile_barrage') {
        const iv = isNightmare ? 0.46 : 0.6 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const offsets = isNightmare ? [-0.42, 0.42] : [0];
          offsets.forEach((off) => {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(aim + off) * 3.8 * spdMult,
              dy: Math.sin(aim + off) * 3.8 * spdMult,
              size: 19,
              speed: 1,
              color: '#fb7185',
              type: 'homing',
              shape: 'missile',
              damage: 24,
              homingStr: isNightmare ? 0.115 : isP2 ? 0.1 : 0.075,
            });
          });
          soundEngine.playBossAttackExecuteSfx('missile_barrage');
        }
      } else if (b.attackPattern === 'laser_sweep') {
        const iv = isNightmare ? 0.095 : 0.11 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const arms = isNightmare ? 5 : 3;
          const sweepA = b.attackTimer * (isNightmare ? 3.55 : 3.2);
          for (let i = 0; i < arms; i++) {
            const ang = sweepA + i * ((Math.PI * 2) / arms);
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * (isNightmare ? 7.4 : 6.8 * diffSpd), dy: Math.sin(ang) * (isNightmare ? 7.4 : 6.8 * diffSpd), size: 14, speed: 1, color: i % 2 === 0 ? '#fbbf24' : '#ef4444', damage: 16, shape: 'lance' });
          }
          if (isNightmare && Math.floor(b.attackTimer / 0.72) > Math.floor((b.attackTimer - dt) / 0.72)) {
            for (let r = 0; r < 12; r++) {
              const ang = (r / 12) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.4, dy: Math.sin(ang) * 4.4, size: 14, speed: 1, color: '#38bdf8', damage: 16, shape: 'orb' });
            }
          }
          if (Math.random() < 0.25) soundEngine.playBossAttackExecuteSfx('laser_sweep');
        }
      } else if (b.attackPattern === 'emp_cross') {
        const iv = isNightmare ? 0.42 : 0.55 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const phase = Math.floor(b.attackTimer / iv) % 2;
          const count = isNightmare ? 20 : 16;
          const offset = phase * (Math.PI / count);
          const ringSpd = isNightmare ? (phase === 0 ? 6.2 : 4.2) : 5.2 * diffSpd;
          for (let i = 0; i < count; i++) {
            const ang = offset + (i / count) * Math.PI * 2;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * ringSpd, dy: Math.sin(ang) * ringSpd, size: 15, speed: 1, color: phase === 0 ? '#f97316' : '#38bdf8', damage: 20, shape: 'orb' });
          }
          soundEngine.playBossAttackExecuteSfx('emp_cross');
        }
      }

      if (b.stateTimer <= 0) {
        completeBossAttackCycle(rt, isP2);
      }
      break;
    }

    case 'weakened':
      b.pulseSize = 0.84 + Math.sin(b.animationTimer * 6) * 0.14;
      emitBossWeakenedSparks(rt);
      if (b.stateTimer <= 0 || b.weakenedHits >= b.maxWeakenedHits) {
        b.state = 'idle';
        b.stateTimer = 1.9;
        b.attackLabel = '';
      }
      break;
  }
}

function spawnVoidRiftLines(rt: GameRuntime, count: number, telegraphDur = 0.9) {
  for (let i = 0; i < count; i++) {
    const horizontal = i % 2 === 0;
    const pos = horizontal
      ? 140 + Math.random() * (rt.arenaHeight - 280)
      : 140 + Math.random() * (rt.arenaWidth - 280);
    rt.telegraphLines.push({
      x1: horizontal ? 0 : pos,
      y1: horizontal ? pos : 0,
      x2: horizontal ? rt.arenaWidth : pos,
      y2: horizontal ? pos : rt.arenaHeight,
      timer: telegraphDur,
      maxTimer: telegraphDur,
      width: 11,
      color: '#c084fc',
      kind: 'void_rift',
      triggered: false,
    });
  }
}

function updateVoidBoss(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  if (b.health <= 0) return;
  const isP2 = b.phase === 2;
  b.animationTimer += dt;
  b.stateTimer -= dt;
  b.pulseSize = 1 + Math.sin(b.animationTimer * 3) * 0.08;
  b.rotationAngle += dt * 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;

  rt.voidTentacles.forEach((t) => {
    t.waveOffset += t.waveSpeed * dt;
    if (t.extending) {
      t.extendFactor = Math.min(1, t.extendFactor + dt * 1.6);
      if (t.extendFactor >= 1) {
        t.damageEnabled = true;
        t.retractTimer -= dt;
        if (t.retractTimer <= 0) {
          t.extending = false;
          t.damageEnabled = false;
        }
      }
    } else {
      t.extendFactor = Math.max(0, t.extendFactor - dt * 2.5);
    }
    if (t.damageEnabled) {
      const segs = getTentacleSegments(t, cx, cy, b.size, b.pulseSize, b.animationTimer);
      const tip = segs[segs.length - 1];
      rt.players.forEach((p) => {
        if (p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.postDashInvulnerability <= 0 && p.cloakTimer <= 0) {
          const dist = Math.hypot(p.x + p.size / 2 - tip.x, p.y + p.size / 2 - tip.y);
          if (dist < p.size / 2 + 16) damagePlayer(rt, p, 28);
        }
      });
    }
  });

  if (b.channelKind) {
    b.pulseSize = 1.08 + Math.sin(b.animationTimer * 12) * 0.1;
    b.attackLabel = '';
    return;
  }

  switch (b.state) {
    case 'comic_intro':
      if (b.entryPhase === 0) {
        soundEngine.playBossCinematicIntro('void', 'The abyss gazes back... and finds you wanting.');
        rt.voidRifts.push({ x: cx, y: cy, size: 14, maxSize: 240, alpha: 0.96, rotation: 0, growthRate: 155 });
        b.entryPhase = 1;
      } else if (b.entryPhase === 1) {
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          addParticle(rt, { x: cx + Math.cos(a) * 230, y: cy + Math.sin(a) * 230, dx: -Math.cos(a) * 210, dy: -Math.sin(a) * 210, alpha: 0.94, size: 4, color: Math.random() < 0.7 ? '#c084fc' : '#f43f5e' });
        }
        if (b.stateTimer <= 4.85) {
          b.entryPhase = 2;
        }
      } else if (b.entryPhase === 2) {
        // Act II Horror Blackout Breath: Singularity shrinks inward until slit eye snaps open
        if (b.stateTimer <= 4.15) {
          b.entryPhase = 3;
          b.shakeIntensity = 30;
          rt.screenShake = Math.max(rt.screenShake, 28);
          rt.warningFlash = 0.44;
          soundEngine.playLanding();
          strikeTentacles(rt, 6);
          rt.comicSlashes.push({ x: cx - 340, y: cy - 160, angle: 0.44, length: 740, alpha: 0.96, thickness: 6, timer: 0, lifetime: 0.6 });
          rt.comicSlashes.push({ x: cx - 340, y: cy + 160, angle: -0.44, length: 740, alpha: 0.96, thickness: 6, timer: 0, lifetime: 0.6 });
          rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 640, alpha: 0.96, speed: 400, color: '#a855f7' });
          rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 460, alpha: 0.9, speed: 300, color: '#f43f5e' });
        }
      } else {
        b.shakeIntensity = Math.max(0, b.shakeIntensity - dt * 26);
        if (Math.random() < 0.4) {
          const a = Math.random() * Math.PI * 2;
          addParticle(rt, { x: cx + Math.cos(a) * 70, y: cy + Math.sin(a) * 70, dx: Math.cos(a) * 140, dy: Math.sin(a) * 140, alpha: 0.85, size: 3.5, color: '#e879f9' });
        }
      }
      rt.bossNameReveal = b.stateTimer <= 3.1 && b.stateTimer > 0.3;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.5;
        rt.bossNameReveal = false;
      }
      break;

    case 'phase_transition':
      b.pulseSize = 1.1 + Math.sin(b.animationTimer * 6) * 0.08;
      if (Math.random() < 0.65) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * 210, dy: Math.sin(a) * 210, alpha: 1, size: 4, color: '#c084fc' });
      }
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.6;
        initVoidTentacles(rt);
      }
      break;

    case 'idle':
      if (b.stateTimer <= 0) {
        const isNightmare = isNightmarePlus(rt);
        const isExtreme = isCataclysm(rt);
        const { pace: diffPace } = getDiffScale(rt);
        b.state = 'telegraph';
        b.stateTimer = isExtreme ? (isP2 ? 0.85 : 1.02) : isNightmare ? (isP2 ? 1.08 : 1.26) : (isP2 ? 1.15 : 1.4) / Math.min(1.25, diffPace);
        const p1 = ['void_rifts', 'tentacle_slash', 'void_drain', 'wall', 'boomerang', 'clone', 'abyss_blink', 'gravity_ring'];
        const p2 = ['void_rifts', 'tentacle_slam', 'void_vortex', 'wall', 'clone', 'sniper', 'abyss_blink', 'gravity_ring', 'spectral_cross'];
        const pool = isP2 ? p2 : p1;
        b.attackPattern = pool[Math.floor(Math.random() * pool.length)];

        const labelMap: Record<string, string> = {
          void_rifts: isNightmare ? 'CATACLYSMIC RIFT GRID' : 'DIMENSIONAL RIFT SLASH',
          abyss_blink: isNightmare ? 'HYPER BLINK AMBUSH' : 'DIMENSIONAL BLINK AMBUSH',
          gravity_ring: isNightmare ? 'TWIN COLLAPSING RINGS' : 'COLLAPSING VOID RING',
          spectral_cross: isNightmare ? 'HEX-ABYSS CROSS' : 'QUADRANT ABYSS CROSS',
          tentacle_slash: 'ABYSSAL TENTACLES',
          void_drain: 'EVENT HORIZON PULL',
          wall: isNightmare ? 'DOUBLE VOID CURTAIN' : 'VOID CURTAIN',
          boomerang: isNightmare ? 'STORM OF GLAIVES' : 'UMBRAL GLAIVES',
          clone: isNightmare ? 'LEGION OF MIRAGES' : 'PHANTOM MIRAGE',
          tentacle_slam: 'ALL TENTACLES SLAM',
          void_vortex: 'ABYSS VORTEX',
          sniper: isNightmare ? 'TRIPLE VOID SNIPER' : 'VOID SNIPER VOLLEY',
        };
        b.attackLabel = labelMap[b.attackPattern] || '';

        if (b.attackPattern === 'wall') {
          if (Math.random() > 0.5) {
            const sx = Math.random() > 0.5 ? -20 : rt.arenaWidth + 20;
            b.wallDirection = { isHorizontal: true, startX: sx, dirX: sx < 0 ? 1 : -1 };
          } else {
            const sy = Math.random() > 0.5 ? -20 : rt.arenaHeight + 20;
            b.wallDirection = { isHorizontal: false, startY: sy, dirY: sy < 0 ? 1 : -1 };
          }
        } else {
          b.wallDirection = null;
        }
        if (b.attackPattern === 'void_rifts') {
          spawnVoidRiftLines(rt, isNightmare ? (isP2 ? 7 : 6) : isP2 ? 5 : 4, isNightmare ? 0.78 : 0.9 / diffPace);
        }
        triggerBossVoice(rt, b.attackPattern);
      }
      break;

    case 'telegraph':
      b.pulseSize = 1 + Math.sin(b.animationTimer * 10) * 0.2;
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.stateTimer = isCataclysm(rt) ? (isP2 ? 3.4 : 3.7) : rt.difficulty === 'hard' ? (isP2 ? 2.95 : 3.25) : isP2 ? 2.8 : 3.2;
        b.attackTimer = 0;
      }
      break;

    case 'attacking': {
      b.attackTimer += dt;
      const isNightmare = isNightmarePlus(rt);
      const isExtreme = isCataclysm(rt);
      const { spd: diffSpd, pace: diffPace } = getDiffScale(rt);
      const nSpd = isExtreme ? 1.26 : isNightmare ? 1.08 : diffSpd;

      if (b.attackPattern === 'void_rifts') {
        const iv = isNightmare ? 1.02 : 1.3 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          spawnVoidRiftLines(rt, isNightmare ? (isP2 ? 7 : 6) : isP2 ? 5 : 4, isNightmare ? 0.78 : 0.9 / diffPace);
        }
      } else if (b.attackPattern === 'abyss_blink') {
        const iv = isNightmare ? 0.86 : 1.25 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          rt.voidRifts.push({ x: cx, y: cy, size: 12, maxSize: 70, alpha: 0.9, rotation: 0, growthRate: 160 });
          b.x = 180 + Math.random() * (rt.arenaWidth - b.size - 360);
          b.y = 140 + Math.random() * (rt.arenaHeight - b.size - 280);
          const ncx = b.x + b.size / 2;
          const ncy = b.y + b.size / 2;
          const ringCount = isNightmare ? 16 : 12;
          for (let i = 0; i < ringCount; i++) {
            const ang = (i / ringCount) * Math.PI * 2;
            pushBossProj(rt, { uid: rt.nextUid++, x: ncx, y: ncy, dx: Math.cos(ang) * 5.2 * nSpd, dy: Math.sin(ang) * 5.2 * nSpd, size: 15, speed: 1, color: '#e879f9', damage: 18, shape: 'shard' });
          }
          if (isNightmare) {
            const tp = getRandomAlivePlayer(rt);
            const aim = Math.atan2(tp.y + tp.size / 2 - ncy, tp.x + tp.size / 2 - ncx);
            for (const off of [-0.22, 0, 0.22]) {
              pushBossProj(rt, { uid: rt.nextUid++, x: ncx, y: ncy, dx: Math.cos(aim + off) * 8.2, dy: Math.sin(aim + off) * 8.2, size: 15, speed: 1, color: '#f43f5e', damage: 22, shape: 'lance' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('abyss_blink');
        }
      } else if (b.attackPattern === 'gravity_ring') {
        const iv = isNightmare ? 0.92 : 1.15 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const tx = tp.x + tp.size / 2;
          const ty = tp.y + tp.size / 2;
          const ringR = 330;
          const count = isNightmare ? (isP2 ? 22 : 18) : isP2 ? 18 : 14;
          const gapIdx = Math.floor(Math.random() * count);
          for (let i = 0; i < count; i++) {
            if (i === gapIdx || i === (gapIdx + 1) % count || (isNightmare && i === (gapIdx + 2) % count)) continue;
            const ang = (i / count) * Math.PI * 2;
            const sx = tx + Math.cos(ang) * ringR;
            const sy = ty + Math.sin(ang) * ringR;
            pushBossProj(rt, { uid: rt.nextUid++, x: sx, y: sy, dx: -Math.cos(ang) * 3.7 * nSpd, dy: -Math.sin(ang) * 3.7 * nSpd, size: 15, speed: 1, color: '#c084fc', damage: 22, shape: 'shard' });
          }
          // Nightmare adds an aligned inner ring with the exact same escape gap!
          if (isNightmare) {
            const innerR = 230;
            for (let i = 0; i < count; i++) {
              if (i === gapIdx || i === (gapIdx + 1) % count || i === (gapIdx + 2) % count) continue;
              const ang = (i / count) * Math.PI * 2;
              const sx = tx + Math.cos(ang) * innerR;
              const sy = ty + Math.sin(ang) * innerR;
              pushBossProj(rt, { uid: rt.nextUid++, x: sx, y: sy, dx: -Math.cos(ang) * 3.1, dy: -Math.sin(ang) * 3.1, size: 14, speed: 1, color: '#f43f5e', damage: 18, shape: 'shard' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('gravity_ring');
        }
      } else if (b.attackPattern === 'spectral_cross') {
        const iv = isNightmare ? 0.14 : 0.18 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const arms = isNightmare ? 6 : 4;
          const base = b.attackTimer * (isNightmare ? 2.6 : 2.2);
          for (let i = 0; i < arms; i++) {
            const ang = base + (i * Math.PI * 2) / arms;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 5.6 * nSpd, dy: Math.sin(ang) * 5.6 * nSpd, size: 15, speed: 1, color: i % 2 === 0 ? '#a855f7' : '#f43f5e', damage: 15, shape: 'shard' });
          }
          if (isNightmare && Math.floor(b.attackTimer / 0.72) > Math.floor((b.attackTimer - dt) / 0.72)) {
            for (let r = 0; r < 12; r++) {
              const ang = (r / 12) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.5, dy: Math.sin(ang) * 4.5, size: 14, speed: 1, color: '#e879f9', damage: 16, shape: 'orb' });
            }
          }
          if (Math.random() < 0.35) soundEngine.playBossAttackExecuteSfx('spectral_cross');
        }
      } else if (b.attackPattern === 'boomerang') {
        const iv = isNightmare ? 0.42 : 0.5 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const nd = isNightmare ? (isP2 ? 16 : 13) : isP2 ? 12 : 9;
          const phaseOffset = (Math.floor(b.attackTimer / iv) % 2) * (Math.PI / nd);
          for (let i = 0; i < nd; i++) {
            const ang = phaseOffset + (i / nd) * Math.PI * 2;
            const spd = (isP2 ? 7.2 : 6.2) * nSpd;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * spd, dy: Math.sin(ang) * spd, size: 19, speed: 1, color: '#22d3ee', type: 'boomerang', damage: 24, age: 0, turnTime: isNightmare ? 0.62 : 0.72 });
          }
          soundEngine.playBossAttackExecuteSfx('boomerang');
        }
      } else if (b.attackPattern === 'wall' && b.wallDirection) {
        const iv = isNightmare ? 0.62 : 0.85 / diffPace;
        if (b.attackTimer > 0.2 && Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const waveNum = Math.floor(b.attackTimer / iv);
          const np = isNightmare ? (isP2 ? 26 : 22) : isP2 ? 22 : 18;
          soundEngine.playBossAttackExecuteSfx('wall');
          const gapShift = isNightmare ? (waveNum % 2) * 3 : 0;
          const g1 = 4 + gapShift;
          const g2 = np - 5 - gapShift;
          if (b.wallDirection.isHorizontal) {
            for (let i = 0; i < np; i++) {
              if (i === g1 || i === g1 + 1 || i === g2 || i === g2 - 1) continue;
              pushBossProj(rt, { uid: rt.nextUid++, x: b.wallDirection.startX!, y: (i / np) * rt.arenaHeight, dx: b.wallDirection.dirX! * (isP2 ? 5.2 : 4.2) * nSpd, dy: 0, size: 19, speed: 1, color: '#c084fc', damage: 26, shape: 'shard' });
            }
          } else {
            for (let i = 0; i < np; i++) {
              if (i === g1 || i === g1 + 1 || i === g2 || i === g2 - 1) continue;
              pushBossProj(rt, { uid: rt.nextUid++, x: (i / np) * rt.arenaWidth, y: b.wallDirection.startY!, dx: 0, dy: b.wallDirection.dirY! * (isP2 ? 5.2 : 4.2) * nSpd, size: 19, speed: 1, color: '#c084fc', damage: 26, shape: 'shard' });
            }
          }
        }
      } else if (b.attackPattern === 'sniper') {
        const si = isNightmare ? 0.34 : 0.42 / diffPace;
        if (Math.floor(b.attackTimer / si) > Math.floor((b.attackTimer - dt) / si)) {
          const tp = getRandomAlivePlayer(rt);
          const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const offsets = isNightmare ? [-0.16, 0, 0.16] : [0];
          const spd = isNightmare ? 12.6 : 11.2 * diffSpd;
          offsets.forEach((off) => {
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(aim + off) * spd, dy: Math.sin(aim + off) * spd, size: 19, speed: 1, color: '#f43f5e', damage: 30, shape: 'lance' });
          });
          soundEngine.playBossAttackExecuteSfx('sniper');
        }
      } else if (b.attackPattern === 'clone') {
        if (b.attackTimer > 0.3 && b.attackTimer - dt <= 0.3) {
          const posList =
            isP2 || isNightmare
              ? [
                  { x: 160, y: 160 },
                  { x: rt.arenaWidth - 220, y: 160 },
                  { x: 160, y: rt.arenaHeight - 220 },
                  { x: rt.arenaWidth - 220, y: rt.arenaHeight - 220 },
                  ...(isNightmare ? [{ x: rt.arenaWidth / 2 - 27, y: 120 }] : []),
                ]
              : [
                  { x: 220, y: 200 },
                  { x: rt.arenaWidth - 280, y: 200 },
                  { x: rt.arenaWidth / 2 - 30, y: rt.arenaHeight - 220 },
                ];
          posList.forEach((pos) => {
            pushBossProj(rt, { uid: rt.nextUid++, x: pos.x, y: pos.y, dx: 0, dy: 0, size: 54, speed: 1, color: '#a855f7', type: 'phantom_clone', damage: 18, lifetime: isNightmare ? 3.1 : 2.7, shootTimer: 0.35, shootInterval: isNightmare ? 0.42 : (isP2 ? 0.5 : 0.65) / diffPace, canDamage: false, spawnInvulnerability: 0.55 });
          });
          soundEngine.playBossAttackExecuteSfx('clone');
        }
      } else if (b.attackPattern === 'tentacle_slash') {
        const iv = isNightmare ? 0.68 : 0.85 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          strikeTentacles(rt, isNightmare ? 6 : isP2 ? 5 : 3);
          const sc = isNightmare ? 16 : 12;
          for (let i = 0; i < sc; i++) {
            const ang = (i / sc) * Math.PI * 2 + b.attackTimer;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.6 * nSpd, dy: Math.sin(ang) * 4.6 * nSpd, size: 15, speed: 1, color: '#c084fc', damage: 18, shape: 'shard' });
          }
          soundEngine.playBossAttackExecuteSfx('tentacle_slash');
        }
      } else if (b.attackPattern === 'void_drain') {
        rt.players.forEach((p) => {
          if (p.state === 'alive' && !p.dashImmune) {
            const pdx = cx - (p.x + p.size / 2);
            const pdy = cy - (p.y + p.size / 2);
            const pd = Math.hypot(pdx, pdy) || 1;
            const pull = (isP2 ? 105 : 80) * (isNightmare ? 1.25 : diffSpd);
            p.x += (pdx / pd) * pull * dt;
            p.y += (pdy / pd) * pull * dt;
          }
        });
        const iv = isNightmare ? 0.16 : 0.22 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const ang = (b.attackTimer * 4.8) % (Math.PI * 2);
          const od = 125 + Math.sin(b.attackTimer * 3) * 24;
          pushBossProj(rt, { uid: rt.nextUid++, x: cx + Math.cos(ang) * od, y: cy + Math.sin(ang) * od, dx: Math.cos(ang + Math.PI / 2) * 4.8 * nSpd, dy: Math.sin(ang + Math.PI / 2) * 4.8 * nSpd, size: 15, speed: 1, color: '#a855f7', damage: 16, shape: 'shard' });
          if (isNightmare) {
            pushBossProj(rt, { uid: rt.nextUid++, x: cx - Math.cos(ang) * od, y: cy - Math.sin(ang) * od, dx: Math.cos(ang - Math.PI / 2) * 4.8 * nSpd, dy: Math.sin(ang - Math.PI / 2) * 4.8 * nSpd, size: 15, speed: 1, color: '#f43f5e', damage: 16, shape: 'shard' });
          }
        }
      } else if (b.attackPattern === 'tentacle_slam') {
        if (b.attackTimer - dt <= 0) {
          strikeTentacles(rt, rt.voidTentacles.length);
          soundEngine.playBossAttackExecuteSfx('tentacle_slam');
          rt.screenShake = Math.max(rt.screenShake, 12);
        }
        const iv = isNightmare ? 0.52 : 0.65 / diffPace;
        if (b.attackTimer > 0.65 && Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const sc = isNightmare ? 20 : 16;
          for (let i = 0; i < sc; i++) {
            const ang = (i / sc) * Math.PI * 2 + (isNightmare ? b.attackTimer * 0.4 : 0);
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 5.8 * nSpd, dy: Math.sin(ang) * 5.8 * nSpd, size: 15, speed: 1, color: '#f43f5e', damage: 22, shape: 'shard' });
          }
          soundEngine.playBossAttackExecuteSfx('tentacle_slam');
        }
      } else if (b.attackPattern === 'void_vortex') {
        if (b.attackTimer - dt <= 0) strikeTentacles(rt, isNightmare ? 5 : 3);
        const iv = isExtreme ? 0.11 : isNightmare ? 0.13 : 0.16 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const spiralAng = b.attackTimer * (isExtreme ? 8.4 : isNightmare ? 7.8 : 7.2);
          const arms = isExtreme ? 4 : isNightmare ? 3 : 2;
          for (let a = 0; a < arms; a++) {
            const ang = spiralAng + (a / arms) * Math.PI * 2;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 6.5 * nSpd, dy: Math.sin(ang) * 6.5 * nSpd, size: 15, speed: 1, color: a % 2 === 0 ? '#f43f5e' : '#a855f7', damage: 18, shape: 'shard' });
          }
          if (isNightmare && Math.floor(b.attackTimer / 0.85) > Math.floor((b.attackTimer - dt) / 0.85)) {
            for (let r = 0; r < (isExtreme ? 16 : 12); r++) {
              const ringA = (r / (isExtreme ? 16 : 12)) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ringA) * 4.4 * nSpd, dy: Math.sin(ringA) * 4.4 * nSpd, size: 14, speed: 1, color: '#22d3ee', damage: 16, shape: 'orb' });
            }
          }
        }
      }

      if (b.stateTimer <= 0) {
        completeBossAttackCycle(rt, isP2);
      }
      break;
    }

    case 'weakened':
      b.pulseSize = 0.82 + Math.sin(b.animationTimer * 6) * 0.14;
      emitBossWeakenedSparks(rt);
      if (b.stateTimer <= 0 || b.weakenedHits >= b.maxWeakenedHits) {
        b.state = 'idle';
        b.stateTimer = 1.9;
        b.attackLabel = '';
      }
      break;
  }
}

function spawnOniShrines(rt: GameRuntime) {
  rt.oniShrines = [];
  const positions =
    rt.numPlayers >= 2
      ? [{ x: 180, y: 180 }, { x: rt.arenaWidth - 220, y: 180 }]
      : [{ x: 180, y: 180 }, { x: rt.arenaWidth - 220, y: rt.arenaHeight - 220 }];
  const hp = rt.boss.phase === 2 ? 3 : 2;
  positions.forEach((pos, idx) => {
    rt.oniShrines.push({ x: pos.x + 20, y: pos.y + 20, size: 36, active: true, health: hp, maxHealth: hp, index: idx });
  });
}

function spawnKatanaCuts(rt: GameRuntime, count: number, telegraphDur = 0.88) {
  const targets = rt.players.filter((p) => p.state === 'alive');
  for (let i = 0; i < count; i++) {
    const tp = targets[i % Math.max(1, targets.length)] || rt.players[0];
    const px = tp.x + tp.size / 2;
    const py = tp.y + tp.size / 2;
    const ang = (i * Math.PI) / count + Math.random() * 0.5;
    rt.telegraphLines.push({
      x1: px - Math.cos(ang) * 950,
      y1: py - Math.sin(ang) * 950,
      x2: px + Math.cos(ang) * 950,
      y2: py + Math.sin(ang) * 950,
      timer: telegraphDur,
      maxTimer: telegraphDur,
      width: 13,
      color: '#f97316',
      kind: 'katana',
      triggered: false,
    });
  }
}

function updateOniBoss(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  if (b.health <= 0) return;
  const isP2 = b.phase === 2;
  b.animationTimer += dt;
  b.stateTimer -= dt;
  b.pulseSize = 1 + Math.sin(b.animationTimer * 3) * 0.08;
  b.rotationAngle += dt * (isP2 ? 2.2 : 1.1);
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;

  rt.players.forEach((p) => {
    if (p.sealed) {
      p.sealTimer -= dt;
      if (b.channelKind === 'demon_seal_purge') {
        if (p.sealTimer < 0.1) p.sealTimer = 0.1;
      } else if (p.sealTimer <= 0) {
        p.sealed = false;
        p.sealTimer = 0;
      }
    }
  });

  for (let si = rt.oniSpiritBombs.length - 1; si >= 0; si--) {
    const bomb = rt.oniSpiritBombs[si];
    bomb.lifetime -= dt;
    if (bomb.lifetime <= 0) {
      rt.oniSpiritBombs.splice(si, 1);
      continue;
    }
    const tp = getRandomAlivePlayer(rt);
    const bdx = tp.x + tp.size / 2 - bomb.x;
    const bdy = tp.y + tp.size / 2 - bomb.y;
    const bd = Math.hypot(bdx, bdy) || 1;
    bomb.vx += (bdx / bd) * bomb.homingStr * dt * 0.055;
    bomb.vy += (bdy / bd) * bomb.homingStr * dt * 0.055;
    const bspd = Math.hypot(bomb.vx, bomb.vy);
    if (bspd > bomb.maxSpeed) {
      bomb.vx = (bomb.vx / bspd) * bomb.maxSpeed;
      bomb.vy = (bomb.vy / bspd) * bomb.maxSpeed;
    }
    bomb.x += bomb.vx * (dt * 60);
    bomb.y += bomb.vy * (dt * 60);
    if (bomb.x < bomb.radius) bomb.vx = Math.abs(bomb.vx);
    if (bomb.x > rt.arenaWidth - bomb.radius) bomb.vx = -Math.abs(bomb.vx);
    if (bomb.y < bomb.radius) bomb.vy = Math.abs(bomb.vy);
    if (bomb.y > rt.arenaHeight - bomb.radius) bomb.vy = -Math.abs(bomb.vy);

    let hit = false;
    for (const t of rt.players) {
      if (doesFrontShieldInterceptPoint(t, bomb.x, bomb.y, bomb.radius)) {
        soundEngine.playParry();
        rt.score += 80;
        rt.energyWaves.push({ x: bomb.x, y: bomb.y, radius: 10, maxRadius: 72, alpha: 0.85, speed: 320, color: '#38bdf8' });
        addFloatingText(rt, bomb.x, bomb.y - 16, 'BOMB PURIFIED!', '#38bdf8', 1.1);
        hit = true;
        break;
      }
    }
    if (hit) {
      rt.oniSpiritBombs.splice(si, 1);
      continue;
    }

    rt.players.forEach((p) => {
      if (!hit && p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.postDashInvulnerability <= 0 && p.cloakTimer <= 0) {
        const dist = Math.hypot(p.x + p.size / 2 - bomb.x, p.y + p.size / 2 - bomb.y);
        if (dist < bomb.radius + p.size / 2) {
          damagePlayer(rt, p, 34);
          for (let pi = 0; pi < 8; pi++) {
            const ba = (pi / 8) * Math.PI * 2;
            pushBossProj(rt, { uid: rt.nextUid++, x: bomb.x, y: bomb.y, dx: Math.cos(ba) * 4, dy: Math.sin(ba) * 4, size: 14, speed: 1, color: '#f97316', damage: 18, shape: 'ember' });
          }
          hit = true;
        }
      }
    });
    if (hit) rt.oniSpiritBombs.splice(si, 1);
  }

  for (let zi = rt.oniCursedZones.length - 1; zi >= 0; zi--) {
    const zone = rt.oniCursedZones[zi];
    zone.lifetime -= dt;
    if (zone.lifetime <= 0) {
      rt.oniCursedZones.splice(zi, 1);
      continue;
    }
    zone.alpha = Math.min(1, zone.lifetime / 1.5) * 0.65;
    if (zone.radius < zone.maxRadius) zone.radius += zone.growthRate * dt;
    zone.damageTimer += dt;
    if (zone.damageTimer > 0.9) {
      zone.damageTimer = 0;
      rt.players.forEach((p) => {
        if (p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.cloakTimer <= 0) {
          if (Math.hypot(p.x + p.size / 2 - zone.x, p.y + p.size / 2 - zone.y) < zone.radius) {
            damagePlayer(rt, p, 18);
          }
        }
      });
    }
  }

  rt.oniShrines.forEach((shrine) => {
    if (!shrine.active) return;
    rt.players.forEach((player) => {
      if (
        player.state === 'alive' &&
        player.hasKnife &&
        Math.abs(player.x + player.size / 2 - shrine.x) < shrine.size &&
        Math.abs(player.y + player.size / 2 - shrine.y) < shrine.size
      ) {
        const dmg = hasBoon(rt, 'berserker_blade') ? shrine.health : 1;
        shrine.health -= dmg;
        if (!rt.cheats.alwaysArmed) {
          player.hasKnife = false;
          repositionKnifeForPlayer(rt, player);
        }
        rt.screenShake = Math.max(rt.screenShake, 10);
        soundEngine.playBossDamaged();
        addSlashArc(rt, shrine.x, shrine.y, player.facingAngle, '#f97316', 48);
        if (shrine.health <= 0) {
          shrine.active = false;
          soundEngine.playParry();
          rt.score += Math.round(220 * rt.diffSettings.scoreMultiplier);
          addFloatingText(rt, shrine.x, shrine.y - 24, 'SHRINE SHATTERED!', '#fbbf24', 1.1);
        }
      }
    });
  });

  if (b.channelKind) {
    b.pulseSize = 1.08 + Math.sin(b.animationTimer * 12) * 0.1;
    b.attackLabel = '';
    return;
  }

  switch (b.state) {
    case 'comic_intro':
      if (b.entryPhase === 0) {
        soundEngine.playBossCinematicIntro('oni', 'Eight Gates of Slaughter open. Kneel before steel and ash!');
        b.entryPhase = 1;
      } else if (b.entryPhase === 1) {
        if (Math.random() < 0.78) {
          addParticle(rt, {
            x: cx + (Math.random() - 0.5) * 165,
            y: cy + 68,
            dx: (Math.random() - 0.5) * 90,
            dy: -200 - Math.random() * 170,
            alpha: 0.95,
            size: 4 + Math.random() * 3,
            color: Math.random() < 0.5 ? '#ef4444' : '#fbbf24',
          });
        }
        if (b.stateTimer <= 4.25) {
          b.entryPhase = 3;
          b.shakeIntensity = 30;
          rt.screenShake = Math.max(rt.screenShake, 26);
          rt.warningFlash = 0.42;
          soundEngine.playLanding();
          rt.comicSlashes.push({ x: cx - 360, y: cy - 200, angle: 0.62, length: 840, alpha: 0.97, thickness: 7, timer: 0, lifetime: 0.6 });
          rt.comicSlashes.push({ x: cx - 360, y: cy + 200, angle: -0.62, length: 840, alpha: 0.97, thickness: 7, timer: 0, lifetime: 0.6 });
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 640, alpha: 0.96, speed: 390, color: '#f97316' });
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 480, alpha: 0.9, speed: 310, color: '#ef4444' });
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * Math.PI * 2;
            const sp = 210 + Math.random() * 160;
            addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, alpha: 1, size: 4.5, color: i % 2 === 0 ? '#f97316' : '#fef08a' });
          }
        }
      } else {
        b.shakeIntensity = Math.max(0, b.shakeIntensity - dt * 28);
        if (Math.random() < 0.4) {
          const a = Math.random() * Math.PI * 2;
          addParticle(rt, { x: cx + Math.cos(a) * 65, y: cy + Math.sin(a) * 65, dx: Math.cos(a) * 140, dy: Math.sin(a) * 140, alpha: 0.85, size: 3.5, color: '#fb923c' });
        }
      }
      rt.bossNameReveal = b.stateTimer <= 3.1 && b.stateTimer > 0.3;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.5;
        rt.bossNameReveal = false;
      }
      break;

    case 'phase_transition':
      b.pulseSize = 1.1 + Math.sin(b.animationTimer * 6) * 0.08;
      if (Math.random() < 0.65) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * 220, dy: Math.sin(a) * 220, alpha: 1, size: 4, color: '#fb923c' });
      }
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.6;
      }
      break;

    case 'idle':
      if (b.stateTimer <= 0) {
        const isNightmare = isNightmarePlus(rt);
        const isExtreme = isCataclysm(rt);
        const { pace: diffPace } = getDiffScale(rt);
        b.state = 'telegraph';
        b.stateTimer = isExtreme ? (isP2 ? 0.84 : 1.02) : isNightmare ? (isP2 ? 1.04 : 1.24) : (isP2 ? 1.12 : 1.38) / Math.min(1.25, diffPace);
        const p1 = ['iaijutsu_cut', 'thunder_step', 'shrine_shatter', 'katana_wave', 'oni_barrage', 'spirit_bomb', 'hellfire_pillars'];
        const p2 = ['iaijutsu_cut', 'thunder_step', 'shrine_shatter', 'katana_wave', 'eight_gate_lotus', 'oni_barrage', 'cursed_zone', 'hellfire_pillars', 'soul_seal_combo'];
        const pool = isP2 ? p2 : p1;
        b.attackPattern = pool[Math.floor(Math.random() * pool.length)];

        const labelMap: Record<string, string> = {
          iaijutsu_cut: isNightmare ? 'SHOGUN MULTI-SLASH' : 'IAIJUTSU CROSS-SLASH',
          thunder_step: isNightmare ? 'LIGHTNING BLITZ IAIDO' : 'DEMON STEP IAIDO',
          hellfire_pillars: isNightmare ? 'TWIN HELLFIRE ERUPTION' : 'HELLFIRE ERUPTION',
          eight_gate_lotus: isNightmare ? 'TWELVE-PETAL LOTUS' : 'EIGHT-GATE LOTUS',
          shrine_shatter: 'TORII SEAL RITUAL',
          katana_wave: isNightmare ? 'WHIRLWIND BLADE STORM' : 'FOUR-QUADRANT BLADE FAN',
          oni_barrage: isNightmare ? 'SERPENT WEAVE BARRAGE' : 'EIGHT-SERPENT SPIRAL',
          spirit_bomb: 'HOMING ONI ORBS',
          cursed_zone: 'CRIMSON BLOOD SIGILS',
          soul_seal_combo: 'SOUL BINDING CURSE',
        };
        b.attackLabel = labelMap[b.attackPattern] || '';
        if (b.attackPattern === 'iaijutsu_cut') {
          spawnKatanaCuts(rt, isNightmare ? (isP2 ? 6 : 5) : isP2 ? 4 : 3, isNightmare ? 0.74 : 0.88 / diffPace);
        }
        triggerBossVoice(rt, b.attackPattern);
      }
      break;

    case 'telegraph':
      b.pulseSize = 1 + Math.sin(b.animationTimer * 10) * 0.25;
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.stateTimer =
          b.attackPattern === 'shrine_shatter'
            ? isNightmarePlus(rt)
              ? 5.6
              : 6.0
            : isCataclysm(rt)
            ? isP2
              ? 3.3
              : 3.6
            : rt.difficulty === 'hard'
            ? isP2
              ? 2.85
              : 3.15
            : isP2
            ? 2.7
            : 3.1;
        b.attackTimer = 0;
        if (b.attackPattern === 'shrine_shatter') {
          spawnOniShrines(rt);
          showPhaseAnnounce(rt, 'SHATTER BOTH TORII SHRINES!', '#f97316', 2.2);
        } else if (b.attackPattern === 'soul_seal_combo') {
          showPhaseAnnounce(
            rt,
            rt.numPlayers === 2 ? 'SOUL SEALED — TOUCH YOUR PARTNER!' : 'SOUL SEALED — MASH DASH!',
            '#f43f5e',
            2.2
          );
        }
      }
      break;

    case 'attacking': {
      b.attackTimer += dt;
      const isNightmare = isNightmarePlus(rt);
      const isExtreme = isCataclysm(rt);
      const { spd: diffSpd, pace: diffPace } = getDiffScale(rt);
      const spd = (isP2 ? 1.3 : 1.05) * (isExtreme ? 1.24 : isNightmare ? 1.06 : diffSpd);

      if (b.attackPattern === 'iaijutsu_cut') {
        const iv = isNightmare ? 0.98 : 1.3 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          spawnKatanaCuts(rt, isNightmare ? (isP2 ? 6 : 5) : isP2 ? 4 : 3, isNightmare ? 0.74 : 0.88 / diffPace);
        }
      } else if (b.attackPattern === 'thunder_step') {
        const iv = isNightmare ? 0.68 : 1.05 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const oldX = cx;
          const oldY = cy;
          b.x = 200 + Math.random() * (rt.arenaWidth - b.size - 400);
          b.y = 180 + Math.random() * (rt.arenaHeight - b.size - 360);
          const newX = b.x + b.size / 2;
          const newY = b.y + b.size / 2;
          rt.telegraphLines.push({
            x1: oldX,
            y1: oldY,
            x2: newX,
            y2: newY,
            timer: isNightmare ? 0.64 : 0.72,
            maxTimer: isNightmare ? 0.64 : 0.72,
            width: 16,
            color: '#ef4444',
            kind: 'katana',
            triggered: false,
          });
          if (isNightmare) {
            for (let i = 0; i < 10; i++) {
              const ang = (i / 10) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: newX, y: newY, dx: Math.cos(ang) * 4.8, dy: Math.sin(ang) * 4.8, size: 14, speed: 1, color: '#fbbf24', damage: 18, shape: 'ember' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('thunder_step');
        }
      } else if (b.attackPattern === 'hellfire_pillars') {
        const iv = isNightmare ? 0.72 : 0.95 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const count = isNightmare ? 2 : 1;
          for (let c = 0; c < count; c++) {
            const tp = getRandomAlivePlayer(rt);
            const px = Math.max(90, Math.min(rt.arenaWidth - 90, tp.x + tp.size / 2 + (Math.random() - 0.5) * (c === 0 ? 130 : 240)));
            const py = Math.max(90, Math.min(rt.arenaHeight - 90, tp.y + tp.size / 2 + (Math.random() - 0.5) * (c === 0 ? 130 : 240)));
            rt.oniCursedZones.push({
              x: px,
              y: py,
              radius: 24,
              maxRadius: isNightmare ? 115 : isP2 ? 105 : 85,
              growthRate: isNightmare ? 56 : 45,
              alpha: 0.85,
              lifetime: 4.5,
              color: 'rgba(239,68,68,0.85)',
              damageTimer: 0,
            });
            const burst = isNightmare ? 12 : 8;
            for (let i = 0; i < burst; i++) {
              const ang = (i / burst) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: px, y: py, dx: Math.cos(ang) * (isNightmare ? 5.1 : 4.4 * diffSpd), dy: Math.sin(ang) * (isNightmare ? 5.1 : 4.4 * diffSpd), size: 15, speed: 1, color: '#f97316', damage: 22, shape: 'ember' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('hellfire_pillars');
        }
      } else if (b.attackPattern === 'eight_gate_lotus') {
        const iv = isNightmare ? 0.18 : 0.24 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const step = Math.floor(b.attackTimer / iv);
          const petals = isNightmare ? 12 : 8;
          const base = step * 0.28 * (step % 2 === 0 ? 1 : -1);
          for (let i = 0; i < petals; i++) {
            const ang = base + (i / petals) * Math.PI * 2;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang) * 5.6 * spd,
              dy: Math.sin(ang) * 5.6 * spd,
              size: 15,
              speed: 1,
              color: step % 2 === 0 ? '#fbbf24' : '#f43f5e',
              damage: 16,
              shape: 'ember',
            });
          }
          if (step % 2 === 0) soundEngine.playBossAttackExecuteSfx('eight_gate_lotus');
        }
      } else if (b.attackPattern === 'shrine_shatter') {
        if (rt.oniShrines.every((s) => !s.active)) {
          triggerBossExposedWindow(rt, 'SANCTUM BROKEN — 2X DAMAGE!');
          return;
        }
        const iv = isNightmare ? 1.3 : 1.8 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const offsets = isNightmare ? [-0.32, 0.32] : [0];
          offsets.forEach((off) => {
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(aim + off) * 3.8 * diffSpd, dy: Math.sin(aim + off) * 3.8 * diffSpd, size: 18, speed: 1, color: '#f97316', type: 'homing', homingStr: isNightmare ? 0.08 : 0.055, damage: 24, shape: 'missile' });
          });
          if (isNightmare) {
            for (let i = 0; i < 10; i++) {
              const ang = (i / 10) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.4, dy: Math.sin(ang) * 4.4, size: 14, speed: 1, color: '#fbbf24', damage: 16, shape: 'ember' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('shrine_shatter');
        }
        if (b.stateTimer <= 0) {
          rt.oniShrines = [];
          b.state = 'idle';
          b.stateTimer = 1.0;
          b.attackLabel = '';
        }
      } else if (b.attackPattern === 'spirit_bomb') {
        const iv = isNightmare ? 1.02 : 1.3 / diffPace;
        if (b.attackTimer > 0.25 && Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const nb = isNightmare ? (isP2 ? 4 : 3) : isP2 ? 3 : 2;
          for (let i = 0; i < nb; i++) {
            const angle = Math.random() * Math.PI * 2;
            rt.oniSpiritBombs.push({ x: cx + Math.cos(angle) * 55, y: cy + Math.sin(angle) * 55, vx: Math.cos(angle) * 1.6, vy: Math.sin(angle) * 1.6, radius: 26, maxSpeed: (isNightmare ? 4.0 : isP2 ? 3.5 : 2.7) * diffSpd, homingStr: isNightmare ? 118 : isP2 ? 98 : 74, lifetime: 5.5 });
          }
          soundEngine.playBossAttackExecuteSfx('spirit_bomb');
        }
      } else if (b.attackPattern === 'cursed_zone') {
        const iv = isNightmare ? 0.68 : 0.85 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const np = isNightmare ? 5 : isP2 ? 4 : 3;
          for (let i = 0; i < np; i++) {
            rt.oniCursedZones.push({ x: 140 + Math.random() * (rt.arenaWidth - 280), y: 140 + Math.random() * (rt.arenaHeight - 280), radius: 22, maxRadius: isNightmare ? 108 : isP2 ? 98 : 78, growthRate: 38, alpha: 0.7, lifetime: 5.5, color: isP2 ? 'rgba(244,63,94,0.8)' : 'rgba(234,88,12,0.8)', damageTimer: 0 });
          }
          if (isNightmare) {
            for (let i = 0; i < 8; i++) {
              const ang = (i / 8) * Math.PI * 2 + b.attackTimer;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.9, dy: Math.sin(ang) * 4.9, size: 15, speed: 1, color: '#ef4444', damage: 18, shape: 'ember' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('cursed_zone');
        }
      } else if (b.attackPattern === 'katana_wave') {
        const iv = isNightmare ? 0.52 : 0.7 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const waveNum = Math.floor(b.attackTimer / iv);
          const waveAngles = [waveNum * 0.45, waveNum * 0.45 + Math.PI / 2, waveNum * 0.45 + Math.PI, waveNum * 0.45 + (Math.PI * 3) / 2];
          const safeIdx = waveNum % 4;
          const np = isNightmare ? 12 : isP2 ? 10 : 8;
          waveAngles.forEach((baseAng, idx) => {
            if (idx === safeIdx) return;
            for (let i = 0; i < np; i++) {
              const spread = (i - np / 2) * (isNightmare ? 0.075 : 0.085);
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(baseAng + spread) * 6.4 * spd, dy: Math.sin(baseAng + spread) * 6.4 * spd, size: 16, speed: 1, color: isP2 ? '#f43f5e' : '#f97316', damage: 20, shape: 'lance' });
            }
          });
          soundEngine.playBossAttackExecuteSfx('katana_wave');
        }
      } else if (b.attackPattern === 'oni_barrage') {
        const iv = isExtreme ? 0.31 : isNightmare ? 0.36 : 0.5 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const isFast = Math.floor(b.attackTimer / iv) % 2 === 0;
          const count = isExtreme ? 18 : isNightmare ? 14 : 10;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + b.attackTimer * 0.55;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * (isFast ? 7.5 * spd : 3.2 * spd), dy: Math.sin(ang) * (isFast ? 7.5 * spd : 3.2 * spd), size: isFast ? 14 : 18, speed: 1, color: isFast ? '#fbbf24' : '#ef4444', damage: isFast ? 16 : 24, shape: isFast ? 'lance' : 'ember' });
          }
          soundEngine.playBossAttackExecuteSfx('oni_barrage');
        }
      } else if (b.attackPattern === 'soul_seal_combo') {
        if (b.attackTimer - dt <= 0) {
          soundEngine.playBossAttackExecuteSfx('soul_seal_combo');
          rt.players.forEach((p) => {
            if (p.state === 'alive') {
              p.sealed = true;
              p.sealTimer = rt.numPlayers === 1 ? 1.7 : 2.5;
            }
          });
        }
        if (isNightmare && Math.floor(b.attackTimer / 0.8) > Math.floor((b.attackTimer - dt) / 0.8)) {
          for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2 + b.attackTimer;
            pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ang) * 4.4, dy: Math.sin(ang) * 4.4, size: 15, speed: 1, color: '#f97316', damage: 16, shape: 'ember' });
          }
        }
      }

      if (b.stateTimer <= 0 && b.attackPattern !== 'shrine_shatter') {
        completeBossAttackCycle(rt, isP2);
      }
      break;
    }

    case 'weakened':
      b.pulseSize = 0.82 + Math.sin(b.animationTimer * 6) * 0.14;
      emitBossWeakenedSparks(rt);
      if (b.stateTimer <= 0 || b.weakenedHits >= b.maxWeakenedHits) {
        b.state = 'idle';
        b.stateTimer = 1.9;
        b.attackLabel = '';
        rt.oniShrines = [];
      }
      break;
  }
}

function grantCoopResonance(rt: GameRuntime, announceText: string, color: string) {
  const cx = rt.boss.x + rt.boss.size / 2;
  const cy = rt.boss.y + rt.boss.size / 2;
  soundEngine.playCoopResonance();
  rt.bossProjectiles = [];
  rt.score += Math.round(480 * rt.diffSettings.scoreMultiplier);
  rt.stylePoints = Math.min(100, rt.stylePoints + 16);
  rt.eclipseCounterFlashTimer = 0.65;
  rt.players.forEach((p) => {
    if (p.state === 'alive') {
      p.hp = Math.min(p.maxHp, p.hp + 10);
      p.overdriveTimer = Math.max(p.overdriveTimer, 2.2);
      addFloatingText(rt, p.x + p.size / 2, p.y - 16, '+10 HP · RESONANCE', '#34d399', 1.0);
    }
  });
  addFloatingText(rt, cx, cy - 66, announceText, color, 1.25);
}

function triggerCoopPunishment(rt: GameRuntime, reasonBanner: string, punishPlayers: Player[], backlashDmg: number) {
  const b = rt.boss;
  const isNightmare = isNightmarePlus(rt);
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;

  rt.eclipseBeacons = [];
  rt.eclipsePylons = [];
  rt.eclipsePrison = null;
  rt.eclipseMirrors = [];
  rt.eclipseSyncTimer = 0;
  rt.eclipseTetherTimer = 0;
  rt.eclipseSanctuaryActive = false;

  // Punish failed teamwork: reset boss exposure progress, empower boss slightly, and trigger backlash
  b.attacksBeforeVulnerable = 0;
  b.posture = 0;
  b.postureUnlocked = false;
  b.postureDecayGrace = 0;
  b.health = Math.min(b.maxHealth, b.health + (isNightmare ? 6 : 4));
  rt.warningFlash = 0.55;
  rt.screenShake = Math.max(rt.screenShake, 22);
  soundEngine.playBossAttackExecuteSfx('coop_punishment');
  triggerBossVoice(rt, 'coop_punishment');
  showPhaseAnnounce(rt, reasonBanner, '#ef4444', 2.8);
  addFloatingText(rt, cx, cy - 68, 'TEAMWORK FAILED — JUDGMENT!', '#ef4444', 1.35);

  rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 960, alpha: 0.95, speed: 680, color: '#ef4444' });
  rt.energyWaves.push({ x: cx, y: cy, radius: 12, maxRadius: 820, alpha: 0.9, speed: 560, color: '#fbbf24' });

  punishPlayers.forEach((p) => {
    if (p.state === 'alive') {
      p.invulnFrames = 0;
      p.dashImmune = false;
      p.postDashInvulnerability = 0;
      damagePlayer(rt, p, backlashDmg);
    }
  });

  // Launch immediate Dual Polarity Shock Ring + converging Celestial Guillotine slashes at both players
  const burstCount = isNightmare ? 22 : 16;
  for (let i = 0; i < burstCount; i++) {
    const ang = (i / burstCount) * Math.PI * 2;
    pushBossProj(rt, {
      uid: rt.nextUid++,
      x: cx,
      y: cy,
      dx: Math.cos(ang) * (isNightmare ? 6.2 : 5.2),
      dy: Math.sin(ang) * (isNightmare ? 6.2 : 5.2),
      size: 16,
      speed: 1,
      color: i % 2 === 0 ? '#ef4444' : '#fbbf24',
      damage: 22,
      shape: 'ember',
    });
  }

  const cutsPerPlayer = isNightmare ? 3 : 2;
  rt.players.forEach((tp) => {
    if (tp.state !== 'alive') return;
    const px = tp.x + tp.size / 2;
    const py = tp.y + tp.size / 2;
    for (let c = 0; c < cutsPerPlayer; c++) {
      const ang = (c / cutsPerPlayer) * Math.PI + (Math.random() - 0.5) * 0.35;
      rt.telegraphLines.push({
        x1: px - Math.cos(ang) * 760,
        y1: py - Math.sin(ang) * 760,
        x2: px + Math.cos(ang) * 760,
        y2: py + Math.sin(ang) * 760,
        timer: isNightmare ? 0.82 : 0.94,
        maxTimer: isNightmare ? 0.82 : 0.94,
        width: 15,
        color: '#ef4444',
        kind: 'katana',
        triggered: false,
      });
    }
  });

  b.attackPattern = 'coop_punishment';
  b.attackLabel = 'JUDGMENT: BROKEN BOND!';
  b.state = 'attacking';
  b.stateTimer = isNightmare ? 4.4 : 3.6;
  b.attackTimer = 0;
}

function updateEclipseBoss(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  if (b.health <= 0) return;
  const isP2 = b.phase === 2;
  b.animationTimer += dt;
  b.stateTimer -= dt;
  b.pulseSize = 1 + Math.sin(b.animationTimer * 2.6) * 0.06;
  b.rotationAngle += dt * (isP2 ? 1.85 : 1.05);
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;

  if (rt.eclipseCounterFlashTimer > 0) {
    rt.eclipseCounterFlashTimer = Math.max(0, rt.eclipseCounterFlashTimer - dt);
  }
  if (rt.eclipseMarkTimer > 0) {
    rt.eclipseMarkTimer -= dt;
    if (rt.eclipseMarkTimer <= 0) {
      rt.eclipseMarkedBy = null;
      rt.eclipseMarkTimer = 0;
    }
  }

  const aliveCoopPlayers = rt.players.filter((p) => p.state === 'alive');
  const bothAliveCoop = rt.numPlayers >= 2 && aliveCoopPlayers.length >= 2;

  // Update Starfall Meteor zones
  for (let zi = rt.oniCursedZones.length - 1; zi >= 0; zi--) {
    const zone = rt.oniCursedZones[zi];
    zone.lifetime -= dt;
    if (zone.lifetime <= 0) {
      rt.oniCursedZones.splice(zi, 1);
      continue;
    }
    zone.alpha = Math.min(1, zone.lifetime / 1.2) * 0.65;
    if (zone.radius < zone.maxRadius) zone.radius += zone.growthRate * dt;
    zone.damageTimer += dt;
    if (zone.damageTimer > 0.85) {
      zone.damageTimer = 0;
      rt.players.forEach((p) => {
        if (p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.cloakTimer <= 0) {
          if (Math.hypot(p.x + p.size / 2 - zone.x, p.y + p.size / 2 - zone.y) < zone.radius) {
            damagePlayer(rt, p, 18);
          }
        }
      });
    }
  }

  // Update Eclipse Pylons (2P Polarity-Attuned synchronized shattering; 1P single pylon)
  rt.eclipsePylons.forEach((pylon) => {
    if (!pylon.active) {
      if (bothAliveCoop && pylon.rekindleTimer > 0) {
        pylon.rekindleTimer -= dt;
        if (pylon.rekindleTimer <= 0 && rt.eclipsePylons.some((other) => other.active)) {
          pylon.active = true;
          pylon.hp = 1;
          soundEngine.playEnemySpawn();
          addFloatingText(rt, pylon.x, pylon.y - 28, 'REKINDLED!', pylon.role === 'solar' ? '#fbbf24' : '#38bdf8', 1.0);
        }
      }
      return;
    }
    rt.players.forEach((player) => {
      if (
        player.state === 'alive' &&
        player.hasKnife &&
        Math.hypot(player.x + player.size / 2 - pylon.x, player.y + player.size / 2 - pylon.y) <
          pylon.size + player.size * 0.55
      ) {
        const polarityMatch =
          bothAliveCoop &&
          ((pylon.role === 'solar' && player.id % 2 === 1) || (pylon.role === 'lunar' && player.id % 2 === 0));
        const dmg = hasBoon(rt, 'berserker_blade') || polarityMatch ? pylon.hp : 1;
        pylon.hp = Math.max(0, pylon.hp - dmg);
        if (!rt.cheats.alwaysArmed) {
          player.hasKnife = false;
          repositionKnifeForPlayer(rt, player);
        }
        rt.screenShake = Math.max(rt.screenShake, 10);
        soundEngine.playBossDamaged();
        addSlashArc(rt, pylon.x, pylon.y, player.facingAngle, pylon.role === 'lunar' ? '#38bdf8' : '#fbbf24', 52);
        if (pylon.hp <= 0) {
          pylon.active = false;
          pylon.rekindleTimer = bothAliveCoop ? 4.0 : 0;
          soundEngine.playParry();
          rt.score += Math.round(240 * rt.diffSettings.scoreMultiplier);
          addFloatingText(
            rt,
            pylon.x,
            pylon.y - 26,
            polarityMatch ? 'POLARITY SHATTER!' : 'PYLON SHATTERED!',
            '#fde047',
            1.05
          );
        } else {
          addFloatingText(rt, pylon.x, pylon.y - 24, 'WRONG POLARITY (-1)', '#cbd5e1', 0.9);
        }
      }
    });
  });

  // Check Party Sanctuary Proximity during eclipse_tether
  if (b.state === 'attacking' && b.attackPattern === 'eclipse_tether' && bothAliveCoop) {
    let linked = false;
    for (let i = 0; i < aliveCoopPlayers.length && !linked; i++) {
      for (let j = i + 1; j < aliveCoopPlayers.length; j++) {
        const a = aliveCoopPlayers[i];
        const c = aliveCoopPlayers[j];
        if (Math.hypot(a.x + a.size / 2 - (c.x + c.size / 2), a.y + a.size / 2 - (c.y + c.size / 2)) <= 215) {
          linked = true;
          break;
        }
      }
    }
    rt.eclipseSanctuaryActive = linked;
  } else {
    rt.eclipseSanctuaryActive = false;
  }

  if (b.channelKind) {
    b.pulseSize = 1.08 + Math.sin(b.animationTimer * 12) * 0.1;
    b.attackLabel = '';
    return;
  }

  switch (b.state) {
    case 'comic_intro':
      if (b.entryPhase === 0) {
        soundEngine.playBossCinematicIntro('eclipse', 'Sun and Moon as one. Witness the eclipse of all souls.');
        b.entryPhase = 1;
      } else if (b.entryPhase === 1) {
        if (Math.random() < 0.78) {
          const a = Math.random() * Math.PI * 2;
          const isSolar = Math.random() < 0.5;
          addParticle(rt, {
            x: cx + Math.cos(a) * 220,
            y: cy + Math.sin(a) * 220,
            dx: -Math.cos(a) * 195,
            dy: -Math.sin(a) * 195,
            alpha: 0.95,
            size: 4.5,
            color: isSolar ? '#fbbf24' : '#38bdf8',
          });
        }
        if (b.stateTimer <= 4.2) {
          b.entryPhase = 3;
          b.shakeIntensity = 26;
          rt.screenShake = Math.max(rt.screenShake, 26);
          rt.warningFlash = 0.44;
          soundEngine.playLanding();
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 680, alpha: 0.95, speed: 400, color: '#fbbf24' });
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 560, alpha: 0.92, speed: 340, color: '#38bdf8' });
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 400, alpha: 0.88, speed: 280, color: '#ffffff' });
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * Math.PI * 2;
            const sp = 210 + Math.random() * 160;
            addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, alpha: 1, size: 4.5, color: i % 2 === 0 ? '#fbbf24' : '#38bdf8' });
          }
        }
      } else {
        b.shakeIntensity = Math.max(0, b.shakeIntensity - dt * 26);
        if (Math.random() < 0.42) {
          const a = Math.random() * Math.PI * 2;
          addParticle(rt, { x: cx + Math.cos(a) * 76, y: cy + Math.sin(a) * 76, dx: Math.cos(a) * 135, dy: Math.sin(a) * 135, alpha: 0.85, size: 3.5, color: Math.random() < 0.5 ? '#fbbf24' : '#38bdf8' });
        }
      }
      rt.bossNameReveal = b.stateTimer <= 3.1 && b.stateTimer > 0.3;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.5;
        rt.bossNameReveal = false;
      }
      break;

    case 'phase_transition':
      b.pulseSize = 1.08 + Math.sin(b.animationTimer * 6) * 0.06;
      if (Math.random() < 0.6) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, {
          x: cx,
          y: cy,
          dx: Math.cos(a) * 210,
          dy: Math.sin(a) * 210,
          alpha: 0.95,
          size: 4,
          color: Math.random() < 0.5 ? '#fbbf24' : '#38bdf8',
        });
      }
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 1.6;
      }
      break;

    case 'idle':
      if (b.stateTimer <= 0) {
        const isNightmare = isNightmarePlus(rt);
        const isExtreme = isCataclysm(rt);
        const { pace: diffPace } = getDiffScale(rt);
        b.state = 'telegraph';
        b.stateTimer = isExtreme ? (isP2 ? 0.86 : 1.06) : isNightmare ? (isP2 ? 1.08 : 1.28) : (isP2 ? 1.15 : 1.4) / Math.min(1.25, diffPace);

        const coopPoolP1 = [
          'eclipse_prison',
          'eclipse_prism_beam',
          'eclipse_tether',
          'twin_pylons',
          'eclipse_nova',
          'celestial_guillotine',
          'starfall_meteors',
        ];
        const coopPoolP2 = [
          'eclipse_prism_beam',
          'eclipse_prison',
          'eclipse_tether',
          'twin_pylons',
          'eclipse_convergence',
          'celestial_guillotine',
          'starfall_meteors',
        ];
        const soloPoolP1 = ['solar_lunar_nova', 'celestial_guillotine', 'eclipse_cross_sweep', 'twin_pylons', 'starfall_meteors', 'eclipse_nova'];
        const soloPoolP2 = ['eclipse_convergence', 'solar_lunar_nova', 'celestial_guillotine', 'eclipse_cross_sweep', 'twin_pylons', 'starfall_meteors', 'eclipse_nova'];

        const pool = bothAliveCoop ? (isP2 ? coopPoolP2 : coopPoolP1) : isP2 ? soloPoolP2 : soloPoolP1;
        let nextPattern = pool[Math.floor(Math.random() * pool.length)];
        if (pool.length > 1 && nextPattern === b.attackPattern) {
          nextPattern = pool[(pool.indexOf(nextPattern) + 1) % pool.length];
        }
        b.attackPattern = nextPattern;

        const labelMap: Record<string, string> = {
          eclipse_tether: 'CO-OP: SOUL-LINK SANCTUARY',
          twin_pylons: bothAliveCoop ? 'CO-OP: POLARITY ECLIPSE PYLONS' : 'ECLIPSE PYLON RITUAL',
          eclipse_prison: 'CO-OP: ASTRAL STASIS RESCUE',
          eclipse_prism_beam: 'CO-OP: MIRROR COUNTER-BEAM',
          celestial_guillotine: isNightmare ? 'CATACLYSM GUILLOTINE' : 'CELESTIAL GUILLOTINE',
          starfall_meteors: isNightmare ? 'APOCALYPSE STARFALL' : 'STARFALL METEORS',
          eclipse_nova: isNightmare ? 'DUAL ECLIPSE TEMPEST' : 'SOLAR & LUNAR NOVA',
          eclipse_convergence: isNightmare ? 'QUAD-ARM CONVERGENCE' : 'ASTRAL CONVERGENCE',
          solar_lunar_nova: isNightmare ? 'SUPER-ECLIPSE TIDE' : 'SOLAR-LUNAR CRESCENT TIDE',
          eclipse_cross_sweep: isNightmare ? 'TWILIGHT BLADE DELUGE' : 'TWILIGHT CROSS-CLEAVE',
        };
        b.attackLabel = labelMap[b.attackPattern] || '';

        if (b.attackPattern === 'celestial_guillotine') {
          const cuts = isNightmare ? (isP2 ? 6 : 5) : isP2 ? 4 : 3;
          for (let i = 0; i < cuts; i++) {
            const tp = getRandomAlivePlayer(rt);
            const ang = (i / cuts) * Math.PI + (Math.random() - 0.5) * 0.4;
            const px = tp.x + tp.size / 2;
            const py = tp.y + tp.size / 2;
            rt.telegraphLines.push({
              x1: px - Math.cos(ang) * 760,
              y1: py - Math.sin(ang) * 760,
              x2: px + Math.cos(ang) * 760,
              y2: py + Math.sin(ang) * 760,
              timer: isNightmare ? 0.82 : 1.0,
              maxTimer: isNightmare ? 0.82 : 1.0,
              width: 14,
              color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
              kind: i % 2 === 0 ? 'katana' : 'void_rift',
              triggered: false,
            });
          }
        } else if (b.attackPattern === 'eclipse_cross_sweep') {
          const dirs = isNightmare
            ? [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, (2 * Math.PI) / 3, (5 * Math.PI) / 6]
            : [Math.PI / 4, (3 * Math.PI) / 4, 0, Math.PI / 2];
          dirs.forEach((ang, idx) => {
            rt.telegraphLines.push({
              x1: cx - Math.cos(ang) * 780,
              y1: cy - Math.sin(ang) * 780,
              x2: cx + Math.cos(ang) * 780,
              y2: cy + Math.sin(ang) * 780,
              timer: isNightmare ? 0.85 : 1.05,
              maxTimer: isNightmare ? 0.85 : 1.05,
              width: 14,
              color: idx % 2 === 0 ? '#fbbf24' : '#38bdf8',
              kind: 'katana',
              triggered: false,
            });
          });
        }
        triggerBossVoice(rt, b.attackPattern);
      }
      break;

    case 'telegraph':
      b.pulseSize = 1 + Math.sin(b.animationTimer * 8) * 0.14;
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.attackTimer = 0;

        if (b.attackPattern === 'eclipse_tether') {
          if (!bothAliveCoop) {
            b.attackPattern = 'eclipse_cross_sweep';
            b.stateTimer = isP2 ? 2.7 : 3.1;
          } else {
            b.stateTimer = 4.0;
            rt.eclipseTetherTimer = 3.8;
            showPhaseAnnounce(rt, 'UNITE FOR SANCTUARY & SLICE BULLETS WITH THE LINK!', '#34d399', 2.5);
          }
        } else if (b.attackPattern === 'twin_pylons') {
          b.stateTimer = 7.5;
          const yPos = Math.round(rt.arenaHeight * 0.56);
          if (bothAliveCoop) {
            rt.eclipsePylons = [
              { x: 260, y: yPos, size: 32, hp: 2, maxHp: 2, role: 'solar', active: true, rekindleTimer: 0 },
              { x: rt.arenaWidth - 260, y: yPos, size: 32, hp: 2, maxHp: 2, role: 'lunar', active: true, rekindleTimer: 0 },
            ];
            showPhaseAnnounce(rt, 'P1 BREAK SOLAR · P2 BREAK LUNAR IN UNISON!', '#fde047', 2.5);
          } else {
            rt.eclipsePylons = [
              { x: Math.round(rt.arenaWidth / 2), y: yPos, size: 34, hp: 2, maxHp: 2, role: 'solo', active: true, rekindleTimer: 0 },
            ];
            showPhaseAnnounce(rt, 'SHATTER THE ECLIPSE PYLON!', '#fde047', 2.0);
          }
        } else if (b.attackPattern === 'eclipse_prison') {
          if (!bothAliveCoop) {
            b.attackPattern = 'celestial_guillotine';
            b.stateTimer = isP2 ? 2.8 : 3.2;
          } else {
            const victim = aliveCoopPlayers[Math.floor(Math.random() * aliveCoopPlayers.length)] || rt.players[0];
            const vx = Math.max(140, Math.min(rt.arenaWidth - 140, victim.x + victim.size / 2));
            const vy = Math.max(180, Math.min(rt.arenaHeight - 140, victim.y + victim.size / 2));
            victim.x = vx - victim.size / 2;
            victim.y = vy - victim.size / 2;
            rt.eclipsePrison = {
              targetPlayerId: victim.id,
              x: vx,
              y: vy,
              radius: 56,
              timer: isP2 ? 3.8 : 4.4,
              maxTimer: isP2 ? 3.8 : 4.4,
            };
            b.stateTimer = isP2 ? 4.2 : 4.8;
            showPhaseAnnounce(rt, `P${victim.id} CAGED! ALLIES DASH OR SLASH THE PRISON!`, '#fbbf24', 2.5);
          }
        } else if (b.attackPattern === 'eclipse_prism_beam') {
          if (!bothAliveCoop) {
            b.attackPattern = 'eclipse_convergence';
            b.stateTimer = isP2 ? 2.9 : 3.3;
          } else {
            b.stateTimer = isP2 ? 5.2 : 5.8;
            const my = Math.round(rt.arenaHeight * 0.52);
            rt.eclipseMirrors = [
              { role: 'solar', ownerId: 1, x: 240, y: my, radius: 52, charge: 0, locked: false },
              { role: 'lunar', ownerId: 2, x: rt.arenaWidth - 240, y: my, radius: 52, charge: 0, locked: false },
            ];
            showPhaseAnnounce(rt, 'CHARGE BOTH ASTRAL MIRRORS TO DEFLECT THE BEAM!', '#38bdf8', 2.5);
          }
        } else {
          b.stateTimer = isCataclysm(rt) ? (isP2 ? 3.4 : 3.7) : rt.difficulty === 'hard' ? (isP2 ? 2.95 : 3.25) : isP2 ? 2.8 : 3.2;
        }
      }
      break;

    case 'attacking': {
      b.attackTimer += dt;
      const isNightmare = isNightmarePlus(rt);
      const isExtreme = isCataclysm(rt);
      const { spd: diffSpd, pace: diffPace } = getDiffScale(rt);
      const spd = (isP2 ? 1.24 : 1.02) * (isExtreme ? 1.26 : isNightmare ? 1.08 : diffSpd);

      if (b.attackPattern === 'eclipse_tether') {
        rt.eclipseTetherTimer = Math.max(0, rt.eclipseTetherTimer - dt);
        const iv = isNightmare ? 0.68 : 0.95;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const ang = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const halfSpan = isNightmare ? 3 : 2;
          for (let k = -halfSpan; k <= halfSpan; k++) {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang + k * 0.24) * 4.3 * (isNightmare ? 1.15 : 1),
              dy: Math.sin(ang + k * 0.24) * 4.3 * (isNightmare ? 1.15 : 1),
              size: 15,
              speed: 1,
              color: k % 2 === 0 ? '#fbbf24' : '#38bdf8',
              damage: 16,
              shape: 'shard',
            });
          }
        }
        if (rt.eclipseTetherTimer <= 0) {
          soundEngine.playBossAttackExecuteSfx('eclipse_tether');
          rt.energyWaves.push({ x: cx, y: cy, radius: 20, maxRadius: 920, alpha: 0.95, speed: 620, color: '#fbbf24' });
          rt.energyWaves.push({ x: cx, y: cy, radius: 10, maxRadius: 820, alpha: 0.9, speed: 520, color: '#38bdf8' });
          rt.screenShake = Math.max(rt.screenShake, 18);

          if (rt.eclipseSanctuaryActive) {
            grantCoopResonance(rt, 'SANCTUARY COUNTER — EXPOSED!', '#34d399');
            rt.eclipseTetherTimer = 0;
            rt.eclipseSanctuaryActive = false;
            triggerBossExposedWindow(rt, 'SANCTUARY COUNTER — 2X DAMAGE!');
            return;
          } else {
            if (bothAliveCoop) {
              triggerCoopPunishment(rt, 'SANCTUARY FAILED — ECLIPSE JUDGMENT UNLEASHED!', rt.players, isNightmare ? 28 : 22);
              return;
            }
            rt.players.forEach((p) => {
              if (p.state === 'alive' && !p.dashImmune && p.invulnFrames <= 0 && p.cloakTimer <= 0) {
                damagePlayer(rt, p, 28);
              }
            });
            b.state = 'idle';
            b.stateTimer = 0.85;
            b.attackLabel = '';
            rt.eclipseTetherTimer = 0;
            rt.eclipseSanctuaryActive = false;
          }
        }
      } else if (b.attackPattern === 'twin_pylons') {
        if (rt.eclipsePylons.length > 0 && rt.eclipsePylons.every((py) => !py.active)) {
          rt.eclipsePylons = [];
          if (bothAliveCoop) {
            grantCoopResonance(rt, 'POLARITY PYLONS SHATTERED!', '#fde047');
          } else {
            rt.bossProjectiles = [];
            rt.score += Math.round(450 * rt.diffSettings.scoreMultiplier);
            soundEngine.playBossWeakened();
            addFloatingText(rt, cx, cy - 64, 'ECLIPSE WARD SHATTERED!', '#22d3ee', 1.25);
          }
          triggerBossExposedWindow(rt, 'PYLONS SHATTERED — 2X DAMAGE!');
          return;
        }
        const iv = isNightmare ? 0.95 : 1.45 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const ang = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const halfSpan = isNightmare ? 3 : 2;
          for (let i = -halfSpan; i <= halfSpan; i++) {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang + i * 0.22) * 4.5 * spd,
              dy: Math.sin(ang + i * 0.22) * 4.5 * spd,
              size: 15,
              speed: 1,
              color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
              damage: 16,
              shape: 'shard',
            });
          }
          soundEngine.playBossAttackExecuteSfx('twin_pylons');
        }
        if (b.stateTimer <= 0) {
          // Remaining un-shattered Pylons erupt!
          rt.eclipsePylons.forEach((py) => {
            if (!py.active) return;
            for (let k = 0; k < 10; k++) {
              const ang = (k / 10) * Math.PI * 2;
              pushBossProj(rt, {
                uid: rt.nextUid++,
                x: py.x,
                y: py.y,
                dx: Math.cos(ang) * 5.2,
                dy: Math.sin(ang) * 5.2,
                size: 16,
                speed: 1,
                color: py.role === 'lunar' ? '#38bdf8' : '#fbbf24',
                damage: 20,
                shape: 'shard',
              });
            }
          });
          if (bothAliveCoop) {
            triggerCoopPunishment(rt, 'PYLONS UNBROKEN — ECLIPSE JUDGMENT UNLEASHED!', rt.players, isNightmare ? 26 : 20);
            return;
          }
          rt.eclipsePylons = [];
          b.state = 'idle';
          b.stateTimer = 0.9;
          b.attackLabel = '';
        }
      } else if (b.attackPattern === 'eclipse_prison') {
        if (!bothAliveCoop || !rt.eclipsePrison) {
          rt.eclipsePrison = null;
          b.state = 'idle';
          b.stateTimer = 0.7;
          b.attackLabel = '';
          return;
        }
        const prison = rt.eclipsePrison;
        prison.timer -= dt;
        const rescuer = rt.players.find((p) => p.id !== prison.targetPlayerId && p.state === 'alive');

        // Rescuer saves trapped ally by dashing into the prison or striking it with their blade!
        if (rescuer) {
          const distR = Math.hypot(
            rescuer.x + rescuer.size / 2 - prison.x,
            rescuer.y + rescuer.size / 2 - prison.y
          );
          if (distR <= prison.radius + rescuer.size * 0.55 && (rescuer.dashImmune || rescuer.hasKnife)) {
            if (rescuer.hasKnife && !rescuer.dashImmune && !rt.cheats.alwaysArmed) {
              rescuer.hasKnife = false;
              repositionKnifeForPlayer(rt, rescuer);
            }
            addSlashArc(rt, prison.x, prison.y, rescuer.facingAngle, rescuer.color, 66);
            rt.energyWaves.push({ x: prison.x, y: prison.y, radius: 10, maxRadius: 260, alpha: 0.95, speed: 420, color: '#34d399' });
            rt.eclipsePrison = null;
            grantCoopResonance(rt, 'ALLY FREED — BOSS EXPOSED!', '#34d399');
            triggerBossExposedWindow(rt, 'ALLY FREED — 2X DAMAGE!');
            return;
          }
        }

        // Spiral pressure aimed toward the free rescuer
        const iv = isNightmare ? 0.52 : 0.68 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const base = rescuer
            ? Math.atan2(rescuer.y + rescuer.size / 2 - cy, rescuer.x + rescuer.size / 2 - cx)
            : b.attackTimer;
          const halfSpan = isNightmare ? 3 : 2;
          for (let i = -halfSpan; i <= halfSpan; i++) {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(base + i * 0.25) * 4.4 * spd,
              dy: Math.sin(base + i * 0.25) * 4.4 * spd,
              size: 14,
              speed: 1,
              color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
              damage: 15,
              shape: 'shard',
            });
          }
          soundEngine.playBossAttackExecuteSfx('eclipse_prison');
        }

        if (prison.timer <= 0) {
          rt.energyWaves.push({ x: prison.x, y: prison.y, radius: 12, maxRadius: 240, alpha: 0.9, speed: 380, color: '#ef4444' });
          triggerCoopPunishment(rt, 'ALLY ABANDONED — ECLIPSE JUDGMENT UNLEASHED!', rt.players, isNightmare ? 30 : 24);
          return;
        }
      } else if (b.attackPattern === 'eclipse_prism_beam') {
        if (!bothAliveCoop || rt.eclipseMirrors.length < 2) {
          rt.eclipseMirrors = [];
          b.state = 'idle';
          b.stateTimer = 0.7;
          b.attackLabel = '';
          return;
        }
        rt.eclipseMirrors.forEach((m) => {
          const chargedByAny = aliveCoopPlayers.some(
            (owner) => Math.hypot(owner.x + owner.size / 2 - m.x, owner.y + owner.size / 2 - m.y) <= m.radius + owner.size * 0.45
          );
          if (chargedByAny) {
            m.charge = Math.min(1, m.charge + dt * 1.15);
            if (m.charge >= 1 && !m.locked) {
              m.locked = true;
              soundEngine.playParry();
              addFloatingText(
                rt,
                m.x,
                m.y - 32,
                m.role === 'solar' ? 'SOLAR MIRROR LOCKED!' : 'LUNAR MIRROR LOCKED!',
                m.role === 'solar' ? '#fbbf24' : '#38bdf8',
                1.05
              );
            }
          } else if (!m.locked) {
            m.charge = Math.max(0, m.charge - dt * 0.25);
          }
        });

        // Both Mirrors Locked -> Twin Counter-Lasers fire straight back into the boss!
        if (rt.eclipseMirrors.every((m) => m.locked)) {
          rt.eclipseMirrors.forEach((m) => {
            rt.energyWaves.push({
              x: m.x,
              y: m.y,
              radius: 12,
              maxRadius: 320,
              alpha: 0.9,
              speed: 440,
              color: m.role === 'solar' ? '#fbbf24' : '#38bdf8',
            });
          });
          rt.energyWaves.push({ x: cx, y: cy, radius: 15, maxRadius: 520, alpha: 0.95, speed: 500, color: '#fde047' });
          grantCoopResonance(rt, 'PRISM COUNTER-BEAM — SOVEREIGNS HIT!', '#38bdf8');
          const outcome = handleBossHit(rt, aliveCoopPlayers[0] || rt.players[0], false);
          rt.eclipseMirrors = [];
          rt.eclipseCounterFlashTimer = 0.75;
          if (outcome === 'hit') {
            triggerBossExposedWindow(rt, 'PRISM COUNTER — 2X DAMAGE!');
          }
          return;
        }

        // Sweeping astral orbs while players charge their mirrors
        const iv = isNightmare ? 0.56 : 0.75 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const step = Math.floor(b.attackTimer / iv);
          const orbCount = isNightmare ? 12 : 8;
          for (let i = 0; i < orbCount; i++) {
            const ang = (i / orbCount) * Math.PI * 2 + step * 0.35;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang) * 4.2 * spd,
              dy: Math.sin(ang) * 4.2 * spd,
              size: 14,
              speed: 1,
              color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
              damage: 14,
              shape: 'orb',
            });
          }
          soundEngine.playBossAttackExecuteSfx('eclipse_prism_beam');
        }

        if (b.stateTimer <= 0) {
          triggerCoopPunishment(rt, 'MIRRORS FAILED — ECLIPSE JUDGMENT UNLEASHED!', rt.players, isNightmare ? 30 : 24);
          return;
        }
      } else if (b.attackPattern === 'coop_punishment') {
        // Relentless yet dodgeable Punishment Storm after failing 2P teamwork
        const spiralIv = isNightmare ? 0.15 : 0.21;
        if (Math.floor(b.attackTimer / spiralIv) > Math.floor((b.attackTimer - dt) / spiralIv)) {
          const step = Math.floor(b.attackTimer / spiralIv);
          const arms = isNightmare ? 4 : 3;
          for (let a = 0; a < arms; a++) {
            const solarAng = step * 0.34 + (a / arms) * Math.PI * 2;
            const lunarAng = -step * 0.32 + (a / arms) * Math.PI * 2;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(solarAng) * (isNightmare ? 6.0 : 5.2),
              dy: Math.sin(solarAng) * (isNightmare ? 6.0 : 5.2),
              size: 15,
              speed: 1,
              color: '#fbbf24',
              damage: 20,
              shape: 'ember',
            });
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(lunarAng) * (isNightmare ? 5.3 : 4.5),
              dy: Math.sin(lunarAng) * (isNightmare ? 5.3 : 4.5),
              size: 15,
              speed: 1,
              color: '#ef4444',
              damage: 20,
              shape: 'shard',
            });
          }
        }
        const huntIv = isNightmare ? 0.68 : 0.9;
        if (Math.floor(b.attackTimer / huntIv) > Math.floor((b.attackTimer - dt) / huntIv)) {
          rt.players.forEach((tp, idx) => {
            if (tp.state !== 'alive') return;
            const aim = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
            for (const off of [-0.18, 0.18]) {
              pushBossProj(rt, {
                uid: rt.nextUid++,
                x: cx,
                y: cy,
                dx: Math.cos(aim + off) * (isNightmare ? 7.4 : 6.4),
                dy: Math.sin(aim + off) * (isNightmare ? 7.4 : 6.4),
                size: 16,
                speed: 1,
                color: idx === 0 ? '#ef4444' : '#38bdf8',
                damage: 22,
                shape: 'lance',
              });
            }
          });
          soundEngine.playBossAttackExecuteSfx('coop_punishment');
        }
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 0.7;
          b.attackLabel = '';
          return;
        }
      } else if (b.attackPattern === 'celestial_guillotine') {
        const iv = isNightmare ? 0.92 : 1.2;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const cuts = isNightmare ? (isP2 ? 5 : 4) : isP2 ? 3 : 2;
          for (let i = 0; i < cuts; i++) {
            const tp = getRandomAlivePlayer(rt);
            const ang = Math.random() * Math.PI;
            const px = tp.x + tp.size / 2;
            const py = tp.y + tp.size / 2;
            rt.telegraphLines.push({
              x1: px - Math.cos(ang) * 760,
              y1: py - Math.sin(ang) * 760,
              x2: px + Math.cos(ang) * 760,
              y2: py + Math.sin(ang) * 760,
              timer: isNightmare ? 0.78 : 0.95,
              maxTimer: isNightmare ? 0.78 : 0.95,
              width: 14,
              color: i % 2 === 0 ? '#fbbf24' : '#38bdf8',
              kind: i % 2 === 0 ? 'katana' : 'void_rift',
              triggered: false,
            });
          }
        }
      } else if (b.attackPattern === 'starfall_meteors') {
        const iv = isNightmare ? 0.65 : 0.85 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const meteors = isNightmare ? 2 : 1;
          for (let m = 0; m < meteors; m++) {
            const tp = getRandomAlivePlayer(rt);
            const mx = Math.max(90, Math.min(rt.arenaWidth - 90, tp.x + tp.size / 2 + (Math.random() - 0.5) * (m === 0 ? 140 : 250)));
            const my = Math.max(90, Math.min(rt.arenaHeight - 90, tp.y + tp.size / 2 + (Math.random() - 0.5) * (m === 0 ? 140 : 250)));
            const isSolar = (m + Math.floor(b.attackTimer * 2)) % 2 === 0;
            rt.oniCursedZones.push({
              x: mx,
              y: my,
              radius: 22,
              maxRadius: isNightmare ? 115 : isP2 ? 105 : 88,
              growthRate: isNightmare ? 58 : 48,
              alpha: 0.8,
              lifetime: 4.0,
              color: isSolar ? 'rgba(251, 191, 36, 0.82)' : 'rgba(56, 189, 248, 0.82)',
              damageTimer: 0,
            });
            const shards = isNightmare ? 12 : 8;
            for (let i = 0; i < shards; i++) {
              const ang = (i / shards) * Math.PI * 2 + b.attackTimer;
              pushBossProj(rt, {
                uid: rt.nextUid++,
                x: mx,
                y: my,
                dx: Math.cos(ang) * (isNightmare ? 5.1 : 4.5 * diffSpd),
                dy: Math.sin(ang) * (isNightmare ? 5.1 : 4.5 * diffSpd),
                size: 15,
                speed: 1,
                color: isSolar ? '#fbbf24' : '#38bdf8',
                damage: 18,
                shape: 'shard',
              });
            }
          }
          soundEngine.playBossAttackExecuteSfx('starfall_meteors');
        }
      } else if (b.attackPattern === 'eclipse_nova' || b.attackPattern === 'solar_lunar_nova') {
        const iv = isNightmare ? 0.33 : 0.42 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const step = Math.floor(b.attackTimer / iv);
          const isSolar = step % 2 === 0;
          const count = isNightmare ? (isP2 ? 20 : 18) : isP2 ? 14 : 12;
          const gapIdx = (step * 3) % count;
          for (let i = 0; i < count; i++) {
            if (i === gapIdx || i === (gapIdx + 1) % count || (isNightmare && i === (gapIdx + 2) % count)) continue;
            const ang = (i / count) * Math.PI * 2 + step * 0.26 * (isSolar ? 1 : -1);
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang) * (isSolar ? 5.3 : 4.7) * spd,
              dy: Math.sin(ang) * (isSolar ? 5.3 : 4.7) * spd,
              size: isSolar ? 16 : 15,
              speed: 1,
              color: isSolar ? '#fbbf24' : '#38bdf8',
              damage: 18,
              shape: isSolar ? 'ember' : 'shard',
            });
          }
          if (step % 2 === 0) soundEngine.playBossAttackExecuteSfx('eclipse_nova');
        }
      } else if (b.attackPattern === 'eclipse_cross_sweep') {
        const iv = isNightmare ? 0.85 : 1.15 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const tp = getRandomAlivePlayer(rt);
          const ang = Math.atan2(tp.y + tp.size / 2 - cy, tp.x + tp.size / 2 - cx);
          const halfSpan = isNightmare ? 4 : 3;
          for (let i = -halfSpan; i <= halfSpan; i++) {
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ang + i * 0.14) * 6.0 * spd,
              dy: Math.sin(ang + i * 0.14) * 6.0 * spd,
              size: 16,
              speed: 1,
              color: Math.abs(i) % 2 === 0 ? '#fbbf24' : '#38bdf8',
              damage: 20,
              shape: 'lance',
            });
          }
          if (isNightmare) {
            for (let r = 0; r < 10; r++) {
              const ringA = (r / 10) * Math.PI * 2 + b.attackTimer;
              pushBossProj(rt, { uid: rt.nextUid++, x: cx, y: cy, dx: Math.cos(ringA) * 4.5, dy: Math.sin(ringA) * 4.5, size: 14, speed: 1, color: '#ef4444', damage: 16, shape: 'orb' });
            }
          }
          soundEngine.playBossAttackExecuteSfx('eclipse_cross_sweep');
        }
      } else if (b.attackPattern === 'eclipse_convergence') {
        const iv = isExtreme ? 0.13 : isNightmare ? 0.16 : 0.22 / diffPace;
        if (Math.floor(b.attackTimer / iv) > Math.floor((b.attackTimer - dt) / iv)) {
          const step = Math.floor(b.attackTimer / iv);
          const orbitAng = b.animationTimer * (isExtreme ? 2.9 : isNightmare ? 2.65 : 2.2);
          const solarX = cx + Math.cos(orbitAng) * 95;
          const solarY = cy + Math.sin(orbitAng) * 95;
          const lunarX = cx - Math.cos(orbitAng) * 95;
          const lunarY = cy - Math.sin(orbitAng) * 95;
          const arms = isExtreme ? 5 : isNightmare ? 4 : 3;
          for (let arm = 0; arm < arms; arm++) {
            const sa = step * 0.34 + (arm / arms) * Math.PI * 2;
            const la = -step * 0.34 + (arm / arms) * Math.PI * 2;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: solarX,
              y: solarY,
              dx: Math.cos(sa) * 5.6 * spd,
              dy: Math.sin(sa) * 5.6 * spd,
              size: 14,
              speed: 1,
              color: '#fbbf24',
              damage: 16,
              shape: 'lance',
            });
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: lunarX,
              y: lunarY,
              dx: Math.cos(la) * 5.6 * spd,
              dy: Math.sin(la) * 5.6 * spd,
              size: 14,
              speed: 1,
              color: '#38bdf8',
              damage: 16,
              shape: 'shard',
            });
          }
          if (step % 3 === 0) soundEngine.playBossAttackExecuteSfx('eclipse_convergence');
        }
      }

      const selfTimed =
        b.attackPattern === 'eclipse_tether' ||
        b.attackPattern === 'twin_pylons' ||
        b.attackPattern === 'eclipse_prison' ||
        b.attackPattern === 'eclipse_prism_beam' ||
        b.attackPattern === 'coop_punishment';

      if (b.stateTimer <= 0 && !selfTimed) {
        completeBossAttackCycle(rt, isP2);
      }
      break;
    }

    case 'weakened':
      b.pulseSize = 0.84 + Math.sin(b.animationTimer * 6) * 0.1;
      emitBossWeakenedSparks(rt);
      if (b.stateTimer <= 0 || b.weakenedHits >= b.maxWeakenedHits) {
        b.state = 'idle';
        b.stateTimer = 1.9;
        b.attackLabel = '';
        rt.eclipseBeacons = [];
        rt.eclipsePylons = [];
        rt.eclipsePrison = null;
        rt.eclipseMirrors = [];
        rt.eclipseMarkedBy = null;
        rt.eclipseMarkTimer = 0;
      }
      break;
  }
}

function initInvaderHands(rt: GameRuntime) {
  const b = rt.boss;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  rt.invaderHands = [
    {
      side: 'left',
      x: cx - 108,
      y: cy + 28,
      startX: cx - 108,
      startY: cy + 28,
      targetX: cx - 108,
      targetY: cy + 28,
      state: 'idle',
      timer: 0,
      maxTimer: 1,
      slamRadius: 92,
    },
    {
      side: 'right',
      x: cx + 108,
      y: cy + 28,
      startX: cx + 108,
      startY: cy + 28,
      targetX: cx + 108,
      targetY: cy + 28,
      state: 'idle',
      timer: 0,
      maxTimer: 1,
      slamRadius: 92,
    },
  ];
}

function shatterInvaderWard(rt: GameRuntime) {
  const b = rt.boss;
  if (b.health <= 0 || b.state === 'dead' || b.state === 'phase_transition') return;
  rt.invaderEyeCharge = 0;
  rt.enemies = rt.enemies.filter((e) => !e.bladeOnly);
  triggerBossExposedWindow(rt, 'WARD SHATTERED — USE ALL SKILLS! (2X DMG)');
  b.maxWeakenedHits = 8;
  b.stateTimer = Math.max(b.stateTimer, 5.2);
  rt.bossVoiceLine = 'IMPOSSIBLE! MY WARD — SHATTERED?!';
  rt.bossVoiceTimer = 2.4;
}

function spawnInvaderBouncers(rt: GameRuntime, isP2: boolean) {
  const b = rt.boss;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const activeCnt = Math.max(1, rt.players.filter((pl) => pl.state === 'alive').length);
  const targetCount = Math.min(5, (isP2 ? 4 : 3) + (activeCnt >= 4 ? 1 : 0));
  const currentBladeOnly = rt.enemies.filter((e) => e.bladeOnly).length;
  const toSpawn = Math.max(0, targetCount - currentBladeOnly);
  const { spd: diffSpd } = getDiffScale(rt);
  for (let i = 0; i < toSpawn; i++) {
    const ang = ((i + 0.5) / Math.max(1, toSpawn)) * Math.PI * 2 + Math.random() * 0.4;
    const spawnDist = 118;
    const sx = Math.max(40, Math.min(rt.arenaWidth - 78, cx + Math.cos(ang) * spawnDist - 18));
    const sy = Math.max(40, Math.min(rt.arenaHeight - 78, cy + Math.sin(ang) * spawnDist - 18));
    const moveAng = ang + Math.PI * 0.35 + (Math.random() - 0.5) * 0.4;
    const moveSpd = (isP2 ? 3.25 : 2.65) * Math.min(1.25, diffSpd);
    rt.enemies.push({
      id: rt.nextUid++,
      type: 'bouncer',
      x: sx,
      y: sy,
      size: 36,
      speed: moveSpd,
      dx: Math.cos(moveAng),
      dy: Math.sin(moveAng),
      rotation: 0,
      hp: 1,
      maxHp: 1,
      bladeOnly: true,
      hitFlashTimer: 0,
      shootTimer: 1.8 + Math.random() * 1.4,
    });
  }
  b.channelKind = 'invader_summons';
  b.channelTimer = 20;
  b.channelMaxTimer = 20;
  b.channelHits = 0;
  b.channelHitsNeeded = Math.max(1, rt.enemies.filter((e) => e.bladeOnly).length);
  b.channelLabel = 'WARD ACTIVE · SLICE BOUNCERS WITH BLADES ONLY!';
  soundEngine.playEnemySpawn();
  rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 360, alpha: 0.92, speed: 480, color: '#f43f5e' });
  addFloatingText(rt, cx, cy - 58, `${targetCount} BOUNCERS SUMMONED · BLADES ONLY!`, '#f43f5e', 1.25);
}

function triggerInvaderAmbush(rt: GameRuntime, forced: boolean) {
  rt.invaderSpawnedThisFloor = true;
  rt.isBossLevel = true;
  rt.bossType = 'invader';
  rt.gates = [];
  rt.shopItems = [];
  rt.shopNpc = null;
  rt.enemies = [];
  rt.bossProjectiles = [];
  rt.telegraphLines = [];
  rt.voidRifts = [];
  rt.energyWaves = [];
  rt.oniCursedZones = [];
  rt.oniSpiritBombs = [];
  rt.oniShrines = [];
  rt.eclipseBeacons = [];
  rt.eclipsePylons = [];
  rt.eclipsePrison = null;
  rt.eclipseMirrors = [];
  rt.bossHitCooldowns = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (rt.arenaWidth < 900) {
    rt.arenaWidth = DUNGEON_ARENA_WIDTH;
    rt.arenaHeight = DUNGEON_ARENA_HEIGHT;
  }

  const duoHpMult = getBossHpMult(rt);
  const hp = Math.round(rt.diffSettings.invaderHP * duoHpMult);
  const bx = Math.round(rt.arenaWidth / 2 - 62);
  const by = Math.round(rt.arenaHeight * 0.25);

  rt.boss = {
    ...createEmptyBoss(),
    variantId: 'invader_krax',
    x: bx,
    y: by,
    targetX: bx,
    size: 124,
    health: hp,
    maxHealth: hp,
    state: 'comic_intro',
    stateTimer: 4.5,
    attackPattern: 'hand_slam',
    originalY: by,
    maxWeakenedHits: 7,
    attacksNeeded: 2,
  };
  rt.invaderEyeAngle = Math.PI / 2;
  rt.invaderEyeCharge = 0;
  initInvaderHands(rt);
  rt.knives = spawnKnivesForPlayers(rt.players, rt.playerColors, rt.arenaWidth, rt.arenaHeight);
  rt.players.forEach((p) => {
    if (p.state === 'spectator') return;
    p.safeZoneClosed = true;
    p.inSafeZone = false;
    p.invulnerable = true;
    p.y = Math.max(p.y, Math.round(rt.arenaHeight * 0.68));
  });
  rt.introPlaying = true;
  rt.introTimer = 0;
  rt.bossDeadTimer = 0;
  rt.bossDeadBeat = 0;
  rt.warningFlash = 0.5;
  rt.screenShake = Math.max(rt.screenShake, 22);
  soundEngine.setMusicTrack('invaderBoss', false);
  soundEngine.playBossCinematicIntro('invader');
  triggerBossVoice(rt, 'invader_intro');
  showPhaseAnnounce(
    rt,
    forced ? 'ADMIN INVASION · DREAD WARDEN KRAX!' : 'FLOOR GREED PUNISHED · DREAD WARDEN KRAX INVADES!',
    '#f43f5e',
    3.6
  );
}

function updateInvaderBoss(rt: GameRuntime, dt: number) {
  const b = rt.boss;
  b.animationTimer += dt;
  b.rotationAngle += dt * (b.phase === 2 ? 2.4 : 1.5);
  if (b.flashIntensity > 0) b.flashIntensity = Math.max(0, b.flashIntensity - dt * 5);
  if (b.shakeIntensity > 0) b.shakeIntensity = Math.max(0, b.shakeIntensity - dt * 10);
  b.stateTimer -= dt;

  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const hasWard = rt.enemies.some((e) => e.bladeOnly);
  const { spd: diffSpd, pace: diffPace } = getDiffScale(rt);
  const alivePlayers = rt.players.filter((pl) => pl.state === 'alive');
  const targetP = alivePlayers.reduce<Player | undefined>((best, pl) => {
    if (!best) return pl;
    const dBest = Math.hypot(best.x + best.size / 2 - cx, best.y + best.size / 2 - cy);
    const dCur = Math.hypot(pl.x + pl.size / 2 - cx, pl.y + pl.size / 2 - cy);
    return dCur < dBest ? pl : best;
  }, undefined);
  if (targetP && b.attackPattern !== 'optic_sweep') {
    const desiredEye = Math.atan2(targetP.y + targetP.size / 2 - cy, targetP.x + targetP.size / 2 - cx);
    rt.invaderEyeAngle = desiredEye;
  }

  if (rt.invaderHands.length < 2) {
    initInvaderHands(rt);
  }

  // Update attached/slamming Twin Gauntlets smoothly
  rt.invaderHands.forEach((h, hIdx) => {
    const restX = cx + (h.side === 'left' ? -114 : 114) + Math.cos(b.animationTimer * 2.3 + hIdx * Math.PI) * 16;
    const restY = cy + 28 + Math.sin(b.animationTimer * 2.9 + hIdx * Math.PI) * 14;
    if (h.state === 'idle') {
      h.x += (restX - h.x) * Math.min(1, dt * 8.5);
      h.y += (restY - h.y) * Math.min(1, dt * 8.5);
    } else if (h.state === 'telegraph') {
      h.timer -= dt;
      const liftProgress = Math.max(0, Math.min(1, 1 - h.timer / Math.max(0.01, h.maxTimer)));
      h.x += (h.targetX - h.x) * Math.min(1, dt * 7.5);
      h.y += (h.targetY - 125 * Math.sin(liftProgress * Math.PI * 0.7) - h.y) * Math.min(1, dt * 7.5);
      if (h.timer <= 0) {
        h.state = 'slam';
        h.timer = 0.24;
        h.maxTimer = 0.24;
        h.x = h.targetX;
        h.y = h.targetY;
        rt.screenShake = Math.max(rt.screenShake, 22);
        soundEngine.playShockwave();
        rt.energyWaves.push({
          x: h.targetX,
          y: h.targetY,
          radius: 12,
          maxRadius: h.slamRadius + 65,
          alpha: 0.95,
          speed: 560,
          color: isP2 ? '#f97316' : '#f43f5e',
        });
        rt.players.forEach((pl) => {
          if (pl.state !== 'alive') return;
          const dist = Math.hypot(pl.x + pl.size / 2 - h.targetX, pl.y + pl.size / 2 - h.targetY);
          const hittable = !pl.dashImmune && pl.cloakTimer <= 0 && !pl.invulnerable && pl.postDashInvulnerability <= 0 && pl.invulnFrames <= 0;
          if (hittable && dist <= h.slamRadius) {
            damagePlayer(rt, pl, isP2 ? 28 : 20);
          }
        });
        const burstCount = isP2 ? 10 : 7;
        for (let k = 0; k < burstCount; k++) {
          const ba = (k / burstCount) * Math.PI * 2 + hIdx * 0.22;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: h.targetX,
            y: h.targetY,
            dx: Math.cos(ba) * (isP2 ? 4.6 : 3.7) * diffSpd,
            dy: Math.sin(ba) * (isP2 ? 4.6 : 3.7) * diffSpd,
            size: 14,
            speed: 1,
            color: isP2 ? '#fb923c' : '#f43f5e',
            damage: 14,
            shape: 'ember',
          });
        }
      }
    } else if (h.state === 'slam') {
      h.timer -= dt;
      if (h.timer <= 0) {
        h.state = 'recover';
        h.timer = 0.4;
        h.maxTimer = 0.4;
      }
    } else if (h.state === 'recover') {
      h.timer -= dt;
      h.x += (restX - h.x) * Math.min(1, dt * 9.5);
      h.y += (restY - h.y) * Math.min(1, dt * 9.5);
      if (h.timer <= 0) {
        h.state = 'idle';
        h.timer = 0;
      }
    }
  });

  switch (b.state) {
    case 'comic_intro':
      b.pulseSize = 1.05 + Math.sin(b.animationTimer * 8) * 0.08;
      rt.bossNameReveal = b.stateTimer <= 3.0 && b.stateTimer > 0.2;
      if (b.stateTimer <= 0) {
        b.y = b.originalY;
        b.state = 'idle';
        b.stateTimer = 0.75;
        rt.bossNameReveal = false;
        rt.players.forEach((p) => {
          if (p.state !== 'spectator') p.invulnerable = false;
        });
        if (!rt.enemies.some((e) => e.bladeOnly)) {
          spawnInvaderBouncers(rt, isP2);
        }
      }
      break;

    case 'phase_transition':
      b.pulseSize = 1.12 + Math.sin(b.animationTimer * 10) * 0.1;
      rt.invaderEyeCharge = Math.min(1, rt.invaderEyeCharge + dt * 0.8);
      if (Math.random() < 0.55) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, { x: cx, y: cy, dx: Math.cos(a) * 210, dy: Math.sin(a) * 210, alpha: 1, size: 4, color: '#f43f5e' });
      }
      if (b.stateTimer <= 0) {
        rt.invaderEyeCharge = 0;
        b.state = 'idle';
        b.stateTimer = 0.85;
        if (!rt.enemies.some((e) => e.bladeOnly)) {
          spawnInvaderBouncers(rt, true);
        }
      }
      break;

    case 'idle':
      b.x += Math.cos(b.animationTimer * 1.65) * (isP2 ? 128 : 88) * dt;
      b.y = b.originalY + Math.sin(b.animationTimer * 2.1) * (isP2 ? 22 : 12);
      b.x = Math.max(140, Math.min(rt.arenaWidth - b.size - 140, b.x));
      if (b.stateTimer <= 0) {
        const pool = hasWard
          ? isP2
            ? ['hand_slam', 'optic_sweep', 'chain_maces', 'warden_cataclysm']
            : ['hand_slam', 'eye_laser', 'optic_sweep', 'chain_maces']
          : isP2
          ? ['summon_bouncers', 'hand_slam', 'optic_sweep', 'chain_maces', 'warden_cataclysm']
          : ['summon_bouncers', 'hand_slam', 'eye_laser', 'optic_sweep', 'chain_maces'];
        const nextPattern =
          !hasWard && b.attacksBeforeVulnerable === 0
            ? 'summon_bouncers'
            : pool[Math.floor(Math.random() * pool.length)];
        b.attackPattern = nextPattern;
        b.state = 'telegraph';
        b.stateTimer = (isP2 ? 0.78 : 0.96) / Math.min(1.25, diffPace);
        const labels: Record<string, string> = {
          hand_slam: 'WARDEN CRUSHING SLAMS!',
          eye_laser: 'OPTIC ANNIHILATION VOLLEY!',
          optic_sweep: 'CRIMSON OPTIC SWEEP!',
          chain_maces: 'CHAIN-MACE BARRAGE!',
          summon_bouncers: 'SUMMON BOUNCERS · BLADES ONLY!',
          warden_cataclysm: 'WARDEN CATACLYSM OVERDRIVE!',
        };
        b.attackLabel = labels[nextPattern] || 'DREAD WARDEN ASSAULT!';
        triggerBossVoice(rt, nextPattern);
        if (nextPattern === 'eye_laser' || nextPattern === 'optic_sweep' || nextPattern === 'warden_cataclysm') {
          spawnRailgunTelegraphs(rt, cx, cy, isP2 ? 5 : 3, 0.85 / Math.min(1.25, diffPace));
        }
        if (nextPattern === 'optic_sweep' && targetP) {
          const centerAng = Math.atan2(targetP.y + targetP.size / 2 - cy, targetP.x + targetP.size / 2 - cx);
          rt.invaderEyeAngle = centerAng - 0.85;
        }
      }
      break;

    case 'telegraph':
      b.pulseSize = 1 + Math.sin(b.animationTimer * 13) * 0.16;
      if (b.attackPattern === 'eye_laser' || b.attackPattern === 'optic_sweep' || b.attackPattern === 'warden_cataclysm') {
        rt.invaderEyeCharge = Math.min(1, rt.invaderEyeCharge + dt * 1.5);
      }
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.stateTimer = b.attackPattern === 'summon_bouncers' ? 1.25 : isP2 ? 3.25 : 2.95;
        b.attackTimer = 0;
        if (b.attackPattern === 'summon_bouncers') {
          spawnInvaderBouncers(rt, isP2);
        }
      }
      break;

    case 'attacking': {
      b.attackTimer += dt;
      b.x += Math.cos(b.animationTimer * 1.85) * (isP2 ? 136 : 96) * dt;
      b.x = Math.max(120, Math.min(rt.arenaWidth - b.size - 120, b.x));

      if (b.attackPattern === 'hand_slam' || b.attackPattern === 'warden_cataclysm') {
        const slamIv = isP2 ? 1.05 : 1.25;
        if (Math.floor(b.attackTimer / slamIv) > Math.floor((b.attackTimer - dt) / slamIv)) {
          const idleHands = rt.invaderHands.filter((h) => h.state === 'idle');
          const handsToLaunch = isP2 ? idleHands : idleHands.slice(0, 1);
          const targets = rt.players.filter((pl) => pl.state === 'alive');
          handsToLaunch.forEach((h, idx) => {
            const tp = targets[idx % Math.max(1, targets.length)] || rt.players[0];
            h.startX = h.x;
            h.startY = h.y;
            const leadX = (tp.vx || 0) * 14;
            const leadY = (tp.vy || 0) * 14;
            h.targetX = Math.max(70, Math.min(rt.arenaWidth - 70, tp.x + tp.size / 2 + leadX + (idx === 1 ? 48 : 0)));
            h.targetY = Math.max(90, Math.min(rt.arenaHeight - 70, tp.y + tp.size / 2 + leadY));
            h.maxTimer = isP2 ? 0.76 : 0.96;
            h.timer = h.maxTimer;
            h.slamRadius = isP2 ? 104 : 88;
            h.state = 'telegraph';
          });
        }
      }

      if (b.attackPattern === 'eye_laser' || b.attackPattern === 'warden_cataclysm') {
        rt.invaderEyeCharge = 0.65 + Math.sin(b.animationTimer * 18) * 0.35;
        const laserIv = isP2 ? 0.85 : 1.08;
        if (Math.floor(b.attackTimer / laserIv) > Math.floor((b.attackTimer - dt) / laserIv)) {
          spawnRailgunTelegraphs(rt, cx, cy, isP2 ? 4 : 3, isP2 ? 0.8 : 0.95);
          const fanCount = isP2 ? 9 : 6;
          for (let fi = 0; fi < fanCount; fi++) {
            const spread = (fi - (fanCount - 1) / 2) * 0.14;
            const fa = rt.invaderEyeAngle + spread;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(fa) * (isP2 ? 5.4 : 4.7) * diffSpd,
              dy: Math.sin(fa) * (isP2 ? 5.4 : 4.7) * diffSpd,
              size: 13,
              speed: 1,
              color: isP2 ? '#fbbf24' : '#f43f5e',
              damage: 14,
              shape: 'shard',
            });
          }
          soundEngine.playBossShoot();
        }
      }

      if (b.attackPattern === 'optic_sweep') {
        rt.invaderEyeCharge = 0.92;
        rt.invaderEyeAngle += dt * (isP2 ? 1.15 : 0.85);
        const sweepIv = isP2 ? 0.22 : 0.28;
        if (Math.floor(b.attackTimer / sweepIv) > Math.floor((b.attackTimer - dt) / sweepIv)) {
          for (let lane = -1; lane <= 1; lane++) {
            const la = rt.invaderEyeAngle + lane * 0.24;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx + Math.cos(la) * 28,
              y: cy + Math.sin(la) * 28,
              dx: Math.cos(la) * (isP2 ? 5.8 : 5.0) * diffSpd,
              dy: Math.sin(la) * (isP2 ? 5.8 : 5.0) * diffSpd,
              size: 13,
              speed: 1,
              color: lane === 0 ? '#fef08a' : '#f43f5e',
              damage: 14,
              shape: 'shard',
            });
          }
          if (Math.floor(b.attackTimer / (sweepIv * 3)) > Math.floor((b.attackTimer - dt) / (sweepIv * 3))) {
            soundEngine.playBossShoot();
          }
        }
        const teleIv = isP2 ? 0.9 : 1.2;
        if (Math.floor(b.attackTimer / teleIv) > Math.floor((b.attackTimer - dt) / teleIv)) {
          spawnRailgunTelegraphs(rt, cx, cy, isP2 ? 4 : 2, isP2 ? 0.72 : 0.85);
        }
      }

      if (b.attackPattern === 'chain_maces') {
        const maceIv = isP2 ? 0.72 : 0.95;
        if (Math.floor(b.attackTimer / maceIv) > Math.floor((b.attackTimer - dt) / maceIv)) {
          const targets = rt.players.filter((pl) => pl.state === 'alive');
          rt.invaderHands.forEach((h, hIdx) => {
            const tp = targets[hIdx % Math.max(1, targets.length)] || rt.players[0];
            const baseA = Math.atan2(tp.y + tp.size / 2 - h.y, tp.x + tp.size / 2 - h.x);
            const spreadCount = isP2 ? 3 : 2;
            for (let si = 0; si < spreadCount; si++) {
              const ma = baseA + (si - (spreadCount - 1) / 2) * 0.28;
              pushBossProj(rt, {
                uid: rt.nextUid++,
                x: h.x,
                y: h.y,
                dx: Math.cos(ma) * (isP2 ? 6.0 : 5.1) * diffSpd,
                dy: Math.sin(ma) * (isP2 ? 6.0 : 5.1) * diffSpd,
                size: 16,
                speed: 1,
                color: isP2 ? '#fb923c' : '#e11d48',
                damage: 18,
                type: 'boomerang',
                age: 0,
                turnTime: 0.75,
                returned: false,
                shape: 'shard',
              });
            }
          });
          // Alternating radial core ring
          const ringN = isP2 ? 12 : 8;
          const ringOff = b.attackTimer * 1.1;
          for (let ri = 0; ri < ringN; ri++) {
            const ra = (ri / ringN) * Math.PI * 2 + ringOff;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: cx,
              y: cy,
              dx: Math.cos(ra) * 3.8 * diffSpd,
              dy: Math.sin(ra) * 3.8 * diffSpd,
              size: 12,
              speed: 1,
              color: '#f43f5e',
              damage: 15,
              shape: 'ember',
            });
          }
          // Launch 1 gauntlet slam mid-barrage
          const idleHand = rt.invaderHands.find((h) => h.state === 'idle');
          if (idleHand && targets.length > 0 && b.attackTimer > 1.1) {
            const tp = targets[0];
            idleHand.startX = idleHand.x;
            idleHand.startY = idleHand.y;
            idleHand.targetX = Math.max(70, Math.min(rt.arenaWidth - 70, tp.x + tp.size / 2));
            idleHand.targetY = Math.max(90, Math.min(rt.arenaHeight - 70, tp.y + tp.size / 2));
            idleHand.maxTimer = isP2 ? 0.65 : 0.82;
            idleHand.timer = idleHand.maxTimer;
            idleHand.slamRadius = isP2 ? 105 : 90;
            idleHand.state = 'telegraph';
          }
          soundEngine.playBossShoot();
        }
      }

      if (b.attackPattern === 'warden_cataclysm' && !hasWard && b.attackTimer > 1.3 && b.attackTimer < 1.3 + dt * 2) {
        spawnInvaderBouncers(rt, isP2);
      }

      if (b.stateTimer <= 0) {
        rt.invaderEyeCharge = 0;
        completeBossAttackCycle(rt, isP2);
      }
      break;
    }

    case 'weakened':
      rt.invaderEyeCharge = 0;
      b.pulseSize = 0.86 + Math.sin(b.animationTimer * 6) * 0.08;
      emitBossWeakenedSparks(rt);
      if (b.stateTimer <= 0 || b.weakenedHits >= b.maxWeakenedHits) {
        b.state = 'idle';
        b.stateTimer = 1.1;
        b.attackLabel = '';
      }
      break;
  }
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function updateCamera(rt: GameRuntime, dt: number) {
  if (!rt.isBossLevel && rt.arenaWidth <= CANVAS_WIDTH) {
    rt.camera.x = CANVAS_WIDTH / 2;
    rt.camera.y = CANVAS_HEIGHT / 2;
    rt.camera.zoom = 1;
    return;
  }

  const pts: { x: number; y: number }[] = [];
  rt.players.forEach((p) => {
    if (p.state === 'alive') {
      pts.push({ x: p.x + p.size / 2, y: p.y + p.size / 2 });
    }
  });
  if (pts.length === 0) {
    pts.push({ x: rt.arenaWidth / 2, y: rt.arenaHeight * 0.6 });
  }

  const b = rt.boss;
  const bx = b.x + b.size / 2;
  const by = Math.max(80, b.y + b.size / 2);

  if (rt.isBossLevel) {
    pts.push({ x: bx, y: by });
  } else {
    rt.chests.forEach((ch) => {
      if (!ch.opened) pts.push({ x: ch.x, y: ch.y });
    });
    if (rt.shopNpc) {
      pts.push({ x: rt.shopNpc.x, y: rt.shopNpc.y });
    } else if (rt.shopItems.length > 0) {
      pts.push({ x: rt.arenaWidth / 2, y: rt.arenaHeight / 2 });
    }
  }

  let minX = pts[0].x;
  let maxX = pts[0].x;
  let minY = pts[0].y;
  let maxY = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x < minX) minX = pts[i].x;
    if (pts[i].x > maxX) maxX = pts[i].x;
    if (pts[i].y < minY) minY = pts[i].y;
    if (pts[i].y > maxY) maxY = pts[i].y;
  }

  let tx = (minX + maxX) / 2;
  let ty = (minY + maxY) / 2;

  let padX = rt.isBossLevel ? 360 : 390;
  let padY = rt.isBossLevel ? 280 : 300;
  let maxZoom = rt.isBossLevel ? 1.02 : 0.94;
  let minZoom = rt.isBossLevel ? 0.58 : 0.64;
  let arenaCenterWeight = 0;

  if (!rt.isBossLevel) {
    if (rt.gates.length > 0 && rt.enemies.length === 0) {
      maxZoom = 0.74;
      padX = 480;
      padY = 360;
      arenaCenterWeight = 0.35;
    } else if (rt.introPlaying) {
      tx = rt.arenaWidth / 2;
      ty = rt.arenaHeight / 2;
      maxZoom = 0.72;
    }
  } else {
    const activePattern = b.state === 'telegraph' || b.state === 'attacking' ? b.attackPattern : '';

    if (b.state === 'comic_intro') {
      const focusY = Math.max(120, b.originalY + b.size / 2);
      tx = bx;
      ty = focusY + (b.stateTimer < 3.1 ? 30 : 0);
      if (rt.bossType === 'mecha') {
        if (b.entryPhase <= 1) {
          ty = focusY - 40;
          maxZoom = 0.78;
        } else if (b.entryPhase === 2) {
          ty = Math.max(110, (by + focusY) / 2);
          maxZoom = 0.98;
        } else {
          maxZoom = 0.96;
        }
      } else if (rt.bossType === 'void') {
        if (b.stateTimer > 4.85) {
          const prog = Math.max(0, Math.min(1, (7.4 - b.stateTimer) / 2.55));
          maxZoom = 0.76 + prog * 0.34;
        } else if (b.stateTimer > 4.15) {
          maxZoom = 1.24;
        } else {
          maxZoom = 0.9;
        }
      } else if (rt.bossType === 'oni') {
        if (b.stateTimer > 4.25) {
          maxZoom = 0.76;
          ty = focusY + 45;
        } else if (b.stateTimer > 3.1) {
          maxZoom = 1.15;
        } else {
          maxZoom = 0.92;
        }
      } else if (rt.bossType === 'invader') {
        maxZoom = b.stateTimer > 2.4 ? 0.94 : 0.8;
        ty = focusY + 20;
      } else {
        if (b.stateTimer > 4.2) {
          const prog = Math.max(0, Math.min(1, (7.4 - b.stateTimer) / 3.2));
          maxZoom = 0.68 + prog * 0.24;
        } else if (b.stateTimer > 3.1) {
          maxZoom = 1.1;
        } else {
          maxZoom = 0.88;
        }
      }
      padX = 320;
      padY = 260;
    } else if (b.state === 'dead') {
      tx = bx;
      ty = by;
      maxZoom = rt.bossDeadTimer < 2.5 ? 0.96 : 0.78;
      padX = 340;
      padY = 260;
    } else if (b.state === 'weakened') {
      maxZoom = 0.94;
      padX = 340;
      padY = 260;
    } else if (
      activePattern === 'wall' ||
      activePattern === 'void_rifts' ||
      activePattern === 'iaijutsu_cut' ||
      activePattern === 'orbital_crosshair' ||
      activePattern === 'clone' ||
      activePattern === 'shrine_shatter' ||
      activePattern === 'twin_pylons' ||
      activePattern === 'eclipse_tether' ||
      activePattern === 'celestial_guillotine' ||
      activePattern === 'forge_laser_grid'
    ) {
      maxZoom = 0.585;
      minZoom = 0.58;
      padX = 560;
      padY = 420;
      arenaCenterWeight = activePattern === 'wall' ? 0.9 : 0.78;
    } else if (
      activePattern === 'gravity_ring' ||
      activePattern === 'boomerang' ||
      activePattern === 'abyss_blink' ||
      activePattern === 'thunder_step' ||
      activePattern === 'siege_mortars' ||
      activePattern === 'laser_sweep' ||
      activePattern === 'katana_wave' ||
      activePattern === 'cursed_zone' ||
      activePattern === 'hellfire_pillars' ||
      activePattern === 'spirit_bomb' ||
      activePattern === 'coop_punishment'
    ) {
      maxZoom = 0.72;
      padX = 480;
      padY = 360;
      arenaCenterWeight = 0.25;
    } else if (activePattern) {
      maxZoom = 0.86;
      padX = 410;
      padY = 310;
    }
  }

  if (arenaCenterWeight > 0) {
    tx = tx * (1 - arenaCenterWeight) + (rt.arenaWidth / 2) * arenaCenterWeight;
    ty = ty * (1 - arenaCenterWeight) + (rt.arenaHeight / 2) * arenaCenterWeight;
  }

  // Headroom offset during active boss fights so top Boss HP bar never sits on top of the Boss sprite (esp. Mobile)
  if (rt.isBossLevel && b.state !== 'comic_intro' && b.state !== 'dead') {
    ty -= 42;
  }

  const spanW = Math.max(480, maxX - minX + padX);
  const spanH = Math.max(380, maxY - minY + padY);
  const targetZoom = Math.min(maxZoom, Math.max(minZoom, Math.min(CANVAS_WIDTH / spanW, CANVAS_HEIGHT / spanH)));

  const halfW = CANVAS_WIDTH / (2 * targetZoom);
  const halfH = CANVAS_HEIGHT / (2 * targetZoom);
  const hasHallways = !rt.isBossLevel && rt.gates.some((g) => !g.isNextFloorPortal);
  const edgeExtraX = hasHallways ? 175 : 24;
  const edgeExtraY = hasHallways ? 175 : 24;
  if (halfW * 2 >= rt.arenaWidth + (hasHallways ? 160 : 0)) {
    tx = rt.arenaWidth / 2;
  } else {
    tx = Math.max(halfW - edgeExtraX, Math.min(rt.arenaWidth - halfW + edgeExtraX, tx));
  }
  if (halfH * 2 >= rt.arenaHeight + (hasHallways ? 160 : 0)) {
    ty = rt.arenaHeight / 2;
  } else {
    ty = Math.max(halfH - edgeExtraY - (rt.isBossLevel ? 44 : 0), Math.min(rt.arenaHeight - halfH + edgeExtraY, ty));
  }

  const zoomRate = targetZoom < rt.camera.zoom ? 6.5 : 4.5;
  rt.camera.zoom += (targetZoom - rt.camera.zoom) * (1 - Math.exp(-zoomRate * dt));
  const panDamp = 1 - Math.exp(-5.8 * dt);
  rt.camera.x += (tx - rt.camera.x) * panDamp;
  rt.camera.y += (ty - rt.camera.y) * panDamp;
}

function damageEnemy(
  rt: GameRuntime,
  enemyIndex: number,
  ownerId: PlayerId,
  dmg: number,
  fxAngle: number,
  fxColor: string,
  isCrit = false,
  fromBladeOrb = false
): boolean {
  const e = rt.enemies[enemyIndex];
  if (!e) return false;
  const ecx = e.x + e.size / 2;
  const ecy = e.y + e.size / 2;
  if (e.bladeOnly && !fromBladeOrb && !rt.cheats.oneHitKill) {
    e.hitFlashTimer = 0.14;
    soundEngine.playArmorClang();
    if (!rt.floatingTexts.some((ft) => ft.text === 'BLADE ONLY!' && ft.lifetime > 0.65)) {
      addFloatingText(rt, ecx, e.y - 12, 'BLADE ONLY!', '#f43f5e', 1.05);
    }
    return false;
  }
  const inflicted = Math.max(1, dmg);
  e.hp = (e.hp ?? 1) - inflicted;
  e.maxHp = e.maxHp ?? 1;

  const ownerFx = getOwnerSkillEffect(rt, ownerId);
  if (e.hp > 0) {
    recordDamageStat(rt, ownerId, inflicted);
    e.hitFlashTimer = 0.22;
    e.x = Math.max(0, Math.min(rt.arenaWidth - e.size, e.x + Math.cos(fxAngle) * 14));
    e.y = Math.max(0, Math.min(rt.arenaHeight - e.size, e.y + Math.sin(fxAngle) * 14));
    soundEngine.playBossDamaged();
    addSlashArc(rt, ecx, ecy, fxAngle, fxColor, 32, ownerFx);
    addFloatingText(
      rt,
      ecx,
      e.y - 8,
      isCrit ? `CRIT -${dmg} (${e.hp}/${e.maxHp})` : `-${dmg} (${e.hp}/${e.maxHp})`,
      isCrit ? '#e879f9' : '#fde047',
      isCrit ? 1.05 : 0.92
    );
    return false;
  }

  recordDamageStat(rt, ownerId, inflicted, { isKill: true, isElite: Boolean(e.isElite) });
  rt.lastKilledPos = { x: ecx, y: ecy };
  rt.enemies.splice(enemyIndex, 1);
  rt.kills++;
  updateCombo(rt, ownerId);
  const comboVal = rt.playerCombos[ownerId]?.count || 1;
  soundEngine.playSlash(comboVal);
  addSlashArc(rt, ecx, ecy, fxAngle, fxColor, 42, ownerFx);
  if (ownerFx?.startsWith('zodiac_')) {
    pushZodiacStamp(rt, ecx, ecy, e.isElite ? 44 : 30, fxColor, 0.45, ownerFx, 36 * 36);
  }
  addFloatingText(
    rt,
    ecx,
    e.y - 6,
    e.isElite ? 'ELITE VANQUISHED!' : comboVal > 1 ? `${comboVal}x EXECUTE!` : 'SLICED!',
    e.isElite ? '#fbbf24' : fxColor,
    e.isElite ? 1.15 : 1.0
  );

  if (e.type === 'splitter' && rt.enemies.length < 36) {
    const activeCnt = Math.max(1, rt.players.filter((pl) => pl.state !== 'spectator').length || rt.numPlayers || 1);
    const sparkScale = rt.isTutorial
      ? 1
      : (1 + Math.max(0, rt.floorNumber - 1) * 0.4) *
        (1 + Math.max(0, rt.loopLevel - 1) * 0.5) *
        (1 + Math.max(0, activeCnt - 1) * 0.35);
    const sparkHp = Math.max(1, Math.round((rt.difficulty === 'easy' ? 1 : 2) * sparkScale));
    for (let s = 0; s < 2; s++) {
      const sAng = Math.random() * Math.PI * 2;
      rt.enemies.push({
        id: rt.nextUid++,
        type: 'mini_spark',
        x: e.x + s * 10,
        y: e.y,
        size: 20,
        speed: 3.9,
        dx: Math.cos(sAng),
        dy: Math.sin(sAng),
        rotation: 0,
        hp: sparkHp,
        maxHp: sparkHp,
        hitFlashTimer: 0,
      });
    }
  }

  if (e.isElite && rt.isOnlineCampaign && !rt.isTutorial) {
    const activeParty = rt.players.filter((pl) => pl.state !== 'spectator');
    const perPlayer = Math.max(5, Math.round(14 / Math.max(1, activeParty.length)));
    activeParty.forEach((pl) => {
      pl.coins += perPlayer;
    });
    const killer = rt.players.find((pl) => pl.id === ownerId);
    if (killer && killer.state === 'alive') {
      killer.potions = Math.min(2, killer.potions + 1);
    }
    addFloatingText(rt, ecx, ecy - 22, `ELITE LOOT: +${perPlayer}g & +1 FLASK!`, '#fbbf24', 1.2);
    if (Math.random() < 0.064) {
      spawnSkillScroll(rt, ecx, ecy);
    }
  }

  if (e.bladeOnly && rt.isBossLevel && rt.bossType === 'invader') {
    const remaining = rt.enemies.filter((rem) => rem.bladeOnly).length;
    if (remaining === 0) {
      shatterInvaderWard(rt);
    } else {
      rt.boss.channelHits = Math.max(0, (rt.boss.channelHitsNeeded || remaining) - remaining);
    }
  }

  return true;
}

export function stepGame(
  rt: GameRuntime,
  rawDt: number,
  keys: Record<string, boolean>,
  controls: ControlsConfig,
  touchInput?: TouchInputState,
  remoteInputs?: Record<number, TouchInputState> | TouchInputState
) {
  if (rt.pendingEvent) return;
  const dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

  if (rt.recallCraftAnimTimer > 0) {
    rt.recallCraftAnimTimer = Math.max(0, rt.recallCraftAnimTimer - dt);
    if (rt.recallCraftAnimTimer <= 0) {
      rt.recallCraftInitiatorName = null;
      rt.recallCraftShardsUsed = RECALL_SHARDS_REQUIRED;
    }
  }

  // Whole-party Recall Extraction channel animation
  if (rt.recallChannelTimer > 0) {
    rt.recallChannelTimer = Math.max(0, rt.recallChannelTimer - dt);
    rt.players.forEach((pl) => {
      if (pl.state === 'spectator') return;
      pl.invulnerable = true;
      pl.vx = 0;
      pl.vy = 0;
      if (Math.random() < 0.35) {
        const a = Math.random() * Math.PI * 2;
        addParticle(rt, {
          x: pl.x + pl.size / 2 + Math.cos(a) * 22,
          y: pl.y + pl.size / 2 + Math.sin(a) * 22,
          dx: Math.cos(a) * 18,
          dy: -55 - Math.random() * 65,
          alpha: 0.95,
          size: 3,
          color: Math.random() < 0.5 ? '#22d3ee' : '#fde047',
        });
      }
    });
    updateCamera(rt, dt);
    for (let i = rt.energyWaves.length - 1; i >= 0; i--) {
      const ew = rt.energyWaves[i];
      ew.radius += ew.speed * dt;
      ew.alpha = Math.max(0, 1 - ew.radius / Math.max(1, ew.maxRadius));
      if (ew.radius >= ew.maxRadius) rt.energyWaves.splice(i, 1);
    }
    for (let i = rt.dustParticles.length - 1; i >= 0; i--) {
      const pt = rt.dustParticles[i];
      pt.x += pt.dx * dt;
      pt.y += pt.dy * dt;
      pt.alpha -= dt * 1.6;
      if (pt.alpha <= 0) rt.dustParticles.splice(i, 1);
    }
    if (rt.phaseAnnounceTimer > 0) {
      rt.phaseAnnounceTimer -= dt;
      if (rt.phaseAnnounceTimer <= 0) rt.phaseAnnounce = null;
    }
    if (rt.recallChannelTimer <= 0) {
      rt.finalVote = null;
      rt.extracted = true;
      rt.victory = true;
      soundEngine.stopMusic();
      soundEngine.playVictory();
      rt.pendingEvent = { type: 'VICTORY' };
    }
    return;
  }

  // Post-Eclipse / Recall Relic Extraction Vote handling in Online Campaign
  if (rt.finalVote && rt.finalVote.active) {
    rt.finalVote.timer = Math.max(0, rt.finalVote.timer - dt);
    if (rt.finalVoteResolveDelay > 0) {
      rt.finalVoteResolveDelay -= dt;
    }
    const activeParty = rt.players.filter((p) => p.state !== 'spectator' && !p.isBot);
    const allVoted = activeParty.length > 0 && activeParty.every((p) => rt.finalVote!.votes[p.id]);
    const shouldResolve = rt.finalVote.timer <= 0 || (allVoted && rt.finalVoteResolveDelay <= 0);
    if (shouldResolve) {
      let deeperCount = 0;
      let endCount = 0;
      activeParty.forEach((p) => {
        const v = rt.finalVote!.votes[p.id];
        if (v === 'deeper') deeperCount++;
        else if (v === 'end') endCount++;
      });
      if (rt.finalVote.voteKind === 'recall') {
        if (endCount > deeperCount) {
          const quality = rt.pendingRecallQuality ?? RECALL_SHARDS_REQUIRED;
          const mult = computeRecallYieldMultiplier(quality);
          const yieldPct = Math.round(mult * 100);
          rt.extractionLootMultiplier = mult;
          rt.finalVote = null;
          rt.recallChannelTimer = 2.4;
          rt.recallChannelMax = 2.4;
          soundEngine.playCoopResonance();
          rt.players.forEach((pl) => {
            if (pl.state === 'spectator') return;
            pl.invulnerable = true;
            rt.energyWaves.push({
              x: pl.x + pl.size / 2,
              y: pl.y + pl.size / 2,
              radius: 14,
              maxRadius: 185,
              alpha: 0.96,
              speed: 320,
              color: yieldPct < 100 ? '#f59e0b' : '#22d3ee',
            });
          });
          showPhaseAnnounce(
            rt,
            yieldPct < 100
              ? `UNSTABLE RECALL (${yieldPct}% LOOT & SOULS)!`
              : 'RECALLING PARTY — RETURNING WITH LOOT!',
            yieldPct < 100 ? '#f59e0b' : '#22d3ee',
            2.6
          );
        } else {
          rt.finalVote = null;
          rt.pendingRecallQuality = RECALL_SHARDS_REQUIRED;
          rt.extractionLootMultiplier = 1;
          showPhaseAnnounce(rt, 'RECALL VOTE DECLINED — PRESS ON!', '#38bdf8', 2.4);
        }
      } else if (deeperCount > endCount) {
        advanceToNextLoop(rt);
      } else {
        rt.finalVote = null;
        rt.victory = true;
        soundEngine.stopMusic();
        soundEngine.playVictory();
        rt.pendingEvent = { type: 'VICTORY' };
      }
    }
    return;
  }

  rt.elapsedSeconds += dt;
  rt.stageElapsed += dt;
  rt.stylePoints = Math.max(0, rt.stylePoints - dt * 2.4);
  for (let pid = 1; pid <= 5; pid++) {
    rt.bossHitCooldowns[pid] = Math.max(0, (rt.bossHitCooldowns[pid] || 0) - dt);
    rt.bossProjBurstCooldowns[pid] = Math.max(0, (rt.bossProjBurstCooldowns[pid] || 0) - dt);
  }

  if (rt.bossVoiceTimer > 0) {
    rt.bossVoiceTimer -= dt;
    if (rt.bossVoiceTimer <= 0) rt.bossVoiceLine = null;
  }

  if (rt.warningFlash > 0) {
    rt.warningFlash = Math.max(0, rt.warningFlash - dt * 1.4);
  }

  updateCamera(rt, dt);

  rt.ambientMotes.forEach((m) => {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.phase += dt * 2;
    if (m.y < -10) {
      m.y = rt.arenaHeight + 10;
      m.x = Math.random() * rt.arenaWidth;
    }
  });

  if (rt.phaseAnnounceTimer > 0) {
    rt.phaseAnnounceTimer -= dt;
    if (rt.phaseAnnounceTimer <= 0) rt.phaseAnnounce = null;
  }
  if (rt.medkitNotifTimer > 0) {
    rt.medkitNotifTimer -= dt;
    if (rt.medkitNotifTimer <= 0) rt.medkitNotif = null;
  }
  for (let bi = rt.coinBursts.length - 1; bi >= 0; bi--) {
    rt.coinBursts[bi].ttl -= dt;
    if (rt.coinBursts[bi].ttl <= 0) {
      rt.coinBursts.splice(bi, 1);
    }
  }

  const dtS = dt * rt.timeScale;

  if (rt.fadeOpacity > 0) {
    rt.fadeOpacity = Math.max(0, rt.fadeOpacity - dt * 1.4);
  }

  if (rt.introPlaying) {
    rt.introTimer += dt;
    let landedNow = false;
    const landTarget = rt.isBossLevel ? Math.round(rt.arenaHeight * 0.7) : LANDING_TARGET_Y;
    rt.players.forEach((p) => {
      if (p.state === 'spectator') return;
      if (p.y < landTarget) {
        p.y += (rt.isBossLevel ? 760 : 340) * dtS;
        if (p.y >= landTarget) {
          p.y = landTarget;
          landedNow = true;
        }
      }
    });
    if (landedNow && rt.landingSlowRemaining <= 0) {
      rt.screenShake = Math.max(rt.screenShake, 8);
      soundEngine.playLanding();
      rt.timeScale = 0.35;
      rt.landingSlowRemaining = 0.35;
    }
    if (rt.landingSlowRemaining > 0) {
      rt.landingSlowRemaining -= dt;
      if (rt.landingSlowRemaining <= 0) {
        rt.timeScale = 1;
        rt.landingSlowRemaining = 0;
      }
    }
    if (rt.introTimer >= (rt.isBossLevel ? 0.6 : INTRO_DURATION)) {
      rt.introPlaying = false;
      rt.fadeOpacity = 0;
      rt.warningFlash = 0;
      rt.players.forEach((p) => {
        if (p.state !== 'spectator') p.invulnerable = false;
      });
      if (!rt.isBossLevel && !rt.isTutorial) {
        spawnWaveEnemies(rt, rt.stage, rt.waveNumber);
      }
    }
  }

  // Visual FX updates (O(1) swap-remove in reverse loops)
  for (let i = rt.dustParticles.length - 1; i >= 0; i--) {
    const d = rt.dustParticles[i];
    d.x += d.dx * dtS;
    d.y += d.dy * dtS;
    d.alpha -= dt * 1.8;
    if (d.alpha <= 0) swapRemove(rt.dustParticles, i);
  }
  for (let i = rt.slashArcs.length - 1; i >= 0; i--) {
    const a = rt.slashArcs[i];
    a.timer += dt;
    a.alpha = Math.max(0, 1 - a.timer / a.lifetime);
    if (a.alpha <= 0) swapRemove(rt.slashArcs, i);
  }
  for (let i = rt.floatingTexts.length - 1; i >= 0; i--) {
    const f = rt.floatingTexts[i];
    f.y += f.dy * dt;
    f.lifetime -= dt;
    f.alpha = Math.max(0, Math.min(1, f.lifetime / 0.35));
    if (f.lifetime <= 0) swapRemove(rt.floatingTexts, i);
  }
  for (let i = rt.energyWaves.length - 1; i >= 0; i--) {
    const w = rt.energyWaves[i];
    w.radius += w.speed * dt;
    w.alpha -= dt * 1.1;
    if (w.alpha <= 0 || w.radius >= w.maxRadius) swapRemove(rt.energyWaves, i);
  }
  for (let i = rt.deathEffects.length - 1; i >= 0; i--) {
    const e = rt.deathEffects[i];
    e.lifetime -= dt;
    if (e.type === 'shockwave') {
      e.radius = (e.radius || 0) + 230 * dt;
      e.alpha = 1 - e.radius / (e.maxRadius || 80);
      if (e.radius >= (e.maxRadius || 80)) swapRemove(rt.deathEffects, i);
    } else if (e.type === 'zodiac_stamp' || e.type === 'zodiac_link') {
      e.alpha = Math.max(0, e.lifetime / (e.maxLifetime || 0.45));
      if (e.lifetime <= 0) swapRemove(rt.deathEffects, i);
    } else {
      e.x += (e.dx || 0) * dt;
      e.y += (e.dy || 0) * dt;
      e.dy = (e.dy || 0) + 260 * dt;
      e.alpha = Math.max(0, e.lifetime);
      if (e.lifetime <= 0) swapRemove(rt.deathEffects, i);
    }
  }
  for (let i = rt.comicSlashes.length - 1; i >= 0; i--) {
    const cs = rt.comicSlashes[i];
    cs.timer += dt;
    cs.alpha = Math.max(0, 1 - cs.timer / cs.lifetime);
    if (cs.alpha <= 0) swapRemove(rt.comicSlashes, i);
  }
  for (let i = rt.voidRifts.length - 1; i >= 0; i--) {
    const vr = rt.voidRifts[i];
    if (vr.size < vr.maxSize) vr.size = Math.min(vr.maxSize, vr.size + vr.growthRate * dt);
    vr.rotation += dt * 1.4;
    vr.alpha -= dt * 0.28;
    if (vr.alpha <= 0) swapRemove(rt.voidRifts, i);
  }
  for (let hi = rt.hollowBeams.length - 1; hi >= 0; hi--) {
    rt.hollowBeams[hi].timer -= dt;
    if (rt.hollowBeams[hi].timer <= 0) swapRemove(rt.hollowBeams, hi);
  }

  if (rt.introPlaying) return;

  if (!Number.isFinite(rt.hitstopCooldown) || rt.hitstopCooldown < 0) rt.hitstopCooldown = 0;
  if (rt.hitstopCooldown > 0) rt.hitstopCooldown = Math.max(0, rt.hitstopCooldown - dt);

  if (!Number.isFinite(rt.freezeTime) || rt.freezeTime < 0) rt.freezeTime = 0;
  if (rt.freezeTime > 0) {
    rt.freezeTime = Math.max(0, Math.min(0.12, rt.freezeTime - dt));
    return;
  }

  const remoteMap: Record<number, TouchInputState> =
    remoteInputs && typeof (remoteInputs as TouchInputState).x === 'number'
      ? { 2: remoteInputs as TouchInputState }
      : ((remoteInputs as Record<number, TouchInputState>) || {});

  rt.players.forEach((pl) => {
    if (pl.state === 'spectator') return;
    if (pl.isBot) {
      updatePracticeBot(rt, pl, dt);
    } else if (pl.id === 1 || rt.mode === 'pvp') {
      updatePlayer(rt, pl, dt, keys, controls.p1, touchInput);
    } else {
      const rem = remoteMap[pl.id];
      const useLocalP2Keys = Boolean(rt.isLocalCoop) && pl.id === 2 && !rem;
      updatePlayer(
        rt,
        pl,
        dt,
        useLocalP2Keys ? keys : {},
        pl.id === 2 ? controls.p2 : controls.p1,
        rem
      );
    }
  });

  // Void Decoys (Phantom passive)
  for (let di = rt.voidDecoys.length - 1; di >= 0; di--) {
    const d = rt.voidDecoys[di];
    d.timer -= dt;
    if (d.timer <= 0) {
      soundEngine.playShockwave();
      const decoyFx = d.effectId || getOwnerSkillEffect(rt, d.ownerId);
      rt.energyWaves.push({
        x: d.x,
        y: d.y,
        radius: 8,
        maxRadius: 110,
        alpha: 0.85,
        speed: 340,
        color: resolveFxColor(rt, decoyFx, '#a855f7'),
        effectId: decoyFx,
      });
      for (let bi = rt.bossProjectiles.length - 1; bi >= 0; bi--) {
        const bp = rt.bossProjectiles[bi];
        if (!bp || bp.type === 'phantom_clone') continue;
        const bdx = bp.x + bp.size * 0.5 - d.x;
        const bdy = bp.y + bp.size * 0.5 - d.y;
        if (bdx * bdx + bdy * bdy <= 105 * 105) {
          swapRemove(rt.bossProjectiles, bi);
        }
      }
      if (
        rt.isBossLevel &&
        rt.boss.health > 0 &&
        rt.boss.state !== 'comic_intro' &&
        rt.boss.state !== 'phase_transition' &&
        rt.boss.state !== 'dead'
      ) {
        const bcx = rt.boss.x + rt.boss.size / 2;
        const bcy = rt.boss.y + rt.boss.size / 2;
        const idx = bcx - d.x;
        const idy = bcy - d.y;
        if (idx * idx + idy * idy <= 175 * 175) {
          const owner = rt.players.find((pl) => pl.id === d.ownerId) || rt.players[0];
          registerBossInterrupt(rt, owner, 1);
        }
      }
      swapRemove(rt.voidDecoys, di);
    }
  }

  // Skill Zones (Sacred Ground, Frost Trap, Arrow Rain, Delayed Tank Vacuum Pull)
  for (let zi = rt.skillZones.length - 1; zi >= 0; zi--) {
    const z = rt.skillZones[zi];
    z.timer -= dt;
    z.tickTimer -= dt;
    if (z.kind === 'tank_vacuum') {
      const owner = rt.players.find((pl) => pl.id === z.ownerId) || rt.players[0];
      if (owner && owner.state === 'alive') {
        z.x = owner.x + owner.size / 2;
        z.y = owner.y + owner.size / 2;
      }
      if (z.timer > 0) {
        // Gentle inward gravity tension moving with the Tank during windup
        const rSq = z.radius * z.radius;
        for (let ei = 0; ei < rt.enemies.length; ei++) {
          const e = rt.enemies[ei];
          if (!e) continue;
          const ex = e.x + e.size / 2;
          const ey = e.y + e.size / 2;
          const dx = z.x - ex;
          const dy = z.y - ey;
          const dSq = dx * dx + dy * dy;
          if (dSq > 196 && dSq <= rSq) {
            const dist = Math.sqrt(dSq);
            const tug = Math.min(dist - 12, 46 * dt);
            e.x = Math.max(12, Math.min(rt.arenaWidth - e.size - 12, e.x + (dx / dist) * tug));
            e.y = Math.max(12, Math.min(rt.arenaHeight - e.size - 12, e.y + (dy / dist) * tug));
          }
        }
        continue;
      }

      // Detonate Mobile Tank Vacuum Pull around casting Tank!
      const vacuumFx = z.effectId || getOwnerSkillEffect(rt, z.ownerId);
      const baseVacDmg = owner && hasBoon(rt, 'berserker_blade') ? 4 : 3;
      const dmg = Math.max(3, Math.round(baseVacDmg * (z.damageMult || 1)));
      soundEngine.playShockwave();
      rt.screenShake = Math.max(rt.screenShake, 14);
      rt.deathEffects.push({
        type: 'shockwave',
        x: z.x,
        y: z.y,
        radius: 26,
        maxRadius: z.radius,
        alpha: 0.95,
        color: z.color || '#38bdf8',
        lifetime: 0.45,
      });
      rt.energyWaves.push({ x: z.x, y: z.y, radius: 16, maxRadius: z.radius, alpha: 0.95, speed: 700, color: z.color, effectId: vacuumFx });
      rt.energyWaves.push({ x: z.x, y: z.y, radius: z.radius * 0.82, maxRadius: z.radius, alpha: 0.85, speed: -580, color: '#ffffff', effectId: vacuumFx });

      let pulledCount = 0;
      for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
        const e = rt.enemies[ei];
        if (!e) continue;
        const ex = e.x + e.size / 2;
        const ey = e.y + e.size / 2;
        if (Math.hypot(ex - z.x, ey - z.y) <= z.radius) {
          const jitterAng = Math.random() * Math.PI * 2;
          const jitterDist = 20 + Math.random() * 14;
          if (!e.bladeOnly) {
            e.x = Math.max(12, Math.min(rt.arenaWidth - e.size - 12, z.x + Math.cos(jitterAng) * jitterDist - e.size / 2));
            e.y = Math.max(12, Math.min(rt.arenaHeight - e.size - 12, z.y + Math.sin(jitterAng) * jitterDist - e.size / 2));
            e.stunTimer = Math.max(e.stunTimer || 0, 2.8);
            e.chargeState = e.type === 'charger' ? 'roam' : e.chargeState;
            pulledCount++;
          }
          const pullAng = Math.atan2(z.y - ey, z.x - ex);
          addSlashArc(rt, e.x + e.size / 2, e.y + e.size / 2, pullAng, z.color, 38, vacuumFx);
          damageEnemy(rt, ei, z.ownerId, dmg, pullAng, z.color);
        }
      }

      const beforeProj = rt.bossProjectiles.length;
      rt.bossProjectiles = rt.bossProjectiles.filter(
        (bp) => bp.type === 'phantom_clone' || Math.hypot(bp.x + bp.size / 2 - z.x, bp.y + bp.size / 2 - z.y) > 210
      );
      const wiped = beforeProj - rt.bossProjectiles.length;
      if (wiped > 0) rt.score += wiped * 35;

      if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition' && owner) {
        const bcx = rt.boss.x + rt.boss.size / 2;
        const bcy = rt.boss.y + rt.boss.size / 2;
        const bd = Math.hypot(bcx - z.x, bcy - z.y);
        if (bd <= 295) {
          const pullStep = Math.min(60, Math.max(0, bd - 70));
          const tugAng = Math.atan2(z.y - bcy, z.x - bcx);
          rt.boss.x = Math.max(40, Math.min(rt.arenaWidth - rt.boss.size - 40, rt.boss.x + Math.cos(tugAng) * pullStep));
          rt.boss.y = Math.max(60, Math.min(rt.arenaHeight - rt.boss.size - 60, rt.boss.y + Math.sin(tugAng) * pullStep));
          handleBossHit(rt, owner, false, Math.max(1, Math.round(1 * (z.damageMult || 1))));
          registerBossInterrupt(rt, owner, 2);
          pulledCount++;
        }
      }

      addFloatingText(
        rt,
        z.x,
        z.y - 24,
        pulledCount > 0 ? `AEGIS VACUUM PULL (${pulledCount} FOES)!` : 'AEGIS VACUUM PULL!',
        '#38bdf8',
        1.24
      );
      rt.skillZones.splice(zi, 1);
      continue;
    }
    if (z.timer <= 0) {
      rt.skillZones.splice(zi, 1);
      continue;
    }
    if (z.tickTimer <= 0) {
      if (z.kind === 'holy_ground') {
        z.tickTimer = 0.65;
        z.triggered = !z.triggered;
        if (rt.isBossLevel && (rt.boss.channelKind === 'cursed_miasma' || rt.boss.channelKind === 'blood_curse')) {
          const staffOwner = rt.players.find((pl) => pl.id === z.ownerId) || rt.players[0];
          if (staffOwner) registerMiasmaPurge(rt, staffOwner, true);
        }
        const zHeal = Math.round(6 * ((z.damageMult || 1) / WEAPON_DAMAGE_BUFF_MULT));
        const zHealer = rt.players.find((pl) => pl.id === z.ownerId);
        rt.players.forEach((ally) => {
          if (Math.hypot(ally.x + ally.size / 2 - z.x, ally.y + ally.size / 2 - z.y) <= z.radius) {
            if (ally.state === 'alive') {
              const prevHp = ally.hp;
              ally.hp = Math.min(ally.maxHp, ally.hp + zHeal);
              ensurePlayerStats(zHealer || ally).healingDone += Math.max(0, Math.round(ally.hp - prevHp));
              addFloatingText(rt, ally.x + ally.size / 2, ally.y - 10, `+${zHeal} HP`, '#fde047', 0.85);
            } else if (ally.state === 'down') {
              ally.reviveProgress = Math.min(REVIVE_TIME, ally.reviveProgress + REVIVE_TIME * 0.1);
            }
          }
        });
        if (z.triggered) {
          const zOwner = rt.players.find((pl) => pl.id === z.ownerId);
          const holyDmg = resolveWeaponDamageInt(
            zOwner,
            1 * (z.damageMult || 1),
            Boolean(zOwner && zOwner.weapon !== 'none')
          );
          for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
            const e = rt.enemies[ei];
            if (e && Math.hypot(e.x + e.size / 2 - z.x, e.y + e.size / 2 - z.y) <= z.radius) {
              damageEnemy(rt, ei, z.ownerId, holyDmg, Math.PI / 2, z.color);
            }
          }
        }
      } else if (z.kind === 'shadow_slash_trail') {
        z.tickTimer = 0.17;
        const x2 = z.x2 ?? z.x;
        const y2 = z.y2 ?? z.y;
        const owner = rt.players.find((pl) => pl.id === z.ownerId) || rt.players[0];
        const segAng = Math.atan2(y2 - z.y, x2 - z.x);
        const midT = Math.random();
        const fxX = z.x + (x2 - z.x) * midT;
        const fxY = z.y + (y2 - z.y) * midT;
        addSlashArc(rt, fxX, fxY, segAng + (Math.random() - 0.5) * 1.4, z.color, 54, z.effectId);
        rt.bossProjectiles = rt.bossProjectiles.filter(
          (bp) => bp.type === 'phantom_clone' || pointToSegmentDist(bp.x + bp.size / 2, bp.y + bp.size / 2, z.x, z.y, x2, y2) > z.radius
        );
        const trailDmg = resolveWeaponDamageInt(
          owner,
          1 * (z.damageMult || 1),
          Boolean(owner && owner.weapon !== 'none')
        );
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (!e) continue;
          if (pointToSegmentDist(e.x + e.size / 2, e.y + e.size / 2, z.x, z.y, x2, y2) <= z.radius + e.size * 0.35) {
            damageEnemy(rt, ei, z.ownerId, trailDmg, segAng, z.color, false);
          }
        }
        if (
          rt.isBossLevel &&
          rt.boss.health > 0 &&
          rt.boss.state !== 'comic_intro' &&
          rt.boss.state !== 'dead' &&
          rt.boss.state !== 'phase_transition'
        ) {
          const bcx = rt.boss.x + rt.boss.size / 2;
          const bcy = rt.boss.y + rt.boss.size / 2;
          if (
            pointToSegmentDist(bcx, bcy, z.x, z.y, x2, y2) <= z.radius + rt.boss.size * 0.45 &&
            (rt.bossProjBurstCooldowns[z.ownerId] || 0) <= 0 &&
            owner
          ) {
            const bossTrailDmg = resolveWeaponDamageInt(
              owner,
              1 * (z.damageMult || 1),
              owner.weapon !== 'none'
            );
            handleBossHit(rt, owner, false, Math.max(0, bossTrailDmg - 1));
            registerBossInterrupt(rt, owner, 1);
            rt.bossProjBurstCooldowns[z.ownerId] = 0.22;
          }
        }
      } else if (z.kind === 'frost_trap') {
        z.tickTimer = 0.45;
        let hitTarget: { x: number; y: number } | null = null;
        const trapOwner = rt.players.find((pl) => pl.id === z.ownerId);
        const trapDmg = resolveWeaponDamageInt(
          trapOwner,
          1 * (z.damageMult || 1),
          Boolean(trapOwner && trapOwner.weapon !== 'none')
        );
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (!e) continue;
          if (Math.hypot(e.x + e.size / 2 - z.x, e.y + e.size / 2 - z.y) <= z.radius) {
            if (!e.bladeOnly) e.stunTimer = Math.max(e.stunTimer || 0, 0.75);
            if (!hitTarget) hitTarget = { x: e.x + e.size / 2, y: e.y + e.size / 2 };
            damageEnemy(rt, ei, z.ownerId, trapDmg, Math.PI / 2, z.color);
          }
        }
        if (!hitTarget && rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead') {
          const bcx = rt.boss.x + rt.boss.size / 2;
          const bcy = rt.boss.y + rt.boss.size / 2;
          if (Math.hypot(bcx - z.x, bcy - z.y) <= z.radius + 95) {
            hitTarget = { x: bcx, y: bcy };
          }
        }
        if (hitTarget) {
          const ang = Math.atan2(hitTarget.y - z.y, hitTarget.x - z.x);
          const trapFx = z.effectId || getOwnerSkillEffect(rt, z.ownerId);
          rt.playerProjectiles.push({
            uid: rt.nextUid++,
            ownerId: z.ownerId,
            kind: 'frost_shard',
            x: z.x,
            y: z.y,
            dx: Math.cos(ang) * 13,
            dy: Math.sin(ang) * 13,
            angle: ang,
            radius: 14,
            color: z.color,
            lifetime: 0.85,
            pierce: 2,
            skillDamageMult: z.damageMult,
            effectId: trapFx,
          });
        }
      } else if (z.kind === 'arrow_rain') {
        z.tickTimer = 0.24;
        let rainHits = 0;
        const rainOwner = rt.players.find((pl) => pl.id === z.ownerId);
        const rainDmg = resolveWeaponDamageInt(
          rainOwner,
          2 * (z.damageMult || 1),
          Boolean(rainOwner && rainOwner.weapon !== 'none')
        );
        for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
          const e = rt.enemies[ei];
          if (!e) continue;
          if (Math.hypot(e.x + e.size / 2 - z.x, e.y + e.size / 2 - z.y) <= z.radius) {
            damageEnemy(rt, ei, z.ownerId, rainDmg, Math.PI / 2, '#34d399');
            rainHits++;
            if (rainHits >= 3) break;
          }
        }
        if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
          const bcx = rt.boss.x + rt.boss.size / 2;
          const bcy = rt.boss.y + rt.boss.size / 2;
          const isBowCh = rt.boss.channelKind === 'bow_weakpoint' || rt.boss.channelKind === 'sky_battery';
          if (Math.hypot(bcx - z.x, bcy - z.y) <= z.radius + rt.boss.size / 2 && rt.bossHitCooldowns[z.ownerId] <= 0) {
            const owner = rt.players.find((pl) => pl.id === z.ownerId) || rt.players[0];
            const bossRainDmg = resolveWeaponDamageInt(owner, 1 * (z.damageMult || 1), owner.weapon !== 'none');
            handleBossHit(rt, owner, false, Math.max(0, bossRainDmg - 1), true);
            registerBossInterrupt(rt, owner, 1);
            rt.bossHitCooldowns[z.ownerId] = isBowCh ? 0.28 : 0.42;
          }
        }
      } else if (z.kind === 'sanctuary_dome') {
        z.tickTimer = 0.14;
        z.triggered = rt.bossProjectiles.some(
          (bp) => Math.hypot(bp.x + bp.size / 2 - z.x, bp.y + bp.size / 2 - z.y) <= z.radius + 14
        );
      }
    }
  }

  // Active Whirlwind & Charge close-quarters collision checks
  rt.players.forEach((pl) => {
    if (pl.state !== 'alive') return;
    const pcx = pl.x + pl.size / 2;
    const pcy = pl.y + pl.size / 2;
    if (pl.whirlwindTimer > 0) {
      const whirlMult = getSkillDamageMultiplier(
        pl,
        usesWeaponSystem(rt) && pl.weapon !== 'none' ? (pl.weapon as WeaponClassId) : undefined,
        2
      );
      const baseWhirl = pl.weapon === 'warrior_greatsword' || (!usesWeaponSystem(rt) && pl.heroClass === 'ronin') ? 2 : 1;
      const whirlDmg = resolveWeaponDamageInt(pl, baseWhirl * whirlMult, usesWeaponSystem(rt) && pl.weapon !== 'none');
      for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
        const e = rt.enemies[ei];
        if (!e || (e.hitFlashTimer || 0) > 0) continue;
        if (Math.hypot(e.x + e.size / 2 - pcx, e.y + e.size / 2 - pcy) <= 84) {
          damageEnemy(rt, ei, pl.id, whirlDmg, pl.animTime * 10, pl.color);
        }
      }
      if (
        rt.isBossLevel &&
        rt.boss.health > 0 &&
        rt.boss.state !== 'comic_intro' &&
        rt.boss.state !== 'dead' &&
        rt.boss.state !== 'phase_transition'
      ) {
        const bcx = rt.boss.x + rt.boss.size / 2;
        const bcy = rt.boss.y + rt.boss.size / 2;
        if (Math.hypot(bcx - pcx, bcy - pcy) <= rt.boss.size / 2 + 84 && rt.bossHitCooldowns[pl.id] <= 0) {
          handleBossHit(rt, pl, false, Math.max(1, Math.round(1 * whirlMult)));
          registerBossInterrupt(rt, pl, 1);
          rt.bossHitCooldowns[pl.id] = 0.42;
        }
      }
    }
    if (pl.chargeTimer > 0) {
      const beforeCharge = rt.bossProjectiles.length;
      rt.bossProjectiles = rt.bossProjectiles.filter(
        (bp) => bp.type === 'phantom_clone' || Math.hypot(bp.x + bp.size / 2 - pcx, bp.y + bp.size / 2 - pcy) > 58
      );
      const shatteredCount = beforeCharge - rt.bossProjectiles.length;
      if (shatteredCount > 0) {
        rt.score += shatteredCount * 35;
      }
      rt.enemies.forEach((e) => {
        if (!e.bladeOnly && Math.hypot(e.x + e.size / 2 - pcx, e.y + e.size / 2 - pcy) <= 68) {
          e.stunTimer = 2.2;
        }
      });
      if (rt.isBossLevel && rt.boss.health > 0 && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead' && rt.boss.state !== 'phase_transition') {
        const bcx = rt.boss.x + rt.boss.size / 2;
        const bcy = rt.boss.y + rt.boss.size / 2;
        if (Math.hypot(bcx - pcx, bcy - pcy) <= rt.boss.size / 2 + 42 && rt.bossHitCooldowns[pl.id] <= 0) {
          handleBossHit(rt, pl, false, 1);
          registerBossInterrupt(rt, pl, 1);
          pl.chargeTimer = 0;
          rt.bossHitCooldowns[pl.id] = 0.5;
        }
      }
    }
  });

  // Player Projectiles (Crescent Wave, Cataclysm, Arc Bolts, Arrows, Railshot, Kunai, Frost Shards)
  for (let pi = rt.playerProjectiles.length - 1; pi >= 0; pi--) {
    const pp = rt.playerProjectiles[pi];
    pp.lifetime -= dt;
    pp.x += pp.dx * (dt * 60);
    pp.y += pp.dy * (dt * 60);
    if (pp.lifetime <= 0 || pp.x < -80 || pp.x > rt.arenaWidth + 80 || pp.y < -80 || pp.y > rt.arenaHeight + 80) {
      swapRemove(rt.playerProjectiles, pi);
      continue;
    }

    // Hit enemies (multi-HP aware + Assassin 100% Dash Crit scaling + Skill Level scaling)
    const projOwner = rt.players.find((pl) => pl.id === pp.ownerId);
    if (rt.enemies.length > 0) {
      const isProjCrit = Boolean(
        projOwner &&
          projOwner.critBuffTimer > 0 &&
          (projOwner.weapon === 'assassin_blades' || (!usesWeaponSystem(rt) && projOwner.heroClass === 'phantom'))
      );
      const rawBaseProjDmg =
        pp.bossDamage ||
        (pp.kind === 'sniper_arrow'
          ? 4
          : pp.kind === 'crescent' || pp.kind === 'cataclysm' || pp.kind === 'ranger_arrow' || pp.kind === 'shadow_kunai'
          ? 2
          : 1);
      const baseProjDmg = resolveWeaponDamageInt(
        projOwner,
        rawBaseProjDmg * (pp.skillDamageMult || 1),
        Boolean(projOwner && projOwner.weapon !== 'none')
      );
      const projDmg = isProjCrit ? Math.max(baseProjDmg + 1, Math.round(baseProjDmg * 1.75)) : baseProjDmg;
      for (let ei = rt.enemies.length - 1; ei >= 0; ei--) {
        const e = rt.enemies[ei];
        if (!e) continue;
        if ((e.hitFlashTimer || 0) > 0 && pp.pierce > 2) continue;
        const edx = e.x + e.size * 0.5 - pp.x;
        const edy = e.y + e.size * 0.5 - pp.y;
        const er = pp.radius + e.size * 0.5;
        if (edx * edx + edy * edy < er * er) {
          damageEnemy(rt, ei, pp.ownerId, projDmg, pp.angle, pp.color, isProjCrit);
          if (
            (pp.kind === 'ranger_arrow' || pp.kind === 'sniper_arrow') &&
            pp.effectId?.startsWith('zodiac_')
          ) {
            pushZodiacStamp(
              rt,
              pp.x,
              pp.y,
              pp.kind === 'sniper_arrow' ? 38 : 22,
              pp.color,
              0.42,
              pp.effectId,
              pp.kind === 'sniper_arrow' ? 28 * 28 : 44 * 44
            );
          }
          pp.pierce--;
          if (pp.pierce <= 0) break;
        }
      }
    }

    // Hit Oni Shrines & Eclipse Pylons
    if (pp.pierce > 0 && rt.oniShrines.length > 0) {
      for (let si = 0; si < rt.oniShrines.length; si++) {
        const sh = rt.oniShrines[si];
        if (!sh.active) continue;
        const sdx = sh.x - pp.x;
        const sdy = sh.y - pp.y;
        const sr = pp.radius + sh.size * 0.7;
        if (sdx * sdx + sdy * sdy < sr * sr) {
          sh.health--;
          pp.pierce--;
          soundEngine.playBossDamaged();
          if (sh.health <= 0) {
            sh.active = false;
            addFloatingText(rt, sh.x, sh.y - 20, 'SHRINE SHATTERED!', '#fbbf24', 1.05);
          }
          if (pp.pierce <= 0) break;
        }
      }
    }

    if (pp.pierce > 0 && rt.eclipsePylons.length > 0) {
      for (let pyi = 0; pyi < rt.eclipsePylons.length; pyi++) {
        const py = rt.eclipsePylons[pyi];
        if (!py.active) continue;
        const pdx = py.x - pp.x;
        const pdy = py.y - pp.y;
        const pr = pp.radius + py.size * 0.85;
        if (pdx * pdx + pdy * pdy < pr * pr) {
          py.hp--;
          pp.pierce--;
          soundEngine.playBossDamaged();
          if (py.hp <= 0) {
            py.active = false;
            py.rekindleTimer = rt.numPlayers >= 2 ? 3.5 : 0;
            addFloatingText(rt, py.x, py.y - 24, 'PYLON SHATTERED!', '#fde047', 1.05);
          }
          if (pp.pierce <= 0) break;
        }
      }
    }

    // Hit Sky Battery Turret Nodes with Player Projectiles
    if (
      rt.isBossLevel &&
      rt.boss.channelKind === 'sky_battery' &&
      (rt.boss.channelTimer || 0) > 0 &&
      rt.boss.channelNodes &&
      pp.pierce > 0
    ) {
      for (const node of rt.boss.channelNodes) {
        if (node.activated) continue;
        const ndx = node.x - pp.x;
        const ndy = node.y - pp.y;
        const nr = pp.radius + node.r;
        if (ndx * ndx + ndy * ndy < nr * nr) {
          node.activated = true;
          pp.pierce--;
          soundEngine.playBossDamaged();
          rt.energyWaves.push({ x: node.x, y: node.y, radius: 10, maxRadius: 90, alpha: 0.9, speed: 340, color: '#34d399' });
          addFloatingText(rt, node.x, node.y - 20, 'TURRET DOWN!', '#34d399', 1.05);
          rt.boss.channelHits = Math.min(rt.boss.channelHitsNeeded || 4, (rt.boss.channelHits || 0) + 1);
          if ((rt.boss.channelHits || 0) >= (rt.boss.channelHitsNeeded || 4)) {
            rt.boss.channelKind = null;
            rt.boss.channelTimer = 0;
            rt.boss.channelLabel = '';
            rt.boss.channelNodes = [];
            triggerBossExposedWindow(rt, 'SKY BATTERIES SHATTERED — 2X STAGGER!');
          }
          break;
        }
      }
    }

    // Hit Active or Weakened Boss directly with Player Projectiles
    if (
      rt.isBossLevel &&
      rt.boss.health > 0 &&
      rt.boss.state !== 'comic_intro' &&
      rt.boss.state !== 'phase_transition' &&
      rt.boss.state !== 'dead' &&
      pp.pierce > 0
    ) {
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y + rt.boss.size / 2;
      const bdx = bcx - pp.x;
      const bdy = bcy - pp.y;
      const br = rt.boss.size * 0.5 + pp.radius;
      if (bdx * bdx + bdy * bdy < br * br) {
        const owner = rt.players.find((pl) => pl.id === pp.ownerId) || rt.players[0];
        const isBowShot = pp.kind === 'ranger_arrow' || pp.kind === 'sniper_arrow';
        const isBowCh = rt.boss.channelKind === 'bow_weakpoint' || rt.boss.channelKind === 'sky_battery';
        const allowBurstBypass = pp.kind === 'ranger_arrow' || (isBowCh && isBowShot);
        if ((rt.bossProjBurstCooldowns[pp.ownerId] || 0) <= 0 || allowBurstBypass) {
          const bossProjDmg = resolveWeaponDamageInt(
            owner,
            (pp.bossDamage || 1) * (pp.skillDamageMult || 1),
            owner.weapon !== 'none'
          );
          handleBossHit(
            rt,
            owner,
            false,
            Math.max(0, bossProjDmg - 1),
            isBowShot,
            pp.kind === 'shadow_kunai'
          );
          if (isBowShot && pp.effectId?.startsWith('zodiac_')) {
            pushZodiacStamp(
              rt,
              pp.x,
              pp.y,
              pp.kind === 'sniper_arrow' ? 44 : 26,
              pp.color,
              0.45,
              pp.effectId,
              pp.kind === 'sniper_arrow' ? 28 * 28 : 48 * 48
            );
          }
          registerBossInterrupt(
            rt,
            owner,
            pp.kind === 'shadow_kunai' || pp.kind === 'sniper_arrow' || pp.kind === 'cataclysm' ? 2 : 1
          );
          if (pp.kind !== 'ranger_arrow') {
            rt.bossProjBurstCooldowns[pp.ownerId] =
              isBowCh && isBowShot ? 0.16 : pp.kind === 'shadow_kunai' ? 0.18 : 0.35;
          }
        }
        pp.pierce = 0;
      }
    }

    if (pp.pierce <= 0) {
      swapRemove(rt.playerProjectiles, pi);
    }
  }

  // Telegraph Lines (Railgun, Katana Cuts, Void Rifts)
  for (let ti = rt.telegraphLines.length - 1; ti >= 0; ti--) {
    const tl = rt.telegraphLines[ti];
    tl.timer -= dt;
    if (tl.timer <= 0 && !tl.triggered) {
      tl.triggered = true;
      soundEngine.playBossAttackExecuteSfx(rt.boss.attackPattern || tl.kind);
      rt.screenShake = Math.max(rt.screenShake, 8);

      if (tl.kind === 'railgun') {
        const ang = Math.atan2(tl.y2 - tl.y1, tl.x2 - tl.x1);
        for (let s = 0; s < 5; s++) {
          const sp = 11.5 + s * 1.4;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: tl.x1,
            y: tl.y1,
            dx: Math.cos(ang) * sp,
            dy: Math.sin(ang) * sp,
            size: 16,
            speed: 1,
            color: '#ef4444',
            damage: 26,
            shape: 'lance',
          });
        }
        // Instant beam hit check (Heavy Signature Telegraph Attack: 36 DMG; Tank Frontal Shield blocks!)
        rt.players.forEach((p) => {
          if (p.state === 'alive' && pointToSegmentDist(p.x + p.size / 2, p.y + p.size / 2, tl.x1, tl.y1, tl.x2, tl.y2) < p.size * 0.45) {
            if (isBehindTankShield(rt, p, tl.x1, tl.y1)) {
              soundEngine.playParry();
              addFloatingText(rt, p.x + p.size / 2, p.y - 16, 'AEGIS BLOCK!', '#38bdf8', 1.15);
            } else {
              damagePlayer(rt, p, 36);
            }
          }
        });
      } else if (tl.kind === 'void_rift' || tl.kind === 'katana') {
        const steps = 8;
        const ang = Math.atan2(tl.y2 - tl.y1, tl.x2 - tl.x1);
        const perp = ang + Math.PI / 2;
        const splitShape = tl.kind === 'void_rift' ? 'shard' : 'ember';
        for (let s = 1; s < steps; s++) {
          const frac = s / steps;
          const sx = tl.x1 + (tl.x2 - tl.x1) * frac;
          const sy = tl.y1 + (tl.y2 - tl.y1) * frac;
          if (sx < 0 || sx > rt.arenaWidth || sy < 0 || sy > rt.arenaHeight) continue;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: sx,
            y: sy,
            dx: Math.cos(perp) * 4.6,
            dy: Math.sin(perp) * 4.6,
            size: 15,
            speed: 1,
            color: tl.color,
            damage: 22,
            shape: splitShape,
          });
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: sx,
            y: sy,
            dx: -Math.cos(perp) * 4.6,
            dy: -Math.sin(perp) * 4.6,
            size: 15,
            speed: 1,
            color: tl.color,
            damage: 22,
            shape: splitShape,
          });
        }
      }
    }
    if (tl.timer <= -0.18) {
      rt.telegraphLines.splice(ti, 1);
    }
  }

  // Tank 4s Frontal Greatshield actively purifies enemy ground hazard zones on contact
  if (rt.oniCursedZones.length > 0) {
    let anyFrontShield = false;
    for (let pi = 0; pi < rt.players.length; pi++) {
      const pl = rt.players[pi];
      if (pl.state === 'alive' && pl.frontShieldTimer > 0) {
        anyFrontShield = true;
        break;
      }
    }
    if (anyFrontShield) {
      for (let zi = rt.oniCursedZones.length - 1; zi >= 0; zi--) {
        const z = rt.oniCursedZones[zi];
        let intercepted = false;
        for (let pi = 0; pi < rt.players.length; pi++) {
          const t = rt.players[pi];
          if (t.state === 'alive' && t.frontShieldTimer > 0 && doesFrontShieldInterceptPoint(t, z.x, z.y, z.radius * 0.6)) {
            intercepted = true;
            break;
          }
        }
        if (intercepted) {
          z.radius -= 115 * dt;
          if (z.radius < 22) {
            rt.score += 65;
            rt.oniCursedZones.splice(zi, 1);
          }
        }
      }
    }
  }

  // Boss logic (skipped in Tutorial Step 6 so Training Sentinel uses its beginner-friendly cycle)
  if (rt.isBossLevel) {
    if (!rt.isTutorial) {
      if (rt.bossType === 'mecha') updateMechaBoss(rt, dt);
      else if (rt.bossType === 'void') updateVoidBoss(rt, dt);
      else if (rt.bossType === 'eclipse') updateEclipseBoss(rt, dt);
      else if (rt.bossType === 'invader') updateInvaderBoss(rt, dt);
      else updateOniBoss(rt, dt);

      updateBossCounterChannel(rt, dt);
    }

    const b = rt.boss;
    // Always Attackable Bosses: armed players can strike the boss in any active phase (2x DMG during weakened)
    if (
      b.health > 0 &&
      b.state !== 'comic_intro' &&
      b.state !== 'phase_transition' &&
      b.state !== 'dead'
    ) {
      for (let pi = 0; pi < rt.players.length; pi++) {
        const player = rt.players[pi];
        if (
          player.state === 'alive' &&
          player.hasKnife &&
          rt.bossHitCooldowns[player.id] <= 0
        ) {
          const reach =
            player.dashImmune &&
            (hasBoon(rt, 'twin_spark') ||
              (!usesWeaponSystem(rt) && player.heroClass === 'ronin') ||
              (usesWeaponSystem(rt) && player.weapon === 'warrior_greatsword'))
              ? 18
              : 0;
          if (
            player.x - reach < b.x + b.size &&
            player.x + player.size + reach > b.x &&
            player.y - reach < b.y + b.size &&
            player.y + player.size + reach > b.y
          ) {
            const outcome = handleBossHit(rt, player, true);
            if (outcome !== 'hit') break;
          }
        }
      }
    }
  }

  // Medkit & Relic Spawns (only during active combat; suppressed in cleared rooms, shops, vaults & tutorial)
  if (shouldAllowArenaCombatSpawns(rt)) {
    rt.medkitSpawnTimer -= dt;
    if (rt.medkitSpawnTimer <= 0) {
      spawnMedkit(rt);
      rt.medkitSpawnTimer = 20 + Math.random() * 18;
    }
    rt.relicSpawnTimer -= dt;
    if (rt.relicSpawnTimer <= 0) {
      spawnRelic(rt);
      rt.relicSpawnTimer = 14 + Math.random() * 10;
    }
  }

  // Medkit pickups (+35 HP Estus Restore)
  for (let mi = rt.medkits.length - 1; mi >= 0; mi--) {
    const m = rt.medkits[mi];
    const mcx = m.x + m.size * 0.5;
    const mcy = m.y + m.size * 0.5;
    for (let pi = 0; pi < rt.players.length; pi++) {
      const p = rt.players[pi];
      if (p.state !== 'alive') continue;
      const dx = p.x + p.size * 0.5 - mcx;
      const dy = p.y + p.size * 0.5 - mcy;
      const pickR = p.size * 0.75 + m.size * 0.5;
      if (dx * dx + dy * dy < pickR * pickR) {
        const prevHp = p.hp;
        if (isNightmarePlus(rt) && !rt.isTutorial) {
          rt.medkitInventoryCount++;
          p.hp = Math.min(p.maxHp, p.hp + 25);
          addFloatingText(rt, m.x + 12, m.y, '+25 HP & +1 KIT', '#34d399', 1.0);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 35);
          addFloatingText(rt, p.x + p.size / 2, p.y - 10, '+35 HP ESTUS', '#34d399', 1.1);
        }
        ensurePlayerStats(p).healingDone += Math.max(0, Math.round(p.hp - prevHp));
        soundEngine.playMedkit();
        rt.medkits.splice(mi, 1);
        break;
      }
    }
  }

  // Relic pickups
  for (let ri = rt.relics.length - 1; ri >= 0; ri--) {
    const r = rt.relics[ri];
    r.lifetime -= dt;
    if (r.lifetime <= 0) {
      rt.relics.splice(ri, 1);
      continue;
    }
    const rcx = r.x + r.size * 0.5;
    const rcy = r.y + r.size * 0.5;
    for (let pi = 0; pi < rt.players.length; pi++) {
      const p = rt.players[pi];
      if (p.state !== 'alive') continue;
      const dx = p.x + p.size * 0.5 - rcx;
      const dy = p.y + p.size * 0.5 - rcy;
      const pickR = p.size * 0.75 + r.size * 0.5;
      if (dx * dx + dy * dy < pickR * pickR) {
        soundEngine.playPowerup();
        rt.score += Math.round(160 * rt.diffSettings.scoreMultiplier);
        if (r.type === 'overdrive') {
          p.overdriveTimer = 7.0;
          addFloatingText(rt, p.x + p.size / 2, p.y - 12, 'OVERDRIVE!', '#fbbf24', 1.15);
        } else if (r.type === 'shield') {
          p.hasShield = true;
          addFloatingText(rt, p.x + p.size / 2, p.y - 12, 'AEGIS SHIELD!', '#38bdf8', 1.15);
        } else if (r.type === 'magnet') {
          p.magnetTimer = 10.0;
          addFloatingText(rt, p.x + p.size / 2, p.y - 12, 'BLADE MAGNET!', '#c084fc', 1.15);
        } else if (r.type === 'nova') {
          let cleared = 0;
          for (let bpi = rt.bossProjectiles.length - 1; bpi >= 0; bpi--) {
            if (rt.bossProjectiles[bpi]?.type !== 'phantom_clone') {
              swapRemove(rt.bossProjectiles, bpi);
              cleared++;
            }
          }
          rt.energyWaves.push({ x: p.x + p.size / 2, y: p.y + p.size / 2, radius: 10, maxRadius: 480, alpha: 0.95, speed: 520, color: '#22d3ee' });
          rt.screenShake = Math.max(rt.screenShake, 12);
          addFloatingText(rt, p.x + p.size / 2, p.y - 14, cleared > 0 ? `NOVA! ${cleared} CLEARED` : 'NOVA PULSE!', '#22d3ee', 1.2);
        }
        rt.relics.splice(ri, 1);
        break;
      }
    }
  }

  // Combo timers
  for (let pid = 1; pid <= 5; pid++) {
    const c = rt.playerCombos[pid];
    if (c && c.timer > 0) {
      c.timer -= dt;
      if (c.timer <= 0) {
        c.count = 0;
        c.timer = 0;
      }
    }
  }

  // Safe zones (explicitly clear invulnerable & auto-expire after 3.5s in Online Campaign so Bug #1 never recurs)
  for (let pi = 0; pi < rt.players.length; pi++) {
    const p = rt.players[pi];
    if (p.state === 'spectator') continue;
    const sz = p.id === 1 ? rt.p1SafeZone : rt.p2SafeZone;
    const outOfBox = p.x > sz.x + sz.width || p.y > sz.y + sz.height || p.x + p.size < sz.x || p.y + p.size < sz.y;
    const expiredCampaignPad = rt.isOnlineCampaign && rt.stageElapsed > 3.5;
    if (!p.safeZoneClosed && (outOfBox || expiredCampaignPad)) {
      p.inSafeZone = false;
      p.safeZoneClosed = true;
      p.invulnerable = false;
    }
  }

  // Co-op revive (deterministic invulnFrames instead of setTimeout; nerfed Holy Staff passive revive bonus)
  const alivePlayers: Player[] = [];
  let hasDownPlayer = false;
  for (let pi = 0; pi < rt.players.length; pi++) {
    const pl = rt.players[pi];
    if (pl.state === 'alive') alivePlayers.push(pl);
    else if (pl.state === 'down') hasDownPlayer = true;
  }
  if (rt.numPlayers >= 2 && alivePlayers.length > 0 && hasDownPlayer) {
    for (let di = 0; di < rt.players.length; di++) {
      const downP = rt.players[di];
      if (downP.state !== 'down') continue;
      let reviving = false;
      const dcx = downP.x + downP.size * 0.5;
      const dcy = downP.y + downP.size * 0.5;
      const canRevive = !isNightmarePlus(rt) || rt.medkitInventoryCount > 0;
      if (canRevive) {
        for (let ai = 0; ai < alivePlayers.length; ai++) {
          const aliveP = alivePlayers[ai];
          const dx = aliveP.x + aliveP.size * 0.5 - dcx;
          const dy = aliveP.y + aliveP.size * 0.5 - dcy;
          const revR = aliveP.size * 1.25;
          if (dx * dx + dy * dy < revR * revR) {
            reviving = true;
            const reviveMult = aliveP.weapon === 'holy_staff' ? 1.25 : 1.0;
            downP.reviveProgress += dt * reviveMult;
            if (downP.reviveProgress >= REVIVE_TIME) {
              if (isNightmarePlus(rt)) rt.medkitInventoryCount = Math.max(0, rt.medkitInventoryCount - 1);
              downP.state = 'alive';
              downP.invulnerable = false;
              downP.invulnFrames = 2.0;
              downP.reviveProgress = 0;
              downP.hp = Math.min(downP.maxHp, 50);
              ensurePlayerStats(aliveP).revives += 1;
              soundEngine.playRevive();
              addFloatingText(rt, dcx, downP.y - 12, 'REVIVED!', '#34d399', 1.2);
            }
          }
        }
      }
      if (!reviving) downP.reviveProgress = Math.max(0, downP.reviveProgress - dt * 0.5);
    }
  }

  // Boss Projectiles + Graze mechanic
  const hasActiveFrontShield = rt.players.some((pl) => pl.state === 'alive' && pl.frontShieldTimer > 0);
  for (let i = rt.bossProjectiles.length - 1; i >= 0; i--) {
    const proj = rt.bossProjectiles[i];
    if (!proj) continue;

    if (proj.type === 'boomerang') {
      proj.age = (proj.age || 0) + dt;
      if (proj.age > (proj.turnTime || 0.7) && !proj.returned) {
        const cx2 = rt.boss.x + rt.boss.size / 2;
        const cy2 = rt.boss.y + rt.boss.size / 2;
        const tbx = cx2 - proj.x;
        const tby = cy2 - proj.y;
        const td = Math.hypot(tbx, tby) || 1;
        const bsp = Math.hypot(proj.dx, proj.dy);
        proj.dx = (tbx / td) * bsp * 1.15;
        proj.dy = (tby / td) * bsp * 1.15;
        proj.returned = true;
      }
    } else if (proj.type === 'mine') {
      proj.timer = (proj.timer || 0) + dt;
      proj.lifetime = (proj.lifetime || 5) - dt;
      if (proj.lifetime <= 0) {
        swapRemove(rt.bossProjectiles, i);
        continue;
      }
      if (proj.timer > (proj.warningTime || 1.7)) proj.armed = true;
      if (proj.armed) {
        let exploded = false;
        const pcx = proj.x + proj.size * 0.5;
        const pcy = proj.y + proj.size * 0.5;
        for (let pi = 0; pi < rt.players.length; pi++) {
          const player = rt.players[pi];
          if (player.state !== 'alive') continue;
          const dx = player.x + player.size * 0.5 - pcx;
          const dy = player.y + player.size * 0.5 - pcy;
          if (dx * dx + dy * dy < 58 * 58) {
            const shrapnelCount = rt.difficulty === 'cataclysm' ? 16 : rt.difficulty === 'hard' ? 10 : 8;
            for (let j = 0; j < shrapnelCount; j++) {
              const ba = (j / shrapnelCount) * Math.PI * 2;
              pushBossProj(rt, { uid: rt.nextUid++, x: proj.x, y: proj.y, dx: Math.cos(ba) * 4.6, dy: Math.sin(ba) * 4.6, size: 14, speed: 1, color: '#f97316', damage: 22, shape: 'ember' });
            }
            soundEngine.playBossShoot();
            exploded = true;
            break;
          }
        }
        if (exploded) {
          swapRemove(rt.bossProjectiles, i);
          continue;
        }
      }
    } else if (proj.type === 'homing') {
      const tp = getRandomAlivePlayer(rt);
      const dx2 = tp.x + tp.size / 2 - proj.x;
      const dy2 = tp.y + tp.size / 2 - proj.y;
      const d2 = Math.hypot(dx2, dy2) || 1;
      const hs = proj.homingStr || 0.08;
      proj.dx += (dx2 / d2) * hs;
      proj.dy += (dy2 / d2) * hs;
      const sp2 = Math.hypot(proj.dx, proj.dy);
      if (sp2 > 5.6) {
        proj.dx = (proj.dx / sp2) * 5.6;
        proj.dy = (proj.dy / sp2) * 5.6;
      }
    } else if (proj.type === 'phantom_clone') {
      proj.lifetime = (proj.lifetime || 0) - dt;
      if (proj.lifetime <= 0) {
        swapRemove(rt.bossProjectiles, i);
        continue;
      }
      if (!proj.canDamage) {
        proj.spawnInvulnerability = (proj.spawnInvulnerability || 0.6) - dt;
        if (proj.spawnInvulnerability <= 0) proj.canDamage = true;
      }
      proj.shootTimer = (proj.shootTimer || 0) - dt;
      if (proj.shootTimer <= 0) {
        proj.shootTimer = proj.shootInterval || 0.55;
        const tp2 = getRandomAlivePlayer(rt);
        const dx3 = tp2.x + tp2.size / 2 - (proj.x + proj.size / 2);
        const dy3 = tp2.y + tp2.size / 2 - (proj.y + proj.size / 2);
        const d4 = Math.hypot(dx3, dy3) || 1;
        pushBossProj(rt, { uid: rt.nextUid++, x: proj.x + proj.size / 2, y: proj.y + proj.size / 2, dx: (dx3 / d4) * 6.2, dy: (dy3 / d4) * 6.2, size: 14, speed: 1, color: rt.boss.phase === 2 ? '#f43f5e' : '#c084fc', damage: 15, shape: 'shard' });
        soundEngine.playBossShoot();
      }
      continue;
    }

    if (proj.type !== 'mine') {
      const bulletTimeScale = rt.cheats.chronoSlowBullets ? 0.25 : 1;
      proj.x += proj.dx * proj.speed * bulletTimeScale * (dt * 60);
      proj.y += proj.dy * proj.speed * bulletTimeScale * (dt * 60);
    }

    if (proj.x < -proj.size * 2 || proj.x > rt.arenaWidth + proj.size * 2 || proj.y < -proj.size * 2 || proj.y > rt.arenaHeight + proj.size * 2) {
      swapRemove(rt.bossProjectiles, i);
      continue;
    }

    // Active Sanctuary Tether Beam between nearby Co-op teammates physically vaporizes incoming projectiles!
    if (rt.eclipseSanctuaryActive && alivePlayers.length >= 2) {
      let vaporized = false;
      for (let a = 0; a < alivePlayers.length && !vaporized; a++) {
        for (let bIdx = a + 1; bIdx < alivePlayers.length; bIdx++) {
          const pa = alivePlayers[a];
          const pb = alivePlayers[bIdx];
          const abx = pa.x - pb.x;
          const aby = pa.y - pb.y;
          if (abx * abx + aby * aby > 225 * 225) continue;
          const beamDist = pointToSegmentDist(
            proj.x + proj.size / 2,
            proj.y + proj.size / 2,
            pa.x + pa.size / 2,
            pa.y + pa.size / 2,
            pb.x + pb.size / 2,
            pb.y + pb.size / 2
          );
          if (beamDist < proj.size * 0.65 + 14) {
            vaporized = true;
            break;
          }
        }
      }
      if (vaporized) {
        rt.score += 35;
        addParticle(rt, {
          x: proj.x + proj.size / 2,
          y: proj.y + proj.size / 2,
          dx: (Math.random() - 0.5) * 120,
          dy: (Math.random() - 0.5) * 120,
          alpha: 1,
          size: 4,
          color: '#34d399',
        });
        swapRemove(rt.bossProjectiles, i);
        continue;
      }
    }

    // Tank 4s Frontal Greatshield deletes & purifies incoming enemy projectiles
    if (hasActiveFrontShield) {
      const px = proj.x + proj.size / 2;
      const py = proj.y + proj.size / 2;
      let blocker: Player | null = null;
      for (let bi = 0; bi < rt.players.length; bi++) {
        const pl = rt.players[bi];
        if (pl.frontShieldTimer > 0 && doesFrontShieldInterceptPoint(pl, px, py, proj.size * 0.45)) {
          blocker = pl;
          break;
        }
      }
      if (blocker) {
        rt.score += 25;
        addParticle(rt, {
          x: px,
          y: py,
          dx: (Math.random() - 0.5) * 140,
          dy: (Math.random() - 0.5) * 140,
          alpha: 1,
          size: 4.5,
          color: '#7dd3fc',
        });
        let hasRecentPurifyText = false;
        for (let fi = 0; fi < rt.floatingTexts.length; fi++) {
          const ft = rt.floatingTexts[fi];
          if (ft.text === 'PURIFIED!' && ft.lifetime > 0.65) {
            hasRecentPurifyText = true;
            break;
          }
        }
        if (!hasRecentPurifyText) {
          addFloatingText(rt, blocker.x + blocker.size / 2, blocker.y - 16, 'PURIFIED!', '#38bdf8', 0.95);
        }
        swapRemove(rt.bossProjectiles, i);
        continue;
      }
    }

    for (let pi = 0; pi < rt.players.length; pi++) {
      const player = rt.players[pi];
      if (player.state !== 'alive') continue;
      const isHittable =
        !player.dashImmune &&
        player.cloakTimer <= 0 &&
        !player.invulnerable &&
        player.postDashInvulnerability <= 0 &&
        player.invulnFrames <= 0;
      const canDmg = proj.canDamage !== false;
      if (
        isHittable &&
        canDmg &&
        player.x < proj.x + proj.size &&
        player.x + player.size > proj.x &&
        player.y < proj.y + proj.size &&
        player.y + player.size > proj.y
      ) {
        damagePlayer(rt, player, proj.damage ?? 16);
        swapRemove(rt.bossProjectiles, i);
        break;
      }
    }
  }

  // Enemies
  const hasHolyGroundZone = rt.skillZones.some((z) => z.kind === 'holy_ground');
  for (let i = rt.enemies.length - 1; i >= 0; i--) {
    const e = rt.enemies[i];
    if (!e) continue;
    if (e.hitFlashTimer && e.hitFlashTimer > 0) {
      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    }
    const isStunned = Boolean(e.stunTimer && e.stunTimer > 0);
    if (isStunned) {
      e.stunTimer = Math.max(0, (e.stunTimer || 0) - dt);
    } else {
      e.rotation += dt * 4.5;

      let zoneSlow = 1;
      if (hasHolyGroundZone) {
        const ecx = e.x + e.size * 0.5;
        const ecy = e.y + e.size * 0.5;
        for (let zi = 0; zi < rt.skillZones.length; zi++) {
          const z = rt.skillZones[zi];
          if (z.kind !== 'holy_ground') continue;
          const zdx = ecx - z.x;
          const zdy = ecy - z.y;
          if (zdx * zdx + zdy * zdy <= z.radius * z.radius) {
            zoneSlow = 0.45;
            break;
          }
        }
      }

      if (e.type === 'charger') {
        e.chargeTimer = (e.chargeTimer || 0) - dt;
        if (e.chargeState === 'roam') {
          e.x += e.dx * e.speed * (dt * 60) * zoneSlow;
          e.y += e.dy * e.speed * (dt * 60) * zoneSlow;
          if (e.chargeTimer <= 0) {
            e.chargeState = 'telegraph';
            e.chargeTimer = 0.65;
            const tp = getRandomAlivePlayer(rt);
            e.chargeTargetX = tp.x + tp.size / 2;
            e.chargeTargetY = tp.y + tp.size / 2;
          }
        } else if (e.chargeState === 'telegraph') {
          if (e.chargeTimer <= 0) {
            e.chargeState = 'lunge';
            e.chargeTimer = 0.55;
            const dx = (e.chargeTargetX || rt.arenaWidth / 2) - (e.x + e.size / 2);
            const dy = (e.chargeTargetY || rt.arenaHeight / 2) - (e.y + e.size / 2);
            const d = Math.hypot(dx, dy) || 1;
            e.dx = dx / d;
            e.dy = dy / d;
          }
        } else if (e.chargeState === 'lunge') {
          e.x += e.dx * e.speed * 3.4 * (dt * 60) * zoneSlow;
          e.y += e.dy * e.speed * 3.4 * (dt * 60) * zoneSlow;
          if (e.chargeTimer <= 0) {
            e.chargeState = 'roam';
            e.chargeTimer = 1.6 + Math.random() * 1.4;
          }
        }
      } else if (e.type === 'void_stalker') {
        e.x += e.dx * e.speed * (dt * 60) * zoneSlow;
        e.y += e.dy * e.speed * (dt * 60) * zoneSlow;
        e.blinkTimer = (e.blinkTimer || 2) - dt;
        e.alpha = e.blinkTimer < 0.4 ? 0.35 : 1.0;
        if (e.blinkTimer <= 0) {
          e.blinkTimer = 2.4 + Math.random() * 1.6;
          const tp = getRandomAlivePlayer(rt);
          const angle = Math.random() * Math.PI * 2;
          e.x = Math.max(20, Math.min(rt.arenaWidth - e.size - 20, tp.x + Math.cos(angle) * 140));
          e.y = Math.max(20, Math.min(rt.arenaHeight - e.size - 20, tp.y + Math.sin(angle) * 140));
        }
      } else if (e.type === 'oni_acolyte') {
        e.x += e.dx * e.speed * (dt * 60) * zoneSlow;
        e.y += e.dy * e.speed * (dt * 60) * zoneSlow;
        e.shootTimer = (e.shootTimer || 2) - dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = 2.6 + Math.random() * 1.2;
          const tp = getRandomAlivePlayer(rt);
          const dx = tp.x + tp.size / 2 - (e.x + e.size / 2);
          const dy = tp.y + tp.size / 2 - (e.y + e.size / 2);
          const d = Math.hypot(dx, dy) || 1;
          pushBossProj(rt, { uid: rt.nextUid++, x: e.x + e.size / 2, y: e.y + e.size / 2, dx: (dx / d) * 3.8, dy: (dy / d) * 3.8, size: 13, speed: 1, color: '#f97316', damage: 15, shape: 'ember' });
          soundEngine.playBossShoot();
        }
      } else {
        e.x += e.dx * e.speed * (dt * 60) * zoneSlow;
        e.y += e.dy * e.speed * (dt * 60) * zoneSlow;
        if (e.bladeOnly && rt.bossType === 'invader') {
          e.shootTimer = (e.shootTimer ?? 2.4) - dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = (rt.boss.phase === 2 ? 2.4 : 3.4) + Math.random() * 1.1;
            const tp = getRandomAlivePlayer(rt);
            const dx = tp.x + tp.size / 2 - (e.x + e.size / 2);
            const dy = tp.y + tp.size / 2 - (e.y + e.size / 2);
            const d = Math.hypot(dx, dy) || 1;
            pushBossProj(rt, {
              uid: rt.nextUid++,
              x: e.x + e.size / 2,
              y: e.y + e.size / 2,
              dx: (dx / d) * 3.5,
              dy: (dy / d) * 3.5,
              size: 11,
              speed: 1,
              color: '#f43f5e',
              damage: 12,
              shape: 'ember',
            });
          }
        }
      }

      if (e.x <= 0) { e.x = 0; e.dx = Math.abs(e.dx); }
      if (e.x + e.size >= rt.arenaWidth) { e.x = rt.arenaWidth - e.size; e.dx = -Math.abs(e.dx); }
      if (e.y <= 0) { e.y = 0; e.dy = Math.abs(e.dy); }
      if (e.y + e.size >= rt.arenaHeight) { e.y = rt.arenaHeight - e.size; e.dy = -Math.abs(e.dy); }
    }

    for (const player of rt.players) {
      if (player.state !== 'alive') continue;
      const bladeReach =
        player.hasKnife && player.dashImmune
          ? (hasBoon(rt, 'twin_spark') ? 22 : 12) +
            ((!usesWeaponSystem(rt) && player.heroClass === 'ronin') ||
            (usesWeaponSystem(rt) && player.weapon === 'warrior_greatsword')
              ? 14
              : 0)
          : 0;
      const overlaps =
        player.x - bladeReach < e.x + e.size &&
        player.x + player.size + bladeReach > e.x &&
        player.y - bladeReach < e.y + e.size &&
        player.y + player.size + bladeReach > e.y;

      if (overlaps) {
        if (player.hasKnife) {
          const isAssassinBlade =
            player.weapon === 'assassin_blades' || (!usesWeaponSystem(rt) && player.heroClass === 'phantom');
          const isBladeCrit = player.critBuffTimer > 0 && isAssassinBlade;
          const rawStrikeDmg =
            (isAssassinBlade ? 1 : 2) +
            (player.empoweredStrike ? (isAssassinBlade ? 1 : 2) : 0) +
            (hasBoon(rt, 'berserker_blade') ? 1 : 0) +
            (player.weapon === 'warrior_greatsword' || (!usesWeaponSystem(rt) && player.heroClass === 'ronin') ? 1 : 0);
          const baseStrikeDmg =
            player.weapon !== 'none'
              ? resolveWeaponDamageInt(player, rawStrikeDmg * WEAPON_DAMAGE_BUFF_MULT, true)
              : rawStrikeDmg;
          // Held Blade strikes cleanly 1-tap normal & bladeOnly dungeon enemies
          const strikeDmg = !e.isElite || e.bladeOnly
            ? Math.max(baseStrikeDmg, e.hp || 1)
            : isAssassinBlade
            ? Math.max(baseStrikeDmg, Math.ceil((e.maxHp || 6) * (player.empoweredStrike ? 0.6 : 0.38)))
            : player.empoweredStrike
            ? Math.max(baseStrikeDmg, e.hp || 1)
            : Math.max(baseStrikeDmg * 2, Math.ceil((e.maxHp || 6) * 0.6));
          if (player.empoweredStrike) player.empoweredStrike = false;
          if (!rt.cheats.alwaysArmed) {
            player.hasKnife = false;
            player.assassinUltBladeGranted = false;
            repositionKnifeForPlayer(rt, player);
          }
          player.postDashInvulnerability = Math.max(player.postDashInvulnerability, 0.28);
          player.attackAnimTimer = 0.26;
          rt.screenShake = Math.max(rt.screenShake, 8);
          if (
            rt.hitstopCooldown <= 0 &&
            rt.bossProjectiles.length <= 55 &&
            rt.enemies.length <= 16 &&
            rt.numPlayers <= 2
          ) {
            rt.freezeTime = 0.04;
            rt.hitstopCooldown = 0.4;
          }
          const hitX = e.x + e.size / 2;
          const hitY = e.y + e.size / 2;
          const cleaveTargets: Enemy[] = [];
          for (let oi = 0; oi < rt.enemies.length; oi++) {
            const other = rt.enemies[oi];
            if (!other || other === e) continue;
            const odx = other.x + other.size * 0.5 - hitX;
            const ody = other.y + other.size * 0.5 - hitY;
            if (odx * odx + ody * ody <= 58 * 58) cleaveTargets.push(other);
          }
          damageEnemy(rt, i, player.id, strikeDmg, player.facingAngle, player.color, isBladeCrit, true);
          addSlashArc(rt, hitX, hitY, player.facingAngle, player.color, 58, player.skillEffectId);
          // Blade Orb Cleave AoE Splash to nearby dungeon enemies within 58px
          for (const target of cleaveTargets) {
            const tIdx = rt.enemies.indexOf(target);
            if (tIdx === -1) continue;
            const cleaveDmg =
              player.weapon !== 'none' ? resolveWeaponDamageInt(player, WEAPON_DAMAGE_BUFF_MULT, true) : 1;
            const killedCleave = damageEnemy(rt, tIdx, player.id, cleaveDmg, player.facingAngle, player.color, false, true);
            if (killedCleave && tIdx < i) {
              i--;
            }
          }
          i = Math.min(i, rt.enemies.length);
          break;
        } else if (
          !isStunned &&
          !player.inSafeZone &&
          !player.invulnerable &&
          !player.dashImmune &&
          player.cloakTimer <= 0 &&
          player.postDashInvulnerability <= 0 &&
          player.invulnFrames <= 0
        ) {
          if (rt.isTutorial && rt.tutorialStep === 3) {
            player.invulnFrames = 0.6;
            const pushAng = Math.atan2(player.y - e.y, player.x - e.x);
            player.x = Math.max(24, Math.min(rt.arenaWidth - player.size - 24, player.x + Math.cos(pushAng) * 28));
            player.y = Math.max(40, Math.min(rt.arenaHeight - player.size - 24, player.y + Math.sin(pushAng) * 28));
            soundEngine.playArmorClang();
            addFloatingText(rt, player.x + player.size / 2, player.y - 18, 'UNARMED! GRAB BLADE ORB FIRST!', '#fbbf24', 1.15);
          } else {
            damagePlayer(rt, player, e.type === 'charger' && e.chargeState === 'lunge' ? 24 : 16);
          }
        }
      }
    }
  }

  // Knives pickup + magnet + hidden 6.5s lucky-spawn expiration
  for (let pi = 0; pi < rt.players.length; pi++) {
    const player = rt.players[pi];
    if (player.state !== 'alive') continue;
    for (let ki = 0; ki < rt.knives.length; ki++) {
      const knife = rt.knives[ki];
      if (knife.owner !== player.id) continue;
      knife.bobPhase += dt * 4;

      if (!player.hasKnife && knife.luckyTimer && knife.luckyTimer > 0) {
        knife.luckyTimer -= dt;
        if (knife.luckyTimer <= 0) {
          knife.luckyTimer = 0;
          const pos = getStandardKnifePos(rt, knife.size);
          knife.x = pos.x;
          knife.y = pos.y;
        }
      }

      if (!player.hasKnife) {
        const dx = player.x + player.size * 0.5 - (knife.x + knife.size * 0.5);
        const dy = player.y + player.size * 0.5 - (knife.y + knife.size * 0.5);
        const distSq = dx * dx + dy * dy;
        const hasMagnet = player.magnetTimer > 0 || hasBoon(rt, 'blade_magnet');
        if (hasMagnet || distSq <= 78 * 78) {
          const dist = Math.sqrt(distSq) || 1;
          const pullSpeed = player.magnetTimer > 0 ? 295 : hasBoon(rt, 'blade_magnet') ? 210 : 190;
          knife.x += (dx / dist) * pullSpeed * dt;
          knife.y += (dy / dist) * pullSpeed * dt;
        }
      }

      const pickPad = 6;
      if (
        !player.hasKnife &&
        player.x - pickPad < knife.x + knife.size &&
        player.x + player.size + pickPad > knife.x &&
        player.y - pickPad < knife.y + knife.size &&
        player.y + player.size + pickPad > knife.y
      ) {
        player.hasKnife = true;
        knife.luckyTimer = 0;
        soundEngine.playBladePickup();
        // Holy Staff nerfed passive: +2 HP on Blade pickup (3.5s internal cooldown)
        if (player.weapon === 'holy_staff' && player.bladeHealCd <= 0 && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + 2);
          player.bladeHealCd = 3.5;
          addFloatingText(rt, player.x + player.size / 2, player.y - 10, '+2 HP GRACE', '#fde047', 0.8);
        }
      }
    }
  }

  // Online Campaign Interactive Props: Chests, Weapon Drops, Skill Scrolls, Shop Pedestals & Persistent Connected Gates
  if (rt.isOnlineCampaign) {
    // 1. Weapon Drops (pop-out arc + auto-equip if unarmed; press [E] near drop to swap)
    for (let wi = rt.weaponDrops.length - 1; wi >= 0; wi--) {
      const wd = rt.weaponDrops[wi];
      wd.bob += dt * 3.5;
      if (wd.popTimer && wd.popTimer > 0) {
        wd.popTimer = Math.max(0, wd.popTimer - dt);
      }
      if (wd.swapLockTimer > 0) wd.swapLockTimer = Math.max(0, wd.swapLockTimer - dt);
      if (wd.swapLockTimer <= 0 && (!wd.popTimer || wd.popTimer <= 0.08)) {
        for (let pi = 0; pi < rt.players.length; pi++) {
          const pl = rt.players[pi];
          if (pl.state !== 'alive' || pl.weapon !== 'none') continue;
          const wdx = pl.x + pl.size * 0.5 - wd.x;
          const wdy = pl.y + pl.size * 0.5 - wd.y;
          if (wdx * wdx + wdy * wdy <= 38 * 38) {
            rt.weaponDrops.splice(wi, 1);
            equipWeapon(rt, pl, wd.weaponId);
            break;
          }
        }
      }
    }

    // 1b. Specific Skill Scrolls (pop-out arc + pickup into Minecraft-style Scroll Bag [I])
    for (let si = rt.scrollDrops.length - 1; si >= 0; si--) {
      const sd = rt.scrollDrops[si];
      sd.bob += dt * 4.2;
      if (sd.popTimer && sd.popTimer > 0) {
        sd.popTimer = Math.max(0, sd.popTimer - dt);
      }
      if (sd.lockTimer > 0) sd.lockTimer = Math.max(0, sd.lockTimer - dt);
      if (sd.lockTimer > 0 || (sd.popTimer && sd.popTimer > 0.08)) continue;

      const tw = sd.targetWeapon;
      const slot = sd.skillSlot || 2;
      const wDef = WEAPONS_CATALOG.find((w) => w.id === tw);
      const sk = wDef?.skills[slot - 1];
      let holderNeedsIt = false;
      for (let pi = 0; pi < rt.players.length; pi++) {
        const tm = rt.players[pi];
        if (tm.state === 'alive' && tm.weapon === tw && canAddScrollToBag(tm, tw, slot) && !hasLearnedSlot(tm, tw, slot)) {
          holderNeedsIt = true;
          break;
        }
      }
      let picker: Player | null = null;
      for (let pi = 0; pi < rt.players.length; pi++) {
        const pl = rt.players[pi];
        if (pl.state !== 'alive') continue;
        if (holderNeedsIt && pl.weapon !== tw) continue;
        const sdx = pl.x + pl.size * 0.5 - sd.x;
        const sdy = pl.y + pl.size * 0.5 - sd.y;
        if (sdx * sdx + sdy * sdy > 40 * 40) continue;
        if (!canAddScrollToBag(pl, tw, slot)) continue;
        picker = pl;
        break;
      }
      if (picker && addScrollToBag(rt, picker, tw, slot)) {
        rt.scrollDrops.splice(si, 1);
        soundEngine.playPowerup();
        const scrollColor = wDef?.accent || '#c084fc';
        rt.energyWaves.push({ x: sd.x, y: sd.y, radius: 10, maxRadius: 110, alpha: 0.9, speed: 360, color: scrollColor });
        addFloatingText(
          rt,
          sd.x,
          sd.y - 18,
          `+SCROLL: ${wDef?.shortTag || 'SKILL'} [${sk?.keyLabel || 'Q'}] -> BAG [I]`,
          scrollColor,
          1.2
        );
      }
    }

    // 1c. Dropped Loot Pouches & Recall Relics (from player bag drops)
    for (let li = rt.lootDrops.length - 1; li >= 0; li--) {
      const ld = rt.lootDrops[li];
      ld.bob += dt * 4.0;
      if (ld.lockTimer > 0) {
        ld.lockTimer = Math.max(0, ld.lockTimer - dt);
        continue;
      }
      let picker: Player | null = null;
      for (let pi = 0; pi < rt.players.length; pi++) {
        const pl = rt.players[pi];
        if (pl.state !== 'alive') continue;
        if ((ld.recallRelic || ld.recallShard) && pl.id !== 1) continue;
        const ldx = pl.x + pl.size * 0.5 - ld.x;
        const ldy = pl.y + pl.size * 0.5 - ld.y;
        if (ldx * ldx + ldy * ldy > 40 * 40) continue;
        if (ld.lootItem && !canAddLootToBag(pl, ld.lootItem)) continue;
        picker = pl;
        break;
      }
      if (picker) {
        if (ld.recallShard) {
          const cnt = Math.max(1, ld.shardCount || 1);
          rt.lootDrops.splice(li, 1);
          soundEngine.playPowerup();
          picker.recallShards = (picker.recallShards || 0) + cnt;
          addFloatingText(
            rt,
            ld.x,
            ld.y - 18,
            `+${cnt} RELIC SHARD (${picker.recallShards}/${RECALL_SHARDS_REQUIRED})`,
            '#22d3ee',
            1.15
          );
        } else if (ld.recallRelic) {
          const pickedQ = Math.max(1, Math.min(RECALL_SHARDS_REQUIRED, Math.round(ld.relicQuality ?? RECALL_SHARDS_REQUIRED)));
          rt.lootDrops.splice(li, 1);
          soundEngine.playPowerup();
          const qs = normalizeRelicQualities(picker.recallRelics || 0, picker.recallRelicQualities);
          qs.push(pickedQ);
          picker.recallRelicQualities = qs;
          picker.recallRelics = qs.length;
          const yieldPct = Math.round(computeRecallYieldMultiplier(pickedQ) * 100);
          addFloatingText(
            rt,
            ld.x,
            ld.y - 18,
            pickedQ < RECALL_SHARDS_REQUIRED ? `+1 UNSTABLE RELIC (${yieldPct}%)!` : '+1 RECALL RELIC!',
            pickedQ < RECALL_SHARDS_REQUIRED ? '#f59e0b' : '#22d3ee',
            1.15
          );
        } else if (isLootBlockedByCheats(rt)) {
          rt.lootDrops.splice(li, 1);
          addFloatingText(rt, ld.x, ld.y - 18, 'CHEATS ACTIVE · NO LOOT!', '#f43f5e', 1.05);
        } else if (ld.lootItem && addLootToBag(picker, ld.lootItem)) {
          rt.lootDrops.splice(li, 1);
          soundEngine.playPowerup();
          const qText = (ld.lootItem.quantity || 1) > 1 ? `${ld.lootItem.quantity}x ` : '';
          addFloatingText(
            rt,
            ld.x,
            ld.y - 18,
            `+${qText}${ld.lootItem.name.toUpperCase()} (${ld.lootItem.soulValue}S)`,
            LOOT_RARITY_META[ld.lootItem.rarity].color,
            1.1
          );
        }
      }
    }

    // 2. Chests (button-only [E] / Interact to open and immediately claim coins & inspect loot)
    rt.chests.forEach((ch) => {
      if (ch.opened) {
        ch.openAnim = Math.min(1, ch.openAnim + dt * 2.2);
        if (!ch.lootSpawned) {
          activateChestOpen(rt, ch);
        }
      }
    });

    // 3. Connected Floor Hallways (walk down the stone corridor through the far threshold)
    if (rt.gates.length > 0 && alivePlayers.length > 0) {
      let enteredGate: DungeonGate | null = null;
      rt.gates.forEach((g) => {
        g.playersInside = [];
        let thresholdHits = 0;
        const hb = getGateHallwayBounds(g, rt.arenaWidth, rt.arenaHeight);

        alivePlayers.forEach((pl) => {
          const pcx = pl.x + pl.size / 2;
          const pcy = pl.y + pl.size / 2;
          if (!hb) {
            if (pcx >= g.x - 10 && pcx <= g.x + g.width + 10 && pcy >= g.y - 10 && pcy <= g.y + g.height + 10) {
              g.playersInside.push(pl.id);
              thresholdHits++;
            }
          } else {
            const inCorridor =
              pcx >= hb.corridorX - 6 &&
              pcx <= hb.corridorX + hb.corridorW + 6 &&
              pcy >= hb.corridorY - 6 &&
              pcy <= hb.corridorY + hb.corridorH + 6;
            if (inCorridor) {
              g.playersInside.push(pl.id);
              const atThreshold =
                pcx >= hb.thresholdX - 8 &&
                pcx <= hb.thresholdX + hb.thresholdW + 8 &&
                pcy >= hb.thresholdY - 8 &&
                pcy <= hb.thresholdY + hb.thresholdH + 8;
              if (atThreshold) {
                thresholdHits++;
              }
            }
          }
        });

        const allInHallway = g.playersInside.length === alivePlayers.length;
        const readyToCross =
          alivePlayers.length === 1
            ? thresholdHits >= 1
            : allInHallway && thresholdHits >= 1;

        if (readyToCross) {
          const fillTime = !hb ? 0.65 : alivePlayers.length === 1 ? 0.14 : 0.38;
          g.holdProgress = Math.min(1, g.holdProgress + dt / fillTime);
          if (g.holdProgress >= 1 && !enteredGate) {
            enteredGate = g;
          }
        } else {
          g.holdProgress = Math.max(0, g.holdProgress - dt * 1.6);
        }
      });
      if (enteredGate) {
        soundEngine.playParry();
        enterDungeonGate(rt, enteredGate);
        return;
      }
    }
  }

  // Dungeon Wave Clean-Dodge cadence (reward staying unhit during enemy skirmishes)
  if (!rt.isBossLevel && !rt.isTutorial && rt.enemies.length > 0 && !rt.introPlaying) {
    rt.dungeonCleanDodgeTimer += dt;
    if (rt.dungeonCleanDodgeTimer >= 5.0) {
      rt.dungeonCleanDodgeTimer = 0;
      rt.players.forEach((p) => {
        if (p.state === 'alive' && !p.cleanDodgeFailed) {
          awardCleanDodge(rt, p);
        }
        p.cleanDodgeFailed = false;
      });
    }
  }

  // Tutorial mode uses interactive training drills instead of Game Over / Stage Progression
  if (rt.isTutorial) {
    stepTutorial(rt, dt);
    return;
  }

  // Boss Teamwork Practice Mode: Auto-revive downed players/bots, refill boss HP, and auto-cycle Teamwork Attacks
  if (rt.isTeamworkPractice) {
    rt.players.forEach((pl) => {
      if (pl.state === 'down') {
        pl.reviveProgress += dt;
        if (pl.reviveProgress >= 1.8) {
          pl.state = 'alive';
          pl.hp = pl.maxHp;
          pl.reviveProgress = 0;
          pl.invulnFrames = 1.6;
          soundEngine.playRevive();
          addFloatingText(rt, pl.x + pl.size / 2, pl.y - 14, 'PRACTICE REVIVED!', '#34d399', 1.1);
        }
      }
    });
    if (rt.boss.health < Math.max(10, rt.boss.maxHealth * 0.15)) {
      rt.boss.health = rt.boss.maxHealth;
      rt.boss.phase = 1;
      addFloatingText(rt, rt.boss.x + rt.boss.size / 2, rt.boss.y - 20, 'BOSS HP RESET!', '#38bdf8', 1.15);
    }
    if (rt.boss.state === 'weakened' && rt.boss.stateTimer > 2.4) {
      rt.boss.stateTimer = 2.4;
    }
    if (!rt.boss.channelKind && !rt.introPlaying && rt.boss.state !== 'comic_intro' && rt.boss.state !== 'dead') {
      rt.practiceAttackTimer -= dt;
      if (rt.practiceAttackTimer <= 0) {
        if (rt.boss.state === 'weakened' || rt.boss.state === 'phase_transition') {
          rt.boss.state = 'idle';
          rt.boss.stateTimer = 1.6;
        }
        startBossCounterChannel(rt);
        rt.boss.attacksBeforeVulnerable++;
        rt.practiceAttackTimer = 5.5;
      }
    }
    return;
  }

  // Separate-Dungeon PvP Mode: timer, auto-respawn, offline AI shadow rivals, no party game-over
  if (rt.mode === 'pvp') {
    if (!rt.pvpMatchEnded) {
      rt.pvpTimeRemaining = Math.max(0, (rt.pvpTimeRemaining ?? rt.pvpDuration ?? 180) - dt);
      rt.players.forEach((pl) => {
        if (pl.state === 'down') {
          pl.reviveProgress += dt;
          if (pl.reviveProgress >= 2.2) {
            pl.state = 'alive';
            pl.hp = pl.maxHp;
            pl.reviveProgress = 0;
            pl.invulnFrames = 2.4;
            pl.invulnerable = false;
            pl.sealed = false;
            soundEngine.playRevive();
            addFloatingText(rt, pl.x + pl.size / 2, pl.y - 14, 'RESPAWNED IN PVP!', '#34d399', 1.1);
          }
        }
      });

      const localContender = rt.players.find((pl) => pl.state !== 'spectator') || rt.players[0];
      const localStanding = buildLocalPvpStanding(rt);
      if (rt.pvpAiRivals && rt.pvpAiRivals.length > 0 && rt.pvpState) {
        rt.pvpAiRivals.forEach((rv) => {
          rv.nextTick -= dt;
          if (rv.nextTick <= 0) {
            rv.nextTick = 1.2 + Math.random() * 1.4;
            const pts = 95 + Math.floor(Math.random() * 145) + rv.floorNumber * 20;
            rv.points += pts;
            rv.kills += 1 + (Math.random() < 0.25 ? 1 : 0);
            if (Math.random() < 0.14) {
              rv.chestsOpened += 1;
              rv.points += 180;
            }
            rv.roomDepth = Math.min(10, Math.max(1, Math.floor((rv.kills % 12) + 1)));
            if (rv.kills > rv.floorNumber * 12 && Math.random() < 0.35) {
              rv.floorNumber++;
              rv.bossesSlain++;
              rv.points += 650;
            }
          }
        });
        const standings: PvpPlayerStanding[] = [
          localStanding,
          ...rt.pvpAiRivals.map((r) => ({
            playerId: r.id,
            name: r.name,
            color: r.color,
            heroClass: r.heroClass,
            weapon: r.weapon,
            points: Math.round(r.points),
            kills: r.kills,
            bossesSlain: r.bossesSlain,
            chestsOpened: r.chestsOpened,
            floorNumber: r.floorNumber,
            roomDepth: r.roomDepth,
            deaths: r.deaths,
            hp: 100,
            maxHp: 100,
            alive: true,
            finished: (rt.pvpTimeRemaining || 0) <= 0,
            isBot: true,
          })),
        ].sort((a, b) => b.points - a.points);
        rt.pvpState = {
          ...rt.pvpState,
          timeRemaining: Math.ceil(rt.pvpTimeRemaining || 0),
          localPoints: localStanding.points,
          standings,
        };
        if ((rt.pvpTimeRemaining || 0) <= 0) {
          rt.pvpMatchEnded = true;
          rt.victory = standings[0]?.playerId === localContender.id;
          soundEngine.stopMusic();
          if (rt.victory) soundEngine.playVictory();
          else soundEngine.playLose();
          rt.pendingEvent = { type: 'VICTORY' };
          return;
        }
      } else if (rt.pvpState) {
        const merged = rt.pvpState.standings.some((s) => s.playerId === localStanding.playerId)
          ? rt.pvpState.standings.map((s) => (s.playerId === localStanding.playerId ? localStanding : s))
          : [...rt.pvpState.standings, localStanding];
        rt.pvpState = {
          ...rt.pvpState,
          timeRemaining: Math.ceil(rt.pvpTimeRemaining || 0),
          localPoints: localStanding.points,
          standings: merged.sort((a, b) => b.points - a.points),
        };
      }
    }
  } else if (!rt.gameOver) {
    // Game Over check (Co-op / Solo non-PvP modes)
    let hasNonDownActive = false;
    for (let pi = 0; pi < rt.players.length; pi++) {
      const p = rt.players[pi];
      if (p.state !== 'spectator' && p.state !== 'down') {
        hasNonDownActive = true;
        break;
      }
    }
    if (!hasNonDownActive) {
      rt.gameOver = true;
      soundEngine.stopMusic();
      soundEngine.playLose();
      rt.pendingEvent = { type: 'GAME_OVER' };
      return;
    }
  }

  // Wave & Stage progression
  if (!rt.isBossLevel && rt.enemies.length === 0 && !rt.introPlaying) {
    if (rt.isOnlineCampaign) {
      const room = rt.floorGrid[rt.currentRoomKey];
      if (room && !room.cleared && (room.kind === 'combat' || room.kind === 'start') && rt.gates.length === 0) {
        if (rt.roomWave < rt.roomTotalWaves) {
          rt.roomWave++;
          rt.waveNumber = rt.roomWave;
          spawnWaveEnemies(rt, rt.stage, rt.roomWave);
          showPhaseAnnounce(rt, `WAVE ${rt.roomWave}/${rt.roomTotalWaves} INCOMING!`, '#fb923c', 2.4);
        } else {
          room.cleared = true;
          rt.floorMapRev++;
          rt.bossProjectiles = [];
          const cxDrop = rt.lastKilledPos ? rt.lastKilledPos.x : rt.arenaWidth / 2;
          const cyDrop = rt.lastKilledPos ? rt.lastKilledPos.y : rt.arenaHeight / 2;
          spawnRoomChest(rt, cxDrop, cyDrop);
          if (rt.mode === 'pvp') {
            addPvpPoints(rt, 350, 'ROOM CLEARED +350 PTS!', '#34d399');
          }
          saveCurrentRoomState(rt);
          spawnConnectedGates(rt, room);
          soundEngine.playParry();
          showPhaseAnnounce(rt, 'ROOM CLEARED! OPEN CHEST & CHOOSE A GATE!', '#34d399', 2.8);
        }
      }
    } else if (rt.stage === 'ironDungeon' && rt.waveNumber === 1) {
      rt.waveNumber = 2;
      showPhaseAnnounce(rt, 'WAVE 2 — VANGUARD DEPLOYED', '#38bdf8', 2.0);
      spawnWaveEnemies(rt, 'ironDungeon', 2);
    } else if (rt.stage === 'ironDungeon') {
      setupBossStage(rt, 'mechaBoss');
      rt.introPlaying = true;
      rt.introTimer = 0;
    } else if (rt.stage === 'voidDungeon') {
      setupBossStage(rt, 'voidBoss');
      rt.introPlaying = true;
      rt.introTimer = 0;
    } else if (rt.stage === 'oniDungeon') {
      setupBossStage(rt, 'oniBoss');
      rt.introPlaying = true;
      rt.introTimer = 0;
    }
  }

  // Boss defeated -> Dramatic Multi-Stage Collapse, Chain Detonations & Supernova
  if (rt.isBossLevel && rt.boss.state === 'dead') {
    const b = rt.boss;
    const cx = b.x + b.size / 2;
    const cy = b.y + b.size / 2;
    const bossAccent =
      rt.bossType === 'mecha'
        ? '#38bdf8'
        : rt.bossType === 'void'
        ? '#c084fc'
        : rt.bossType === 'eclipse'
        ? '#fbbf24'
        : rt.bossType === 'invader'
        ? '#f43f5e'
        : '#f97316';

    rt.players.forEach((p) => {
      if (p.state === 'alive') p.invulnerable = true;
      if (p.sealed) {
        p.sealed = false;
        p.sealTimer = 0;
      }
    });

    rt.bossDeadTimer += dt;
    rt.timeScale = rt.bossDeadTimer < 0.55 ? 0.22 : 1;
    b.shakeIntensity = rt.bossDeadTimer < 2.5 ? 10 + rt.bossDeadTimer * 9 : 0;

    // Chain Core Overload Ruptures (0.5s -> 2.4s)
    if (rt.bossDeadTimer >= 0.5 && rt.bossDeadTimer < 2.45) {
      const beat = Math.floor((rt.bossDeadTimer - 0.5) / 0.34) + 1;
      if (beat > rt.bossDeadBeat) {
        rt.bossDeadBeat = beat;
        const ox = cx + (Math.random() - 0.5) * b.size * 0.75;
        const oy = cy + (Math.random() - 0.5) * b.size * 0.75;
        rt.screenShake = Math.max(rt.screenShake, 14);
        rt.energyWaves.push({ x: ox, y: oy, radius: 10, maxRadius: 240, alpha: 0.9, speed: 380, color: beat % 2 === 0 ? '#ffffff' : bossAccent });
        rt.comicSlashes.push({ x: ox - 120, y: oy, angle: Math.random() * Math.PI, length: 240, alpha: 0.95, thickness: 4, timer: 0, lifetime: 0.4 });
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2 + Math.random() * 0.3;
          const sp = 140 + Math.random() * 220;
          addParticle(rt, { x: ox, y: oy, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, alpha: 1, size: 4, color: k % 2 === 0 ? '#fde047' : bossAccent });
        }
      }
    }

    // Final Soul-Shatter Supernova at 2.5s
    if (rt.bossDeadTimer >= 2.5 && rt.bossDeadBeat < 99) {
      rt.bossDeadBeat = 99;
      rt.warningFlash = 0.78;
      rt.screenShake = 34;
      rt.energyWaves.push({ x: cx, y: cy, radius: 22, maxRadius: 860, alpha: 1, speed: 520, color: '#ffffff' });
      rt.energyWaves.push({ x: cx, y: cy, radius: 18, maxRadius: 680, alpha: 0.95, speed: 420, color: '#fde047' });
      rt.energyWaves.push({ x: cx, y: cy, radius: 14, maxRadius: 520, alpha: 0.9, speed: 340, color: bossAccent });
      rt.deathEffects.push({ type: 'shockwave', x: cx, y: cy, radius: 16, maxRadius: 420, alpha: 1, color: '#ffffff', lifetime: 1.2 });
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const sp = 160 + Math.random() * 360;
        addParticle(rt, {
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 40,
          dx: Math.cos(a) * sp * 0.65,
          dy: Math.sin(a) * sp * 0.45 - 90 - Math.random() * 140,
          alpha: 1,
          size: 4 + Math.random() * 4,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : bossAccent,
        });
      }
    }

    if (rt.bossDeadTimer >= BOSS_DEAD_DELAY) {
      rt.timeScale = 1;
      if (rt.bossType === 'invader' && rt.isOnlineCampaign) {
        rt.isBossLevel = false;
        rt.invaderStairsCount = 0;
        rt.invaderHands = [];
        rt.invaderEyeCharge = 0;
        rt.bossProjectiles = [];
        rt.telegraphLines = [];
        rt.enemies = rt.enemies.filter((e) => !e.bladeOnly);
        rt.bossDeadTimer = 0;
        rt.bossDeadBeat = 0;
        const invaderBounty = 24 + Math.max(0, rt.loopLevel - 1) * 8;
        rt.players.forEach((pl) => {
          pl.sealed = false;
          pl.sealTimer = 0;
          if (pl.state !== 'spectator') {
            pl.state = 'alive';
            pl.invulnerable = false;
            pl.invulnFrames = 1.5;
            pl.hp = Math.min(pl.maxHp, pl.hp + 25);
            pl.coins += invaderBounty;
          }
        });
        rt.coinBursts.push({
          id: rt.nextUid++,
          x: cx,
          y: cy - 12,
          amount: invaderBounty,
          ttl: 0.7,
        });
        spawnRoomChest(rt, cx - 50, cy, 'treasure');
        if (Math.random() < 0.8) {
          spawnSkillScroll(rt, cx + 50, cy, undefined, undefined, {
            popFromX: cx,
            popFromY: cy,
            popDuration: 0.55,
            popArcHeight: 44,
            lockTimer: 0.55,
          });
        }
        const room = rt.floorGrid[rt.currentRoomKey];
        if (room) {
          room.cleared = true;
          rt.floorMapRev++;
          saveCurrentRoomState(rt);
          spawnConnectedGates(rt, room);
        }
        soundEngine.setMusicTrack(getCampaignDungeonStage(rt.bossesDefeatedCount), false);
        showPhaseAnnounce(rt, 'DREAD WARDEN VANQUISHED! SEEK THE FLOOR BOSS!', '#f43f5e', 3.2);
      } else if (rt.bossType === 'invader') {
        rt.invaderHands = [];
        rt.invaderEyeCharge = 0;
        rt.victory = true;
        soundEngine.stopMusic();
        soundEngine.playVictory();
        rt.pendingEvent = { type: 'VICTORY' };
      } else if (rt.isOnlineCampaign && (rt.stage !== 'eclipseBoss' || rt.mode === 'pvp')) {
        rt.bossesDefeatedCount++;
        if (rt.stage === 'eclipseBoss' && rt.mode === 'pvp') {
          rt.bossesDefeatedCount = 0;
          rt.loopLevel++;
        }
        if (rt.mode === 'pvp') {
          addPvpPoints(rt, 500, 'FLOOR BOSS BONUS +500 PTS!', '#fbbf24');
        }
        rt.isBossLevel = false;
        rt.roomKind = 'boss';
        rt.bossProjectiles = [];
        rt.telegraphLines = [];
        rt.oniCursedZones = [];
        rt.oniSpiritBombs = [];
        rt.oniShrines = [];
        rt.voidTentacles = [];
        rt.eclipseBeacons = [];
        rt.eclipsePylons = [];
        rt.eclipsePrison = null;
        rt.eclipseMirrors = [];
        rt.bossDeadTimer = 0;
        rt.bossDeadBeat = 0;
        const bossCoinBonus = 18 + Math.max(0, rt.loopLevel - 1) * 8;
        rt.players.forEach((pl) => {
          pl.sealed = false;
          pl.sealTimer = 0;
          if (pl.state !== 'spectator') {
            pl.state = 'alive';
            pl.invulnerable = false;
            pl.invulnFrames = 1.5;
            const prevHp = pl.hp;
            pl.hp = Math.min(pl.maxHp, pl.hp + 30);
            ensurePlayerStats(pl).healingDone += Math.max(0, Math.round(pl.hp - prevHp));
            pl.coins += bossCoinBonus;
            ensurePlayerStats(pl).coinsCollected += bossCoinBonus;
          }
        });
        rt.coinBursts.push({
          id: rt.nextUid++,
          x: cx,
          y: cy - 12,
          amount: bossCoinBonus,
          ttl: 0.7,
        });
        spawnRoomChest(rt, cx - 55, cy, 'weapon');
        if (Math.random() < 0.8) {
          spawnSkillScroll(rt, cx + 55, cy, undefined, undefined, {
            popFromX: cx,
            popFromY: cy,
            popDuration: 0.58,
            popArcHeight: 46,
            lockTimer: 0.58,
          });
        }
        const room = rt.floorGrid[rt.currentRoomKey];
        if (room) {
          room.cleared = true;
          room.nextFloorPortalOpen = true;
          rt.floorMapRev++;
          saveCurrentRoomState(rt);
          spawnConnectedGates(rt, room);
        }
        soundEngine.setMusicTrack(getCampaignDungeonStage(rt.bossesDefeatedCount), false);
        showPhaseAnnounce(rt, 'BOSS VANQUISHED! OPEN CHEST & ENTER NEXT FLOOR PORTAL!', '#fbbf24', 3.4);
      } else if (rt.isOnlineCampaign && rt.stage === 'eclipseBoss') {
        rt.bossesDefeatedCount++;
        const room = rt.floorGrid[rt.currentRoomKey];
        if (room) {
          room.cleared = true;
          rt.floorMapRev++;
        }
        rt.bossDeadTimer = 0;
        rt.bossDeadBeat = 0;
        rt.bossProjectiles = [];
        rt.players.forEach((pl) => {
          pl.sealed = false;
          pl.sealTimer = 0;
          if (pl.state !== 'spectator') {
            pl.state = 'alive';
            pl.invulnerable = false;
          }
        });
        rt.finalVote = {
          active: true,
          timer: 20,
          votes: {},
          loopLevel: rt.loopLevel,
        };
        rt.finalVoteResolveDelay = 0;
      } else if (rt.stage === 'mechaBoss') {
        rt.bossesDefeatedCount++;
        const nextStage: StageKey = rt.mode === 'boss_rush' ? 'voidBoss' : 'voidDungeon';
        rt.pendingEvent = { type: 'STAGE_CLEARED', clearedStage: 'mechaBoss', nextStage, offerBoons: true };
      } else if (rt.stage === 'voidBoss') {
        rt.bossesDefeatedCount++;
        const nextStage: StageKey = rt.mode === 'boss_rush' ? 'oniBoss' : 'oniDungeon';
        rt.pendingEvent = { type: 'STAGE_CLEARED', clearedStage: 'voidBoss', nextStage, offerBoons: true };
      } else if (rt.stage === 'oniBoss') {
        rt.bossesDefeatedCount++;
        rt.pendingEvent = { type: 'STAGE_CLEARED', clearedStage: 'oniBoss', nextStage: 'eclipseBoss', offerBoons: true };
      } else if (rt.stage === 'eclipseBoss') {
        rt.bossesDefeatedCount++;
        rt.victory = true;
        soundEngine.stopMusic();
        soundEngine.playVictory();
        rt.pendingEvent = { type: 'VICTORY' };
      }
    }
  }
  trimFxArrays(rt);
}

function spawnTrainingDummy(rt: GameRuntime, x: number, y: number) {
  const ang = Math.random() * Math.PI * 2;
  rt.enemies.push({
    id: rt.nextUid++,
    type: 'bouncer',
    x,
    y,
    size: 32,
    speed: 0.65,
    dx: Math.cos(ang),
    dy: Math.sin(ang),
    rotation: 0,
  });
}

function stepTutorial(rt: GameRuntime, dt: number) {
  const p = rt.players[0];
  p.safeZoneClosed = true;
  p.inSafeZone = false;

  if (rt.tutorialStepDelayTimer > 0) {
    rt.tutorialStepDelayTimer = Math.max(0, rt.tutorialStepDelayTimer - dt);
    if (rt.tutorialStepDelayTimer <= 0) {
      advanceTutorialStep(rt);
    }
    return;
  }

  if (rt.tutorialStep === 1) {
    // Drill 1: Movement — walk onto 2 highlighted beacons
    const px = p.x + p.size / 2;
    const py = p.y + p.size / 2;
    for (const b of rt.tutorialBeacons) {
      if (!b.reached && Math.hypot(px - b.x, py - b.y) <= 44) {
        b.reached = true;
        soundEngine.playPowerup();
        rt.energyWaves.push({ x: b.x, y: b.y, radius: 10, maxRadius: 95, alpha: 0.9, speed: 320, color: '#34d399' });
        addFloatingText(rt, b.x, b.y - 18, 'BEACON REACHED!', '#34d399', 1.1);
      }
    }
    if (rt.tutorialBeacons.length > 0 && rt.tutorialBeacons.every((b) => b.reached)) {
      soundEngine.playParry();
      addFloatingText(rt, p.x + p.size / 2, p.y - 24, 'MOVEMENT MASTERED!', '#34d399', 1.2);
      rt.tutorialStepDelayTimer = 0.65;
    }
  } else if (rt.tutorialStep === 2) {
    // Drill 2: Dash & Clean Dodge
    if (p.dashTimeLeft > 0 && !rt.tutorialCounterDone) {
      rt.tutorialCounterDone = true;
      rt.tutorialDashDodges++;
      addFloatingText(rt, p.x + p.size / 2, p.y - 22, `DASH I-FRAMES! (${rt.tutorialDashDodges}/3)`, '#38bdf8', 1.1);
    } else if (p.dashTimeLeft <= 0) {
      rt.tutorialCounterDone = false;
    }
    if (p.hp < p.maxHp) p.hp = p.maxHp;

    rt.tutorialFireTimer -= dt;
    if (rt.tutorialFireTimer <= 0) {
      if (rt.bossProjectiles.length > 0 && !p.cleanDodgeFailed) {
        awardCleanDodge(rt, p);
        rt.tutorialDashDodges = Math.max(rt.tutorialDashDodges, Math.max(0, rt.grazes - rt.tutorialGrazesStart));
      }
      p.cleanDodgeFailed = false;
      rt.tutorialFireTimer = 1.45;
      const ox = 400;
      const oy = 140;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + rt.elapsedSeconds * 0.35;
        pushBossProj(rt, {
          uid: rt.nextUid++,
          x: ox,
          y: oy,
          dx: Math.cos(ang) * 2.5,
          dy: Math.sin(ang) * 2.5,
          size: 16,
          speed: 1,
          color: '#38bdf8',
          damage: 8,
          shape: 'orb',
        });
      }
      soundEngine.playBossShoot();
    }
    const dodgeProg = Math.max(rt.tutorialDashDodges, Math.max(0, rt.grazes - rt.tutorialGrazesStart));
    if (dodgeProg >= 3) {
      soundEngine.playParry();
      addFloatingText(rt, p.x + p.size / 2, p.y - 24, 'DODGE MASTERED!', '#34d399', 1.2);
      rt.tutorialStepDelayTimer = 0.65;
    }
  } else if (rt.tutorialStep === 3) {
    // Drill 3: Pick Up Blade Orb First to Attack!
    while (rt.enemies.length < 1 && rt.kills - rt.tutorialKillsStart < 2) {
      spawnTrainingDummy(rt, 310 + Math.random() * 180, 165);
      if (rt.enemies[rt.enemies.length - 1]) {
        rt.enemies[rt.enemies.length - 1].speed = 0.25;
      }
    }
    if (rt.kills - rt.tutorialKillsStart >= 2) {
      soundEngine.playParry();
      addFloatingText(rt, p.x + p.size / 2, p.y - 24, 'BLADE COMBAT COMPLETE!', '#34d399', 1.2);
      rt.tutorialStepDelayTimer = 0.7;
    }
  } else if (rt.tutorialStep === 4) {
    // Drill 4: Cast Skills [E / Q / R / F]
    while (rt.enemies.length < 2) {
      spawnTrainingDummy(rt, rt.enemies.length === 0 ? 270 : 510, 185);
    }
    if (rt.tutorialSkillUses >= 2) {
      soundEngine.playParry();
      addFloatingText(rt, p.x + p.size / 2, p.y - 24, 'SKILLS MASTERED!', '#34d399', 1.2);
      rt.tutorialStepDelayTimer = 0.75;
    }
  } else if (rt.tutorialStep === 5) {
    // Drill 5: Chests [E], Coins, Loot Bag [I] & Souls
    const ch = rt.chests[0];
    if (ch) {
      if (ch.opened && rt.tutorialChestStage === 0) {
        rt.tutorialChestStage = 1;
      }
      if (ch.entries?.some((e) => e.claimed) && rt.tutorialChestStage < 2) {
        rt.tutorialChestStage = 2;
        soundEngine.playParry();
        addFloatingText(rt, p.x + p.size / 2, p.y - 26, 'LOOT BECOMES SOULS ON WIN/EXTRACT!', '#c084fc', 1.15);
        rt.tutorialStepDelayTimer = 1.3;
      }
    }
  } else if (rt.tutorialStep === 6) {
    // Drill 6: Boss Shielded vs WEAKENED (2X Critical Damage!)
    const b = rt.boss;
    if (b.health <= 0 || b.state === 'dead') {
      b.state = 'dead';
      b.health = 0;
      rt.bossProjectiles = [];
      rt.bossDeadTimer += dt;
      if (rt.bossDeadTimer === dt) {
        soundEngine.playParry();
        addFloatingText(rt, b.x + b.size / 2, b.y - 16, 'WEAKENED STRIKE VICTORY!', '#22d3ee', 1.3);
      }
      if (rt.bossDeadTimer >= 1.1) {
        rt.isBossLevel = false;
        rt.bossDeadTimer = 0;
        advanceTutorialStep(rt);
      }
      return;
    }

    b.flashIntensity = Math.max(0, b.flashIntensity - dt * 5);
    b.stateTimer -= dt;
    if (b.state === 'attacking') {
      b.attackLabel = 'GUARDED · DODGE ORBS & WAIT';
      rt.tutorialFireTimer -= dt;
      if (rt.tutorialFireTimer <= 0) {
        rt.tutorialFireTimer = 1.25;
        const bcx = b.x + b.size / 2;
        const bcy = b.y + b.size / 2;
        const aim = Math.atan2(p.y + p.size / 2 - bcy, p.x + p.size / 2 - bcx);
        for (let i = -2; i <= 2; i++) {
          const ang = aim + i * 0.28;
          pushBossProj(rt, {
            uid: rt.nextUid++,
            x: bcx,
            y: bcy,
            dx: Math.cos(ang) * 2.7,
            dy: Math.sin(ang) * 2.7,
            size: 16,
            speed: 1,
            color: '#f97316',
            damage: 10,
            shape: 'orb',
          });
        }
        soundEngine.playBossShoot();
      }
      if (b.stateTimer <= 0) {
        b.state = 'weakened';
        b.stateTimer = 5.0;
        b.weakenedHits = 0;
        b.maxWeakenedHits = 99;
        b.attackLabel = 'WEAKENED · 2X CRITICAL DMG!';
        rt.bossProjectiles = [];
        p.hasKnife = true;
        soundEngine.playParry();
        addFloatingText(rt, b.x + b.size / 2, b.y - 24, 'BOSS WEAKENED! ATTACK NOW (2X DMG)!', '#22d3ee', 1.28);
      }
    } else if (b.state === 'weakened') {
      b.attackLabel = 'WEAKENED · ATTACK NOW (2X DMG!)';
      if (b.stateTimer <= 0) {
        b.state = 'attacking';
        b.stateTimer = 2.8;
        b.attackLabel = 'GUARDED · DODGE ORBS & WAIT';
        rt.tutorialFireTimer = 0.65;
      }
    }
  } else {
    // Drill 7: Graduation / Free Sandbox
    while (rt.enemies.length < 2) {
      spawnTrainingDummy(rt, 240 + Math.random() * 320, 170 + Math.random() * 60);
    }
  }
}

const STAGE_LABELS: Record<StageKey, string> = {
  ironDungeon: 'STAGE 1 · IRON DEPTHS',
  mechaBoss: 'BOSS 1 · IRON DESTROYER',
  voidDungeon: 'STAGE 2 · THE VOID',
  voidBoss: 'BOSS 2 · VOID PHANTOM',
  oniDungeon: 'STAGE 3 · ONI SANCTUM',
  oniBoss: 'BOSS 3 · YAMATA-ONI',
  eclipseBoss: 'FINAL ACT · ECLIPSE SANCTUM',
  invaderBoss: 'INVADER · DREAD WARDEN KRAX',
};

const TUTORIAL_STATIC_META: Record<
  number,
  { title: string; obj: string; hint: string; keyHint: string; total: number }
> = {
  1: {
    title: 'STEP 1 · MOVEMENT',
    obj: 'Walk into both glowing green floor beacons.',
    hint: 'Use movement keys or the mobile thumbstick to steer your hero around the room.',
    keyHint: 'WASD / Arrows / Left Stick',
    total: 2,
  },
  2: {
    title: 'STEP 2 · DASH & DODGE',
    obj: 'Press Dash right as blue orbs approach to dodge safely (3 times).',
    hint: 'Dashing grants brief invulnerability! Staying close without getting hit builds Clean Dodges.',
    keyHint: 'SPACE / Dash Button',
    total: 3,
  },
  3: {
    title: 'STEP 3 · PICK UP BLADE ORB',
    obj: 'Grab your glowing Blade Orb FIRST, then slice 2 Training Dummies.',
    hint: 'You cannot melee while unarmed! Walk into your Blade Orb to arm yourself, then run through enemies.',
    keyHint: 'Walk to Blade Orb → Strike Dummy',
    total: 2,
  },
  4: {
    title: 'STEP 4 · ACTIVE SKILLS',
    obj: 'Cast 2 weapon or class skills against the dummies.',
    hint: 'Every Hero Class & Weapon unlocks up to 4 skills. Try different classes & weapons below!',
    keyHint: '[E] [Q] [R] [F] Skill Slots',
    total: 2,
  },
  5: {
    title: 'STEP 5 · CHESTS, COINS, LOOT & SOULS',
    obj: 'Walk to the Chest, press [E] / Chest Button, then claim Loot inside.',
    hint: 'Chests give Coins (Dungeon Shops) + Loot & Scrolls (Bag [I]). Loot converts into Souls when you Win or Extract!',
    keyHint: '[E] Open Chest · [I] Open Bag',
    total: 2,
  },
  6: {
    title: 'STEP 6 · BOSS WEAKENED WINDOW',
    obj: 'Dodge the boss attacks, then rush in when it turns cyan WEAKENED (2X DMG)!',
    hint: 'Bosses resist heavy bursts while guarded, then expose a glowing WEAKENED window taking 2X Critical Damage!',
    keyHint: 'Dodge Guarded → Punish Weakened',
    total: 1,
  },
  7: {
    title: 'STEP 7 · READY FOR THE DUNGEON!',
    obj: 'Basics complete! Test any hero/weapon freely or jump into Campaign.',
    hint: 'Use [C] Crimson Flask to heal during tough runs and spend Souls in the Main Menu Soul Armory.',
    keyHint: '[C] Flask · [I] Bag · [E/Q/R/F] Skills',
    total: 1,
  },
};

const floorMapHudCache = new WeakMap<
  GameRuntime,
  { rev: number; map: FloorMapHudSnapshot }
>();

export function extractHudSnapshot(rt: GameRuntime): HudSnapshot {
  const stageLabels = STAGE_LABELS;

  const bossName =
    rt.bossType === 'mecha'
      ? rt.boss.phase === 2
        ? 'IRON DESTROYER [OVERCLOCK]'
        : 'IRON DESTROYER'
      : rt.bossType === 'void'
      ? rt.boss.phase === 2
        ? 'VOID PHANTOM [AWAKENED]'
        : 'VOID PHANTOM'
      : rt.bossType === 'eclipse'
      ? rt.boss.phase === 2
        ? 'SOLARIS & LUNARIS [UNBOUND]'
        : 'SOLARIS & LUNARIS'
      : rt.bossType === 'invader'
      ? rt.boss.phase === 2
        ? 'DREAD WARDEN KRAX [UNCHAINED]'
        : 'DREAD WARDEN KRAX'
      : rt.boss.phase === 2
      ? 'YAMATA-ONI [UNLEASHED]'
      : 'YAMATA-ONI';

  let coopPrompt: string | null = null;
  if (rt.isTutorial) {
    if (rt.tutorialStep === 3 && !rt.players[0]?.hasKnife) {
      coopPrompt = 'STEP 3: WALK INTO YOUR GLOWING BLADE ORB TO ARM UP BEFORE STRIKING!';
    } else if (rt.tutorialStep === 5) {
      coopPrompt =
        rt.tutorialChestStage === 0
          ? 'CHESTS NEVER AUTO-OPEN: WALK UP & PRESS [E] (OR TAP CHEST BUTTON)!'
          : 'CLAIM YOUR ASTRAL SHARD & SCROLL! LOOT BECOMES SOULS IN THE SOUL ARMORY!';
    } else if (rt.tutorialStep === 6 && rt.isBossLevel) {
      coopPrompt =
        rt.boss.state === 'weakened'
          ? 'BOSS WEAKENED! RUSH IN WITH YOUR BLADE & SKILLS FOR 2X CRITICAL DAMAGE!'
          : 'BOSS IS GUARDED — DODGE THE ORBS UNTIL IT ENTERS THE CYAN WEAKENED STATE!';
    }
  } else if (rt.isBossLevel && rt.bossType === 'invader' && rt.enemies.some((e) => e.bladeOnly)) {
    coopPrompt = 'WARD ACTIVE! GRAB BLADE ORBS TO SLICE BOUNCERS — THEN UNLEASH SKILLS!';
  } else if (rt.isBossLevel && rt.bossType === 'eclipse' && rt.numPlayers >= 2) {
    if (rt.boss.state === 'weakened' && rt.eclipseMarkedBy) {
      coopPrompt = `CO-OP COMBO: ALLY STRIKE NOW TO DETONATE TWIN ECLIPSE FINISHER!`;
    } else if (rt.boss.state === 'attacking') {
      if (rt.boss.attackPattern === 'eclipse_tether') {
        coopPrompt = rt.eclipseSanctuaryActive
          ? `SANCTUARY LINK ACTIVE! BLOCKING ORBS (${rt.eclipseTetherTimer.toFixed(1)}s)`
          : `CO-OP: GROUP UP TO FORGE SANCTUARY BARRIER! (${rt.eclipseTetherTimer.toFixed(1)}s)`;
      } else if (rt.boss.attackPattern === 'twin_pylons') {
        coopPrompt = 'CO-OP: ODD PLAYERS BREAK SOLAR · EVEN PLAYERS BREAK LUNAR!';
      } else if (rt.boss.attackPattern === 'eclipse_prison' && rt.eclipsePrison) {
        coopPrompt = `CO-OP RESCUE: DASH OR SLASH P${rt.eclipsePrison.targetPlayerId}'S STASIS CAGE! (${rt.eclipsePrison.timer.toFixed(1)}s)`;
      } else if (rt.boss.attackPattern === 'eclipse_prism_beam' && rt.eclipseMirrors.length === 2) {
        const m1 = rt.eclipseMirrors[0];
        const m2 = rt.eclipseMirrors[1];
        coopPrompt = `CO-OP MIRRORS: SOLAR ${Math.round(m1.charge * 100)}%  ·  LUNAR ${Math.round(m2.charge * 100)}%`;
      } else if (rt.boss.attackPattern === 'coop_punishment') {
        coopPrompt = 'TEAMWORK FAILED! SURVIVE ECLIPSE JUDGMENT!';
      }
    }
  } else if (rt.isOnlineCampaign) {
    const aliveCnt = rt.players.filter((p) => p.state === 'alive').length;
    const activeGate = rt.gates.find((g) => g.playersInside.length > 0);
    if (activeGate) {
      coopPrompt = `${activeGate.dir.toUpperCase()} GATE (${activeGate.label}): ${activeGate.playersInside.length}/${aliveCnt} IN POSITION`;
    } else if (rt.chests.some((c) => !c.opened)) {
      coopPrompt = 'NEAR CHEST: PRESS [E] OR CHEST BUTTON TO OPEN & CLAIM COINS!';
    } else if (rt.chests.some((c) => c.entries?.some((e) => !e.claimed))) {
      coopPrompt = 'CHEST HAS UNCLAIMED LOOT — WALK NEAR & PRESS [E] TO CLAIM!';
    } else if (rt.weaponDrops.length > 0) {
      coopPrompt = '1 WEAPON MAX · WALK OVER OR PRESS [E] TO SWAP WEAPON · [I] INVENTORY';
    } else if (rt.roomKind === 'shop' && rt.shopNpc) {
      coopPrompt = 'WALK UP TO MERCHANT VEX & PRESS [E] TO BROWSE ITEMS & SCROLLS!';
    } else if (rt.gates.length > 0) {
      coopPrompt = 'PARTY CHOICE: ENTER ANY DUNGEON GATE OR TAKE STAIRS DOWN FOR MORE LOOT!';
    }
  } else if (rt.isTeamworkPractice) {
    coopPrompt = rt.boss.channelKind
      ? rt.boss.channelLabel || 'PRACTICE COUNTER: EXECUTE PARTY TEAMWORK MECHANIC!'
      : 'TEAMWORK PRACTICE · SWAP WEAPONS OR TRIGGER BOSS MECHANICS ON SANDBOX PANEL';
  }

  const tutBase = TUTORIAL_STATIC_META[rt.tutorialStep] || TUTORIAL_STATIC_META[1];
  const tm = {
    title: tutBase.title,
    obj: tutBase.obj,
    hint: tutBase.hint,
    keyHint: tutBase.keyHint,
    prog:
      rt.tutorialStep === 1
        ? rt.tutorialBeacons.filter((b) => b.reached).length
        : rt.tutorialStep === 2
        ? Math.min(3, Math.max(rt.tutorialDashDodges, Math.max(0, rt.grazes - rt.tutorialGrazesStart)))
        : rt.tutorialStep === 3
        ? Math.min(2, Math.max(0, rt.kills - rt.tutorialKillsStart))
        : rt.tutorialStep === 4
        ? Math.min(2, rt.tutorialSkillUses)
        : rt.tutorialStep === 5
        ? Math.min(2, rt.tutorialChestStage)
        : rt.tutorialStep === 6
        ? rt.boss.health <= 0
          ? 1
          : 0
        : 1,
    total: tutBase.total,
  };

  const toPlayerHud = (pl: Player): PlayerHudState => {
    const px = pl.x + pl.size / 2;
    const py = pl.y + pl.size / 2;
    let nearbyChestId: number | null = null;
    if (pl.state === 'alive' && rt.chests.length > 0) {
      let bestDistSq = 72 * 72;
      for (let ci = 0; ci < rt.chests.length; ci++) {
        const ch = rt.chests[ci];
        const cdx = px - ch.x;
        const cdy = py - ch.y;
        const dSq = cdx * cdx + cdy * cdy;
        if (
          dSq <= bestDistSq &&
          (!ch.opened || ch.entries?.some((e) => !e.claimed))
        ) {
          bestDistSq = dSq;
          nearbyChestId = ch.id;
        }
      }
    }
    const skillLevelsCopy: Partial<Record<WeaponClassId, [number, number, number, number]>> = {};
    for (const [wk, lvArr] of Object.entries(pl.skillLevels || {})) {
      if (Array.isArray(lvArr)) {
        skillLevelsCopy[wk as WeaponClassId] = [
          lvArr[0] || 1,
          lvArr[1] || 1,
          lvArr[2] || 1,
          lvArr[3] || 1,
        ];
      }
    }
    return {
      id: pl.id,
      name: pl.name || `P${pl.id}`,
      isBot: pl.isBot,
      heroClass: pl.heroClass,
      weapon: pl.weapon,
      scrollBag: pl.scrollBag.length > 0 ? pl.scrollBag.map((s) => ({ ...s })) : [],
      lootBag: pl.lootBag.length > 0 ? pl.lootBag.map((l) => ({ ...l })) : [],
      recallRelics: pl.recallRelics || 0,
      recallRelicQualities: normalizeRelicQualities(pl.recallRelics || 0, pl.recallRelicQualities),
      recallShards: pl.recallShards || 0,
      skillLevels: skillLevelsCopy,
      nearbyChestId,
      potions: pl.potions,
      potionCooldown: Math.ceil(pl.potionCooldownTimer),
      potionCooldownExact: Math.round((pl.potionCooldownTimer || 0) * 10) / 10,
      coins: pl.coins,
      color: pl.color,
      hp: Math.round(pl.hp),
      maxHp: pl.maxHp,
      bonusMaxHp: pl.bonusMaxHp,
      state: pl.state,
      dashReady: pl.dashReady,
      dashCooldown: Math.ceil(pl.dashCooldownTimer),
      dashCooldownExact: Math.round((pl.dashCooldownTimer || 0) * 10) / 10,
      dashMaxCooldown: pl.dashCooldown || 8.8,
      dash2Active: pl.dash2Active,
      dash2Ready: pl.dash2Ready,
      dash2Cooldown: Math.ceil(pl.dash2CooldownTimer),
      abilityReady: pl.abilityReady,
      abilityCooldown: Math.ceil(pl.abilityCooldownTimer),
      unlockedSkillTier: pl.unlockedSkillTier,
      learnedSkills: { ...pl.learnedSkills },
      nearMerchant: Boolean(
        rt.shopNpc &&
          pl.state === 'alive' &&
          Math.hypot(px - rt.shopNpc.x, py - rt.shopNpc.y) <= 95
      ),
      skillCooldowns: [
        Math.ceil(pl.skillCooldowns[0] || 0),
        Math.ceil(pl.skillCooldowns[1] || 0),
        Math.ceil(pl.skillCooldowns[2] || 0),
        Math.ceil(pl.skillCooldowns[3] || 0),
      ],
      skillCooldownsExact: [
        Math.round((pl.skillCooldowns[0] || 0) * 10) / 10,
        Math.round((pl.skillCooldowns[1] || 0) * 10) / 10,
        Math.round((pl.skillCooldowns[2] || 0) * 10) / 10,
        Math.round((pl.skillCooldowns[3] || 0) * 10) / 10,
      ],
      skillMaxCooldowns: [
        pl.skillMaxCooldowns[0] || 12,
        pl.skillMaxCooldowns[1] || 15,
        pl.skillMaxCooldowns[2] || 18,
        pl.skillMaxCooldowns[3] || 22,
      ],
      hasKnife: pl.hasKnife,
      hasShield: pl.hasShield,
      frontShield: Math.round(pl.frontShieldTimer * 10) / 10,
      berserk: Math.round((pl.berserkTimer || 0) * 10) / 10,
      critBuff: Math.round((pl.critBuffTimer || 0) * 10) / 10,
      assassinUltCharges: pl.assassinUltCharges || 0,
      assassinUltTimer: Math.round((pl.assassinUltTimer || 0) * 10) / 10,
      empowered: pl.empoweredStrike,
      overdrive: pl.overdriveTimer,
      cloak: pl.cloakTimer,
      sealed: pl.sealed,
      combo: rt.playerCombos[pl.id]?.count || 0,
      stats: { ...createEmptyPlayerStats(), ...(pl.stats || {}) },
    };
  };

  const activePlayerHuds = rt.players
    .filter((pl) => pl.state !== 'spectator')
    .map(toPlayerHud);

  const p1 = rt.players[0];
  const p2 = rt.players[1] || rt.players[0];

  let floorMap: FloorMapHudSnapshot | undefined;
  if (rt.isOnlineCampaign) {
    const cachedFloor = floorMapHudCache.get(rt);
    if (cachedFloor && cachedFloor.rev === rt.floorMapRev) {
      floorMap = cachedFloor.map;
    } else {
      floorMap = {
        floorNumber: rt.floorNumber,
        loopLevel: rt.loopLevel,
        currentRoomKey: rt.currentRoomKey,
        gridSize: 6,
        nodes: Object.values(rt.floorGrid).map((r) => ({
          key: r.key,
          gx: r.gx,
          gy: r.gy,
          kind: r.kind,
          bossVariantId: r.bossVariantId,
          visited: r.visited,
          cleared: r.cleared,
          revealed: r.revealed,
          connections: { ...r.connections },
        })),
      };
      floorMapHudCache.set(rt, { rev: rt.floorMapRev, map: floorMap });
    }
  }

  return {
    mode: rt.mode,
    stage: rt.stage,
    stageLabel: rt.isTutorial
      ? 'TRAINING GROUNDS'
      : rt.isTeamworkPractice
      ? `PRACTICE · ${bossName}`
      : rt.isOnlineCampaign
      ? rt.isBossLevel
        ? stageLabels[rt.stage]
        : `FLOOR ${rt.floorNumber} · ${(rt.floorGrid[rt.currentRoomKey]?.label || rt.roomKind.toUpperCase())}`
      : stageLabels[rt.stage],
    waveText: rt.isTutorial
      ? `DRILL ${rt.tutorialStep}/7`
      : rt.isTeamworkPractice
      ? 'TEAMWORK DRILL'
      : rt.isBossLevel
      ? 'BOSS ENCOUNTER'
      : rt.isOnlineCampaign
      ? rt.gates.length > 0
        ? 'GATES OPEN'
        : rt.roomTotalWaves > 1
        ? `WAVE ${rt.roomWave}/${rt.roomTotalWaves} (${Math.round(getEnemyScaleMult(rt) * 10) / 10}X)`
        : `COMBAT (${Math.round(getEnemyScaleMult(rt) * 10) / 10}X)`
      : rt.stage === 'ironDungeon'
      ? `WAVE ${rt.waveNumber}/2`
      : 'VANGUARD WAVE',
    isOnlineCampaign: rt.isOnlineCampaign,
    isTeamworkPractice: Boolean(rt.isTeamworkPractice),
    roomKind: rt.roomKind,
    roomDepth: rt.roomDepth,
    roomWave: rt.roomWave,
    roomTotalWaves: rt.roomTotalWaves,
    loopLevel: rt.loopLevel,
    floorMap,
    finalVote: rt.finalVote
      ? {
          active: rt.finalVote.active,
          timer: Math.ceil(rt.finalVote.timer),
          votes: { ...rt.finalVote.votes },
          loopLevel: rt.finalVote.loopLevel,
          voteKind: rt.finalVote.voteKind,
          initiatorName: rt.finalVote.initiatorName,
          recallYieldPct: rt.finalVote.recallYieldPct,
        }
      : null,
    extracted: rt.extracted,
    extractionYieldPct: Math.round((rt.extractionLootMultiplier ?? 1) * 100),
    inActiveFight: isActiveFightInProgress(rt),
    recallCraftAnimTimer: rt.recallCraftAnimTimer || 0,
    recallCraftInitiatorName: rt.recallCraftInitiatorName || null,
    recallCraftShardsUsed: rt.recallCraftShardsUsed ?? RECALL_SHARDS_REQUIRED,
    recallChannelTimer: rt.recallChannelTimer || 0,
    recallChannelMax: rt.recallChannelMax || 2.4,
    chests: rt.chests.map((c) => ({
      ...c,
      entries: c.entries ? c.entries.map((e) => ({ ...e, lootItem: e.lootItem ? { ...e.lootItem } : undefined })) : [],
    })),
    lootDrops: rt.lootDrops.map((l) => ({ ...l, lootItem: l.lootItem ? { ...l.lootItem } : undefined })),
    bossesDefeatedCount: rt.bossesDefeatedCount,
    gatesActive: rt.gates.length > 0,
    enemiesRemaining: rt.enemies.length,
    score: Math.round(rt.score),
    styleRank: getStyleRank(rt.stylePoints),
    grazes: rt.grazes,
    kills: rt.kills,
    elapsedSeconds: rt.elapsedSeconds,
    maxCombo: rt.maxCombo,
    comboP1: rt.playerCombos[1]?.count || 0,
    comboP2: rt.playerCombos[2]?.count || 0,
    isBossLevel: rt.isBossLevel,
    bossType: rt.bossType,
    bossVariantId: rt.boss.variantId,
    bossVariantName: rt.isBossLevel ? getBossVariantDef(rt.bossType, rt.boss.variantId).shortName : undefined,
    bossSuggestedWeapons: rt.isBossLevel ? getBossVariantDef(rt.bossType, rt.boss.variantId).suggestedWeapons : undefined,
    bossSuggestionText: rt.isBossLevel ? getBossVariantDef(rt.bossType, rt.boss.variantId).mechanicSummary : undefined,
    bossHardshipNote: rt.isBossLevel ? getBossVariantDef(rt.bossType, rt.boss.variantId).hardshipNote : undefined,
    bossName: rt.isBossLevel
      ? `${getBossVariantDef(rt.bossType, rt.boss.variantId).name}${rt.boss.phase === 2 ? ' [P2]' : ''}`
      : bossName,
    bossAttackLabel: rt.boss.attackLabel,
    bossVoiceLine: rt.bossVoiceLine,
    bossHealth: rt.boss.health,
    bossMaxHealth: rt.boss.maxHealth,
    bossPhase: rt.boss.phase,
    bossState: rt.boss.state,
    bossChannel: rt.boss.channelKind
      ? {
          kind: rt.boss.channelKind,
          timer: Math.max(0, Math.ceil((rt.boss.channelTimer || 0) * 10) / 10),
          maxTimer: rt.boss.channelMaxTimer || 3.5,
          hits: rt.boss.channelHits || 0,
          hitsNeeded: rt.boss.channelHitsNeeded || 1,
          label: rt.boss.channelLabel || '',
          targetPlayerId: rt.boss.channelTargetPlayerId,
        }
      : null,
    shopCatalog: rt.shopNpc ? rt.shopItems.map((it) => ({ ...it, purchasedBy: [...it.purchasedBy] })) : undefined,
    shopNpcName: rt.shopNpc?.name,
    medkitInventoryCount: rt.medkitInventoryCount,
    medkitNotif: rt.medkitNotif,
    phaseAnnounce: rt.phaseAnnounce,
    activeBoons: [...rt.activeBoons],
    coopPrompt,
    cheatsUsed: rt.cheatsUsed || Object.values(rt.cheats).some(Boolean),
    isTutorial: rt.isTutorial,
    tutorialStep: rt.tutorialStep,
    tutorialWeapon: rt.tutorialWeapon,
    tutorialTitle: tm.title,
    tutorialObjective: tm.obj,
    tutorialHint: tm.hint,
    tutorialKeyHint: tm.keyHint,
    tutorialCompleted: rt.tutorialStep >= 7,
    tutorialProgress: tm.prog,
    tutorialTotal: tm.total,
    players: activePlayerHuds,
    p1: rt.mode === 'pvp' && activePlayerHuds[0] ? activePlayerHuds[0] : toPlayerHud(p1),
    p2: toPlayerHud(p2),
    pvpState: rt.pvpState
      ? {
          ...rt.pvpState,
          standings: rt.pvpState.standings.map((s) => ({ ...s })),
        }
      : null,
    cameraState: { ...rt.camera },
    coinBursts: rt.coinBursts.map((b) => ({ id: b.id, x: b.x, y: b.y, amount: b.amount })),
  };
}

export const ONLINE_CHECKPOINT_STORAGE_KEY = 'dungeon_bouncer_online_checkpoint_v1';

export interface OnlineCheckpointPlayerData {
  id: PlayerId;
  name: string;
  heroClass: HeroClassId;
  color: string;
  weapon: WeaponId;
  scrollBag: SkillScrollItem[];
  lootBag?: LootItem[];
  recallRelics?: number;
  recallRelicQualities?: number[];
  recallShards?: number;
  learnedSkills: Partial<Record<WeaponClassId, number[]>>;
  skillLevels?: Partial<Record<WeaponClassId, [number, number, number, number]>>;
  potions: number;
  coins: number;
  hp: number;
  maxHp: number;
  bonusMaxHp: number;
}

export interface OnlineCampaignCheckpoint {
  version: 1;
  roomCode?: string;
  difficulty: DifficultyKey;
  floorNumber: number;
  loopLevel: number;
  bossesDefeatedCount: number;
  activeBoons: BoonId[];
  score: number;
  kills: number;
  grazes: number;
  elapsedSeconds: number;
  savedAt: number;
  players: OnlineCheckpointPlayerData[];
}

export function createOnlineCampaignCheckpoint(
  rt: GameRuntime,
  roomCode?: string
): OnlineCampaignCheckpoint | null {
  if (!rt.isOnlineCampaign || rt.isTutorial || rt.isTeamworkPractice || rt.gameOver || rt.victory) {
    return null;
  }
  const players: OnlineCheckpointPlayerData[] = rt.players
    .filter((p) => !p.isBot && (p.state !== 'spectator' || p.weapon !== 'none' || p.coins > 0 || p.scrollBag.length > 0 || p.lootBag.length > 0))
    .map((p) => {
      const learnedSkills: Partial<Record<WeaponClassId, number[]>> = {};
      for (const [k, v] of Object.entries(p.learnedSkills || {})) {
        if (Array.isArray(v)) learnedSkills[k as WeaponClassId] = [...v];
      }
      const skillLevels: Partial<Record<WeaponClassId, [number, number, number, number]>> = {};
      for (const [wk, lvArr] of Object.entries(p.skillLevels || {})) {
        if (Array.isArray(lvArr)) {
          skillLevels[wk as WeaponClassId] = [
            lvArr[0] || 1,
            lvArr[1] || 1,
            lvArr[2] || 1,
            lvArr[3] || 1,
          ];
        }
      }
      return {
        id: p.id,
        name: p.name,
        heroClass: p.heroClass,
        color: p.color,
        weapon: p.weapon,
        scrollBag: p.scrollBag.map((s) => ({ ...s })),
        lootBag: p.lootBag.map((l) => ({ ...l })),
        recallRelics: p.recallRelics || 0,
        recallRelicQualities: normalizeRelicQualities(p.recallRelics || 0, p.recallRelicQualities),
        recallShards: p.recallShards || 0,
        learnedSkills,
        skillLevels,
        potions: p.potions,
        coins: p.coins,
        hp: Math.round(p.hp),
        maxHp: p.maxHp,
        bonusMaxHp: p.bonusMaxHp,
      };
    });

  return {
    version: 1,
    roomCode,
    difficulty: rt.difficulty,
    floorNumber: rt.floorNumber,
    loopLevel: rt.loopLevel,
    bossesDefeatedCount: rt.bossesDefeatedCount,
    activeBoons: [...rt.activeBoons],
    score: Math.round(rt.score),
    kills: rt.kills,
    grazes: rt.grazes,
    elapsedSeconds: rt.elapsedSeconds,
    savedAt: Date.now(),
    players,
  };
}

export function saveOnlineCheckpoint(rt: GameRuntime, roomCode?: string): OnlineCampaignCheckpoint | null {
  const cp = createOnlineCampaignCheckpoint(rt, roomCode);
  if (!cp) return null;
  try {
    localStorage.setItem(ONLINE_CHECKPOINT_STORAGE_KEY, JSON.stringify(cp));
  } catch {
    // ignore storage quota errors
  }
  return cp;
}

export function loadOnlineCheckpoint(): OnlineCampaignCheckpoint | null {
  try {
    const raw = localStorage.getItem(ONLINE_CHECKPOINT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnlineCampaignCheckpoint;
    if (!parsed || parsed.version !== 1 || typeof parsed.floorNumber !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOnlineCheckpoint(): void {
  try {
    localStorage.removeItem(ONLINE_CHECKPOINT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function applyOnlineCheckpointToRuntime(rt: GameRuntime, cp: OnlineCampaignCheckpoint): void {
  if (!rt.isOnlineCampaign) return;
  rt.floorNumber = Math.max(1, cp.floorNumber);
  rt.loopLevel = Math.max(1, cp.loopLevel);
  rt.bossesDefeatedCount = Math.max(0, Math.min(3, cp.bossesDefeatedCount));
  rt.score = Math.max(0, cp.score || 0);
  rt.kills = Math.max(0, cp.kills || 0);
  rt.grazes = Math.max(0, cp.grazes || 0);
  rt.elapsedSeconds = Math.max(0, cp.elapsedSeconds || 0);

  for (const boonId of cp.activeBoons || []) {
    if (!rt.activeBoons.includes(boonId)) {
      applyBoon(rt, boonId);
    }
  }

  for (const pl of rt.players) {
    if (pl.state === 'spectator') continue;
    const saved = cp.players.find((sp) => sp.id === pl.id);
    if (!saved) continue;
    pl.bonusMaxHp = saved.bonusMaxHp || 0;
    pl.maxHp = Math.max(pl.maxHp, saved.maxHp || pl.maxHp);
    pl.hp = Math.max(Math.round(pl.maxHp * 0.65), Math.min(pl.maxHp, saved.hp || pl.maxHp));
    pl.coins = Math.max(0, saved.coins || 0);
    pl.potions = Math.max(0, Math.min(2, saved.potions ?? 2));
    pl.scrollBag = Array.isArray(saved.scrollBag) ? saved.scrollBag.map((s) => ({ ...s })) : [];
    pl.lootBag = Array.isArray(saved.lootBag) ? saved.lootBag.map((l) => ({ ...l })) : [];
    pl.recallRelics = saved.recallRelics || 0;
    pl.recallRelicQualities = normalizeRelicQualities(pl.recallRelics, saved.recallRelicQualities);
    pl.recallShards = saved.recallShards || 0;
    if (saved.weapon && saved.weapon !== 'none') {
      equipWeapon(rt, pl, saved.weapon);
    }
    if (saved.learnedSkills) {
      const copied: Partial<Record<WeaponClassId, number[]>> = {};
      for (const [k, v] of Object.entries(saved.learnedSkills)) {
        if (Array.isArray(v)) copied[k as WeaponClassId] = [...v];
      }
      pl.learnedSkills = copied;
      if (pl.weapon !== 'none') {
        const tiers = copied[pl.weapon] || [1];
        pl.unlockedSkillTier = Math.max(1, Math.min(4, Math.max(...tiers)));
      }
    }
    if (saved.skillLevels) {
      const copiedLv: Partial<Record<WeaponClassId, [number, number, number, number]>> = {};
      for (const [wk, lvArr] of Object.entries(saved.skillLevels)) {
        if (Array.isArray(lvArr)) {
          copiedLv[wk as WeaponClassId] = [
            lvArr[0] || 1,
            lvArr[1] || 1,
            lvArr[2] || 1,
            lvArr[3] || 1,
          ];
        }
      }
      pl.skillLevels = copiedLv;
    }
  }

  const combatStage = getCampaignDungeonStage(rt.bossesDefeatedCount);
  resetFloorWorkspace(rt, combatStage, 15);
  showPhaseAnnounce(rt, `RESUMED FLOOR ${rt.floorNumber} · CHECKPOINT RESTORED!`, '#34d399', 3.4);
}

export function disconnectOnlinePlayerSlot(rt: GameRuntime, playerId: PlayerId): void {
  if (playerId === 1) return;
  const slot = rt.players.find((p) => p.id === playerId);
  if (!slot) return;
  const wasActive = slot.state !== 'spectator';
  slot.state = 'spectator';
  slot.hasKnife = false;
  slot.vx = 0;
  slot.vy = 0;
  slot.dashTimeLeft = 0;
  slot.dashImmune = false;
  slot.cloakTimer = 0;
  slot.invulnerable = false;
  slot.frontShieldTimer = 0;
  rt.knives = rt.knives.filter((k) => k.owner !== playerId);
  rt.numPlayers = Math.max(1, rt.players.filter((p) => p.state !== 'spectator').length);
  if (wasActive) {
    showPhaseAnnounce(rt, `${(slot.name || `P${playerId}`).toUpperCase()} DISCONNECTED`, '#f59e0b', 2.4);
  }
}

export function kickOnlinePlayerSlot(rt: GameRuntime, playerId: PlayerId): void {
  if (playerId === 1) return;
  const slot = rt.players.find((p) => p.id === playerId);
  if (!slot) return;
  const displayName = (slot.name || `P${playerId}`).toUpperCase();
  if (slot.state === 'alive' && slot.weapon !== 'none') {
    dropEquippedWeapon(rt, slot);
  }
  slot.state = 'spectator';
  slot.weapon = 'none';
  slot.scrollBag = [];
  slot.lootBag = [];
  slot.recallRelics = 0;
  slot.recallRelicQualities = [];
  slot.recallShards = 0;
  slot.hasKnife = false;
  slot.vx = 0;
  slot.vy = 0;
  slot.dashTimeLeft = 0;
  slot.dashImmune = false;
  slot.cloakTimer = 0;
  slot.invulnerable = false;
  slot.frontShieldTimer = 0;
  rt.knives = rt.knives.filter((k) => k.owner !== playerId);
  rt.numPlayers = Math.max(1, rt.players.filter((p) => p.state !== 'spectator').length);
  showPhaseAnnounce(rt, `${displayName} WAS KICKED BY HOST`, '#f43f5e', 2.8);
}

export function restoreOnlinePlayerSlot(
  rt: GameRuntime,
  playerId: PlayerId,
  info?: {
    playerName?: string;
    colorHex?: string;
    heroClass?: HeroClassId;
    cosmeticId?: CosmeticId | null;
    skillEffectId?: SkillEffectId | null;
  }
): Player {
  // Deduplicate if any corrupted state left multiple entries for same playerId
  const matching = rt.players.filter((p) => p.id === playerId);
  let slot = matching[0];
  if (matching.length > 1) {
    rt.players = rt.players.filter((p) => p.id !== playerId || p === slot);
  }

  const usesWeapons = usesWeaponSystem(rt);
  const colorHex = info?.colorHex || rt.playerColors[playerId] || slot?.color || '#22d3ee';
  const resolvedName = info?.playerName?.trim().slice(0, 14) || slot?.name || `Player ${playerId}`;
  const cosmeticId = info?.cosmeticId !== undefined ? info.cosmeticId : rt.playerCosmetics[playerId] ?? slot?.cosmeticId ?? null;
  const skillEffectId = info?.skillEffectId !== undefined ? info.skillEffectId : rt.playerSkillEffects[playerId] ?? slot?.skillEffectId ?? null;
  rt.playerColors[playerId] = colorHex;
  rt.playerNames[playerId] = resolvedName;
  rt.playerCosmetics[playerId] = cosmeticId;
  rt.playerSkillEffects[playerId] = skillEffectId;

  const anchor = rt.players.find((p) => p.id !== playerId && p.state === 'alive');
  const spawnX = anchor
    ? Math.max(48, Math.min(rt.arenaWidth - 88, anchor.x + 48))
    : Math.round(rt.arenaWidth / 2 - 19);
  const spawnY = anchor
    ? Math.max(64, Math.min(rt.arenaHeight - 88, anchor.y + 12))
    : Math.round(rt.arenaHeight * 0.65);

  if (!slot) {
    slot = createPlayer(
      playerId,
      info?.heroClass || rt.playerClasses[playerId] || 'phantom',
      spawnX,
      spawnY,
      colorHex,
      rt.diffSettings,
      Math.max(rt.numPlayers + 1, playerId),
      usesWeapons,
      resolvedName,
      false,
      cosmeticId,
      skillEffectId
    );
    rt.players.push(slot);
    rt.players.sort((a, b) => a.id - b.id);
  } else {
    slot.name = resolvedName;
    slot.color = colorHex;
    slot.cosmeticId = cosmeticId;
    slot.skillEffectId = skillEffectId;
    slot.state = 'alive';
    slot.hp = Math.max(Math.min(slot.maxHp, 35), slot.hp > 0 ? slot.hp : Math.round(slot.maxHp * 0.65));
    slot.x = spawnX;
    slot.y = spawnY;
    slot.vx = 0;
    slot.vy = 0;
    slot.invulnFrames = 2.5;
    slot.sealed = false;
    slot.sealTimer = 0;
    slot.dashImmune = false;
    slot.dashTimeLeft = 0;
    slot.cloakTimer = 0;
    slot.invulnerable = false;
  }

  slot.hasKnife = true;
  rt.knives = rt.knives.filter((k) => k.owner !== playerId);
  const pos = getStandardKnifePos(rt, 22);
  rt.knives.push({
    x: pos.x,
    y: pos.y,
    size: 22,
    color: colorHex,
    owner: playerId,
    bobPhase: playerId * 1.1,
    luckyTimer: 0,
  });

  rt.numPlayers = Math.max(1, rt.players.filter((p) => p.state !== 'spectator').length);
  showPhaseAnnounce(rt, `${slot.name.toUpperCase()} RECONNECTED!`, '#34d399', 2.8);
  return slot;
}

