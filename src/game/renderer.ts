import { GameRuntime, getBossVariantDef, getTentacleSegments } from './engine';
import { getSkillEffectPalette } from './cosmetics';
import { CANVAS_HEIGHT, CANVAS_WIDTH, ChestRarity, computeRecallYieldMultiplier, CosmeticId, DungeonGate, Enemy, getGateHallwayBounds, HeroClassId, HudSettings, LOOT_RARITY_META, MobileSkillAimState, Player, PlayerId, PlayerProjectile, RECALL_SHARDS_REQUIRED, SkillEffectId, WEAPONS_CATALOG, WeaponId } from './types';

// Offscreen caches to eliminate per-frame shadowBlur and radial gradient allocations
const bgCache = new Map<string, HTMLCanvasElement>();
const bulletCache = new Map<string, HTMLCanvasElement>();
const auraGlowCache = new Map<string, HTMLCanvasElement>();
const zodiacStarCache = new Map<string, HTMLCanvasElement>();
const zodiacEmblemCache = new Map<string, HTMLCanvasElement>();
const zodiacWheelCache = new Map<string, HTMLCanvasElement>();
const zodiacPlateCache = new Map<string, HTMLCanvasElement>();
const soulPreviewBgCache = new Map<string, HTMLCanvasElement>();
const gateMeasureCache = new WeakMap<
  DungeonGate,
  {
    sig: string;
    titleW: number;
    resolvedRoles: { label: string; color: string }[];
    chipWidths: number[];
    rolesRowW: number;
    variantPart: string;
    varLine: string;
    varW: number;
  }
>();
const MAX_BG_CACHE = 4;
const MAX_BULLET_CACHE = 192;
const MAX_AURA_CACHE = 8;
const MAX_ZODIAC_STAR_CACHE = 48;
const MAX_ZODIAC_EMBLEM_CACHE = 48;
const MAX_ZODIAC_WHEEL_CACHE = 36;
const MAX_ZODIAC_PLATE_CACHE = 64;
const MAX_PREVIEW_BG_CACHE = 4;

// Reusable scratch buffers & static dash patterns (zero per-frame heap churn)
const zodiacKunaiGroups = new Map<string, PlayerProjectile[]>();

const DASH_EMPTY: number[] = [];
const DASH_4_3: number[] = [4, 3];
const DASH_4_4: number[] = [4, 4];
const DASH_4_5: number[] = [4, 5];
const DASH_5_3: number[] = [5, 3];
const DASH_5_4: number[] = [5, 4];
const DASH_5_5: number[] = [5, 5];
const DASH_6_4: number[] = [6, 4];
const DASH_6_5: number[] = [6, 5];
const DASH_6_6: number[] = [6, 6];
const DASH_7_5: number[] = [7, 5];
const DASH_7_6: number[] = [7, 6];
const DASH_8_5: number[] = [8, 5];
const DASH_8_6: number[] = [8, 6];
const DASH_8_7: number[] = [8, 7];
const DASH_8_8: number[] = [8, 8];
const DASH_10_6: number[] = [10, 6];
const DASH_10_7: number[] = [10, 7];
const DASH_10_8: number[] = [10, 8];
const DASH_10_10: number[] = [10, 10];
const DASH_11_10: number[] = [11, 10];
const DASH_12_6: number[] = [12, 6];
const DASH_12_8: number[] = [12, 8];
const DASH_12_10: number[] = [12, 10];
const DASH_12_12: number[] = [12, 12];
const DASH_14_6: number[] = [14, 6];
const DASH_14_8: number[] = [14, 8];
const DASH_15_14: number[] = [15, 14];
const DASH_16_8: number[] = [16, 8];
const DASH_16_10: number[] = [16, 10];
const DASH_18_10: number[] = [18, 10];
const VOID_RING_DASHES: number[][] = [DASH_7_6, DASH_11_10, DASH_15_14];

const BOSS_GATE_ROLE_STYLE: Record<string, { label: string; color: string }> = {
  tank_shield: { label: 'TANK', color: '#38bdf8' },
  holy_staff: { label: 'HOLY STAFF', color: '#fde047' },
  ranger_bow: { label: 'BOW', color: '#34d399' },
  assassin_blades: { label: 'ASSASSIN', color: '#c084fc' },
  warrior_greatsword: { label: 'GREATSWORD', color: '#f87171' },
};

const CHEST_STYLE_BY_RARITY: Record<
  ChestRarity,
  {
    label: string;
    glow: string;
    border: string;
    body: string;
    bodyOpen: string;
    lid: string;
    lidOpen: string;
    band: string;
    text: string;
  }
> = {
  small: {
    label: 'SMALL CHEST',
    glow: 'rgba(148, 163, 184, 0.20)',
    border: '#cbd5e1',
    body: '#57534e',
    bodyOpen: '#332f2c',
    lid: '#78716c',
    lidOpen: '#44403c',
    band: '#94a3b8',
    text: '#e2e8f0',
  },
  epic: {
    label: 'EPIC CHEST',
    glow: 'rgba(168, 85, 247, 0.28)',
    border: '#c084fc',
    body: '#3b0764',
    bodyOpen: '#23043c',
    lid: '#581c87',
    lidOpen: '#310a4e',
    band: '#a855f7',
    text: '#d8b4fe',
  },
  legendary: {
    label: 'LEGENDARY CHEST',
    glow: 'rgba(251, 191, 36, 0.30)',
    border: '#fbbf24',
    body: '#78350f',
    bodyOpen: '#451a03',
    lid: '#92400e',
    lidOpen: '#5c2608',
    band: '#fbbf24',
    text: '#fde047',
  },
  mythical: {
    label: 'MYTHICAL CHEST',
    glow: 'rgba(244, 63, 94, 0.34)',
    border: '#fb7185',
    body: '#4c0519',
    bodyOpen: '#2d030f',
    lid: '#881337',
    lidOpen: '#4c0519',
    band: '#f43f5e',
    text: '#fda4af',
  },
};

function getAuraGlowSprite(
  key: string,
  innerRgba: string,
  midRgba: string,
  outerR: number
): HTMLCanvasElement {
  const r = Math.max(32, Math.round(outerR));
  const fullKey = `${key}_${r}`;
  const cached = auraGlowCache.get(fullKey);
  if (cached) return cached;
  if (auraGlowCache.size >= MAX_AURA_CACHE) {
    const oldestKey = auraGlowCache.keys().next().value;
    if (oldestKey !== undefined) {
      const old = auraGlowCache.get(oldestKey);
      if (old) {
        old.width = 0;
        old.height = 0;
      }
      auraGlowCache.delete(oldestKey);
    }
  }
  const off = document.createElement('canvas');
  off.width = r * 2;
  off.height = r * 2;
  const octx = off.getContext('2d');
  if (octx) {
    const g = octx.createRadialGradient(r, r, 16, r, r, r);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.55, midRgba);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(r, r, r, 0, Math.PI * 2);
    octx.fill();
  }
  auraGlowCache.set(fullKey, off);
  return off;
}

function evictOldestCanvasCache(cache: Map<string, HTMLCanvasElement>, maxEntries: number): void {
  if (cache.size < maxEntries) return;
  const oldestKey = cache.keys().next().value;
  if (oldestKey !== undefined) {
    const old = cache.get(oldestKey);
    if (old) {
      old.width = 0;
      old.height = 0;
    }
    cache.delete(oldestKey);
  }
}

export function clearRendererCaches(): void {
  const clearMap = (cache: Map<string, HTMLCanvasElement>) => {
    cache.forEach((cvs) => {
      cvs.width = 0;
      cvs.height = 0;
    });
    cache.clear();
  };
  clearMap(bgCache);
  clearMap(bulletCache);
  clearMap(auraGlowCache);
  clearMap(zodiacStarCache);
  clearMap(zodiacEmblemCache);
  clearMap(zodiacWheelCache);
  clearMap(zodiacPlateCache);
  clearMap(soulPreviewBgCache);
  zodiacKunaiGroups.clear();
}

function getArenaBgCanvas(realm: 'iron' | 'void' | 'oni' | 'eclipse', width: number, height: number): HTMLCanvasElement {
  const key = `${realm}_${width}x${height}`;
  const existing = bgCache.get(key);
  if (existing) return existing;
  if (bgCache.size >= MAX_BG_CACHE) {
    const oldestKey = bgCache.keys().next().value;
    if (oldestKey !== undefined) {
      const old = bgCache.get(oldestKey);
      if (old) {
        old.width = 0;
        old.height = 0;
      }
      bgCache.delete(oldestKey);
    }
  }

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  if (octx) {
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.hypot(width, height) * 0.55;

    const palette =
      realm === 'eclipse'
        ? {
            baseA: '#0b091c',
            baseB: '#100d27',
            tileAlt: '#151233',
            tileHighlight: 'rgba(251, 191, 36, 0.04)',
            seam: '#04030c',
            wallTop: '#1e1945',
            wallFace: '#100c29',
            wallRim: 'rgba(251, 191, 36, 0.34)',
            accentA: 'rgba(251, 191, 36, 0.16)',
            accentB: 'rgba(56, 189, 248, 0.14)',
            crack: 'rgba(3, 2, 10, 0.55)',
          }
        : realm === 'oni'
        ? {
            baseA: '#130504',
            baseB: '#1a0705',
            tileAlt: '#220907',
            tileHighlight: 'rgba(249, 115, 22, 0.045)',
            seam: '#070101',
            wallTop: '#330c09',
            wallFace: '#1b0504',
            wallRim: 'rgba(249, 115, 22, 0.36)',
            accentA: 'rgba(249, 115, 22, 0.16)',
            accentB: 'rgba(239, 68, 68, 0.14)',
            crack: 'rgba(8, 1, 1, 0.6)',
          }
        : realm === 'void'
        ? {
            baseA: '#0b0319',
            baseB: '#120526',
            tileAlt: '#190833',
            tileHighlight: 'rgba(192, 132, 252, 0.045)',
            seam: '#04010a',
            wallTop: '#260b47',
            wallFace: '#130526',
            wallRim: 'rgba(192, 132, 252, 0.35)',
            accentA: 'rgba(168, 85, 247, 0.16)',
            accentB: 'rgba(244, 63, 94, 0.12)',
            crack: 'rgba(4, 0, 12, 0.58)',
          }
        : {
            baseA: '#060d18',
            baseB: '#091423',
            tileAlt: '#0d1b2f',
            tileHighlight: 'rgba(56, 189, 248, 0.04)',
            seam: '#02060d',
            wallTop: '#16273f',
            wallFace: '#0b1626',
            wallRim: 'rgba(56, 189, 248, 0.32)',
            accentA: 'rgba(56, 189, 248, 0.14)',
            accentB: 'rgba(148, 163, 184, 0.1)',
            crack: 'rgba(2, 5, 11, 0.58)',
          };

    // Base radial depth gradient (baked once)
    const bg = octx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
    bg.addColorStop(0, palette.baseB);
    bg.addColorStop(0.65, palette.baseA);
    bg.addColorStop(1, '#020206');
    octx.fillStyle = bg;
    octx.fillRect(0, 0, width, height);

    // Baked Flagstone / Steel-Plate Tile Grid (2-tone cel-shaded tiles with inked mortar)
    const tileS = 64;
    const cols = Math.ceil(width / tileS);
    const rows = Math.ceil(height / tileS);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = c * tileS;
        const ty = r * tileS;
        const hash = ((c * 73856093) ^ (r * 19349663)) >>> 0;
        if (hash % 3 === 0) {
          octx.fillStyle = palette.tileAlt;
          octx.globalAlpha = 0.42;
          octx.fillRect(tx + 2, ty + 2, tileS - 4, tileS - 4);
        }
        // Top-left cel rim highlight on scattered plates
        if (hash % 2 === 0) {
          octx.globalAlpha = 1;
          octx.fillStyle = palette.tileHighlight;
          octx.fillRect(tx + 2, ty + 2, tileS - 5, 2);
          octx.fillRect(tx + 2, ty + 2, 2, tileS - 5);
        }
        // Subtle hand-inked stone crack or rivet on select tiles
        if (hash % 7 === 0) {
          octx.globalAlpha = 1;
          octx.strokeStyle = palette.crack;
          octx.lineWidth = 1.5;
          octx.beginPath();
          octx.moveTo(tx + 14, ty + 18);
          octx.lineTo(tx + 28, ty + 26);
          octx.lineTo(tx + 38, ty + 21);
          octx.stroke();
        } else if (realm === 'iron' && hash % 5 === 0) {
          octx.globalAlpha = 0.35;
          octx.fillStyle = '#020617';
          octx.fillRect(tx + 6, ty + 6, 3, 3);
          octx.fillRect(tx + tileS - 9, ty + 6, 3, 3);
        }
      }
    }
    octx.globalAlpha = 1;

    // Inked Flagstone Seam Lines
    octx.strokeStyle = palette.seam;
    octx.lineWidth = 2;
    octx.beginPath();
    for (let x = 0; x <= width; x += tileS) {
      octx.moveTo(x, 0);
      octx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += tileS) {
      octx.moveTo(0, y);
      octx.lineTo(width, y);
    }
    octx.stroke();

    // Center Arena Inked Cel-Shaded Ritual / Tactical Medallion
    octx.strokeStyle = palette.accentA;
    octx.lineWidth = 3;
    octx.beginPath();
    octx.arc(cx, cy, 146, 0, Math.PI * 2);
    octx.stroke();

    octx.strokeStyle = palette.accentB;
    octx.lineWidth = 2;
    octx.beginPath();
    octx.arc(cx, cy, 186, 0, Math.PI * 2);
    octx.stroke();

    // Octagonal / Star Emblem inside center seal
    octx.strokeStyle = palette.accentA;
    octx.lineWidth = 2;
    octx.beginPath();
    const pts = realm === 'void' ? 6 : realm === 'oni' ? 8 : realm === 'eclipse' ? 12 : 8;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = i % 2 === 0 ? 142 : 96;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) octx.moveTo(px, py);
      else octx.lineTo(px, py);
    }
    octx.stroke();

    if (width > 900) {
      octx.strokeStyle = palette.accentB;
      octx.lineWidth = 2;
      octx.beginPath();
      octx.arc(cx, cy, 340, 0, Math.PI * 2);
      octx.stroke();
      octx.beginPath();
      octx.arc(cx, cy, 460, 0, Math.PI * 2);
      octx.stroke();
    }

    // 2.5D Beveled Arena Perimeter Masonry Frame (baked once)
    const wallPad = 14;
    octx.strokeStyle = '#020617';
    octx.lineWidth = 10;
    octx.strokeRect(5, 5, width - 10, height - 10);

    // Top 2.5D overhanging wall face (gives strong top-down depth)
    octx.fillStyle = palette.wallTop;
    octx.fillRect(0, 0, width, 10);
    octx.fillStyle = palette.wallFace;
    octx.fillRect(10, 10, width - 20, 8);
    octx.fillStyle = palette.wallRim;
    octx.fillRect(10, 9, width - 20, 2);

    // Corner Bastion Blocks
    const bSize = 26;
    const corners = [
      [0, 0],
      [width - bSize, 0],
      [0, height - bSize],
      [width - bSize, height - bSize],
    ];
    for (const [bx, by] of corners) {
      octx.fillStyle = palette.wallTop;
      octx.strokeStyle = '#020617';
      octx.lineWidth = 3;
      octx.fillRect(bx + 2, by + 2, bSize - 4, bSize - 4);
      octx.strokeRect(bx + 2, by + 2, bSize - 4, bSize - 4);
      octx.fillStyle = palette.wallRim;
      octx.fillRect(bx + 6, by + 6, bSize - 12, 3);
    }

    // Subtle edge vignette
    const vig = octx.createRadialGradient(
      cx,
      cy,
      Math.min(width, height) * 0.34,
      cx,
      cy,
      outerR * 0.96
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.58)');
    octx.fillStyle = vig;
    octx.fillRect(wallPad - wallPad, 0, width, height);
  }

  bgCache.set(key, off);
  return off;
}

function getBulletSprite(
  shape: 'orb' | 'shard' | 'ember' | 'missile' | 'lance',
  color: string,
  size: number
): HTMLCanvasElement {
  const s = Math.max(8, Math.round(size));
  const key = `${shape}_${color}_${s}`;
  const cached = bulletCache.get(key);
  if (cached) return cached;
  if (bulletCache.size >= MAX_BULLET_CACHE) {
    const oldestKey = bulletCache.keys().next().value;
    if (oldestKey !== undefined) {
      const old = bulletCache.get(oldestKey);
      if (old) {
        old.width = 0;
        old.height = 0;
      }
      bulletCache.delete(oldestKey);
    }
  }

  const pad = Math.ceil(s * 0.72);
  const dim = s + pad * 2;
  const off = document.createElement('canvas');
  off.width = dim;
  off.height = dim;
  const octx = off.getContext('2d');
  if (octx) {
    const cx = dim / 2;
    const cy = dim / 2;
    const r = s / 2;
    octx.lineJoin = 'round';
    octx.lineCap = 'round';

    // Crisp outer glow ring (pre-rendered once — zero runtime cost)
    const halo = octx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r + pad);
    halo.addColorStop(0, `${color}aa`);
    halo.addColorStop(0.55, `${color}38`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = halo;
    octx.beginPath();
    octx.arc(cx, cy, r + pad, 0, Math.PI * 2);
    octx.fill();

    if (shape === 'shard') {
      // Bold-Ink Cel-Shaded Void Crystal Shard
      octx.fillStyle = '#090314';
      octx.strokeStyle = '#020617';
      octx.lineWidth = 3.2;
      octx.beginPath();
      octx.moveTo(cx + r * 1.38, cy);
      octx.lineTo(cx, cy - r * 0.74);
      octx.lineTo(cx - r * 1.18, cy);
      octx.lineTo(cx, cy + r * 0.74);
      octx.closePath();
      octx.stroke();

      octx.fillStyle = color;
      octx.fill();

      // Cel-shaded top highlight facet
      octx.fillStyle = '#ffffff';
      octx.beginPath();
      octx.moveTo(cx + r * 1.05, cy);
      octx.lineTo(cx, cy - r * 0.5);
      octx.lineTo(cx - r * 0.7, cy);
      octx.closePath();
      octx.fill();
    } else if (shape === 'ember') {
      // Bold-Ink Cel-Shaded Hellfire Star Ember
      octx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.18 : r * 0.64;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) octx.moveTo(px, py);
        else octx.lineTo(px, py);
      }
      octx.closePath();
      octx.strokeStyle = '#020617';
      octx.lineWidth = 3;
      octx.stroke();
      octx.fillStyle = color;
      octx.fill();

      octx.fillStyle = '#fef08a';
      octx.beginPath();
      octx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = '#ffffff';
      octx.beginPath();
      octx.arc(cx - r * 0.12, cy - r * 0.12, r * 0.2, 0, Math.PI * 2);
      octx.fill();
    } else if (shape === 'missile') {
      // Bold-Ink Cel-Shaded Seeker Warhead (pointing +X)
      octx.fillStyle = '#f97316';
      octx.strokeStyle = '#020617';
      octx.lineWidth = 2.4;
      octx.beginPath();
      octx.moveTo(cx - r * 0.65, cy - r * 0.42);
      octx.lineTo(cx - r * 1.5, cy);
      octx.lineTo(cx - r * 0.65, cy + r * 0.42);
      octx.closePath();
      octx.fill();
      octx.stroke();

      octx.fillStyle = '#1e293b';
      octx.beginPath();
      octx.moveTo(cx + r * 1.28, cy);
      octx.lineTo(cx + r * 0.15, cy - r * 0.58);
      octx.lineTo(cx - r * 0.82, cy - r * 0.46);
      octx.lineTo(cx - r * 0.82, cy + r * 0.46);
      octx.lineTo(cx + r * 0.15, cy + r * 0.58);
      octx.closePath();
      octx.fill();
      octx.strokeStyle = color;
      octx.lineWidth = 1.8;
      octx.stroke();

      octx.fillStyle = '#ffffff';
      octx.beginPath();
      octx.arc(cx + r * 0.3, cy, r * 0.24, 0, Math.PI * 2);
      octx.fill();
    } else if (shape === 'lance') {
      // Bold-Ink Cel-Shaded Piercing Rail-Spear (pointing +X)
      octx.beginPath();
      octx.moveTo(cx + r * 1.5, cy);
      octx.lineTo(cx - r * 0.2, cy - r * 0.48);
      octx.lineTo(cx - r * 1.35, cy);
      octx.lineTo(cx - r * 0.2, cy + r * 0.48);
      octx.closePath();
      octx.strokeStyle = '#020617';
      octx.lineWidth = 3;
      octx.stroke();
      octx.fillStyle = color;
      octx.fill();

      octx.fillStyle = '#ffffff';
      octx.beginPath();
      octx.moveTo(cx + r * 1.05, cy);
      octx.lineTo(cx - r * 0.1, cy - r * 0.22);
      octx.lineTo(cx - r * 0.85, cy);
      octx.lineTo(cx - r * 0.1, cy + r * 0.22);
      octx.closePath();
      octx.fill();
    } else {
      // Bold-Ink Cel-Shaded Energy Orb with Crisp Crescent Rim
      octx.fillStyle = '#020617';
      octx.beginPath();
      octx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
      octx.fill();

      octx.fillStyle = color;
      octx.beginPath();
      octx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
      octx.fill();

      octx.fillStyle = '#ffffff';
      octx.beginPath();
      octx.arc(cx - r * 0.14, cy - r * 0.14, r * 0.42, 0, Math.PI * 2);
      octx.fill();
    }
  }

  bulletCache.set(key, off);
  return off;
}

export function drawCosmeticAccent(
  ctx: CanvasRenderingContext2D,
  cid: CosmeticId,
  r: number,
  now: number
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ink = '#020617';
  const browY = -r * 0.56;
  const eyeY = -r * 0.34;
  const topY = -r * 0.92;

  if (cid === 'steel_headband') {
    // Inked cel-shaded shinobi forehead protector
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, browY - 2.6, r * 1.24, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();

    // Brushed steel front plate + specular highlight
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, browY - 3.2, r * 0.68, 6.2, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-r * 0.24, browY - 2, r * 0.48, 1.6);
  } else if (cid === 'cobalt_studs') {
    [-1, 1].forEach((side) => {
      const sx = side * (r * 0.84);
      const sy = 2;
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4.2);
      ctx.lineTo(sx + 3.6, sy);
      ctx.lineTo(sx, sy + 4.2);
      ctx.lineTo(sx - 3.6, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(sx - 0.8, sy - 1, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === 'amber_trim') {
    // Inked bronze crown collar rim
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 0.72, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 0.72, -Math.PI * 0.72, -Math.PI * 0.42);
    ctx.stroke();
  } else if (cid === 'slate_visor_bar') {
    // Inked tactical anime visor shades
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, eyeY - 2.6);
    ctx.lineTo(r * 0.58, eyeY - 2.6);
    ctx.lineTo(r * 0.46, eyeY + 2.6);
    ctx.lineTo(-r * 0.46, eyeY + 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Diagonal anime glass shine
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, eyeY + 1.6);
    ctx.lineTo(-r * 0.08, eyeY - 1.6);
    ctx.moveTo(r * 0.1, eyeY + 1.6);
    ctx.lineTo(r * 0.24, eyeY - 1.6);
    ctx.stroke();
  } else if (cid === 'ember_halo') {
    const hover = Math.sin(now / 260) * 1.4;
    const hy = topY - 6 + hover;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, hy, r * 0.62, 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, hy, r * 0.58, 3.1, 0, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  } else if (cid === 'frost_diadem') {
    const hover = Math.sin(now / 300) * 0.9;
    const dy = browY - 4 + hover;
    // Side crystal wings
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 2, dy + 1);
      ctx.lineTo(side * 8.5, dy - 3);
      ctx.lineTo(side * 5.5, dy + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    // Center ice diamond
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, dy - 7);
    ctx.lineTo(4.2, dy);
    ctx.lineTo(0, dy + 4.5);
    ctx.lineTo(-4.2, dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(0, dy - 5);
    ctx.lineTo(2.2, dy);
    ctx.lineTo(0, dy + 2);
    ctx.closePath();
    ctx.fill();
  } else if (cid === 'jade_charm') {
    const a = now / 440;
    const jx = Math.cos(a) * (r + 8);
    const jy = Math.sin(a) * (r * 0.68) - 2;
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(jx, jy - 5.2);
    ctx.lineTo(jx + 3.4, jy);
    ctx.lineTo(jx, jy + 5.2);
    ctx.lineTo(jx - 3.4, jy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.arc(jx - 0.6, jy - 1.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'cyber_rings') {
    const tilt = (now / 700) % Math.PI;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -1, r + 7.5, r * 0.4, tilt, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, r + 7.5, r * 0.4, -tilt, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (cid === 'oni_mini_horns') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.36), topY + 3);
      ctx.quadraticCurveTo(side * (r * 0.78), topY - 4, side * (r * 0.64), topY - 12);
      ctx.quadraticCurveTo(side * (r * 0.42), topY - 3, side * (r * 0.16), topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold horn tip cel highlight
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(side * (r * 0.61), topY - 10, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === 'phantom_scarf') {
    const wave1 = Math.sin(now / 150) * 3.8;
    const wave2 = Math.cos(now / 150) * 2.8;
    // Inked flowing twin anime ninja scarf
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 2);
    ctx.quadraticCurveTo(-r - 9, 4 + wave1, -r - 17, 7 + wave2);
    ctx.stroke();
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, 5);
    ctx.quadraticCurveTo(-r - 7, 9 - wave2, -r - 14, 12 + wave1);
    ctx.stroke();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (cid === 'valkyrie_plume') {
    const sway = Math.sin(now / 240) * 1.1;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.56), eyeY);
      ctx.quadraticCurveTo(side * (r + 8), topY - 3 + sway, side * (r + 12), topY - 10 + sway);
      ctx.lineTo(side * (r + 7), eyeY - 2 + sway * 0.6);
      ctx.lineTo(side * (r + 10), eyeY + 3 + sway * 0.4);
      ctx.lineTo(side * (r * 0.56), eyeY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.62), eyeY);
      ctx.lineTo(side * (r + 8.5), topY - 5 + sway);
      ctx.lineTo(side * (r + 4.5), eyeY + 1);
      ctx.closePath();
      ctx.fill();
    });
  } else if (cid === 'samurai_crest') {
    // Inked golden kuwagata crescent crest
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, browY - 1);
    ctx.quadraticCurveTo(-9.5, browY - 4, -8.5, browY - 13);
    ctx.quadraticCurveTo(-4, browY - 7, 0, browY - 5.5);
    ctx.quadraticCurveTo(4, browY - 7, 8.5, browY - 13);
    ctx.quadraticCurveTo(9.5, browY - 4, 0, browY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, browY - 3.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'void_motes') {
    const ang = now / 300;
    const d = r + 9.5;
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, d, ang, ang + Math.PI * 1.55);
    ctx.stroke();
    [0, Math.PI].forEach((off, idx) => {
      const mx = Math.cos(ang + off) * d;
      const my = Math.sin(ang + off) * d;
      ctx.fillStyle = idx === 0 ? '#a855f7' : '#e879f9';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mx, my - 4.8);
      ctx.lineTo(mx + 1.8, my - 1.8);
      ctx.lineTo(mx + 4.8, my);
      ctx.lineTo(mx + 1.8, my + 1.8);
      ctx.lineTo(mx, my + 4.8);
      ctx.lineTo(mx - 1.8, my + 1.8);
      ctx.lineTo(mx - 4.8, my);
      ctx.lineTo(mx - 1.8, my - 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === 'crimson_visor') {
    // Bold anime Kamina-style crimson optic shades
    const flare = Math.sin(now / 140) * 1.3;
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, eyeY - 6 + flare);
    ctx.lineTo(0, eyeY - 2.5);
    ctx.lineTo(r * 0.92, eyeY - 6 - flare);
    ctx.lineTo(r * 0.52, eyeY + 3.5);
    ctx.lineTo(0, eyeY + 1.5);
    ctx.lineTo(-r * 0.52, eyeY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, eyeY - 3.5);
    ctx.lineTo(-r * 0.16, eyeY - 1.6);
    ctx.moveTo(r * 0.18, eyeY - 1.6);
    ctx.lineTo(r * 0.55, eyeY - 3.5);
    ctx.stroke();
  } else if (cid === 'seraph_winglets') {
    const flap = Math.sin(now / 180) * 2.4;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.65), -2);
      ctx.lineTo(side * (r + 14), -13 + flap);
      ctx.lineTo(side * (r + 9), -3 + flap * 0.6);
      ctx.lineTo(side * (r + 12), 3 + flap * 0.5);
      ctx.lineTo(side * (r + 5), 6 + flap * 0.3);
      ctx.lineTo(side * (r * 0.62), 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fefce8';
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.72), -1);
      ctx.lineTo(side * (r + 11.5), -10 + flap);
      ctx.lineTo(side * (r + 6), -1);
      ctx.closePath();
      ctx.fill();
    });
  } else if (cid === 'kitsune_spirit') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * 3.5, topY + 3);
      ctx.lineTo(side * 11, topY - 10);
      ctx.lineTo(side * 12.2, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(side * 5.8, topY + 1);
      ctx.lineTo(side * 10, topY - 6.5);
      ctx.lineTo(side * 10.6, topY + 1);
      ctx.closePath();
      ctx.fill();
    });
    const wAng = now / 320;
    [0, Math.PI].forEach((off, idx) => {
      const wx = Math.cos(wAng + off) * (r + 10);
      const wy = Math.sin(wAng + off) * (r * 0.68) - 2;
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#f472b6';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wx - 0.6, wy - 0.6, 1.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cid === 'frost_orbitals') {
    const baseA = now / 400;
    for (let i = 0; i < 3; i++) {
      const a = baseA + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * (r + 10);
      const sy = Math.sin(a) * (r + 10);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -5.2);
      ctx.lineTo(2.8, 0);
      ctx.lineTo(0, 5.2);
      ctx.lineTo(-2.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -4.4);
      ctx.lineTo(1.8, 0);
      ctx.lineTo(0, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (cid === 'chrono_gears') {
    const rot = now / 450;
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
      ctx.lineTo(Math.cos(a) * (r + 12.5), Math.sin(a) * (r + 12.5));
      ctx.stroke();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.rotate(-rot * 2);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash(DASH_4_4);
    ctx.beginPath();
    ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.restore();
  } else if (cid === 'phantom_horns') {
    const sway = Math.sin(now / 180) * 1.8;
    [-1, 1].forEach((side) => {
      // Feathered moth feeler plumes
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(side * 4, topY + 2);
      ctx.quadraticCurveTo(side * 11, topY - 8, side * 14, topY - 13 + sway);
      ctx.stroke();
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(side * 14, topY - 13 + sway, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dusk moth wings at shoulders
      ctx.fillStyle = 'rgba(192, 132, 252, 0.72)';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.65), -1);
      ctx.quadraticCurveTo(side * (r + 13), -8 + sway, side * (r + 9), 7);
      ctx.lineTo(side * (r * 0.62), 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (cid === 'eclipse_crown') {
    const hover = Math.sin(now / 260) * 1.3;
    const cyCrown = topY - 7 + hover;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, cyCrown, 7.6, Math.PI * 0.55, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, cyCrown, 7.6, -Math.PI * 0.38, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, cyCrown - 2.4, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const oa = now / 360;
    [
      { off: 0, col: '#fbbf24' },
      { off: Math.PI, col: '#38bdf8' },
    ].forEach(({ off, col }) => {
      const px = Math.cos(oa + off) * (r + 9);
      const py = Math.sin(oa + off) * 5.5 - r * 0.48;
      ctx.fillStyle = col;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (cid === 'thunder_crest') {
    const pulse = Math.sin(now / 90) * 1.1;
    // Raijin back-halo ring + storm tomoe drums
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -2, r + 9, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    for (let d = 0; d < 3; d++) {
      const da = Math.PI * 1.2 + d * (Math.PI * 0.3);
      const dx = Math.cos(da) * (r + 9);
      const dy = -2 + Math.sin(da) * (r + 9);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    [-1, 1].forEach((side) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.42), topY + 2);
      ctx.lineTo(side * (r * 0.78), topY - 5 + pulse);
      ctx.lineTo(side * (r * 0.54), topY - 6);
      ctx.lineTo(side * (r * 0.92), topY - 14 - pulse);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    });
  } else if (cid === 'demon_third_eye') {
    const hover = Math.sin(now / 260) * 1.0;
    const ey = topY - 5 + hover;
    ctx.fillStyle = '#1e1b2e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-7.5, ey);
    ctx.quadraticCurveTo(0, ey - 6.5, 7.5, ey);
    ctx.quadraticCurveTo(0, ey + 6.5, -7.5, ey);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, ey, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.fillRect(-0.8, ey - 2, 1.6, 4);
  } else if (cid === 'astral_wings') {
    const pulseW = Math.sin(now / 200) * 2.4;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#9333ea';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.65), -3);
      ctx.lineTo(side * (r + 15), -13 + pulseW);
      ctx.lineTo(side * (r + 6), 0);
      ctx.lineTo(side * (r + 13), 5 + pulseW * 0.7);
      ctx.lineTo(side * (r * 0.6), 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.72), 1);
      ctx.lineTo(side * (r + 12), 4 + pulseW * 0.7);
      ctx.lineTo(side * (r * 0.68), 5);
      ctx.closePath();
      ctx.fill();
    });
  } else if (cid === 'dragon_horncrown') {
    const hover = Math.sin(now / 250) * 1.1;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.34), topY + 3);
      ctx.quadraticCurveTo(side * (r * 0.96), topY - 4, side * (r * 0.88), topY - 15);
      ctx.quadraticCurveTo(side * (r * 0.56), topY - 5, side * (r * 0.16), topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(side * (r * 0.82), topY - 12.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, topY - 9 + hover, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.9, topY - 10 + hover, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'cyber_mech_wings') {
    const pulse = Math.sin(now / 150) * 1.6;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.65), -4);
      ctx.lineTo(side * (r + 14), -12 + pulse);
      ctx.lineTo(side * (r + 11), -1 + pulse * 0.5);
      ctx.lineTo(side * (r + 13), 7 + pulse * 0.7);
      ctx.lineTo(side * (r * 0.62), 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.82), -3);
      ctx.lineTo(side * (r + 12), -10 + pulse);
      ctx.lineTo(side * (r + 9), -2 + pulse * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.82), 2);
      ctx.lineTo(side * (r + 11), 6 + pulse * 0.7);
      ctx.lineTo(side * (r * 0.78), 4);
      ctx.closePath();
      ctx.fill();
    });
  } else if (cid === 'sovereign_prism') {
    const hue = (now * 0.16) % 360;
    const hover = Math.sin(now / 240) * 1.3;
    const hy = topY - 6 + hover;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, hy, r * 0.66, 3.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `hsl(${hue}, 92%, 68%)`;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const oa = now / 350;
    for (let i = 0; i < 4; i++) {
      const a = oa + (i * Math.PI) / 2;
      const px = Math.cos(a) * (r + 9.5);
      const py = Math.sin(a) * (r + 9.5);
      ctx.fillStyle = `hsl(${(hue + i * 75) % 360}, 95%, 70%)`;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py - 3.8);
      ctx.lineTo(px + 2.8, py);
      ctx.lineTo(px, py + 3.8);
      ctx.lineTo(px - 2.8, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (cid === 'abyss_crown') {
    const hover = Math.sin(now / 280) * 1.2;
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#6b21a8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.42), topY + 2);
      ctx.quadraticCurveTo(side * (r * 0.96), topY - 6, side * (r * 0.56), topY - 16);
      ctx.quadraticCurveTo(side * (r * 0.52), topY - 5, side * (r * 0.22), topY + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    const hy = topY - 8 + hover;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.8;
    ctx.setLineDash(DASH_5_3);
    ctx.beginPath();
    ctx.ellipse(0, hy, r * 0.58, 2.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, hy, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cid === 'celestial_astrolabe') {
    ctx.save();
    ctx.rotate(now / 480);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 10.5, r + 4, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.rotate(-now / 240);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 4, r + 10.5, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const sx = Math.cos(a) * (r + 9);
      const sy = Math.sin(a) * (r + 9);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f8fafc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (cid === 'eclipse_wings') {
    const flap = Math.sin(now / 190) * 2.5;
    // Solar-Gold Left Wing
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-(r * 0.65), -3);
    ctx.lineTo(-(r + 16), -14 + flap);
    ctx.lineTo(-(r + 11), -2 + flap * 0.5);
    ctx.lineTo(-(r + 14), 6 + flap * 0.4);
    ctx.lineTo(-(r * 0.62), 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-(r * 0.72), -1);
    ctx.lineTo(-(r + 13), -11 + flap);
    ctx.lineTo(-(r + 7), -1);
    ctx.closePath();
    ctx.fill();

    // Lunar-Cyan Right Wing
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(r * 0.65, -3);
    ctx.lineTo(r + 16, -14 + flap);
    ctx.lineTo(r + 11, -2 + flap * 0.5);
    ctx.lineTo(r + 14, 6 + flap * 0.4);
    ctx.lineTo(r * 0.62, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -1);
    ctx.lineTo(r + 13, -11 + flap);
    ctx.lineTo(r + 7, -1);
    ctx.closePath();
    ctx.fill();

    // Split Eclipse Halo
    const hy = topY - 7;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, hy, 6.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, hy, 6.6, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, hy, 6.6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
  } else if (cid === 'void_ouroboros') {
    const a = now / 280;
    const d = r + 9.5;
    [
      { off: 0, col: '#e879f9' },
      { off: Math.PI, col: '#fb7185' },
    ].forEach(({ off, col }) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(0, 0, d, a + off, a + off + Math.PI * 0.78);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      const hx = Math.cos(a + off + Math.PI * 0.78) * d;
      const hy = Math.sin(a + off + Math.PI * 0.78) * d;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }
  ctx.restore();
}

export function renderLobbyHeroPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: {
    heroClass: HeroClassId;
    weaponId: WeaponId;
    colorHex: string;
    cosmeticId: CosmeticId | null;
    skillEffectId: SkillEffectId | null;
    ready?: boolean;
    now: number;
  }
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, width, height);

  const now = opts.now;
  const fxPal = getSkillEffectPalette(opts.skillEffectId, now);
  const vfxPrimary = fxPal ? fxPal.primary : opts.colorHex || '#38bdf8';
  const vfxSecondary = fxPal ? fxPal.secondary : '#bae6fd';
  const vfxCore = fxPal ? fxPal.core : '#ffffff';
  const hasVfx = Boolean(opts.skillEffectId);
  const isZodiac = isZodiacEffect(opts.skillEffectId);
  const isSecret = isSecretEffect(opts.skillEffectId);

  const cx = width * 0.5;
  const cy = height * 0.55;
  const plinthRx = Math.min(width * 0.36, 54);
  const plinthRy = Math.max(9, plinthRx * 0.32);

  // Obsidian studio backdrop radial sheen
  ctx.save();
  ctx.fillStyle = opts.ready ? 'rgba(16, 185, 129, 0.08)' : 'rgba(56, 189, 248, 0.06)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, width * 0.44, height * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cel-shaded rune pedestal
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, plinthRx, plinthRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = hasVfx ? vfxPrimary : opts.ready ? '#34d399' : `${opts.colorHex}88`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 15, plinthRx * 0.72, plinthRy * 0.68, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (hasVfx) {
    if (isSecret) {
      ctx.save();
      ctx.translate(cx, cy + 14);
      ctx.scale(1, 0.44);
      if (isGalaxyEffect(opts.skillEffectId)) {
        drawGalaxySpiral(ctx, 0, 0, plinthRx * 1.15, now / 700, vfxPrimary, vfxSecondary, vfxCore);
      } else {
        drawZodiacWheelRing(ctx, 0, 0, plinthRx * 1.15, now / 950, vfxPrimary, vfxSecondary, vfxCore);
        drawZodiacConstellation(ctx, opts.skillEffectId, 0, 0, plinthRx * 0.92, now / 1200, 0.85, now, {
          showBackdropDisc: true,
          lineScale: 0.88,
        });
      }
      ctx.restore();
    }

    const waveP = (now % 1750) / 1750;
    const waveR = 16 + waveP * (plinthRx * 0.92);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.7 * (1 - waveP));
    ctx.strokeStyle = vfxPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, waveR, waveR * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const r = Math.min(20, Math.max(15, width * 0.13));
  const bobY = Math.sin(now / 360) * 2.2;
  const aimAngle = 0.22 + Math.sin(now / 1100) * 0.14;
  const hx = cx;
  const hy = cy + bobY;

  if (hasVfx) {
    const slashPhase = (now % 1500) / 1500;
    if (slashPhase < 0.72) {
      const alpha = Math.sin((slashPhase / 0.72) * Math.PI);
      const rot = -0.8 + slashPhase * 1.85;
      ctx.save();
      ctx.translate(hx + 3, hy);
      ctx.globalAlpha = Math.max(0, alpha * 0.88);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.75, rot - 0.65, rot + 0.35);
      ctx.stroke();
      ctx.strokeStyle = vfxPrimary;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = vfxCore;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      if (isZodiac) {
        drawZodiacStar(
          ctx,
          Math.cos(rot + 0.35) * (r * 1.75),
          Math.sin(rot + 0.35) * (r * 1.75),
          4.2,
          rot,
          vfxCore,
          '#020617'
        );
      }
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(hx, hy);
  drawAnimeHeroBody(
    ctx,
    opts.heroClass,
    opts.colorHex,
    r,
    aimAngle,
    now / 1000,
    false,
    false,
    0,
    0,
    opts.weaponId !== 'none',
    0,
    0
  );
  if (opts.cosmeticId) {
    drawCosmeticAccent(ctx, opts.cosmeticId, r, now);
  }

  // Render equipped held weapon cleanly beside lobby character
  if (opts.weaponId !== 'none') {
    const ink = '#020617';
    const wDef = WEAPONS_CATALOG.find((w) => w.id === opts.weaponId);
    const wCol = wDef?.accent || '#fbbf24';
    ctx.save();
    ctx.rotate(aimAngle + Math.sin(now / 520) * 0.08);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (opts.weaponId === 'holy_staff') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(r - 4, 7);
      ctx.lineTo(r + 14, 7);
      ctx.stroke();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(r + 16, 7, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (opts.weaponId === 'tank_shield') {
      ctx.fillStyle = '#0c4a6e';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(r - 2, -10);
      ctx.lineTo(r + 5, -8);
      ctx.lineTo(r + 8, 0);
      ctx.lineTo(r + 5, 8);
      ctx.lineTo(r - 2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (opts.weaponId === 'assassin_blades') {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#c026d3';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r - 1, side * 6);
        ctx.lineTo(r + 15, side * 11);
        ctx.lineTo(r + 9, side * 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (opts.weaponId === 'warrior_greatsword') {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(r - 2, -12, 3.5, 11);
      ctx.strokeRect(r - 2, -12, 3.5, 11);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(r + 1.5, -10);
      ctx.lineTo(r + 21, -8.5);
      ctx.lineTo(r + 25, -6.5);
      ctx.lineTo(r + 19, -3);
      ctx.lineTo(r + 1.5, -3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (opts.weaponId === 'ranger_bow') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(r - 2, 0, 11, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = wCol;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r - 3, 0);
      ctx.lineTo(r + 13, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  if (hasVfx) {
    const orbAng = now / 560;
    const ox = hx + Math.cos(orbAng) * (plinthRx * 0.85);
    const oy = hy + Math.sin(orbAng) * 14;
    ctx.save();
    if (isZodiac) {
      // Crisp floating Zodiac Constellation Diagram emblem in upper-right corner of Lobby card
      const diagR = Math.min(18, Math.max(12, width * 0.115));
      drawZodiacConstellation(ctx, opts.skillEffectId, width - diagR - 10, diagR + 10, diagR, now / 1800, 0.92, now, {
        showBackdropDisc: true,
        showOuterRing: true,
        lineScale: 0.78,
      });
      // Weapon-matched Zodiac astral projectile preview in lobby
      const cycle = (now % 1600) / 1600;
      if (opts.weaponId === 'ranger_bow' && cycle < 0.8) {
        const ax = hx + 16 + cycle * 36;
        const ay = hy - 8;
        ctx.strokeStyle = vfxSecondary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ax - 16, ay + 2);
        ctx.lineTo(ax - 9, ay - 2);
        ctx.lineTo(ax, ay);
        ctx.stroke();
        drawZodiacStar(ctx, ax, ay, 4.4, now / 150, vfxCore, '#020617');
      } else {
        drawZodiacStar(ctx, ox, oy, 5, now / 220, vfxCore, '#020617');
      }
    } else if (isSecret) {
      drawSecretEffectMotif(ctx, opts.skillEffectId, ox, oy, 8.5, now / 360, now, vfxPrimary, vfxSecondary, vfxCore);
    } else {
      ctx.fillStyle = vfxSecondary;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawAnimeHeroBody(
  ctx: CanvasRenderingContext2D,
  heroClass: string,
  color: string,
  r: number,
  aimDir: number,
  animTime: number,
  empoweredStrike: boolean,
  dashImmune: boolean,
  vxSpeed = 0,
  vySpeed = 0,
  weaponActive = false,
  attackAnimTimer = 0,
  hurtAnimTimer = 0
): void {
  const ink = '#020617';
  const vx = Math.cos(aimDir) * 3.4;
  const vy = Math.sin(aimDir) * 2.2;
  const headY = -r * 0.34;
  const headR = r * 0.58;

  const moveSpeed = Math.hypot(vxSpeed, vySpeed);
  const speedNorm = Math.min(1, moveSpeed / 220);
  const isMoving = speedNorm > 0.06;
  const stride = isMoving ? Math.sin(animTime * 16) * speedNorm : 0;
  const idleBreath = Math.sin(animTime * 4.2) * (1 - speedNorm * 0.7);
  const attackFrac = Math.max(0, Math.min(1, attackAnimTimer / 0.28));
  const hurtFrac = Math.max(0, Math.min(1, hurtAnimTimer / 0.3));
  const blinkPhase = animTime % 3.4;
  const isBlinking =
    !dashImmune && !empoweredStrike && !weaponActive && attackFrac <= 0 && hurtFrac <= 0 && blinkPhase > 3.27;
  const scarfAmp = 2.4 + speedNorm * 4.2 + (dashImmune ? 4.5 : 0) + attackFrac * 3.5;
  const scarfFlutter = Math.sin(animTime * (10 + speedNorm * 9)) * scarfAmp;

  // 2.5D Ground contact shadow (shrinks slightly during dash or leap)
  const shadowScale = dashImmune ? 0.84 : 1 - Math.abs(stride) * 0.06 + hurtFrac * 0.06;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.9, r * 0.92 * shadowScale, r * 0.33 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp anime speed-lines trailing opposite velocity during Dash
  if (dashImmune) {
    ctx.fillStyle = `${color}36`;
    ctx.beginPath();
    ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
    ctx.fill();

    const moveAng = moveSpeed > 5 ? Math.atan2(vySpeed, vxSpeed) : aimDir;
    const tx = -Math.cos(moveAng);
    const ty = -Math.sin(moveAng);
    const px = -ty;
    const py = tx;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    [-1, 0, 1].forEach((lane) => {
      const off = lane * 7;
      ctx.beginPath();
      ctx.moveTo(px * off + tx * (r * 0.6), py * off + ty * (r * 0.6));
      ctx.lineTo(px * off + tx * (r * 1.9), py * off + ty * (r * 1.9));
      ctx.stroke();
    });
  }

  // Flowing anime scarf/cape trailing opposite aim/motion direction
  const backX = moveSpeed > 25 ? -vxSpeed / moveSpeed : -Math.cos(aimDir);
  const backY = moveSpeed > 25 ? -vySpeed / moveSpeed : -Math.sin(aimDir);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(
    backX * (r * 0.85) - 4,
    backY * (r * 0.65) + 5 + scarfFlutter,
    backX * (r * (1.42 + speedNorm * 0.35 + attackFrac * 0.2)) - 3,
    backY * (r * (1.0 + speedNorm * 0.2)) + 9 + scarfFlutter
  );
  ctx.lineTo(
    backX * (r * (1.12 + speedNorm * 0.25)) + 4,
    backY * (r * 0.78) + 12 - scarfFlutter * 0.6
  );
  ctx.lineTo(4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Animated Armored Boots / Stride Feet under torso (directional horizontal + vertical stride)
  ctx.save();
  const footDirX = moveSpeed > 15 ? (vxSpeed / moveSpeed) * 2.5 : Math.cos(aimDir) * 1.2;
  const leftFootY = r * 0.82 + stride * 4.0;
  const rightFootY = r * 0.82 - stride * 4.0;
  const leftFootX = -r * 0.28 + footDirX - stride * 1.6;
  const rightFootX = r * 0.28 + footDirX + stride * 1.6;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  [
    { x: leftFootX, y: leftFootY },
    { x: rightFootX, y: rightFootY },
  ].forEach((ft) => {
    ctx.beginPath();
    ctx.ellipse(ft.x, ft.y, r * 0.21, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();

  // Expressive anime squash-and-stretch + sprint lean + attack lunge + hurt wince
  ctx.save();
  const attackThrustX = attackFrac > 0 ? Math.cos(aimDir) * Math.sin(attackFrac * Math.PI) * 3.8 : 0;
  const attackThrustY = attackFrac > 0 ? Math.sin(aimDir) * Math.sin(attackFrac * Math.PI) * 2.4 : 0;
  const hurtJitter = hurtFrac > 0 ? Math.sin(animTime * 55) * 2.2 * hurtFrac : 0;
  ctx.translate(attackThrustX + hurtJitter, attackThrustY);

  const lean = dashImmune
    ? Math.max(-0.22, Math.min(0.22, vxSpeed * 0.00075))
    : attackFrac > 0
    ? Math.cos(aimDir) * 0.14 * Math.sin(attackFrac * Math.PI)
    : Math.max(-0.12, Math.min(0.12, vxSpeed * 0.00045));
  const stretchX = dashImmune
    ? 1.1
    : hurtFrac > 0
    ? 1.12
    : 1 - idleBreath * 0.02 + Math.abs(stride) * 0.03 + attackFrac * 0.08;
  const stretchY = dashImmune
    ? 0.91
    : hurtFrac > 0
    ? 0.86
    : 1 + idleBreath * 0.025 - Math.abs(stride) * 0.03 - attackFrac * 0.05;
  ctx.rotate(lean);
  ctx.scale(stretchX, stretchY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Articulated Cel-Shaded Shoulder Pauldrons & Swinging Gauntlet Arms
  const aimForwardX = Math.cos(aimDir);
  const aimForwardY = Math.sin(aimDir);
  [-1, 1].forEach((side) => {
    const pBounce = side * stride * 1.6;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(side * (r * 0.64), r * 0.28 + pBounce, r * 0.34, r * 0.28, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rim cel highlight on top edge of pauldron
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(side * (r * 0.64), r * 0.26 + pBounce, r * 0.24, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    // Animated Forearm Gauntlet Fist (swings opposite boots, lunges forward when attacking, braces on hurt)
    const swingY = -side * stride * 4.5 + (hurtFrac > 0 ? -3 : 0);
    const lungeFwd = side === 1 && attackFrac > 0 ? Math.sin(attackFrac * Math.PI) * 6.5 : 0;
    const handX = side * (r * 0.78) + aimForwardX * lungeFwd;
    const handY = r * 0.56 + swingY + aimForwardY * (lungeFwd * 0.7);
    ctx.fillStyle = hurtFrac > 0 ? '#fca5a5' : '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(handX, handY, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = attackFrac > 0 ? '#fef08a' : color;
    ctx.beginPath();
    ctx.arc(handX, handY, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  });

  // Chest armor plate
  ctx.fillStyle = hurtFrac > 0 ? '#7f1d1d' : '#1e293b';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, r * 0.08);
  ctx.lineTo(r * 0.56, r * 0.08);
  ctx.lineTo(r * 0.44, r * 0.8);
  ctx.lineTo(0, r * 0.9);
  ctx.lineTo(-r * 0.44, r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest shadow half + bright core trim
  ctx.fillStyle = hurtFrac > 0 ? '#450a0a' : '#0f172a';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.14);
  ctx.lineTo(r * 0.46, r * 0.14);
  ctx.lineTo(r * 0.38, r * 0.76);
  ctx.lineTo(0, r * 0.84);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.24);
  ctx.lineTo(r * 0.16, r * 0.42);
  ctx.lineTo(0, r * 0.62);
  ctx.lineTo(-r * 0.16, r * 0.42);
  ctx.closePath();
  ctx.fill();

  // Expressive Anime Head by Hero Class
  if (heroClass === 'ronin') {
    // KUROGANE: Spiky dark-indigo anime hair + headband + lower menpo mask + fierce eyes
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Anime face skin & dark lower mask
    ctx.fillStyle = '#fde6d2';
    ctx.beginPath();
    ctx.arc(vx * 0.28, headY + 1 + vy * 0.25, headR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Menpo steel half-mask
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.72, headY + 1.5);
    ctx.lineTo(headR * 0.72, headY + 1.5);
    ctx.quadraticCurveTo(0, headY + headR * 1.15, -headR * 0.72, headY + 1.5);
    ctx.fill();
    ctx.stroke();

    // Spiky swept anime bangs + hair tuft
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.96, headY - 1);
    ctx.lineTo(-headR * 1.24, headY - headR * 0.55);
    ctx.lineTo(-headR * 0.64, headY - headR * 0.58);
    ctx.lineTo(-headR * 0.45, headY - headR * 1.25);
    ctx.lineTo(0, headY - headR * 0.78);
    ctx.lineTo(headR * 0.48, headY - headR * 1.22);
    ctx.lineTo(headR * 0.72, headY - headR * 0.58);
    ctx.lineTo(headR * 1.22, headY - headR * 0.5);
    ctx.lineTo(headR * 0.92, headY - 1);
    ctx.lineTo(headR * 0.44, headY - headR * 0.22);
    ctx.lineTo(0, headY - headR * 0.04);
    ctx.lineTo(-headR * 0.44, headY - headR * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim highlight on hair
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.42, headY - headR * 0.92);
    ctx.lineTo(-headR * 0.08, headY - headR * 0.68);
    ctx.stroke();

    // Fierce angled anime eyes (blinks naturally while idle)
    const ex = vx * 0.52;
    const ey = headY - 0.5 + vy * 0.35;
    [-1, 1].forEach((side) => {
      if (isBlinking) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(ex + side * 1.8, ey + 0.2);
        ctx.lineTo(ex + side * 5.6, ey - 0.4);
        ctx.stroke();
      } else {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.moveTo(ex + side * 1.6, ey + 0.5);
        ctx.lineTo(ex + side * 5.8, ey - 2);
        ctx.lineTo(ex + side * 5.2, ey + 1.4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = empoweredStrike ? '#fde047' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(ex + side * 3.8, ey - 0.2, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex + side * 3.3, ey - 0.9, 1, 1);
      }
    });
  } else if (heroClass === 'phantom') {
    // VESPER: Dark anime assassin hood + asymmetrical silver-violet swept bangs + 1 piercing eye
    ctx.fillStyle = '#120726';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, headY - headR * 1.25);
    ctx.quadraticCurveTo(headR * 1.18, headY - headR * 0.45, headR * 0.95, headY + headR * 0.68);
    ctx.lineTo(0, headY + headR * 0.92);
    ctx.lineTo(-headR * 0.95, headY + headR * 0.68);
    ctx.quadraticCurveTo(-headR * 1.18, headY - headR * 0.45, 0, headY - headR * 1.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shadowed inner hood face
    ctx.fillStyle = '#090314';
    ctx.beginPath();
    ctx.arc(vx * 0.22, headY + 1, headR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Swept asymmetrical silver-violet anime bangs covering right eye
    ctx.fillStyle = '#c4b5fd';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.72, headY - headR * 0.55);
    ctx.quadraticCurveTo(0, headY - headR * 0.88, headR * 0.76, headY - headR * 0.25);
    ctx.lineTo(headR * 0.34, headY + headR * 0.38);
    ctx.lineTo(headR * 0.05, headY - headR * 0.05);
    ctx.lineTo(-headR * 0.22, headY + headR * 0.14);
    ctx.lineTo(-headR * 0.45, headY - headR * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing anime assassin eye peeking out (with natural idle blink)
    const ex = -3.8 + vx * 0.45;
    const ey = headY + 0.8 + vy * 0.35;
    if (isBlinking) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(ex - 2.4, ey);
      ctx.lineTo(ex + 2.2, ey + 0.4);
      ctx.stroke();
    } else {
      ctx.fillStyle = empoweredStrike ? '#fde047' : '#e879f9';
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, ey - 1.2);
      ctx.lineTo(ex + 2.4, ey + 0.2);
      ctx.lineTo(ex - 1.4, ey + 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 0.8, ey - 0.5, 1.1, 1.1);
    }
  } else if (heroClass === 'vanguard') {
    // TITAN-X: Cel-shaded anime mecha-paladin knight helm + V-crest + glowing optics
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.88, headY - headR * 0.45);
    ctx.lineTo(0, headY - headR * 1.1);
    ctx.lineTo(headR * 0.88, headY - headR * 0.45);
    ctx.lineTo(headR * 0.96, headY + headR * 0.48);
    ctx.lineTo(0, headY + headR * 0.95);
    ctx.lineTo(-headR * 0.96, headY + headR * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lit left bevel on helmet
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, headY - headR * 1.0);
    ctx.lineTo(-headR * 0.8, headY - headR * 0.42);
    ctx.lineTo(-headR * 0.82, headY + headR * 0.35);
    ctx.lineTo(0, headY + headR * 0.78);
    ctx.closePath();
    ctx.fill();

    // Dark recessed visor + glowing optics
    ctx.fillStyle = ink;
    ctx.fillRect(-headR * 0.62 + vx * 0.35, headY - 2 + vy * 0.3, headR * 1.24, 5.4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-headR * 0.48 + vx * 0.45, headY - 0.6 + vy * 0.4, headR * 0.96, 2.4);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-headR * 0.32 + vx * 0.45, headY - 0.6 + vy * 0.4, headR * 0.38, 1.1);

    // Gold Gundam-style V-crest
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, headY - headR * 0.38);
    ctx.lineTo(-headR * 1.1, headY - headR * 1.18);
    ctx.lineTo(-headR * 0.24, headY - headR * 0.68);
    ctx.lineTo(0, headY - headR * 0.85);
    ctx.lineTo(headR * 0.24, headY - headR * 0.68);
    ctx.lineTo(headR * 1.1, headY - headR * 1.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // RAIDEN (Volt): Energetic spiky golden anime hair + brow goggles + bright electric eyes
    ctx.fillStyle = '#fde6d2';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, headY + 1, headR * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiky golden-yellow anime hair crown
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.95, headY + 1);
    ctx.lineTo(-headR * 1.32, headY - headR * 0.42);
    ctx.lineTo(-headR * 0.72, headY - headR * 0.56);
    ctx.lineTo(-headR * 0.78, headY - headR * 1.24);
    ctx.lineTo(-headR * 0.16, headY - headR * 0.82);
    ctx.lineTo(headR * 0.08, headY - headR * 1.34);
    ctx.lineTo(headR * 0.42, headY - headR * 0.8);
    ctx.lineTo(headR * 1.04, headY - headR * 1.18);
    ctx.lineTo(headR * 0.82, headY - headR * 0.48);
    ctx.lineTo(headR * 1.32, headY - headR * 0.35);
    ctx.lineTo(headR * 0.92, headY + 1);
    ctx.lineTo(headR * 0.46, headY - headR * 0.18);
    ctx.lineTo(0, headY + 0.5);
    ctx.lineTo(-headR * 0.46, headY - headR * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tactical cyan brow goggles
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.66, headY - headR * 0.62, headR * 1.32, 4.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-headR * 0.52, headY - headR * 0.54, headR * 0.42, 2.2);
    ctx.fillRect(headR * 0.1, headY - headR * 0.54, headR * 0.42, 2.2);

    // Bright electric anime eyes (with natural idle blink)
    const ex = vx * 0.52;
    const ey = headY + 1.8 + vy * 0.35;
    [-1, 1].forEach((side) => {
      if (isBlinking) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(ex + side * 1.8, ey);
        ctx.lineTo(ex + side * 5.0, ey);
        ctx.stroke();
      } else {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(ex + side * 3.4, ey, 1.8, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = empoweredStrike ? '#fef08a' : '#facc15';
        ctx.beginPath();
        ctx.arc(ex + side * 3.4, ey, 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex + side * 3.0, ey - 1.1, 1, 1);
      }
    });
  }

  ctx.restore();
}

export function renderCosmeticThumbnail(
  ctx: CanvasRenderingContext2D,
  cosmeticId: CosmeticId,
  size: number,
  primary: string,
  secondary: string
): void {
  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(size * 0.35, size * 0.3, 2, size * 0.5, size * 0.5, size * 0.7);
  bg.addColorStop(0, `${primary}44`);
  bg.addColorStop(0.65, '#0b1120');
  bg.addColorStop(1, '#050811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.57);
  const r = size * 0.24;
  // Silhouette head/bust so the cosmetic reads clearly in the card
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -r * 0.34, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  drawCosmeticAccent(ctx, cosmeticId, r, 950);
  ctx.restore();
}

function isZodiacEffect(id: SkillEffectId | null | undefined): boolean {
  return Boolean(id && id.startsWith('zodiac_'));
}

function isGalaxyEffect(id: SkillEffectId | null | undefined): boolean {
  return id === 'galaxy_nebula';
}

function isSecretEffect(id: SkillEffectId | null | undefined): boolean {
  return isZodiacEffect(id) || isGalaxyEffect(id);
}

const CANON_ZODIAC_STAR_R = 12;

function getZodiacStarSprite(fill: string, inkStroke: string): HTMLCanvasElement {
  const key = `${fill}_${inkStroke}`;
  const cached = zodiacStarCache.get(key);
  if (cached) return cached;
  evictOldestCanvasCache(zodiacStarCache, MAX_ZODIAC_STAR_CACHE);
  const qr = CANON_ZODIAC_STAR_R;
  const strokeW = 4.1;
  const pad = 6;
  const half = qr + pad;
  const dim = half * 2;
  const off = document.createElement('canvas');
  off.width = dim;
  off.height = dim;
  const octx = off.getContext('2d');
  if (octx) {
    const ir = qr * 0.34;
    octx.lineJoin = 'round';
    octx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? qr : ir;
      const px = half + Math.cos(a) * rad;
      const py = half + Math.sin(a) * rad;
      if (i === 0) octx.moveTo(px, py);
      else octx.lineTo(px, py);
    }
    octx.closePath();
    octx.strokeStyle = inkStroke;
    octx.lineWidth = strokeW;
    octx.stroke();
    octx.fillStyle = fill;
    octx.fill();
  }
  zodiacStarCache.set(key, off);
  return off;
}

function drawZodiacStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
  inkStroke = '#020617'
): void {
  const sprite = getZodiacStarSprite(fill, inkStroke);
  const scale = Math.max(0.16, r / CANON_ZODIAC_STAR_R);
  const drawDim = sprite.width * scale;
  const half = drawDim * 0.5;
  if (r < 5.2 || Math.abs(rot) <= 0.05) {
    ctx.drawImage(sprite, x - half, y - half, drawDim, drawDim);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(sprite, -half, -half, drawDim, drawDim);
  ctx.restore();
}

interface ZodiacConstellationGraph {
  stars: readonly [number, number][];
  edges: readonly [number, number][];
  anchors: readonly number[];
}

const ZODIAC_CONSTELLATIONS: Record<string, ZodiacConstellationGraph> = {
  // Aries: curved ram horn arc (Hamal, Sheratan, Mesarthim, 41 Arietis)
  zodiac_aries: {
    stars: [
      [-0.78, -0.34],
      [-0.24, -0.44],
      [0.34, -0.22],
      [0.68, 0.14],
      [0.54, 0.46],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    anchors: [1, 2],
  },
  // Taurus: V-shaped Hyades bull face + sweeping twin horns (Aldebaran + Elnath)
  zodiac_taurus: {
    stars: [
      [-0.84, -0.62],
      [-0.3, -0.22],
      [0.02, 0.12],
      [-0.24, 0.56],
      [-0.58, 0.78],
      [0.42, -0.22],
      [0.86, -0.58],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 6],
    ],
    anchors: [2, 6],
  },
  // Gemini: twin parallel star figures (Castor & Pollux heads + joined waist + legs)
  zodiac_gemini: {
    stars: [
      [-0.42, -0.78], // 0 Castor head
      [0.38, -0.72],  // 1 Pollux head
      [-0.44, -0.28], // 2 left torso
      [0.36, -0.22],  // 3 right torso
      [-0.68, 0.24],  // 4 left arm/foot
      [-0.22, 0.68],  // 5 left leg
      [0.18, 0.66],   // 6 right leg
      [0.66, 0.28],   // 7 right hand
    ],
    edges: [
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 6],
      [3, 7],
    ],
    anchors: [0, 1],
  },
  // Cancer: inverted-Y crab shell (Altarf, Asellus Borealis/Australis, Acubens, Iota Cancri)
  zodiac_cancer: {
    stars: [
      [0.02, -0.8],
      [0.0, -0.18],
      [-0.12, 0.16],
      [-0.68, 0.72],
      [0.66, 0.66],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    anchors: [1, 3],
  },
  // Leo: sickle mane hook + lion hindquarters & Regulus/Denebola
  zodiac_leo: {
    stars: [
      [-0.44, -0.76], // 0 sickle tip
      [-0.68, -0.5],  // 1 sickle curve
      [-0.64, -0.12], // 2 Algieba
      [-0.36, 0.14],  // 3 sickle base
      [-0.34, 0.56],  // 4 Regulus
      [0.24, 0.08],   // 5 Zosma
      [0.2, 0.54],    // 6 Chertan
      [0.82, 0.34],   // 7 Denebola tail
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 6],
      [3, 5],
      [5, 6],
      [5, 7],
      [6, 7],
    ],
    anchors: [4, 7],
  },
  // Virgo: maiden spire + diamond torso + bright wheat star Spica
  zodiac_virgo: {
    stars: [
      [-0.18, -0.78], // 0 head spire
      [-0.58, -0.26], // 1 left arm
      [-0.08, -0.22], // 2 shoulder
      [0.44, -0.36],  // 3 Porrima
      [-0.2, 0.32],   // 4 torso base
      [0.32, 0.22],   // 5 hip
      [0.72, 0.66],   // 6 Spica
      [-0.66, 0.68],  // 7 skirt hem
    ],
    edges: [
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
      [3, 5],
      [4, 5],
      [4, 7],
      [5, 6],
    ],
    anchors: [6, 3],
  },
  // Libra: balanced beam & diamond scales pan
  zodiac_libra: {
    stars: [
      [0.0, -0.68],   // 0 Zubeneschamali (crown)
      [-0.64, -0.06], // 1 left scale
      [0.64, -0.14],  // 2 Zubenelgenubi right scale
      [-0.38, 0.56],  // 3 left base
      [0.36, 0.62],   // 4 right base
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
    ],
    anchors: [0, 2],
  },
  // Scorpio: 3-claw head -> red Antares heart -> hooked J-tail stinger Shaula
  zodiac_scorpio: {
    stars: [
      [-0.66, -0.58], // 0 upper claw
      [-0.78, -0.2],  // 1 mid claw
      [-0.62, 0.16],  // 2 lower claw
      [-0.42, -0.18], // 3 crown join
      [-0.18, -0.06], // 4 Antares heart
      [0.14, 0.2],    // 5 spine
      [0.42, 0.58],   // 6 tail bend
      [0.72, 0.48],   // 7 lower hook
      [0.74, 0.1],    // 8 stinger tip Shaula
      [0.52, 0.02],   // 9 barb
    ],
    edges: [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
    ],
    anchors: [4, 8],
  },
  // Sagittarius: archer bow arc + drawn arrow & teapot stars
  zodiac_sagittarius: {
    stars: [
      [-0.14, -0.74], // 0 bow upper tip
      [0.24, -0.22],  // 1 upper bow limb
      [0.26, 0.28],   // 2 lower bow limb
      [-0.12, 0.74],  // 3 bow lower tip
      [-0.66, 0.16],  // 4 arrow nock / handle
      [0.02, 0.02],   // 5 teapot center
      [0.76, -0.24],  // 6 arrow spout tip
      [0.54, 0.48],   // 7 teapot base
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 5],
      [5, 6],
      [1, 6],
      [2, 7],
      [4, 7],
    ],
    anchors: [6, 1],
  },
  // Capricorn: winged sea-goat triangle (Algedi, Nashira, Deneb Algedi)
  zodiac_capricorn: {
    stars: [
      [-0.78, -0.44], // 0 Algedi horn
      [-0.24, -0.22], // 1 brow
      [0.34, -0.3],   // 2 dorsal ridge
      [0.82, -0.48],  // 3 Deneb Algedi tail tip
      [0.52, 0.26],   // 4 tail flank
      [0.02, 0.66],   // 5 belly vertex
      [-0.48, 0.18],  // 6 chest
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
    ],
    anchors: [0, 3],
  },
  // Aquarius: tilted water-jar cluster + twin flowing zigzag streams
  zodiac_aquarius: {
    stars: [
      [-0.62, -0.62], // 0 Sadalmelik shoulder
      [-0.14, -0.68], // 1 Sadalsuud
      [0.22, -0.34],  // 2 water jar top
      [0.54, -0.42],  // 3 jar lip
      [0.14, 0.02],   // 4 jar neck
      [-0.26, 0.26],  // 5 stream bend A
      [-0.58, 0.72],  // 6 stream base A
      [0.44, 0.34],   // 7 stream bend B
      [0.72, 0.74],   // 8 stream base B
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [5, 6],
      [4, 7],
      [7, 8],
    ],
    anchors: [0, 3],
  },
  // Pisces: V-cord anchor Alrescha linking West circlet ring and North fish
  zodiac_pisces: {
    stars: [
      [0.12, 0.72],   // 0 Alrescha V-vertex
      [-0.32, 0.36],  // 1 west cord
      [-0.62, 0.02],  // 2 west circlet E
      [-0.82, -0.2],  // 3 west circlet N
      [-0.6, -0.44],  // 4 west circlet W
      [-0.36, -0.18], // 5 west circlet S
      [0.44, 0.18],   // 6 north cord
      [0.64, -0.34],  // 7 north fish mid
      [0.76, -0.78],  // 8 north fish tip
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 2],
      [0, 6],
      [6, 7],
      [7, 8],
    ],
    anchors: [0, 8],
  },
};

const CANON_PLATE_R = 80;
const CANON_PLATE_DIM = 208;
const CANON_PLATE_HALF = 104;

function getZodiacPlateSprite(
  effectId: SkillEffectId,
  graph: ZodiacConstellationGraph,
  primary: string,
  secondary: string,
  core: string,
  showDisc: boolean,
  showEmblem: boolean,
  showOuterRing: boolean,
  lineScaleQ: number
): HTMLCanvasElement {
  const key = `${effectId}_${primary}_${secondary}_${showDisc ? 1 : 0}_${showEmblem ? 1 : 0}_${showOuterRing ? 1 : 0}_${lineScaleQ}`;
  const cached = zodiacPlateCache.get(key);
  if (cached) return cached;
  evictOldestCanvasCache(zodiacPlateCache, MAX_ZODIAC_PLATE_CACHE);

  const off = document.createElement('canvas');
  off.width = CANON_PLATE_DIM;
  off.height = CANON_PLATE_DIM;
  const octx = off.getContext('2d');
  if (octx) {
    const r = CANON_PLATE_R;
    const ink = '#020617';
    const lineScale = lineScaleQ / 4;
    octx.save();
    octx.translate(CANON_PLATE_HALF, CANON_PLATE_HALF);
    octx.lineCap = 'round';
    octx.lineJoin = 'round';

    if (showDisc) {
      octx.globalAlpha = 0.22;
      octx.fillStyle = primary;
      octx.beginPath();
      octx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
      octx.fill();

      octx.globalAlpha = 0.16;
      octx.fillStyle = secondary;
      octx.beginPath();
      octx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      octx.fill();
    }

    if (showEmblem) {
      octx.globalAlpha = 0.24;
      drawSecretEffectMotif(octx, effectId, 0, 0, r * 0.56, 0, 1000, primary, secondary, core);
    }

    if (showOuterRing) {
      octx.globalAlpha = 0.72;
      octx.strokeStyle = ink;
      octx.lineWidth = Math.max(3, r * 0.065) * lineScale;
      octx.beginPath();
      octx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
      octx.stroke();
      octx.strokeStyle = primary;
      octx.lineWidth = Math.max(1.4, r * 0.032) * lineScale;
      octx.stroke();
    }

    const edgeLen = graph.edges.length;
    octx.globalAlpha = 0.88;
    octx.strokeStyle = ink;
    octx.lineWidth = Math.max(3.2, Math.min(6.5, r * 0.085)) * lineScale;
    octx.beginPath();
    for (let ei = 0; ei < edgeLen; ei++) {
      const edge = graph.edges[ei];
      const a = graph.stars[edge[0]];
      const b = graph.stars[edge[1]];
      octx.moveTo(a[0] * r, a[1] * r);
      octx.lineTo(b[0] * r, b[1] * r);
    }
    octx.stroke();

    octx.strokeStyle = primary;
    octx.lineWidth = Math.max(1.6, Math.min(3.6, r * 0.045)) * lineScale;
    octx.stroke();

    octx.globalAlpha = 0.75;
    octx.setLineDash(DASH_6_5);
    octx.strokeStyle = secondary;
    octx.lineWidth = Math.max(1.1, Math.min(2.2, r * 0.025)) * lineScale;
    octx.stroke();
    octx.setLineDash(DASH_EMPTY);

    octx.restore();
  }
  zodiacPlateCache.set(key, off);
  return off;
}

function drawZodiacConstellation(
  ctx: CanvasRenderingContext2D,
  effectId: SkillEffectId | null | undefined,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  alpha: number,
  pulseTime: number,
  opts?: {
    showBackdropDisc?: boolean;
    showEmblem?: boolean;
    showOuterRing?: boolean;
    lineScale?: number;
  }
): void {
  if (!effectId || !effectId.startsWith('zodiac_')) return;
  const graph = ZODIAC_CONSTELLATIONS[effectId];
  if (!graph) return;
  const pal = getSkillEffectPalette(effectId, pulseTime);
  if (!pal || alpha <= 0.01) return;

  const r = Math.max(8, radius);
  const ink = '#020617';
  const lineScale = opts?.lineScale ?? 1;
  const lineScaleQ = Math.max(2, Math.round(lineScale * 4));
  const showDisc = opts?.showBackdropDisc !== false;
  const showEmblem = Boolean(opts?.showEmblem);
  const showOuterRing = Boolean(opts?.showOuterRing);

  const plate = getZodiacPlateSprite(
    effectId,
    graph,
    pal.primary,
    pal.secondary,
    pal.core,
    showDisc,
    showEmblem,
    showOuterRing,
    lineScaleQ
  );
  const scale = r / CANON_PLATE_R;
  const drawDim = plate.width * scale;
  const half = drawDim * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  if (Math.abs(rotation) > 0.01) ctx.rotate(rotation);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Blit pre-baked astral disc + optional emblem/ring + inked/dotted constellation bridge lines
  ctx.globalAlpha = alpha;
  ctx.drawImage(plate, -half, -half, drawDim, drawDim);

  // 2. Highlighted traveling pulse along sequential constellation bridge segment
  const edgeLen = graph.edges.length;
  if (edgeLen > 0) {
    const activeEdgeIdx = Math.floor(pulseTime / 140) % edgeLen;
    const activeEdge = graph.edges[activeEdgeIdx];
    const a = graph.stars[activeEdge[0]];
    const b = graph.stars[activeEdge[1]];
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = pal.core;
    ctx.lineWidth = Math.max(1.8, Math.min(3.4, r * 0.048)) * lineScale;
    ctx.beginPath();
    ctx.moveTo(a[0] * r, a[1] * r);
    ctx.lineTo(b[0] * r, b[1] * r);
    ctx.stroke();
  }

  // 3. Star nodes with sequential twinkling & emphasized anchor stars
  const starLen = graph.stars.length;
  const baseStarR = Math.max(2.6, Math.min(7.5, r * 0.11));
  const anchor0 = graph.anchors[0] ?? -1;
  const anchor1 = graph.anchors[1] ?? -1;
  for (let si = 0; si < starLen; si++) {
    const st = graph.stars[si];
    const sx = st[0] * r;
    const sy = st[1] * r;
    const isAnchor = si === anchor0 || si === anchor1;
    const twinkle = 0.72 + 0.28 * Math.sin(pulseTime / 145 - si * 0.85);
    const starSize = baseStarR * (isAnchor ? 1.48 : 0.95) * twinkle;

    if (isAnchor) {
      ctx.globalAlpha = alpha * 0.42;
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = Math.max(1.1, starSize * 0.24);
      ctx.beginPath();
      ctx.arc(sx, sy, starSize * 1.15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    drawZodiacStar(
      ctx,
      sx,
      sy,
      starSize,
      isAnchor ? pulseTime / 520 : 0,
      isAnchor ? pal.core : pal.secondary,
      ink
    );
  }

  ctx.restore();
}

function drawGalaxySpiral(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  primary: string,
  secondary: string,
  core: string
): void {
  const ink = '#020617';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = 'round';

  // 3 swirling bold-ink spiral galaxy arms
  for (let arm = 0; arm < 3; arm++) {
    const baseA = (arm * Math.PI * 2) / 3;
    ctx.beginPath();
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      const rad = r * (0.14 + t * 0.86);
      const ang = baseA + t * 2.25;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(4, r * 0.28);
    ctx.stroke();
    ctx.strokeStyle = arm % 2 === 0 ? primary : secondary;
    ctx.lineWidth = Math.max(2, r * 0.15);
    ctx.stroke();
  }

  // Orbiting mini planets / nebula nodes
  for (let pIdx = 0; pIdx < 3; pIdx++) {
    const pa = (pIdx * Math.PI * 2) / 3 + 1.6;
    const px = Math.cos(pa) * r * 0.78;
    const py = Math.sin(pa) * r * 0.78;
    ctx.fillStyle = pIdx === 0 ? secondary : core;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, r * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Central cosmic core burst
  ctx.fillStyle = core;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.6, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const CANON_EMBLEM_R = 28;
const CANON_EMBLEM_DIM = 80;
const CANON_EMBLEM_HALF = 40;

function drawRawSecretMotif(
  ctx: CanvasRenderingContext2D,
  effectId: SkillEffectId,
  r: number,
  primary: string,
  secondary: string,
  core: string
): void {
  if (effectId === 'galaxy_nebula') {
    drawGalaxySpiral(ctx, 0, 0, r, 0, primary, secondary, core);
    return;
  }

  const ink = '#020617';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const inkStrokeThenColor = (wInk: number, wMain: number, col: string) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = wInk;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = wMain;
    ctx.stroke();
  };

  switch (effectId) {
    case 'zodiac_scorpio': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.48);
      ctx.quadraticCurveTo(r * 0.25, r * 0.78, r * 0.62, r * 0.08);
      ctx.quadraticCurveTo(r * 0.8, -r * 0.72, r * 0.05, -r * 0.72);
      ctx.lineTo(-r * 0.16, -r * 0.45);
      inkStrokeThenColor(Math.max(4.5, r * 0.34), Math.max(2.3, r * 0.18), primary);

      ctx.fillStyle = core;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.34);
      ctx.lineTo(r * 0.02, -r * 0.84);
      ctx.lineTo(r * 0.18, -r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, side * r * 0.15);
        ctx.quadraticCurveTo(-r * 0.85, side * r * 0.38, -r * 0.58, side * r * 0.68);
        inkStrokeThenColor(Math.max(3.6, r * 0.24), Math.max(1.8, r * 0.12), secondary);
      }
      break;
    }
    case 'zodiac_aries': {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.48);
        ctx.quadraticCurveTo(side * r * 0.15, -r * 0.5, side * r * 0.74, -r * 0.58);
        ctx.quadraticCurveTo(side * r * 1.0, -r * 0.15, side * r * 0.62, r * 0.04);
        inkStrokeThenColor(Math.max(4.4, r * 0.3), Math.max(2.2, r * 0.16), primary);
      }
      drawZodiacStar(ctx, 0, r * 0.18, r * 0.34, 0.2, core);
      break;
    }
    case 'zodiac_taurus': {
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 0.68, 0.2, Math.PI - 0.2);
      inkStrokeThenColor(Math.max(4.8, r * 0.32), Math.max(2.4, r * 0.18), primary);
      ctx.fillStyle = secondary;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, r * 0.22, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = core;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, r * 0.58, r * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'zodiac_gemini': {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.arc(
          side * r * 0.38,
          0,
          r * 0.46,
          side > 0 ? Math.PI * 0.65 : -Math.PI * 0.35,
          side > 0 ? Math.PI * 1.35 : Math.PI * 0.35
        );
        inkStrokeThenColor(Math.max(4.2, r * 0.28), Math.max(2.1, r * 0.14), side > 0 ? primary : secondary);
      }
      drawZodiacStar(ctx, -r * 0.34, -r * 0.24, r * 0.26, 0.25, core);
      drawZodiacStar(ctx, r * 0.34, r * 0.24, r * 0.26, -0.25, core);
      break;
    }
    case 'zodiac_cancer': {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.arc(
          0,
          side * r * 0.18,
          r * 0.64,
          side > 0 ? Math.PI * 1.15 : Math.PI * 0.15,
          side > 0 ? Math.PI * 1.95 : Math.PI * 0.95
        );
        inkStrokeThenColor(Math.max(4.2, r * 0.28), Math.max(2.2, r * 0.15), primary);
      }
      ctx.fillStyle = core;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'zodiac_leo': {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rad = i % 2 === 0 ? r * 0.88 : r * 0.52;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawZodiacStar(ctx, 0, 0, r * 0.45, 0.2, core);
      break;
    }
    case 'zodiac_virgo': {
      for (let side = -1; side <= 1; side += 2) {
        ctx.fillStyle = secondary;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.18);
        ctx.quadraticCurveTo(side * r * 0.95, -r * 0.55, side * r * 0.72, r * 0.45);
        ctx.quadraticCurveTo(side * r * 0.35, r * 0.32, 0, r * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawZodiacStar(ctx, 0, -r * 0.15, r * 0.36, 0, core);
      break;
    }
    case 'zodiac_libra': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.18);
      ctx.lineTo(r * 0.78, -r * 0.18);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(0, r * 0.62);
      inkStrokeThenColor(Math.max(4, r * 0.24), Math.max(2, r * 0.12), primary);
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.arc(side * r * 0.62, r * 0.24, r * 0.26, 0, Math.PI);
        inkStrokeThenColor(Math.max(3.4, r * 0.2), Math.max(1.8, r * 0.11), secondary);
      }
      drawZodiacStar(ctx, 0, -r * 0.52, r * 0.25, 0, core);
      break;
    }
    case 'zodiac_sagittarius': {
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0, r * 0.72, -Math.PI * 0.42, Math.PI * 0.42);
      inkStrokeThenColor(Math.max(4, r * 0.26), Math.max(2, r * 0.14), secondary);
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.45);
      ctx.lineTo(r * 0.78, -r * 0.45);
      inkStrokeThenColor(Math.max(4, r * 0.24), Math.max(2, r * 0.13), primary);
      ctx.fillStyle = core;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.88, -r * 0.5);
      ctx.lineTo(r * 0.42, -r * 0.56);
      ctx.lineTo(r * 0.62, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'zodiac_capricorn': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.35);
      ctx.lineTo(-r * 0.22, -r * 0.74);
      ctx.lineTo(0, r * 0.08);
      ctx.lineTo(r * 0.32, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.85, r * 0.05, r * 0.25, r * 0.65);
      inkStrokeThenColor(Math.max(4.4, r * 0.28), Math.max(2.2, r * 0.15), primary);
      drawZodiacStar(ctx, r * 0.22, r * 0.55, r * 0.25, 0.2, core);
      break;
    }
    case 'zodiac_aquarius': {
      for (let row = -1; row <= 1; row += 2) {
        const yOff = row * r * 0.26;
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, yOff);
        ctx.lineTo(-r * 0.36, yOff - r * 0.26);
        ctx.lineTo(0, yOff + r * 0.14);
        ctx.lineTo(r * 0.38, yOff - r * 0.26);
        ctx.lineTo(r * 0.78, yOff);
        inkStrokeThenColor(Math.max(4.2, r * 0.26), Math.max(2.1, r * 0.14), row < 0 ? primary : secondary);
      }
      break;
    }
    case 'zodiac_pisces': {
      for (let side = -1; side <= 1; side += 2) {
        ctx.fillStyle = side < 0 ? primary : secondary;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(side * r * 0.38, -side * r * 0.12, r * 0.34, r * 0.18, side * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = core;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0.3, Math.PI - 0.3);
      ctx.stroke();
      drawZodiacStar(ctx, 0, 0, r * 0.26, 0.2, core);
      break;
    }
    default:
      drawZodiacStar(ctx, 0, 0, r * 0.65, 0, core);
  }
}

function getSecretEmblemSprite(
  effectId: SkillEffectId,
  primary: string,
  secondary: string,
  core: string
): HTMLCanvasElement {
  const key = `${effectId}_${primary}_${secondary}_${core}`;
  const cached = zodiacEmblemCache.get(key);
  if (cached) return cached;
  evictOldestCanvasCache(zodiacEmblemCache, MAX_ZODIAC_EMBLEM_CACHE);

  const off = document.createElement('canvas');
  off.width = CANON_EMBLEM_DIM;
  off.height = CANON_EMBLEM_DIM;
  const octx = off.getContext('2d');
  if (octx) {
    octx.save();
    octx.translate(CANON_EMBLEM_HALF, CANON_EMBLEM_HALF);
    drawRawSecretMotif(octx, effectId, CANON_EMBLEM_R, primary, secondary, core);
    octx.restore();
  }
  zodiacEmblemCache.set(key, off);
  return off;
}

function drawSecretEffectMotif(
  ctx: CanvasRenderingContext2D,
  effectId: SkillEffectId | null | undefined,
  x: number,
  y: number,
  r: number,
  rot: number,
  _now: number,
  primary: string,
  secondary: string,
  core: string
): void {
  if (!effectId || !isSecretEffect(effectId)) return;
  const sprite = getSecretEmblemSprite(effectId, primary, secondary, core);
  const scale = Math.max(0.2, r / CANON_EMBLEM_R);
  const drawDim = sprite.width * scale;
  const half = drawDim * 0.5;
  if (Math.abs(rot) <= 0.04) {
    ctx.drawImage(sprite, x - half, y - half, drawDim, drawDim);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(sprite, -half, -half, drawDim, drawDim);
  ctx.restore();
}

const CANON_WHEEL_R = 72;
const CANON_WHEEL_DIM = 184;
const CANON_WHEEL_HALF = 92;

function getZodiacWheelSprite(primary: string, secondary: string, core: string): HTMLCanvasElement {
  const key = `${primary}_${secondary}_${core}`;
  const cached = zodiacWheelCache.get(key);
  if (cached) return cached;
  evictOldestCanvasCache(zodiacWheelCache, MAX_ZODIAC_WHEEL_CACHE);

  const off = document.createElement('canvas');
  off.width = CANON_WHEEL_DIM;
  off.height = CANON_WHEEL_DIM;
  const octx = off.getContext('2d');
  if (octx) {
    const r = CANON_WHEEL_R;
    octx.save();
    octx.translate(CANON_WHEEL_HALF, CANON_WHEEL_HALF);

    octx.strokeStyle = '#020617';
    octx.lineWidth = 4.6;
    octx.beginPath();
    octx.arc(0, 0, r, 0, Math.PI * 2);
    octx.stroke();

    octx.strokeStyle = primary;
    octx.lineWidth = 2.2;
    octx.stroke();

    octx.strokeStyle = secondary;
    octx.lineWidth = 1.6;
    octx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const inner = r * (i % 3 === 0 ? 0.78 : 0.88);
      octx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      octx.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3));
    }
    octx.stroke();

    octx.strokeStyle = core;
    octx.lineWidth = 1.2;
    octx.beginPath();
    for (let c = 0; c < 4; c++) {
      const a = (c * Math.PI) / 2;
      const cxP = Math.cos(a) * r;
      const cyP = Math.sin(a) * r;
      if (c === 0) octx.moveTo(cxP, cyP);
      else octx.lineTo(cxP, cyP);
    }
    octx.closePath();
    octx.stroke();

    for (let c = 0; c < 4; c++) {
      const a = (c * Math.PI) / 2;
      drawZodiacStar(octx, Math.cos(a) * r, Math.sin(a) * r, 5.2, 0, core);
    }
    octx.restore();
  }
  zodiacWheelCache.set(key, off);
  return off;
}

function drawZodiacWheelRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  primary: string,
  secondary: string,
  core: string
): void {
  const sprite = getZodiacWheelSprite(primary, secondary, core);
  const scale = Math.max(0.18, r / CANON_WHEEL_R);
  const drawDim = sprite.width * scale;
  const half = drawDim * 0.5;
  ctx.save();
  ctx.translate(x, y);
  if (Math.abs(rot) > 0.01) ctx.rotate(rot);
  ctx.drawImage(sprite, -half, -half, drawDim, drawDim);
  ctx.restore();
}

export function renderSkillEffectThumbnail(
  ctx: CanvasRenderingContext2D,
  effectId: SkillEffectId,
  size: number,
  primary: string,
  secondary: string,
  core: string
): void {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.34;

  // Dark slate backdrop ring
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isZodiacEffect(effectId)) {
    drawZodiacConstellation(ctx, effectId, cx, cy, r * 0.96, 0, 0.96, 1000, {
      showBackdropDisc: true,
      showEmblem: true,
      showOuterRing: true,
      lineScale: 0.82,
    });
    return;
  }

  if (isSecretEffect(effectId)) {
    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.98, 0, Math.PI * 2);
    ctx.stroke();
    drawSecretEffectMotif(ctx, effectId, cx, cy, r * 0.85, 0, 1000, primary, secondary, core);
    return;
  }

  // Bold-ink cel-shaded slash emblem + central energy spark
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.45);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = Math.max(7, size * 0.2);
  ctx.beginPath();
  ctx.arc(0, r * 0.25, r * 0.95, -2.35, -0.75);
  ctx.stroke();

  ctx.strokeStyle = primary;
  ctx.lineWidth = Math.max(4.5, size * 0.13);
  ctx.stroke();

  ctx.strokeStyle = secondary;
  ctx.lineWidth = Math.max(2.6, size * 0.08);
  ctx.stroke();

  ctx.strokeStyle = core;
  ctx.lineWidth = Math.max(1.2, size * 0.038);
  ctx.stroke();
  ctx.restore();

  // Sharp diamond spark accent
  drawZodiacStar(ctx, cx + r * 0.42, cy - r * 0.38, r * 0.28, 0.2, core);
}

function getSoulPreviewBgCanvas(width: number, height: number): HTMLCanvasElement {
  const key = `${width}x${height}`;
  const cached = soulPreviewBgCache.get(key);
  if (cached) return cached;
  evictOldestCanvasCache(soulPreviewBgCache, MAX_PREVIEW_BG_CACHE);
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  if (octx) {
    const bg = octx.createRadialGradient(width * 0.5, height * 0.48, 6, width * 0.5, height * 0.5, width * 0.65);
    bg.addColorStop(0, '#13192b');
    bg.addColorStop(0.65, '#090d16');
    bg.addColorStop(1, '#04060c');
    octx.fillStyle = bg;
    octx.fillRect(0, 0, width, height);
  }
  soulPreviewBgCache.set(key, off);
  return off;
}

export function renderSoulItemPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cosmeticId: CosmeticId | null,
  skillEffectId: SkillEffectId | null,
  now: number
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(getSoulPreviewBgCanvas(width, height), 0, 0);

  const fxPal = getSkillEffectPalette(skillEffectId, now);
  const vfxPrimary = fxPal ? fxPal.primary : '#38bdf8';
  const vfxSecondary = fxPal ? fxPal.secondary : '#a5f3fc';
  const vfxCore = fxPal ? fxPal.core : '#ffffff';
  const isZodiac = isZodiacEffect(skillEffectId);
  const isSecret = isSecretEffect(skillEffectId);

  // Cel-shaded 2.5D dungeon rune plinth
  const cx = isZodiac ? width * 0.36 : width * 0.5;
  const cy = height * 0.56;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, width * 0.28, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = isSecret ? vfxPrimary : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 19, width * 0.2, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (isSecret) {
    ctx.save();
    ctx.translate(cx, cy + 16);
    ctx.scale(1, 0.44);
    if (isGalaxyEffect(skillEffectId)) {
      drawGalaxySpiral(ctx, 0, 0, 70, now / 650, vfxPrimary, vfxSecondary, vfxCore);
    } else {
      drawZodiacWheelRing(ctx, 0, 0, 72, now / 900, vfxPrimary, vfxSecondary, vfxCore);
      drawZodiacConstellation(ctx, skillEffectId, 0, 0, 62, now / 1150, 0.88, now, {
        showBackdropDisc: true,
        lineScale: 0.9,
      });
    }
    ctx.restore();
  }

  // Side-by-side Upright Zodiac Star-Map Diagram + Cycling Skill Showcase in Armory Preview
  if (isZodiac) {
    const mapX = width * 0.77;
    const mapY = height * 0.45;
    const mapR = Math.min(44, height * 0.31);
    drawZodiacConstellation(ctx, skillEffectId, mapX, mapY, mapR, Math.sin(now / 1800) * 0.14, 0.96, now, {
      showBackdropDisc: true,
      showEmblem: true,
      showOuterRing: true,
    });
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3;
    const phaseIdx = Math.floor((now % 7200) / 1800);
    const phaseLabel = phaseIdx === 0 ? 'STAR ARROW' : phaseIdx === 1 ? 'CELESTIAL CLEAVE' : phaseIdx === 2 ? 'BASTION CLOCK' : 'PRISM RETRIBUTION';
    ctx.strokeText(phaseLabel, mapX, mapY + mapR + 15);
    ctx.fillStyle = vfxCore;
    ctx.fillText(phaseLabel, mapX, mapY + mapR + 15);
    ctx.restore();
  }

  // Animated Skill VFX Demo (inked shockwave + cel pulse)
  const waveProgress = (now % 1600) / 1600;
  const waveR = 20 + waveProgress * 52;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 0.78 * (1 - waveProgress));
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, waveR, waveR * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = vfxPrimary;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // Inked speed ghost echoes behind character
  const swayX = Math.sin(now / 650) * 5;
  const bobY = Math.sin(now / 320) * 2.5;
  const hx = cx + swayX;
  const hy = cy + bobY;
  const r = 17;

  for (let g = 3; g >= 1; g--) {
    ctx.save();
    ctx.globalAlpha = 0.28 - g * 0.06;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = vfxPrimary;
    ctx.beginPath();
    ctx.moveTo(hx - g * 12 + r * 0.6, hy - r * 0.7);
    ctx.lineTo(hx - g * 12 + r * 0.9, hy + r * 0.6);
    ctx.lineTo(hx - g * 12 - r * 0.7, hy + r * 0.6);
    ctx.lineTo(hx - g * 12 - r * 0.5, hy - r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Sweeping cel-shaded anime skill cycle showcase in front of character
  if (isZodiac) {
    const cyclePhase = Math.floor((now % 7200) / 1800);
    const localT = ((now % 1800) / 1800);
    ctx.save();
    if (cyclePhase === 0) {
      // Astral Star-Arrow burst across preview
      const ax = hx + 14 + localT * 78;
      const ay = hy - 14 + localT * 4;
      ctx.globalAlpha = Math.sin(localT * Math.PI);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 12, ay + 2);
      ctx.lineTo(ax - 20, ay - 4);
      ctx.lineTo(ax - 28, ay + 3);
      ctx.stroke();
      ctx.strokeStyle = vfxSecondary;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawZodiacStar(ctx, ax, ay, 6.2, now / 150, vfxCore, '#020617');
    } else if (cyclePhase === 1) {
      // Stitched Celestial Crescent wave
      const rot = -0.8 + localT * 1.8;
      ctx.translate(hx + 8, hy);
      ctx.globalAlpha = Math.sin(localT * Math.PI);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.arc(0, 0, 34, rot - 0.65, rot + 0.35);
      ctx.stroke();
      ctx.strokeStyle = vfxPrimary;
      ctx.lineWidth = 7.2;
      ctx.stroke();
      ctx.strokeStyle = vfxCore;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawZodiacStar(ctx, Math.cos(rot + 0.35) * 34, Math.sin(rot + 0.35) * 34, 5.2, rot, vfxCore, '#020617');
      drawZodiacStar(ctx, Math.cos(rot - 0.65) * 34, Math.sin(rot - 0.65) * 34, 4.4, rot, vfxSecondary, '#020617');
    } else if (cyclePhase === 2) {
      // Bastion Celestial Clock Ring
      ctx.globalAlpha = Math.sin(localT * Math.PI);
      drawZodiacWheelRing(ctx, hx, hy, 42, now / 320, vfxPrimary, vfxSecondary, vfxCore);
    } else {
      // Seraphic Prism Starlight Pillar
      const beamAlpha = Math.sin(localT * Math.PI);
      ctx.globalAlpha = beamAlpha * 0.45;
      ctx.fillStyle = vfxPrimary;
      ctx.fillRect(hx + 34, 6, 26, hy + 16);
      ctx.globalAlpha = beamAlpha;
      ctx.strokeStyle = vfxCore;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(hx + 34, 6, 26, hy + 16);
      drawZodiacStar(ctx, hx + 47, hy - 12, 5.2, now / 170, vfxCore, '#020617');
    }
    ctx.restore();
  } else {
    const slashPhase = (now % 1300) / 1300;
    if (slashPhase < 0.78) {
      const alpha = Math.sin((slashPhase / 0.78) * Math.PI);
      const rot = -0.85 + slashPhase * 1.9;
      ctx.save();
      ctx.translate(hx + 6, hy);
      ctx.globalAlpha = Math.max(0, alpha * 0.95);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.arc(0, 0, 34, rot - 0.7, rot + 0.35);
      ctx.stroke();

      ctx.strokeStyle = vfxPrimary;
      ctx.lineWidth = 7.4;
      ctx.stroke();

      ctx.strokeStyle = vfxSecondary;
      ctx.lineWidth = 4.2;
      ctx.stroke();

      ctx.strokeStyle = vfxCore;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, rot - 0.55, rot + 0.25);
      ctx.stroke();

      if (isSecret) {
        drawSecretEffectMotif(
          ctx,
          skillEffectId,
          Math.cos(rot + 0.3) * 34,
          Math.sin(rot + 0.3) * 34,
          10,
          rot + 0.3,
          now,
          vfxPrimary,
          vfxSecondary,
          vfxCore
        );
      }
      ctx.restore();
    }
  }

  // Hero Anime Avatar (exact match with in-game proportions)
  ctx.save();
  ctx.translate(hx, hy);
  drawAnimeHeroBody(ctx, 'ronin', vfxSecondary, r, 0.15, now / 1000, false, false);

  if (cosmeticId) {
    drawCosmeticAccent(ctx, cosmeticId, r, now);
  }
  ctx.restore();

  // Orbiting Inked Secret Sign Emblem / Sparkle showcase
  const orbAng = now / 520;
  const ox = hx + Math.cos(orbAng) * 44;
  const oy = hy + Math.sin(orbAng) * 20;
  ctx.save();
  if (isSecret) {
    drawSecretEffectMotif(ctx, skillEffectId, ox, oy, 11, now / 360, now, vfxPrimary, vfxSecondary, vfxCore);
    drawZodiacStar(ctx, hx - Math.cos(orbAng) * 44, hy - Math.sin(orbAng) * 20, 5.5, -now / 260, vfxCore);
  } else {
    ctx.fillStyle = vfxSecondary;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = vfxCore;
    ctx.beginPath();
    ctx.arc(ox - 1, oy - 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeroSprite(ctx: CanvasRenderingContext2D, p: Player, now: number) {
  if (p.state === 'spectator') return;
  const cx = p.x + p.size / 2;
  const cy = p.y + p.size / 2;
  const r = p.size / 2;
  const ink = '#020617';

  ctx.save();
  if (p.state === 'down') {
    ctx.globalAlpha = 0.38;
  } else if (p.cloakTimer > 0) {
    ctx.globalAlpha = 0.42 + Math.sin(now / 45) * 0.15;
  } else if (p.invulnerable || p.postDashInvulnerability > 0 || p.invulnFrames > 0) {
    ctx.globalAlpha = 0.48 + Math.abs(Math.sin(now / 85)) * 0.52;
  }

  const pFxPal = p.skillEffectId ? getSkillEffectPalette(p.skillEffectId, now) : null;
  const isSecretFx = isSecretEffect(p.skillEffectId);

  // Overdrive lightning ring (Bold Ink + Cel core)
  if (p.overdriveTimer > 0 && p.state === 'alive') {
    const odR = r + 9 + Math.sin(now / 55) * 2;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(cx, cy, odR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pFxPal ? pFxPal.primary : '#facc15';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.strokeStyle = pFxPal ? pFxPal.core : '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Shadow Cloak ring
  if (p.cloakTimer > 0 && p.state === 'alive') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.setLineDash(DASH_6_4);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = pFxPal ? pFxPal.primary : '#c084fc';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Aegis Shield hex barrier
  if (p.hasShield && p.state === 'alive') {
    ctx.fillStyle = pFxPal ? `${pFxPal.primary}22` : 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + now / 1200;
      const hx = cx + Math.cos(a) * (r + 9);
      const hy = cy + Math.sin(a) * (r + 9);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = pFxPal ? pFxPal.secondary : '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Active Skill Buff Auras (Bold Ink Cel-Shaded Whirlwind, Fortify, Bloodlust, Shield Charge)
  if (p.state === 'alive') {
    if (isSecretFx && pFxPal) {
      if (isGalaxyEffect(p.skillEffectId)) {
        drawGalaxySpiral(ctx, cx, cy, r + 15, now / 720, pFxPal.primary, pFxPal.secondary, pFxPal.core);
      } else {
        for (let z = 0; z < 2; z++) {
          const za = now / 540 + z * Math.PI;
          drawSecretEffectMotif(
            ctx,
            p.skillEffectId,
            cx + Math.cos(za) * (r + 14),
            cy + Math.sin(za) * (r + 14),
            7.5,
            za,
            now,
            pFxPal.primary,
            pFxPal.secondary,
            pFxPal.core
          );
        }
      }
    }
    const isZodiacFx = isZodiacEffect(p.skillEffectId);
    if (p.whirlwindTimer > 0) {
      const spin = now / 65;
      const wCol = pFxPal ? pFxPal.primary : '#f87171';
      const wSec = pFxPal ? pFxPal.secondary : '#fca5a5';
      const wCore = pFxPal ? pFxPal.core : '#fde047';

      if (isZodiacFx) {
        drawZodiacConstellation(ctx, p.skillEffectId, cx, cy, r + 24, spin * 0.42, 0.9, now, {
          showBackdropDisc: true,
          showEmblem: false,
          lineScale: 0.92,
        });
      }

      // Outer counter-rotating astrolabe ring + sweeping star-arcs
      for (let b = 0; b < 3; b++) {
        const a0 = spin + (b * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 38, a0, a0 + 0.95);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 8.5;
        ctx.stroke();
        ctx.strokeStyle = wCol;
        ctx.lineWidth = 4.8;
        ctx.stroke();
        ctx.strokeStyle = wCore;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        if (isZodiacFx) {
          drawZodiacStar(
            ctx,
            cx + Math.cos(a0 + 0.95) * (r + 38),
            cy + Math.sin(a0 + 0.95) * (r + 38),
            5.4,
            spin + b,
            wCore,
            ink
          );
        }
      }
      // Inner counter-rotating dashed astrolabe dial
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.8;
      ctx.setLineDash(DASH_7_5);
      ctx.lineDashOffset = now / 24;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isZodiacFx ? wSec : wCore;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
      ctx.restore();
    }
    if (p.fortifyTimer > 0) {
      const fR = r + 13 + Math.sin(now / 120) * 1.5;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, fR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pFxPal ? pFxPal.primary : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (p.bloodlustTimer > 0) {
      const blCol = pFxPal ? pFxPal.primary : '#f43f5e';
      const blCore = pFxPal ? pFxPal.core : '#fde047';
      if (isZodiacFx) {
        drawZodiacWheelRing(ctx, cx, cy, r + 24, now / 360, blCol, pFxPal?.secondary || blCol, blCore);
      }
      ctx.beginPath();
      const spikeCount = isZodiacFx ? 12 : 8;
      for (let s = 0; s < spikeCount; s++) {
        const a = (s / spikeCount) * Math.PI * 2 + now / 220;
        const innerR = r + 7;
        const outerR = r + (s % 3 === 0 && isZodiacFx ? 22 : 16) + Math.sin(now / 80 + s) * 2;
        ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
        ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = blCol;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    if (p.chargeTimer > 0) {
      const fa = p.facingAngle;
      ctx.fillStyle = pFxPal ? `${pFxPal.primary}38` : 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 18, fa - 0.85, fa + 0.85);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7.5;
      ctx.stroke();
      ctx.strokeStyle = pFxPal ? pFxPal.primary : '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    if (p.berserkTimer > 0) {
      const spin = now / 55;
      const bR = r + 15 + Math.sin(now / 70) * 2.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, bR, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.2;
      ctx.stroke();
      ctx.strokeStyle = pFxPal ? pFxPal.primary : '#ef4444';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.beginPath();
      for (let f = 0; f < 10; f++) {
        const a = (f / 10) * Math.PI * 2 + spin;
        const ir = r + 10;
        const or = r + 22 + Math.sin(now / 60 + f * 1.4) * 3.5;
        ctx.moveTo(cx + Math.cos(a) * ir, cy + Math.sin(a) * ir);
        ctx.lineTo(cx + Math.cos(a + 0.14) * or, cy + Math.sin(a + 0.14) * or);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.6;
      ctx.stroke();
      ctx.strokeStyle = pFxPal ? pFxPal.secondary : '#fb923c';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
    if (p.critBuffTimer > 0) {
      ctx.save();
      ctx.setLineDash(DASH_6_4);
      ctx.lineDashOffset = -(now / 26);
      ctx.beginPath();
      ctx.arc(cx, cy, r + 11, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.8;
      ctx.stroke();
      ctx.strokeStyle = pFxPal ? pFxPal.primary : '#d946ef';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + now / 180;
        drawZodiacStar(
          ctx,
          cx + Math.cos(a) * (r + 13),
          cy + Math.sin(a) * (r + 13),
          4.4,
          now / 180 + k,
          pFxPal ? pFxPal.core : '#fde047'
        );
      }
      ctx.restore();
    }
    if (p.assassinUltTimer > 0 && p.assassinUltCharges > 0) {
      const clockR = r + 26;
      const rushPrim = pFxPal ? pFxPal.primary : '#e879f9';
      const rushCore = pFxPal ? pFxPal.core : '#fde047';
      const spin = now / 320;
      ctx.save();
      if (isZodiacFx) {
        drawZodiacConstellation(ctx, p.skillEffectId, cx, cy, clockR * 0.78, -spin * 0.5, 0.55, now, {
          showBackdropDisc: false,
          lineScale: 0.72,
        });
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.arc(cx, cy, clockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rushPrim;
      ctx.lineWidth = 2;
      ctx.stroke();

      const timeTicks = Math.ceil(Math.max(0, Math.min(1, p.assassinUltTimer / 5.5)) * 12);
      for (let t = 0; t < 12; t++) {
        const ta = spin + (t * Math.PI * 2) / 12;
        const lit = t < timeTicks;
        const innerT = clockR - (lit ? 4.5 : 2.5);
        const outerT = clockR + (lit ? 4.5 : 2.5);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ta) * innerT, cy + Math.sin(ta) * innerT);
        ctx.lineTo(cx + Math.cos(ta) * outerT, cy + Math.sin(ta) * outerT);
        ctx.stroke();
        ctx.strokeStyle = lit ? rushCore : `${rushPrim}66`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      for (let c = 0; c < p.assassinUltCharges; c++) {
        const ca = -Math.PI / 2 + (c * Math.PI * 2) / Math.max(1, p.assassinUltCharges) + spin * 0.4;
        drawZodiacStar(
          ctx,
          cx + Math.cos(ca) * (clockR + 7),
          cy + Math.sin(ca) * (clockR + 7),
          4.8,
          now / 220 + c,
          rushCore,
          ink
        );
      }
      ctx.restore();
    }
    if (p.frontShieldTimer > 0) {
      const fa = p.facingAngle;
      const backA = fa + Math.PI;
      const shieldFrac = Math.max(0, Math.min(1, p.frontShieldTimer / 4.0));
      const coneLen = 340;
      const coneHalf = 0.85;
      const sPrim = pFxPal ? pFxPal.primary : '#38bdf8';
      const sSec = pFxPal ? pFxPal.secondary : '#7dd3fc';
      const sCore = pFxPal ? pFxPal.core : '#e0f2fe';

      ctx.save();
      ctx.fillStyle = pFxPal ? `${pFxPal.primary}1e` : 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, coneLen, backA - coneHalf, backA + coneHalf);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pFxPal ? pFxPal.secondary : 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash(DASH_7_6);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Rear Guard zone soft pulsing star-arcs when Zodiac equipped
      if (isZodiacFx) {
        const arcPulse = 0.45 + 0.35 * Math.sin(now / 190);
        ctx.globalAlpha = arcPulse;
        for (let ra = 0; ra < 2; ra++) {
          const ringR = 110 + ra * 110;
          ctx.strokeStyle = sSec;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, backA - coneHalf * 0.88, backA + coneHalf * 0.88);
          ctx.stroke();
          drawZodiacStar(
            ctx,
            cx + Math.cos(backA) * ringR,
            cy + Math.sin(backA) * ringR,
            4.2,
            now / 360 + ra,
            sCore,
            ink
          );
        }
        ctx.globalAlpha = 1;
      }

      // Bold-Ink Cel-Shaded Frontal Greatshield Barrier Wall (+ Zodiac star-lattice!)
      const wallR = r + 42;
      const arcSpan = 1.24;
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 13.5;
      ctx.beginPath();
      ctx.arc(cx, cy, wallR, fa - arcSpan, fa + arcSpan);
      ctx.stroke();

      ctx.strokeStyle = sPrim;
      ctx.lineWidth = 7.2;
      ctx.stroke();

      if (isZodiacFx) {
        // Curved celestial star-lattice struts along the Greatshield barrier
        ctx.strokeStyle = sSec;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let seg = -2; seg < 2; seg++) {
          const a1 = fa + (seg * arcSpan) / 2;
          const a2 = fa + ((seg + 1) * arcSpan) / 2;
          ctx.moveTo(cx + Math.cos(a1) * (wallR - 7), cy + Math.sin(a1) * (wallR - 7));
          ctx.lineTo(cx + Math.cos(a2) * (wallR + 7), cy + Math.sin(a2) * (wallR + 7));
          ctx.moveTo(cx + Math.cos(a1) * (wallR + 7), cy + Math.sin(a1) * (wallR + 7));
          ctx.lineTo(cx + Math.cos(a2) * (wallR - 7), cy + Math.sin(a2) * (wallR - 7));
        }
        ctx.stroke();

        // Etched Zodiac Constellation crest at apex of the shield wall
        const apexX = cx + Math.cos(fa) * (wallR + 3);
        const apexY = cy + Math.sin(fa) * (wallR + 3);
        drawZodiacConstellation(ctx, p.skillEffectId, apexX, apexY, 17, fa + Math.PI / 2, 0.92, now, {
          showBackdropDisc: true,
          lineScale: 0.72,
        });
        for (const endOff of [-arcSpan, arcSpan]) {
          drawZodiacStar(
            ctx,
            cx + Math.cos(fa + endOff) * wallR,
            cy + Math.sin(fa + endOff) * wallR,
            4.5,
            now / 260,
            sCore,
            ink
          );
        }
      }

      ctx.strokeStyle = sCore;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, wallR + 1.5, fa - arcSpan * 0.92, fa + arcSpan * 0.92);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, wallR - 9, fa - arcSpan * shieldFrac, fa + arcSpan * shieldFrac);
      ctx.stroke();

      const lblX = cx + Math.cos(fa) * (wallR + 18);
      const lblY = cy + Math.sin(fa) * (wallR + 18);
      ctx.textAlign = 'center';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      const tLbl = `AEGIS ${p.frontShieldTimer.toFixed(1)}s`;
      ctx.strokeText(tLbl, lblX, lblY);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText(tLbl, lblX, lblY);
      ctx.restore();
    }
  }

  ctx.translate(cx, cy);
  const heroSpeed = Math.hypot(p.vx || 0, p.vy || 0);
  const speedNorm = Math.min(1, heroSpeed / 220);
  const bob = p.state === 'alive' ? Math.sin(p.animTime * (9 + speedNorm * 7)) * (1.2 + speedNorm * 1.4) : 0;
  ctx.translate(0, bob);

  const aimDir =
    p.aimAngle !== undefined && Number.isFinite(p.aimAngle) ? p.aimAngle : p.facingAngle;
  const skillActive =
    p.whirlwindTimer > 0 || p.frontShieldTimer > 0 || p.berserkTimer > 0 || p.chargeTimer > 0;
  const attackAnim = p.attackAnimTimer || 0;
  const hurtAnim = p.hurtAnimTimer || 0;

  // Cel-shaded Chibi-Anime Character Body & Class Headgear with sprint/dash/attack/hurt/blink animation
  drawAnimeHeroBody(
    ctx,
    p.heroClass,
    p.color,
    r,
    aimDir,
    p.animTime,
    p.empoweredStrike,
    p.dashImmune,
    p.vx || 0,
    p.vy || 0,
    skillActive,
    attackAnim,
    hurtAnim
  );

  // Clean outlined Player Badge at base of chest so anime eyes remain 100% clear
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.8;
  ctx.strokeText(`P${p.id}`, 0, r * 0.84);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`P${p.id}`, 0, r * 0.84);

  // Equipped Cel-Shaded Cosmetic Accent
  if (p.cosmeticId && p.state === 'alive') {
    drawCosmeticAccent(ctx, p.cosmeticId, r, now);
  }

  // Held Role Weapon (bold dark ink outlines + 2-tone cel shading, animates with movement/dash/attack/skills)
  if (p.state === 'alive' && p.weapon !== 'none') {
    const wDef = WEAPONS_CATALOG.find((w) => w.id === p.weapon);
    const wCol = wDef?.accent || '#fbbf24';
    const atkFrac = Math.max(0, Math.min(1, attackAnim / 0.28));
    const atkCleave = atkFrac > 0 ? Math.sin(atkFrac * Math.PI * 1.45) * 0.85 : 0;
    const wSwing =
      p.whirlwindTimer > 0
        ? now / 52
        : Math.sin(p.animTime * 15) * 0.11 * speedNorm +
          (p.berserkTimer > 0 ? Math.sin(now / 70) * 0.16 : 0) +
          atkCleave;
    const wThrust = (p.dashImmune || p.chargeTimer > 0 ? 4.5 : 0) + (atkFrac > 0 ? Math.sin(atkFrac * Math.PI) * 5.5 : 0);
    ctx.save();
    ctx.rotate(aimDir + wSwing);
    ctx.translate(wThrust, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (p.weapon === 'holy_staff') {
      // Inked golden sanctuary staff
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(r - 6, 9);
      ctx.lineTo(r + 18, 9);
      ctx.stroke();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(r + 21, 9, 7.5, now / 240, now / 240 + Math.PI * 1.4);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r + 21, 9, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r + 20, 8, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.weapon === 'tank_shield') {
      // Inked 2-tone kite shield with crystal core
      ctx.fillStyle = '#0c4a6e';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(r - 2, -13);
      ctx.lineTo(r + 6, -10);
      ctx.lineTo(r + 9.5, 0);
      ctx.lineTo(r + 6, 10);
      ctx.lineTo(r - 2, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(r + 1.5, -5.5, 3.2, 11);
    } else if (p.weapon === 'assassin_blades') {
      // Inked twin cel-shaded shadow daggers
      [-1, 1].forEach((side) => {
        ctx.fillStyle = '#c026d3';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r, side * 8);
        ctx.lineTo(r + 19, side * 13);
        ctx.lineTo(r + 11, side * 5);
        ctx.lineTo(r + 2, side * 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fae8ff';
        ctx.beginPath();
        ctx.moveTo(r + 3, side * 7.5);
        ctx.lineTo(r + 16, side * 11.8);
        ctx.lineTo(r + 9, side * 7.5);
        ctx.closePath();
        ctx.fill();
      });
    } else if (p.weapon === 'warrior_greatsword') {
      // Inked anime buster greatsword with crimson edge
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(r - 3, -15, 4.5, 14, 1.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r + 1.5, -12.5);
      ctx.lineTo(r + 25, -10.5);
      ctx.lineTo(r + 30.5, -8);
      ctx.lineTo(r + 23, -3.5);
      ctx.lineTo(r + 1.5, -4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lit upper blade edge
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.moveTo(r + 3, -11.2);
      ctx.lineTo(r + 24, -9.8);
      ctx.lineTo(r + 28, -8);
      ctx.lineTo(r + 3, -8);
      ctx.closePath();
      ctx.fill();
    } else if (p.weapon === 'ranger_bow') {
      // Inked emerald recurve bow + energy arrow
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r + 1, -13);
      ctx.lineTo(r - 5, 0);
      ctx.lineTo(r + 1, 13);
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r - 3, 0, 14, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = wCol;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r - 5, 0);
      ctx.lineTo(r + 16, 0);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  } else if (p.state === 'alive' && p.aimAngle !== undefined && Number.isFinite(p.aimAngle)) {
    // Inked directional anime fang reticle for Solo / Unarmed mode
    ctx.save();
    ctx.rotate(aimDir);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r + 13, 0);
    ctx.lineTo(r + 2, -4.8);
    ctx.lineTo(r + 4.5, 0);
    ctx.lineTo(r + 2, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting Blade Strike Orb when armed (inked cel-shaded orb + Zodiac celestial ring & 2-star filament)
  if (p.state === 'alive' && p.hasKnife) {
    const orbAng = now / 170;
    const orbDist = r + 13;
    const ox = Math.cos(orbAng) * orbDist;
    const oy = Math.sin(orbAng) * orbDist;
    const isZodiacOrb = isZodiacEffect(p.skillEffectId) && pFxPal;
    const orbColor = isZodiacOrb ? pFxPal!.primary : p.empoweredStrike ? '#fde047' : p.color;

    ctx.save();
    ctx.strokeStyle = orbColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_4_5);
    ctx.beginPath();
    ctx.arc(0, 0, orbDist, orbAng, orbAng + Math.PI * 1.35);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    if (isZodiacOrb) {
      // 2-star trailing filament + mini rotating celestial ring around the blade orb
      const t1A = orbAng - 0.36;
      const t2A = orbAng - 0.72;
      const t1X = Math.cos(t1A) * orbDist;
      const t1Y = Math.sin(t1A) * orbDist;
      const t2X = Math.cos(t2A) * orbDist;
      const t2Y = Math.sin(t2A) * orbDist;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = pFxPal!.secondary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(t1X, t1Y);
      ctx.lineTo(t2X, t2Y);
      ctx.stroke();
      drawZodiacStar(ctx, t1X, t1Y, 3.6, now / 210, pFxPal!.core, ink);
      drawZodiacStar(ctx, t2X, t2Y, 2.7, -now / 210, pFxPal!.secondary, ink);

      ctx.strokeStyle = pFxPal!.secondary;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, oy, 9.2, -now / 150, -now / 150 + Math.PI * 1.5);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.98;
    ctx.fillStyle = orbColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isZodiacOrb ? pFxPal!.core : '#ffffff';
    ctx.beginPath();
    ctx.arc(ox - 1.4, oy - 1.4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Soul Seal indicator
  if (p.sealed && p.state === 'alive') {
    ctx.save();
    const alpha = 0.65 + Math.sin(now / 90) * 0.35;
    ctx.strokeStyle = `rgba(255, 90, 0, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH_6_5);
    ctx.lineDashOffset = -(now / 40);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.fillStyle = `rgba(255, 110, 20, ${alpha})`;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('封', cx, p.y - 10);
    ctx.restore();
  }

  // Revive ring when down
  if (p.state === 'down') {
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_4_4);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    if (p.reviveProgress > 0) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.reviveProgress / 3.2));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Player Nameplate above character
  const baseName = (p.name || `P${p.id}`).slice(0, 14);
  const displayName = p.isBot ? `[BOT] ${baseName}` : baseName;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 9px "JetBrains Mono", monospace';
  const nameY = p.y - (p.sealed ? 26 : 16);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.strokeText(displayName, cx, nameY);
  ctx.fillStyle = p.state === 'down' ? '#fda4af' : p.isBot ? '#67e8f9' : p.id === 1 ? '#ffffff' : '#e2e8f0';
  ctx.fillText(displayName, cx, nameY);
  ctx.restore();
}

function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  now: number,
  disableFlashes = false,
  lightLabels = false
) {
  const cx = e.x + e.size / 2;
  const cy = e.y + e.size / 2;
  const r = Math.max(2, e.size / 2);

  ctx.save();
  ctx.globalAlpha = e.alpha ?? 1;

  // Charger telegraph laser line
  if (
    e.type === 'charger' &&
    e.chargeState === 'telegraph' &&
    e.chargeTargetX !== undefined &&
    e.chargeTargetY !== undefined
  ) {
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + Math.sin(now / 40) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_6_6);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(e.chargeTargetX, e.chargeTargetY);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // 2.5D ground contact shadow beneath enemy
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.85, r * 0.86, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  const ink = '#020617';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (e.type === 'bouncer') {
    // Inked Cel-Shaded Iron Saw Drone with Cyclops Sensor Eye (Crimson-Violet Ward variant for Invader's Blade-Only bouncers)
    const isBladeOnly = !!e.bladeOnly;
    ctx.rotate(e.rotation * (isBladeOnly ? 1.35 : 1));
    ctx.fillStyle = isBladeOnly ? '#4c0519' : '#334155';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    const teeth = 8;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r + 3.5 : r - 4;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner dark armored hub + glowing rim
    ctx.fillStyle = isBladeOnly ? '#1f0614' : '#0f172a';
    ctx.strokeStyle = isBladeOnly ? '#c084fc' : '#ef4444';
    ctx.lineWidth = isBladeOnly ? 2.2 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isBladeOnly ? '#fb7185' : '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isBladeOnly ? '#fae8ff' : '#fecaca';
    ctx.beginPath();
    ctx.arc(-1.2, -1.2, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'charger') {
    // Inked Horned Lance-Interceptor Blade with Thruster Flame
    const ang = Math.atan2(e.dy, e.dx);
    ctx.rotate(ang);
    const isHot = e.chargeState === 'telegraph' || e.chargeState === 'lunge';

    // Thruster flame jet
    ctx.fillStyle = isHot ? '#fef08a' : '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -3.5);
    ctx.lineTo(-r - 5 - Math.sin(now / 45) * 3, 0);
    ctx.lineTo(-r * 0.35, 3.5);
    ctx.closePath();
    ctx.fill();

    // Main lance hull (2-tone)
    ctx.fillStyle = isHot ? '#991b1b' : '#1e293b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(r + 6, 0);
    ctx.lineTo(-r + 2, -r * 0.88);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r + 2, r * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper lit wing bevel + fiery edge
    ctx.fillStyle = isHot ? '#ef4444' : '#f97316';
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r + 4, -r * 0.72);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();

    // Angry sensor visor
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(1, -2.2, 6, 4.4);
  } else if (e.type === 'splitter' || e.type === 'mini_spark') {
    // Inked Faceted Amber Crystal Golem
    ctx.rotate(-e.rotation * 0.8);
    ctx.fillStyle = e.type === 'splitter' ? '#78350f' : '#92400e';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright upper cel bevel
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(Math.PI) * r * 0.86, Math.sin(Math.PI) * r * 0.86);
    ctx.lineTo(Math.cos(Math.PI * 1.33) * r * 0.86, Math.sin(Math.PI * 1.33) * r * 0.86);
    ctx.lineTo(Math.cos(Math.PI * 1.67) * r * 0.86, Math.sin(Math.PI * 1.67) * r * 0.86);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'void_stalker') {
    // Inked Tattered Hooded Abyss Wraith
    ctx.rotate(Math.sin(now / 260) * 0.2);
    ctx.fillStyle = '#3b0764';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -r - 3);
    ctx.lineTo(r * 0.92, -r * 0.05);
    ctx.lineTo(r * 0.52, r + 2);
    ctx.lineTo(0, r * 0.72);
    ctx.lineTo(-r * 0.52, r + 2);
    ctx.lineTo(-r * 0.92, -r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner void cowl highlight + deep face shadow
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#090214';
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Fierce crimson slit eyes
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-1.5, -1);
    ctx.lineTo(-5, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(1.5, -1);
    ctx.lineTo(5, 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (e.type === 'oni_acolyte') {
    // Bold-Inked Hannya Demon Mask with Ivory-Gold Horns & Fangs
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -r + 1);
    ctx.lineTo(r - 0.5, -r * 0.25);
    ctx.lineTo(r * 0.72, r - 1.5);
    ctx.lineTo(0, r + 1);
    ctx.lineTo(-r * 0.72, r - 1.5);
    ctx.lineTo(-r + 0.5, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lit crimson left mask bevel
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(0, -r + 3);
    ctx.lineTo(-r * 0.8, -r * 0.22);
    ctx.lineTo(-r * 0.6, r - 3);
    ctx.lineTo(0, r - 1);
    ctx.closePath();
    ctx.fill();

    // Curved inked horns
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 6, -r + 3);
      ctx.quadraticCurveTo(side * 12, -r - 3, side * 11, -r - 9);
      ctx.quadraticCurveTo(side * 6, -r - 2, side * 2, -r + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Fierce golden demon eyes + ivory fangs
    ctx.fillStyle = ink;
    ctx.fillRect(-7.5, -4, 5.5, 3.5);
    ctx.fillRect(2, -4, 5.5, 3.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-6.8, -3.2, 4.2, 2.2);
    ctx.fillRect(2.6, -3.2, 4.2, 2.2);

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-4.5, r * 0.45);
    ctx.lineTo(-3, r * 0.14);
    ctx.lineTo(-1.5, r * 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4.5, r * 0.45);
    ctx.lineTo(3, r * 0.14);
    ctx.lineTo(1.5, r * 0.45);
    ctx.fill();
  }

  // Invader Blade-Only Arcane Ward Hexagon Ring
  if (e.bladeOnly) {
    ctx.save();
    ctx.rotate(now / 360);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const wr = r + 7.5;
      if (k === 0) ctx.moveTo(Math.cos(a) * wr, Math.sin(a) * wr);
      else ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_4_4);
    ctx.beginPath();
    ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.restore();
  }

  // Elite champion ring
  if (e.isElite) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_5_4);
    ctx.beginPath();
    ctx.arc(0, 0, r + 5 + Math.sin(now / 140) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Hit flash feedback on multi-HP foes
  if (!disableFlashes && e.hitFlashTimer && e.hitFlashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.7, e.hitFlashTimer * 3.2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, r + 1), 0, Math.PI * 2);
    ctx.fill();
  }

  // Stunned arc ring
  if (e.stunTimer && e.stunTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash(DASH_4_4);
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  ctx.restore();

  if (e.bladeOnly) {
    ctx.save();
    ctx.font = 'bold 7px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    if (!lightLabels) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.strokeText('BLADE ONLY', cx, e.y - 16);
    }
    ctx.fillStyle = '#fda4af';
    ctx.fillText('BLADE ONLY', cx, e.y - 16);
    ctx.restore();
  }

  // Individual Enemy HP Bar (Loop 2+ / Elites / Multi-HP foes)
  const maxHp = e.maxHp ?? 1;
  const hp = Math.max(0, e.hp ?? maxHp);
  if (maxHp > 1 || e.isElite) {
    const barW = Math.max(28, e.size + 4);
    const barH = 5;
    const bx = cx - barW / 2;
    const by = e.y - 11;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = e.isElite ? '#fbbf24' : '#f43f5e';
    ctx.fillRect(bx, by, barW * (hp / Math.max(1, maxHp)), barH);
    ctx.strokeStyle = e.isElite ? '#fde047' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
    if (e.isElite) {
      ctx.font = 'bold 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('ELITE', cx, by - 3);
    }
    ctx.restore();
  }
}

function drawBossDeathCollapse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  deadTimer: number,
  accent: string,
  now: number
) {
  const prog = Math.max(0, Math.min(1, deadTimer / 2.5));
  ctx.save();
  // Blinding internal fracture rays tearing outward from the dying boss core
  const rayCount = 8 + Math.floor(prog * 8);
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2 + Math.sin(i * 7.3) * 0.25 + deadTimer * 0.4;
    const len = radius * (0.9 + prog * 2.8 + Math.sin(now / 40 + i) * 0.3);
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
    ctx.globalAlpha = 0.45 + prog * 0.52;
    ctx.lineWidth = 2 + prog * 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  // Overloading white-hot singularity core
  ctx.globalAlpha = 0.35 + prog * 0.6;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * (0.35 + prog * 0.65), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * (0.18 + prog * 0.48), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBossIntroVisuals(ctx: CanvasRenderingContext2D, rt: GameRuntime, now: number) {
  const b = rt.boss;
  if (b.state !== 'comic_intro') return;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const targetY = b.originalY + b.size / 2;
  const totalIntro = rt.bossType === 'invader' ? 4.5 : 7.4;
  const elapsed = Math.max(0, totalIntro - b.stateTimer);
  const pulse = 0.55 + Math.sin(now / 65) * 0.35;
  const themeCol =
    rt.bossType === 'mecha'
      ? '#38bdf8'
      : rt.bossType === 'void'
      ? '#c084fc'
      : rt.bossType === 'eclipse'
      ? '#fbbf24'
      : rt.bossType === 'invader'
      ? '#f43f5e'
      : '#f97316';

  ctx.save();

  const invaderRevealed = rt.bossType === 'invader' && b.stateTimer <= 3.65;

  // Act II/III: True Villain Form Revealed — Unique World-Space Manifestation per Boss!
  if (b.entryPhase >= 3 || invaderRevealed) {
    ctx.save();
    ctx.translate(cx, cy);
    if (rt.bossType === 'mecha') {
      // Tactical Iron Scanner Grid & Reactor Vent Shock Ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-140, -140, 280, 280);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.beginPath();
      ctx.moveTo(-190, 0);
      ctx.lineTo(-105, 0);
      ctx.moveTo(105, 0);
      ctx.lineTo(190, 0);
      ctx.moveTo(0, -190);
      ctx.lineTo(0, -105);
      ctx.moveTo(0, 105);
      ctx.lineTo(0, 190);
      ctx.stroke();
    } else if (rt.bossType === 'invader') {
      // Crimson Chain-Lock Ward Seal & Breach Crosshairs
      ctx.rotate(-now / 900);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * 155, Math.sin(a) * 155);
        else ctx.lineTo(Math.cos(a) * 155, Math.sin(a) * 155);
      }
      ctx.closePath();
      ctx.stroke();
      for (let r = 0; r < 6; r++) {
        const a = (r / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 75, Math.sin(a) * 75);
        ctx.lineTo(Math.cos(a) * 260, Math.sin(a) * 260);
        ctx.stroke();
      }
    } else if (rt.bossType === 'void') {
      // Reality Fracture Web & Abyssal Eye Halo
      for (let r = 0; r < 10; r++) {
        const a = (r / 10) * Math.PI * 2 - now / 1200;
        ctx.strokeStyle = r % 2 === 0 ? 'rgba(192, 132, 252, 0.45)' : 'rgba(244, 63, 94, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 45, Math.sin(a) * 45);
        ctx.lineTo(Math.cos(a + 0.14) * 145, Math.sin(a + 0.14) * 145);
        ctx.lineTo(Math.cos(a - 0.1) * 280, Math.sin(a - 0.1) * 280);
        ctx.stroke();
      }
    } else if (rt.bossType === 'oni') {
      // Blazing Eight-Gate Demon Ring & Torii Ash Aura
      ctx.rotate(now / 700);
      for (let r = 0; r < 8; r++) {
        const a = (r / 8) * Math.PI * 2;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(249, 115, 22, 0.25)' : 'rgba(239, 68, 68, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.1) * 330, Math.sin(a - 0.1) * 330);
        ctx.lineTo(Math.cos(a + 0.1) * 330, Math.sin(a + 0.1) * 330);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Total Eclipse Diamond-Ring Corona (Gold + Cyan Rays)
      ctx.rotate(now / 1100);
      for (let r = 0; r < 16; r++) {
        const a = (r / 16) * Math.PI * 2;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(251, 191, 36, 0.24)' : 'rgba(56, 189, 248, 0.22)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.06) * 360, Math.sin(a - 0.06) * 360);
        ctx.lineTo(Math.cos(a + 0.06) * 360, Math.sin(a + 0.06) * 360);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    for (let k = 0; k < 2; k++) {
      const ringProgress = (now / 1100 + k * 0.5) % 1;
      ctx.strokeStyle = themeCol;
      ctx.globalAlpha = (1 - ringProgress) * 0.65;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 55 + ringProgress * 190, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (rt.bossType === 'mecha') drawMechaBoss(ctx, rt, now, true);
    else if (rt.bossType === 'void') drawVoidPhantom(ctx, rt, now, true);
    else if (rt.bossType === 'eclipse') drawEclipseBoss(ctx, rt, now, true);
    else if (rt.bossType === 'invader') drawInvaderBoss(ctx, rt, now, true);
    else drawOniBoss(ctx, rt, now, true);
    return;
  }

  // Act I / II Unique Omen & Build-Up Stage per Boss
  if (rt.bossType === 'mecha') {
    // Sweeping Satellite Lock Reticle + Orbital Drop Laser Corridor
    const sweepX = cx + Math.sin(elapsed * 3.1) * (b.entryPhase === 1 ? Math.max(0, 140 - elapsed * 48) : 0);
    const beamGrad = ctx.createLinearGradient(sweepX - 105, 0, sweepX + 105, 0);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    beamGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.24)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(sweepX - 105, 0, 210, targetY + 60);

    [-52, 0, 52].forEach((lx) => {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.62)';
      ctx.lineWidth = lx === 0 ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(sweepX + lx, 0);
      ctx.lineTo(sweepX + lx, targetY);
      ctx.stroke();
    });

    // Dual Spinning Ground Target Rings
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash(DASH_16_8);
    ctx.lineDashOffset = -(now / 22);
    ctx.beginPath();
    ctx.arc(sweepX, targetY, 102 + Math.sin(now / 90) * 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.lineDashOffset = now / 28;
    ctx.beginPath();
    ctx.arc(sweepX, targetY, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Red tactical lock box
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(sweepX - 74, targetY - 74, 148, 148);

    // Blazing Supersonic Drop-Pod Silhouette when diving
    if (b.entryPhase === 2 || b.y > -200) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.beginPath();
      ctx.moveTo(cx - 48, b.y + 6);
      ctx.lineTo(cx, b.y - 220);
      ctx.lineTo(cx + 48, b.y + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#071222';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 62);
      ctx.lineTo(cx + 68, cy + 16);
      ctx.lineTo(cx + 54, cy - 54);
      ctx.lineTo(cx - 54, cy - 54);
      ctx.lineTo(cx - 68, cy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, cy + 6, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (rt.bossType === 'void') {
    // Act I: Imploding Singularity -> Act II (entryPhase === 2): Eerie Blackout Slit-Eye Stare!
    const isStare = b.entryPhase === 2;
    const tearR = isStare ? 58 + Math.sin(now / 45) * 4 : 122 + Math.sin(now / 75) * 14;
    ctx.fillStyle = 'rgba(8, 1, 18, 0.96)';
    ctx.strokeStyle = isStare ? '#f43f5e' : '#c084fc';
    ctx.lineWidth = isStare ? 3 : 4.5;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + now / (isStare ? 190 : 420);
      const rad = i % 2 === 0 ? tearR * 1.25 : tearR * 0.58;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isStare) {
      for (let bIdx = 0; bIdx < 6; bIdx++) {
        const ang = (bIdx / 6) * Math.PI * 2 + Math.floor(now / 120) * 0.6;
        ctx.strokeStyle = bIdx % 2 === 0 ? '#e879f9' : '#f43f5e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang + 0.14) * 84, cy + Math.sin(ang + 0.14) * 84);
        ctx.lineTo(cx + Math.cos(ang - 0.08) * 165, cy + Math.sin(ang - 0.08) * 165);
        ctx.stroke();
      }
    }

    // Piercing Crimson Slit Eye
    const eyeScale = isStare ? 1.45 : 1.0;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * eyeScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 13 * eyeScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 3.5 * eyeScale, cy - 18 * eyeScale, 7 * eyeScale, 36 * eyeScale);
  } else if (rt.bossType === 'eclipse') {
    // Solaris (left golden orb) & Lunaris (right sapphire orb) curving in from opposite horizons
    const prog = Math.max(0, Math.min(1, (b.stateTimer - 4.2) / 3.2));
    const offset = prog * 270;
    const arcY = cy - Math.sin(prog * Math.PI * 0.5) * 90;

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.36)';
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH_16_10);
    ctx.lineDashOffset = -(now / 28);
    ctx.beginPath();
    ctx.arc(cx, cy, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Solaris Sphere + Orbit Tail
    ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx - offset, arcY, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lunaris Sphere + Orbit Tail
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx + offset, cy + (cy - arcY) * 0.45, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Central Eclipse Void Core forming
    ctx.fillStyle = '#04030b';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 42 + Math.sin(now / 100) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (rt.bossType === 'invader') {
    // INVADER: Crimson Dimensional Breach Portal tearing open above the floor
    ctx.fillStyle = 'rgba(76, 5, 25, 0.72)';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 95 * Math.max(0.2, elapsed / 0.85), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.setLineDash(DASH_12_8);
    ctx.lineDashOffset = -(now / 24);
    ctx.beginPath();
    ctx.arc(cx, cy, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  } else {
    // ONI: Towering Crimson Torii Ritual Seal + 8 Hitodama Spirit Flames igniting 1-by-1 with Taiko beats!
    ctx.fillStyle = 'rgba(153, 27, 27, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, 130 + Math.sin(now / 70) * 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash(DASH_18_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    const litCount = Math.min(8, Math.floor(elapsed / 0.36) + 1);
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2 - Math.PI / 2 + now / 520;
      const fx = cx + Math.cos(ang) * 106;
      const fy = cy + Math.sin(ang) * 106;
      if (f < litCount) {
        ctx.fillStyle = f % 2 === 0 ? '#f97316' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(fx, fy, 11 + Math.sin(now / 90 + f) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 98, cy - 64);
    ctx.lineTo(cx + 98, cy - 64);
    ctx.moveTo(cx - 74, cy - 38);
    ctx.lineTo(cx + 74, cy - 38);
    ctx.moveTo(cx - 48, cy - 38);
    ctx.lineTo(cx - 48, cy + 70);
    ctx.moveTo(cx + 48, cy - 38);
    ctx.lineTo(cx + 48, cy + 70);
    ctx.stroke();

    // Glowing Demon Slit Eyes behind the Gate
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 6);
    ctx.lineTo(cx - 8, cy + 5);
    ctx.lineTo(cx - 28, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 34, cy - 6);
    ctx.lineTo(cx + 8, cy + 5);
    ctx.lineTo(cx + 28, cy + 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMechaBoss(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  skipIntroCheck = false,
  disableShake = false
) {
  const b = rt.boss;
  const isDying = b.state === 'dead' && rt.bossDeadTimer < 2.52;
  if ((b.health <= 0 && !isDying) || (b.state === 'dead' && !isDying)) return;
  if (b.state === 'comic_intro' && !skipIntroCheck) {
    drawBossIntroVisuals(ctx, rt, now);
    return;
  }

  const isP2 = b.phase === 2;
  const isTelegraph = b.state === 'telegraph';
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const deathShrink = isDying ? Math.max(0.65, 1 - rt.bossDeadTimer * 0.1) : 1;
  const radius = (b.size / 2) * b.pulseSize * deathShrink;

  // Orbital Plasma Salvo target locks & impact zones (ground telegraphs)
  rt.oniCursedZones.forEach((zone) => {
    ctx.save();
    if (zone.telegraphTimer && zone.telegraphTimer > 0 && zone.maxTelegraphTimer) {
      const frac = Math.max(0, Math.min(1, zone.telegraphTimer / zone.maxTelegraphTimer));
      const pulse = 0.55 + Math.sin(now / 55) * 0.3;
      ctx.globalAlpha = 0.16 + (1 - frac) * 0.18;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.maxRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.78 * pulse;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(DASH_10_7);
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      ctx.globalAlpha = 0.94;
      ctx.strokeStyle = frac < 0.3 ? '#ef4444' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, Math.max(8, zone.maxRadius * frac), 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(zone.x - 14, zone.y);
      ctx.lineTo(zone.x + 14, zone.y);
      ctx.moveTo(zone.x, zone.y - 14);
      ctx.lineTo(zone.x, zone.y + 14);
      ctx.stroke();
    } else {
      ctx.globalAlpha = zone.alpha * 0.35;
      ctx.fillStyle = zone.color;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = zone.alpha;
      ctx.strokeStyle = zone.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  });

  ctx.save();
  if (!disableShake && b.shakeIntensity > 0) {
    ctx.translate((Math.random() - 0.5) * b.shakeIntensity, (Math.random() - 0.5) * b.shakeIntensity);
  }

  // 2.5D ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.85, radius * 1.05, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Phase 2 Overclock Aura Halo
  if (isP2 || b.state === 'phase_transition') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.56 + Math.sin(now / 180) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotating dashed hazard rings (2 in Phase 1, 3 faster in Phase 2)
  const ringCount = isP2 ? 3 : 2;
  for (let ri = 0; ri < ringCount; ri++) {
    ctx.strokeStyle = isP2
      ? ri === 2
        ? 'rgba(254, 240, 138, 0.45)'
        : `rgba(249, 115, 22, ${0.68 - ri * 0.16})`
      : `rgba(56, 189, 248, ${0.58 - ri * 0.16})`;
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH_12_8);
    ctx.lineDashOffset = -(now / (isP2 ? 50 + ri * 18 : 85 + ri * 28));
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1.16 + ri * 0.18), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Six-arm radial mechanical weapon system (classic design + bold ink borders)
  const armRot = b.rotationAngle * (isP2 ? 1.55 : 0.9);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + armRot;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const x1 = cx + cosA * radius * 0.52;
    const y1 = cy + sinA * radius * 0.52;
    const x2 = cx + cosA * radius * 1.38;
    const y2 = cy + sinA * radius * 1.38;

    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = isP2 ? '#7f1d1d' : '#334155';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = isP2 ? '#f97316' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = isTelegraph ? '#ef4444' : isP2 ? '#fef08a' : '#38bdf8';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x2, y2, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Main armored chassis (classic octagon + crisp #020617 ink outline & cel bevel)
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = isP2 ? '#1f0604' : '#081221';
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = isTelegraph ? '#ef4444' : isP2 ? '#f97316' : '#38bdf8';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Top-left cel-shaded armor facet highlight
  ctx.fillStyle = isP2 ? 'rgba(249, 115, 22, 0.14)' : 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  for (let i = 3; i <= 7; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = cx + Math.cos(a) * radius * 0.86;
    const py = cy + Math.sin(a) * radius * 0.86;
    if (i === 3) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner armored ring & energy conduits
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isP2 ? '#ea580c' : '#0284c7';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * radius * 0.34, cy + Math.sin(a) * radius * 0.34);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.88, cy + Math.sin(a) * radius * 0.88);
    ctx.stroke();
  }

  // Central Reactor Eye
  ctx.fillStyle = isTelegraph ? '#ef4444' : isP2 ? '#f97316' : '#38bdf8';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isTelegraph ? '#fecaca' : isP2 ? '#fef08a' : '#bae6fd';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.04, cy - radius * 0.04, radius * 0.075, 0, Math.PI * 2);
  ctx.fill();

  if (b.state === 'weakened') {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(b.animationTimer * 8) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash(DASH_10_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    const hl = Math.max(1, b.maxWeakenedHits - b.weakenedHits);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
    ctx.fillText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
  }

  if (isDying) {
    drawBossDeathCollapse(ctx, cx, cy, radius, rt.bossDeadTimer, isP2 ? '#f97316' : '#38bdf8', now);
  }

  ctx.restore();
}

function drawVoidPhantom(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  skipIntroCheck = false,
  disableShake = false
) {
  const b = rt.boss;
  const isDying = b.state === 'dead' && rt.bossDeadTimer < 2.52;
  if ((b.health <= 0 && !isDying) || (b.state === 'dead' && !isDying)) return;
  if (b.state === 'comic_intro' && !skipIntroCheck) {
    drawBossIntroVisuals(ctx, rt, now);
    return;
  }
  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const deathShrink = isDying ? Math.max(0.65, 1 - rt.bossDeadTimer * 0.1) : 1;
  const radius = (b.size / 2) * b.pulseSize * deathShrink;

  // Draw tentacles first (bold #020617 ink outline + cel fill, zero shadowBlur)
  rt.voidTentacles.forEach((t) => {
    if (t.extendFactor < 0.05) return;
    const segs = getTentacleSegments(t, cx, cy, b.size, b.pulseSize, b.animationTimer);
    for (let s = 1; s < segs.length; s++) {
      const frac = 1 - s / segs.length;
      const thick = t.thickness * frac * t.extendFactor;
      if (thick < 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(segs[s - 1].x, segs[s - 1].y);
      ctx.lineTo(segs[s].x, segs[s].y);
      ctx.lineCap = 'round';
      if (t.damageEnabled) {
        ctx.strokeStyle = `${t.glowColor}55`;
        ctx.lineWidth = thick + 7;
        ctx.stroke();
      }
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = thick + 3.5;
      ctx.stroke();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = thick;
      ctx.stroke();
    }
    if (t.extendFactor > 0.45) {
      const tip = segs[segs.length - 1];
      ctx.fillStyle = t.damageEnabled ? '#ffffff' : t.glowColor;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 6.5 * t.extendFactor, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  ctx.save();
  if (!disableShake && b.shakeIntensity > 0) {
    ctx.translate((Math.random() - 0.5) * b.shakeIntensity, (Math.random() - 0.5) * b.shakeIntensity);
  }

  // 2.5D ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.88, radius * 1.02, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Phase 2 Abyssal Amethyst Halo (atmospheric, zero red glare)
  if (isP2 || b.state === 'phase_transition') {
    ctx.fillStyle = 'rgba(192, 132, 252, 0.11)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.55 + Math.sin(now / 180) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let ri = 0; ri < 3; ri++) {
    const ringR = radius * (1.14 + ri * 0.22) + Math.sin(b.animationTimer * 2 + ri) * 5;
    ctx.strokeStyle = isP2 ? `rgba(232, 121, 249, ${0.52 - ri * 0.12})` : `rgba(168, 85, 247, ${0.52 - ri * 0.12})`;
    ctx.lineWidth = 2.8;
    ctx.setLineDash(VOID_RING_DASHES[ri] || DASH_7_6);
    ctx.lineDashOffset = -(now / (isP2 ? 65 + ri * 25 : 80 + ri * 40));
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Outer Ragged Abyssal Crown Silhouette (bold #020617 ink + cel highlight)
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + b.animationTimer * (isP2 ? 1.1 : 0.65);
    const rad = i % 2 === 0 ? radius * 1.15 : radius * 0.74;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = isP2 ? '#1a062e' : '#100321';
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 8.5;
  ctx.stroke();
  ctx.strokeStyle = isP2 ? '#e879f9' : '#a855f7';
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Inner Dark Sovereign Hood / Cowl Mask (2-tone cel shaded + ink outline)
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.68);
  ctx.lineTo(cx + radius * 0.54, cy - radius * 0.1);
  ctx.lineTo(cx + radius * 0.36, cy + radius * 0.66);
  ctx.lineTo(cx, cy + radius * 0.5);
  ctx.lineTo(cx - radius * 0.36, cy + radius * 0.66);
  ctx.lineTo(cx - radius * 0.54, cy - radius * 0.1);
  ctx.closePath();
  ctx.fillStyle = '#05010a';
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = isP2 ? '#fb7185' : '#c084fc';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cel highlight on upper hood brow
  ctx.fillStyle = isP2 ? 'rgba(251, 113, 133, 0.18)' : 'rgba(192, 132, 252, 0.18)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.64);
  ctx.lineTo(cx + radius * 0.44, cy - radius * 0.14);
  ctx.lineTo(cx, cy - radius * 0.32);
  ctx.lineTo(cx - radius * 0.44, cy - radius * 0.14);
  ctx.closePath();
  ctx.fill();

  // Orbiting Razor Void Shards (ink outlined + crisp core facet)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - b.animationTimer * (isP2 ? 2.8 : 1.9);
    const or = radius * 0.88 + Math.sin(b.animationTimer * 3 + i) * 6;
    const fx = cx + Math.cos(angle) * or;
    const fy = cy + Math.sin(angle) * or;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 7.5);
    ctx.lineTo(fx + 5.5, fy);
    ctx.lineTo(fx, fy + 7.5);
    ctx.lineTo(fx - 5.5, fy);
    ctx.closePath();
    ctx.fillStyle = isP2 ? '#f43f5e' : '#c084fc';
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fdf4ff';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 4.5);
    ctx.lineTo(fx + 2, fy);
    ctx.lineTo(fx, fy + 4.5);
    ctx.lineTo(fx - 2, fy);
    ctx.closePath();
    ctx.fill();
  }

  // Piercing Abyssal Eye (plus twin Blood-Eclipse side eyes in Phase 2 Rage)
  ctx.fillStyle = isP2 ? '#f43f5e' : '#c084fc';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.fillRect(cx - 2.5, cy - radius * 0.14, 5, radius * 0.28);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.06, cy - radius * 0.06, 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (isP2) {
    // Awakened Twin Flanking Crimson Eyes (ink outlined)
    [-1, 1].forEach((side) => {
      const ex = cx + side * radius * 0.24;
      const ey = cy - radius * 0.22;
      ctx.fillStyle = '#fb7185';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ex - side * 8.5, ey - 4.5);
      ctx.lineTo(ex + side * 6.5, ey + 2);
      ctx.lineTo(ex - side * 4, ey + 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  if (b.state === 'weakened') {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(b.animationTimer * 8) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash(DASH_10_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Dual-Blade Cross-Execution Mark ring when one partner has struck
    if (rt.eclipseMarkedBy) {
      const mCol = rt.eclipseMarkedBy === 1 ? '#fbbf24' : '#38bdf8';
      ctx.strokeStyle = mCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = mCol;
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        rt.eclipseMarkedBy === 1 ? 'SOLAR MARK · P2 DETONATE!' : 'LUNAR MARK · P1 DETONATE!',
        cx,
        cy - radius - 22
      );
    }

    const hl = Math.max(1, b.maxWeakenedHits - b.weakenedHits);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
    ctx.fillText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
  }

  if (isDying) {
    drawBossDeathCollapse(ctx, cx, cy, radius, rt.bossDeadTimer, isP2 ? '#f43f5e' : '#c084fc', now);
  }

  ctx.restore();
}

function drawOniBoss(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  skipIntroCheck = false,
  disableShake = false
) {
  const b = rt.boss;
  const isDying = b.state === 'dead' && rt.bossDeadTimer < 2.52;
  if ((b.health <= 0 && !isDying) || (b.state === 'dead' && !isDying)) return;
  if (b.state === 'comic_intro' && !skipIntroCheck) {
    drawBossIntroVisuals(ctx, rt, now);
    return;
  }
  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const deathShrink = isDying ? Math.max(0.65, 1 - rt.bossDeadTimer * 0.1) : 1;
  const radius = (b.size / 2) * b.pulseSize * deathShrink;

  // Torii Shrines (bold ink outline + cel fill)
  rt.oniShrines.forEach((shrine) => {
    if (!shrine.active) return;
    const pulse = 1 + Math.sin(b.animationTimer * 4) * 0.12;
    ctx.fillStyle = isP2 ? 'rgba(244, 63, 94, 0.25)' : 'rgba(234, 88, 12, 0.25)';
    ctx.beginPath();
    ctx.arc(shrine.x, shrine.y, shrine.size * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(shrine.x - 21, shrine.y - 12);
    ctx.lineTo(shrine.x + 21, shrine.y - 12);
    ctx.moveTo(shrine.x - 16, shrine.y - 6);
    ctx.lineTo(shrine.x + 16, shrine.y - 6);
    ctx.moveTo(shrine.x - 12, shrine.y - 6);
    ctx.lineTo(shrine.x - 12, shrine.y + 14);
    ctx.moveTo(shrine.x + 12, shrine.y - 6);
    ctx.lineTo(shrine.x + 12, shrine.y + 14);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = isP2 ? '#f43f5e' : '#f97316';
    ctx.lineWidth = 4;
    ctx.stroke();

    const pct = shrine.health / shrine.maxHealth;
    ctx.fillStyle = '#020617';
    ctx.fillRect(shrine.x - 21, shrine.y + 17, 42, 8);
    ctx.fillStyle = isP2 ? '#f43f5e' : '#f97316';
    ctx.fillRect(shrine.x - 20, shrine.y + 18, 40 * pct, 6);
  });

  // Spirit Bombs (ink outlined + cel highlight)
  rt.oniSpiritBombs.forEach((bomb) => {
    const pulseR = bomb.radius * (1 + Math.sin(b.animationTimer * 6) * 0.1);
    ctx.fillStyle = isP2 ? 'rgba(244, 63, 94, 0.42)' : 'rgba(249, 115, 22, 0.42)';
    ctx.beginPath();
    ctx.arc(bomb.x, bomb.y, pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = isP2 ? '#fb7185' : '#fb923c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', bomb.x, bomb.y + 4);
  });

  // Cursed Zones
  rt.oniCursedZones.forEach((zone) => {
    ctx.save();
    ctx.globalAlpha = zone.alpha * 0.35;
    ctx.fillStyle = zone.color;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = zone.alpha;
    ctx.strokeStyle = zone.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  ctx.save();
  if (!disableShake && b.shakeIntensity > 0) {
    ctx.translate((Math.random() - 0.5) * b.shakeIntensity, (Math.random() - 0.5) * b.shakeIntensity);
  }

  // 2.5D ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.9, radius * 1.04, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Phase 2 Golden-Ember Shogun Aura (moody & eye-friendly)
  if (isP2 || b.state === 'phase_transition') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.11)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.56 + Math.sin(now / 180) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (b.state === 'attacking' || b.state === 'telegraph') {
    ctx.translate(cx, cy);
    ctx.rotate(b.rotationAngle * (isP2 ? 1.35 : 0.85));
    ctx.translate(-cx, -cy);
  }

  for (let ri = 0; ri < 3; ri++) {
    ctx.strokeStyle = isP2 ? `rgba(251, 191, 36, ${0.58 - ri * 0.13})` : `rgba(234, 88, 12, ${0.58 - ri * 0.14})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash(DASH_10_6);
    ctx.lineDashOffset = -(now / (isP2 ? 65 + ri * 25 : 80 + ri * 40));
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (0.98 + ri * 0.18), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // 8 Yamata Serpent Heads with Armored Scales, Fangs & Bold Ink Outlines
  for (let hi = 0; hi < 8; hi++) {
    const hAng = (hi / 8) * Math.PI * 2 + b.animationTimer * (isP2 ? 1.6 : 0.85);
    const cosA = Math.cos(hAng);
    const sinA = Math.sin(hAng);
    const hx1 = cx + cosA * radius * 0.58;
    const hy1 = cy + sinA * radius * 0.58;
    const hx2 = cx + cosA * (radius * 1.44);
    const hy2 = cy + sinA * (radius * 1.44);

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(hx1, hy1);
    ctx.lineTo(hx2, hy2);
    ctx.stroke();

    ctx.strokeStyle = isP2 ? '#9f1239' : '#7c2d12';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Serpent head silhouette with ink outline + glowing core
    ctx.fillStyle = isP2 ? '#f43f5e' : '#f97316';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(hx2, hy2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(hx2, hy2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Remodeled Angular Shogun Kabuto / Hannya Mask Hull (ink outline + 2-tone cel shading)
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.96);
  ctx.lineTo(cx + radius * 0.95, cy - radius * 0.35);
  ctx.lineTo(cx + radius * 0.78, cy + radius * 0.65);
  ctx.lineTo(cx, cy + radius * 1.02);
  ctx.lineTo(cx - radius * 0.78, cy + radius * 0.65);
  ctx.lineTo(cx - radius * 0.95, cy - radius * 0.35);
  ctx.closePath();
  ctx.fillStyle = isP2 ? '#29030f' : '#1b0702';
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = isP2 ? '#f43f5e' : '#ea580c';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Cel-shaded Kabuto brow armor plate
  ctx.fillStyle = isP2 ? 'rgba(244, 63, 94, 0.22)' : 'rgba(249, 115, 22, 0.2)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.9);
  ctx.lineTo(cx + radius * 0.85, cy - radius * 0.34);
  ctx.lineTo(cx, cy - radius * 0.48);
  ctx.lineTo(cx - radius * 0.85, cy - radius * 0.34);
  ctx.closePath();
  ctx.fill();

  // Giant Sweeping Curved Oni Horns (bold ink outline + cel stripe)
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3;
  ctx.fillStyle = isP2 ? '#fb7185' : '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy - radius * 0.52);
  ctx.lineTo(cx - radius * 1.05, cy - radius * 1.32);
  ctx.lineTo(cx - radius * 0.16, cy - radius * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.42, cy - radius * 0.52);
  ctx.lineTo(cx + radius * 1.05, cy - radius * 1.32);
  ctx.lineTo(cx + radius * 0.16, cy - radius * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horn cel highlights
  ctx.fillStyle = isP2 ? '#fecdd3' : '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy - radius * 0.58);
  ctx.lineTo(cx - radius * 0.92, cy - radius * 1.18);
  ctx.lineTo(cx - radius * 0.3, cy - radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.42, cy - radius * 0.58);
  ctx.lineTo(cx + radius * 0.92, cy - radius * 1.18);
  ctx.lineTo(cx + radius * 0.3, cy - radius * 0.7);
  ctx.closePath();
  ctx.fill();

  // Fierce Twin Demon Slit Eyes + Carved Hannya Fangs
  ctx.fillStyle = isP2 ? '#fef08a' : '#fb923c';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.5, cy - radius * 0.16);
  ctx.lineTo(cx - radius * 0.12, cy - radius * 0.02);
  ctx.lineTo(cx - radius * 0.44, cy + radius * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.5, cy - radius * 0.16);
  ctx.lineTo(cx + radius * 0.12, cy - radius * 0.02);
  ctx.lineTo(cx + radius * 0.44, cy + radius * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hannya Jaw & Fangs
  ctx.fillStyle = '#020617';
  ctx.fillRect(cx - radius * 0.36, cy + radius * 0.3, radius * 0.72, radius * 0.28);
  ctx.fillStyle = isP2 ? '#fecdd3' : '#fde68a';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.28, cy + radius * 0.56);
  ctx.lineTo(cx - radius * 0.2, cy + radius * 0.22);
  ctx.lineTo(cx - radius * 0.12, cy + radius * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.28, cy + radius * 0.56);
  ctx.lineTo(cx + radius * 0.2, cy + radius * 0.22);
  ctx.lineTo(cx + radius * 0.12, cy + radius * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (b.state === 'weakened') {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(b.animationTimer * 8) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash(DASH_10_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    const hl = Math.max(1, b.maxWeakenedHits - b.weakenedHits);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
    ctx.fillText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
  }

  if (isDying) {
    drawBossDeathCollapse(ctx, cx, cy, radius, rt.bossDeadTimer, isP2 ? '#f43f5e' : '#f97316', now);
  }

  ctx.restore();
}

function drawEclipseBoss(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  skipIntroCheck = false,
  disableShake = false,
  disableFlashes = false
) {
  const b = rt.boss;
  const isDying = b.state === 'dead' && rt.bossDeadTimer < 2.52;
  if ((b.health <= 0 && !isDying) || (b.state === 'dead' && !isDying)) return;
  if (b.state === 'comic_intro' && !skipIntroCheck) {
    drawBossIntroVisuals(ctx, rt, now);
    return;
  }
  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const deathShrink = isDying ? Math.max(0.65, 1 - rt.bossDeadTimer * 0.1) : 1;
  const radius = (b.size / 2) * b.pulseSize * deathShrink;

  // Starfall meteor zones
  rt.oniCursedZones.forEach((zone) => {
    ctx.save();
    ctx.globalAlpha = zone.alpha * 0.35;
    ctx.fillStyle = zone.color;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = zone.alpha;
    ctx.strokeStyle = zone.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  });

  // 2P Polarity Attunement Rings (P1 = Solar Gold, P2 = Lunar Cyan)
  if (rt.numPlayers === 2) {
    rt.players.forEach((pl) => {
      if (pl.state !== 'alive') return;
      const px = pl.x + pl.size / 2;
      const py = pl.y + pl.size / 2;
      const isSolar = pl.id === 1;
      ctx.save();
      ctx.strokeStyle = isSolar ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_7_5);
      ctx.lineDashOffset = (isSolar ? -1 : 1) * (now / 45);
      ctx.beginPath();
      ctx.arc(px, py, pl.size * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = isSolar ? '#fde68a' : '#bae6fd';
      ctx.fillText(isSolar ? 'SOLAR' : 'LUNAR', px, py + pl.size * 0.95);
      ctx.restore();
    });
  }

  // Synchronized Eclipse Pylons + live connecting tether
  if (rt.eclipsePylons.length === 2) {
    const py1 = rt.eclipsePylons[0];
    const py2 = rt.eclipsePylons[1];
    ctx.save();
    ctx.strokeStyle =
      !py1.active || !py2.active ? 'rgba(253, 224, 71, 0.72)' : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = !py1.active || !py2.active ? 3.5 : 1.5;
    ctx.setLineDash(DASH_8_6);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.moveTo(py1.x, py1.y);
    ctx.lineTo(py2.x, py2.y);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.restore();
  }

  rt.eclipsePylons.forEach((py) => {
    if (!py.active) {
      if (py.rekindleTimer > 0) {
        ctx.save();
        ctx.strokeStyle = py.role === 'solar' ? 'rgba(251,191,36,0.55)' : 'rgba(56,189,248,0.55)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash(DASH_5_5);
        ctx.beginPath();
        ctx.arc(py.x, py.y, py.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`REKINDLE ${py.rekindleTimer.toFixed(1)}s`, py.x, py.y + 4);
        ctx.restore();
      }
      return;
    }

    const col = py.role === 'lunar' ? '#38bdf8' : '#fbbf24';
    ctx.save();
    ctx.fillStyle = py.role === 'lunar' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(251, 191, 36, 0.16)';
    ctx.beginPath();
    ctx.arc(py.x, py.y, py.size + 10 + Math.sin(now / 150) * 3, 0, Math.PI * 2);
    ctx.fill();

    // Eclipse Pylon Crystal (ink outline + cel highlight facet)
    ctx.beginPath();
    ctx.moveTo(py.x, py.y - py.size);
    ctx.lineTo(py.x + py.size * 0.72, py.y);
    ctx.lineTo(py.x, py.y + py.size);
    ctx.lineTo(py.x - py.size * 0.72, py.y);
    ctx.closePath();
    ctx.fillStyle = '#090616';
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.fillStyle = py.role === 'lunar' ? 'rgba(56, 189, 248, 0.32)' : 'rgba(251, 191, 36, 0.32)';
    ctx.beginPath();
    ctx.moveTo(py.x, py.y - py.size + 4);
    ctx.lineTo(py.x + py.size * 0.52, py.y);
    ctx.lineTo(py.x, py.y);
    ctx.lineTo(py.x - py.size * 0.52, py.y);
    ctx.closePath();
    ctx.fill();

    const pct = py.hp / py.maxHp;
    ctx.fillStyle = '#020617';
    ctx.fillRect(py.x - 23, py.y + py.size + 7, 46, 8);
    ctx.fillStyle = col;
    ctx.fillRect(py.x - 22, py.y + py.size + 8, 44 * pct, 6);

    ctx.textAlign = 'center';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.fillStyle = col;
    ctx.fillText(
      py.role === 'solar' ? 'P1 SOLAR PYLON' : py.role === 'lunar' ? 'P2 LUNAR PYLON' : 'ECLIPSE PYLON',
      py.x,
      py.y - py.size - 8
    );
    ctx.restore();
  });

  // 2P Astral Stasis Prison (eclipse_prison)
  if (rt.eclipsePrison) {
    const pr = rt.eclipsePrison;
    const pct = Math.max(0, pr.timer / pr.maxTimer);
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();

    // Rotating octagonal rune cage
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.5;
    ctx.setLineDash(DASH_12_6);
    ctx.lineDashOffset = -(now / 28);
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);

    // Countdown danger ring (ink backed)
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Beam from boss down to the prison
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(pr.x, pr.y);
    ctx.stroke();

    const rescuerId = pr.targetPlayerId === 1 ? 2 : 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`P${rescuerId}: DASH/SLASH TO FREE!`, pr.x, pr.y - pr.radius - 12);
    ctx.restore();
  }

  // 2P Twin Astral Mirrors (eclipse_prism_beam)
  if (rt.eclipseMirrors.length > 0) {
    rt.eclipseMirrors.forEach((m) => {
      const col = m.role === 'solar' ? '#fbbf24' : '#38bdf8';
      ctx.save();
      // Incoming boss charge beam to mirror
      ctx.strokeStyle = m.locked ? col : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = m.locked ? 4.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      ctx.fillStyle = m.locked ? `${col}44` : `${col}1c`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();

      // Mirror Crystal Prism (ink outline + cel facet)
      ctx.beginPath();
      ctx.moveTo(m.x, m.y - 24);
      ctx.lineTo(m.x + 20, m.y);
      ctx.lineTo(m.x, m.y + 24);
      ctx.lineTo(m.x - 20, m.y);
      ctx.closePath();
      ctx.fillStyle = '#070512';
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.fillStyle = `${col}44`;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y - 20);
      ctx.lineTo(m.x + 14, m.y);
      ctx.lineTo(m.x, m.y);
      ctx.lineTo(m.x - 14, m.y);
      ctx.closePath();
      ctx.fill();

      // Radial charge arc
      ctx.strokeStyle = m.locked ? '#34d399' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * m.charge);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillStyle = m.locked ? '#34d399' : col;
      ctx.fillText(
        m.locked ? 'MIRROR LOCKED!' : m.role === 'solar' ? 'SOLAR MIRROR' : 'LUNAR MIRROR',
        m.x,
        m.y - m.radius - 8
      );
      ctx.restore();
    });
  }

  // Twin Counter-Laser Flash effect on Co-op Resonance
  if (!disableFlashes && rt.eclipseCounterFlashTimer > 0) {
    const fAlpha = Math.min(1, rt.eclipseCounterFlashTimer / 0.65);
    ctx.save();
    ctx.globalAlpha = fAlpha;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 10 * fAlpha;
    ctx.beginPath();
    ctx.moveTo(240, Math.round(rt.arenaHeight * 0.52));
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(rt.arenaWidth - 240, Math.round(rt.arenaHeight * 0.52));
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.restore();
  }

  // Co-op Soul-Link Sanctuary Tether (eclipse_tether)
  if (b.state === 'attacking' && b.attackPattern === 'eclipse_tether' && rt.numPlayers >= 2) {
    const aliveList = rt.players.filter((pl) => pl.state === 'alive');
    for (let i = 0; i < aliveList.length; i++) {
      for (let j = i + 1; j < aliveList.length; j++) {
        const pa = aliveList[i];
        const pb = aliveList[j];
        const pax = pa.x + pa.size / 2;
        const pay = pa.y + pa.size / 2;
        const pbx = pb.x + pb.size / 2;
        const pby = pb.y + pb.size / 2;
        const linkDist = Math.hypot(pbx - pax, pby - pay);
        if (aliveList.length > 2 && linkDist > 260) continue;
        const activeLink = linkDist <= 215 && rt.eclipseSanctuaryActive;
        ctx.save();
        ctx.strokeStyle = activeLink ? '#34d399' : '#fbbf24';
        ctx.lineWidth = activeLink ? 6 : 2.5;
        if (!activeLink) ctx.setLineDash(DASH_8_8);
        ctx.beginPath();
        ctx.moveTo(pax, pay);
        ctx.lineTo(pbx, pby);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        if (activeLink) {
          ctx.strokeStyle = '#ecfdf5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pax, pay);
          ctx.lineTo(pbx, pby);
          ctx.stroke();

          const midX = (pax + pbx) / 2;
          const midY = (pay + pby) / 2;
          const domeR = Math.max(78, linkDist * 0.68);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.15)';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(midX, midY, domeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  ctx.save();
  if (!disableShake && b.shakeIntensity > 0) {
    ctx.translate((Math.random() - 0.5) * b.shakeIntensity, (Math.random() - 0.5) * b.shakeIntensity);
  }

  // 2.5D ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.86, radius * 1.0, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Calm, majestic Eclipse Corona Halo in Phase 2
  if (isP2 || b.state === 'phase_transition') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.1)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.55 + Math.sin(now / 180) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dual Celestial Astrolabe Rings (Gold Solar + Cyan Lunar)
  for (let ri = 0; ri < 3; ri++) {
    ctx.strokeStyle = ri % 2 === 0 ? 'rgba(251, 191, 36, 0.58)' : 'rgba(56, 189, 248, 0.54)';
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH_14_8);
    ctx.lineDashOffset = (ri % 2 === 0 ? -1 : 1) * (now / (65 + ri * 20));
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1.06 + ri * 0.2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Orbiting Twin Sub-Sovereigns: Solaris (Gold Sun) & Lunaris (Cyan Crescent) with ink outlines
  const twinOrbit = b.animationTimer * (isP2 ? 2.1 : 1.35);
  const orbitDist = radius * 1.42;
  const sx = cx + Math.cos(twinOrbit) * orbitDist;
  const sy = cy + Math.sin(twinOrbit) * orbitDist;
  const lx = cx - Math.cos(twinOrbit) * orbitDist;
  const ly = cy - Math.sin(twinOrbit) * orbitDist;

  // Solaris Crest
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(sx, sy, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx - 4, sy - 4, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Lunaris Crest
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(lx, ly, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#070512';
  ctx.beginPath();
  ctx.arc(lx + 4, ly - 3, 9, 0, Math.PI * 2);
  ctx.fill();

  // Central Eclipsed Black-Sun Throne (bold #020617 ink + gold corona rim)
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.88, 0, Math.PI * 2);
  ctx.fillStyle = '#04030b';
  ctx.fill();
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = isP2 ? '#fde047' : '#fbbf24';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Cel highlight crescent inside the throne
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.76, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Inner Lunar Sapphire Ring
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Eclipsed Corona Slit Eye (ink bordered + vertical gleam)
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.07, cy - radius * 0.07, 2.8, 0, Math.PI * 2);
  ctx.fill();

  if (b.state === 'attacking' && b.attackPattern === 'eclipse_tether' && rt.eclipseTetherTimer > 0) {
    const frac = Math.min(1, rt.eclipseTetherTimer / 3.6);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.35 + frac * 45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac));
    ctx.stroke();
  }

  if (b.state === 'weakened') {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(b.animationTimer * 8) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash(DASH_10_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    const hl = Math.max(1, b.maxWeakenedHits - b.weakenedHits);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
    ctx.fillText(`2X DMG · ${hl} LEFT`, cx, cy + radius + 30);
  }

  if (isDying) {
    drawBossDeathCollapse(ctx, cx, cy, radius, rt.bossDeadTimer, '#fbbf24', now);
  }

  ctx.restore();
}

function drawInvaderBoss(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  skipIntroCheck = false,
  disableShake = false
) {
  const b = rt.boss;
  const isDying = b.state === 'dead' && rt.bossDeadTimer < 2.52;
  if ((b.health <= 0 && !isDying) || (b.state === 'dead' && !isDying)) return;
  if (b.state === 'comic_intro' && !skipIntroCheck) {
    drawBossIntroVisuals(ctx, rt, now);
    return;
  }

  const isP2 = b.phase === 2;
  const cx = b.x + b.size / 2;
  const cy = b.y + b.size / 2;
  const deathShrink = isDying ? Math.max(0.65, 1 - rt.bossDeadTimer * 0.1) : 1;
  const radius = (b.size / 2) * b.pulseSize * deathShrink;
  const hasWard = rt.enemies.some((e) => e.bladeOnly);
  const ink = '#020617';

  // 1. Ground Hand-Slam Telegraphs & Shockwave Impact Rings
  rt.invaderHands.forEach((h) => {
    if (h.state === 'telegraph') {
      const prog = Math.max(0, Math.min(1, 1 - h.timer / Math.max(0.01, h.maxTimer)));
      const sr = h.slamRadius;
      ctx.save();
      ctx.fillStyle = isP2 ? 'rgba(249, 115, 22, 0.2)' : 'rgba(225, 29, 72, 0.2)';
      ctx.beginPath();
      ctx.arc(h.targetX, h.targetY, sr, 0, Math.PI * 2);
      ctx.fill();

      // Bold ink outer perimeter + hot crimson warning ring
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = isP2 ? '#fb923c' : '#f43f5e';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Shrinking orbital crosshair lock ring
      const shrinkR = Math.max(8, sr * (1 - prog));
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.setLineDash(DASH_8_6);
      ctx.beginPath();
      ctx.arc(h.targetX, h.targetY, shrinkR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Ground shadow under descending gauntlet
      ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
      ctx.beginPath();
      ctx.ellipse(h.targetX, h.targetY, 16 + prog * 18, 8 + prog * 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 14px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.strokeText('!', h.targetX, h.targetY + 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('!', h.targetX, h.targetY + 5);
      ctx.restore();
    } else if (h.state === 'slam') {
      const frac = Math.max(0, Math.min(1, h.timer / Math.max(0.01, h.maxTimer)));
      ctx.save();
      ctx.globalAlpha = frac;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(h.targetX, h.targetY, h.slamRadius * (1.05 - frac * 0.35), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isP2 ? '#fbbf24' : '#fb7185';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }
  });

  ctx.save();
  if (!disableShake && b.shakeIntensity > 0) {
    ctx.translate((Math.random() - 0.5) * b.shakeIntensity, (Math.random() - 0.5) * b.shakeIntensity);
  }

  // 2.5D ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.92, radius * 1.12, radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Overclock Halo in Phase 2
  if (isP2 || b.state === 'phase_transition') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.62 + Math.sin(now / 150) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spinning Warden Hazard Seal Rings
  const ringCount = isP2 ? 3 : 2;
  for (let ri = 0; ri < ringCount; ri++) {
    ctx.strokeStyle = isP2
      ? ri % 2 === 0
        ? 'rgba(249, 115, 22, 0.65)'
        : 'rgba(254, 240, 138, 0.5)'
      : 'rgba(244, 63, 94, 0.56)';
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH_12_8);
    ctx.lineDashOffset = (ri % 2 === 0 ? -1 : 1) * (now / (isP2 ? 42 + ri * 14 : 70 + ri * 22));
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1.06 + ri * 0.18), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
  }

  // Bouncer Ward Hex Barrier when Blade-Only bouncers shield Krax from skills
  if (hasWard) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now / 520);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const wr = radius * 1.38;
      if (k === 0) ctx.moveTo(Math.cos(a) * wr, Math.sin(a) * wr);
      else ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_7_5);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.restore();
  }

  // 2. Heavy Inked Chain Tethers from Krax's shoulders to each Armored Gauntlet
  rt.invaderHands.forEach((h) => {
    const shX = cx + (h.side === 'left' ? -radius * 0.78 : radius * 0.78);
    const shY = cy + 6;
    const links = 5;
    for (let li = 1; li < links; li++) {
      const t = li / links;
      const lx = shX + (h.x - shX) * t;
      const ly = shY + (h.y - shY) * t + Math.sin(t * Math.PI) * (h.state === 'idle' ? 8 : 0);
      ctx.fillStyle = isP2 ? '#9a3412' : '#334155';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(lx, ly, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isP2 ? '#fb923c' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 3. Dread Warden Main Dreadnought Armor Chassis (Spiked Pauldrons + Crown Horns)
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.98);
  ctx.lineTo(cx + radius * 1.05, cy - radius * 0.42);
  ctx.lineTo(cx + radius * 0.88, cy + radius * 0.55);
  ctx.lineTo(cx, cy + radius * 0.98);
  ctx.lineTo(cx - radius * 0.88, cy + radius * 0.55);
  ctx.lineTo(cx - radius * 1.05, cy - radius * 0.42);
  ctx.closePath();
  ctx.fillStyle = isP2 ? '#290704' : '#1b040c';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = isP2 ? '#f97316' : '#e11d48';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cel-lit upper crimson armor cowl bevel
  ctx.fillStyle = isP2 ? 'rgba(249, 115, 22, 0.25)' : 'rgba(244, 63, 94, 0.22)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.9);
  ctx.lineTo(cx + radius * 0.92, cy - radius * 0.4);
  ctx.lineTo(cx, cy - radius * 0.48);
  ctx.lineTo(cx - radius * 0.92, cy - radius * 0.4);
  ctx.closePath();
  ctx.fill();

  // Sweeping Warden Crown Horns
  [-1, 1].forEach((side) => {
    ctx.fillStyle = isP2 ? '#fbbf24' : '#fb7185';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + side * radius * 0.44, cy - radius * 0.52);
    ctx.lineTo(cx + side * radius * 1.12, cy - radius * 1.24);
    ctx.lineTo(cx + side * radius * 0.18, cy - radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isP2 ? '#fef08a' : '#fecdd3';
    ctx.beginPath();
    ctx.moveTo(cx + side * radius * 0.42, cy - radius * 0.58);
    ctx.lineTo(cx + side * radius * 0.94, cy - radius * 1.08);
    ctx.lineTo(cx + side * radius * 0.3, cy - radius * 0.68);
    ctx.closePath();
    ctx.fill();
  });

  // 4. Central Optic Cyclops Eye (tracks rt.invaderEyeAngle & charges laser sight)
  const eyeAng = rt.invaderEyeAngle || Math.PI / 2;
  const eyeCharge = Math.max(0, Math.min(1, rt.invaderEyeCharge || 0));
  const lookX = Math.cos(eyeAng) * radius * 0.12;
  const lookY = Math.sin(eyeAng) * radius * 0.12;

  if (eyeCharge > 0.08) {
    ctx.save();
    if (b.attackPattern === 'optic_sweep' && b.state === 'attacking') {
      ctx.fillStyle = isP2 ? 'rgba(254, 240, 138, 0.22)' : 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx + lookX, cy + lookY);
      ctx.arc(cx + lookX, cy + lookY, 540, eyeAng - 0.26, eyeAng + 0.26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = isP2 ? '#fef08a' : '#f43f5e';
    ctx.globalAlpha = 0.35 + eyeCharge * 0.6;
    ctx.lineWidth = 2.5 + eyeCharge * 4.5;
    ctx.setLineDash(DASH_10_6);
    ctx.beginPath();
    ctx.moveTo(cx + lookX, cy + lookY);
    ctx.lineTo(cx + Math.cos(eyeAng) * 560, cy + Math.sin(eyeAng) * 560);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    ctx.restore();
  }

  ctx.fillStyle = '#09020a';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = b.state === 'weakened' ? '#38bdf8' : eyeCharge > 0.55 ? '#fef08a' : isP2 ? '#f97316' : '#f43f5e';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx + lookX, cy + lookY, radius * (0.24 + eyeCharge * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + lookX - 3.5, cy + lookY - 3.5, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // 5. Twin Armored Wrecking Gauntlets
  const isMaceAttack = b.state === 'attacking' && b.attackPattern === 'chain_maces';
  rt.invaderHands.forEach((h) => {
    const isSlamming = h.state === 'slam' || h.state === 'telegraph';
    const handScale = h.state === 'telegraph' ? 1.24 : h.state === 'slam' ? 1.32 : isMaceAttack ? 1.16 : 1;
    const hr = 24 * handScale;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate((h.side === 'left' ? -0.18 : 0.18) + (isMaceAttack ? Math.sin(now / 70) * 0.25 : 0));
    ctx.lineJoin = 'round';

    if (isMaceAttack || isP2) {
      ctx.fillStyle = isP2 ? '#fef08a' : '#fda4af';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      [-1, 0, 1].forEach((si) => {
        const sx = si * hr * 0.56;
        ctx.beginPath();
        ctx.moveTo(sx - 5, hr * 0.72);
        ctx.lineTo(sx, hr * 1.25);
        ctx.lineTo(sx + 5, hr * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    // Spiked armored fist polygon
    ctx.fillStyle = isP2 ? '#431407' : '#2a0614';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-hr * 0.85, -hr * 0.65);
    ctx.lineTo(hr * 0.85, -hr * 0.65);
    ctx.lineTo(hr * 0.98, hr * 0.18);
    ctx.lineTo(hr * 0.55, hr * 0.86);
    ctx.lineTo(-hr * 0.55, hr * 0.86);
    ctx.lineTo(-hr * 0.98, hr * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knuckle cel highlight + glowing impact vents
    ctx.strokeStyle = isSlamming ? '#fef08a' : isP2 ? '#fb923c' : '#fb7185';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = isSlamming ? '#fef08a' : isP2 ? '#f97316' : '#f43f5e';
    for (let k = -1; k <= 1; k++) {
      ctx.fillRect(k * (hr * 0.42) - 3, hr * 0.15, 6, hr * 0.36);
    }
    ctx.restore();
  });

  if (b.flashIntensity > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${b.flashIntensity * 0.42})`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ward Active indicator text OR Weakened 2X DMG state
  if (hasWard && b.state !== 'weakened') {
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.strokeText('SKILL SHIELDED · SLICE BOUNCERS!', cx, cy + radius + 34);
    ctx.fillStyle = '#fda4af';
    ctx.fillText('SKILL SHIELDED · SLICE BOUNCERS!', cx, cy + radius + 34);
  }

  if (b.state === 'weakened') {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(b.animationTimer * 8) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.setLineDash(DASH_10_10);
    ctx.lineDashOffset = -(now / 30);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
    const hl = Math.max(1, b.maxWeakenedHits - b.weakenedHits);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(`2X DMG · SKILLS UNLOCKED (${hl})`, cx, cy + radius + 32);
    ctx.fillText(`2X DMG · SKILLS UNLOCKED (${hl})`, cx, cy + radius + 32);
  }

  if (isDying) {
    drawBossDeathCollapse(ctx, cx, cy, radius, rt.bossDeadTimer, '#f43f5e', now);
  }

  ctx.restore();
}

const selfCamCache = new WeakMap<
  GameRuntime,
  { x: number; y: number; zoom: number; lastMs: number }
>();

export function getEffectiveCamera(
  rt: GameRuntime,
  viewerPlayerId?: PlayerId,
  hudSettings?: HudSettings,
  advanceSmooth = false,
  nowMs = performance.now()
): { x: number; y: number; zoom: number } {
  if (
    hudSettings?.cameraMode !== 'self' ||
    (!rt.isBossLevel && rt.arenaWidth <= CANVAS_WIDTH) ||
    (rt.isBossLevel && (rt.boss.state === 'comic_intro' || rt.boss.state === 'dead'))
  ) {
    if (advanceSmooth) selfCamCache.delete(rt);
    return rt.camera;
  }

  const targetP =
    (viewerPlayerId !== undefined
      ? rt.players.find((p) => p.id === viewerPlayerId)
      : undefined) ||
    rt.players.find((p) => p.state === 'alive') ||
    rt.players[0];

  if (!targetP || targetP.state === 'spectator') {
    return rt.camera;
  }

  const targetZoom = rt.isBossLevel ? 0.82 : 0.88;
  let tx = targetP.x + targetP.size / 2;
  let ty = targetP.y + targetP.size / 2;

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
    ty = Math.max(
      halfH - edgeExtraY - (rt.isBossLevel ? 44 : 0),
      Math.min(rt.arenaHeight - halfH + edgeExtraY, ty)
    );
  }

  let cached = selfCamCache.get(rt);
  if (!cached) {
    cached = { x: tx, y: ty, zoom: targetZoom, lastMs: nowMs };
    if (advanceSmooth) selfCamCache.set(rt, cached);
    return cached;
  }

  if (advanceSmooth) {
    const dt = Math.max(0, Math.min((nowMs - cached.lastMs) / 1000, 0.05));
    cached.lastMs = nowMs;
    const panDamp = 1 - Math.exp(-10.5 * dt);
    const zoomDamp = 1 - Math.exp(-7.5 * dt);
    cached.x += (tx - cached.x) * panDamp;
    cached.y += (ty - cached.y) * panDamp;
    cached.zoom += (targetZoom - cached.zoom) * zoomDamp;
  }
  return cached;
}

function drawEdgeIndicator(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  refX: number,
  refY: number,
  color: string,
  icon: string,
  label: string,
  cam: { x: number; y: number; zoom: number },
  now: number
) {
  const viewW = ctx.canvas.width || CANVAS_WIDTH;
  const viewH = ctx.canvas.height || CANVAS_HEIGHT;
  const sx = (wx - cam.x) * cam.zoom + viewW / 2;
  const sy = (wy - cam.y) * cam.zoom + viewH / 2;

  // Only render edge indicator if the item is off-screen (or clipped at the viewport edge)
  const padCheck = 16;
  if (
    sx >= padCheck &&
    sx <= viewW - padCheck &&
    sy >= padCheck &&
    sy <= viewH - padCheck
  ) {
    return;
  }

  const cx = viewW / 2;
  const cy = viewH / 2;
  const dx = sx - cx;
  const dy = sy - cy;
  const ang = Math.atan2(dy, dx);

  const marginX = 42;
  const marginY = 36;
  const maxHalfW = Math.max(40, cx - marginX);
  const maxHalfH = Math.max(40, cy - marginY);

  const scaleX = Math.abs(dx) > 0.001 ? maxHalfW / Math.abs(dx) : 1e9;
  const scaleY = Math.abs(dy) > 0.001 ? maxHalfH / Math.abs(dy) : 1e9;
  const t = Math.min(scaleX, scaleY);

  const ix = cx + dx * t;
  const iy = cy + dy * t;
  const pulse = 0.72 + Math.sin(now / 150) * 0.28;
  const distM = Math.max(1, Math.round(Math.hypot(wx - refX, wy - refY) / 22));

  ctx.save();
  ctx.globalAlpha = pulse;

  // Directional pointer chevron rotated toward the offscreen target
  ctx.save();
  ctx.translate(ix + Math.cos(ang) * 20, iy + Math.sin(ang) * 20);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#050406';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-5, -6.5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tactical dark obsidian badge
  ctx.fillStyle = 'rgba(7, 6, 11, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(ix - 22, iy - 15, 44, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Icon + Label + Distance
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(icon, ix - 11, iy + 1);

  ctx.fillStyle = '#f5f5f4';
  ctx.font = 'bold 8px "JetBrains Mono", monospace';
  ctx.fillText(label, ix + 8, iy);

  ctx.fillStyle = '#a8a29e';
  ctx.font = 'bold 8px "JetBrains Mono", monospace';
  ctx.fillText(`${distM}m`, ix, iy + 11);

  ctx.restore();
}

function drawDirectionalIndicators(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  now: number,
  cam: { x: number; y: number; zoom: number },
  viewerPlayerId?: PlayerId,
  hudSettings?: HudSettings
) {
  const refPlayer =
    (viewerPlayerId !== undefined ? rt.players.find((p) => p.id === viewerPlayerId && p.state === 'alive') : undefined) ||
    rt.players.find((p) => p.state === 'alive') ||
    rt.players[0];
  const refX = refPlayer ? refPlayer.x + refPlayer.size / 2 : cam.x;
  const refY = refPlayer ? refPlayer.y + refPlayer.size / 2 : cam.y;

  // Offscreen Boss waypoint when Camera Follow is set to Focus On You
  if (
    hudSettings?.cameraMode === 'self' &&
    rt.isBossLevel &&
    rt.boss.health > 0 &&
    rt.boss.state !== 'comic_intro' &&
    rt.boss.state !== 'dead'
  ) {
    drawEdgeIndicator(
      ctx,
      rt.boss.x + rt.boss.size / 2,
      rt.boss.y + rt.boss.size / 2,
      refX,
      refY,
      '#ef4444',
      '☠',
      'BOSS',
      cam,
      now
    );
  }

  // 1. Dropped Blade Orbs (highest priority)
  const showKnives = !rt.isBossLevel || rt.boss.state !== 'comic_intro';
  if (showKnives) {
    for (let i = 0; i < rt.knives.length; i++) {
      const k = rt.knives[i];
      if (viewerPlayerId !== undefined && k.owner !== viewerPlayerId) continue;
      const ownerP = rt.players.find((p) => p.id === k.owner);
      if (ownerP && ownerP.hasKnife) continue;
      const lbl = rt.numPlayers >= 2 && viewerPlayerId === undefined ? `P${k.owner}` : 'BLADE';
      drawEdgeIndicator(ctx, k.x + k.size / 2, k.y + k.size / 2, refX, refY, k.color, '✦', lbl, cam, now);
    }
  }

  // 1b. Online Campaign Chests, Weapon Drops & Downed Party Allies
  if (rt.isOnlineCampaign) {
    for (let i = 0; i < rt.chests.length; i++) {
      const ch = rt.chests[i];
      if (ch.opened) continue;
      drawEdgeIndicator(ctx, ch.x, ch.y, refX, refY, '#fbbf24', '◈', 'CHEST', cam, now);
    }
    for (let i = 0; i < rt.weaponDrops.length; i++) {
      const wd = rt.weaponDrops[i];
      const wDef = WEAPONS_CATALOG.find((w) => w.id === wd.weaponId);
      drawEdgeIndicator(ctx, wd.x, wd.y, refX, refY, wDef?.accent || '#38bdf8', '⚔', wDef?.shortTag || 'WPN', cam, now);
    }
    for (let i = 0; i < rt.scrollDrops.length; i++) {
      const sd = rt.scrollDrops[i];
      drawEdgeIndicator(ctx, sd.x, sd.y, refX, refY, '#c084fc', '✦', 'SCROLL', cam, now);
    }
    for (let i = 0; i < rt.gates.length; i++) {
      const g = rt.gates[i];
      drawEdgeIndicator(
        ctx,
        g.x + g.width / 2,
        g.y + g.height / 2,
        refX,
        refY,
        g.accent,
        g.isNextFloorPortal || g.isStairsDown ? '⬇' : g.roomType === 'boss' ? '☠' : g.roomType === 'shop' ? '$' : g.roomType === 'treasure' ? '◈' : '⛩',
        g.isNextFloorPortal ? 'FLOOR+' : g.isStairsDown ? 'STAIRS' : g.dir.toUpperCase(),
        cam,
        now
      );
    }
  }

  for (let i = 0; i < rt.players.length; i++) {
    const dp = rt.players[i];
    if (dp.state === 'down') {
      drawEdgeIndicator(ctx, dp.x + dp.size / 2, dp.y + dp.size / 2, refX, refY, '#f43f5e', '✚', `P${dp.id}`, cam, now);
    }
  }

  // 2. Power-Up Relics
  for (let i = 0; i < rt.relics.length; i++) {
    const r = rt.relics[i];
    const col =
      r.type === 'overdrive'
        ? '#facc15'
        : r.type === 'shield'
        ? '#38bdf8'
        : r.type === 'magnet'
        ? '#c084fc'
        : '#22d3ee';
    const icon = r.type === 'overdrive' ? '⚡' : r.type === 'shield' ? '⛨' : r.type === 'magnet' ? '◎' : '★';
    const lbl = r.type === 'overdrive' ? 'PWR' : r.type === 'shield' ? 'SHD' : r.type === 'magnet' ? 'MAG' : 'NOVA';
    drawEdgeIndicator(ctx, r.x + r.size / 2, r.y + r.size / 2, refX, refY, col, icon, lbl, cam, now);
  }

  // 3. Medkits / Estus Drops
  for (let i = 0; i < rt.medkits.length; i++) {
    const m = rt.medkits[i];
    drawEdgeIndicator(ctx, m.x + m.size / 2, m.y + m.size / 2, refX, refY, '#10b981', '+', 'HEAL', cam, now);
  }

  // 4. Active Torii Shrines during Oni boss ritual
  if (rt.isBossLevel && rt.bossType === 'oni') {
    for (let i = 0; i < rt.oniShrines.length; i++) {
      const s = rt.oniShrines[i];
      if (!s.active) continue;
      drawEdgeIndicator(ctx, s.x, s.y, refX, refY, '#f97316', '⛩', 'SEAL', cam, now);
    }
  }

  // 5. Eclipse Co-op Pylons
  if (rt.isBossLevel && rt.bossType === 'eclipse') {
    for (let i = 0; i < rt.eclipsePylons.length; i++) {
      const py = rt.eclipsePylons[i];
      if (!py.active) continue;
      drawEdgeIndicator(
        ctx,
        py.x,
        py.y,
        refX,
        refY,
        py.role === 'lunar' ? '#38bdf8' : '#fbbf24',
        '◆',
        'PYLON',
        cam,
        now
      );
    }
    if (rt.eclipsePrison) {
      drawEdgeIndicator(
        ctx,
        rt.eclipsePrison.x,
        rt.eclipsePrison.y,
        refX,
        refY,
        '#34d399',
        '⛓',
        'RESCUE',
        cam,
        now
      );
    }
    for (let i = 0; i < rt.eclipseMirrors.length; i++) {
      const m = rt.eclipseMirrors[i];
      if (m.locked) continue;
      drawEdgeIndicator(
        ctx,
        m.x,
        m.y,
        refX,
        refY,
        m.role === 'lunar' ? '#38bdf8' : '#fbbf24',
        '◈',
        m.role === 'lunar' ? 'P2 MIR' : 'P1 MIR',
        cam,
        now
      );
    }
  }
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  rt: GameRuntime,
  viewerPlayerId?: PlayerId,
  hudSettings?: HudSettings,
  mobileSkillAim?: MobileSkillAimState | null
) {
  const now = performance.now();
  const viewW = ctx.canvas.width || CANVAS_WIDTH;
  const viewH = ctx.canvas.height || CANVAS_HEIGHT;
  const disableShake = Boolean(hudSettings?.disableScreenShake);
  const disableFlashes = Boolean(hudSettings?.disableHitFlashes);
  const pDensity = hudSettings?.particleDensity || 'full';
  const fxLoad = rt.bossProjectiles.length + rt.enemies.length + rt.playerProjectiles.length;
  const highLoad = pDensity === 'low' || fxLoad > 55;
  const extremeLoad = fxLoad > 105;

  const realm: 'iron' | 'void' | 'oni' | 'eclipse' =
    rt.stage === 'eclipseBoss'
      ? 'eclipse'
      : rt.stage === 'oniDungeon' || rt.stage === 'oniBoss'
      ? 'oni'
      : rt.stage === 'voidDungeon' || rt.stage === 'voidBoss'
      ? 'void'
      : 'iron';

  // Clear viewport void outside arena bounds when zoomed out
  ctx.fillStyle = '#020204';
  ctx.fillRect(0, 0, viewW, viewH);

  const cam = getEffectiveCamera(rt, viewerPlayerId, hudSettings, true, now);
  const viewHalfW = viewW / (2 * Math.max(0.25, cam.zoom)) + 96;
  const viewHalfH = viewH / (2 * Math.max(0.25, cam.zoom)) + 96;
  const vMinX = cam.x - viewHalfW;
  const vMaxX = cam.x + viewHalfW;
  const vMinY = cam.y - viewHalfH;
  const vMaxY = cam.y + viewHalfH;

  // World-space camera + screen shake transform
  ctx.save();
  if (rt.screenShake > 0) {
    if (!disableShake) {
      ctx.translate(
        (Math.random() - 0.5) * rt.screenShake * 2,
        (Math.random() - 0.5) * rt.screenShake * 2
      );
    }
    rt.screenShake = Math.max(0, rt.screenShake - 0.55);
  }
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // 1. Blit pre-rendered realm background in 1 drawImage call
  ctx.drawImage(getArenaBgCanvas(realm, rt.arenaWidth, rt.arenaHeight), 0, 0);

  // 2. Subtle scrolling energy pulse grid over baked cel-shaded tiles
  ctx.strokeStyle =
    realm === 'eclipse'
      ? 'rgba(251, 191, 36, 0.045)'
      : realm === 'oni'
      ? 'rgba(239, 68, 68, 0.05)'
      : realm === 'void'
      ? 'rgba(168, 85, 247, 0.05)'
      : 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  const gs = 50;
  const go = (now / 55) % gs;
  const minGX = Math.max(0, vMinX);
  const maxGX = Math.min(rt.arenaWidth, vMaxX);
  const minGY = Math.max(0, vMinY);
  const maxGY = Math.min(rt.arenaHeight, vMaxY);
  if (maxGX > minGX && maxGY > minGY) {
    const firstX = Math.max(0, Math.ceil((minGX + go) / gs) * gs - go);
    const firstY = Math.max(0, Math.ceil((minGY + go) / gs) * gs - go);
    ctx.beginPath();
    for (let x = firstX; x < maxGX; x += gs) {
      ctx.moveTo(x, minGY);
      ctx.lineTo(x, maxGY);
    }
    for (let y = firstY; y < maxGY; y += gs) {
      ctx.moveTo(minGX, y);
      ctx.lineTo(maxGX, y);
    }
    ctx.stroke();
  }

  // Arena outer wall boundary (Abyssal Loop rim tint & Phase 2 molten edge)
  const isBossRage = rt.isBossLevel && rt.boss.phase === 2;
  ctx.strokeStyle =
    rt.loopLevel > 1 && !isBossRage
      ? 'rgba(244, 63, 94, 0.58)'
      : isBossRage
      ? realm === 'void'
        ? 'rgba(192, 132, 252, 0.58)'
        : 'rgba(245, 158, 11, 0.58)'
      : realm === 'eclipse'
      ? 'rgba(251, 191, 36, 0.45)'
      : realm === 'oni'
      ? 'rgba(239, 68, 68, 0.5)'
      : realm === 'void'
      ? 'rgba(168, 85, 247, 0.5)'
      : 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = isBossRage || rt.loopLevel > 1 ? 3.5 : 3;
  ctx.strokeRect(1.5, 1.5, rt.arenaWidth - 3, rt.arenaHeight - 3);

  // 3. Ambient floating motes (viewport-culled, batched, no shadows)
  ctx.fillStyle =
    realm === 'eclipse'
      ? '#fde047'
      : realm === 'oni'
      ? '#fb923c'
      : realm === 'void'
      ? '#c084fc'
      : '#38bdf8';
  for (let i = 0; i < rt.ambientMotes.length; i++) {
    const m = rt.ambientMotes[i];
    if (m.x + m.size < vMinX || m.x > vMaxX || m.y + m.size < vMinY || m.y > vMaxY) continue;
    ctx.globalAlpha = m.alpha * (0.6 + Math.sin(m.phase) * 0.4);
    ctx.fillRect(m.x, m.y, m.size, m.size);
  }
  ctx.globalAlpha = 1;

  // Safe Zones
  if (rt.isOnlineCampaign) {
    if (rt.players.some((pl) => pl.state !== 'spectator' && !pl.safeZoneClosed)) {
      ctx.fillStyle = rt.p1SafeZone.color;
      ctx.fillRect(rt.p1SafeZone.x, rt.p1SafeZone.y, rt.p1SafeZone.width, rt.p1SafeZone.height);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rt.p1SafeZone.x, rt.p1SafeZone.y, rt.p1SafeZone.width, rt.p1SafeZone.height);
      ctx.fillStyle = 'rgba(200, 240, 255, 0.72)';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillText('PARTY SAFE ZONE', rt.p1SafeZone.x + 12, rt.p1SafeZone.y + 20);
    }
  } else {
    if (rt.players[0].state !== 'spectator' && !rt.players[0].safeZoneClosed) {
      ctx.fillStyle = rt.p1SafeZone.color;
      ctx.fillRect(rt.p1SafeZone.x, rt.p1SafeZone.y, rt.p1SafeZone.width, rt.p1SafeZone.height);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rt.p1SafeZone.x, rt.p1SafeZone.y, rt.p1SafeZone.width, rt.p1SafeZone.height);
      ctx.fillStyle = 'rgba(200, 240, 255, 0.7)';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillText('SAFE ZONE', rt.p1SafeZone.x + 12, rt.p1SafeZone.y + 20);
    }
    if (rt.numPlayers === 2 && rt.players[1] && rt.players[1].state !== 'spectator' && !rt.players[1].safeZoneClosed) {
      ctx.fillStyle = rt.p2SafeZone.color;
      ctx.fillRect(rt.p2SafeZone.x, rt.p2SafeZone.y, rt.p2SafeZone.width, rt.p2SafeZone.height);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rt.p2SafeZone.x, rt.p2SafeZone.y, rt.p2SafeZone.width, rt.p2SafeZone.height);
      ctx.fillStyle = 'rgba(255, 210, 225, 0.7)';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.fillText('SAFE ZONE', rt.p2SafeZone.x + 12, rt.p2SafeZone.y + 20);
    }
  }

  // Nightmare / Loop 2+ Boss Floor Teamwork Telegraphs (rendered beneath sprites)
  if (rt.isBossLevel && rt.boss.channelKind && rt.boss.health > 0 && rt.boss.state !== 'dead') {
    const bcx = rt.boss.x + rt.boss.size / 2;
    const bcy = rt.boss.y + rt.boss.size / 2;
    const maxT = rt.boss.channelMaxTimer || 3.5;
    const frac = 1 - Math.max(0, Math.min(1, (rt.boss.channelTimer || 0) / maxT));
    const hasTank = rt.players.some(
      (pl) =>
        pl.state === 'alive' &&
        (rt.isOnlineCampaign || rt.isTeamworkPractice
          ? pl.weapon === 'tank_shield'
          : pl.heroClass === 'vanguard')
    );

    ctx.save();
    if (rt.boss.channelKind === 'siege_beam') {
      const coneAng = rt.boss.channelAngle || Math.PI / 2;
      const halfCone = 0.64;
      const range = Math.max(rt.arenaWidth, rt.arenaHeight) * 1.25;
      const pulse = 0.65 + Math.sin(now / 85) * 0.25;

      ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + frac * 0.24})`;
      ctx.beginPath();
      ctx.moveTo(bcx, bcy);
      ctx.arc(bcx, bcy, range, coneAng - halfCone, coneAng + halfCone);
      ctx.closePath();
      ctx.fill();

      // Inner expanding warning wavefront
      ctx.fillStyle = `rgba(251, 113, 133, ${0.22 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(bcx, bcy);
      ctx.arc(bcx, bcy, Math.max(1, range * frac), coneAng - halfCone, coneAng + halfCone);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash(DASH_12_8);
      ctx.beginPath();
      ctx.moveTo(bcx, bcy);
      ctx.lineTo(bcx + Math.cos(coneAng - halfCone) * range, bcy + Math.sin(coneAng - halfCone) * range);
      ctx.moveTo(bcx, bcy);
      ctx.lineTo(bcx + Math.cos(coneAng + halfCone) * range, bcy + Math.sin(coneAng + halfCone) * range);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      const midR = 290;
      const mx = bcx + Math.cos(coneAng) * midR;
      const my = bcy + Math.sin(coneAng) * midR;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      const msg = hasTank ? 'HIDE BEHIND TANK SHIELD [E]' : 'NO TANK · DODGE CONE BARRAGE';
      ctx.strokeText(msg, mx, my);
      ctx.fillStyle = hasTank ? '#7dd3fc' : '#fda4af';
      ctx.fillText(msg, mx, my);
    } else if (rt.boss.channelKind === 'cursed_floor') {
      const sx = rt.boss.channelSafeX ?? rt.arenaWidth * 0.5;
      const sy = rt.boss.channelSafeY ?? rt.arenaHeight * 0.66;
      const sr = rt.boss.channelSafeR ?? 98;

      // Entire arena floor burns molten magma except the single tiny Safe Island cut-out
      ctx.fillStyle = `rgba(220, 38, 38, ${0.22 + frac * 0.28})`;
      ctx.beginPath();
      ctx.rect(0, 0, rt.arenaWidth, rt.arenaHeight);
      ctx.moveTo(sx + sr, sy);
      ctx.arc(sx, sy, sr, 0, Math.PI * 2, true);
      ctx.fill('evenodd');

      // Cramped Safe Island emerald highlight
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(DASH_8_6);
      ctx.lineDashOffset = -(now / 24);
      ctx.beginPath();
      ctx.arc(sx, sy, sr - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const islandText = hasTank
        ? 'ONLY SAFE ISLAND! · TANK [E] SHIELD BARRAGE!'
        : 'ONLY SAFE ISLAND! · DODGE RAPID SHOTS!';
      ctx.strokeText(islandText, sx, sy - sr - 12);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText(islandText, sx, sy - sr - 12);
    } else if (rt.boss.channelKind === 'gravity_storm') {
      // Swirling Gravity Vortex + Crimson Core Implosion Ring
      const maxPullR = 360;
      const pulse = 0.65 + Math.sin(now / 75) * 0.25;
      ctx.fillStyle = `rgba(147, 51, 234, ${0.12 + frac * 0.16})`;
      ctx.beginPath();
      ctx.arc(bcx, bcy, maxPullR, 0, Math.PI * 2);
      ctx.fill();

      // Core blast zone at 0s (155px radius)
      ctx.fillStyle = `rgba(225, 29, 72, ${0.16 + frac * 0.24})`;
      ctx.beginPath();
      ctx.arc(bcx, bcy, 155, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(251, 113, 133, ${0.7 + pulse * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bcx, bcy, 155, 0, Math.PI * 2);
      ctx.stroke();

      // Concentric inward-spinning vortex rings
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const ringR = 195 + rIdx * 65 - ((now / 12 + rIdx * 28) % 65);
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.55 - rIdx * 0.12})`;
        ctx.lineWidth = 2;
        ctx.setLineDash(DASH_12_10);
        ctx.lineDashOffset = now / 22;
        ctx.beginPath();
        ctx.arc(bcx, bcy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash(DASH_EMPTY);

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const gravMsg = 'GRAVITY VORTEX · DASH OUT OF CORE!';
      ctx.strokeText(gravMsg, bcx, bcy - 168);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillText(gravMsg, bcx, bcy - 168);
    } else if (rt.boss.channelKind === 'hunter_mark') {
      const target =
        rt.players.find((pl) => pl.id === rt.boss.channelTargetPlayerId && pl.state === 'alive') ||
        rt.players.find((pl) => pl.state === 'alive');
      if (target) {
        const tcx = target.x + target.size / 2;
        const tcy = target.y + target.size / 2;
        const pulse = 0.65 + Math.sin(now / 65) * 0.35;

        // Crimson sniper lock beam
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.4 + frac * 0.55})`;
        ctx.lineWidth = 3 + frac * 4;
        ctx.setLineDash(DASH_14_6);
        ctx.lineDashOffset = -(now / 18);
        ctx.beginPath();
        ctx.moveTo(bcx, bcy);
        ctx.lineTo(tcx, tcy);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        // Crosshair reticle around marked ally
        ctx.strokeStyle = `rgba(251, 113, 133, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tcx, tcy, Math.max(1, 30 - frac * 8), 0, Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        const markMsg = hasTank
          ? 'MARKED! · TANK [E] INTERCEPT BEAM!'
          : 'HUNTED! · STAGGER BOSS OR DASH!';
        ctx.strokeText(markMsg, tcx, tcy - 38);
        ctx.fillStyle = '#fda4af';
        ctx.fillText(markMsg, tcx, tcy - 38);
      }
    } else if (rt.boss.channelKind === 'bow_weakpoint') {
      const shockR = 148;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.beginPath();
      ctx.arc(bcx, bcy, shockR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(DASH_8_6);
      ctx.beginPath();
      ctx.arc(bcx, bcy, shockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Target sniper lock crosshairs around boss
      const lockR = rt.boss.size * 0.85 + Math.sin(now / 90) * 6;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bcx, bcy, lockR, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + now / 900;
        ctx.beginPath();
        ctx.moveTo(bcx + Math.cos(a) * (lockR - 12), bcy + Math.sin(a) * (lockR - 12));
        ctx.lineTo(bcx + Math.cos(a) * (lockR + 14), bcy + Math.sin(a) * (lockR + 14));
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const bwMsg = `WEAKPOINT CORE · BOW 3X DMG (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 4})`;
      ctx.strokeText(bwMsg, bcx, bcy + shockR + 20);
      ctx.fillStyle = '#34d399';
      ctx.fillText(bwMsg, bcx, bcy + shockR + 20);
    } else if (rt.boss.channelKind === 'emp_interrupt') {
      const pulseR = 90 + frac * 420;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
      ctx.beginPath();
      ctx.arc(bcx, bcy, pulseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash(DASH_14_8);
      ctx.lineDashOffset = -(now / 18);
      ctx.beginPath();
      ctx.arc(bcx, bcy, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const empMsg = `UNAVOIDABLE EMP · ASSASSIN INTERRUPT (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 3})`;
      ctx.strokeText(empMsg, bcx, bcy - rt.boss.size * 0.9 - 14);
      ctx.fillStyle = '#f0abfc';
      ctx.fillText(empMsg, bcx, bcy - rt.boss.size * 0.9 - 14);
    } else if (rt.boss.channelKind === 'sky_battery') {
      const shockR = 148;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      ctx.beginPath();
      ctx.arc(bcx, bcy, shockR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(DASH_8_6);
      ctx.beginPath();
      ctx.arc(bcx, bcy, shockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      const nodes = rt.boss.channelNodes || [];
      let aliveCount = 0;
      for (const nd of nodes) {
        if (nd.activated) continue;
        aliveCount++;
        const pulse = 0.72 + Math.sin(now / 75 + nd.x) * 0.25;
        // Energy tether from node to boss
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.32 + frac * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash(DASH_10_6);
        ctx.lineDashOffset = -(now / 22);
        ctx.beginPath();
        ctx.moveTo(nd.x, nd.y);
        ctx.lineTo(bcx, bcy);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        // Turret pylon node
        ctx.fillStyle = `rgba(16, 185, 129, ${0.28 * pulse})`;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, Math.max(1, nd.r || 26), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, Math.max(1, 20 + Math.sin(now / 95) * 2.5), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, 7, 0, Math.PI * 2);
        ctx.fill();

        // Status above pylon
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3;
        const pLabel = 'TURRET · SHOOT!';
        ctx.strokeText(pLabel, nd.x, nd.y - 28);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText(pLabel, nd.x, nd.y - 28);
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const skyMsg = `SKY BATTERIES (${aliveCount} UP) · BOW / RANGED DESTROY!`;
      ctx.strokeText(skyMsg, bcx, bcy + shockR + 20);
      ctx.fillStyle = '#34d399';
      ctx.fillText(skyMsg, bcx, bcy + shockR + 20);
    } else if (rt.boss.channelKind === 'mirage_ambush') {
      const domeR = rt.boss.size * 0.92;
      const pulse = 0.7 + Math.sin(now / 65) * 0.3;
      ctx.fillStyle = `rgba(168, 85, 247, ${0.14 * pulse})`;
      ctx.beginPath();
      ctx.arc(bcx, bcy, domeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(216, 180, 254, ${0.85 * pulse})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash(DASH_10_6);
      ctx.lineDashOffset = -(now / 16);
      ctx.beginPath();
      ctx.arc(bcx, bcy, domeR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Spinning shadow dagger ticks
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + now / 450;
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bcx + Math.cos(a) * (domeR - 10), bcy + Math.sin(a) * (domeR - 10));
        ctx.lineTo(bcx + Math.cos(a) * (domeR + 14), bcy + Math.sin(a) * (domeR + 14));
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const mirMsg = `SHADOW COUNTER · SKILLS BREAK (BASIC PARRIED! ${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 3})`;
      ctx.strokeText(mirMsg, bcx, bcy - domeR - 14);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillText(mirMsg, bcx, bcy - domeR - 14);
    } else if (rt.boss.channelKind === 'abyss_tether' && rt.boss.channelTetherPair) {
      const [idA, idB] = rt.boss.channelTetherPair;
      const pA = rt.players.find((pl) => pl.id === idA && pl.state === 'alive');
      const pB = idB !== idA ? rt.players.find((pl) => pl.id === idB && pl.state === 'alive') : undefined;
      if (pA) {
        const ax = pA.x + pA.size / 2;
        const ay = pA.y + pA.size / 2;
        const bxT = pB ? pB.x + pB.size / 2 : bcx;
        const byT = pB ? pB.y + pB.size / 2 : bcy;
        const dist = Math.round(Math.hypot(bxT - ax, byT - ay));

        // Crackling jagged tether beam
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        const segs = 9;
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const jitter = Math.sin(now / 35 + s * 2.4) * 10;
          const nx = ax + (bxT - ax) * t;
          const ny = ay + (byT - ay) * t;
          const ang = Math.atan2(byT - ay, bxT - ax) + Math.PI / 2;
          ctx.lineTo(nx + Math.cos(ang) * jitter, ny + Math.sin(ang) * jitter);
        }
        ctx.lineTo(bxT, byT);
        ctx.stroke();

        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax, ay, 28, 0, Math.PI * 2);
        if (pB) {
          ctx.moveTo(bxT + 28, byT);
          ctx.arc(bxT, byT, 28, 0, Math.PI * 2);
        }
        ctx.stroke();

        const mx = (ax + bxT) / 2;
        const my = (ay + byT) / 2 - 14;
        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        const tMsg = `SNAP >340px (${dist}px)`;
        ctx.strokeText(tMsg, mx, my);
        ctx.fillStyle = dist >= 280 ? '#6ee7b7' : '#e879f9';
        ctx.fillText(tMsg, mx, my);
      }
    } else if (rt.boss.channelKind === 'demon_seal_purge') {
      for (let pi = 0; pi < rt.players.length; pi++) {
        const pl = rt.players[pi];
        if (pl.state !== 'alive' || !pl.sealed) continue;
        const px = pl.x + pl.size / 2;
        const py = pl.y + pl.size / 2;
        ctx.fillStyle = `rgba(249, 115, 22, ${0.22 + frac * 0.25})`;
        ctx.beginPath();
        ctx.arc(px, py, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 3;
        ctx.setLineDash(DASH_8_5);
        ctx.lineDashOffset = -(now / 20);
        ctx.beginPath();
        ctx.arc(px, py, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        const sMsg = hasTank ? 'SEALED! · TANK [E] PURGE!' : 'SEALED! · ALLY TOUCH RESCUE!';
        ctx.strokeText(sMsg, px, py - 48);
        ctx.fillStyle = '#fdba74';
        ctx.fillText(sMsg, px, py - 48);
      }
    } else if (rt.boss.channelKind === 'meteor_soak') {
      const sx = rt.boss.channelSafeX ?? rt.arenaWidth * 0.5;
      const sy = rt.boss.channelSafeY ?? rt.arenaHeight * 0.7;
      const sr = rt.boss.channelSafeR ?? 142;
      const insidePlayers = rt.players.filter(
        (pl) => pl.state === 'alive' && Math.hypot(pl.x + pl.size / 2 - sx, pl.y + pl.size / 2 - sy) <= sr + 14
      );
      const hasAegisInside = insidePlayers.some(
        (pl) =>
          pl.frontShieldTimer > 0 ||
          rt.skillZones.some(
            (z) =>
              (z.kind === 'sanctuary_dome' || z.kind === 'aegis_beacon') &&
              Math.hypot(pl.x + pl.size / 2 - z.x, pl.y + pl.size / 2 - z.y) <= z.radius + 16
          )
      );

      ctx.fillStyle = hasAegisInside
        ? 'rgba(56, 189, 248, 0.22)'
        : insidePlayers.length >= 2
        ? 'rgba(251, 191, 36, 0.22)'
        : 'rgba(239, 68, 68, 0.22)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();

      // Contracting meteor drop ring
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(18, sr * frac), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hasAegisInside ? '#38bdf8' : insidePlayers.length >= 2 ? '#fde047' : '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const soakText = hasAegisInside
        ? `AEGIS SOAK READY (0 DMG) · ${insidePlayers.length} IN`
        : `STACK IN METEOR RING! (${insidePlayers.length} IN · ${Math.round(68 / Math.max(1, insidePlayers.length))} DMG EA)`;
      ctx.strokeText(soakText, sx, sy - sr - 12);
      ctx.fillStyle = hasAegisInside ? '#7dd3fc' : insidePlayers.length >= 2 ? '#fde047' : '#fda4af';
      ctx.fillText(soakText, sx, sy - sr - 12);
    } else if (rt.boss.channelKind === 'cursed_miasma') {
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y + rt.boss.size / 2;
      const pulse = 0.72 + Math.sin(now / 110) * 0.25;
      const outerR = Math.min(rt.arenaWidth, rt.arenaHeight) * 0.44;

      const miasmaSprite = getAuraGlowSprite(
        'cursed_miasma',
        'rgba(163, 230, 53, 0.26)',
        'rgba(126, 34, 206, 0.19)',
        outerR
      );
      ctx.globalAlpha = pulse;
      ctx.drawImage(miasmaSprite, bcx - outerR, bcy - outerR, outerR * 2, outerR * 2);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = `rgba(163, 230, 53, ${0.7 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(DASH_12_8);
      ctx.lineDashOffset = -(now / 28);
      ctx.beginPath();
      ctx.arc(bcx, bcy, Math.max(1, outerR * (0.45 + 0.55 * frac)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const mTxt = `PLAGUE MIASMA · HOLY STAFF [E] PURIFIES (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 1})`;
      ctx.strokeText(mTxt, bcx, bcy - rt.boss.size * 0.65 - 16);
      ctx.fillStyle = '#bef264';
      ctx.fillText(mTxt, bcx, bcy - rt.boss.size * 0.65 - 16);
    } else if (rt.boss.channelKind === 'iron_carapace') {
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y + rt.boss.size / 2;
      const shellR = rt.boss.size * 0.68;
      const plates = 6;
      const rot = now / 900;

      ctx.fillStyle = 'rgba(225, 29, 72, 0.14)';
      ctx.beginPath();
      ctx.arc(bcx, bcy, shellR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 4;
      for (let pi = 0; pi < plates; pi++) {
        const a0 = rot + (pi / plates) * Math.PI * 2 + 0.08;
        const a1 = rot + ((pi + 1) / plates) * Math.PI * 2 - 0.08;
        ctx.beginPath();
        ctx.arc(bcx, bcy, shellR, a0, a1);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const cTxt = `IRON CARAPACE (50% ARMOR) · GREATSWORD BREAK (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 5})`;
      ctx.strokeText(cTxt, bcx, bcy - shellR - 14);
      ctx.fillStyle = '#fda4af';
      ctx.fillText(cTxt, bcx, bcy - shellR - 14);
    } else if (rt.boss.channelKind === 'blood_curse') {
      const pulse = 0.72 + Math.sin(now / 95) * 0.25;
      const outerR = Math.min(rt.arenaWidth, rt.arenaHeight) * 0.45;
      const bloodSprite = getAuraGlowSprite(
        'blood_curse',
        'rgba(244, 63, 94, 0.28)',
        'rgba(159, 18, 57, 0.17)',
        outerR
      );
      ctx.globalAlpha = pulse;
      ctx.drawImage(bloodSprite, bcx - outerR, bcy - outerR, outerR * 2, outerR * 2);
      ctx.globalAlpha = 1;

      // Bleed rings around alive players
      for (const pl of rt.players) {
        if (pl.state !== 'alive') continue;
        const px = pl.x + pl.size / 2;
        const py = pl.y + pl.size / 2;
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.72 * pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 26 + Math.sin(now / 85) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const bTxt = `BLOOD CURSE BLEED · HOLY STAFF CLEANSES (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 1})`;
      ctx.strokeText(bTxt, bcx, bcy - rt.boss.size * 0.65 - 16);
      ctx.fillStyle = '#fda4af';
      ctx.fillText(bTxt, bcx, bcy - rt.boss.size * 0.65 - 16);
    } else if (rt.boss.channelKind === 'obsidian_phalanx') {
      const shellR = rt.boss.size * 0.72;
      const plates = 8;
      const rot = -(now / 720);

      ctx.fillStyle = 'rgba(225, 29, 72, 0.18)';
      ctx.beginPath();
      ctx.arc(bcx, bcy, shellR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 5;
      for (let pi = 0; pi < plates; pi++) {
        const a0 = rot + (pi / plates) * Math.PI * 2 + 0.06;
        const a1 = rot + ((pi + 1) / plates) * Math.PI * 2 - 0.06;
        ctx.beginPath();
        ctx.arc(bcx, bcy, shellR, a0, a1);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const oTxt = `OBSIDIAN PHALANX (75% ARMOR) · GREATSWORD BREAK (${rt.boss.channelHits || 0}/${rt.boss.channelHitsNeeded || 5})`;
      ctx.strokeText(oTxt, bcx, bcy - shellR - 14);
      ctx.fillStyle = '#fda4af';
      ctx.fillText(oTxt, bcx, bcy - shellR - 14);
    }
    ctx.restore();
  }

  // Persistent Skill Zones (Bold-Ink Cel-Shaded + Full 2D Zodiac Star-Map Constellations)
  for (let i = 0; i < rt.skillZones.length; i++) {
    const sz = rt.skillZones[i];
    const szR = Math.max(4, Number.isFinite(sz.radius) ? sz.radius : 30);
    if (sz.kind === 'shadow_slash_trail') {
      const x2 = sz.x2 ?? sz.x;
      const y2 = sz.y2 ?? sz.y;
      if (
        Math.max(sz.x, x2) + szR + 32 < vMinX ||
        Math.min(sz.x, x2) - szR - 32 > vMaxX ||
        Math.max(sz.y, y2) + szR + 32 < vMinY ||
        Math.min(sz.y, y2) - szR - 48 > vMaxY
      ) {
        continue;
      }
    } else {
      const topPad = sz.kind === 'arrow_rain' ? szR + 150 : szR + 40;
      if (sz.x + szR + 40 < vMinX || sz.x - szR - 40 > vMaxX || sz.y + szR + 40 < vMinY || sz.y - topPad > vMaxY) {
        continue;
      }
    }
    const lifeFrac = Math.max(0, Math.min(1, sz.timer / (sz.maxTimer || 1)));
    const fxPal = sz.effectId ? getSkillEffectPalette(sz.effectId, now) : null;
    const isZodiac = isZodiacEffect(sz.effectId);
    const isGalaxy = isGalaxyEffect(sz.effectId);
    const ink = '#020617';
    ctx.save();
    if (sz.kind === 'holy_ground') {
      const pCol = fxPal ? fxPal.primary : '#fde047';
      const sCol = fxPal ? fxPal.secondary : '#fef08a';
      const cCol = fxPal ? fxPal.core : '#ffffff';
      ctx.fillStyle = fxPal ? `${fxPal.primary}28` : `rgba(251, 191, 36, ${0.15 * lifeFrac})`;
      ctx.globalAlpha = fxPal ? lifeFrac : 1;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, szR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = Math.max(0.28, lifeFrac);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5.4;
      ctx.setLineDash(DASH_12_8);
      ctx.lineDashOffset = -(now / 30);
      ctx.stroke();
      ctx.strokeStyle = pCol;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      if (isZodiac && fxPal) {
        drawZodiacConstellation(ctx, sz.effectId, sz.x, sz.y, szR * 0.72, now / 1200, Math.max(0.38, lifeFrac * 0.94), now, {
          showBackdropDisc: true,
          showEmblem: true,
          showOuterRing: true,
        });
        // Rising twinkling celestial star motes
        const moteCount = extremeLoad ? 2 : highLoad ? 3 : 6;
        for (let m = 0; m < moteCount; m++) {
          const riseFrac = ((now / 1100 + m * (1 / moteCount)) % 1);
          const ang = m * 1.05 + now / 900;
          const dist = szR * (0.3 + ((m * 29) % 55) / 100);
          const mx = sz.x + Math.cos(ang) * dist;
          const my = sz.y + Math.sin(ang) * dist * 0.55 - riseFrac * 36;
          ctx.globalAlpha = Math.sin(riseFrac * Math.PI) * lifeFrac;
          drawZodiacStar(ctx, mx, my, 4.2, now / 240 + m, cCol, ink);
        }
      } else {
        // Inner sanctuary cross rune with ink outline
        ctx.strokeStyle = ink;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sz.x - 18, sz.y);
        ctx.lineTo(sz.x + 18, sz.y);
        ctx.moveTo(sz.x, sz.y - 18);
        ctx.lineTo(sz.x, sz.y + 18);
        ctx.stroke();
        ctx.strokeStyle = sCol;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    } else if (sz.kind === 'frost_trap') {
      const pCol = fxPal ? fxPal.primary : '#7dd3fc';
      const sCol = fxPal ? fxPal.secondary : '#bae6fd';
      const cCol = fxPal ? fxPal.core : '#ffffff';
      ctx.fillStyle = fxPal ? `${fxPal.primary}2a` : `rgba(56, 189, 248, ${0.18 * lifeFrac})`;
      ctx.globalAlpha = fxPal ? lifeFrac : 1;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + now / 1100;
        const px = sz.x + Math.cos(a) * szR;
        const py = sz.y + Math.sin(a) * szR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = Math.max(0.3, lifeFrac);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = pCol;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (isZodiac && fxPal) {
        drawZodiacWheelRing(ctx, sz.x, sz.y, szR * 0.84, -now / 700, pCol, sCol, cCol);
        drawZodiacConstellation(ctx, sz.effectId, sz.x, sz.y, szR * 0.62, now / 850, Math.max(0.45, lifeFrac), now, {
          showBackdropDisc: true,
          showEmblem: false,
          lineScale: 0.85,
        });
        for (let o = 0; o < 4; o++) {
          const oa = now / 380 + (o * Math.PI) / 2;
          drawZodiacStar(
            ctx,
            sz.x + Math.cos(oa) * (szR * 0.92),
            sz.y + Math.sin(oa) * (szR * 0.92),
            4.6,
            oa,
            cCol,
            ink
          );
        }
      }
    } else if (sz.kind === 'sanctuary_dome' || sz.kind === 'aegis_beacon') {
      const isBeacon = sz.kind === 'aegis_beacon';
      const triggeredFlash = Boolean(sz.triggered);
      const pulse = triggeredFlash ? 1 : 0.8 + Math.sin(now / 120) * 0.2;
      const dPrim = fxPal ? fxPal.primary : isBeacon ? '#fde047' : '#7dd3fc';
      const dSec = fxPal ? fxPal.secondary : '#e0f2fe';
      const dCore = fxPal ? fxPal.core : '#ffffff';
      ctx.fillStyle = triggeredFlash
        ? `${dCore}44`
        : fxPal
        ? `${fxPal.primary}28`
        : isBeacon
        ? `rgba(34, 211, 238, ${0.18 * lifeFrac})`
        : `rgba(56, 189, 248, ${0.15 * lifeFrac})`;
      ctx.globalAlpha = fxPal ? Math.max(0.35, lifeFrac) : 1;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, szR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = Math.min(1, lifeFrac * pulse);
      ctx.strokeStyle = ink;
      ctx.lineWidth = triggeredFlash ? 8 : 6.5;
      ctx.stroke();
      ctx.strokeStyle = triggeredFlash ? dCore : dPrim;
      ctx.lineWidth = triggeredFlash ? 4.8 : 3.5;
      ctx.stroke();

      // Glowing outer celestial degree clock ticks
      const tickCount = isZodiac ? 24 : 12;
      const rotBase = now / 1400;
      ctx.beginPath();
      for (let t = 0; t < tickCount; t++) {
        const ta = rotBase + (t * Math.PI * 2) / tickCount;
        const innerT = szR - (t % 2 === 0 ? 11 : 6);
        ctx.moveTo(sz.x + Math.cos(ta) * innerT, sz.y + Math.sin(ta) * innerT);
        ctx.lineTo(sz.x + Math.cos(ta) * (szR - 1), sz.y + Math.sin(ta) * (szR - 1));
      }
      ctx.strokeStyle = triggeredFlash ? dCore : dSec;
      ctx.lineWidth = triggeredFlash ? 2.4 : 1.6;
      ctx.stroke();

      ctx.strokeStyle = dSec;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(DASH_10_8);
      ctx.lineDashOffset = -(now / 28);
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, Math.max(1, szR - 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      if (isZodiac && fxPal) {
        // Full oversized rotating Zodiac Constellation Star-Map across floor
        drawZodiacConstellation(
          ctx,
          sz.effectId,
          sz.x,
          sz.y,
          szR * 0.78,
          now / 1250,
          triggeredFlash ? 1 : Math.max(0.45, lifeFrac * 0.9),
          now,
          {
            showBackdropDisc: true,
            showEmblem: true,
            showOuterRing: true,
            lineScale: triggeredFlash ? 1.35 : 1.05,
          }
        );
        if (triggeredFlash) {
          ctx.strokeStyle = dCore;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(sz.x, sz.y, szR + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      const domeText = isBeacon ? 'SAFE WARD · STAND INSIDE' : 'SANCTUARY DOME · SAFE';
      ctx.strokeText(domeText, sz.x, sz.y - szR + 18);
      ctx.fillStyle = dCore;
      ctx.fillText(domeText, sz.x, sz.y - szR + 18);
    } else if (sz.kind === 'shadow_slash_trail') {
      const x1 = sz.x;
      const y1 = sz.y;
      const x2 = sz.x2 ?? sz.x;
      const y2 = sz.y2 ?? sz.y;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const segLen = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);
      const nx = -dy / segLen;
      const ny = dx / segLen;

      // Bold-inked slashing corridor ribbon
      ctx.lineCap = 'round';
      ctx.strokeStyle = fxPal ? `${fxPal.primary}44` : `rgba(168, 85, 247, ${0.28 * lifeFrac})`;
      ctx.lineWidth = szR * 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(10, szR * 0.56);
      ctx.stroke();
      ctx.strokeStyle = fxPal ? fxPal.primary : `rgba(244, 63, 94, ${0.86 * lifeFrac})`;
      ctx.lineWidth = Math.max(6, szR * 0.42);
      ctx.stroke();

      if (isZodiac && fxPal) {
        // Giant glowing constellation chord connecting blink start-to-end
        ctx.strokeStyle = fxPal.core;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        drawZodiacConstellation(ctx, sz.effectId, (x1 + x2) * 0.5, (y1 + y2) * 0.5, 28, ang, lifeFrac * 0.9, now, {
          showBackdropDisc: true,
          lineScale: 0.85,
        });
      }

      const slashCount = Math.max(5, Math.min(10, Math.round(segLen / 34)));
      const tickStep = Math.floor(now / 55);
      for (let s = 0; s < slashCount; s++) {
        const t = (s + 0.5) / slashCount;
        const sx = x1 + dx * t;
        const sy = y1 + dy * t;
        const jitter = Math.sin(tickStep * 2.3 + s * 1.9) * (szR * 0.35);
        const cxS = sx + nx * jitter;
        const cyS = sy + ny * jitter;
        const slashAng = ang + (s % 2 === 0 ? 0.85 : -0.85) + Math.sin(tickStep + s) * 0.25;
        const halfLen = szR * 0.78;
        ctx.globalAlpha = Math.max(0.25, lifeFrac * (0.68 + ((tickStep + s) % 3) * 0.14));
        ctx.beginPath();
        ctx.moveTo(cxS - Math.cos(slashAng) * halfLen, cyS - Math.sin(slashAng) * halfLen);
        ctx.lineTo(cxS + Math.cos(slashAng) * halfLen, cyS + Math.sin(slashAng) * halfLen);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5.2;
        ctx.stroke();
        ctx.strokeStyle = fxPal ? fxPal.core : s % 2 === 0 ? '#fdf4ff' : '#fda4af';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        if (isZodiac && fxPal) {
          drawZodiacStar(ctx, cxS, cyS, 5.2, slashAng, fxPal.core, ink);
        }
      }
      ctx.globalAlpha = 1;
    } else if (sz.kind === 'tank_vacuum') {
      const compressFrac = Math.max(0.05, Math.min(1, lifeFrac));
      const innerR = Math.max(8, szR * compressFrac);
      const primary = fxPal ? fxPal.primary : '#38bdf8';
      const secondary = fxPal ? fxPal.secondary : '#7dd3fc';
      const core = fxPal ? fxPal.core : '#e0f2fe';

      ctx.fillStyle = fxPal ? `${fxPal.primary}1e` : 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, szR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.setLineDash(DASH_12_8);
      ctx.lineDashOffset = -(now / 22);
      ctx.stroke();
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = core;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      const baseAngle = now / 240;
      if (isZodiac && fxPal) {
        // 4 glowing constellation spiral arms pulling inward
        for (let arm = 0; arm < 4; arm++) {
          const armA = baseAngle + (arm * Math.PI) / 2;
          ctx.beginPath();
          for (let step = 0; step <= 6; step++) {
            const frac = step / 6;
            const rad = 12 + (szR * 0.9 - 12) * (1 - frac);
            const a = armA + frac * 1.45;
            const px = sz.x + Math.cos(a) * rad;
            const py = sz.y + Math.sin(a) * rad;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = ink;
          ctx.lineWidth = 4.2;
          ctx.stroke();
          ctx.strokeStyle = secondary;
          ctx.lineWidth = 2;
          ctx.stroke();

          const nodeSteps = highLoad ? [0.22] : [0.18, 0.55];
          for (let ni = 0; ni < nodeSteps.length; ni++) {
            const nodeF = nodeSteps[ni];
            const rad = 12 + (szR * 0.9 - 12) * (1 - nodeF);
            const a = armA + nodeF * 1.45;
            drawZodiacStar(ctx, sz.x + Math.cos(a) * rad, sz.y + Math.sin(a) * rad, 4, a, core, ink);
          }
        }
        drawZodiacConstellation(ctx, sz.effectId, sz.x, sz.y, Math.max(24, szR * 0.45), -baseAngle, 0.9, now, {
          showBackdropDisc: !extremeLoad,
          lineScale: 0.85,
        });
      } else {
        ctx.strokeStyle = primary;
        ctx.lineWidth = 2;
        for (let s = 0; s < 6; s++) {
          const a = baseAngle + (s * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(sz.x + Math.cos(a) * innerR, sz.y + Math.sin(a) * innerR);
          ctx.lineTo(sz.x + Math.cos(a) * 14, sz.y + Math.sin(a) * 14);
          ctx.stroke();
        }
      }

      ctx.fillStyle = primary;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, 12 + (1 - compressFrac) * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.strokeText('VACUUM PULL!', sz.x, sz.y - 24);
      ctx.fillStyle = core;
      ctx.fillText('VACUUM PULL!', sz.x, sz.y - 24);
    } else {
      // arrow_rain (Tempest Arrow Rain)
      const pCol = fxPal ? fxPal.primary : '#34d399';
      const sCol = fxPal ? fxPal.secondary : '#a7f3d0';
      const cCol = fxPal ? fxPal.core : '#ffffff';
      ctx.fillStyle = fxPal ? `${fxPal.primary}26` : `rgba(52, 211, 153, ${0.15 * lifeFrac})`;
      ctx.globalAlpha = fxPal ? lifeFrac : 1;
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, szR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = Math.max(0.28, lifeFrac);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.6;
      ctx.setLineDash(DASH_8_6);
      ctx.lineDashOffset = now / 25;
      ctx.stroke();
      ctx.strokeStyle = pCol;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      if (isZodiac && fxPal) {
        // Elevated celestial sky-rift above the target zone displaying the Zodiac constellation
        const riftY = sz.y - Math.min(125, Math.max(85, szR * 0.92));
        ctx.save();
        ctx.translate(sz.x, riftY);
        ctx.scale(1, 0.56);
        ctx.fillStyle = `${pCol}30`;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, szR * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        drawZodiacConstellation(ctx, sz.effectId, 0, 0, szR * 0.68, now / 1000, Math.max(0.45, lifeFrac), now, {
          showBackdropDisc: false,
          showOuterRing: true,
        });
        ctx.restore();

        // Raining diagonal comet-feathered star arrows down into miniature impact star-rings
        const rainCount = extremeLoad ? 4 : highLoad ? 5 : 7;
        for (let rIdx = 0; rIdx < rainCount; rIdx++) {
          const dropFrac = ((now / 420 + rIdx / rainCount) % 1);
          const ang = (rIdx / rainCount) * Math.PI * 2 + 0.4;
          const rad = ((rIdx * 37 + 18) % 72) * (szR / 100);
          const gx = sz.x + Math.cos(ang) * rad;
          const gy = sz.y + Math.sin(ang) * rad * 0.72;
          const ax = gx + (1 - dropFrac) * 26;
          const ay = gy - (1 - dropFrac) * 92;

          ctx.globalAlpha = Math.max(0.25, lifeFrac * (1 - dropFrac * 0.25));
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - 7, ay + 24);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 4.2;
          ctx.stroke();
          ctx.strokeStyle = sCol;
          ctx.lineWidth = 2;
          ctx.stroke();
          drawZodiacStar(ctx, ax - 7, ay + 24, 3.8, -0.3, cCol, ink);

          if (dropFrac > 0.74) {
            const impFrac = (dropFrac - 0.74) / 0.26;
            ctx.globalAlpha = (1 - impFrac) * lifeFrac;
            ctx.strokeStyle = cCol;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(gx, gy, 5 + impFrac * 14, 2.5 + impFrac * 7, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else {
        // Bold inked falling arrow streaks
        for (let rIdx = 0; rIdx < 7; rIdx++) {
          const ang = (rIdx / 7) * Math.PI * 2 + Math.floor(now / 120);
          const rad = ((rIdx * 37) % 75) * (szR / 100);
          const ax = sz.x + Math.cos(ang) * rad;
          const ay = sz.y + Math.sin(ang) * rad - ((now / 3 + rIdx * 23) % 36);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - 3, ay + 16);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = sCol;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // Cosmic Galaxy Spiral Overlay on circular zones (Zodiac zones draw dedicated constellation maps above)
    if (isGalaxy && fxPal && sz.kind !== 'shadow_slash_trail') {
      ctx.globalAlpha = Math.max(0.25, lifeFrac * 0.85);
      drawGalaxySpiral(ctx, sz.x, sz.y, Math.max(20, szR * 0.85), now / 650, fxPal.primary, fxPal.secondary, fxPal.core);
    }
    ctx.restore();
  }

  // Online Campaign: Walkable Stone Dungeon Hallways + Next Floor Portal
  if (rt.isOnlineCampaign) {
    if (rt.gates.length > 0) {
      const aliveTotal = Math.max(1, rt.players.filter((pl) => pl.state === 'alive').length);
      const stoneFloor =
        realm === 'eclipse'
          ? '#100d24'
          : realm === 'oni'
          ? '#1b0705'
          : realm === 'void'
          ? '#140624'
          : '#0a1422';
      const stoneWall =
        realm === 'eclipse'
          ? '#1f1a3d'
          : realm === 'oni'
          ? '#320d09'
          : realm === 'void'
          ? '#260b44'
          : '#16283f';

      rt.gates.forEach((g) => {
        const gcx = g.x + g.width / 2;
        const gcy = g.y + g.height / 2;
        const pulse = 0.72 + Math.sin(now / 180) * 0.25;
        const hb = getGateHallwayBounds(g, rt.arenaWidth, rt.arenaHeight);

        ctx.save();
        if (hb && !g.isNextFloorPortal) {
          const isHoriz = g.dir === 'left' || g.dir === 'right';
          const outSign = g.dir === 'top' || g.dir === 'left' ? -1 : 1;

          // 1. Corridor stone floor slab extending outward from the room wall
          ctx.fillStyle = stoneFloor;
          ctx.fillRect(hb.corridorX, hb.corridorY, hb.corridorW, hb.corridorH);

          // Flagstone seam lines inside hallway
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          if (isHoriz) {
            for (let sx = hb.corridorX + 26; sx < hb.corridorX + hb.corridorW; sx += 28) {
              ctx.moveTo(sx, hb.corridorY + 6);
              ctx.lineTo(sx, hb.corridorY + hb.corridorH - 6);
            }
            ctx.moveTo(hb.corridorX, hb.corridorY + hb.corridorH * 0.5);
            ctx.lineTo(hb.corridorX + hb.corridorW, hb.corridorY + hb.corridorH * 0.5);
          } else {
            for (let sy = hb.corridorY + 26; sy < hb.corridorY + hb.corridorH; sy += 28) {
              ctx.moveTo(hb.corridorX + 6, sy);
              ctx.lineTo(hb.corridorX + hb.corridorW - 6, sy);
            }
            ctx.moveTo(hb.corridorX + hb.corridorW * 0.5, hb.corridorY);
            ctx.lineTo(hb.corridorX + hb.corridorW * 0.5, hb.corridorY + hb.corridorH);
          }
          ctx.stroke();

          // 2. Masonry hallway side & far back walls (entrance mouth stays open!)
          const wallThick = 8;
          ctx.fillStyle = stoneWall;
          ctx.strokeStyle = g.accent;
          ctx.lineWidth = g.playersInside.length > 0 ? 2.6 : 1.8;

          if (g.dir === 'top') {
            ctx.fillRect(hb.corridorX, hb.corridorY, wallThick, hb.corridorH);
            ctx.fillRect(hb.corridorX + hb.corridorW - wallThick, hb.corridorY, wallThick, hb.corridorH);
            ctx.fillRect(hb.corridorX, hb.corridorY, hb.corridorW, wallThick);
            ctx.beginPath();
            ctx.moveTo(hb.corridorX + wallThick, hb.corridorY + hb.corridorH);
            ctx.lineTo(hb.corridorX + wallThick, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY + hb.corridorH);
            ctx.stroke();
          } else if (g.dir === 'bottom') {
            ctx.fillRect(hb.corridorX, hb.corridorY, wallThick, hb.corridorH);
            ctx.fillRect(hb.corridorX + hb.corridorW - wallThick, hb.corridorY, wallThick, hb.corridorH);
            ctx.fillRect(hb.corridorX, hb.corridorY + hb.corridorH - wallThick, hb.corridorW, wallThick);
            ctx.beginPath();
            ctx.moveTo(hb.corridorX + wallThick, hb.corridorY);
            ctx.lineTo(hb.corridorX + wallThick, hb.corridorY + hb.corridorH - wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY + hb.corridorH - wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY);
            ctx.stroke();
          } else if (g.dir === 'left') {
            ctx.fillRect(hb.corridorX, hb.corridorY, hb.corridorW, wallThick);
            ctx.fillRect(hb.corridorX, hb.corridorY + hb.corridorH - wallThick, hb.corridorW, wallThick);
            ctx.fillRect(hb.corridorX, hb.corridorY, wallThick, hb.corridorH);
            ctx.beginPath();
            ctx.moveTo(hb.corridorX + hb.corridorW, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + wallThick, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + wallThick, hb.corridorY + hb.corridorH - wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW, hb.corridorY + hb.corridorH - wallThick);
            ctx.stroke();
          } else {
            ctx.fillRect(hb.corridorX, hb.corridorY, hb.corridorW, wallThick);
            ctx.fillRect(hb.corridorX, hb.corridorY + hb.corridorH - wallThick, hb.corridorW, wallThick);
            ctx.fillRect(hb.corridorX + hb.corridorW - wallThick, hb.corridorY, wallThick, hb.corridorH);
            ctx.beginPath();
            ctx.moveTo(hb.corridorX, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY + wallThick);
            ctx.lineTo(hb.corridorX + hb.corridorW - wallThick, hb.corridorY + hb.corridorH - wallThick);
            ctx.lineTo(hb.corridorX, hb.corridorY + hb.corridorH - wallThick);
            ctx.stroke();
          }

          // 3. Stone archway pillars & flickering hallway torches
          const torchGlow = 0.55 + Math.sin(now / 95 + g.x + g.y) * 0.25;
          const pillars = isHoriz
            ? [
                { px: g.dir === 'left' ? 4 : rt.arenaWidth - 10, py: g.y - 4 },
                { px: g.dir === 'left' ? 4 : rt.arenaWidth - 10, py: g.y + g.height - 6 },
              ]
            : [
                { px: g.x - 4, py: g.dir === 'top' ? 4 : rt.arenaHeight - 10 },
                { px: g.x + g.width - 6, py: g.dir === 'top' ? 4 : rt.arenaHeight - 10 },
              ];
          pillars.forEach(({ px, py }) => {
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 2;
            ctx.fillRect(px, py, 10, 10);
            ctx.strokeRect(px, py, 10, 10);
            ctx.fillStyle = `rgba(251, 191, 36, ${torchGlow})`;
            ctx.beginPath();
            ctx.arc(px + 5, py + 5, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(px + 5, py + 5, 3.2, 0, Math.PI * 2);
            ctx.fill();
          });

          // 4. Directional floor chevron runes guiding movement through the corridor
          ctx.strokeStyle = g.accent;
          ctx.lineWidth = 2;
          for (let c = 0; c < 3; c++) {
            const animShift = ((now / 18 + c * 34) % 96) / 96;
            ctx.globalAlpha = (1 - animShift) * 0.65;
            const offset = 24 + c * 32;
            ctx.beginPath();
            if (isHoriz) {
              const cx = (g.dir === 'left' ? 0 : rt.arenaWidth) + outSign * offset;
              ctx.moveTo(cx - outSign * 8, gcy - 13);
              ctx.lineTo(cx + outSign * 6, gcy);
              ctx.lineTo(cx - outSign * 8, gcy + 13);
            } else {
              const cy = (g.dir === 'top' ? 0 : rt.arenaHeight) + outSign * offset;
              ctx.moveTo(gcx - 13, cy - outSign * 8);
              ctx.lineTo(gcx, cy + outSign * 6);
              ctx.lineTo(gcx + 13, cy - outSign * 8);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;

          // 5. Far Corridor Threshold Portal or Descending Stairs
          const thPad = wallThick + 2;
          const thx = hb.thresholdX + (g.dir === 'left' ? wallThick : isHoriz ? 0 : thPad);
          const thy = hb.thresholdY + (g.dir === 'top' ? wallThick : isHoriz ? thPad : 0);
          const thw = Math.max(18, hb.thresholdW - (isHoriz ? wallThick : thPad * 2));
          const thh = Math.max(18, hb.thresholdH - (isHoriz ? thPad * 2 : wallThick));

          ctx.fillStyle = `${g.accent}3a`;
          ctx.strokeStyle = g.accent;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.roundRect(thx, thy, thw, thh, 6);
          ctx.fill();
          ctx.stroke();

          ctx.globalAlpha = 0.9;
          if (g.isStairsDown) {
            // Descending stone stair steps into purple underworld fog
            for (let s = 0; s < 5; s++) {
              const stepY = thy + 6 + s * ((thh - 12) / 5);
              const inset = 6 + s * 6;
              ctx.fillStyle = s % 2 === 0 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(126, 34, 206, 0.65)';
              ctx.fillRect(thx + inset, stepY, Math.max(16, thw - inset * 2), 5);
            }
          } else {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.setLineDash(DASH_7_6);
            ctx.lineDashOffset = -(now / 30);
            ctx.strokeRect(thx + 4, thy + 4, thw - 8, thh - 8);
            ctx.setLineDash(DASH_EMPTY);
          }

          // Hold lock-in progress bar across corridor threshold
          if (g.holdProgress > 0) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#34d399';
            if (isHoriz) {
              ctx.fillRect(thx + 3, thy + 3, 6, (thh - 6) * g.holdProgress);
            } else {
              ctx.fillRect(thx + 3, thy + thh - 8, (thw - 6) * g.holdProgress, 5);
            }
          }
        } else {
          // Next-Floor Swirling Portal Pad
          ctx.fillStyle = `${g.accent}28`;
          ctx.strokeStyle = g.accent;
          ctx.lineWidth = g.playersInside.length > 0 ? 3.8 : 3.2;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.roundRect(g.x, g.y, g.width, g.height, 999);
          ctx.fill();
          ctx.stroke();

          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.setLineDash(DASH_6_6);
          ctx.lineDashOffset = -(now / 35);
          ctx.beginPath();
          ctx.roundRect(g.x + 8, g.y + 8, g.width - 16, g.height - 16, 999);
          ctx.stroke();
          ctx.setLineDash(DASH_EMPTY);

          if (g.holdProgress > 0) {
            ctx.fillStyle = '#34d399';
            ctx.fillRect(g.x + 12, g.y + g.height - 10, (g.width - 24) * g.holdProgress, 4);
          }
        }

        // Destination Label & Party Readiness Count (clearly visible at archway mouth)
        const isVert = g.dir === 'left' || g.dir === 'right';
        let tx = g.isNextFloorPortal
          ? gcx
          : g.dir === 'left'
          ? 90
          : g.dir === 'right'
          ? rt.arenaWidth - 90
          : gcx;
        const isBossDoor = g.roomType === 'boss' && !g.isNextFloorPortal;
        const tagSuffix = g.isStairsDown
          ? ' [STAIRS]'
          : g.clearedTarget
          ? ' [✓]'
          : g.visitedTarget
          ? ' [•]'
          : '';
        const titleTxt = `${g.label}${tagSuffix}`;

        if (isBossDoor) {
          const gateSig = `${titleTxt}|${g.subLabel}|${g.bossVariantLabel || ''}|${(g.suggestedRoles || []).join(',')}`;
          let cachedGate = gateMeasureCache.get(g);
          if (!cachedGate || cachedGate.sig !== gateSig) {
            const resolvedRoles: { label: string; color: string }[] = [];
            if (g.suggestedRoles && g.suggestedRoles.length > 0) {
              g.suggestedRoles.forEach((wid) => {
                const st = BOSS_GATE_ROLE_STYLE[wid];
                if (st) resolvedRoles.push(st);
              });
            } else if (g.subLabel.includes('·')) {
              const rawRoles = g.subLabel.split('·')[1] || '';
              rawRoles.split('+').forEach((part) => {
                const p = part.trim().toLowerCase();
                if (p.includes('tank')) resolvedRoles.push(BOSS_GATE_ROLE_STYLE.tank_shield);
                else if (p.includes('staff')) resolvedRoles.push(BOSS_GATE_ROLE_STYLE.holy_staff);
                else if (p.includes('bow')) resolvedRoles.push(BOSS_GATE_ROLE_STYLE.ranger_bow);
                else if (p.includes('assassin')) resolvedRoles.push(BOSS_GATE_ROLE_STYLE.assassin_blades);
                else if (p.includes('sword')) resolvedRoles.push(BOSS_GATE_ROLE_STYLE.warrior_greatsword);
              });
            }
            const variantPart = g.bossVariantLabel
              ? g.bossVariantLabel
              : g.subLabel.includes('·')
              ? g.subLabel.split('·')[0].trim()
              : g.subLabel;

            ctx.font = 'bold 11.5px "Press Start 2P", monospace';
            const titleW = ctx.measureText(titleTxt).width;
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            const chipWidths = resolvedRoles.map((r) => ctx.measureText(r.label).width + 14);
            const rolesRowW =
              chipWidths.length > 0
                ? chipWidths.reduce((a, b) => a + b, 0) + 6 * (chipWidths.length - 1)
                : 0;
            cachedGate = {
              sig: gateSig,
              titleW,
              resolvedRoles,
              chipWidths,
              rolesRowW,
              variantPart,
              varLine: '',
              varW: 0,
            };
            gateMeasureCache.set(g, cachedGate);
          }

          const { resolvedRoles, chipWidths, rolesRowW, titleW, variantPart } = cachedGate;
          const variantLine = `${variantPart} (${g.playersInside.length}/${aliveTotal})`;
          if (cachedGate.varLine !== variantLine) {
            ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
            cachedGate.varW = ctx.measureText(variantLine).width;
            cachedGate.varLine = variantLine;
          }
          const varW = cachedGate.varW;
          const chipGap = 6;
          const maxBlockW = Math.max(titleW, varW, rolesRowW);
          const halfW = maxBlockW / 2 + 12;

          if (g.dir === 'left') {
            tx = Math.max(halfW, 96);
          } else if (g.dir === 'right') {
            tx = Math.min(rt.arenaWidth - halfW, rt.arenaWidth - 96);
          } else {
            tx = Math.max(halfW, Math.min(rt.arenaWidth - halfW, tx));
          }

          const hasRolesRow = resolvedRoles.length > 0;
          const ty =
            g.dir === 'top'
              ? 24
              : g.dir === 'bottom'
              ? rt.arenaHeight - (hasRolesRow ? 54 : 36)
              : gcy - (hasRolesRow ? 18 : 8);

          ctx.textAlign = 'center';
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 4.5;

          // Line 1: BOSS SANCTUM (larger & crisp)
          ctx.font = 'bold 11.5px "Press Start 2P", monospace';
          ctx.strokeText(titleTxt, tx, ty);
          ctx.fillStyle = '#fb7185';
          ctx.fillText(titleTxt, tx, ty);

          // Line 2: Variant name + readiness count
          ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
          ctx.lineWidth = 3.8;
          ctx.strokeText(variantLine, tx, ty + 16);
          ctx.fillStyle = g.playersInside.length > 0 ? '#fde047' : '#f1f5f9';
          ctx.fillText(variantLine, tx, ty + 16);

          // Line 3: Color-coded suggested roles
          if (hasRolesRow) {
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            let curX = tx - rolesRowW / 2;
            const chipY = ty + 21;
            const chipH = 18;
            for (let ri = 0; ri < resolvedRoles.length; ri++) {
              const role = resolvedRoles[ri];
              const cw = chipWidths[ri];
              ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
              ctx.strokeStyle = role.color;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(curX, chipY, cw, chipH, 4);
              ctx.fill();
              ctx.stroke();

              ctx.textAlign = 'center';
              ctx.strokeStyle = '#020617';
              ctx.lineWidth = 3;
              ctx.strokeText(role.label, curX + cw / 2, chipY + 13);
              ctx.fillStyle = role.color;
              ctx.fillText(role.label, curX + cw / 2, chipY + 13);

              curX += cw + chipGap;
            }
          }
        } else {
          const ty = g.isNextFloorPortal
            ? g.y - 14
            : g.dir === 'top'
            ? 34
            : g.dir === 'bottom'
            ? rt.arenaHeight - 28
            : gcy - 4;

          ctx.textAlign = 'center';
          ctx.globalAlpha = 1;
          ctx.font = 'bold 10px "Press Start 2P", monospace';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 4;
          ctx.strokeText(titleTxt, tx, ty);
          ctx.fillStyle = g.accent;
          ctx.fillText(titleTxt, tx, ty);

          ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
          const subLine = `${g.subLabel} (${g.playersInside.length}/${aliveTotal})`;
          ctx.strokeText(subLine, tx, ty + (isVert ? 14 : 13));
          ctx.fillStyle = g.playersInside.length > 0 ? '#fde047' : '#cbd5e1';
          ctx.fillText(subLine, tx, ty + (isVert ? 14 : 13));
        }
        ctx.restore();
      });
    }

    // 2. Interactive Merchant NPC (Gilded Broker Vex — Cel-Shaded Anime Mystic Merchant)
    if (rt.shopNpc) {
      const npc = rt.shopNpc;
      const pulse = 0.75 + Math.sin(now / 210) * 0.25;
      const nearby = rt.players.some(
        (pl) =>
          pl.state === 'alive' &&
          Math.hypot(pl.x + pl.size / 2 - npc.x, pl.y + pl.size / 2 - npc.y) <= npc.radius + 32
      );

      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      // Velvet merchant rug with cel-shaded trim
      ctx.fillStyle = 'rgba(120, 53, 15, 0.42)';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(npc.x - 95, npc.y - 44, 190, 94, 10);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = nearby ? '#fde047' : '#fbbf24';
      ctx.lineWidth = nearby ? 2.6 : 1.8;
      ctx.stroke();

      ctx.fillStyle = `rgba(251, 191, 36, ${0.12 * pulse})`;
      ctx.beginPath();
      ctx.arc(npc.x, npc.y, npc.radius + 14, 0, Math.PI * 2);
      ctx.fill();

      // Interaction radius dashed ring
      ctx.strokeStyle = nearby ? 'rgba(253, 224, 71, 0.75)' : 'rgba(251, 191, 36, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_8_6);
      ctx.lineDashOffset = -(now / 35);
      ctx.beginPath();
      ctx.arc(npc.x, npc.y, npc.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // 2.5D Stall counter with inked timber planks & gold bevel
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(npc.x - 56, npc.y + 12, 112, 23, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(npc.x - 52, npc.y + 14, 104, 6);

      // Anime Mystic Merchant (Vex) — violet cloak + wide brimmed wizard-merchant hat + glowing golden eyes
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(npc.x - 16, npc.y + 12);
      ctx.lineTo(npc.x - 12, npc.y - 6);
      ctx.lineTo(npc.x + 12, npc.y - 6);
      ctx.lineTo(npc.x + 16, npc.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shadowed face + glowing anime merchant eyes
      ctx.fillStyle = '#0f0c29';
      ctx.beginPath();
      ctx.arc(npc.x, npc.y - 12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(npc.x - 6, npc.y - 14);
      ctx.lineTo(npc.x - 2, npc.y - 12.5);
      ctx.lineTo(npc.x - 5.5, npc.y - 11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(npc.x + 6, npc.y - 14);
      ctx.lineTo(npc.x + 2, npc.y - 12.5);
      ctx.lineTo(npc.x + 5.5, npc.y - 11);
      ctx.closePath();
      ctx.fill();

      // Pointed wide-brimmed merchant hat with gold band
      ctx.fillStyle = '#4338ca';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y - 18, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(npc.x - 12, npc.y - 19);
      ctx.quadraticCurveTo(npc.x - 4, npc.y - 36, npc.x + 8, npc.y - 34);
      ctx.lineTo(npc.x + 12, npc.y - 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(npc.x - 11, npc.y - 22, 22, 3);

      // Inked counter wares: Ruby Potion, Arcane Crystal, Blade Tag
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(npc.x - 32, npc.y + 23, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(npc.x, npc.y + 17);
      ctx.lineTo(npc.x + 5, npc.y + 23);
      ctx.lineTo(npc.x, npc.y + 29);
      ctx.lineTo(npc.x - 5, npc.y + 23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(npc.x + 29, npc.y + 18, 6, 10);
      ctx.strokeRect(npc.x + 29, npc.y + 18, 6, 10);

      // Nameplate & Interactive Prompt
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.strokeText(npc.name.toUpperCase(), npc.x, npc.y - 54);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(npc.name.toUpperCase(), npc.x, npc.y - 54);

      const promptTxt = nearby ? '[E] TALK TO MERCHANT (OPEN SHOP)' : 'WALK NEAR VEX & PRESS [E]';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.strokeText(promptTxt, npc.x, npc.y + 64);
      ctx.fillStyle = nearby ? '#6ee7b7' : '#e2e8f0';
      ctx.fillText(promptTxt, npc.x, npc.y + 64);
      ctx.restore();
    }

    // 3. Treasure Chests (2.5D bold-ink cel-shaded chests with spring-hinged lids)
    for (let ci = 0; ci < rt.chests.length; ci++) {
      const ch = rt.chests[ci];
      if (ch.x + 110 < vMinX || ch.x - 110 > vMaxX || ch.y + 110 < vMinY || ch.y - 110 > vMaxY) continue;
      ctx.save();
      const s = ch.size;
      const rarity: ChestRarity = ch.rarity || 'small';
      const style = CHEST_STYLE_BY_RARITY[rarity];
      const openPhase = ch.opened ? ch.openAnim : 0;
      const isTremble = ch.opened && openPhase < 0.4;
      const isBurstOpen = ch.opened && openPhase >= 0.4;
      const shakeX = isTremble ? Math.sin(openPhase * 110) * (1.8 + openPhase * 6) : 0;
      const shakeY = isTremble ? Math.cos(openPhase * 85) * 1.4 : 0;
      const cx = ch.x + shakeX;
      const cy = ch.y + shakeY;

      let unclaimedForViewer = 0;
      let anyUnclaimed = false;
      const entries = ch.entries;
      if (entries) {
        for (let ei = 0; ei < entries.length; ei++) {
          const entry = entries[ei];
          if (!entry.claimed) {
            anyUnclaimed = true;
            if (viewerPlayerId === undefined || entry.ownerId === viewerPlayerId) {
              unclaimedForViewer++;
            }
          }
        }
      }

      if (!ch.opened) {
        ctx.fillStyle = style.glow;
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.86 + Math.sin(now / 150) * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (isTremble) {
        const tGlow = openPhase / 0.4;
        ctx.fillStyle = style.glow;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, s * (0.95 + tGlow * 0.45), 0, Math.PI * 2);
        ctx.fill();
      } else if (isBurstOpen) {
        const beamFade = Math.max(0, 1 - (openPhase - 0.4) / 0.6);
        if (beamFade > 0.02) {
          ctx.globalAlpha = beamFade * 0.72;
          ctx.fillStyle = style.glow;
          ctx.beginPath();
          ctx.moveTo(cx - s * 0.36, cy - 4);
          ctx.lineTo(cx - s * 0.88, cy - 72);
          ctx.lineTo(cx + s * 0.88, cy - 72);
          ctx.lineTo(cx + s * 0.36, cy - 4);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = beamFade * 0.4;
          ctx.beginPath();
          ctx.moveTo(cx - s * 0.24, cy - 4);
          ctx.lineTo(cx - s * 0.56, cy - 44);
          ctx.lineTo(cx + s * 0.56, cy - 44);
          ctx.lineTo(cx + s * 0.24, cy - 4);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (anyUnclaimed) {
          ctx.strokeStyle = style.border;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.55 + Math.sin(now / 160) * 0.25;
          ctx.beginPath();
          ctx.arc(cx, cy + 2, s * 0.9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx, ch.y + s * 0.4, s * 0.58, s * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chest lower body (ink outer stroke + rarity trim)
      const bodyTop = cy - s * 0.12;
      const bodyH = s * 0.46;
      ctx.fillStyle = ch.opened ? style.bodyOpen : style.body;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - s / 2, bodyTop, s, bodyH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Open dark cavity glow when lid springs back
      if (isBurstOpen) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(cx - s / 2 + 3, bodyTop - 3, s - 6, 7);
        ctx.fillStyle = style.band;
        ctx.globalAlpha = Math.max(0.25, 0.9 - (openPhase - 0.4));
        ctx.fillRect(cx - s / 2 + 5, bodyTop - 2, s - 10, 4);
        ctx.globalAlpha = 1;
      }

      // Chest lid (hinges upward when openPhase >= 0.4)
      const lidOpenProgress = isBurstOpen ? Math.min(1, (openPhase - 0.4) / 0.38) : 0;
      const lidLift = lidOpenProgress * 12;
      const lidSquash = 1 - lidOpenProgress * 0.42;
      ctx.save();
      ctx.translate(cx, bodyTop);
      ctx.scale(1, lidSquash);
      ctx.fillStyle = isBurstOpen ? style.lidOpen : style.lid;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s * 0.34 - lidLift, s, s * 0.36, [6, 6, 2, 2]);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Lid rarity metal bands + upper rim gleam
      ctx.fillStyle = style.band;
      ctx.fillRect(-s / 2 + 5, -s * 0.34 - lidLift, 4, s * 0.36);
      ctx.fillRect(s / 2 - 9, -s * 0.34 - lidLift, 4, s * 0.36);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-s / 2 + 4, -s * 0.32 - lidLift, s - 8, 2.5);
      ctx.restore();

      // Seam light flash right before lid pops
      if (isTremble) {
        ctx.fillStyle = style.text;
        ctx.fillRect(cx - s / 2 + 2, bodyTop - 2, s - 4, 4);
      }

      // Inked metal clasp
      if (!isBurstOpen) {
        ctx.fillStyle = style.band;
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.6;
        ctx.fillRect(cx - s / 2, bodyTop - 2, s, 4);
        ctx.fillRect(cx - 4.5, bodyTop - 5, 9, 10);
        ctx.strokeRect(cx - 4.5, bodyTop - 5, 9, 10);
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      if (!ch.opened) {
        const tag = rt.isTutorial ? 'CHEST · WALK NEAR & PRESS [E]' : `${style.label} · [E] OPEN`;
        ctx.strokeText(tag, cx, cy - s / 2 - 12);
        ctx.fillStyle = style.text;
        ctx.fillText(tag, cx, cy - s / 2 - 12);
        if (rt.isTutorial && rt.tutorialStep === 5) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.6;
          ctx.setLineDash(DASH_7_5);
          ctx.beginPath();
          ctx.arc(cx, cy, s * 1.18 + Math.sin(now / 150) * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash(DASH_EMPTY);
        }
      } else if (unclaimedForViewer > 0 || anyUnclaimed) {
        const lootTag =
          unclaimedForViewer > 0
            ? `[E] LOOT (${unclaimedForViewer})`
            : `[E] INSPECT CHEST`;
        ctx.strokeText(lootTag, cx, cy - s / 2 - 14);
        ctx.fillStyle = style.text;
        ctx.fillText(lootTag, cx, cy - s / 2 - 14);
      }
      ctx.restore();
    }

    // 4. Ground Exclusive Role Weapon Drops (cel-shaded inked weapon medallions)
    for (let wi = 0; wi < rt.weaponDrops.length; wi++) {
      const wd = rt.weaponDrops[wi];
      const hasPop = Boolean(wd.popTimer && wd.popTimer > 0 && wd.popDuration && wd.popDuration > 0);
      const popT = hasPop ? 1 - Math.max(0, Math.min(1, (wd.popTimer || 0) / (wd.popDuration || 1))) : 1;
      const baseX = hasPop && wd.popFromX !== undefined ? wd.popFromX + (wd.x - wd.popFromX) * popT : wd.x;
      const baseY = hasPop && wd.popFromY !== undefined ? wd.popFromY + (wd.y - wd.popFromY) * popT : wd.y;
      if (baseX + 96 < vMinX || baseX - 96 > vMaxX || baseY + 96 < vMinY || baseY - 96 > vMaxY) continue;

      const wDef = WEAPONS_CATALOG.find((w) => w.id === wd.weaponId);
      const col = wDef?.accent || '#38bdf8';
      const arcLift = hasPop ? Math.sin(popT * Math.PI) * (wd.popArcHeight || 48) : 0;
      const bobY = hasPop ? 0 : Math.sin(wd.bob) * 4;
      const wx = baseX;
      const wy = baseY - arcLift + bobY;
      const popScale = hasPop ? 0.72 + Math.sin(popT * Math.PI) * 0.34 + popT * 0.28 : 1;

      ctx.save();
      if (hasPop) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 10, 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(wx, wy);
      ctx.scale(popScale, popScale);

      ctx.fillStyle = `${col}2e`;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Crisp crossed sword emblem
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 6);
      ctx.lineTo(6, -6);
      ctx.moveTo(6, 6);
      ctx.lineTo(-6, -6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const title = wDef?.name.toUpperCase() || 'WEAPON';
      ctx.strokeText(title, wx, wy - 22);
      ctx.fillStyle = col;
      ctx.fillText(title, wx, wy - 22);

      if (!hasPop) {
        let nearArmed = false;
        for (let pi = 0; pi < rt.players.length; pi++) {
          const pl = rt.players[pi];
          if (pl.state === 'alive' && pl.weapon !== 'none') {
            const dxW = pl.x + pl.size / 2 - wd.x;
            const dyW = pl.y + pl.size / 2 - wd.y;
            if (dxW * dxW + dyW * dyW <= 3136) {
              nearArmed = true;
              break;
            }
          }
        }
        const hint = nearArmed ? '[E] SWAP WEAPON' : 'WALK TO EQUIP';
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.strokeText(hint, wx, wy + 26);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(hint, wx, wy + 26);
      }
      ctx.restore();
    }

    // 5. Weapon-Specific Skill Scrolls (bold ink cel-shaded parchment)
    for (let si = 0; si < rt.scrollDrops.length; si++) {
      const sd = rt.scrollDrops[si];
      const hasPop = Boolean(sd.popTimer && sd.popTimer > 0 && sd.popDuration && sd.popDuration > 0);
      const popT = hasPop ? 1 - Math.max(0, Math.min(1, (sd.popTimer || 0) / (sd.popDuration || 1))) : 1;
      const baseX = hasPop && sd.popFromX !== undefined ? sd.popFromX + (sd.x - sd.popFromX) * popT : sd.x;
      const baseY = hasPop && sd.popFromY !== undefined ? sd.popFromY + (sd.y - sd.popFromY) * popT : sd.y;
      if (baseX + 96 < vMinX || baseX - 96 > vMaxX || baseY + 96 < vMinY || baseY - 96 > vMaxY) continue;

      const wDef = WEAPONS_CATALOG.find((w) => w.id === sd.targetWeapon);
      const scrollCol = wDef?.accent || '#c084fc';
      const wShort = wDef?.shortTag || 'CLASS';
      const arcLift = hasPop ? Math.sin(popT * Math.PI) * (sd.popArcHeight || 52) : 0;
      const bobY = hasPop ? 0 : Math.sin(sd.bob) * 4.5;
      const sx = baseX;
      const sy = baseY - arcLift + bobY;
      const popScale = hasPop ? 0.72 + Math.sin(popT * Math.PI) * 0.36 + popT * 0.28 : 1;

      ctx.save();
      if (hasPop) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 12, 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(sx, sy);
      ctx.scale(popScale, popScale);

      ctx.fillStyle = `${scrollCol}30`;
      ctx.beginPath();
      ctx.arc(0, 0, 23 + Math.sin(now / 140) * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = scrollCol;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(DASH_5_5);
      ctx.lineDashOffset = -(now / 32);
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Bold-inked parchment scroll
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.roundRect(-10, -12, 20, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = scrollCol;
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Top & bottom inked scroll rollers
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-12, -13, 24, 3.5);
      ctx.strokeRect(-12, -13, 24, 3.5);
      ctx.fillRect(-12, 10, 24, 3.5);
      ctx.strokeRect(-12, 10, 24, 3.5);

      ctx.fillStyle = scrollCol;
      ctx.fillRect(-6, -5, 12, 2.5);
      ctx.fillRect(-6, 0, 12, 2.5);
      ctx.fillRect(-6, 5, 8, 2.5);
      ctx.restore();

      const slotKey = sd.skillSlot === 2 ? 'Q' : sd.skillSlot === 3 ? 'R' : 'F';
      const skName = wDef?.skills[sd.skillSlot - 1]?.shortName || `S${sd.skillSlot}`;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      const topTag = `${wShort} [${slotKey}] SCROLL`;
      ctx.strokeText(topTag, sx, sy - 23);
      ctx.fillStyle = scrollCol;
      ctx.fillText(topTag, sx, sy - 23);

      let holderNeedsIt = false;
      for (let pi = 0; pi < rt.players.length; pi++) {
        const pl = rt.players[pi];
        if (
          pl.state === 'alive' &&
          pl.weapon === sd.targetWeapon &&
          !(pl.learnedSkills?.[sd.targetWeapon] || [1]).includes(sd.skillSlot)
        ) {
          holderNeedsIt = true;
          break;
        }
      }
      const subHint = holderNeedsIt ? `${skName.toUpperCase()} · BAG [I]` : `STORE IN BAG [I]`;
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.strokeText(subHint, sx, sy + 28);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(subHint, sx, sy + 28);
      ctx.restore();
    }

    // 6. Player-Dropped Loot Pouches & Recall Relics
    const lootList = rt.lootDrops;
    if (lootList) {
      for (let li = 0; li < lootList.length; li++) {
        const ld = lootList[li];
        if (ld.x + 84 < vMinX || ld.x - 84 > vMaxX || ld.y + 84 < vMinY || ld.y - 84 > vMaxY) continue;
        const bobY = Math.sin(ld.bob) * 4;
        const lx = ld.x;
        const ly = ld.y + bobY;
        const isRelic = Boolean(ld.recallRelic);
        const isUnstableRelic = isRelic && (ld.relicQuality ?? RECALL_SHARDS_REQUIRED) < RECALL_SHARDS_REQUIRED;
        const isShard = Boolean(ld.recallShard);
        const meta = ld.lootItem ? LOOT_RARITY_META[ld.lootItem.rarity] : null;
        const col = isRelic ? (isUnstableRelic ? '#f59e0b' : '#22d3ee') : isShard ? '#fde047' : meta?.color || '#cbd5e1';

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
        ctx.beginPath();
        ctx.ellipse(lx, ld.y + 11, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `${col}2c`;
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0b0e14';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        if (isRelic || isShard) {
          const rD = isShard ? 9 : 12;
          const rW = isShard ? 7 : 10;
          ctx.moveTo(lx, ly - rD);
          ctx.lineTo(lx + rW, ly);
          ctx.lineTo(lx, ly + rD);
          ctx.lineTo(lx - rW, ly);
          ctx.closePath();
        } else {
          ctx.arc(lx, ly, 11, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = col;
        ctx.fillText(isRelic ? '◈' : isShard ? '✧' : ld.lootItem?.icon || '◆', lx, ly + 0.5);
        ctx.textBaseline = 'alphabetic';

        const label = isRelic
          ? 'RECALL RELIC'
          : isShard
          ? `RELIC SHARD${(ld.shardCount || 1) > 1 ? ` x${ld.shardCount}` : ''}`
          : (ld.lootItem?.name || 'LOOT').toUpperCase();
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.2;
        ctx.strokeText(label, lx, ly - 18);
        ctx.fillStyle = col;
        ctx.fillText(label, lx, ly - 18);
        ctx.restore();
      }
    }
  }

  // Tutorial Floor Beacons (Drill 1 Movement Checkpoints)
  if (rt.isTutorial && rt.tutorialStep === 1 && rt.tutorialBeacons?.length > 0) {
    const tp = rt.players[0];
    const tpx = tp ? tp.x + tp.size / 2 : 400;
    const tpy = tp ? tp.y + tp.size / 2 : 300;
    const nextBeacon = rt.tutorialBeacons.find((b) => !b.reached);
    if (nextBeacon && tp) {
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash(DASH_8_7);
      ctx.lineDashOffset = -(now / 35);
      ctx.beginPath();
      ctx.moveTo(tpx, tpy);
      ctx.lineTo(nextBeacon.x, nextBeacon.y);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
      ctx.restore();
    }
    rt.tutorialBeacons.forEach((b) => {
      ctx.save();
      const pulse = 1 + Math.sin(now / 150) * 0.08;
      if (b.reached) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('DONE ✓', b.x, b.y + 3);
      } else {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 34 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 18 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        ctx.strokeText(b.label, b.x, b.y - 42);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText(b.label, b.x, b.y - 42);
      }
      ctx.restore();
    });
  }

  // Void Curtain Edge Warning & Safe-Gap Lane Telegraph (helps player see wall origin & gaps immediately)
  if (
    rt.isBossLevel &&
    rt.bossType === 'void' &&
    rt.boss.attackPattern === 'wall' &&
    rt.boss.wallDirection &&
    (rt.boss.state === 'telegraph' || (rt.boss.state === 'attacking' && rt.boss.attackTimer < 1.15))
  ) {
    const wd = rt.boss.wallDirection;
    const isP2 = rt.boss.phase === 2;
    const np = isP2 ? 22 : 18;
    const pulse = 0.35 + Math.abs(Math.sin(now / 90)) * 0.45;
    ctx.save();
    if (wd.isHorizontal) {
      const edgeX = (wd.dirX || 1) > 0 ? 0 : rt.arenaWidth;
      const dir = wd.dirX || 1;
      // Glowing hazard band on spawning wall
      ctx.fillStyle = `rgba(192, 132, 252, ${pulse * 0.35})`;
      ctx.fillRect(dir > 0 ? 0 : rt.arenaWidth - 38, 0, 38, rt.arenaHeight);
      // Sweeping chevrons + subtle safe gap highlights (indices 4,5 and np-5,np-6)
      for (let i = 0; i < np; i++) {
        const py = (i / np) * rt.arenaHeight + rt.arenaHeight / (np * 2);
        const isGap = i === 4 || i === 5 || i === np - 5 || i === np - 6;
        if (isGap) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${pulse * 0.55})`;
          ctx.lineWidth = 2;
          ctx.setLineDash(DASH_12_12);
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(rt.arenaWidth, py);
          ctx.stroke();
          ctx.setLineDash(DASH_EMPTY);
        } else if (i % 2 === 0) {
          const ax = edgeX + dir * 24;
          ctx.strokeStyle = `rgba(216, 180, 254, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ax - dir * 8, py - 8);
          ctx.lineTo(ax + dir * 6, py);
          ctx.lineTo(ax - dir * 8, py + 8);
          ctx.stroke();
        }
      }
    } else {
      const edgeY = (wd.dirY || 1) > 0 ? 0 : rt.arenaHeight;
      const dir = wd.dirY || 1;
      ctx.fillStyle = `rgba(192, 132, 252, ${pulse * 0.35})`;
      ctx.fillRect(0, dir > 0 ? 0 : rt.arenaHeight - 38, rt.arenaWidth, 38);
      for (let i = 0; i < np; i++) {
        const px = (i / np) * rt.arenaWidth + rt.arenaWidth / (np * 2);
        const isGap = i === 4 || i === 5 || i === np - 5 || i === np - 6;
        if (isGap) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${pulse * 0.55})`;
          ctx.lineWidth = 2;
          ctx.setLineDash(DASH_12_12);
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, rt.arenaHeight);
          ctx.stroke();
          ctx.setLineDash(DASH_EMPTY);
        } else if (i % 2 === 0) {
          const ay = edgeY + dir * 24;
          ctx.strokeStyle = `rgba(216, 180, 254, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px - 8, ay - dir * 8);
          ctx.lineTo(px, ay + dir * 6);
          ctx.lineTo(px + 8, ay - dir * 8);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // Telegraph Lines (Bold-Inked Railgun Locks, Iaido Katana Cuts, Void Rifts)
  for (let i = 0; i < rt.telegraphLines.length; i++) {
    const tl = rt.telegraphLines[i];
    if (
      Math.max(tl.x1, tl.x2) + 32 < vMinX ||
      Math.min(tl.x1, tl.x2) - 32 > vMaxX ||
      Math.max(tl.y1, tl.y2) + 32 < vMinY ||
      Math.min(tl.y1, tl.y2) - 32 > vMaxY
    ) {
      continue;
    }
    if (tl.timer > 0) {
      const frac = 1 - tl.timer / tl.maxTimer;
      ctx.globalAlpha = 0.35 + frac * 0.6;
      ctx.beginPath();
      ctx.moveTo(tl.x1, tl.y1);
      ctx.lineTo(tl.x2, tl.y2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.6 + frac * 2.4;
      ctx.setLineDash(DASH_10_8);
      ctx.stroke();
      ctx.strokeStyle = tl.color;
      ctx.lineWidth = 2.2 + frac * 2;
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);
    } else {
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.moveTo(tl.x1, tl.y1);
      ctx.lineTo(tl.x2, tl.y2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = tl.width * 1.9;
      ctx.stroke();
      ctx.strokeStyle = tl.color;
      ctx.lineWidth = tl.width * 1.35;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = tl.width * 0.45;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Dash Trails (Bold-Inked slanted anime speed echoes + Zodiac floor constellation chain)
  for (let pi = 0; pi < rt.players.length; pi++) {
    const p = rt.players[pi];
    const dashPal = p.skillEffectId ? getSkillEffectPalette(p.skillEffectId, now) : null;
    const isZodiacDash = isZodiacEffect(p.skillEffectId);
    const isSecretDash = isSecretEffect(p.skillEffectId);
    if (isZodiacDash && dashPal && p.dashTrail.length >= 2) {
      const halfSz = p.size * 0.5;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = Math.max(0.25, Math.min(0.92, p.dashTrail[p.dashTrail.length - 1].alpha));
      ctx.beginPath();
      for (let ti = 0; ti < p.dashTrail.length; ti++) {
        const dt = p.dashTrail[ti];
        if (ti === 0) ctx.moveTo(dt.x + halfSz, dt.y + halfSz);
        else ctx.lineTo(dt.x + halfSz, dt.y + halfSz);
      }
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.6;
      ctx.stroke();
      ctx.strokeStyle = dashPal.secondary;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      const starStep = highLoad ? 2 : 1;
      for (let ti = 0; ti < p.dashTrail.length; ti += starStep) {
        const dt = p.dashTrail[ti];
        ctx.globalAlpha = Math.max(0.18, dt.alpha);
        drawZodiacStar(ctx, dt.x + halfSz, dt.y + halfSz, 4.6, 0, dashPal.core, '#020617');
      }
      ctx.restore();
    }
    for (let ti = 0; ti < p.dashTrail.length; ti++) {
      const t = p.dashTrail[ti];
      const a = Math.max(0, t.alpha * 0.6);
      const tx = t.x + 3;
      const ty = t.y + 3;
      const tw = p.size - 6;
      ctx.globalAlpha = a;
      ctx.fillStyle = dashPal ? dashPal.primary : t.color;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tx + 4, ty);
      ctx.lineTo(tx + tw, ty);
      ctx.lineTo(tx + tw - 4, ty + tw);
      ctx.lineTo(tx, ty + tw);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (dashPal) {
        ctx.globalAlpha = a * 0.78;
        ctx.strokeStyle = dashPal.secondary;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      if (isSecretDash && !isZodiacDash && ti % 2 === 0 && dashPal) {
        drawSecretEffectMotif(
          ctx,
          p.skillEffectId,
          tx + tw / 2,
          ty + tw / 2,
          7.5,
          ti * 0.4 + now / 360,
          now,
          dashPal.primary,
          dashPal.secondary,
          dashPal.core
        );
      }
    }
  }
  ctx.globalAlpha = 1;

  // Void Decoys (Bold-Inked Phantom Kunai Seal + Zodiac hovering constellation halo & burst star-lines)
  for (let i = 0; i < rt.voidDecoys.length; i++) {
    const vd = rt.voidDecoys[i];
    if (vd.x + 72 < vMinX || vd.x - 72 > vMaxX || vd.y + 72 < vMinY || vd.y - 72 > vMaxY) continue;
    const frac = Math.max(0, Math.min(1, vd.timer / (vd.maxTimer || 1)));
    const vdPal = vd.effectId ? getSkillEffectPalette(vd.effectId, now) : null;
    const isZodiacVd = isZodiacEffect(vd.effectId);
    const rad = Math.max(1, 16 + (1 - frac) * 26);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(vd.x, vd.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = vdPal ? vdPal.primary : vd.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = vdPal ? vdPal.secondary : '#a855f7';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(vd.x, vd.y - 14);
    ctx.lineTo(vd.x + 12, vd.y);
    ctx.lineTo(vd.x, vd.y + 14);
    ctx.lineTo(vd.x - 12, vd.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isZodiacVd && vdPal) {
      // Hovering celestial constellation halo above decoy silhouette
      ctx.save();
      ctx.translate(vd.x, vd.y - 26);
      ctx.scale(1, 0.54);
      drawZodiacConstellation(ctx, vd.effectId, 0, 0, 18, now / 520, 0.94, now, {
        showBackdropDisc: true,
        showOuterRing: true,
      });
      ctx.restore();
      // Radiating burst star-lines
      for (let b = 0; b < 4; b++) {
        const ba = now / 420 + (b * Math.PI) / 2;
        const bx = vd.x + Math.cos(ba) * rad;
        const by = vd.y + Math.sin(ba) * rad;
        ctx.strokeStyle = vdPal.secondary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(vd.x + Math.cos(ba) * 14, vd.y + Math.sin(ba) * 14);
        ctx.lineTo(bx, by);
        ctx.stroke();
        drawZodiacStar(ctx, bx, by, 3.8, ba, vdPal.core, '#020617');
      }
    } else if (isSecretEffect(vd.effectId) && vdPal) {
      drawSecretEffectMotif(ctx, vd.effectId, vd.x, vd.y, 10, now / 280, now, vdPal.primary, vdPal.secondary, vdPal.core);
    }
    ctx.globalAlpha = 1;
  }

  // Medkits (2.5D inked medical case)
  for (let i = 0; i < rt.medkits.length; i++) {
    const m = rt.medkits[i];
    if (m.x + m.size + 32 < vMinX || m.x - 32 > vMaxX || m.y + m.size + 32 < vMinY || m.y - 32 > vMaxY) continue;
    const bobY = Math.sin(now / 320 + m.bob) * 4;
    const cx = m.x + m.size / 2;
    const cy = m.y + m.size / 2 + bobY;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.44)';
    ctx.beginPath();
    ctx.ellipse(cx, m.y + m.size + 4, m.size * 0.48, m.size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(m.x, m.y + bobY, m.size, m.size, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    const cw = m.size * 0.28;
    ctx.fillRect(m.x + 4, m.y + bobY + m.size / 2 - cw / 2, m.size - 8, cw);
    ctx.fillRect(m.x + m.size / 2 - cw / 2, m.y + bobY + 4, cw, m.size - 8);
  }

  // Power-Up Relics (inked cel-shaded medallion)
  for (let i = 0; i < rt.relics.length; i++) {
    const r = rt.relics[i];
    if (r.x + r.size + 32 < vMinX || r.x - 32 > vMaxX || r.y + r.size + 32 < vMinY || r.y - 32 > vMaxY) continue;
    const bobY = Math.sin(now / 260 + r.bob) * 5;
    const cx = r.x + r.size / 2;
    const cy = r.y + r.size / 2 + bobY;
    const col =
      r.type === 'overdrive'
        ? '#facc15'
        : r.type === 'shield'
        ? '#38bdf8'
        : r.type === 'magnet'
        ? '#c084fc'
        : '#22d3ee';
    const lbl = r.type === 'overdrive' ? '⚡' : r.type === 'shield' ? '⛨' : r.type === 'magnet' ? '◎' : '✦';

    ctx.fillStyle = `${col}33`;
    ctx.beginPath();
    ctx.arc(cx, cy, r.size / 2 + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, cx, cy + 1);
  }
  ctx.textBaseline = 'alphabetic';

  // Knives / Blade Orbs (inked kunai crystal inside pulsing halo; hidden in Drill 1-2 to focus on Move & Dash)
  const showKnives =
    (!rt.isBossLevel || rt.boss.state !== 'comic_intro') &&
    (!rt.isTutorial || rt.tutorialStep >= 3);
  if (showKnives) {
    for (let i = 0; i < rt.knives.length; i++) {
      const k = rt.knives[i];
      if (viewerPlayerId !== undefined && k.owner !== viewerPlayerId) continue;
      const ownerP = rt.players.find((p) => p.id === k.owner);
      if (ownerP && ownerP.hasKnife) continue;
      const bobY = Math.sin(k.bobPhase) * 3.5;
      const cx = k.x + k.size / 2;
      const cy = k.y + k.size / 2 + bobY;
      if (!rt.isTutorial && (cx + 48 < vMinX || cx - 48 > vMaxX || cy + 48 < vMinY || cy - 48 > vMaxY)) continue;

      if (rt.isTutorial && rt.tutorialStep === 3 && ownerP) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash(DASH_8_6);
        ctx.lineDashOffset = -(now / 32);
        ctx.beginPath();
        ctx.moveTo(ownerP.x + ownerP.size / 2, ownerP.y + ownerP.size / 2);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
        ctx.textAlign = 'center';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.5;
        ctx.strokeText('1. GRAB BLADE ORB!', cx, cy - 28);
        ctx.fillStyle = '#fde047';
        ctx.fillText('1. GRAB BLADE ORB!', cx, cy - 28);
        ctx.restore();
      }

      const ownerFxPal = ownerP?.skillEffectId ? getSkillEffectPalette(ownerP.skillEffectId, now) : null;
      const isZodiacBlade = Boolean(ownerP && isZodiacEffect(ownerP.skillEffectId) && ownerFxPal);
      const bladePrim = isZodiacBlade ? ownerFxPal!.primary : k.color;
      const beaconR = Math.max(4, k.size / 2 + 10 + Math.sin(now / 140) * 4);
      ctx.strokeStyle = bladePrim;
      ctx.globalAlpha = 0.45 + Math.sin(now / 140) * 0.25;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, beaconR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (isZodiacBlade && ownerFxPal) {
        // Mini rotating celestial ring + 2-star trailing filament matching Zodiac palette
        const ringR = Math.max(8, k.size / 2 + 7);
        const leadA = now / 220;
        const s1A = leadA - 0.65;
        const s2A = leadA - 1.3;
        const s1X = cx + Math.cos(s1A) * ringR;
        const s1Y = cy + Math.sin(s1A) * ringR;
        const s2X = cx + Math.cos(s2A) * ringR;
        const s2Y = cy + Math.sin(s2A) * ringR;
        ctx.save();
        ctx.strokeStyle = ownerFxPal.secondary;
        ctx.lineWidth = 1.8;
        ctx.setLineDash(DASH_5_4);
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, leadA, leadA + Math.PI * 1.45);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(leadA) * ringR, cy + Math.sin(leadA) * ringR);
        ctx.lineTo(s1X, s1Y);
        ctx.lineTo(s2X, s2Y);
        ctx.stroke();
        drawZodiacStar(ctx, s1X, s1Y, 4.1, leadA, ownerFxPal.core, '#020617');
        drawZodiacStar(ctx, s2X, s2Y, 3.1, -leadA, ownerFxPal.secondary, '#020617');
        ctx.restore();
      } else {
        ctx.strokeStyle = k.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, k.size / 2 + 4), 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = bladePrim;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, k.size / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isZodiacBlade ? ownerFxPal!.core : '#ffffff';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 4.5, cy + 2);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 4.5, cy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bladePrim;
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▼', cx, cy - 18 + Math.sin(now / 160) * 2);
    }
  }

  // Enemies (including Dread Warden Krax's summoned Blade-Only Bouncers during invader boss!)
  if (!rt.isBossLevel || rt.bossType === 'invader') {
    const lightEnemyLabels = rt.enemies.length > 14;
    for (let i = 0; i < rt.enemies.length; i++) {
      const en = rt.enemies[i];
      if (rt.isBossLevel && !en.bladeOnly) continue;
      if (en.x + en.size < vMinX || en.x > vMaxX || en.y + en.size < vMinY || en.y > vMaxY) continue;
      drawEnemySprite(ctx, en, now, disableFlashes, lightEnemyLabels);
      if (rt.isTutorial) {
        const tutP = rt.players[0];
        const showStrikeCue = rt.tutorialStep === 3 && Boolean(tutP?.hasKnife);
        ctx.strokeStyle = showStrikeCue ? '#34d399' : '#fbbf24';
        ctx.lineWidth = showStrikeCue ? 2.4 : 1.5;
        ctx.strokeRect(en.x - 4, en.y - 4, en.size + 8, en.size + 8);
        if (showStrikeCue) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.font = 'bold 9px "Press Start 2P", monospace';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 3.5;
          ctx.strokeText('2. SLICE DUMMY!', en.x + en.size / 2, en.y - 12);
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText('2. SLICE DUMMY!', en.x + en.size / 2, en.y - 12);
          ctx.restore();
        }
      }
    }
  }

  // Boss
  if (rt.isBossLevel) {
    if (rt.bossType === 'mecha') drawMechaBoss(ctx, rt, now, false, disableShake);
    else if (rt.bossType === 'void') drawVoidPhantom(ctx, rt, now, false, disableShake);
    else if (rt.bossType === 'eclipse') drawEclipseBoss(ctx, rt, now, false, disableShake, disableFlashes);
    else if (rt.bossType === 'invader') drawInvaderBoss(ctx, rt, now, false, disableShake);
    else drawOniBoss(ctx, rt, now, false, disableShake);

    if (rt.isTutorial && rt.tutorialStep === 6 && rt.boss.health > 0) {
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y;
      const isWeak = rt.boss.state === 'weakened';
      ctx.save();
      if (isWeak) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3.5;
        ctx.setLineDash(DASH_10_6);
        ctx.lineDashOffset = -(now / 26);
        ctx.beginPath();
        ctx.arc(bcx, rt.boss.y + rt.boss.size / 2, rt.boss.size * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
      }
      const badge = isWeak
        ? 'WEAKENED! STRIKE NOW (2X DMG!)'
        : 'GUARDED · DODGE ORBS & WAIT';
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.strokeText(badge, bcx, bcy - 18);
      ctx.fillStyle = isWeak ? '#67e8f9' : '#fbbf24';
      ctx.fillText(badge, bcx, bcy - 18);
      ctx.restore();
    }

    // Boss Tactical Teamwork Channel Visual around Boss
    if (rt.boss.channelKind && rt.boss.health > 0 && rt.boss.state !== 'dead') {
      const bcx = rt.boss.x + rt.boss.size / 2;
      const bcy = rt.boss.y + rt.boss.size / 2;
      const maxT = rt.boss.channelMaxTimer || 3.5;
      const frac = 1 - Math.max(0, Math.min(1, (rt.boss.channelTimer || 0) / maxT));
      ctx.save();
      if (
        rt.boss.channelKind === 'interrupt' ||
        rt.boss.channelKind === 'emp_interrupt' ||
        rt.boss.channelKind === 'mirage_ambush'
      ) {
        ctx.strokeStyle =
          rt.boss.channelKind === 'emp_interrupt'
            ? 'rgba(232, 121, 249, 0.92)'
            : rt.boss.channelKind === 'mirage_ambush'
            ? 'rgba(192, 132, 252, 0.94)'
            : 'rgba(192, 132, 252, 0.85)';
        ctx.lineWidth = 4;
        ctx.setLineDash(DASH_10_6);
        ctx.lineDashOffset = -(now / 22);
        ctx.beginPath();
        ctx.arc(bcx, bcy, rt.boss.size * 0.76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
      } else {
        const ringColor =
          rt.boss.channelKind === 'siege_beam'
            ? '#38bdf8'
            : rt.boss.channelKind === 'cursed_floor' || rt.boss.channelKind === 'meteor_soak'
            ? '#fbbf24'
            : rt.boss.channelKind === 'bow_weakpoint' || rt.boss.channelKind === 'sky_battery'
            ? '#34d399'
            : rt.boss.channelKind === 'cursed_miasma'
            ? '#a3e635'
            : rt.boss.channelKind === 'iron_carapace' || rt.boss.channelKind === 'obsidian_phalanx'
            ? '#f43f5e'
            : rt.boss.channelKind === 'blood_curse' || rt.boss.channelKind === 'invader_summons'
            ? '#fb7185'
            : rt.boss.channelKind === 'abyss_tether' || rt.boss.channelKind === 'gravity_storm'
            ? '#c084fc'
            : rt.boss.channelKind === 'demon_seal_purge'
            ? '#fb923c'
            : '#f43f5e';
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(bcx, bcy, rt.boss.size * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Player Projectiles (Bold-Ink Cel-Shaded + Full Zodiac Constellation Weapons & Beams)
  // Pre-pass: connect adjacent kunai sharing a Fan of Knives spawnTag with constellation threads
  if (zodiacKunaiGroups.size > 12) {
    zodiacKunaiGroups.clear();
  } else {
    for (const arr of zodiacKunaiGroups.values()) arr.length = 0;
  }
  let hasZodiacKunaiGroup = false;
  for (let i = 0; i < rt.playerProjectiles.length; i++) {
    const pp = rt.playerProjectiles[i];
    if (pp.kind === 'shadow_kunai' && pp.spawnTag && isZodiacEffect(pp.effectId)) {
      let arr = zodiacKunaiGroups.get(pp.spawnTag);
      if (!arr) {
        arr = [];
        zodiacKunaiGroups.set(pp.spawnTag, arr);
      }
      arr.push(pp);
      hasZodiacKunaiGroup = true;
    }
  }
  if (hasZodiacKunaiGroup) {
    for (const group of zodiacKunaiGroups.values()) {
      if (group.length < 2) continue;
      const fxPal = getSkillEffectPalette(group[0].effectId, now);
      if (!fxPal) continue;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(group[0].x, group[0].y);
      for (let k = 1; k < group.length; k++) {
        ctx.lineTo(group[k].x, group[k].y);
      }
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = fxPal.secondary;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let i = 0; i < rt.playerProjectiles.length; i++) {
    const pp = rt.playerProjectiles[i];
    const hasOrigin = pp.startX !== undefined && pp.startY !== undefined;
    const minPx = hasOrigin ? Math.min(pp.x, pp.startX!) : pp.x;
    const maxPx = hasOrigin ? Math.max(pp.x, pp.startX!) : pp.x;
    const minPy = hasOrigin ? Math.min(pp.y, pp.startY!) : pp.y;
    const maxPy = hasOrigin ? Math.max(pp.y, pp.startY!) : pp.y;
    if (maxPx + 64 < vMinX || minPx - 64 > vMaxX || maxPy + 64 < vMinY || minPy - 64 > vMaxY) continue;

    const ppPal = pp.effectId ? getSkillEffectPalette(pp.effectId, now) : null;
    const isZodiacProj = isZodiacEffect(pp.effectId) && ppPal !== null;
    const ppRad = Math.max(2, Number.isFinite(pp.radius) ? pp.radius : 12);

    // World-space Zodiac beams & origin crests (Railshot, Earthsplitter floor chain, Cataclysm origin)
    if (isZodiacProj && ppPal && hasOrigin) {
      const sx = pp.startX!;
      const sy = pp.startY!;
      const dist = Math.hypot(pp.x - sx, pp.y - sy);
      if (pp.kind === 'sniper_arrow') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.max(0.35, Math.min(1, pp.lifetime * 1.4));
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(pp.x, pp.y);
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 7.5;
        ctx.stroke();
        ctx.strokeStyle = ppPal.primary;
        ctx.lineWidth = 3.8;
        ctx.stroke();
        ctx.strokeStyle = ppPal.core;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        const nodeCount = Math.max(2, Math.min(highLoad ? 5 : 8, Math.floor(dist / 64) + 1));
        for (let n = 0; n < nodeCount; n++) {
          const t = (n + 0.5) / nodeCount;
          const nx = sx + (pp.x - sx) * t;
          const ny = sy + (pp.y - sy) * t + Math.sin(n * 1.7) * 5;
          drawZodiacStar(ctx, nx, ny, 4.6, 0, ppPal.core, '#020617');
        }
        ctx.restore();
      } else if (pp.spawnTag === 'warcry') {
        ctx.save();
        ctx.globalAlpha = Math.max(0.25, Math.min(0.85, pp.lifetime * 1.3));
        const anchors = Math.max(2, Math.min(5, Math.floor(dist / 65) + 1));
        ctx.beginPath();
        for (let a = 0; a < anchors; a++) {
          const t = a / Math.max(1, anchors - 1);
          const ax = sx + (pp.x - sx) * t + (a % 2 === 0 ? 7 : -7) * -Math.sin(pp.angle);
          const ay = sy + (pp.y - sy) * t + (a % 2 === 0 ? 7 : -7) * Math.cos(pp.angle);
          if (a === 0) ctx.moveTo(ax, ay);
          else ctx.lineTo(ax, ay);
        }
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 4.6;
        ctx.stroke();
        ctx.strokeStyle = ppPal.secondary;
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let a = 0; a < anchors; a++) {
          const t = a / Math.max(1, anchors - 1);
          const ax = sx + (pp.x - sx) * t + (a % 2 === 0 ? 7 : -7) * -Math.sin(pp.angle);
          const ay = sy + (pp.y - sy) * t + (a % 2 === 0 ? 7 : -7) * Math.cos(pp.angle);
          drawZodiacStar(ctx, ax, ay, 4.2, now / 220 + a, ppPal.core, '#020617');
        }
        ctx.restore();
      } else if (pp.kind === 'cataclysm') {
        ctx.save();
        const beamAlpha = Math.max(0.3, Math.min(0.95, pp.lifetime * 1.15));
        ctx.globalAlpha = beamAlpha;
        // Origin shattering constellation crest + rune dial
        drawZodiacConstellation(ctx, pp.effectId, sx, sy, 34, pp.angle, beamAlpha, now, {
          showBackdropDisc: true,
          showOuterRing: true,
        });
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(pp.x, pp.y);
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = ppPal.primary;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = ppPal.core;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Twinkling star debris along the beam
        const debris = Math.max(3, Math.min(highLoad ? 4 : 7, Math.floor(dist / 68) + 1));
        for (let d = 0; d < debris; d++) {
          const t = (d + 0.5) / debris;
          const off = (d % 2 === 0 ? 1 : -1) * 14;
          const dx = sx + (pp.x - sx) * t - Math.sin(pp.angle) * off;
          const dy = sy + (pp.y - sy) * t + Math.cos(pp.angle) * off;
          drawZodiacStar(ctx, dx, dy, 4.8, 0, ppPal.core, '#020617');
        }
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(pp.angle);
    if (pp.kind === 'crescent' || pp.kind === 'cataclysm') {
      const isCat = pp.kind === 'cataclysm';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = isCat ? 17 : 12;
      ctx.beginPath();
      ctx.arc(-8, 0, ppRad, -1.05, 1.05);
      ctx.stroke();

      ctx.strokeStyle = ppPal ? ppPal.primary : pp.color;
      ctx.lineWidth = isCat ? 11.5 : 7.5;
      ctx.stroke();

      ctx.strokeStyle = ppPal ? ppPal.core : isCat ? '#fef08a' : '#ffffff';
      ctx.lineWidth = isCat ? 4.5 : 3;
      ctx.stroke();

      if (isZodiacProj && ppPal) {
        // Stitched constellation edge-lines along arc + 4-point stars off both blade tips
        const arcPts = [-0.95, -0.35, 0.35, 0.95];
        ctx.strokeStyle = ppPal.secondary;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let a = 0; a < arcPts.length; a++) {
          const angA = arcPts[a];
          const rOff = ppRad + (a % 2 === 0 ? -5 : 5);
          const ax = -8 + Math.cos(angA) * rOff;
          const ay = Math.sin(angA) * rOff;
          if (a === 0) ctx.moveTo(ax, ay);
          else ctx.lineTo(ax, ay);
        }
        ctx.stroke();
        for (let a = 0; a < arcPts.length; a++) {
          const tip = a === 0 || a === arcPts.length - 1;
          if (highLoad && !tip) continue;
          const angA = arcPts[a];
          const rOff = tip ? ppRad : ppRad + (a % 2 === 0 ? -5 : 5);
          drawZodiacStar(
            ctx,
            -8 + Math.cos(angA) * rOff,
            Math.sin(angA) * rOff,
            tip ? (isCat ? 6.4 : 4.8) : 3.4,
            tip ? now / 180 + a : 0,
            ppPal.core,
            '#020617'
          );
        }
      }
    } else if (pp.kind === 'ranger_arrow' || pp.kind === 'sniper_arrow') {
      const isSniper = pp.kind === 'sniper_arrow';
      if (isSniper) {
        ctx.strokeStyle = ppPal ? ppPal.secondary : 'rgba(254, 240, 138, 0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-42, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.strokeStyle = ppPal ? ppPal.primary : 'rgba(52, 211, 153, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-6, 0, 5, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const sx = isSniper ? 1.45 : 1;
      if (isZodiacProj && ppPal) {
        // Astral star-forged arrow: miniature glowing constellation chain behind shaft + star-burst arrowhead
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(15 * sx, 0);
        ctx.lineTo(-4 * sx, 0);
        ctx.lineTo(-10 * sx, -4);
        ctx.lineTo(-17 * sx, 3);
        ctx.lineTo(-24 * sx, -2);
        ctx.stroke();
        ctx.strokeStyle = ppPal.secondary;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        if (!highLoad) {
          drawZodiacStar(ctx, -10 * sx, -4, 3.1, 0, ppPal.secondary, '#020617');
          drawZodiacStar(ctx, -17 * sx, 3, 2.8, 0, ppPal.primary, '#020617');
        }
        drawZodiacStar(ctx, 16 * sx, 0, isSniper ? 7.8 : 5.8, isSniper ? now / 140 : 0, ppPal.core, '#020617');
      } else {
        ctx.beginPath();
        ctx.moveTo(18 * sx, 0);
        ctx.lineTo(4 * sx, -5);
        ctx.lineTo(7 * sx, -1.5);
        ctx.lineTo(-14 * sx, -1.5);
        ctx.lineTo(-18 * sx, -5);
        ctx.lineTo(-14 * sx, 0);
        ctx.lineTo(-18 * sx, 5);
        ctx.lineTo(-14 * sx, 1.5);
        ctx.lineTo(7 * sx, 1.5);
        ctx.lineTo(4 * sx, 5);
        ctx.closePath();
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = isSniper ? 4.4 : 3.6;
        ctx.stroke();
        ctx.fillStyle = ppPal ? ppPal.primary : isSniper ? '#fef08a' : '#34d399';
        ctx.fill();
        ctx.strokeStyle = ppPal ? ppPal.core : '#ecfdf5';
        ctx.lineWidth = isSniper ? 1.8 : 1.2;
        ctx.stroke();
      }
    } else if (pp.kind === 'shadow_kunai') {
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.fillStyle = ppPal ? ppPal.primary : pp.color || '#c084fc';
      ctx.fill();
      ctx.strokeStyle = ppPal ? ppPal.core : '#faf5ff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (isZodiacProj && ppPal) {
        drawZodiacStar(ctx, 15, 0, 4.4, now / 160, ppPal.core, '#020617');
      }
    } else if (pp.kind === 'frost_shard') {
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(-15, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = ppPal ? ppPal.primary : pp.color || '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = ppPal ? ppPal.core : '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      // Arc Bolt
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = ppPal ? ppPal.primary : '#facc15';
      ctx.fill();
      ctx.strokeStyle = ppPal ? ppPal.core : '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Boss Projectiles (OPTIMIZED with cached offscreen glow sprites & viewport culling!)
  for (let i = 0; i < rt.bossProjectiles.length; i++) {
    const proj = rt.bossProjectiles[i];
    if (!proj) continue;
    if (
      proj.x + proj.size + 32 < vMinX ||
      proj.x - 32 > vMaxX ||
      proj.y + proj.size + 32 < vMinY ||
      proj.y - 32 > vMaxY
    ) {
      continue;
    }

    if (proj.type === 'phantom_clone') {
      ctx.globalAlpha = 0.78 + Math.sin(now / 100) * 0.18;
      const pcx = proj.x + proj.size / 2;
      const pcy = proj.y + proj.size / 2;
      const pr = proj.size / 2;
      ctx.beginPath();
      ctx.moveTo(pcx, pcy - pr);
      ctx.lineTo(pcx + pr * 0.85, pcy);
      ctx.lineTo(pcx + pr * 0.5, pcy + pr);
      ctx.lineTo(pcx - pr * 0.5, pcy + pr);
      ctx.lineTo(pcx - pr * 0.85, pcy);
      ctx.closePath();
      ctx.fillStyle = '#120324';
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = rt.boss.phase === 2 ? '#f43f5e' : '#c084fc';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(pcx - 7, pcy - 4, 4, 3);
      ctx.fillRect(pcx + 3, pcy - 4, 4, 3);
      ctx.globalAlpha = 1;
    } else if (proj.type === 'mine') {
      const isArmed = !!proj.armed;
      const warnFrac = (proj.timer || 0) / (proj.warningTime || 1.7);
      const mcx = proj.x + proj.size / 2;
      const mcy = proj.y + proj.size / 2;
      const mr = proj.size / 2;

      if (!isArmed) {
        const pulseR = 36 * (1 - warnFrac);
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.65 * (1 - warnFrac)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(mcx, mcy, mr + pulseR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Trigger zone ring
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash(DASH_5_5);
        ctx.beginPath();
        ctx.arc(mcx, mcy, 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
      }

      // Octagonal Armored Hazard Pod (ink outline + 2-tone cel fill)
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const px = mcx + Math.cos(a) * mr;
        const py = mcy + Math.sin(a) * mr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isArmed ? '#450a0a' : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = isArmed ? proj.color : '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = isArmed ? '#ef4444' : '#facc15';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mcx, mcy, mr * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isArmed) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mcx, mcy, mr + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * warnFrac);
        ctx.stroke();
      }
    } else if (proj.type === 'boomerang') {
      ctx.save();
      ctx.translate(proj.x + proj.size / 2, proj.y + proj.size / 2);
      ctx.rotate((proj.age || 0) * 12);
      // Dual curved crescent umbral scythes (ink outline + cel edge)
      for (let bSide = 0; bSide < 2; bSide++) {
        ctx.rotate(Math.PI);
        ctx.beginPath();
        ctx.moveTo(-proj.size * 0.65, 0);
        ctx.quadraticCurveTo(0, -proj.size * 0.68, proj.size * 0.65, -proj.size * 0.1);
        ctx.quadraticCurveTo(0, -proj.size * 0.25, -proj.size * 0.65, 0);
        ctx.fillStyle = '#082f49';
        ctx.fill();
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      const shape = proj.shape || 'orb';
      const cxp = proj.x + proj.size / 2;
      const cyp = proj.y + proj.size / 2;
      const sprite = getBulletSprite(shape, proj.color, proj.size);
      if (shape === 'missile' || shape === 'lance' || shape === 'shard') {
        ctx.save();
        ctx.translate(cxp, cyp);
        ctx.rotate(Math.atan2(proj.dy, proj.dx));
        ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
        ctx.restore();
      } else {
        const halfDiff = (sprite.width - proj.size) / 2;
        ctx.drawImage(sprite, proj.x - halfDiff, proj.y - halfDiff);
      }
    }
  }

  // Players
  for (let i = 0; i < rt.players.length; i++) {
    drawHeroSprite(ctx, rt.players[i], now);
  }

  // Slash Arcs (bold ink comic-book swipe + cel highlight, zero shadowBlur)
  for (let i = 0; i < rt.slashArcs.length; i++) {
    const arc = rt.slashArcs[i];
    const r = Math.max(1, Number.isFinite(arc.radius) ? arc.radius : 20);
    if (arc.x + r + 32 < vMinX || arc.x - r - 32 > vMaxX || arc.y + r + 32 < vMinY || arc.y - r - 32 > vMaxY) continue;
    const alpha = Math.max(0, arc.alpha);
    if (alpha <= 0) continue;
    const pal = arc.effectId ? getSkillEffectPalette(arc.effectId, now) : null;
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(arc.x, arc.y, r, arc.angle - 1.1, arc.angle + 1.1);

    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 13.5 * alpha;
    ctx.stroke();

    ctx.strokeStyle = pal ? pal.primary : arc.color;
    ctx.lineWidth = 9.5 * alpha;
    ctx.stroke();

    if (pal) {
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 5.5 * alpha;
      ctx.stroke();
    }

    ctx.strokeStyle = pal ? pal.core : '#ffffff';
    ctx.lineWidth = 3.2 * alpha;
    ctx.stroke();

    if (isSecretEffect(arc.effectId) && pal && !extremeLoad && rt.slashArcs.length <= 12) {
      drawSecretEffectMotif(
        ctx,
        arc.effectId,
        arc.x + Math.cos(arc.angle) * r,
        arc.y + Math.sin(arc.angle) * r,
        9.5 * alpha + 2,
        arc.angle,
        now,
        pal.primary,
        pal.secondary,
        pal.core
      );
    }
  }
  ctx.globalAlpha = 1;

  // Particles (batched flat quads, scaled by Particle Density setting + viewport culling)
  const dustStep = pDensity === 'low' ? 4 : pDensity === 'medium' ? 2 : 1;
  let lastDustCol = '';
  for (let i = 0; i < rt.dustParticles.length; i += dustStep) {
    const d = rt.dustParticles[i];
    if (d.alpha <= 0.03) continue;
    if (d.x < vMinX || d.x > vMaxX || d.y < vMinY || d.y > vMaxY) continue;
    const col = d.color || '#cbd5e1';
    if (col !== lastDustCol) {
      ctx.fillStyle = col;
      lastDustCol = col;
    }
    ctx.globalAlpha = d.alpha;
    ctx.fillRect(d.x - 2, d.y - 2, d.size || 4, d.size || 4);
  }
  ctx.globalAlpha = 1;

  // Death Effects (Bold-Inked Shockwaves, Pop Sparks, Zodiac Stamps & Starlight Healer Threads)
  for (let i = 0; i < rt.deathEffects.length; i++) {
    const e = rt.deathEffects[i];
    if (e.type === 'zodiac_stamp') {
      if (e.x + 110 < vMinX || e.x - 110 > vMaxX || e.y + 110 < vMinY || e.y - 110 > vMaxY) continue;
      const stampR = Math.max(12, e.radius || 28);
      const a = Math.max(0, Math.min(1, e.alpha));
      if (extremeLoad && a < 0.32 && i % 2 === 1) continue;
      drawZodiacConstellation(ctx, e.effectId, e.x, e.y, stampR, (1 - a) * 0.45, a, now, {
        showBackdropDisc: !extremeLoad,
        showOuterRing: !highLoad,
      });
      continue;
    }
    if (e.type === 'zodiac_link') {
      const tx = e.targetX ?? e.x;
      const ty = e.targetY ?? e.y;
      const minLx = Math.min(e.x, tx);
      const maxLx = Math.max(e.x, tx);
      const minLy = Math.min(e.y, ty);
      const maxLy = Math.max(e.y, ty);
      if (maxLx + 40 < vMinX || minLx - 40 > vMaxX || maxLy + 40 < vMinY || minLy - 40 > vMaxY) continue;
      const lPal = e.effectId ? getSkillEffectPalette(e.effectId, now) : null;
      const a = Math.max(0, Math.min(1, e.alpha));
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = lPal ? lPal.secondary : e.color || '#fde047';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      for (let s = 1; s <= 3; s++) {
        const f = s / 4;
        const sx = e.x + (tx - e.x) * f;
        const sy = e.y + (ty - e.y) * f;
        drawZodiacStar(ctx, sx, sy, 3.8, now / 200 + s, lPal ? lPal.core : '#ffffff', '#020617');
      }
      ctx.restore();
      continue;
    }
    if (e.x + 90 < vMinX || e.x - 90 > vMaxX || e.y + 90 < vMinY || e.y - 90 > vMaxY) continue;
    if (e.type !== 'shockwave' && pDensity === 'low' && i % 2 === 1) continue;
    if (e.type === 'shockwave') {
      const r = Math.max(1, Number.isFinite(e.radius) ? e.radius! : 10);
      ctx.globalAlpha = Math.max(0, e.alpha * 0.72);
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else {
      ctx.globalAlpha = Math.max(0, e.alpha);
      const sz = e.size || 4;
      ctx.fillStyle = '#020617';
      ctx.fillRect(e.x - sz / 2 - 1, e.y - sz / 2 - 1, sz + 2, sz + 2);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - sz / 2, e.y - sz / 2, sz, sz);
    }
  }
  ctx.globalAlpha = 1;

  // Void Rifts (Bold Ink + Cel inner fissure)
  for (let i = 0; i < rt.voidRifts.length; i++) {
    const r = rt.voidRifts[i];
    const sz = Math.max(1, Number.isFinite(r.size) ? r.size : 10);
    if (r.x + sz + 24 < vMinX || r.x - sz - 24 > vMaxX || r.y + sz + 24 < vMinY || r.y - sz - 24 > vMaxY) continue;
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.beginPath();
    ctx.arc(r.x, r.y, sz, 0, Math.PI * 2);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Energy Waves (Bold Ink Shock Ring + Cel Highlight + Golden-Celestial Star-Rings & Zodiac Nodes)
  for (let i = 0; i < rt.energyWaves.length; i++) {
    const w = rt.energyWaves[i];
    const wr = Math.max(1, Number.isFinite(w.radius) ? w.radius : 10);
    if (w.x + wr + 32 < vMinX || w.x - wr - 32 > vMaxX || w.y + wr + 32 < vMinY || w.y - wr - 32 > vMaxY) continue;
    const wPal = w.effectId ? getSkillEffectPalette(w.effectId, now) : null;
    const isZodiacWave = isZodiacEffect(w.effectId);
    ctx.globalAlpha = Math.max(0, w.alpha);
    ctx.beginPath();
    ctx.arc(w.x, w.y, wr, 0, Math.PI * 2);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 8.5;
    ctx.stroke();
    ctx.strokeStyle = wPal ? wPal.primary : w.color;
    ctx.lineWidth = 4.8;
    ctx.stroke();
    if (wPal) {
      ctx.strokeStyle = wPal.secondary;
      ctx.globalAlpha = Math.max(0, w.alpha * 0.78);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, Math.max(1, wr * 0.85), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isZodiacWave && wPal && wr > 14) {
      // Celestial star-ring vertices around expanding wave
      const starNodes = highLoad ? 4 : 8;
      for (let sn = 0; sn < starNodes; sn++) {
        const sa = now / 420 + (sn * Math.PI * 2) / starNodes;
        drawZodiacStar(
          ctx,
          w.x + Math.cos(sa) * wr,
          w.y + Math.sin(sa) * wr,
          sn % 2 === 0 ? 5.6 : 3.8,
          0,
          wPal.core,
          '#020617'
        );
      }
    } else if (isSecretEffect(w.effectId) && wPal && wr > 14) {
      for (let z = 0; z < 4; z++) {
        const za = now / 360 + (z * Math.PI) / 2;
        drawSecretEffectMotif(
          ctx,
          w.effectId,
          w.x + Math.cos(za) * wr,
          w.y + Math.sin(za) * wr,
          8.5,
          za,
          now,
          wPal.primary,
          wPal.secondary,
          wPal.core
        );
      }
    }
  }
  ctx.globalAlpha = 1;

  // Hollow Beams (Bold-Inked Celestial Pillars + Zodiac Targeting Constellation Sigil)
  for (let i = 0; i < rt.hollowBeams.length; i++) {
    const hb = rt.hollowBeams[i];
    if (
      hb.x + hb.radius + 32 < vMinX ||
      hb.x - hb.radius - 32 > vMaxX ||
      hb.y + hb.radius + 32 < vMinY ||
      hb.y - 470 > vMaxY
    ) {
      continue;
    }
    const frac = Math.max(0, Math.min(1, hb.timer / (hb.maxTimer || 1)));
    const hbPal = hb.effectId ? getSkillEffectPalette(hb.effectId, now) : null;
    const isZodiacBeam = isZodiacEffect(hb.effectId);
    const beamColor = hbPal ? hbPal.primary : hb.color || '#fde047';
    const coreColor = hbPal ? hbPal.core : '#ffffff';
    const halfW = Math.max(6, hb.radius * (0.42 + 0.58 * frac));
    const beamTop = hb.y - 460;

    ctx.save();
    ctx.globalAlpha = frac * 0.28;
    ctx.fillStyle = beamColor;
    ctx.fillRect(hb.x - halfW, beamTop, halfW * 2, 460);

    ctx.globalAlpha = frac * 0.14;
    ctx.fillStyle = coreColor;
    ctx.fillRect(hb.x - halfW * 0.35, beamTop, halfW * 0.7, 460);

    ctx.globalAlpha = Math.min(1, frac * 1.15);
    ctx.beginPath();
    ctx.moveTo(hb.x - halfW, beamTop);
    ctx.lineTo(hb.x - halfW, hb.y);
    ctx.moveTo(hb.x + halfW, beamTop);
    ctx.lineTo(hb.x + halfW, hb.y);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hb.x - halfW * 0.82, beamTop);
    ctx.lineTo(hb.x - halfW * 0.82, hb.y);
    ctx.moveTo(hb.x + halfW * 0.82, beamTop);
    ctx.lineTo(hb.x + halfW * 0.82, hb.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(hb.x, hb.y, hb.radius * (1.15 - frac * 0.2), hb.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(hb.x, hb.y, halfW * 0.75, halfW * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (isZodiacBeam && hbPal) {
      // Exact Zodiac constellation targeting sigil painted in ground perspective beneath the target
      ctx.save();
      ctx.translate(hb.x, hb.y);
      ctx.scale(1, 0.46);
      drawZodiacConstellation(ctx, hb.effectId, 0, 0, hb.radius * 0.96, now / 620, Math.min(1, frac * 1.1), now, {
        showBackdropDisc: true,
        showEmblem: true,
        showOuterRing: true,
      });
      ctx.restore();

      // Twinkling starlight pillar sparks ascending the prism beam
      for (let st = 0; st < 5; st++) {
        const sy = hb.y - ((now / 3.2 + st * 85) % 340);
        const sx = hb.x + Math.sin(st * 2.1 + now / 180) * (halfW * 0.52);
        drawZodiacStar(ctx, sx, sy, 4.4, now / 170 + st, coreColor, '#020617');
      }
    } else if (isSecretEffect(hb.effectId) && hbPal) {
      drawSecretEffectMotif(
        ctx,
        hb.effectId,
        hb.x,
        hb.y,
        12 * frac + 4,
        now / 240,
        now,
        hbPal.primary,
        hbPal.secondary,
        coreColor
      );
    }
    ctx.restore();
  }

  // Comic Slashes (Bold-Inked anime strike lines)
  for (let i = 0; i < rt.comicSlashes.length; i++) {
    const slash = rt.comicSlashes[i];
    const ex = slash.x + Math.cos(slash.angle) * slash.length;
    const ey = slash.y + Math.sin(slash.angle) * slash.length;
    if (
      Math.max(slash.x, ex) + 24 < vMinX ||
      Math.min(slash.x, ex) - 24 > vMaxX ||
      Math.max(slash.y, ey) + 24 < vMinY ||
      Math.min(slash.y, ey) - 24 > vMaxY
    ) {
      continue;
    }
    ctx.globalAlpha = slash.alpha;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(slash.x, slash.y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = slash.thickness + 3;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = slash.thickness;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Floating Combat Text (skip expensive text stroking during dense bullet/text storms)
  if (!hudSettings?.hideFloatingText && rt.floatingTexts.length > 0) {
    ctx.textAlign = 'center';
    const lightText = rt.floatingTexts.length > 10 || rt.bossProjectiles.length > 60 || pDensity === 'low';
    for (let i = 0; i < rt.floatingTexts.length; i++) {
      const f = rt.floatingTexts[i];
      if (f.x + 140 < vMinX || f.x - 140 > vMaxX || f.y + 40 < vMinY || f.y - 40 > vMaxY) continue;
      const fx = Math.round(f.x);
      const fy = Math.round(f.y);
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.font = `bold ${Math.round(10 * f.scale)}px "Press Start 2P", monospace`;
      if (!lightText) {
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 4;
        ctx.strokeText(f.text, fx, fy);
      }
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fx, fy);
    }
    ctx.globalAlpha = 1;
  }

  // Mobile MLBB-style directional skill aim reticle in world space
  if (mobileSkillAim) {
    const targetId = viewerPlayerId ?? 1;
    const ap = rt.players.find((pl) => pl.id === targetId && pl.state === 'alive');
    if (ap) {
      const px = ap.x + ap.size / 2;
      const py = ap.y + ap.size / 2;
      const range = 250;
      const col = mobileSkillAim.canceling ? '#ef4444' : mobileSkillAim.color || '#38bdf8';

      ctx.save();
      // Subtle outer skill range ring
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_8_7);
      ctx.beginPath();
      ctx.arc(px, py, range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(DASH_EMPTY);

      // Directional lane rotated to mobile aim angle
      ctx.translate(px, py);
      ctx.rotate(mobileSkillAim.angle);

      const laneHalfW = 20;
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(16, -laneHalfW);
      ctx.lineTo(range - 18, -laneHalfW);
      ctx.lineTo(range + 6, 0);
      ctx.lineTo(range - 18, laneHalfW);
      ctx.lineTo(16, laneHalfW);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Center aim line + tip chevron
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(range - 6, 0);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(range, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Whole-party Recall Relic Crafting & Recall Channeling World-Space Animations
  if ((rt.recallCraftAnimTimer || 0) > 0 || (rt.recallChannelTimer || 0) > 0) {
    const activeParty = rt.players.filter((pl) => pl.state !== 'spectator');
    if ((rt.recallCraftAnimTimer || 0) > 0) {
      const tNorm = Math.max(0, Math.min(1, rt.recallCraftAnimTimer / 2.6));
      const fade = Math.min(1, tNorm * 2.2) * Math.min(1, (1 - tNorm) * 4 + 0.35);
      ctx.save();
      // Party resonance tethers from host/center across whole party
      if (activeParty.length > 1) {
        const host = activeParty.find((p) => p.id === 1) || activeParty[0];
        const hx = host.x + host.size / 2;
        const hy = host.y + host.size / 2;
        ctx.globalAlpha = 0.55 * fade;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.setLineDash(DASH_7_5);
        ctx.lineDashOffset = -(now / 20);
        for (const pl of activeParty) {
          if (pl.id === host.id) continue;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(pl.x + pl.size / 2, pl.y + pl.size / 2);
          ctx.stroke();
        }
        ctx.setLineDash(DASH_EMPTY);
      }
      for (const pl of activeParty) {
        const px = pl.x + pl.size / 2;
        const py = pl.y + pl.size / 2;
        const rot = now / 260;
        const ringR = 38 + Math.sin(now / 120) * 4;
        ctx.globalAlpha = 0.85 * fade;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px, py, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = rot + (k * Math.PI) / 3;
          const vx = px + Math.cos(a) * (ringR + 8);
          const vy = py + Math.sin(a) * (ringR + 8);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();

        // Floating forged diamond above each party member
        const dy = py - 44 - (1 - tNorm) * 16;
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, dy - 10);
        ctx.lineTo(px + 8, dy);
        ctx.lineTo(px, dy + 10);
        ctx.lineTo(px - 8, dy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if ((rt.recallChannelTimer || 0) > 0) {
      const maxT = Math.max(0.1, rt.recallChannelMax || 2.4);
      const prog = Math.max(0, Math.min(1, 1 - rt.recallChannelTimer / maxT));
      ctx.save();
      if (activeParty.length > 1) {
        const host = activeParty.find((p) => p.id === 1) || activeParty[0];
        const hx = host.x + host.size / 2;
        const hy = host.y + host.size / 2;
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.6;
        ctx.setLineDash(DASH_8_7);
        ctx.lineDashOffset = -(now / 15);
        for (const pl of activeParty) {
          if (pl.id === host.id) continue;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(pl.x + pl.size / 2, pl.y + pl.size / 2);
          ctx.stroke();
        }
        ctx.setLineDash(DASH_EMPTY);
      }
      for (const pl of activeParty) {
        const px = pl.x + pl.size / 2;
        const py = pl.y + pl.size / 2;
        const baseR = 32 + prog * 18;
        const beamH = 120 + prog * 280;

        // Vertical warp beam
        ctx.globalAlpha = 0.22 + prog * 0.28;
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(px - baseR * 0.52, py - beamH, baseR * 1.04, beamH);
        ctx.globalAlpha = 0.35 + prog * 0.4;
        ctx.fillStyle = '#ecfeff';
        ctx.fillRect(px - baseR * 0.18, py - beamH, baseR * 0.36, beamH);

        // Ground swirling portal rings
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(px, py + 12, baseR, baseR * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          px,
          py + 12 - prog * 28,
          baseR * 0.72,
          baseR * 0.3,
          0,
          now / 160,
          now / 160 + Math.PI * 1.4
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // End world-space camera transform; draw screen-space overlays & cinematics fixed to viewport
  ctx.restore();

  // Screen-space Whole-Party Recall Banners
  if ((rt.recallCraftAnimTimer || 0) > 0) {
    const a = Math.min(1, rt.recallCraftAnimTimer * 1.6);
    const usedShards = Math.max(1, Math.min(RECALL_SHARDS_REQUIRED, rt.recallCraftShardsUsed ?? RECALL_SHARDS_REQUIRED));
    const isUnstableCraft = usedShards < RECALL_SHARDS_REQUIRED;
    const yieldPct = Math.round(computeRecallYieldMultiplier(usedShards) * 100);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = isUnstableCraft ? 'rgba(32, 16, 8, 0.9)' : 'rgba(8, 22, 36, 0.86)';
    ctx.strokeStyle = isUnstableCraft ? '#f59e0b' : '#fde047';
    ctx.lineWidth = 2;
    const bw = Math.min(480, viewW - 32);
    const bx = viewW / 2 - bw / 2;
    const by = 68;
    ctx.fillRect(bx, by, bw, 46);
    ctx.strokeRect(bx, by, bw, 46);
    ctx.textAlign = 'center';
    ctx.fillStyle = isUnstableCraft ? '#fbbf24' : '#22d3ee';
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.fillText(
      isUnstableCraft ? `◈ UNSTABLE RELIC FORGED (${yieldPct}%)!` : '◈ RECALL RELIC FORGED!',
      viewW / 2,
      by + 20
    );
    ctx.fillStyle = isUnstableCraft ? '#fda4af' : '#fef08a';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillText(
      isUnstableCraft
        ? `${(rt.recallCraftInitiatorName || 'HOST').toUpperCase()} USED ${usedShards}/${RECALL_SHARDS_REQUIRED} SHARDS (${yieldPct}% LOOT & SOULS)`
        : `${(rt.recallCraftInitiatorName || 'HOST').toUpperCase()} COMBINED ${RECALL_SHARDS_REQUIRED} SHARDS FOR THE PARTY`,
      viewW / 2,
      by + 37
    );
    ctx.restore();
  }

  if ((rt.recallChannelTimer || 0) > 0) {
    const maxT = Math.max(0.1, rt.recallChannelMax || 2.4);
    const prog = Math.max(0, Math.min(1, 1 - rt.recallChannelTimer / maxT));
    const yieldPct = Math.round((rt.extractionLootMultiplier ?? 1) * 100);
    const isUnstableRecall = yieldPct < 100;
    ctx.save();
    ctx.fillStyle = isUnstableRecall
      ? `rgba(180, 83, 9, ${0.12 + prog * 0.25})`
      : `rgba(14, 116, 144, ${0.12 + prog * 0.25})`;
    ctx.fillRect(0, 0, viewW, viewH);
    const bw = Math.min(430, viewW - 36);
    const bx = viewW / 2 - bw / 2;
    const by = viewH - 126;
    const bh = isUnstableRecall ? 64 : 52;
    ctx.fillStyle = 'rgba(6, 15, 28, 0.9)';
    ctx.strokeStyle = isUnstableRecall ? '#f59e0b' : '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.textAlign = 'center';
    ctx.fillStyle = isUnstableRecall ? '#fbbf24' : '#67e8f9';
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.fillText(`RECALLING PARTY (${rt.recallChannelTimer.toFixed(1)}s)`, viewW / 2, by + 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx + 18, by + 32, bw - 36, 10);
    ctx.fillStyle = isUnstableRecall ? '#f59e0b' : '#22d3ee';
    ctx.fillRect(bx + 18, by + 32, (bw - 36) * prog, 10);
    if (isUnstableRecall) {
      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText(`UNSTABLE RELIC: ${yieldPct}% LOOT & SOULS`, viewW / 2, by + 56);
    }
    ctx.restore();
  }

  // Off-screen directional waypoint indicators for Blade Orbs, Relics, Medkits, and Torii Shrines
  drawDirectionalIndicators(ctx, rt, now, cam, viewerPlayerId, hudSettings);

  if (rt.isBossLevel && rt.boss.state === 'dead') {
    const deadBarH = Math.round(Math.min(1, rt.bossDeadTimer / 0.45) * 44);
    ctx.fillStyle = '#020106';
    ctx.fillRect(0, 0, viewW, deadBarH);
    ctx.fillRect(0, viewH - deadBarH, viewW, deadBarH);

    // Reveal triumphant Souls-style banner once core overload peaks (1.2s -> 4.2s)
    if (rt.bossDeadTimer >= 1.2) {
      const revealAlpha = Math.min(1, (rt.bossDeadTimer - 1.2) / 0.65);
      const bannerTitle =
        rt.bossType === 'mecha'
          ? 'DREADNOUGHT OBLITERATED'
          : rt.bossType === 'void'
          ? 'RIFT SOVEREIGN BANISHED'
          : rt.bossType === 'eclipse'
          ? 'THE ECLIPSE SHATTERED'
          : rt.bossType === 'invader'
          ? 'DREAD WARDEN REPELLED'
          : 'DEMON SHOGUN FELLED';
      const bannerCol =
        rt.bossType === 'mecha'
          ? '#7dd3fc'
          : rt.bossType === 'void'
          ? '#e879f9'
          : rt.bossType === 'eclipse'
          ? '#fde047'
          : rt.bossType === 'invader'
          ? '#fb7185'
          : '#fb923c';

      ctx.save();
      ctx.globalAlpha = revealAlpha;
      const bgGrad = ctx.createLinearGradient(0, viewH / 2 - 48, 0, viewH / 2 + 48);
      bgGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      bgGrad.addColorStop(0.25, 'rgba(0, 0, 0, 0.82)');
      bgGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.82)');
      bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, viewH / 2 - 48, viewW, 96);

      ctx.strokeStyle = `${bannerCol}99`;
      ctx.lineWidth = 2;
      const lineSpread = Math.min(viewW * 0.25, 120 + (1 - revealAlpha) * 140);
      ctx.beginPath();
      ctx.moveTo(lineSpread, viewH / 2 - 36);
      ctx.lineTo(viewW - lineSpread, viewH / 2 - 36);
      ctx.moveTo(lineSpread, viewH / 2 + 36);
      ctx.lineTo(viewW - lineSpread, viewH / 2 + 36);
      ctx.stroke();

      const titleFontPx = viewW < 640 ? 22 : 34;
      ctx.font = `bold ${titleFontPx}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5;
      ctx.strokeText(bannerTitle, viewW / 2, viewH / 2 + 10);
      ctx.fillStyle = bannerCol;
      ctx.fillText(bannerTitle, viewW / 2, viewH / 2 + 10);
      ctx.restore();
    }
  }

  if (!disableFlashes && rt.warningFlash > 0) {
    ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.22, rt.warningFlash * 0.55)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Distinct Per-Boss 8-Second Anime / Movie Villain Cinematic Entrance Overlays
  if (rt.isBossLevel && rt.boss.state === 'comic_intro') {
    const b = rt.boss;
    const totalIntro = rt.bossType === 'invader' ? 4.5 : 7.4;
    const elapsed = Math.max(0, totalIntro - b.stateTimer);
    const barEase =
      elapsed < 0.45 ? elapsed / 0.45 : b.stateTimer < 0.35 ? Math.max(0, b.stateTimer / 0.35) : 1;
    const barH = Math.round(50 * barEase);

    if (rt.bossType === 'mecha') {
      // MECHA: Cybernetic Military Radar HUD Lockdown & Diagonal Hazard Dossier
      ctx.fillStyle = 'rgba(2, 8, 18, 0.25)';
      ctx.fillRect(0, 0, viewW, viewH);

      // Sweeping sonar scanline
      const scanY = (elapsed * 290) % viewH;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(0, scanY, viewW, 6);

      // Tactical corner brackets
      ctx.strokeStyle = b.entryPhase >= 2 ? 'rgba(239, 68, 68, 0.72)' : 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 3;
      const m = 24;
      const bl = 36;
      ctx.beginPath();
      ctx.moveTo(m, m + bl); ctx.lineTo(m, m); ctx.lineTo(m + bl, m);
      ctx.moveTo(viewW - m - bl, m); ctx.lineTo(viewW - m, m); ctx.lineTo(viewW - m, m + bl);
      ctx.moveTo(m, viewH - m - bl); ctx.lineTo(m, viewH - m); ctx.lineTo(m + bl, viewH - m);
      ctx.moveTo(viewW - m - bl, viewH - m); ctx.lineTo(viewW - m, viewH - m); ctx.lineTo(viewW - m, viewH - m - bl);
      ctx.stroke();

      if (b.entryPhase < 3) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('TARGET LOCK // ORBITAL DROP IMMINENT', 34, 48);
      }

      ctx.fillStyle = '#020611';
      ctx.fillRect(0, 0, viewW, barH);
      ctx.fillRect(0, viewH - barH, viewW, barH);

      if (rt.bossNameReveal) {
        const vDef = getBossVariantDef('mecha', b.variantId);
        const boxTop = viewH - 182;
        const padX = Math.min(40, Math.round(viewW * 0.04));
        const slant = Math.min(46, Math.round(viewW * 0.05));
        ctx.fillStyle = 'rgba(4, 12, 24, 0.92)';
        ctx.beginPath();
        ctx.moveTo(padX, boxTop + 114);
        ctx.lineTo(padX + slant, boxTop);
        ctx.lineTo(viewW - padX, boxTop);
        ctx.lineTo(viewW - padX - slant, boxTop + 114);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = vDef.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const txLeft = padX + slant + 24;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`UNIT-01 // ${vDef.shortName} · ${vDef.subtitle.toUpperCase()}`, txLeft, boxTop + 24);

        ctx.fillStyle = '#f8fafc';
        ctx.font = `bold ${viewW < 640 ? 24 : 36}px "Cinzel", Georgia, serif`;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.strokeText('IRON DESTROYER', txLeft, boxTop + 62);
        ctx.fillText('IRON DESTROYER', txLeft, boxTop + 62);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`RECOMMENDED GEAR: ${vDef.suggestedLabel.toUpperCase()}`, txLeft, boxTop + 88);

        ctx.fillStyle = '#bae6fd';
        ctx.font = 'italic 11px "JetBrains Mono", monospace';
        ctx.fillText('“TARGET ACQUIRED. INITIATING ORBITAL ANNIHILATION.”', txLeft, boxTop + 106);
      }
    } else if (rt.bossType === 'void') {
      // VOID: Reality Fracture Vignette -> Sudden Darkness Stare -> Ghostly Echo Cut-In
      const blackoutAlpha = b.entryPhase === 2 ? 0.54 : 0.36;
      const vig = ctx.createRadialGradient(viewW / 2, viewH * 0.44, b.entryPhase === 2 ? 95 : 145, viewW / 2, viewH * 0.46, Math.max(viewW, viewH) * 0.74);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, `rgba(6, 1, 14, ${blackoutAlpha})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.strokeStyle = b.entryPhase >= 3 ? 'rgba(232, 121, 249, 0.55)' : 'rgba(168, 85, 247, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 80); ctx.lineTo(95, 130); ctx.lineTo(65, 195); ctx.lineTo(155, 235);
      ctx.moveTo(viewW, 110); ctx.lineTo(viewW - 105, 165); ctx.lineTo(viewW - 70, 225);
      ctx.moveTo(viewW - 160, viewH); ctx.lineTo(viewW - 120, viewH - 95);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#040009';
      ctx.fillRect(0, 0, viewW, barH);
      ctx.fillRect(0, viewH - barH, viewW, barH);

      if (rt.bossNameReveal) {
        const vDef = getBossVariantDef('void', b.variantId);
        const ty = viewH - 132;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.font = `bold ${viewW < 640 ? 28 : 40}px "Cinzel", Georgia, serif`;
        ctx.fillText('VOID PHANTOM', viewW / 2 - 4, ty - 2);

        ctx.fillStyle = '#f5d0fe';
        ctx.strokeStyle = '#090212';
        ctx.lineWidth = 5;
        ctx.strokeText('VOID PHANTOM', viewW / 2, ty);
        ctx.fillText('VOID PHANTOM', viewW / 2, ty);

        ctx.fillStyle = '#c084fc';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`${vDef.shortName} · ${vDef.subtitle.toUpperCase()}`, viewW / 2, ty - 42);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`RECOMMENDED GEAR: ${vDef.suggestedLabel.toUpperCase()}`, viewW / 2, ty + 24);

        ctx.fillStyle = '#e7e5e4';
        ctx.font = 'italic 11px "JetBrains Mono", monospace';
        ctx.fillText('“STEP INTO THE RIFT... AND BE UNMADE.”', viewW / 2, ty + 44);
      }
    } else if (rt.bossType === 'oni') {
      // ONI: Blood-Moon Crimson Vignette + Japanese War-Scroll Kanji Crest & Ink Ribbon
      const vig = ctx.createRadialGradient(viewW / 2, viewH * 0.45, 140, viewW / 2, viewH * 0.48, Math.max(viewW, viewH) * 0.74);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(24, 3, 2, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      if (b.entryPhase >= 3) {
        ctx.save();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.38)';
        ctx.lineWidth = 2.5;
        const cxS = viewW / 2;
        const cyS = viewH * 0.42;
        for (let s = 0; s < 24; s++) {
          const ang = (s / 24) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cxS + Math.cos(ang) * 240, cyS + Math.sin(ang) * 240);
          ctx.lineTo(cxS + Math.cos(ang) * 680, cyS + Math.sin(ang) * 680);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = '#090201';
      ctx.fillRect(0, 0, viewW, barH);
      ctx.fillRect(0, viewH - barH, viewW, barH);

      if (rt.bossNameReveal) {
        const vDef = getBossVariantDef('oni', b.variantId);
        const boxTop = viewH - 180;
        ctx.fillStyle = 'rgba(18, 4, 2, 0.92)';
        ctx.fillRect(0, boxTop, viewW, 114);
        ctx.strokeStyle = vDef.accent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-4, boxTop, viewW + 8, 114);

        const stampX = Math.max(24, Math.round(viewW * 0.06));
        ctx.fillStyle = '#991b1b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.fillRect(stampX, boxTop + 18, 76, 76);
        ctx.strokeRect(stampX, boxTop + 18, 76, 76);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 34px serif';
        ctx.textAlign = 'center';
        ctx.fillText('鬼', stampX + 38, boxTop + 68);

        const txLeft = stampX + 96;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fb923c';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`${vDef.shortName} · ${vDef.subtitle.toUpperCase()}`, txLeft, boxTop + 24);

        ctx.fillStyle = '#fef3c7';
        ctx.font = `bold ${viewW < 640 ? 26 : 38}px "Cinzel", Georgia, serif`;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.strokeText('YAMATA-ONI', txLeft, boxTop + 62);
        ctx.fillText('YAMATA-ONI', txLeft, boxTop + 62);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`RECOMMENDED GEAR: ${vDef.suggestedLabel.toUpperCase()}`, txLeft, boxTop + 86);

        ctx.fillStyle = '#fed7aa';
        ctx.font = 'italic 11px "JetBrains Mono", monospace';
        ctx.fillText('“EIGHT SERPENTS HUNGER. PROVE YOUR BLADE, MORTAL.”', txLeft, boxTop + 104);
      }
    } else if (rt.bossType === 'eclipse') {
      // ECLIPSE: Twin Solar-Gold (Left) & Lunar-Cyan (Right) Aura Convergence + Royal Centerpiece
      const leftGlow = ctx.createLinearGradient(0, 0, viewW * 0.45, 0);
      leftGlow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
      leftGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, viewW * 0.45, viewH);

      const rightGlow = ctx.createLinearGradient(viewW * 0.55, 0, viewW, 0);
      rightGlow.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rightGlow.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(viewW * 0.55, 0, viewW * 0.45, viewH);

      ctx.fillStyle = '#03020a';
      ctx.fillRect(0, 0, viewW, barH);
      ctx.fillRect(0, viewH - barH, viewW, barH);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, barH); ctx.lineTo(viewW / 2, barH);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath();
      ctx.moveTo(viewW / 2, barH); ctx.lineTo(viewW, barH);
      ctx.stroke();

      if (rt.bossNameReveal) {
        const vDef = getBossVariantDef('eclipse', b.variantId);
        const boxTop = viewH - 182;
        const padX = Math.min(64, Math.round(viewW * 0.06));
        ctx.fillStyle = 'rgba(6, 5, 16, 0.9)';
        ctx.fillRect(padX, boxTop, viewW - padX * 2, 118);

        const gradBorder = ctx.createLinearGradient(padX, 0, viewW - padX, 0);
        gradBorder.addColorStop(0, '#fbbf24');
        gradBorder.addColorStop(0.5, '#ffffff');
        gradBorder.addColorStop(1, '#38bdf8');
        ctx.strokeStyle = gradBorder;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(padX, boxTop, viewW - padX * 2, 118);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`${vDef.shortName} · ${vDef.subtitle.toUpperCase()}`, viewW / 2, boxTop + 22);

        ctx.font = `bold ${viewW < 640 ? 24 : 36}px "Cinzel", Georgia, serif`;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.strokeText('SOLARIS & LUNARIS', viewW / 2, boxTop + 62);
        ctx.fillStyle = gradBorder;
        ctx.fillText('SOLARIS & LUNARIS', viewW / 2, boxTop + 62);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(`RECOMMENDED GEAR: ${vDef.suggestedLabel.toUpperCase()}`, viewW / 2, boxTop + 86);

        ctx.fillStyle = '#e7e5e4';
        ctx.font = 'italic 11px "JetBrains Mono", monospace';
        ctx.fillText('“SUN AND MOON CONVERGE. ENDURE OR BE OBLITERATED.”', viewW / 2, boxTop + 106);
      }
    } else if (rt.bossType === 'invader') {
      // INVADER: Crimson Lockdown Vignette + Ambush Warning Frame
      ctx.fillStyle = 'rgba(42, 4, 16, 0.28)';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.fillStyle = '#090205';
      ctx.fillRect(0, 0, viewW, barH);
      ctx.fillRect(0, viewH - barH, viewW, barH);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, barH); ctx.lineTo(viewW, barH);
      ctx.moveTo(0, viewH - barH); ctx.lineTo(viewW, viewH - barH);
      ctx.stroke();

      if (rt.bossNameReveal) {
        const boxTop = viewH - 180;
        const padX = Math.min(48, Math.round(viewW * 0.05));
        ctx.fillStyle = 'rgba(18, 3, 9, 0.92)';
        ctx.fillRect(padX, boxTop, viewW - padX * 2, 114);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(padX, boxTop, viewW - padX * 2, 114);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fda4af';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText('FLOOR INVADER // ANTI-GREED EXECUTIONER', viewW / 2, boxTop + 22);

        ctx.font = `bold ${viewW < 640 ? 22 : 34}px "Cinzel", Georgia, serif`;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.strokeText('DREAD WARDEN KRAX', viewW / 2, boxTop + 60);
        ctx.fillStyle = '#fb7185';
        ctx.fillText('DREAD WARDEN KRAX', viewW / 2, boxTop + 60);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText('SLICE BOUNCING WARD DRONES WITH BLADE ORBS TO UNLOCK SKILLS!', viewW / 2, boxTop + 86);

        ctx.fillStyle = '#fecdd3';
        ctx.font = 'italic 11px "JetBrains Mono", monospace';
        ctx.fillText('“TOO MUCH LOOT, MORTAL. YOUR FLOOR RUN ENDS HERE.”', viewW / 2, boxTop + 104);
      }
    }
  }

  if (rt.fadeOpacity > 0) {
    ctx.fillStyle = `rgba(2, 0, 10, ${rt.fadeOpacity})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  if (!disableFlashes && rt.freezeTime > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
