export type PlayerId = 1 | 2 | 3 | 4 | 5;

export type DifficultyKey = 'easy' | 'medium' | 'hard' | 'cataclysm';
export type GameMode = 'campaign' | 'boss_rush' | 'teamwork_practice' | 'pvp' | 'tutorial';
export type HeroClassId = 'ronin' | 'phantom' | 'vanguard' | 'volt';

export interface MobileSkillAimState {
  slot: 1 | 2 | 3 | 4;
  angle: number;
  canceling: boolean;
  color: string;
}

export type WeaponClassId =
  | 'holy_staff'
  | 'tank_shield'
  | 'assassin_blades'
  | 'warrior_greatsword'
  | 'ranger_bow';

export type WeaponId = 'none' | WeaponClassId;

export const GAME_VERSION = 'beta test 0.2.3';

export type CosmeticId =
  | 'steel_headband'
  | 'cobalt_studs'
  | 'amber_trim'
  | 'slate_visor_bar'
  | 'ember_halo'
  | 'frost_diadem'
  | 'jade_charm'
  | 'cyber_rings'
  | 'oni_mini_horns'
  | 'phantom_scarf'
  | 'valkyrie_plume'
  | 'samurai_crest'
  | 'void_motes'
  | 'crimson_visor'
  | 'seraph_winglets'
  | 'kitsune_spirit'
  | 'frost_orbitals'
  | 'chrono_gears'
  | 'phantom_horns'
  | 'eclipse_crown'
  | 'thunder_crest'
  | 'demon_third_eye'
  | 'astral_wings'
  | 'dragon_horncrown'
  | 'cyber_mech_wings'
  | 'sovereign_prism'
  | 'abyss_crown'
  | 'celestial_astrolabe'
  | 'eclipse_wings'
  | 'void_ouroboros';

export type SkillEffectId =
  | 'iron_mist'
  | 'cobalt_wash'
  | 'ash_smoke'
  | 'ember_forge'
  | 'glacial_frost'
  | 'venom_jade'
  | 'crimson_bloodmoon'
  | 'cyber_neon'
  | 'storm_sakura'
  | 'void_riftfire'
  | 'thunder_tempest'
  | 'phantom_iris'
  | 'celestial_gold'
  | 'eclipse_duality'
  | 'infernal_supernova'
  | 'glacial_aurora'
  | 'cosmic_prismatic'
  | 'chronos_astral'
  | 'hellfire_eclipse'
  | 'zodiac_aries'
  | 'zodiac_taurus'
  | 'zodiac_gemini'
  | 'zodiac_cancer'
  | 'zodiac_leo'
  | 'zodiac_virgo'
  | 'zodiac_libra'
  | 'zodiac_scorpio'
  | 'zodiac_sagittarius'
  | 'zodiac_capricorn'
  | 'zodiac_aquarius'
  | 'zodiac_pisces'
  | 'galaxy_nebula';

export type RoomKind = 'start' | 'combat' | 'shop' | 'treasure' | 'boss';

export interface ClassSkillDef {
  slot: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  desc: string;
  cooldown: number;
  keyLabel: 'E' | 'Q' | 'R' | 'F';
}

export interface WeaponDef {
  id: WeaponClassId;
  name: string;
  roleLabel: string;
  skillName: string;
  skillDesc: string;
  passiveDesc: string;
  skillCooldown: number;
  dashCooldown: number;
  speedMult: number;
  bonusHp: number;
  accent: string;
  shortTag: string;
  skills: [ClassSkillDef, ClassSkillDef, ClassSkillDef, ClassSkillDef];
}

export type AppScreen =
  | 'INTRO'
  | 'LANDING'
  | 'TITLE_MENU'
  | 'HERO_SETUP'
  | 'PLAYING'
  | 'PAUSED'
  | 'BOON_DRAFT'
  | 'STAGE_TRANSITION'
  | 'GAME_OVER'
  | 'VICTORY';

export type StageKey =
  | 'ironDungeon'
  | 'mechaBoss'
  | 'voidDungeon'
  | 'voidBoss'
  | 'oniDungeon'
  | 'oniBoss'
  | 'eclipseBoss'
  | 'invaderBoss';

export type BossType = 'mecha' | 'void' | 'oni' | 'eclipse' | 'invader';

export type EnemyType =
  | 'bouncer'
  | 'charger'
  | 'splitter'
  | 'mini_spark'
  | 'void_stalker'
  | 'oni_acolyte';

export type RelicType = 'overdrive' | 'shield' | 'magnet' | 'nova';

export type BoonId =
  | 'phantom_step'
  | 'vampiric_edge'
  | 'twin_spark'
  | 'aegis_core'
  | 'berserker_blade'
  | 'blade_magnet';

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  codename: string;
  role: string;
  passiveName: string;
  passiveDesc: string;
  skillName: string;
  skillDesc: string;
  skillCooldown: number;
  dashCooldown: number;
  baseSpeed: number;
  bonusHp: number;
  accent: string;
  skills: [ClassSkillDef, ClassSkillDef, ClassSkillDef, ClassSkillDef];
}

export interface BoonDef {
  id: BoonId;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
  icon: string;
}

export interface ColorOption {
  hex: string;
  name: string;
  glow: string;
}

export interface DifficultyConfig {
  key: DifficultyKey;
  label: string;
  baseMaxHp: number;
  damageMultiplier: number;
  mechaHP: number;
  mechaPhase2HP: number;
  bossHP: number;
  phase2HP: number;
  oniHP: number;
  oniPhase2HP: number;
  eclipseHP: number;
  eclipsePhase2HP: number;
  invaderHP: number;
  scoreMultiplier: number;
  bulletSpeedMult: number;
  cadenceMult: number;
  color: string;
  borderColor: string;
  summary: string;
}

export interface PlayerControls {
  up: string;
  down: string;
  left: string;
  right: string;
  dash: string;
  ability: string;
  skill2: string;
  skill3: string;
  skill4: string;
  potion: string;
  bag: string;
}

export interface ControlsConfig {
  p1: PlayerControls;
  p2: PlayerControls;
}

export interface DashTrailPoint {
  x: number;
  y: number;
  alpha: number;
  color: string;
  angle: number;
}

export interface SkillScrollItem {
  id: number;
  targetWeapon: WeaponClassId;
  skillSlot: 2 | 3 | 4;
  quantity?: number;
}

export type ChestRarity = 'small' | 'epic' | 'legendary' | 'mythical';

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical';

export interface LootItem {
  uid: number;
  templateId: string;
  name: string;
  rarity: LootRarity;
  soulValue: number;
  icon: string;
  desc: string;
  quantity?: number;
}

export const RECALL_SHARDS_REQUIRED = 10;

export function computeRecallYieldMultiplier(shardsUsed: number): number {
  const clamped = Math.max(1, Math.min(RECALL_SHARDS_REQUIRED, Math.round(shardsUsed)));
  return clamped / RECALL_SHARDS_REQUIRED;
}

export function normalizeRelicQualities(relicCount: number, qualities?: number[]): number[] {
  const count = Math.max(0, Math.floor(relicCount || 0));
  const out: number[] = [];
  if (Array.isArray(qualities)) {
    for (let i = 0; i < Math.min(count, qualities.length); i++) {
      const q = Math.max(1, Math.min(RECALL_SHARDS_REQUIRED, Math.round(qualities[i] || RECALL_SHARDS_REQUIRED)));
      out.push(q);
    }
  }
  while (out.length < count) {
    out.push(RECALL_SHARDS_REQUIRED);
  }
  return out;
}

export interface ChestLootEntry {
  id: number;
  ownerId: PlayerId;
  ownerName: string;
  kind: 'loot' | 'weapon' | 'skill_scroll' | 'recall_relic' | 'recall_shard' | 'potion';
  claimed: boolean;
  lootItem?: LootItem;
  weaponId?: Exclude<WeaponId, 'none'>;
  targetWeapon?: WeaponClassId;
  skillSlot?: 2 | 3 | 4;
  shardCount?: number;
}

export interface GroundLootDrop {
  id: number;
  lootItem?: LootItem;
  recallRelic?: boolean;
  relicQuality?: number;
  recallShard?: boolean;
  shardCount?: number;
  x: number;
  y: number;
  bob: number;
  lockTimer: number;
}

export const MAX_INVENTORY_SLOTS = 40;
export const MAX_LOOT_BAG_SLOTS = MAX_INVENTORY_SLOTS;

export function getDifficultyLootMultiplier(difficulty: DifficultyKey): number {
  switch (difficulty) {
    case 'easy':
      return 0.5;
    case 'medium':
      return 1.0;
    case 'hard':
      return 1.45;
    case 'cataclysm':
      return 2.0;
    default:
      return 1.0;
  }
}

export const LOOT_RARITY_META: Record<
  LootRarity,
  { label: string; color: string; border: string; bg: string; order: number }
> = {
  common: { label: 'Common', color: '#cbd5e1', border: '#64748b', bg: 'rgba(51,65,85,0.35)', order: 1 },
  uncommon: { label: 'Uncommon', color: '#34d399', border: '#10b981', bg: 'rgba(6,78,59,0.38)', order: 2 },
  rare: { label: 'Rare', color: '#38bdf8', border: '#0ea5e9', bg: 'rgba(12,74,110,0.42)', order: 3 },
  epic: { label: 'Epic', color: '#c084fc', border: '#a855f7', bg: 'rgba(88,28,135,0.45)', order: 4 },
  legendary: { label: 'Legendary', color: '#fbbf24', border: '#f59e0b', bg: 'rgba(120,53,15,0.48)', order: 5 },
  mythical: { label: 'Mythical', color: '#fb7185', border: '#f43f5e', bg: 'rgba(136,19,55,0.52)', order: 6 },
};

export interface LootTemplateDef {
  id: string;
  name: string;
  rarity: LootRarity;
  soulValue: number;
  icon: string;
  desc: string;
}

export const LOOT_CATALOG: LootTemplateDef[] = [
  { id: 'rusted_coin', name: 'Rusted Ash Coin', rarity: 'common', soulValue: 16, icon: '🪙', desc: 'Corroded currency from outer crypts.' },
  { id: 'bone_idol', name: 'Carved Bone Totem', rarity: 'common', soulValue: 18, icon: '🦴', desc: 'A dull relic left behind by fallen vanguard.' },
  { id: 'iron_buckle', name: 'Tarnished Iron Crest', rarity: 'common', soulValue: 20, icon: '🛡️', desc: 'Dented badge salvaged from iron sentries.' },
  { id: 'crypt_tallow', name: 'Ember WAX Candle', rarity: 'common', soulValue: 22, icon: '🕯️', desc: 'Still faintly warm with ashflame.' },
  { id: 'silver_ring', name: 'Silver Bandit Band', rarity: 'uncommon', soulValue: 36, icon: '💍', desc: 'Polished silver ring sought by soul brokers.' },
  { id: 'gilded_vial', name: 'Gilded Quicksilver Vial', rarity: 'uncommon', soulValue: 42, icon: '⚗️', desc: 'Sealed alchemical flask brimming with sheen.' },
  { id: 'obsidian_fang', name: 'Obsidian Hound Fang', rarity: 'uncommon', soulValue: 46, icon: '🗡️', desc: 'Razor-edged trophy from vault prowlers.' },
  { id: 'jade_talisman', name: 'Venomjade Talisman', rarity: 'uncommon', soulValue: 50, icon: '🧿', desc: 'Hums softly when held near dungeon portals.' },
  { id: 'azure_crest', name: 'Azure Arcane Sigil', rarity: 'rare', soulValue: 82, icon: '💠', desc: 'Crystalline rune forged in astral fire.' },
  { id: 'blood_medallion', name: 'Bloodstone Medallion', rarity: 'rare', soulValue: 94, icon: '🩸', desc: 'Crimson gem cut by crimson warlocks.' },
  { id: 'sovereign_goblet', name: 'Sovereign Chalice', rarity: 'rare', soulValue: 105, icon: '🏆', desc: 'Heavy ceremonial cup veined with gold.' },
  { id: 'voidshard_seal', name: 'Voidshard Seal', rarity: 'rare', soulValue: 115, icon: '🔮', desc: 'Refracts faint echoes of Abyssal rifts.' },
  { id: 'ash_crown', name: 'Crown of Forgotten Ash', rarity: 'epic', soulValue: 175, icon: '👑', desc: 'Regalia worn by ancient citadel wardens.' },
  { id: 'star_astrolabe', name: 'Astral Star-Astrolabe', rarity: 'epic', soulValue: 195, icon: '🧭', desc: 'Brass celestial dial aligned to Eclipse stars.' },
  { id: 'seraph_feather', name: 'Seraphic Pinion', rarity: 'epic', soulValue: 215, icon: '🪽', desc: 'Luminous plume impervious to dungeon rot.' },
  { id: 'oni_horn', name: 'Abyssal Demon Horn', rarity: 'epic', soulValue: 235, icon: '🔱', desc: 'Radiates oppressive oni heat.' },
  { id: 'solaris_diadem', name: 'Solaris Imperial Diadem', rarity: 'legendary', soulValue: 360, icon: '☀️', desc: 'Blazing royal circlet prized above all gold.' },
  { id: 'void_heart', name: 'Eternal Void Heart', rarity: 'legendary', soulValue: 400, icon: '💜', desc: 'A pulsing singularity suspended in crystal.' },
  { id: 'shogun_mask', name: 'Yamata Shogun Mempo', rarity: 'legendary', soulValue: 430, icon: '👹', desc: 'Lacquered war mask of the Storm Lord.' },
  { id: 'archon_core', name: 'Aegis Archon Core', rarity: 'legendary', soulValue: 460, icon: '💎', desc: 'Pure condensed bastion energy.' },
  { id: 'eclipse_crown', name: 'Primordial Eclipse Crown', rarity: 'mythical', soulValue: 740, icon: '🌑', desc: 'Mythic twin-halo crown of Solaris & Lunaris.' },
  { id: 'godslayer_shard', name: 'Celestial God-Slayer Shard', rarity: 'mythical', soulValue: 820, icon: '✨', desc: 'Priceless astral fragment coveted by collectors.' },
  { id: 'soul_phylactery', name: 'Sovereign Soul Phylactery', rarity: 'mythical', soulValue: 920, icon: '🏺', desc: 'Brimming with ancient immortal soullight.' },
];

export interface Player {
  id: PlayerId;
  name: string;
  isBot?: boolean;
  heroClass: HeroClassId;
  weapon: WeaponId;
  cosmeticId?: CosmeticId | null;
  skillEffectId?: SkillEffectId | null;
  scrollBag: SkillScrollItem[];
  lootBag: LootItem[];
  recallRelics: number;
  recallRelicQualities?: number[];
  recallShards: number;
  potions: number;
  potionCooldownTimer: number;
  swapCooldownTimer: number;
  coins: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  size: number;
  speed: number;
  color: string;
  hasKnife: boolean;
  state: 'alive' | 'down' | 'spectator';
  reviveProgress: number;
  invulnerable: boolean;
  inSafeZone: boolean;
  safeZoneClosed: boolean;
  dashReady: boolean;
  dashTime: number;
  dashCooldown: number;
  dashImmune: boolean;
  dashTrail: DashTrailPoint[];
  dashTimeLeft: number;
  dashCooldownTimer: number;
  postDashInvulnerability: number;
  hp: number;
  maxHp: number;
  bonusMaxHp: number;
  dash2Ready: boolean;
  dash2CooldownTimer: number;
  dash2Active: boolean;
  usingDash2: boolean;
  invulnFrames: number;
  _lastDashPressed: boolean;
  _lastAbilityPressed: boolean;
  _lastSkill2Pressed: boolean;
  _lastSkill3Pressed: boolean;
  _lastSkill4Pressed: boolean;
  _lastPotionPressed: boolean;
  // Class / Weapon active skills (slot 1 unlocked on pickup; slots 2, 3, 4 unlocked via specific Scrolls)
  unlockedSkillTier: number;
  learnedSkills: Partial<Record<WeaponClassId, number[]>>;
  skillLevels?: Partial<Record<WeaponClassId, [number, number, number, number]>>;
  skillCooldowns: [number, number, number, number];
  skillMaxCooldowns: [number, number, number, number];
  weaponCooldowns?: Partial<Record<WeaponClassId, [number, number, number, number]>>;
  tankShieldReady?: boolean;
  abilityReady: boolean;
  abilityCooldown: number;
  abilityCooldownTimer: number;
  cloakTimer: number;
  empoweredStrike: boolean;
  shieldRegenTimer: number;
  bladeHealCd: number;
  whirlwindTimer: number;
  fortifyTimer: number;
  frontShieldTimer: number;
  bloodlustTimer: number;
  chargeTimer: number;
  critBuffTimer: number;
  berserkTimer: number;
  assassinUltCharges: number;
  assassinUltTimer: number;
  assassinUltBladeGranted?: boolean;
  aimAngle?: number;
  // Status & buffs
  sealed: boolean;
  sealTimer: number;
  hasShield: boolean;
  overdriveTimer: number;
  magnetTimer: number;
  grazedIds: Set<number>;
  nearbyChestId?: number | null;
  dashDirX: number;
  dashDirY: number;
  animTime: number;
  attackAnimTimer?: number;
  hurtAnimTimer?: number;
  cleanDodgeFailed: boolean;
  stats?: PlayerMatchStats;
}

export interface PlayerProjectile {
  uid: number;
  ownerId: PlayerId;
  kind:
    | 'crescent'
    | 'cataclysm'
    | 'arc_bolt'
    | 'ranger_arrow'
    | 'sniper_arrow'
    | 'shadow_kunai'
    | 'frost_shard';
  x: number;
  y: number;
  dx: number;
  dy: number;
  angle: number;
  radius: number;
  color: string;
  lifetime: number;
  pierce: number;
  bossDamage?: number;
  skillDamageMult?: number;
  effectId?: SkillEffectId | null;
  startX?: number;
  startY?: number;
  spawnTag?: string;
}

export interface SkillZone {
  id: number;
  ownerId: PlayerId;
  kind:
    | 'holy_ground'
    | 'frost_trap'
    | 'arrow_rain'
    | 'sanctuary_dome'
    | 'aegis_beacon'
    | 'shadow_slash_trail'
    | 'tank_vacuum';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  timer: number;
  maxTimer: number;
  tickTimer: number;
  triggered?: boolean;
  damageMult?: number;
  color: string;
  effectId?: SkillEffectId | null;
}

export interface VoidDecoy {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  color: string;
  ownerId: PlayerId;
  effectId?: SkillEffectId | null;
}

export interface TelegraphLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  timer: number;
  maxTimer: number;
  width: number;
  color: string;
  kind: 'railgun' | 'katana' | 'void_rift';
  triggered: boolean;
}

export interface Knife {
  x: number;
  y: number;
  size: number;
  color: string;
  owner: PlayerId;
  bobPhase: number;
  luckyTimer?: number;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  size: number;
  speed: number;
  dx: number;
  dy: number;
  rotation: number;
  hp?: number;
  maxHp?: number;
  isElite?: boolean;
  hitFlashTimer?: number;
  stunTimer?: number;
  chargeState?: 'roam' | 'telegraph' | 'lunge';
  chargeTimer?: number;
  chargeTargetX?: number;
  chargeTargetY?: number;
  blinkTimer?: number;
  alpha?: number;
  shootTimer?: number;
  bladeOnly?: boolean;
}

export interface InvaderHandState {
  side: 'left' | 'right';
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  state: 'idle' | 'telegraph' | 'slam' | 'recover';
  timer: number;
  maxTimer: number;
  slamRadius: number;
}

export type BossChannelKind =
  | 'interrupt'
  | 'siege_beam'
  | 'cursed_floor'
  | 'gravity_storm'
  | 'hunter_mark'
  | 'bow_weakpoint'
  | 'emp_interrupt'
  | 'cursed_miasma'
  | 'iron_carapace'
  | 'abyss_tether'
  | 'demon_seal_purge'
  | 'meteor_soak'
  | 'obsidian_phalanx'
  | 'mirage_ambush'
  | 'sky_battery'
  | 'blood_curse'
  | 'invader_summons';

export type BossVariantId =
  | 'mecha_bastion'
  | 'mecha_overclock'
  | 'mecha_breaker'
  | 'mecha_triad'
  | 'void_reaper'
  | 'void_snare'
  | 'void_blight'
  | 'void_choir'
  | 'oni_shogun'
  | 'oni_tempest'
  | 'oni_huntsman'
  | 'oni_warlord'
  | 'eclipse_bastion'
  | 'eclipse_twilight'
  | 'eclipse_judgement'
  | 'eclipse_cataclysm'
  | 'invader_krax';

export interface BossVariantDef {
  id: BossVariantId;
  bossType: BossType;
  stage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss' | 'invaderBoss';
  name: string;
  shortName: string;
  subtitle: string;
  suggestedWeapons: WeaponClassId[];
  suggestedLabel: string;
  mechanicSummary: string;
  hardshipNote: string;
  channelPool: BossChannelKind[];
  accent: string;
}

export const BOSS_VARIANTS: BossVariantDef[] = [
  // === MECHA VARIANTS (4) ===
  {
    id: 'mecha_bastion',
    bossType: 'mecha',
    stage: 'mechaBoss',
    name: 'IRON DESTROYER · BASTION MK-I',
    shortName: 'MK-I BASTION',
    subtitle: 'Molten Siege, Blood Curse & Miasma',
    suggestedWeapons: ['tank_shield', 'holy_staff'],
    suggestedLabel: 'Tank + Holy Staff',
    mechanicSummary: 'Floods floor in lava except 1 safe island & fires Apocalypse Cones for Tank Shield while Holy Staff purifies Miasma & Blood Curse.',
    hardshipNote: 'Without Tank/Holy Staff, barrage cones, Blood Curse, and plague ticks overwhelm fast.',
    channelPool: ['cursed_floor', 'cursed_miasma', 'siege_beam', 'blood_curse'],
    accent: '#38bdf8',
  },
  {
    id: 'mecha_overclock',
    bossType: 'mecha',
    stage: 'mechaBoss',
    name: 'IRON DESTROYER · OVERCLOCK MK-II',
    shortName: 'MK-II OVERCLOCK',
    subtitle: 'Sky Battery, Core & Shadow EMP',
    suggestedWeapons: ['ranger_bow', 'assassin_blades'],
    suggestedLabel: 'Bow + Assassin',
    mechanicSummary: 'Exposes an Overheated Core & Sky Batteries for 3x Bow damage while firing EMP & Mirage Counter phases broken by Assassin skills.',
    hardshipNote: 'Without Bow/Assassin, melee shocks punish close hits and EMP requires heavy skill bursts.',
    channelPool: ['bow_weakpoint', 'emp_interrupt', 'sky_battery', 'mirage_ambush'],
    accent: '#34d399',
  },
  {
    id: 'mecha_breaker',
    bossType: 'mecha',
    stage: 'mechaBoss',
    name: 'IRON DESTROYER · SIEGEBREAKER MK-III',
    shortName: 'MK-III BREAKER',
    subtitle: 'Obsidian Phalanx, Carapace & Sniper Lock',
    suggestedWeapons: ['warrior_greatsword', 'tank_shield'],
    suggestedLabel: 'Greatsword + Tank',
    mechanicSummary: 'Cycles Iron Carapace & 75%-armor Obsidian Phalanx shattered 3x faster by Greatsword while Tank guards Siege Cones & Sniper Locks.',
    hardshipNote: 'Without Greatsword/Tank, basic blades bounce off Phalanx armor and beams hit hard.',
    channelPool: ['iron_carapace', 'siege_beam', 'obsidian_phalanx', 'hunter_mark'],
    accent: '#ef4444',
  },
  {
    id: 'mecha_triad',
    bossType: 'mecha',
    stage: 'mechaBoss',
    name: 'IRON DESTROYER · TITAN TRIAD MK-IV',
    shortName: 'MK-IV TRIAD',
    subtitle: 'Full Squad Fortress Protocol',
    suggestedWeapons: ['tank_shield', 'ranger_bow', 'holy_staff'],
    suggestedLabel: 'Tank + Bow + Staff',
    mechanicSummary: '3-role encounter! Tank guards Safe Island, Bow snipes Core & Sky Batteries (3x), and Holy Staff purifies Miasma & Blood Curse.',
    hardshipNote: 'Designed for full parties — missing Tank, Bow, or Staff makes phases much more punishing.',
    channelPool: ['cursed_floor', 'bow_weakpoint', 'cursed_miasma', 'sky_battery', 'blood_curse'],
    accent: '#fbbf24',
  },
  // === VOID VARIANTS (4) ===
  {
    id: 'void_reaper',
    bossType: 'void',
    stage: 'voidBoss',
    name: 'VOID PHANTOM · REAPER',
    shortName: 'REAPER PROTOCOL',
    subtitle: 'Execution Lock, Mirage & Rift Pulse',
    suggestedWeapons: ['tank_shield', 'assassin_blades'],
    suggestedLabel: 'Tank + Assassin',
    mechanicSummary: 'Fires Execution Locks & Gravity Storms guarded by Tank Shield while unleashing Void EMP & Mirage Counters broken by Assassin skills.',
    hardshipNote: 'Without Tank/Assassin, basic hits get parried on Mirage and EMP hits the whole squad.',
    channelPool: ['hunter_mark', 'emp_interrupt', 'gravity_storm', 'mirage_ambush'],
    accent: '#a855f7',
  },
  {
    id: 'void_snare',
    bossType: 'void',
    stage: 'voidBoss',
    name: 'VOID PHANTOM · SNARE',
    shortName: 'SNARE PROTOCOL',
    subtitle: 'Rift Battery, Phalanx & Carapace',
    suggestedWeapons: ['ranger_bow', 'warrior_greatsword'],
    suggestedLabel: 'Bow + Greatsword',
    mechanicSummary: 'Alternates distant Rift Core & Sky Batteries (3x Bow) with Void Carapace & Obsidian Phalanx shattered by Greatsword cleaves.',
    hardshipNote: 'Without Bow/Greatsword, 75%-armor Phalanx & Shock Cores stall party damage.',
    channelPool: ['bow_weakpoint', 'iron_carapace', 'sky_battery', 'obsidian_phalanx'],
    accent: '#c084fc',
  },
  {
    id: 'void_blight',
    bossType: 'void',
    stage: 'voidBoss',
    name: 'VOID PHANTOM · BLIGHTWEAVER',
    shortName: 'BLIGHT PROTOCOL',
    subtitle: 'Abyssal Curse, Miasma & Mirage EMP',
    suggestedWeapons: ['holy_staff', 'assassin_blades'],
    suggestedLabel: 'Holy Staff + Assassin',
    mechanicSummary: 'Spreads Abyssal Miasma & Blood Curse purified by Holy Staff while Assassin skills break Void EMP & Mirage Ambush counters.',
    hardshipNote: 'Without Holy Staff/Assassin, curses tick relentlessly and basic hits trigger Mirage parries.',
    channelPool: ['cursed_miasma', 'emp_interrupt', 'blood_curse', 'mirage_ambush'],
    accent: '#e879f9',
  },
  {
    id: 'void_choir',
    bossType: 'void',
    stage: 'voidBoss',
    name: 'VOID PHANTOM · ABYSSAL CHOIR',
    shortName: 'CHOIR PROTOCOL',
    subtitle: '3-Role Execution, Battery & Mirage',
    suggestedWeapons: ['tank_shield', 'ranger_bow', 'assassin_blades'],
    suggestedLabel: 'Tank + Bow + Assassin',
    mechanicSummary: '3-role assault! Tank intercepts Execution Lock, Bow burns Core & Sky Batteries (3x), and Assassin cancels EMP & Mirage Ambush.',
    hardshipNote: 'Missing a suggested role increases pressure during overlapped execution phases.',
    channelPool: ['hunter_mark', 'bow_weakpoint', 'emp_interrupt', 'sky_battery', 'mirage_ambush'],
    accent: '#38bdf8',
  },
  // === ONI VARIANTS (4) ===
  {
    id: 'oni_shogun',
    bossType: 'oni',
    stage: 'oniBoss',
    name: 'YAMATA-ONI · SHOGUN',
    shortName: 'CRIMSON SHOGUN',
    subtitle: 'Molten Arena, Meteor & Blood Curse',
    suggestedWeapons: ['tank_shield', 'holy_staff'],
    suggestedLabel: 'Tank + Holy Staff',
    mechanicSummary: 'Scorches the floor around 1 safe island & drops Meteor Soaks for Tank Aegis while Holy Staff purifies Demon Miasma & Blood Curse.',
    hardshipNote: 'Without Tank/Holy Staff, Blood Curse drain and 68 DMG meteors punish mistakes heavily.',
    channelPool: ['cursed_floor', 'cursed_miasma', 'meteor_soak', 'blood_curse'],
    accent: '#f97316',
  },
  {
    id: 'oni_tempest',
    bossType: 'oni',
    stage: 'oniBoss',
    name: 'YAMATA-ONI · TEMPEST',
    shortName: 'TEMPEST BLADE',
    subtitle: 'Demon Phalanx, Mirage & Calamity EMP',
    suggestedWeapons: ['assassin_blades', 'warrior_greatsword'],
    suggestedLabel: 'Assassin + Greatsword',
    mechanicSummary: 'Fires Demon EMP & Mirage Counters broken by Assassin skills while Greatsword shatters Oni Carapace & Obsidian Phalanx.',
    hardshipNote: 'Without Assassin/Greatsword, armored shells deflect basic hits and Mirage parries melee.',
    channelPool: ['emp_interrupt', 'iron_carapace', 'mirage_ambush', 'obsidian_phalanx'],
    accent: '#ef4444',
  },
  {
    id: 'oni_huntsman',
    bossType: 'oni',
    stage: 'oniBoss',
    name: 'YAMATA-ONI · IRONBOW SHINOBI',
    shortName: 'ONI HUNTSMAN',
    subtitle: 'Third-Eye Core, Sky Battery & Siege',
    suggestedWeapons: ['ranger_bow', 'tank_shield'],
    suggestedLabel: 'Bow + Tank',
    mechanicSummary: 'Opens Third-Eye Core & Sky Batteries for 3x Bow snipes between Hellfire Siege Cones & Sniper Locks guarded by Tank Shield.',
    hardshipNote: 'Without Bow/Tank, dodging dense siege lanes while shattering batteries is tough.',
    channelPool: ['bow_weakpoint', 'siege_beam', 'sky_battery', 'hunter_mark'],
    accent: '#34d399',
  },
  {
    id: 'oni_warlord',
    bossType: 'oni',
    stage: 'oniBoss',
    name: 'YAMATA-ONI · DEMON WARLORD',
    shortName: 'ONI WARLORD',
    subtitle: '3-Role Heavy Brawl',
    suggestedWeapons: ['tank_shield', 'warrior_greatsword', 'holy_staff'],
    suggestedLabel: 'Tank + Sword + Staff',
    mechanicSummary: '3-role war! Tank neutralizes Meteor Soaks, Greatsword cracks Carapace & Phalanx (3x), and Holy Staff purges Miasma & Blood Curse.',
    hardshipNote: 'Built for multi-player squads — missing sustain or armor break stretches the fight.',
    channelPool: ['meteor_soak', 'iron_carapace', 'cursed_miasma', 'obsidian_phalanx', 'blood_curse'],
    accent: '#fb923c',
  },
  // === ECLIPSE VARIANTS (4) ===
  {
    id: 'eclipse_bastion',
    bossType: 'eclipse',
    stage: 'eclipseBoss',
    name: 'SOLARIS & LUNARIS · AEGIS',
    shortName: 'ECLIPSE AEGIS',
    subtitle: 'Astral Siege, Meteor & Blood Curse',
    suggestedWeapons: ['tank_shield', 'holy_staff'],
    suggestedLabel: 'Tank + Holy Staff',
    mechanicSummary: 'Unleashes Solar Siege Cones & Meteor Soaks blocked by Tank Aegis while Holy Staff heals & cleanses Miasma & Blood Curse.',
    hardshipNote: 'Without Tank/Holy Staff, dense astral salvoes and Blood Curse drain test survivability.',
    channelPool: ['siege_beam', 'cursed_miasma', 'meteor_soak', 'blood_curse'],
    accent: '#fbbf24',
  },
  {
    id: 'eclipse_twilight',
    bossType: 'eclipse',
    stage: 'eclipseBoss',
    name: 'SOLARIS & LUNARIS · TWILIGHT',
    shortName: 'TWILIGHT CORE',
    subtitle: 'Astral Battery, Mirage & Supernova',
    suggestedWeapons: ['ranger_bow', 'assassin_blades'],
    suggestedLabel: 'Bow + Assassin',
    mechanicSummary: 'Opens Astral Core & Sky Batteries weak to Bow 3x arrows while Assassin skills break Supernovas & Shadow Mirage Counters.',
    hardshipNote: 'Without Bow/Assassin, Supernovas & Mirage Ambush demand multi-hit skill bursts.',
    channelPool: ['bow_weakpoint', 'emp_interrupt', 'sky_battery', 'mirage_ambush'],
    accent: '#38bdf8',
  },
  {
    id: 'eclipse_judgement',
    bossType: 'eclipse',
    stage: 'eclipseBoss',
    name: 'SOLARIS & LUNARIS · JUDGEMENT',
    shortName: 'JUDGEMENT',
    subtitle: 'Obsidian Phalanx, Carapace & Blight',
    suggestedWeapons: ['warrior_greatsword', 'holy_staff'],
    suggestedLabel: 'Greatsword + Staff',
    mechanicSummary: 'Forges Celestial Carapace & Obsidian Phalanx broken 3x faster by Greatsword while Holy Staff purifies Miasma & Blood Curse.',
    hardshipNote: 'Without Greatsword/Staff, 75%-armor Phalanx shrugs off light hits while curses tick.',
    channelPool: ['iron_carapace', 'cursed_miasma', 'obsidian_phalanx', 'blood_curse'],
    accent: '#f43f5e',
  },
  {
    id: 'eclipse_cataclysm',
    bossType: 'eclipse',
    stage: 'eclipseBoss',
    name: 'SOLARIS & LUNARIS · CATACLYSM',
    shortName: 'CATACLYSM',
    subtitle: '3-Role Final Sovereign Trial',
    suggestedWeapons: ['tank_shield', 'ranger_bow', 'assassin_blades'],
    suggestedLabel: 'Tank + Bow + Assassin',
    mechanicSummary: '3-role finale! Tank shields Meteor Soaks, Bow obliterates Core & Sky Batteries (3x), and Assassin cancels Supernova & Mirage.',
    hardshipNote: 'All-star finale — without suggested counters, coordination and skill timing must be sharp.',
    channelPool: ['meteor_soak', 'bow_weakpoint', 'emp_interrupt', 'sky_battery', 'mirage_ambush'],
    accent: '#fde047',
  },
  // === FLOOR INVADER (ANTI-LOOT-ABUSE AMBUSH BOSS) ===
  {
    id: 'invader_krax',
    bossType: 'invader',
    stage: 'invaderBoss',
    name: 'DREAD WARDEN KRAX · FLOOR INVADER',
    shortName: 'INVADER KRAX',
    subtitle: 'Chain Maces, Eye Sweeps, Twin Slams & Blade-Only Summons',
    suggestedWeapons: ['warrior_greatsword', 'assassin_blades'],
    suggestedLabel: 'Any + Blade Orbs',
    mechanicSummary: 'Relentless floor-greed executioner! Unleashes Twin Hand Slams, Optic Laser Sweeps, Spinning Chain Maces, Meteor Barrages, and Blade-Only Bouncers that shield him until slain with Blade Orbs.',
    hardshipNote: 'Summoned Bouncers ignore all skills — ONLY Blade Orbs destroy them and shatter Krax’s Ward!',
    channelPool: ['invader_summons'],
    accent: '#f43f5e',
  },
];

export interface Boss {
  x: number;
  y: number;
  size: number;
  health: number;
  maxHealth: number;
  state: 'comic_intro' | 'phase_transition' | 'idle' | 'telegraph' | 'attacking' | 'weakened' | 'dead';
  stateTimer: number;
  attackPattern: string;
  attackLabel: string;
  attackTimer: number;
  targetX: number;
  targetY: number;
  animationTimer: number;
  pulseSize: number;
  rotationAngle: number;
  flashIntensity: number;
  weakenedHits: number;
  maxWeakenedHits: number;
  entryPhase: number;
  originalY: number;
  shakeIntensity: number;
  phase: 1 | 2;
  attacksBeforeVulnerable: number;
  attacksNeeded: number;
  posture: number;
  maxPosture: number;
  postureDecayGrace: number;
  postureUnlocked: boolean;
  wallDirection: { isHorizontal: boolean; startX?: number; dirX?: number; startY?: number; dirY?: number } | null;
  variantId?: BossVariantId;
  channelKind?: BossChannelKind | null;
  channelTimer?: number;
  channelMaxTimer?: number;
  channelHits?: number;
  channelHitsNeeded?: number;
  channelLabel?: string;
  channelSafeX?: number;
  channelSafeY?: number;
  channelSafeR?: number;
  channelAngle?: number;
  channelTargetPlayerId?: PlayerId;
  channelTetherPair?: [PlayerId, PlayerId];
  channelNodes?: { x: number; y: number; r: number; activated: boolean }[];
  channelSeqCount?: number;
}

export interface BossProjectile {
  uid: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  speed: number;
  color: string;
  damage?: number;
  shape?: 'orb' | 'shard' | 'ember' | 'missile' | 'lance';
  type?: 'normal' | 'boomerang' | 'mine' | 'homing' | 'teleporter' | 'phantom_clone';
  age?: number;
  turnTime?: number;
  returned?: boolean;
  timer?: number;
  armed?: boolean;
  warningTime?: number;
  lifetime?: number;
  homingStr?: number;
  teleportTimer?: number;
  teleported?: boolean;
  stunTimer?: number;
  chaseSpeed?: number;
  canDamage?: boolean;
  invulnerabilityTimer?: number;
  shootTimer?: number;
  shootInterval?: number;
  spawnInvulnerability?: number;
}

export interface Medkit {
  x: number;
  y: number;
  size: number;
  bob: number;
}

export interface RelicDrop {
  id: number;
  type: RelicType;
  x: number;
  y: number;
  size: number;
  lifetime: number;
  bob: number;
}

export interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  alpha: number;
  color: string;
  size: number;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  alpha: number;
  lifetime: number;
  timer: number;
  effectId?: SkillEffectId | null;
}

export interface FloatingText {
  x: number;
  y: number;
  dy: number;
  text: string;
  color: string;
  alpha: number;
  lifetime: number;
  scale: number;
}

export interface DeathEffect {
  type: 'shockwave' | 'particle' | 'zodiac_stamp' | 'zodiac_link';
  x: number;
  y: number;
  radius?: number;
  maxRadius?: number;
  dx?: number;
  dy?: number;
  size?: number;
  alpha: number;
  color: string;
  lifetime: number;
  maxLifetime?: number;
  effectId?: SkillEffectId | null;
  targetX?: number;
  targetY?: number;
}

export interface ComicSlash {
  x: number;
  y: number;
  angle: number;
  length: number;
  alpha: number;
  lifetime: number;
  timer: number;
  thickness: number;
}

export interface VoidRift {
  x: number;
  y: number;
  size: number;
  maxSize: number;
  alpha: number;
  rotation: number;
  growthRate: number;
}

export interface EnergyWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
  color: string;
  effectId?: SkillEffectId | null;
}

export interface HollowBeamEffect {
  id: number;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  color: string;
  effectId?: SkillEffectId | null;
}

export interface VoidTentacle {
  baseAngle: number;
  segments: number;
  segLength: number;
  waveOffset: number;
  waveSpeed: number;
  thickness: number;
  extendFactor: number;
  extending: boolean;
  retractTimer: number;
  damageEnabled: boolean;
  color: string;
  glowColor: string;
}

export interface OniShrine {
  x: number;
  y: number;
  size: number;
  active: boolean;
  health: number;
  maxHealth: number;
  index: number;
}

export interface OniCursedZone {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  growthRate: number;
  alpha: number;
  lifetime: number;
  color: string;
  damageTimer: number;
  telegraphTimer?: number;
  maxTelegraphTimer?: number;
  detonateProjCount?: number;
  detonateProjSpeed?: number;
  detonateProjColor?: string;
  detonateProjDamage?: number;
}

export interface OniSpiritBomb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxSpeed: number;
  homingStr: number;
  lifetime: number;
}

export interface EclipseBeacon {
  x: number;
  y: number;
  radius: number;
  role: 'solar' | 'lunar' | 'solo';
  ownerId: PlayerId | null;
  active: boolean;
  occupied: boolean;
}

export interface EclipsePylon {
  x: number;
  y: number;
  size: number;
  hp: number;
  maxHp: number;
  role: 'solar' | 'lunar' | 'solo';
  active: boolean;
  rekindleTimer: number;
}

export interface EclipsePrison {
  targetPlayerId: PlayerId;
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
}

export interface EclipseMirror {
  role: 'solar' | 'lunar';
  ownerId: PlayerId;
  x: number;
  y: number;
  radius: number;
  charge: number;
  locked: boolean;
}

export interface ChestDrop {
  id: number;
  x: number;
  y: number;
  size: number;
  opened: boolean;
  openAnim: number;
  lootSpawned?: boolean;
  rarity: ChestRarity;
  rewardKind: 'coins' | 'weapon' | 'treasure';
  coinsTotal?: number;
  weaponId?: Exclude<WeaponId, 'none'>;
  bonusPotions?: number;
  bonusScrollWeapon?: WeaponClassId;
  bonusScrollSlot?: 2 | 3 | 4;
  entries?: ChestLootEntry[];
}

export interface WeaponDrop {
  id: number;
  weaponId: Exclude<WeaponId, 'none'>;
  x: number;
  y: number;
  size: number;
  bob: number;
  swapLockTimer: number;
  popTimer?: number;
  popDuration?: number;
  popFromX?: number;
  popFromY?: number;
  popArcHeight?: number;
}

export interface SkillScrollDrop {
  id: number;
  targetWeapon: WeaponClassId;
  skillSlot: 2 | 3 | 4;
  x: number;
  y: number;
  size: number;
  bob: number;
  lockTimer: number;
  popTimer?: number;
  popDuration?: number;
  popFromX?: number;
  popFromY?: number;
  popArcHeight?: number;
}

export interface CoinBurstEvent {
  id: number;
  x: number;
  y: number;
  amount: number;
  ttl: number;
}

export type GateDir = 'top' | 'bottom' | 'left' | 'right';

export interface DungeonGate {
  id: string;
  dir: GateDir;
  x: number;
  y: number;
  width: number;
  height: number;
  corridorDepth?: number;
  roomType: RoomKind;
  targetStage: StageKey;
  targetRoomKey?: string;
  isNextFloorPortal?: boolean;
  isStairsDown?: boolean;
  visitedTarget?: boolean;
  clearedTarget?: boolean;
  label: string;
  subLabel: string;
  bossVariantLabel?: string;
  suggestedRoles?: WeaponId[];
  accent: string;
  playersInside: number[];
  holdProgress: number;
}

export interface GateHallwayBounds {
  corridorX: number;
  corridorY: number;
  corridorW: number;
  corridorH: number;
  thresholdX: number;
  thresholdY: number;
  thresholdW: number;
  thresholdH: number;
  depth: number;
}

export function getGateHallwayBounds(
  gate: DungeonGate,
  arenaWidth: number,
  arenaHeight: number
): GateHallwayBounds | null {
  if (gate.isNextFloorPortal) return null;
  const depth = gate.corridorDepth ?? (gate.isStairsDown ? 132 : 162);
  const threshDepth = 56;

  if (gate.dir === 'top') {
    return {
      corridorX: gate.x,
      corridorY: -depth,
      corridorW: gate.width,
      corridorH: depth + 18,
      thresholdX: gate.x,
      thresholdY: -depth,
      thresholdW: gate.width,
      thresholdH: threshDepth,
      depth,
    };
  }
  if (gate.dir === 'bottom') {
    return {
      corridorX: gate.x,
      corridorY: arenaHeight - 18,
      corridorW: gate.width,
      corridorH: depth + 18,
      thresholdX: gate.x,
      thresholdY: arenaHeight + depth - threshDepth,
      thresholdW: gate.width,
      thresholdH: threshDepth,
      depth,
    };
  }
  if (gate.dir === 'left') {
    return {
      corridorX: -depth,
      corridorY: gate.y,
      corridorW: depth + 18,
      corridorH: gate.height,
      thresholdX: -depth,
      thresholdY: gate.y,
      thresholdW: threshDepth,
      thresholdH: gate.height,
      depth,
    };
  }
  return {
    corridorX: arenaWidth - 18,
    corridorY: gate.y,
    corridorW: depth + 18,
    corridorH: gate.height,
    thresholdX: arenaWidth + depth - threshDepth,
    thresholdY: gate.y,
    thresholdW: threshDepth,
    thresholdH: gate.height,
    depth,
  };
}

export function clampPlayerToArenaAndHallways(
  p: { x: number; y: number; size: number },
  arenaWidth: number,
  arenaHeight: number,
  gates?: DungeonGate[]
) {
  const s = p.size;
  if (!gates || gates.length === 0) {
    p.x = Math.max(0, Math.min(arenaWidth - s, p.x));
    p.y = Math.max(0, Math.min(arenaHeight - s, p.y));
    return;
  }

  const wallPad = 8;
  const pcx = p.x + s / 2;
  const pcy = p.y + s / 2;

  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    const hb = getGateHallwayBounds(g, arenaWidth, arenaHeight);
    if (!hb) continue;

    if (g.dir === 'top') {
      const inMouth = pcx >= g.x + wallPad && pcx <= g.x + g.width - wallPad;
      if (inMouth && p.y < 14) {
        p.x = Math.max(g.x + wallPad, Math.min(g.x + g.width - s - wallPad, p.x));
        p.y = Math.max(-hb.depth + 4, Math.min(arenaHeight - s, p.y));
        return;
      }
    } else if (g.dir === 'bottom') {
      const inMouth = pcx >= g.x + wallPad && pcx <= g.x + g.width - wallPad;
      if (inMouth && p.y + s > arenaHeight - 14) {
        p.x = Math.max(g.x + wallPad, Math.min(g.x + g.width - s - wallPad, p.x));
        p.y = Math.max(0, Math.min(arenaHeight + hb.depth - s - 4, p.y));
        return;
      }
    } else if (g.dir === 'left') {
      const inMouth = pcy >= g.y + wallPad && pcy <= g.y + g.height - wallPad;
      if (inMouth && p.x < 14) {
        p.y = Math.max(g.y + wallPad, Math.min(g.y + g.height - s - wallPad, p.y));
        p.x = Math.max(-hb.depth + 4, Math.min(arenaWidth - s, p.x));
        return;
      }
    } else if (g.dir === 'right') {
      const inMouth = pcy >= g.y + wallPad && pcy <= g.y + g.height - wallPad;
      if (inMouth && p.x + s > arenaWidth - 14) {
        p.y = Math.max(g.y + wallPad, Math.min(g.y + g.height - s - wallPad, p.y));
        p.x = Math.max(0, Math.min(arenaWidth + hb.depth - s - 4, p.x));
        return;
      }
    }
  }

  p.x = Math.max(0, Math.min(arenaWidth - s, p.x));
  p.y = Math.max(0, Math.min(arenaHeight - s, p.y));
}

export interface ShopNpc {
  x: number;
  y: number;
  name: string;
  radius: number;
}

export interface ShopItem {
  id: number;
  kind: 'potion' | 'potion_pack' | 'max_hp' | 'shield' | 'weapon_crate' | 'skill_scroll';
  label: string;
  subLabel: string;
  cost: number;
  x: number;
  y: number;
  size: number;
  accent: string;
  weaponId?: WeaponClassId;
  targetWeapon?: WeaponClassId;
  skillSlot?: 2 | 3 | 4;
  purchasedBy: number[];
  globalSold?: boolean;
}

export interface FloorMapNodeHud {
  key: string;
  gx: number;
  gy: number;
  kind: RoomKind;
  bossVariantId?: BossVariantId;
  visited: boolean;
  cleared: boolean;
  revealed: boolean;
  connections: Partial<Record<GateDir, string>>;
}

export interface FloorMapHudSnapshot {
  floorNumber: number;
  loopLevel: number;
  currentRoomKey: string;
  gridSize: number;
  nodes: FloorMapNodeHud[];
}

export interface FinalVoteState {
  active: boolean;
  timer: number;
  votes: Record<number, 'end' | 'deeper'>;
  loopLevel: number;
  voteKind?: 'endgame' | 'recall';
  initiatorName?: string;
  recallYieldPct?: number;
}

export interface LobbyPlayerInfo {
  id: PlayerId;
  playerName: string;
  connected: boolean;
  isHost: boolean;
  colorHex: string;
  heroClass: HeroClassId;
  weaponId?: WeaponClassId;
  cosmeticId?: CosmeticId | null;
  skillEffectId?: SkillEffectId | null;
  ready: boolean;
  pingMs: number | null;
}

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface PlayerHudState {
  id: PlayerId;
  name: string;
  isBot?: boolean;
  heroClass: HeroClassId;
  weapon: WeaponId;
  scrollBag: SkillScrollItem[];
  lootBag?: LootItem[];
  recallRelics?: number;
  recallRelicQualities?: number[];
  recallShards?: number;
  potions: number;
  potionCooldown: number;
  potionCooldownExact?: number;
  coins: number;
  color: string;
  combo: number;
  hp: number;
  maxHp: number;
  bonusMaxHp: number;
  unlockedSkillTier: number;
  learnedSkills: Partial<Record<WeaponClassId, number[]>>;
  skillLevels?: Partial<Record<WeaponClassId, [number, number, number, number]>>;
  skillCooldowns: [number, number, number, number];
  skillCooldownsExact?: [number, number, number, number];
  skillMaxCooldowns: [number, number, number, number];
  state: Player['state'];
  dashReady: boolean;
  dashCooldown: number;
  dashCooldownExact?: number;
  dashMaxCooldown?: number;
  dash2Active: boolean;
  dash2Ready: boolean;
  dash2Cooldown: number;
  abilityReady: boolean;
  abilityCooldown: number;
  hasKnife: boolean;
  hasShield: boolean;
  empowered: boolean;
  overdrive: number;
  cloak: number;
  sealed: boolean;
  frontShield?: number;
  berserk?: number;
  critBuff?: number;
  assassinUltCharges?: number;
  assassinUltTimer?: number;
  nearMerchant?: boolean;
  nearbyChestId?: number | null;
  stats?: PlayerMatchStats;
}

export interface PlayerMatchStats {
  damageDealt: number;
  bossDamageDealt: number;
  healingDone: number;
  kills: number;
  bossesSlain: number;
  chestsOpened: number;
  grazes: number;
  revives: number;
  damageTaken: number;
  biggestHit: number;
  deaths: number;
  coinsCollected: number;
}

export interface PlayerMatchRecord extends PlayerMatchStats {
  playerId: PlayerId;
  name: string;
  heroClass: HeroClassId;
  weapon: WeaponId;
  color: string;
  cosmeticId?: CosmeticId | null;
  skillEffectId?: SkillEffectId | null;
  isBot?: boolean;
  pvpPoints?: number;
  floorReached?: number;
  awards?: string[];
}

export interface PvpPlayerStanding {
  playerId: PlayerId;
  name: string;
  color: string;
  heroClass: HeroClassId;
  weapon: WeaponId;
  cosmeticId?: CosmeticId | null;
  skillEffectId?: SkillEffectId | null;
  points: number;
  kills: number;
  bossesSlain: number;
  chestsOpened: number;
  floorNumber: number;
  roomDepth: number;
  deaths: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  finished?: boolean;
  isBot?: boolean;
}

export interface PvpHudState {
  timeRemaining: number;
  durationSeconds: number;
  seed: number;
  standings: PvpPlayerStanding[];
  localPoints: number;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: StageKey;
  stageLabel: string;
  waveText: string;
  roomWave?: number;
  roomTotalWaves?: number;
  enemiesRemaining: number;
  score: number;
  styleRank: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';
  grazes: number;
  kills: number;
  elapsedSeconds: number;
  maxCombo: number;
  comboP1: number;
  comboP2: number;
  isBossLevel: boolean;
  isOnlineCampaign: boolean;
  roomKind: RoomKind;
  roomDepth: number;
  loopLevel: number;
  floorMap?: FloorMapHudSnapshot;
  shopCatalog?: ShopItem[];
  shopNpcName?: string | null;
  finalVote?: FinalVoteState | null;
  extracted?: boolean;
  extractionYieldPct?: number;
  inActiveFight?: boolean;
  recallCraftAnimTimer?: number;
  recallCraftInitiatorName?: string | null;
  recallCraftShardsUsed?: number;
  recallChannelTimer?: number;
  recallChannelMax?: number;
  bossesDefeatedCount: number;
  gatesActive: boolean;
  bossType: BossType;
  bossVariantId?: BossVariantId;
  bossVariantName?: string;
  bossSuggestedWeapons?: WeaponClassId[];
  bossSuggestionText?: string;
  bossHardshipNote?: string;
  bossName: string;
  bossAttackLabel: string;
  bossVoiceLine: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: 1 | 2;
  bossState: Boss['state'];
  bossChannel?: {
    kind: BossChannelKind;
    label: string;
    timer: number;
    maxTimer: number;
    hits: number;
    hitsNeeded: number;
    targetPlayerId?: PlayerId;
  } | null;
  medkitInventoryCount: number;
  medkitNotif: string | null;
  phaseAnnounce: { text: string; color: string } | null;
  activeBoons: BoonId[];
  coopPrompt: string | null;
  cheatsUsed: boolean;
  isTutorial: boolean;
  isTeamworkPractice?: boolean;
  tutorialStep: number;
  tutorialTitle: string;
  tutorialObjective: string;
  tutorialHint?: string;
  tutorialKeyHint?: string;
  tutorialCompleted?: boolean;
  tutorialProgress: number;
  tutorialTotal: number;
  tutorialWeapon?: WeaponId;
  cameraState?: CameraState;
  coinBursts?: { id: number; x: number; y: number; amount: number }[];
  chests?: ChestDrop[];
  lootDrops?: GroundLootDrop[];
  players: PlayerHudState[];
  p1: PlayerHudState;
  p2: PlayerHudState;
  pvpState?: PvpHudState | null;
}

export interface CheatsConfig {
  godMode: boolean;
  oneHitKill: boolean;
  zeroCooldowns: boolean;
  alwaysArmed: boolean;
  permanentOverdrive: boolean;
  chronoSlowBullets: boolean;
  vitalityRegen: boolean;
  allRelics: boolean;
}

export const DEFAULT_CHEATS: CheatsConfig = {
  godMode: false,
  oneHitKill: false,
  zeroCooldowns: false,
  alwaysArmed: false,
  permanentOverdrive: false,
  chronoSlowBullets: false,
  vitalityRegen: false,
  allRelics: false,
};

export interface RunSummary {
  victory: boolean;
  extracted?: boolean;
  extractionYieldPct?: number;
  score: number;
  elapsedSeconds: number;
  maxCombo: number;
  grazes: number;
  kills: number;
  difficulty: DifficultyKey;
  mode: GameMode;
  numPlayers: number;
  rank: 'S' | 'A' | 'B' | 'C';
  boons: BoonId[];
  cheated?: boolean;
  bossesDefeated?: number;
  extractedLootByPlayer?: Record<number, LootItem[]>;
  lostLootByPlayer?: Record<number, LootItem[]>;
  soulsEarned?: number;
  soulsBreakdown?: {
    base: number;
    bosses: number;
    combat: number;
    technique: number;
    victory: number;
    multiplier: number;
  };
  playerRecords?: PlayerMatchRecord[];
  pvpWinnerId?: PlayerId;
  pvpWinnerName?: string;
  pvpStandings?: PvpPlayerStanding[];
}

export interface LeaderboardEntry {
  id: string;
  score: number;
  rank: 'S' | 'A' | 'B' | 'C';
  difficulty: DifficultyKey;
  mode: GameMode;
  numPlayers: number;
  elapsedSeconds: number;
  maxCombo: number;
  victory: boolean;
  date: string;
  cheated?: boolean;
}

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;
export const DUNGEON_ARENA_WIDTH = 1220;
export const DUNGEON_ARENA_HEIGHT = 860;
export const BOSS_ARENA_WIDTH = 1360;
export const BOSS_ARENA_HEIGHT = 960;

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export const HERO_CLASSES: HeroClassDef[] = [
  {
    id: 'ronin',
    name: 'KUROGANE',
    codename: 'BLADE RONIN',
    role: 'Aggressive Duelist',
    passiveName: 'Iaido Reach',
    passiveDesc: 'Dashing while armed cuts with an extended +18px blade arc.',
    skillName: 'Crescent Wave',
    skillDesc: 'Fires a piercing slash wave that slices bullets & bosses.',
    skillCooldown: 11.5,
    dashCooldown: 9.0,
    baseSpeed: 5.2,
    bonusHp: 0,
    accent: '#ef4444',
    skills: [
      {
        slot: 1,
        name: 'Crescent Wave',
        shortName: 'CRESCENT',
        desc: 'Fires a piercing slash wave that slices bullets & bosses.',
        cooldown: 11.5,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Steel Whirlwind',
        shortName: 'WHIRL',
        desc: '2.0s spinning crimson blade aura carving nearby mobs & orbs.',
        cooldown: 15.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Battlecry Surge',
        shortName: 'WARCRY',
        desc: 'Stuns nearby mobs, empowers next strike & boosts speed 4s.',
        cooldown: 19.0,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Cataclysm Sever',
        shortName: 'CATACLYSM',
        desc: 'Colossal 6x crimson greatsword beam + enters 15s Berserk Mode (cuts E/Q/R CDs by 45%).',
        cooldown: 50.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'phantom',
    name: 'VESPER',
    codename: 'VOID STALKER',
    role: 'Evasive Assassin',
    passiveName: 'Shadow Precision',
    passiveDesc: 'Every Dash passively arms your Blade Orb & grants Kunai 100% Crit Rate for 3.2s (+ decoy).',
    skillName: 'Shadow Cloak',
    skillDesc: '1.4s stealth cloak + +1 next strike + bullet-clearing decoy.',
    skillCooldown: 14.0,
    dashCooldown: 7.2,
    baseSpeed: 5.4,
    bonusHp: 0,
    accent: '#a855f7',
    skills: [
      {
        slot: 1,
        name: 'Shadow Cloak',
        shortName: 'CLOAK',
        desc: '1.4s stealth cloak + +1 next strike + bullet-clearing decoy.',
        cooldown: 14.0,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Fan of Knives',
        shortName: 'KUNAI',
        desc: 'Signature burst: hurls 5 full-power piercing shadow kunai (1.75x Dash Crit).',
        cooldown: 12.0,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Phantom Blink',
        shortName: 'SLASHDASH',
        desc: 'Long invulnerable blink slicing bullets and leaving a light chip-damage trail.',
        cooldown: 15.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Phantom Rush',
        shortName: '10x RUSH',
        desc: '10s Surge granting 10x Dash charges — every dash grants a Blade Orb (expires in 10s, 60s CD).',
        cooldown: 60.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'vanguard',
    name: 'TITAN-X',
    codename: 'IRON BASTION',
    role: 'Armored Juggernaut',
    passiveName: 'Reactive Armor',
    passiveDesc: '+25 Max HP (125 total) & auto-regenerates Aegis Shield every 28s.',
    skillName: 'Vanguard Bulwark',
    skillDesc: '4s wide frontal Greatshield deleting attacks & sheltering allies in a broad 280px range.',
    skillCooldown: 12.0,
    dashCooldown: 10.0,
    baseSpeed: 4.7,
    bonusHp: 25,
    accent: '#38bdf8',
    skills: [
      {
        slot: 1,
        name: 'Vanguard Bulwark',
        shortName: 'BARRIER',
        desc: '4s wide Greatshield pulsing 280px ally shield & guarding a huge rear zone.',
        cooldown: 12.0,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Aegis Vacuum Pull',
        shortName: 'PULL',
        desc: 'Channels a 0.8s mobile gravity vortex following you before yanking foes in, stunning 2.6s & wiping bullets.',
        cooldown: 13.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Bastion Dome',
        shortName: 'SANCTUM',
        desc: '4.5s Iron Ward + Sanctuary Dome shielding allies & purging bullets/curses.',
        cooldown: 17.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Colossus Slam',
        shortName: 'COLOSSUS',
        desc: '380px earthshatter wiping projectiles, stunning & hurting boss.',
        cooldown: 25.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'volt',
    name: 'RAIDEN',
    codename: 'ARC STRIKER',
    role: 'High-Speed Skirmisher',
    passiveName: 'Static Arc',
    passiveDesc: '+18% Move Speed. Clean Dodges fire homing Arc Bolts at foes.',
    skillName: 'Overcharge Surge',
    skillDesc: '3.5s Overdrive + recalls Blade to you + shaves Dash CD.',
    skillCooldown: 14.5,
    dashCooldown: 8.5,
    baseSpeed: 5.9,
    bonusHp: 0,
    accent: '#facc15',
    skills: [
      {
        slot: 1,
        name: 'Overcharge Surge',
        shortName: 'SURGE',
        desc: '3.5s Overdrive + recalls Blade + shaves 3s off Dash CD.',
        cooldown: 14.5,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Arc Barrage',
        shortName: 'VOLLEY',
        desc: 'Fires 4 high-speed electric bolts piercing targets.',
        cooldown: 13.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Railshot Lance',
        shortName: 'RAILSHOT',
        desc: 'Hyper-velocity lightning lance piercing unlimited enemies.',
        cooldown: 18.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Tempest Rain',
        shortName: 'TEMPEST',
        desc: 'Calls a storm field ahead calling down 12 arc bolts.',
        cooldown: 25.0,
        keyLabel: 'F',
      },
    ],
  },
];

export const COLOR_OPTIONS: ColorOption[] = [
  { hex: '#ef4444', name: 'BLOODSTEEL', glow: '#991b1b' },
  { hex: '#22d3ee', name: 'ARC CYAN', glow: '#0891b2' },
  { hex: '#a855f7', name: 'ABYSS VIOLET', glow: '#6b21a8' },
  { hex: '#f97316', name: 'HELLFIRE', glow: '#9a3412' },
  { hex: '#eab308', name: 'SOLAR GOLD', glow: '#854d0e' },
  { hex: '#10b981', name: 'VENOM JADE', glow: '#065f46' },
  { hex: '#e2e8f0', name: 'OBSIDIAN SILVER', glow: '#475569' },
  { hex: '#ec4899', name: 'CRIMSON NEON', glow: '#9d174d' },
];

export const DIFFICULTY_SETTINGS: Record<DifficultyKey, DifficultyConfig> = {
  easy: {
    key: 'easy',
    label: 'RECRUIT',
    baseMaxHp: 100,
    damageMultiplier: 0.85,
    mechaHP: 95,
    mechaPhase2HP: 48,
    bossHP: 112,
    phase2HP: 56,
    oniHP: 130,
    oniPhase2HP: 65,
    eclipseHP: 155,
    eclipsePhase2HP: 78,
    invaderHP: 115,
    scoreMultiplier: 1.0,
    bulletSpeedMult: 0.96,
    cadenceMult: 0.96,
    color: '#34d399',
    borderColor: '#059669',
    summary: 'Relaxed pace · Free Co-op Revives · 0.85x DMG',
  },
  medium: {
    key: 'medium',
    label: 'SLAYER',
    baseMaxHp: 100,
    damageMultiplier: 1.05,
    mechaHP: 165,
    mechaPhase2HP: 82,
    bossHP: 195,
    phase2HP: 98,
    oniHP: 225,
    oniPhase2HP: 112,
    eclipseHP: 265,
    eclipsePhase2HP: 132,
    invaderHP: 170,
    scoreMultiplier: 1.5,
    bulletSpeedMult: 1.04,
    cadenceMult: 1.05,
    color: '#fbbf24',
    borderColor: '#b45309',
    summary: 'Balanced boss pace · Free Co-op Revives · 1.05x DMG',
  },
  hard: {
    key: 'hard',
    label: 'NIGHTMARE',
    baseMaxHp: 100,
    damageMultiplier: 1.28,
    mechaHP: 210,
    mechaPhase2HP: 105,
    bossHP: 245,
    phase2HP: 122,
    oniHP: 280,
    oniPhase2HP: 140,
    eclipseHP: 330,
    eclipsePhase2HP: 165,
    invaderHP: 215,
    scoreMultiplier: 2.5,
    bulletSpeedMult: 1.12,
    cadenceMult: 1.14,
    color: '#f43f5e',
    borderColor: '#be123c',
    summary: 'Dense bullet barrages & fast interrupts · Medkit Revive · 1.28x DMG',
  },
  cataclysm: {
    key: 'cataclysm',
    label: 'CATACLYSM',
    baseMaxHp: 100,
    damageMultiplier: 1.75,
    mechaHP: 280,
    mechaPhase2HP: 140,
    bossHP: 325,
    phase2HP: 162,
    oniHP: 375,
    oniPhase2HP: 188,
    eclipseHP: 440,
    eclipsePhase2HP: 220,
    invaderHP: 290,
    scoreMultiplier: 3.5,
    bulletSpeedMult: 1.28,
    cadenceMult: 1.28,
    color: '#c084fc',
    borderColor: '#7e22ce',
    summary: 'Relentless bullet storms & lethal patterns · Medkit Revive · 1.75x DMG',
  },
};

export const BOONS_CATALOG: BoonDef[] = [
  {
    id: 'phantom_step',
    name: 'Shadow Reflex',
    subtitle: 'MOBILITY RELIC',
    description: 'Reduces Dash & Skill cooldowns by 28% and extends post-dash grace.',
    accent: '#22d3ee',
    icon: '⚡',
  },
  {
    id: 'vampiric_edge',
    name: 'Blood Harvest',
    subtitle: 'SUSTAIN RELIC',
    description: 'Restore +25 HP now and gain +15 HP on every 6x Kill Combo.',
    accent: '#f43f5e',
    icon: '🩸',
  },
  {
    id: 'twin_spark',
    name: 'Execution Tempo',
    subtitle: 'AGILITY RELIC',
    description: '+18% Move Speed and wider slash reach during Dash.',
    accent: '#fbbf24',
    icon: '⚔',
  },
  {
    id: 'aegis_core',
    name: 'Bastion Core',
    subtitle: 'DEFENSE RELIC',
    description: 'Grants an Aegis Energy Shield immediately and before every boss.',
    accent: '#38bdf8',
    icon: '⛨',
  },
  {
    id: 'berserker_blade',
    name: 'Executioner Edge',
    subtitle: 'OFFENSE RELIC',
    description: 'Strikes deal +1 bonus damage (+2 when Weakened) and shatter Oni Shrines in 1 hit.',
    accent: '#f97316',
    icon: '☠',
  },
  {
    id: 'blade_magnet',
    name: 'Magnetic Recall',
    subtitle: 'UTILITY RELIC',
    description: 'Your spawned Blade drifts toward you and Clean Dodges shave 2.5s off Dash CD.',
    accent: '#c084fc',
    icon: '◎',
  },
];

export const WEAPONS_CATALOG: WeaponDef[] = [
  {
    id: 'holy_staff',
    name: 'SERAPHIC HOLY STAFF',
    roleLabel: 'RADIANT CLERIC',
    skillName: 'Sanctuary Hymn',
    skillDesc: 'Heals self & allies +16 HP & +30% revive progress in 280px radius.',
    passiveDesc: 'Blade Orb pickup restores +2 HP (3.5s CD) & +25% faster revives.',
    skillCooldown: 13.5,
    dashCooldown: 9.0,
    speedMult: 1.0,
    bonusHp: 0,
    accent: '#fde047',
    shortTag: 'STAFF',
    skills: [
      {
        slot: 1,
        name: 'Sanctuary Hymn',
        shortName: 'HYMN',
        desc: 'Heals self & allies (280px) +16 HP and adds +30% revive progress.',
        cooldown: 13.5,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Consecrated Ground',
        shortName: 'SANCTUM',
        desc: '6.5s huge 235px pool pulsing +6 HP/0.65s, 55% enemy slow & holy burn.',
        cooldown: 15.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Seraphic Retribution',
        shortName: 'HOLLOW',
        desc: 'Locks onto the single nearest foe or boss, dropping 1 focused Hollow Light Beam (single-target, non-AoE).',
        cooldown: 11.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Seraphic Revival',
        shortName: 'DAWN',
        desc: 'Arena-wide hymn restoring +24 HP to all allies & +70% revive progress.',
        cooldown: 24.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'tank_shield',
    name: 'AEGIS BASTION',
    roleLabel: 'TANK & PURGE',
    skillName: 'Frontline Aegis',
    skillDesc: '4s wide frontal Greatshield pulsing 280px ally shield & guarding behind you.',
    passiveDesc: '+25 Max HP & auto-regenerates Aegis Shield every 24s.',
    skillCooldown: 12.0,
    dashCooldown: 9.5,
    speedMult: 0.96,
    bonusHp: 25,
    accent: '#38bdf8',
    shortTag: 'TANK',
    skills: [
      {
        slot: 1,
        name: 'Frontline Aegis',
        shortName: 'BARRIER',
        desc: '4s Greatshield pulsing 280px ally shield/cleanse & huge 360px rear guard zone.',
        cooldown: 12.0,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Aegis Vacuum Pull',
        shortName: 'PULL',
        desc: 'Channels a 0.8s mobile gravity vortex following you before yanking foes in, stunning 2.6s & wiping bullets.',
        cooldown: 13.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Bastion Dome',
        shortName: 'SANCTUM',
        desc: '4.5s Iron Ward + 280px Dome purging enemy skills, cursed zones, seals & shielding allies.',
        cooldown: 17.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Colossus Sanctuary',
        shortName: 'COLOSSUS',
        desc: '400px citadel slam wiping bullets/zones, shielding whole party, stunning 3.8s & hitting boss.',
        cooldown: 25.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'assassin_blades',
    name: 'NIGHTBLADE TWINS',
    roleLabel: 'KUNAI ASSASSIN',
    skillName: 'Shadow Execution',
    skillDesc: '1.3s Shadow Cloak + +1 next strike + bullet-clearing decoy.',
    passiveDesc: 'Every Dash passively arms your Blade & grants Kunai 1.75x Crit (3.2s) · 7.2s Dash.',
    skillCooldown: 12.5,
    dashCooldown: 7.2,
    speedMult: 1.1,
    bonusHp: 0,
    accent: '#a855f7',
    shortTag: 'BLADES',
    skills: [
      {
        slot: 1,
        name: 'Shadow Execution',
        shortName: 'CLOAK',
        desc: '1.3s Shadow Cloak + Crit buff + shaves 3s Dash CD + Void Decoy.',
        cooldown: 12.5,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Fan of Knives',
        shortName: 'KUNAI',
        desc: 'Signature burst: hurls 5 full-power piercing shadow kunai (1.75x Dash Crit).',
        cooldown: 11.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Phantom Blink',
        shortName: 'SLASHDASH',
        desc: 'Long invulnerable blink slicing bullets and leaving a rapid-ticking slash trail.',
        cooldown: 15.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Phantom Rush',
        shortName: '10x RUSH',
        desc: '10s Surge granting 10x Dash charges — every dash grants a Blade Orb (expires in 10s, 60s CD).',
        cooldown: 60.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'warrior_greatsword',
    name: 'CRIMSON GREATSWORD',
    roleLabel: 'BERSERK CLEAVER',
    skillName: 'Crescent Cleave',
    skillDesc: 'Wide piercing Crescent Wave carving through mobs & bosses.',
    passiveDesc: '+15 Max HP & +20px extended Dash slash reach while armed.',
    skillCooldown: 11.0,
    dashCooldown: 8.5,
    speedMult: 1.03,
    bonusHp: 15,
    accent: '#ef4444',
    shortTag: 'SWORD',
    skills: [
      {
        slot: 1,
        name: 'Crescent Cleave',
        shortName: 'CLEAVE',
        desc: 'Unleashes a wide piercing Crescent Wave carving mobs & bosses.',
        cooldown: 11.0,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Whirlwind Tempest',
        shortName: 'WHIRL',
        desc: '2.6s spinning crimson greatsword vortex shredding nearby foes.',
        cooldown: 14.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Bloodlust Roar',
        shortName: 'WARCRY',
        desc: '+30% speed 4.5s, empowers strike & unleashes triple Earthsplitter waves.',
        cooldown: 17.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Cataclysm Splitter',
        shortName: 'CATACLYSM',
        desc: 'Massive 6x Cataclysm beam + twin cleaves & 15s Berserk Mode (cuts E/Q/R CDs by 45%).',
        cooldown: 50.0,
        keyLabel: 'F',
      },
    ],
  },
  {
    id: 'ranger_bow',
    name: 'TEMPEST LONGBOW',
    roleLabel: 'RANGED SNIPER',
    skillName: 'Storm Volley',
    skillDesc: '4 piercing Storm Arrows + 3.8s Overdrive & Blade recall.',
    passiveDesc: '+18% Move Speed & Dash fires a piercing Snap-Arrow forward.',
    skillCooldown: 9.5,
    dashCooldown: 7.4,
    speedMult: 1.18,
    bonusHp: 0,
    accent: '#34d399',
    shortTag: 'BOW',
    skills: [
      {
        slot: 1,
        name: 'Storm Volley',
        shortName: 'VOLLEY',
        desc: '4 piercing Storm Arrows (2 DMG/mob) + 3.8s Overdrive + recalls Blade.',
        cooldown: 9.5,
        keyLabel: 'E',
      },
      {
        slot: 2,
        name: 'Frost Snare Trap',
        shortName: 'TRAP',
        desc: '5.8s icy trap dealing rapid AoE frost DMG, slowing mobs & firing shards.',
        cooldown: 11.5,
        keyLabel: 'Q',
      },
      {
        slot: 3,
        name: 'Piercing Railshot',
        shortName: 'SNIPE',
        desc: 'Hyper-velocity golden rail-arrow piercing unlimited foes & boss (4x hit).',
        cooldown: 13.5,
        keyLabel: 'R',
      },
      {
        slot: 4,
        name: 'Tempest Arrow Rain',
        shortName: 'BARRAGE',
        desc: 'Summons a 4.2s emerald arrow storm rapidly shredding packs & bosses.',
        cooldown: 18.5,
        keyLabel: 'F',
      },
    ],
  },
];

export function getScrollUpgradeSummary(
  weaponId: WeaponClassId,
  skillSlot: 1 | 2 | 3 | 4 | number,
  nextLevel?: number
): string {
  const isFirstLearn = nextLevel === 1;
  if (weaponId === 'holy_staff') {
    if (skillSlot === 1) return isFirstLearn ? 'Unlock Sanctuary Hymn Heal' : '+35% Sanctuary Heal & Revive Power';
    if (skillSlot === 2) return isFirstLearn ? 'Unlock Consecrated Ground Pool' : '+35% Sanctum Heal & Holy Burn';
    if (skillSlot === 3) return isFirstLearn ? 'Unlock Hollow Light Beam' : '+35% Single-Target Light Beam DMG';
    return isFirstLearn ? 'Unlock Seraphic Revival Dawn' : '+35% Party Heal & Revive Power';
  }
  if (weaponId === 'tank_shield') {
    if (skillSlot === 1) return isFirstLearn ? 'Unlock Frontline Aegis Wall' : '+0.4s Shield Wall & +0.25s Stun';
    if (skillSlot === 2) return isFirstLearn ? 'Unlock Aegis Vacuum Pull' : '+35% Vortex Pull Crush DMG';
    if (skillSlot === 3) return isFirstLearn ? 'Unlock Bastion Sanctuary Dome' : '+0.45s Dome & +35% Slam DMG';
    return isFirstLearn ? 'Unlock Colossus Sanctuary Slam' : '+0.5s Sanctuary, +0.35s Stun & +35% DMG';
  }
  if (weaponId === 'warrior_greatsword') {
    if (skillSlot === 1) return isFirstLearn ? 'Unlock Crescent Cleave' : '+35% Crescent Wave DMG';
    if (skillSlot === 2) return isFirstLearn ? 'Unlock Whirlwind Tempest' : '+35% Whirlwind Spin DMG';
    if (skillSlot === 3) return isFirstLearn ? 'Unlock Bloodlust Roar' : '+35% Earthsplitter Wave DMG';
    return isFirstLearn ? 'Unlock Cataclysm Splitter' : '+35% Cataclysm Beam DMG';
  }
  if (weaponId === 'assassin_blades') {
    if (skillSlot === 1) return isFirstLearn ? 'Unlock Shadow Execution' : '+35% Shadow Cloak Strike DMG';
    if (skillSlot === 2) return isFirstLearn ? 'Unlock Fan of Knives' : '+35% Kunai Fan DMG';
    if (skillSlot === 3) return isFirstLearn ? 'Unlock Phantom Blink' : '+35% Slash Trail DMG';
    return isFirstLearn ? 'Unlock Phantom Rush 10x' : '+35% Surge Dash DMG';
  }
  if (weaponId === 'ranger_bow') {
    if (skillSlot === 1) return isFirstLearn ? 'Unlock Storm Volley' : '+35% Storm Arrow DMG';
    if (skillSlot === 2) return isFirstLearn ? 'Unlock Frost Snare Trap' : '+35% Frost Trap & Shard DMG';
    if (skillSlot === 3) return isFirstLearn ? 'Unlock Piercing Railshot' : '+35% Sniper Railshot DMG';
    return isFirstLearn ? 'Unlock Tempest Arrow Rain' : '+35% Arrow Storm DMG';
  }
  return isFirstLearn ? 'Learn Skill' : '+35% Skill Power';
}

export type MobileButtonActionId =
  | 'dash'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'potion'
  | 'interact'
  | 'bag';

export type MobileButtonSlotId =
  | 'btn_dash'
  | 'btn_skill1'
  | 'btn_skill2'
  | 'btn_skill3'
  | 'btn_skill4'
  | 'btn_potion'
  | 'btn_interact'
  | 'btn_bag';

export interface MobileSlotCustomization {
  action: MobileButtonActionId;
  offsetX: number;
  offsetY: number;
  scale: number;
  visible: boolean;
}

export interface MobileLayoutSettings {
  leftHanded: boolean;
  buttonScale: number;
  buttonOpacity: number;
  joystickSize: number;
  dragToAim: boolean;
  slots: Record<MobileButtonSlotId, MobileSlotCustomization>;
}

export const DEFAULT_MOBILE_LAYOUT: MobileLayoutSettings = {
  leftHanded: false,
  buttonScale: 1,
  buttonOpacity: 0.94,
  joystickSize: 118,
  dragToAim: true,
  slots: {
    btn_dash: { action: 'dash', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_skill1: { action: 'skill1', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_skill2: { action: 'skill2', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_skill3: { action: 'skill3', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_skill4: { action: 'skill4', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_potion: { action: 'potion', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_interact: { action: 'interact', offsetX: 0, offsetY: 0, scale: 1, visible: true },
    btn_bag: { action: 'bag', offsetX: 0, offsetY: 0, scale: 1, visible: true },
  },
};

export function normalizeMobileLayout(raw?: Partial<MobileLayoutSettings>): MobileLayoutSettings {
  const srcSlots = (raw?.slots || {}) as Partial<Record<MobileButtonSlotId, Partial<MobileSlotCustomization>>>;
  const slots = {} as Record<MobileButtonSlotId, MobileSlotCustomization>;
  (Object.keys(DEFAULT_MOBILE_LAYOUT.slots) as MobileButtonSlotId[]).forEach((slotId) => {
    const def = DEFAULT_MOBILE_LAYOUT.slots[slotId];
    const s = srcSlots[slotId];
    slots[slotId] = {
      action: s?.action ?? def.action,
      offsetX: typeof s?.offsetX === 'number' && Number.isFinite(s.offsetX) ? Math.max(-220, Math.min(220, s.offsetX)) : 0,
      offsetY: typeof s?.offsetY === 'number' && Number.isFinite(s.offsetY) ? Math.max(-220, Math.min(220, s.offsetY)) : 0,
      scale: typeof s?.scale === 'number' && Number.isFinite(s.scale) ? Math.max(0.7, Math.min(1.4, s.scale)) : 1,
      visible: typeof s?.visible === 'boolean' ? s.visible : true,
    };
  });
  return {
    leftHanded: Boolean(raw?.leftHanded),
    buttonScale: typeof raw?.buttonScale === 'number' ? Math.max(0.75, Math.min(1.35, raw.buttonScale)) : 1,
    buttonOpacity: typeof raw?.buttonOpacity === 'number' ? Math.max(0.4, Math.min(1, raw.buttonOpacity)) : 0.94,
    joystickSize: typeof raw?.joystickSize === 'number' ? Math.max(92, Math.min(156, raw.joystickSize)) : 118,
    dragToAim: raw?.dragToAim !== undefined ? Boolean(raw.dragToAim) : true,
    slots,
  };
}

export interface HudSettings {
  scale: number;
  opacity: number;
  showExtraUi: boolean;
  showMap: boolean;
  mapOpacity: number;
  mapPosition: 'top-right' | 'bottom-right' | 'top-left';
  showPartyHealth: boolean;
  showPing: boolean;
  showGoldCounter: boolean;
  showBossBar: boolean;
  compactSkills: boolean;
  disableScreenShake: boolean;
  disableHitFlashes: boolean;
  particleDensity: 'full' | 'medium' | 'low';
  hideFloatingText: boolean;
  autoSkipBossIntro: boolean;
  mouseAiming: boolean;
  cameraMode: 'team' | 'self';
  mobileLayout?: MobileLayoutSettings;
}

export const DEFAULT_HUD_SETTINGS: HudSettings = {
  scale: 1,
  opacity: 0.92,
  showExtraUi: false,
  showMap: true,
  mapOpacity: 0.88,
  mapPosition: 'top-right',
  showPartyHealth: true,
  showPing: true,
  showGoldCounter: true,
  showBossBar: true,
  compactSkills: false,
  disableScreenShake: false,
  disableHitFlashes: false,
  particleDensity: 'full',
  hideFloatingText: false,
  autoSkipBossIntro: false,
  mouseAiming: false,
  cameraMode: 'team',
  mobileLayout: DEFAULT_MOBILE_LAYOUT,
};

export const DEFAULT_CONTROLS: ControlsConfig = {
  p1: {
    up: 'w',
    down: 's',
    left: 'a',
    right: 'd',
    dash: ' ',
    ability: 'e',
    skill2: 'q',
    skill3: 'r',
    skill4: 'f',
    potion: 'c',
    bag: 'i',
  },
  p2: {
    up: 'arrowup',
    down: 'arrowdown',
    left: 'arrowleft',
    right: 'arrowright',
    dash: 'enter',
    ability: '/',
    skill2: '.',
    skill3: ';',
    skill4: "'",
    potion: 'p',
    bag: 'o',
  },
};
