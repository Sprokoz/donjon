import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, FastForward, FlaskConical, Lock, PackageOpen, Sparkles, Store, Wind, X } from 'lucide-react';
import { HERO_CLASSES, MAX_INVENTORY_SLOTS, MobileSkillAimState, PlayerHudState, WEAPONS_CATALOG } from '../game/types';
import { soundEngine } from '../game/soundEngine';

interface MobileControlsProps {
  p1: PlayerHudState;
  playerColor: string;
  isOnlineCampaign?: boolean;
  compact?: boolean;
  showSkipIntro?: boolean;
  onMoveChange: (x: number, y: number) => void;
  onDashChange: (pressed: boolean) => void;
  onAbilityChange: (pressed: boolean) => void;
  onSkillSlotChange?: (slot: 2 | 3 | 4, pressed: boolean) => void;
  onSkillAimChange?: (aim: MobileSkillAimState | null) => void;
  onAimedSkillRelease?: (slot: 1 | 2 | 3 | 4, aimAngle?: number) => void;
  onUsePotion?: () => void;
  onOpenInventory?: () => void;
  onOpenShop?: () => void;
  onOpenChest?: (chestId: number) => void;
  onSkipIntro?: () => void;
}

interface ActiveAimOverlay {
  slot: 1 | 2 | 3 | 4;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
  dragged: boolean;
  canceling: boolean;
  cancelX: number;
  cancelY: number;
}

const AIM_DRAG_DEADZONE = 11;
const AIM_WHEEL_RADIUS = 38;
const CANCEL_HIT_RADIUS = 36;

export const MobileControls: React.FC<MobileControlsProps> = ({
  p1,
  playerColor,
  isOnlineCampaign = false,
  compact = false,
  showSkipIntro = false,
  onMoveChange,
  onDashChange,
  onAbilityChange,
  onSkillSlotChange,
  onSkillAimChange,
  onAimedSkillRelease,
  onUsePotion,
  onOpenInventory,
  onOpenShop,
  onOpenChest,
  onSkipIntro,
}) => {
  const clsDef = HERO_CLASSES.find((c) => c.id === p1.heroClass);
  const weaponDef =
    isOnlineCampaign && p1.weapon !== 'none'
      ? WEAPONS_CATALOG.find((w) => w.id === p1.weapon)
      : undefined;
  const skillColor = isOnlineCampaign ? weaponDef?.accent || '#71717a' : clsDef?.accent || '#f59e0b';
  const skillsList = isOnlineCampaign ? weaponDef?.skills || [] : clsDef?.skills || [];
  const skillCaption = isOnlineCampaign
    ? weaponDef
      ? weaponDef.skills[0].shortName
      : 'INTERACT'
    : clsDef?.skills[0].shortName || 'SKILL';

  const stickPointerIdRef = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const dashPointerIdRef = useRef<number | null>(null);
  const interactPointerIdRef = useRef<number | null>(null);
  const aimSessionRef = useRef<{
    pointerId: number;
    slot: 1 | 2 | 3 | 4;
    originX: number;
    originY: number;
    dragged: boolean;
    angle: number;
    canceling: boolean;
    cancelX: number;
    cancelY: number;
  } | null>(null);

  const [stickOrigin, setStickOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dashPressed, setDashPressed] = useState(false);
  const [pressedSlots, setPressedSlots] = useState<Record<number, boolean>>({});
  const [activeAim, setActiveAim] = useState<ActiveAimOverlay | null>(null);
  const [flashGen, setFlashGen] = useState<Record<string, number>>({});
  const [flashActive, setFlashActive] = useState<Record<string, boolean>>({});
  const flashTimersRef = useRef<Record<string, number>>({});
  const prevCdRef = useRef<{ weapon: string; dash: number; skills: number[] }>({
    weapon: p1.weapon,
    dash: 0,
    skills: [0, 0, 0, 0],
  });

  const maxRadius = compact ? 38 : 46;
  const padRadius = compact ? 54 : 62;

  const resetAllInputs = () => {
    stickPointerIdRef.current = null;
    stickOriginRef.current = null;
    dashPointerIdRef.current = null;
    interactPointerIdRef.current = null;
    aimSessionRef.current = null;
    setStickOrigin(null);
    setKnobOffset({ x: 0, y: 0 });
    setDashPressed(false);
    setPressedSlots({});
    setActiveAim(null);
    onSkillAimChange?.(null);
    onMoveChange(0, 0);
    onDashChange(false);
    onAbilityChange(false);
    onSkillSlotChange?.(2, false);
    onSkillSlotChange?.(3, false);
    onSkillSlotChange?.(4, false);
  };

  useEffect(() => {
    window.addEventListener('blur', resetAllInputs);
    return () => {
      for (const tid of Object.values(flashTimersRef.current)) {
        window.clearTimeout(tid);
      }
      flashTimersRef.current = {};
      window.removeEventListener('blur', resetAllInputs);
      onSkillAimChange?.(null);
      onMoveChange(0, 0);
      onDashChange(false);
      onAbilityChange(false);
      onSkillSlotChange?.(2, false);
      onSkillSlotChange?.(3, false);
      onSkillSlotChange?.(4, false);
    };
  }, []);

  const triggerMobileFlash = (key: string) => {
    setFlashGen((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
    setFlashActive((prev) => ({ ...prev, [key]: true }));
    if (flashTimersRef.current[key]) {
      window.clearTimeout(flashTimersRef.current[key]);
    }
    flashTimersRef.current[key] = window.setTimeout(() => {
      setFlashActive((prev) => ({ ...prev, [key]: false }));
      delete flashTimersRef.current[key];
    }, 680);
  };

  useEffect(() => {
    const prev = prevCdRef.current;
    const curDash = p1.dashCooldownExact ?? p1.dashCooldown ?? 0;
    const curSkills = [0, 1, 2, 3].map(
      (idx) => p1.skillCooldownsExact?.[idx] ?? p1.skillCooldowns?.[idx] ?? 0
    );
    if (prev.dash > 0.05 && curDash <= 0 && p1.dashReady) {
      triggerMobileFlash('dash');
    }
    if (prev.weapon !== p1.weapon) {
      prev.weapon = p1.weapon;
    } else {
      for (let idx = 0; idx < 4; idx++) {
        const slot = idx + 1;
        const learnedArr = p1.weapon !== 'none' ? p1.learnedSkills?.[p1.weapon] || [1] : [];
        const unlocked = isOnlineCampaign
          ? p1.weapon !== 'none' && (slot === 1 || learnedArr.includes(slot))
          : (p1.unlockedSkillTier || 1) >= slot;
        if (unlocked && prev.skills[idx] > 0.05 && curSkills[idx] <= 0) {
          triggerMobileFlash(`s${slot}`);
        }
      }
    }
    prevCdRef.current = { weapon: p1.weapon, dash: curDash, skills: curSkills };
  }, [
    p1.weapon,
    p1.dashReady,
    p1.dashCooldown,
    p1.dashCooldownExact,
    p1.skillCooldowns,
    p1.skillCooldownsExact,
    p1.unlockedSkillTier,
    isOnlineCampaign,
  ]);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const origin = stickOriginRef.current;
    if (!origin) return;
    const dx = clientX - origin.x;
    const dy = clientY - origin.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 6) {
      setKnobOffset({ x: 0, y: 0 });
      onMoveChange(0, 0);
      return;
    }

    const clamped = Math.min(dist, maxRadius);
    const nx = dx / dist;
    const ny = dy / dist;
    setKnobOffset({ x: nx * clamped, y: ny * clamped });
    onMoveChange(nx, ny);
  };

  const handleLeftZoneDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    soundEngine.unlock();
    if (stickPointerIdRef.current !== null) return;
    stickPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues
    }
    const vw = typeof window !== 'undefined' ? window.innerWidth : 900;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 600;
    const ox = Math.max(padRadius + 10, Math.min(vw * 0.48 - padRadius * 0.5, e.clientX));
    const oy = Math.max(76 + padRadius, Math.min(vh - padRadius - 12, e.clientY));
    const origin = { x: ox, y: oy };
    stickOriginRef.current = origin;
    setStickOrigin(origin);
    setKnobOffset({ x: 0, y: 0 });
    onMoveChange(0, 0);
  };

  const handleLeftZoneMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleLeftZoneUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    stickPointerIdRef.current = null;
    stickOriginRef.current = null;
    setStickOrigin(null);
    setKnobOffset({ x: 0, y: 0 });
    onMoveChange(0, 0);
  };

  const handleDashDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    soundEngine.unlock();
    dashPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDashPressed(true);
    onDashChange(true);
  };

  const handleDashUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dashPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    dashPointerIdRef.current = null;
    setDashPressed(false);
    onDashChange(false);
  };

  const isSlotCastable = (slot: 1 | 2 | 3 | 4): boolean => {
    const learnedArr = p1.weapon !== 'none' ? p1.learnedSkills?.[p1.weapon] || [1] : [];
    const unlocked = isOnlineCampaign
      ? p1.weapon !== 'none' && (slot === 1 || learnedArr.includes(slot))
      : (p1.unlockedSkillTier || 1) >= slot;
    if (!unlocked) return false;
    const cdExact = p1.skillCooldownsExact?.[slot - 1] ?? p1.skillCooldowns?.[slot - 1] ?? 0;
    return cdExact <= 0;
  };

  const handleAimSkillDown = (slot: 1 | 2 | 3 | 4) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    soundEngine.unlock();

    // Unarmed Campaign Slot 1 acts as instant LOOT / Merchant interact button
    if (slot === 1 && isOnlineCampaign && p1.weapon === 'none') {
      interactPointerIdRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setPressedSlots((prev) => ({ ...prev, 1: true }));
      onAbilityChange(true);
      return;
    }

    if (aimSessionRef.current !== null) return;
    if (!isSlotCastable(slot)) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 900;
    const cancelX = Math.max(46, Math.min(vw - 170, originX - 96));
    const cancelY = Math.max(76, originY - 96);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    aimSessionRef.current = {
      pointerId: e.pointerId,
      slot,
      originX,
      originY,
      dragged: false,
      angle: 0,
      canceling: false,
      cancelX,
      cancelY,
    };
    setPressedSlots((prev) => ({ ...prev, [slot]: true }));
    setActiveAim({
      slot,
      originX,
      originY,
      knobX: 0,
      knobY: 0,
      dragged: false,
      canceling: false,
      cancelX,
      cancelY,
    });
  };

  const handleAimSkillMove = (slot: 1 | 2 | 3 | 4) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const sess = aimSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId || sess.slot !== slot) return;
    e.preventDefault();
    const dx = e.clientX - sess.originX;
    const dy = e.clientY - sess.originY;
    const dist = Math.hypot(dx, dy);

    if (!sess.dragged && dist >= AIM_DRAG_DEADZONE) {
      sess.dragged = true;
    }

    if (!sess.dragged) return;

    const angle = Math.atan2(dy, dx);
    const clamped = Math.min(dist, AIM_WHEEL_RADIUS);
    const knobX = dist > 0 ? (dx / dist) * clamped : 0;
    const knobY = dist > 0 ? (dy / dist) * clamped : 0;
    const cancelDist = Math.hypot(e.clientX - sess.cancelX, e.clientY - sess.cancelY);
    const canceling = cancelDist <= CANCEL_HIT_RADIUS;

    sess.angle = angle;
    sess.canceling = canceling;

    setActiveAim({
      slot: sess.slot,
      originX: sess.originX,
      originY: sess.originY,
      knobX,
      knobY,
      dragged: true,
      canceling,
      cancelX: sess.cancelX,
      cancelY: sess.cancelY,
    });
    onSkillAimChange?.({
      slot: sess.slot,
      angle,
      canceling,
      color: skillColor,
    });
  };

  const handleAimSkillUp = (slot: 1 | 2 | 3 | 4, canceledEvent = false) => (
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (slot === 1 && interactPointerIdRef.current === e.pointerId) {
      e.preventDefault();
      interactPointerIdRef.current = null;
      setPressedSlots((prev) => ({ ...prev, 1: false }));
      onAbilityChange(false);
      return;
    }

    const sess = aimSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId || sess.slot !== slot) return;
    e.preventDefault();
    aimSessionRef.current = null;
    setPressedSlots((prev) => ({ ...prev, [slot]: false }));
    setActiveAim(null);
    onSkillAimChange?.(null);

    if (canceledEvent || (sess.dragged && sess.canceling)) {
      return;
    }

    const castAngle = sess.dragged ? sess.angle : undefined;
    if (onAimedSkillRelease) {
      onAimedSkillRelease(slot, castAngle);
    } else if (slot === 1) {
      onAbilityChange(true);
      window.setTimeout(() => onAbilityChange(false), 45);
    } else {
      onSkillSlotChange?.(slot, true);
      window.setTimeout(() => onSkillSlotChange?.(slot, false), 45);
    }
  };

  const dashAvailable = p1.dashReady || (p1.dash2Active && p1.dash2Ready);
  const padSizePx = padRadius * 2;
  const knobSizeClass = compact ? 'w-12 h-12' : 'w-14 h-14';
  const dashBtnSizeClass = compact ? 'w-14 h-14' : 'w-16 h-16';
  const skillBtnSizeClass = compact ? 'w-13 h-13' : 'w-14 h-14';
  const unlockedTier = p1.unlockedSkillTier || 1;
  const hasSkills = !isOnlineCampaign || p1.weapon !== 'none';

  return (
    <>
      {/* Left Half Screen: Non-Fixed Floating Analog Joystick Capture Zone */}
      <div
        onPointerDown={handleLeftZoneDown}
        onPointerMove={handleLeftZoneMove}
        onPointerUp={handleLeftZoneUp}
        onPointerCancel={handleLeftZoneUp}
        role="application"
        aria-label="Dynamic Movement Analog Zone"
        className="fixed left-0 top-[74px] bottom-0 w-[48vw] z-20 touch-none select-none pointer-events-auto"
        style={{ touchAction: 'none' }}
      >
        {stickOrigin ? (
          <div
            className="pointer-events-none fixed rounded-full bg-black/15 border-2 flex items-center justify-center"
            style={{
              width: padSizePx,
              height: padSizePx,
              left: stickOrigin.x - padRadius,
              top: stickOrigin.y - padRadius,
              borderColor:
                knobOffset.x !== 0 || knobOffset.y !== 0 ? `${playerColor}cc` : 'rgba(214,211,209,0.45)',
            }}
          >
            <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-stone-400/35" />
            <div className="pointer-events-none absolute w-full h-[1px] bg-stone-400/25" />
            <div className="pointer-events-none absolute h-full w-[1px] bg-stone-400/25" />
            <div
              className={`${knobSizeClass} pointer-events-none rounded-full border-2 flex items-center justify-center`}
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
                background: `radial-gradient(circle at 35% 35%, ${playerColor}77, rgba(10,12,18,0.28) 85%)`,
                borderColor: `${playerColor}cc`,
                boxShadow: `0 0 12px ${playerColor}44`,
              }}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-white/75" />
            </div>
          </div>
        ) : (
          <div className="pointer-events-none fixed left-3 bottom-3 flex flex-col items-center gap-0.5 opacity-25">
            <div className="w-16 h-16 rounded-full border border-dashed border-stone-400/65 bg-black/10 flex items-center justify-center">
              <div
                className="w-7 h-7 rounded-full border border-stone-300/60 flex items-center justify-center"
                style={{ borderColor: `${playerColor}77` }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-white/70" />
              </div>
            </div>
            <span className="font-mono-num text-[8px] text-stone-200 tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
              MOVE (LEFT)
            </span>
          </div>
        )}
      </div>

      {/* MLBB-Style Floating Aim Wheel + Cancel Target during Skill Drag */}
      {activeAim?.dragged && (
        <div className="pointer-events-none fixed inset-0 z-30">
          {/* Aim Wheel centered on pressed skill */}
          <div
            className="fixed rounded-full border-2 flex items-center justify-center transition-colors"
            style={{
              width: AIM_WHEEL_RADIUS * 2 + 20,
              height: AIM_WHEEL_RADIUS * 2 + 20,
              left: activeAim.originX - (AIM_WHEEL_RADIUS + 10),
              top: activeAim.originY - (AIM_WHEEL_RADIUS + 10),
              background: activeAim.canceling
                ? 'rgba(127, 29, 29, 0.28)'
                : `radial-gradient(circle, ${skillColor}22 0%, rgba(5, 7, 12, 0.45) 75%)`,
              borderColor: activeAim.canceling ? 'rgba(239, 68, 68, 0.85)' : `${skillColor}cc`,
              boxShadow: activeAim.canceling
                ? '0 0 18px rgba(239, 68, 68, 0.35)'
                : `0 0 18px ${skillColor}44`,
            }}
          >
            <div
              className="w-8 h-8 rounded-full border-2 shadow-md"
              style={{
                transform: `translate3d(${activeAim.knobX}px, ${activeAim.knobY}px, 0)`,
                backgroundColor: activeAim.canceling ? '#ef4444' : skillColor,
                borderColor: '#ffffff',
              }}
            />
          </div>

          {/* Floating Cancel Skill Target */}
          <div
            className="fixed rounded-full border-2 flex flex-col items-center justify-center transition-transform"
            style={{
              width: 56,
              height: 56,
              left: activeAim.cancelX - 28,
              top: activeAim.cancelY - 28,
              transform: activeAim.canceling ? 'scale(1.16)' : 'scale(1)',
              backgroundColor: activeAim.canceling ? 'rgba(220, 38, 38, 0.88)' : 'rgba(15, 23, 42, 0.78)',
              borderColor: activeAim.canceling ? '#fecaca' : 'rgba(248, 113, 113, 0.65)',
              boxShadow: activeAim.canceling ? '0 0 22px rgba(239, 68, 68, 0.7)' : undefined,
            }}
          >
            <X className="w-5 h-5 text-white" />
            <span className="font-mono-num text-[7px] font-bold text-white/90 tracking-wider leading-none">
              CANCEL
            </span>
          </div>
        </div>
      )}

      {/* Bottom Center Skip Intro on Mobile during Boss Intro */}
      {showSkipIntro && onSkipIntro && (
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            onSkipIntro();
          }}
          className="pointer-events-auto fixed bottom-4 left-1/2 -translate-x-1/2 z-25 px-4 py-2.5 min-h-[44px] rounded-md bg-black/85 border border-amber-500/80 text-amber-200 font-mono-num text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <FastForward className="w-4 h-4 text-amber-400" />
          <span>Skip Intro</span>
        </button>
      )}

      {/* Right Bottom Action Dock: Shop / Bag / Flask + Skills 1..4 + Dash */}
      <div
        className="pointer-events-auto fixed right-2 sm:right-4 bottom-2 sm:bottom-3 z-25 flex flex-col items-end gap-1.5 select-none touch-none"
        style={{ touchAction: 'none' }}
      >
        {(onUsePotion || (isOnlineCampaign && onOpenInventory) || (isOnlineCampaign && p1.nearMerchant && onOpenShop) || (isOnlineCampaign && p1.nearbyChestId != null && onOpenChest)) && (
          <div className="flex items-center gap-1.5">
            {isOnlineCampaign && p1.nearbyChestId != null && onOpenChest && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  soundEngine.unlock();
                  onOpenChest(p1.nearbyChestId!);
                }}
                className="min-h-[42px] min-w-[44px] px-2.5 rounded-full bg-amber-950/45 border border-amber-400/85 text-amber-100 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1 touch-none cursor-pointer [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ touchAction: 'none' }}
              >
                <PackageOpen className="w-4 h-4 text-amber-300" />
                <span>CHEST</span>
              </button>
            )}
            {isOnlineCampaign && p1.nearMerchant && onOpenShop && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  soundEngine.unlock();
                  onOpenShop();
                }}
                className="min-h-[42px] min-w-[44px] px-2.5 rounded-full bg-amber-950/35 border border-amber-400/80 text-amber-100 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1 touch-none cursor-pointer animate-pulse [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ touchAction: 'none' }}
              >
                <Store className="w-4 h-4 text-amber-300" />
                <span>SHOP</span>
              </button>
            )}
            {isOnlineCampaign && onOpenInventory && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  soundEngine.unlock();
                  onOpenInventory();
                }}
                className="min-h-[42px] min-w-[44px] px-2.5 rounded-full bg-black/25 border border-stone-400/50 text-stone-100 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1 touch-none cursor-pointer [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ touchAction: 'none' }}
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-300" />
                <span>{((p1.lootBag?.length || 0) + (p1.scrollBag?.length || 0))}/{MAX_INVENTORY_SLOTS}</span>
              </button>
            )}
            {onUsePotion && (
              <button
                type="button"
                disabled={p1.potions <= 0 || p1.potionCooldown > 0 || p1.hp >= p1.maxHp}
                onPointerDown={(e) => {
                  e.preventDefault();
                  soundEngine.unlock();
                  onUsePotion();
                }}
                className="min-h-[42px] min-w-[44px] px-2.5 rounded-full bg-rose-950/30 disabled:bg-black/15 border border-rose-400/65 disabled:border-stone-600/45 text-rose-100 disabled:text-stone-400 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1 touch-none cursor-pointer [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ touchAction: 'none' }}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{p1.potionCooldown > 0 ? `${p1.potionCooldown}s` : `x${p1.potions}`}</span>
              </button>
            )}
          </div>
        )}

        {/* Skills [Q], [R], [F] (Tap or Drag-to-Aim) */}
        {hasSkills && (
          <div className="flex items-center gap-1.5">
            {([2, 3, 4] as const).map((slotNum) => {
              const sDef = skillsList[slotNum - 1];
              const learnedArr = p1.weapon !== 'none' ? p1.learnedSkills?.[p1.weapon] || [1] : [];
              const unlocked = isOnlineCampaign
                ? p1.weapon !== 'none' && learnedArr.includes(slotNum)
                : unlockedTier >= slotNum;
              const cdExact = p1.skillCooldownsExact?.[slotNum - 1] ?? p1.skillCooldowns?.[slotNum - 1] ?? 0;
              const maxCd = Math.max(1, p1.skillMaxCooldowns?.[slotNum - 1] || sDef?.cooldown || 15);
              const sweepDeg = unlocked && cdExact > 0 ? Math.round(Math.min(1, cdExact / maxCd) * 360) : 0;
              const ready = unlocked && cdExact <= 0;
              const isFlashing = Boolean(flashActive[`s${slotNum}`]);
              return (
                <button
                  key={slotNum}
                  type="button"
                  onPointerDown={handleAimSkillDown(slotNum)}
                  onPointerMove={handleAimSkillMove(slotNum)}
                  onPointerUp={handleAimSkillUp(slotNum, false)}
                  onPointerCancel={handleAimSkillUp(slotNum, true)}
                  aria-label={sDef ? sDef.name : `Skill ${slotNum}`}
                  className={`relative min-w-[44px] min-h-[44px] px-1.5 rounded-full border-2 flex flex-col items-center justify-center overflow-hidden transition-transform touch-none cursor-pointer ${
                    pressedSlots[slotNum] ? 'scale-95' : 'scale-100'
                  } ${!unlocked ? 'opacity-40' : ready ? '' : 'opacity-80'}`}
                  style={{
                    touchAction: 'none',
                    background: ready
                      ? `radial-gradient(circle at 35% 30%, ${skillColor}33, rgba(8, 10, 16, 0.22) 85%)`
                      : 'rgba(8, 10, 16, 0.18)',
                    borderColor: isFlashing ? '#ffffff' : ready ? `${skillColor}dd` : 'rgba(120, 113, 108, 0.45)',
                    boxShadow: isFlashing ? `0 0 18px ${skillColor}` : undefined,
                  }}
                >
                  {unlocked && sweepDeg > 0 && (
                    <div
                      className="pointer-events-none absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(from 0deg, rgba(3, 4, 9, 0.58) ${sweepDeg}deg, transparent ${sweepDeg}deg)`,
                      }}
                    />
                  )}
                  {isFlashing && (
                    <span
                      key={`mob-sk-flash-${slotNum}-${flashGen[`s${slotNum}`] || 0}`}
                      className="pointer-events-none absolute inset-0 rounded-full bg-white/80 animate-skill-ready-flash"
                    />
                  )}
                  {!unlocked ? (
                    <Lock className="w-3.5 h-3.5 text-stone-400 relative z-10 drop-shadow" />
                  ) : (
                    <span
                      className="relative z-10 font-mono-num text-[9px] font-bold leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                      style={{ color: ready ? '#fafaf9' : '#fde68a' }}
                    >
                      {ready ? sDef?.keyLabel || `S${slotNum}` : `${Math.ceil(cdExact)}s`}
                    </span>
                  )}
                  <span className="relative z-10 font-mono-num text-[8px] text-stone-200 leading-none mt-0.5 truncate max-w-[38px] [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                    {unlocked ? sDef?.shortName.slice(0, 5) : 'SCRL'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Skill 1 [E] (Tap or Drag-to-Aim) + Dash */}
        <div className="flex items-end gap-2.5">
          {(() => {
            const s1Exact = p1.skillCooldownsExact?.[0] ?? p1.abilityCooldown ?? 0;
            const s1Max = Math.max(1, p1.skillMaxCooldowns?.[0] || 12);
            const s1Deg = !p1.abilityReady && s1Exact > 0 ? Math.round(Math.min(1, s1Exact / s1Max) * 360) : 0;
            const s1Flashing = Boolean(flashActive['s1']);
            return (
              <div className="flex flex-col items-center gap-0.5">
                <button
                  type="button"
                  onPointerDown={handleAimSkillDown(1)}
                  onPointerMove={handleAimSkillMove(1)}
                  onPointerUp={handleAimSkillUp(1, false)}
                  onPointerCancel={handleAimSkillUp(1, true)}
                  aria-label="Hero Skill 1"
                  className={`${skillBtnSizeClass} relative min-w-[48px] min-h-[48px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 overflow-hidden transition-transform touch-none cursor-pointer ${
                    pressedSlots[1] ? 'scale-95' : 'scale-100'
                  } ${p1.abilityReady || (isOnlineCampaign && p1.weapon === 'none') ? '' : 'opacity-80'}`}
                  style={{
                    touchAction: 'none',
                    background: p1.abilityReady
                      ? `radial-gradient(circle at 35% 30%, ${skillColor}38, rgba(8, 10, 16, 0.22) 85%)`
                      : 'rgba(8, 10, 16, 0.18)',
                    borderColor: s1Flashing ? '#ffffff' : p1.abilityReady ? `${skillColor}dd` : 'rgba(120, 113, 108, 0.45)',
                    boxShadow: s1Flashing
                      ? `0 0 22px ${skillColor}`
                      : p1.abilityReady
                      ? `0 0 14px ${skillColor}33`
                      : undefined,
                  }}
                >
                  {s1Deg > 0 && !(isOnlineCampaign && p1.weapon === 'none') && (
                    <div
                      className="pointer-events-none absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(from 0deg, rgba(3, 4, 9, 0.58) ${s1Deg}deg, transparent ${s1Deg}deg)`,
                      }}
                    />
                  )}
                  {s1Flashing && (
                    <span
                      key={`mob-s1-flash-${flashGen['s1'] || 0}`}
                      className="pointer-events-none absolute inset-0 rounded-full bg-white/80 animate-skill-ready-flash"
                    />
                  )}
                  <Sparkles
                    className="w-4 h-4 relative z-10 drop-shadow"
                    style={{ color: p1.abilityReady ? skillColor : '#a1a1aa' }}
                  />
                  <span
                    className="relative z-10 font-mono-num text-[10px] font-bold leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                    style={{ color: p1.abilityReady ? '#fafaf9' : '#fde68a' }}
                  >
                    {isOnlineCampaign && p1.weapon === 'none'
                      ? 'LOOT'
                      : p1.abilityReady
                      ? 'E · S1'
                      : `${Math.ceil(s1Exact)}s`}
                  </span>
                </button>
                {!compact && (
                  <span className="font-mono-num text-[9px] text-stone-300 truncate max-w-[68px] [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                    {skillCaption}
                  </span>
                )}
              </div>
            );
          })()}

          {(() => {
            const dashExact = p1.dashCooldownExact ?? p1.dashCooldown ?? 0;
            const dashMax = Math.max(1, p1.dashMaxCooldown || 8.8);
            const dashDeg = !dashAvailable && dashExact > 0 ? Math.round(Math.min(1, dashExact / dashMax) * 360) : 0;
            const dashFlashing = Boolean(flashActive['dash']);
            return (
              <div className="flex flex-col items-center gap-0.5">
                <button
                  type="button"
                  onPointerDown={handleDashDown}
                  onPointerUp={handleDashUp}
                  onPointerCancel={handleDashUp}
                  aria-label="Dash"
                  className={`${dashBtnSizeClass} relative min-w-[52px] min-h-[52px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 overflow-hidden transition-transform touch-none cursor-pointer ${
                    dashPressed ? 'scale-95' : 'scale-100'
                  } ${dashAvailable ? '' : 'opacity-80'}`}
                  style={{
                    touchAction: 'none',
                    background: dashAvailable
                      ? 'radial-gradient(circle at 35% 30%, rgba(16, 185, 129, 0.32), rgba(8, 14, 12, 0.22) 85%)'
                      : 'rgba(8, 10, 16, 0.18)',
                    borderColor: dashFlashing ? '#ffffff' : dashAvailable ? 'rgba(52, 211, 153, 0.85)' : 'rgba(120, 113, 108, 0.45)',
                    boxShadow: dashFlashing
                      ? '0 0 22px rgba(110, 231, 183, 0.9)'
                      : dashAvailable
                      ? '0 0 14px rgba(52, 211, 153, 0.28)'
                      : undefined,
                  }}
                >
                  {dashDeg > 0 && (
                    <div
                      className="pointer-events-none absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(from 0deg, rgba(3, 4, 9, 0.58) ${dashDeg}deg, transparent ${dashDeg}deg)`,
                      }}
                    />
                  )}
                  {dashFlashing && (
                    <span
                      key={`mob-dash-flash-${flashGen['dash'] || 0}`}
                      className="pointer-events-none absolute inset-0 rounded-full bg-white/80 animate-skill-ready-flash"
                    />
                  )}
                  <Wind className={`w-5 h-5 relative z-10 drop-shadow ${dashAvailable ? 'text-emerald-300' : 'text-stone-400'}`} />
                  <span
                    className={`relative z-10 font-mono-num text-[10px] font-bold leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] ${
                      dashAvailable ? 'text-emerald-100' : 'text-amber-200'
                    }`}
                  >
                    {dashAvailable
                      ? p1.dash2Active && p1.dash2Ready
                        ? 'DASH x2'
                        : 'DASH'
                      : `${Math.ceil(dashExact)}s`}
                  </span>
                </button>
                {!compact && (
                  <span className="font-mono-num text-[9px] text-stone-300 tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">DODGE</span>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </>
  );
};
