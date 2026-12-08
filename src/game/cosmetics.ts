import { CosmeticId, DifficultyKey, GameMode, SkillEffectId } from './types';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'secret';

export interface RarityMeta {
  id: ItemRarity;
  label: string;
  color: string;
  bg: string;
  border: string;
  weight: number;
  refundRatio: number;
}

export const RARITY_META: Record<ItemRarity, RarityMeta> = {
  common: {
    id: 'common',
    label: 'MIL-SPEC',
    color: '#60a5fa',
    bg: 'rgba(30, 58, 138, 0.32)',
    border: 'rgba(96, 165, 250, 0.55)',
    weight: 62,
    refundRatio: 0.3,
  },
  rare: {
    id: 'rare',
    label: 'RESTRICTED',
    color: '#a855f7',
    bg: 'rgba(88, 28, 135, 0.34)',
    border: 'rgba(168, 85, 247, 0.6)',
    weight: 23,
    refundRatio: 0.4,
  },
  epic: {
    id: 'epic',
    label: 'CLASSIFIED',
    color: '#ec4899',
    bg: 'rgba(131, 24, 67, 0.35)',
    border: 'rgba(236, 72, 153, 0.65)',
    weight: 10,
    refundRatio: 0.5,
  },
  legendary: {
    id: 'legendary',
    label: 'COVERT',
    color: '#ef4444',
    bg: 'rgba(127, 29, 29, 0.38)',
    border: 'rgba(239, 68, 68, 0.72)',
    weight: 3.8,
    refundRatio: 0.65,
  },
  mythic: {
    id: 'mythic',
    label: 'EXCEEDINGLY RARE',
    color: '#fbbf24',
    bg: 'rgba(120, 53, 15, 0.42)',
    border: 'rgba(251, 191, 36, 0.85)',
    weight: 1.0,
    refundRatio: 0.8,
  },
  secret: {
    id: 'secret',
    label: 'SECRET',
    color: '#f0abfc',
    bg: 'rgba(88, 28, 135, 0.5)',
    border: 'rgba(103, 232, 249, 0.92)',
    weight: 0.2,
    refundRatio: 0.9,
  },
};

export const COSMETIC_CASE_COST = 10000;
export const SKILL_EFFECT_CASE_COST = 50000;
export const EMPTY_CASE_CHANCE = 0.25;

export interface CosmeticDef {
  id: CosmeticId;
  name: string;
  subtitle: string;
  description: string;
  rarity: ItemRarity;
  primary: string;
  secondary: string;
}

export interface SkillEffectDef {
  id: SkillEffectId;
  name: string;
  subtitle: string;
  description: string;
  rarity: ItemRarity;
  primary: string;
  secondary: string;
  core: string;
  prismatic?: boolean;
}

export const COSMETICS_CATALOG: CosmeticDef[] = [
  // === COMMON (MIL-SPEC): Simple, subtle starter trims ===
  {
    id: 'steel_headband',
    name: 'Tactical Brow Band',
    subtitle: 'Simple slate-steel strip',
    description: 'Clean understated matte-steel trim band worn cleanly across your visor brow.',
    rarity: 'common',
    primary: '#94a3b8',
    secondary: '#cbd5e1',
  },
  {
    id: 'cobalt_studs',
    name: 'Cobalt Rivet Studs',
    subtitle: 'Minimal twin shoulder pins',
    description: 'Compact matte-cobalt metallic studs resting lightly on both shoulders.',
    rarity: 'common',
    primary: '#60a5fa',
    secondary: '#bfdbfe',
  },
  {
    id: 'amber_trim',
    name: 'Copper Frame Trim',
    subtitle: 'Subtle bronze edge arc',
    description: 'Thin brushed-bronze trim line hugging the crown of your combat chassis.',
    rarity: 'common',
    primary: '#d97706',
    secondary: '#fde68a',
  },
  {
    id: 'slate_visor_bar',
    name: 'Monochrome Slit',
    subtitle: 'Minimalist dark visor bar',
    description: 'Low-profile matte iron visor bar for a clean tactical silhouette.',
    rarity: 'common',
    primary: '#64748b',
    secondary: '#e2e8f0',
  },

  // === RARE (RESTRICTED): Crisp single-motif elemental & cyber accents ===
  {
    id: 'ember_halo',
    name: 'Ashen Halo Ring',
    subtitle: 'Sleek overhead ember ring',
    description: 'Thin tilted ring of glowing ash hovering above your silhouette.',
    rarity: 'rare',
    primary: '#f97316',
    secondary: '#fde047',
  },
  {
    id: 'frost_diadem',
    name: 'Cryo Crest',
    subtitle: 'Minimalist ice brow sigil',
    description: 'Sharp frosted diamond sigil resting cleanly on your visor brow.',
    rarity: 'rare',
    primary: '#38bdf8',
    secondary: '#e0f2fe',
  },
  {
    id: 'jade_charm',
    name: 'Jade Orbit Rune',
    subtitle: 'Compact shoulder talisman',
    description: 'Single crisp glowing jade sigil gliding cleanly around your frame.',
    rarity: 'rare',
    primary: '#34d399',
    secondary: '#a7f3d0',
  },
  {
    id: 'cyber_rings',
    name: 'Gyro Wire Rings',
    subtitle: 'Dual hairline orbit rings',
    description: 'Twin ultra-thin rotating cybernetic halos tracking your core.',
    rarity: 'rare',
    primary: '#22d3ee',
    secondary: '#a5f3fc',
  },
  {
    id: 'oni_mini_horns',
    name: 'Shogun Hornlets',
    subtitle: 'Sharp curved crimson horns',
    description: 'Sleek razor-tipped mini Oni horns framing your helmet.',
    rarity: 'rare',
    primary: '#ef4444',
    secondary: '#fbbf24',
  },
  {
    id: 'phantom_scarf',
    name: 'Wraith Silk Stream',
    subtitle: 'Trailing energy ribbon',
    description: 'Fluid twin-tail phantom scarf streaming smoothly as you dash.',
    rarity: 'rare',
    primary: '#c084fc',
    secondary: '#f0abfc',
  },
  {
    id: 'valkyrie_plume',
    name: 'Valkyrie Winglet Crest',
    subtitle: 'Swept silver-cyan helm feathers',
    description: 'Clean aerodynamic twin winglet plumes tucked neatly behind your temples.',
    rarity: 'rare',
    primary: '#7dd3fc',
    secondary: '#f8fafc',
  },
  {
    id: 'samurai_crest',
    name: 'Shogun Crescent Crest',
    subtitle: 'Razor gold kabuto horn',
    description: 'Minimalist crescent moon ornament mounted sharply on your helmet brow.',
    rarity: 'rare',
    primary: '#fbbf24',
    secondary: '#fef3c7',
  },

  // === EPIC (CLASSIFIED): Multi-element animated gear & luminous sigils ===
  {
    id: 'void_motes',
    name: 'Abyssal Twin Stars',
    subtitle: 'Orbiting void stars & arc',
    description: 'Twin glowing dark-matter stars circling on a luminous violet orbit ring.',
    rarity: 'epic',
    primary: '#a855f7',
    secondary: '#e879f9',
  },
  {
    id: 'crimson_visor',
    name: 'Bloodmoon Optics',
    subtitle: 'Piercing crimson eye-sweep',
    description: 'Razor-sharp glowing crimson optics with sweeping corner light trails.',
    rarity: 'epic',
    primary: '#f43f5e',
    secondary: '#fecdd3',
  },
  {
    id: 'seraph_winglets',
    name: 'Seraph Pinions',
    subtitle: 'Layered crystalline wings',
    description: 'Twin multi-feathered radiant pinions that flare gracefully in motion.',
    rarity: 'epic',
    primary: '#fde047',
    secondary: '#fef9c3',
  },
  {
    id: 'kitsune_spirit',
    name: 'Kitsune Foxfire Ears',
    subtitle: 'Spirit ears + twin foxfire wisps',
    description: 'Sleek spirit fox ears paired with circling azure & rose foxfire flames.',
    rarity: 'epic',
    primary: '#38bdf8',
    secondary: '#f472b6',
  },
  {
    id: 'frost_orbitals',
    name: 'Glacial Needle Orbit',
    subtitle: '3 orbiting ice shards',
    description: 'Three razor-thin crystalline frost needles gliding calmly around your core.',
    rarity: 'epic',
    primary: '#67e8f9',
    secondary: '#e0f2fe',
  },
  {
    id: 'chrono_gears',
    name: 'Chrono Clockwork Halo',
    subtitle: 'Rotating twin gear sigils',
    description: 'Counter-rotating gold & cyan clockwork rings ticking around your frame.',
    rarity: 'epic',
    primary: '#fbbf24',
    secondary: '#22d3ee',
  },
  {
    id: 'phantom_horns',
    name: 'Spectral Moth Crest',
    subtitle: 'Luminous teal-violet feelers',
    description: 'Sweeping bioluminescent moth antennae and glowing dusk-wing arcs.',
    rarity: 'epic',
    primary: '#2dd4bf',
    secondary: '#c084fc',
  },

  // === LEGENDARY (COVERT): Dramatic animated crowns, wings & lightning ===
  {
    id: 'eclipse_crown',
    name: 'Twin Eclipse Crown',
    subtitle: 'Solar-Lunar filigree + orbs',
    description: 'Split gold-and-cyan crown with orbiting Sun and Moon pearls.',
    rarity: 'legendary',
    primary: '#fbbf24',
    secondary: '#38bdf8',
  },
  {
    id: 'thunder_crest',
    name: 'Raijin Arc Aura',
    subtitle: 'Crackling storm crown & arcs',
    description: 'Dancing golden lightning filaments and storm-arc nodes orbiting your helm.',
    rarity: 'legendary',
    primary: '#facc15',
    secondary: '#38bdf8',
  },
  {
    id: 'demon_third_eye',
    name: 'Oni Third-Eye Sigil',
    subtitle: 'Awakened demon brow eye + aura',
    description: 'Piercing crimson-gold third eye hovering above your helm with ember sparks.',
    rarity: 'legendary',
    primary: '#f43f5e',
    secondary: '#fde047',
  },
  {
    id: 'astral_wings',
    name: 'Astral Blade Pinions',
    subtitle: 'Sweeping energy blade wings',
    description: 'Layered geometric light-blade wings fanning cleanly in astral violet & cyan.',
    rarity: 'legendary',
    primary: '#a855f7',
    secondary: '#38bdf8',
  },
  {
    id: 'dragon_horncrown',
    name: 'Crimson Wyrm Crown',
    subtitle: 'Sweeping dragon horns + ember core',
    description: 'Sweeping molten-crimson wyrm horns cradling an orbiting golden dragon pearl.',
    rarity: 'legendary',
    primary: '#ef4444',
    secondary: '#fbbf24',
  },
  {
    id: 'cyber_mech_wings',
    name: 'Valkyrie Thruster Fins',
    subtitle: 'Articulated plasma wing fins',
    description: 'Sleek twin cyber-thruster wings venting crisp electric cyan light plumes.',
    rarity: 'legendary',
    primary: '#22d3ee',
    secondary: '#f472b6',
  },

  // === MYTHIC (EXCEEDINGLY RARE): Showstopping cosmic & prismatic centerpieces ===
  {
    id: 'sovereign_prism',
    name: 'Sovereign Prism Core',
    subtitle: 'Iridescent shifting halo + prisms',
    description: 'Continuously color-shifting prismatic halo with 4 orbiting crystal diamonds.',
    rarity: 'mythic',
    primary: '#fbbf24',
    secondary: '#22d3ee',
  },
  {
    id: 'abyss_crown',
    name: 'Abyssal Sovereign Horns',
    subtitle: 'Obsidian horns + fractured rift ring',
    description: 'Grand void-forged horns cradling a rotating crimson-violet rift ring.',
    rarity: 'mythic',
    primary: '#c084fc',
    secondary: '#f43f5e',
  },
  {
    id: 'celestial_astrolabe',
    name: 'Celestial Astrolabe',
    subtitle: 'Spinning star-chart rings',
    description: 'Twin counter-rotating golden star-chart rings with 4 twinkling constellation motes.',
    rarity: 'mythic',
    primary: '#fde047',
    secondary: '#f8fafc',
  },
  {
    id: 'eclipse_wings',
    name: 'Eclipse Seraph Wings',
    subtitle: 'Asymmetrical Solar & Lunar wings',
    description: 'Radiant Solar-Gold left wing and Lunar-Cyan right wing with floating eclipse halo.',
    rarity: 'mythic',
    primary: '#fbbf24',
    secondary: '#38bdf8',
  },
  {
    id: 'void_ouroboros',
    name: 'Abyssal Ouroboros',
    subtitle: 'Twin spiraling cosmic serpents',
    description: 'Counter-spiraling cosmic violet and crimson light trails orbiting your soul core.',
    rarity: 'mythic',
    primary: '#e879f9',
    secondary: '#fb7185',
  },
];

export const SKILL_EFFECTS_CATALOG: SkillEffectDef[] = [
  // === COMMON (MIL-SPEC): Subtle muted monochrome & steel tints ===
  {
    id: 'iron_mist',
    name: 'Tempered Steel',
    subtitle: 'Muted slate-silver skill tint',
    description: 'Applies a clean brushed-steel monochrome tone to slashes and projectiles.',
    rarity: 'common',
    primary: '#94a3b8',
    secondary: '#cbd5e1',
    core: '#f1f5f9',
  },
  {
    id: 'cobalt_wash',
    name: 'Muted Cobalt',
    subtitle: 'Flat tactical navy-blue tint',
    description: 'Recolors skill arcs and trails in understated tactical cobalt blue.',
    rarity: 'common',
    primary: '#3b82f6',
    secondary: '#93c5fd',
    core: '#eff6ff',
  },
  {
    id: 'ash_smoke',
    name: 'Charcoal Ash',
    subtitle: 'Smoky neutral grey edge',
    description: 'Minimalist muted charcoal-ash streaks across dashes and melee sweeps.',
    rarity: 'common',
    primary: '#78716c',
    secondary: '#d6d3d1',
    core: '#fafaf9',
  },

  // === RARE (RESTRICTED): Vivid elemental & neon combat themes ===
  {
    id: 'ember_forge',
    name: 'Cinder Forge',
    subtitle: 'Molten orange skill flames',
    description: 'Recolors slash arcs, dash trails, projectiles & waves in molten forge fire.',
    rarity: 'rare',
    primary: '#f97316',
    secondary: '#fde047',
    core: '#fff7ed',
  },
  {
    id: 'glacial_frost',
    name: 'Glacial Shatter',
    subtitle: 'Crystalline frost trails',
    description: 'Turns skills and dash streams into sharp glacial frostlight.',
    rarity: 'rare',
    primary: '#38bdf8',
    secondary: '#bae6fd',
    core: '#f0f9ff',
  },
  {
    id: 'venom_jade',
    name: 'Venom Viper',
    subtitle: 'Emerald-acid skill essence',
    description: 'Infuses weapon waves, zones and dashes with luminous jade energy.',
    rarity: 'rare',
    primary: '#22c55e',
    secondary: '#bef264',
    core: '#ecfccb',
  },
  {
    id: 'crimson_bloodmoon',
    name: 'Crimson Bloodmoon',
    subtitle: 'Blood-scarlet edge streaks',
    description: 'Razor scarlet arcs and crimson shockwave ripples on every skill cast.',
    rarity: 'rare',
    primary: '#e11d48',
    secondary: '#fda4af',
    core: '#fff1f2',
  },
  {
    id: 'cyber_neon',
    name: 'Hypergrid Neon',
    subtitle: 'Cyan-magenta synth pulses',
    description: 'Dual cyan & neon-pink laser edges across projectiles, arcs & dash echoes.',
    rarity: 'rare',
    primary: '#06b6d4',
    secondary: '#f472b6',
    core: '#ecfeff',
  },

  // === EPIC (CLASSIFIED): Stylized dual-tone signature themes ===
  {
    id: 'storm_sakura',
    name: 'Sakura Tempest',
    subtitle: 'Blossom-pink slash winds',
    description: 'Laces slash arcs and shockwaves with radiant sakura petal accents.',
    rarity: 'epic',
    primary: '#ec4899',
    secondary: '#fbcfe8',
    core: '#ffffff',
  },
  {
    id: 'void_riftfire',
    name: 'Abyssal Voidfire',
    subtitle: 'Rift-purple starlight bursts',
    description: 'Surrounds skills, zones & crescents with crackling ultraviolet void rings.',
    rarity: 'epic',
    primary: '#9333ea',
    secondary: '#e879f9',
    core: '#fae8ff',
  },
  {
    id: 'thunder_tempest',
    name: 'Raijin Stormgold',
    subtitle: 'Electric gold & sky-blue arcs',
    description: 'Charges every slash, dash & bolt with blazing thunder-gold and cyan lightning.',
    rarity: 'epic',
    primary: '#eab308',
    secondary: '#38bdf8',
    core: '#fef9c3',
  },
  {
    id: 'phantom_iris',
    name: 'Obsidian Phantasm',
    subtitle: 'Ultraviolet & ghost-mint flare',
    description: 'Haunting spectral violet trails edged with luminous ghostly mint cores.',
    rarity: 'epic',
    primary: '#6366f1',
    secondary: '#5eead4',
    core: '#f0fdfa',
  },

  // === LEGENDARY (COVERT): High-contrast divine & elemental power themes ===
  {
    id: 'celestial_gold',
    name: 'Celestial Seraph',
    subtitle: 'Radiant golden divine flare',
    description: 'Gilded golden-white halos, gleaming arrows & sacred shockwave rings.',
    rarity: 'legendary',
    primary: '#f59e0b',
    secondary: '#fef08a',
    core: '#ffffff',
  },
  {
    id: 'eclipse_duality',
    name: 'Eclipse Duality',
    subtitle: 'Twin Solar & Lunar arcs',
    description: 'Intertwines solar gold and lunar cyan dual rings across all skill FX.',
    rarity: 'legendary',
    primary: '#fbbf24',
    secondary: '#38bdf8',
    core: '#ffffff',
  },
  {
    id: 'infernal_supernova',
    name: 'Solar Supernova',
    subtitle: 'Blazing crimson-gold flare',
    description: 'Explodes every slash and shockwave in molten crimson rimmed by white-gold fire.',
    rarity: 'legendary',
    primary: '#dc2626',
    secondary: '#fbbf24',
    core: '#fffbeb',
  },
  {
    id: 'glacial_aurora',
    name: 'Boreal Aurora',
    subtitle: 'Emerald-cyan northern lights',
    description: 'Streams iridescent boreal emerald and arctic cyan ribbons across every attack.',
    rarity: 'legendary',
    primary: '#10b981',
    secondary: '#67e8f9',
    core: '#ecfeff',
  },

  // === MYTHIC (EXCEEDINGLY RARE): Animated shifting spectrum VFX ===
  {
    id: 'cosmic_prismatic',
    name: 'Sovereign Prismatic',
    subtitle: 'Spectrum-shifting mythic FX',
    description: 'Continuously shifts every slash, wave, zone & dash through Sovereign spectrum.',
    rarity: 'mythic',
    primary: '#fbbf24',
    secondary: '#22d3ee',
    core: '#ffffff',
    prismatic: true,
  },
  {
    id: 'chronos_astral',
    name: 'Astral Nebula',
    subtitle: 'Cosmic galaxy-shifting FX',
    description: 'Cycles all skills across starlight violet, nebula rose, astral cyan & star-gold.',
    rarity: 'mythic',
    primary: '#a855f7',
    secondary: '#f472b6',
    core: '#f8fafc',
    prismatic: true,
  },
  {
    id: 'hellfire_eclipse',
    name: 'Cataclysmic Eclipse',
    subtitle: 'Shifting Solar-Blood-Void FX',
    description: 'Cycles slashes and waves through blazing solar gold, blood scarlet, void indigo & lunar cyan.',
    rarity: 'mythic',
    primary: '#ef4444',
    secondary: '#fde047',
    core: '#ffffff',
    prismatic: true,
  },

  // === SECRET (RAREST TIER · 0.5%): 12 Individual Zodiac Signs & Cosmic Galaxy ===
  {
    id: 'zodiac_aries',
    name: 'Zodiac: Aries',
    subtitle: 'Blazing Ram-Horn Charge VFX',
    description: 'SECRET — Scorches every slash, wave, and dash with blazing scarlet-gold ram horns and war-ram constellations.',
    rarity: 'secret',
    primary: '#ef4444',
    secondary: '#fbbf24',
    core: '#fef08a',
    prismatic: true,
  },
  {
    id: 'zodiac_taurus',
    name: 'Zodiac: Taurus',
    subtitle: 'Iron Bull Earth-Tremor VFX',
    description: 'SECRET — Forges bronze-amber bull-horn shockwaves and steadfast golden earth-hex seals around every cast.',
    rarity: 'secret',
    primary: '#d97706',
    secondary: '#fbbf24',
    core: '#fef9c3',
    prismatic: true,
  },
  {
    id: 'zodiac_gemini',
    name: 'Zodiac: Gemini',
    subtitle: 'Twin-Mirrored Starlight VFX',
    description: 'SECRET — Splits arcs and skill rings with twin mirrored cyan and rose-gold celestial blades.',
    rarity: 'secret',
    primary: '#38bdf8',
    secondary: '#f472b6',
    core: '#ffffff',
    prismatic: true,
  },
  {
    id: 'zodiac_cancer',
    name: 'Zodiac: Cancer',
    subtitle: 'Tidal Crescent Pincer VFX',
    description: 'SECRET — Surrounds every strike with pearlescent aqua crab-pincer claws and moon-tide halo ripples.',
    rarity: 'secret',
    primary: '#06b6d4',
    secondary: '#a5f3fc',
    core: '#ecfeff',
    prismatic: true,
  },
  {
    id: 'zodiac_leo',
    name: 'Zodiac: Leo',
    subtitle: 'Solar Lion-Mane Supernova VFX',
    description: 'SECRET — Crowned in roaring solar-gold lion-mane rays, ember flares, and regal starburst crests.',
    rarity: 'secret',
    primary: '#f59e0b',
    secondary: '#fb7185',
    core: '#fef08a',
    prismatic: true,
  },
  {
    id: 'zodiac_virgo',
    name: 'Zodiac: Virgo',
    subtitle: 'Seraph Feather & Starlight VFX',
    description: 'SECRET — Etches emerald-jade angel wings, luminous feather runes, and pure starlight prisms on every skill.',
    rarity: 'secret',
    primary: '#10b981',
    secondary: '#6ee7b7',
    core: '#f0fdf4',
    prismatic: true,
  },
  {
    id: 'zodiac_libra',
    name: 'Zodiac: Libra',
    subtitle: 'Balanced Astral Scales VFX',
    description: 'SECRET — Projects symmetrical royal-indigo and celestial-gold equilibrium scales across slashes and zones.',
    rarity: 'secret',
    primary: '#6366f1',
    secondary: '#fde047',
    core: '#ffffff',
    prismatic: true,
  },
  {
    id: 'zodiac_scorpio',
    name: 'Zodiac: Scorpio',
    subtitle: 'Venom Stinger & Pincer VFX',
    description: 'SECRET — Strikes with segmented chitinous scorpion tails, razor pincer claws, and venomous crimson-violet fangs.',
    rarity: 'secret',
    primary: '#e11d48',
    secondary: '#c084fc',
    core: '#ffe4e6',
    prismatic: true,
  },
  {
    id: 'zodiac_sagittarius',
    name: 'Zodiac: Sagittarius',
    subtitle: 'Centaur Star-Bow Comet VFX',
    description: 'SECRET — Launches piercing sky-cyan comet fletching and radiant archer-bow arcs through every attack.',
    rarity: 'secret',
    primary: '#0ea5e9',
    secondary: '#fde047',
    core: '#ffffff',
    prismatic: true,
  },
  {
    id: 'zodiac_capricorn',
    name: 'Zodiac: Capricorn',
    subtitle: 'Sea-Goat Crystal Horn VFX',
    description: 'SECRET — Channels obsidian-teal crystal spires and curved sea-goat horn sigils in every wave.',
    rarity: 'secret',
    primary: '#14b8a6',
    secondary: '#fbbf24',
    core: '#ccfbf1',
    prismatic: true,
  },
  {
    id: 'zodiac_aquarius',
    name: 'Zodiac: Aquarius',
    subtitle: 'Starlight Water-Bearer VFX',
    description: 'SECRET — Streams electric sapphire tide ribbons and constellation urn ripples across the battlefield.',
    rarity: 'secret',
    primary: '#3b82f6',
    secondary: '#67e8f9',
    core: '#eff6ff',
    prismatic: true,
  },
  {
    id: 'zodiac_pisces',
    name: 'Zodiac: Pisces',
    subtitle: 'Twin Orbiting Star-Koi VFX',
    description: 'SECRET — Weaves counter-swimming orchid-magenta and ice-cyan astral koi fishlight trails around skills.',
    rarity: 'secret',
    primary: '#ec4899',
    secondary: '#38bdf8',
    core: '#fdf2f8',
    prismatic: true,
  },
  {
    id: 'galaxy_nebula',
    name: 'Cosmic Galaxy',
    subtitle: 'Spiral Nebula & Orbiting Starfield VFX',
    description: 'SECRET — Unlocks swirling 3-arm spiral galaxies, deep nebula ribbons, twinkling stars, and orbiting cosmos cores.',
    rarity: 'secret',
    primary: '#8b5cf6',
    secondary: '#f472b6',
    core: '#67e8f9',
    prismatic: true,
  },
];

export interface SoulsProfile {
  souls: number;
  unlockedCosmetics: CosmeticId[];
  equippedCosmetic: CosmeticId | null;
  unlockedSkillEffects: SkillEffectId[];
  equippedSkillEffect: SkillEffectId | null;
  totalRuns: number;
  totalChestsOpened: number;
}

const SOULS_PROFILE_KEY = 'dungeon_bouncer_souls_profile_v1';

const DEFAULT_SOULS_PROFILE: SoulsProfile = {
  souls: 0,
  unlockedCosmetics: [],
  equippedCosmetic: null,
  unlockedSkillEffects: [],
  equippedSkillEffect: null,
  totalRuns: 0,
  totalChestsOpened: 0,
};

export function loadSoulsProfile(): SoulsProfile {
  try {
    const raw = localStorage.getItem(SOULS_PROFILE_KEY);
    if (!raw) return { ...DEFAULT_SOULS_PROFILE };
    const parsed = JSON.parse(raw) || {};
    const validCosIds = new Set(COSMETICS_CATALOG.map((c) => c.id));
    const validFxIds = new Set(SKILL_EFFECTS_CATALOG.map((e) => e.id));
    const unlockedCosmetics = Array.isArray(parsed.unlockedCosmetics)
      ? parsed.unlockedCosmetics.filter((id: CosmeticId) => validCosIds.has(id))
      : [];
    const migrateFxId = (rawId: unknown): SkillEffectId | null => {
      if (rawId === 'zodiac_celestial') return 'zodiac_leo';
      return typeof rawId === 'string' && validFxIds.has(rawId as SkillEffectId)
        ? (rawId as SkillEffectId)
        : null;
    };
    const fxSet = new Set<SkillEffectId>();
    if (Array.isArray(parsed.unlockedSkillEffects)) {
      for (const rawId of parsed.unlockedSkillEffects) {
        const m = migrateFxId(rawId);
        if (m) fxSet.add(m);
      }
    }
    const unlockedSkillEffects = Array.from(fxSet);
    const equippedCosmetic =
      parsed.equippedCosmetic && unlockedCosmetics.includes(parsed.equippedCosmetic)
        ? parsed.equippedCosmetic
        : null;
    const migratedEqFx = migrateFxId(parsed.equippedSkillEffect);
    const equippedSkillEffect =
      migratedEqFx && unlockedSkillEffects.includes(migratedEqFx) ? migratedEqFx : null;
    return {
      souls: Math.max(0, Math.floor(Number(parsed.souls) || 0)),
      unlockedCosmetics,
      equippedCosmetic,
      unlockedSkillEffects,
      equippedSkillEffect,
      totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
      totalChestsOpened: Math.max(0, Math.floor(Number(parsed.totalChestsOpened) || 0)),
    };
  } catch {
    return { ...DEFAULT_SOULS_PROFILE };
  }
}

export function saveSoulsProfile(profile: SoulsProfile): SoulsProfile {
  try {
    localStorage.setItem(SOULS_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
  return profile;
}

export function getCosmeticDef(id?: CosmeticId | null): CosmeticDef | null {
  if (!id) return null;
  return COSMETICS_CATALOG.find((c) => c.id === id) || null;
}

export function getSkillEffectDef(id?: SkillEffectId | null): SkillEffectDef | null {
  if (!id) return null;
  return SKILL_EFFECTS_CATALOG.find((e) => e.id === id) || null;
}

export interface SkillEffectPalette {
  primary: string;
  secondary: string;
  core: string;
  prismatic: boolean;
}

const PRISM_PALETTES: readonly SkillEffectPalette[] = [
  { primary: '#fbbf24', secondary: '#c084fc', core: '#ffffff', prismatic: true },
  { primary: '#38bdf8', secondary: '#f43f5e', core: '#ffffff', prismatic: true },
  { primary: '#c084fc', secondary: '#34d399', core: '#ffffff', prismatic: true },
  { primary: '#f43f5e', secondary: '#fbbf24', core: '#ffffff', prismatic: true },
  { primary: '#34d399', secondary: '#38bdf8', core: '#ffffff', prismatic: true },
];

const ASTRAL_PALETTES: readonly SkillEffectPalette[] = [
  { primary: '#a855f7', secondary: '#f472b6', core: '#f8fafc', prismatic: true },
  { primary: '#38bdf8', secondary: '#c084fc', core: '#f8fafc', prismatic: true },
  { primary: '#f472b6', secondary: '#fde047', core: '#ffffff', prismatic: true },
  { primary: '#818cf8', secondary: '#2dd4bf', core: '#f8fafc', prismatic: true },
];

const HELLFIRE_ECLIPSE_PALETTES: readonly SkillEffectPalette[] = [
  { primary: '#ef4444', secondary: '#fbbf24', core: '#ffffff', prismatic: true },
  { primary: '#fbbf24', secondary: '#38bdf8', core: '#ffffff', prismatic: true },
  { primary: '#7c3aed', secondary: '#f43f5e', core: '#fae8ff', prismatic: true },
  { primary: '#38bdf8', secondary: '#fde047', core: '#ffffff', prismatic: true },
];

const ZODIAC_SIGN_BANKS: Partial<Record<SkillEffectId, readonly SkillEffectPalette[]>> = {
  zodiac_aries: [
    { primary: '#ef4444', secondary: '#fbbf24', core: '#fef08a', prismatic: true },
    { primary: '#f97316', secondary: '#fde047', core: '#ffffff', prismatic: true },
  ],
  zodiac_taurus: [
    { primary: '#d97706', secondary: '#fbbf24', core: '#fef9c3', prismatic: true },
    { primary: '#b45309', secondary: '#a3e635', core: '#fef08a', prismatic: true },
  ],
  zodiac_gemini: [
    { primary: '#38bdf8', secondary: '#f472b6', core: '#ffffff', prismatic: true },
    { primary: '#f472b6', secondary: '#38bdf8', core: '#fef9c3', prismatic: true },
  ],
  zodiac_cancer: [
    { primary: '#06b6d4', secondary: '#a5f3fc', core: '#ecfeff', prismatic: true },
    { primary: '#22d3ee', secondary: '#e0f2fe', core: '#ffffff', prismatic: true },
  ],
  zodiac_leo: [
    { primary: '#f59e0b', secondary: '#fb7185', core: '#fef08a', prismatic: true },
    { primary: '#fbbf24', secondary: '#fde047', core: '#ffffff', prismatic: true },
  ],
  zodiac_virgo: [
    { primary: '#10b981', secondary: '#6ee7b7', core: '#f0fdf4', prismatic: true },
    { primary: '#34d399', secondary: '#a7f3d0', core: '#ffffff', prismatic: true },
  ],
  zodiac_libra: [
    { primary: '#6366f1', secondary: '#fde047', core: '#ffffff', prismatic: true },
    { primary: '#818cf8', secondary: '#38bdf8', core: '#fef08a', prismatic: true },
  ],
  zodiac_scorpio: [
    { primary: '#e11d48', secondary: '#c084fc', core: '#ffe4e6', prismatic: true },
    { primary: '#9f1239', secondary: '#f43f5e', core: '#f0abfc', prismatic: true },
  ],
  zodiac_sagittarius: [
    { primary: '#0ea5e9', secondary: '#fde047', core: '#ffffff', prismatic: true },
    { primary: '#38bdf8', secondary: '#fb923c', core: '#fef9c3', prismatic: true },
  ],
  zodiac_capricorn: [
    { primary: '#14b8a6', secondary: '#fbbf24', core: '#ccfbf1', prismatic: true },
    { primary: '#0d9488', secondary: '#94a3b8', core: '#fde047', prismatic: true },
  ],
  zodiac_aquarius: [
    { primary: '#3b82f6', secondary: '#67e8f9', core: '#eff6ff', prismatic: true },
    { primary: '#0284c7', secondary: '#a5f3fc', core: '#ffffff', prismatic: true },
  ],
  zodiac_pisces: [
    { primary: '#ec4899', secondary: '#38bdf8', core: '#fdf2f8', prismatic: true },
    { primary: '#f472b6', secondary: '#67e8f9', core: '#ffffff', prismatic: true },
  ],
  galaxy_nebula: [
    { primary: '#8b5cf6', secondary: '#f472b6', core: '#67e8f9', prismatic: true },
    { primary: '#6366f1', secondary: '#38bdf8', core: '#f0abfc', prismatic: true },
    { primary: '#a855f7', secondary: '#fde047', core: '#ffffff', prismatic: true },
  ],
};

const STATIC_EFFECT_PALETTES: Partial<Record<SkillEffectId, SkillEffectPalette>> = {};
for (const def of SKILL_EFFECTS_CATALOG) {
  if (!def.prismatic) {
    STATIC_EFFECT_PALETTES[def.id] = {
      primary: def.primary,
      secondary: def.secondary,
      core: def.core,
      prismatic: false,
    };
  }
}

export function getSkillEffectPalette(
  effectId?: SkillEffectId | null,
  nowMs = 0
): SkillEffectPalette | null {
  if (!effectId) return null;
  const cached = STATIC_EFFECT_PALETTES[effectId];
  if (cached) return cached;
  const def = getSkillEffectDef(effectId);
  if (!def) return null;
  if (def.prismatic) {
    const bank =
      ZODIAC_SIGN_BANKS[effectId] ||
      (effectId === 'chronos_astral'
        ? ASTRAL_PALETTES
        : effectId === 'hellfire_eclipse'
        ? HELLFIRE_ECLIPSE_PALETTES
        : PRISM_PALETTES);
    const idx = Math.floor(nowMs / 210) % bank.length;
    return bank[idx < 0 ? 0 : idx];
  }
  return null;
}

export interface RunSoulsResult {
  totalSouls: number;
  breakdown: {
    base: number;
    bosses: number;
    combat: number;
    technique: number;
    victory: number;
    multiplier: number;
  };
}

/**
 * Calibrated so a Slayer ('medium') run defeating the 1st boss averages ~700 Souls,
 * while partial runs still reward players cleanly and deeper/Nightmare clears scale up.
 */
export function computeRunSoulsAward(params: {
  difficulty: DifficultyKey;
  mode: GameMode;
  bossesDefeated: number;
  score: number;
  kills: number;
  grazes: number;
  maxCombo: number;
  roomDepth: number;
  victory: boolean;
  cheated?: boolean;
}): RunSoulsResult {
  if (params.cheated || params.mode === 'tutorial' || params.mode === 'teamwork_practice') {
    return {
      totalSouls: 0,
      breakdown: { base: 0, bosses: 0, combat: 0, technique: 0, victory: 0, multiplier: 1 },
    };
  }

  const multiplier =
    params.difficulty === 'easy'
      ? 0.75
      : params.difficulty === 'cataclysm'
      ? 1.9
      : params.difficulty === 'hard'
      ? 1.4
      : 1.0;

  const bosses = Math.max(0, params.bossesDefeated);
  const base = 60;
  const bossBonus = bosses * 340;
  const combatRaw = Math.min(165, Math.round(params.score / 36));
  const depthOffset = params.mode === 'boss_rush' ? bosses * 50 : Math.min(85, Math.max(0, params.roomDepth - 1) * 14);
  const combat = combatRaw + depthOffset;
  const technique = Math.min(155, Math.round(params.kills * 1.8 + params.grazes * 7 + params.maxCombo * 5));
  const victory = params.victory ? 260 : 0;

  const subtotal = base + bossBonus + combat + technique + victory;
  const totalSouls = Math.max(40, Math.round(subtotal * multiplier));

  return {
    totalSouls,
    breakdown: {
      base: Math.round(base * multiplier),
      bosses: Math.round(bossBonus * multiplier),
      combat: Math.round(combat * multiplier),
      technique: Math.round(technique * multiplier),
      victory: Math.round(victory * multiplier),
      multiplier,
    },
  };
}

export type CaseKind = 'cosmetic' | 'skill_effect';

export type CaseItem =
  | { kind: 'cosmetic'; def: CosmeticDef }
  | { kind: 'skill_effect'; def: SkillEffectDef }
  | { kind: 'empty' };

export interface CaseRollOutcome {
  kind: CaseKind;
  cost: number;
  winner: CaseItem;
  reelItems: CaseItem[];
  winningIndex: number;
  isDuplicate: boolean;
  refundSouls: number;
}

function pickWeightedItem<T extends { rarity: ItemRarity }>(catalog: T[]): T {
  const allRarities: ItemRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic', 'secret'];
  const rarities = allRarities.filter((r) => catalog.some((item) => item.rarity === r));
  const totalWeight = rarities.reduce((acc, r) => acc + RARITY_META[r].weight, 0);
  let rRoll = Math.random() * totalWeight;
  let chosenRarity: ItemRarity = rarities[0] || 'common';
  for (const r of rarities) {
    rRoll -= RARITY_META[r].weight;
    if (rRoll <= 0) {
      chosenRarity = r;
      break;
    }
  }
  const pool = catalog.filter((item) => item.rarity === chosenRarity);
  const finalPool = pool.length > 0 ? pool : catalog;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function buildCaseRoll(kind: CaseKind, profile: SoulsProfile): CaseRollOutcome {
  const cost = kind === 'cosmetic' ? COSMETIC_CASE_COST : SKILL_EFFECT_CASE_COST;
  const reelCount = 48;
  const winningIndex = 39;

  const pickNonEmptyItem = (): CaseItem =>
    kind === 'cosmetic'
      ? { kind: 'cosmetic', def: pickWeightedItem(COSMETICS_CATALOG) }
      : { kind: 'skill_effect', def: pickWeightedItem(SKILL_EFFECTS_CATALOG) };

  const pickTileItem = (): CaseItem =>
    Math.random() < EMPTY_CASE_CHANCE ? { kind: 'empty' } : pickNonEmptyItem();

  const winner = pickTileItem();
  const reelItems: CaseItem[] = [];
  for (let i = 0; i < reelCount; i++) {
    reelItems.push(i === winningIndex ? winner : pickTileItem());
  }

  const isDuplicate =
    winner.kind === 'empty'
      ? false
      : winner.kind === 'cosmetic'
      ? profile.unlockedCosmetics.includes(winner.def.id)
      : profile.unlockedSkillEffects.includes(winner.def.id);

  const refundSouls =
    winner.kind === 'empty' || !isDuplicate
      ? 0
      : Math.round(cost * RARITY_META[winner.def.rarity].refundRatio);

  return {
    kind,
    cost,
    winner,
    reelItems,
    winningIndex,
    isDuplicate,
    refundSouls,
  };
}
