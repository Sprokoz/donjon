import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  Crosshair,
  Eye,
  EyeOff,
  FastForward,
  FlaskConical,
  FlipHorizontal2,
  Lock,
  Move,
  PackageOpen,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Store,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import {
  DEFAULT_MOBILE_LAYOUT,
  HERO_CLASSES,
  MAX_INVENTORY_SLOTS,
  MobileButtonActionId,
  MobileButtonSlotId,
  MobileLayoutSettings,
  MobileSkillAimState,
  normalizeMobileLayout,
  PlayerHudState,
  WEAPONS_CATALOG,
} from '../game/types';
import { soundEngine } from '../game/soundEngine';

interface MobileControlsProps {
  p1: PlayerHudState;
  playerColor: string;
  isOnlineCampaign?: boolean;
  compact?: boolean;
  showSkipIntro?: boolean;
  mobileLayout?: MobileLayoutSettings;
  onChangeMobileLayout?: (next: MobileLayoutSettings) => void;
  customizing?: boolean;
  onSetCustomizing?: (open: boolean) => void;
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

const ALL_SLOT_IDS: MobileButtonSlotId[] = [
  'btn_interact',
  'btn_bag',
  'btn_potion',
  'btn_skill2',
  'btn_skill3',
  'btn_skill4',
  'btn_skill1',
  'btn_dash',
];

const ACTION_OPTIONS: { id: MobileButtonActionId; label: string; short: string }[] = [
  { id: 'dash', label: 'Dodge Dash', short: 'DASH' },
  { id: 'skill1', label: 'Skill 1 [E]', short: 'S1' },
  { id: 'skill2', label: 'Skill 2 [Q]', short: 'S2' },
  { id: 'skill3', label: 'Skill 3 [R]', short: 'S3' },
  { id: 'skill4', label: 'Skill 4 Ult [F]', short: 'S4' },
  { id: 'potion', label: 'Crimson Flask', short: 'FLASK' },
  { id: 'interact', label: 'Chest / Shop', short: 'USE' },
  { id: 'bag', label: 'Inventory Bag', short: 'BAG' },
];

export const MobileControls: React.FC<MobileControlsProps> = React.memo(({
  p1,
  playerColor,
  isOnlineCampaign = false,
  compact = false,
  showSkipIntro = false,
  mobileLayout,
  onChangeMobileLayout,
  customizing: externalCustomizing,
  onSetCustomizing,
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
  const [internalCustomizing, setInternalCustomizing] = useState(false);
  const customizing = externalCustomizing !== undefined ? externalCustomizing : internalCustomizing;
  const setCustomizing = (open: boolean) => {
    if (onSetCustomizing) onSetCustomizing(open);
    else setInternalCustomizing(open);
  };

  const [fallbackLayout, setFallbackLayout] = useState<MobileLayoutSettings>(() =>
    normalizeMobileLayout(mobileLayout)
  );
  const layout = mobileLayout ? normalizeMobileLayout(mobileLayout) : fallbackLayout;
  const updateLayout = (next: MobileLayoutSettings) => {
    const normalized = normalizeMobileLayout(next);
    if (onChangeMobileLayout) onChangeMobileLayout(normalized);
    else setFallbackLayout(normalized);
  };

  const [selectedSlot, setSelectedSlot] = useState<MobileButtonSlotId>('btn_dash');
  const dragSlotRef = useRef<{
    slotId: MobileButtonSlotId;
    pointerId: number;
    startX: number;
    startY: number;
    baseOx: number;
    baseOy: number;
    moved: boolean;
  } | null>(null);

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

  const basePadDiam = layout.joystickSize || 118;
  const padRadius = Math.round((compact ? basePadDiam * 0.88 : basePadDiam) / 2);
  const maxRadius = Math.round(padRadius * 0.74);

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
    if (customizing) {
      resetAllInputs();
    }
  }, [customizing]);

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

  const handleStickZoneDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (customizing) return;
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
    const ox = layout.leftHanded
      ? Math.max(vw * 0.52 + padRadius * 0.4, Math.min(vw - padRadius - 10, e.clientX))
      : Math.max(padRadius + 10, Math.min(vw * 0.48 - padRadius * 0.4, e.clientX));
    const oy = Math.max(76 + padRadius, Math.min(vh - padRadius - 12, e.clientY));
    const origin = { x: ox, y: oy };
    stickOriginRef.current = origin;
    setStickOrigin(origin);
    setKnobOffset({ x: 0, y: 0 });
    onMoveChange(0, 0);
  };

  const handleStickZoneMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (customizing || stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickZoneUp = (e: React.PointerEvent<HTMLDivElement>) => {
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

    if (!layout.dragToAim) {
      setPressedSlots((prev) => ({ ...prev, [slot]: true }));
      if (onAimedSkillRelease) {
        onAimedSkillRelease(slot, undefined);
      } else if (slot === 1) {
        onAbilityChange(true);
        window.setTimeout(() => onAbilityChange(false), 45);
      } else {
        onSkillSlotChange?.(slot, true);
        window.setTimeout(() => onSkillSlotChange?.(slot, false), 45);
      }
      window.setTimeout(() => setPressedSlots((prev) => ({ ...prev, [slot]: false })), 90);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 900;
    const cancelX = layout.leftHanded
      ? Math.max(150, Math.min(vw - 46, originX + 96))
      : Math.max(46, Math.min(vw - 150, originX - 96));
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

  const handleAimSkillUp =
    (slot: 1 | 2 | 3 | 4, canceledEvent = false) =>
    (e: React.PointerEvent<HTMLButtonElement>) => {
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

  const handleCustomizePointerDown =
    (slotId: MobileButtonSlotId) => (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!customizing) return;
      e.preventDefault();
      e.stopPropagation();
      soundEngine.unlock();
      setSelectedSlot(slotId);
      const slotCfg = layout.slots[slotId];
      dragSlotRef.current = {
        slotId,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        baseOx: slotCfg.offsetX,
        baseOy: slotCfg.offsetY,
        moved: false,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

  const handleCustomizePointerMove =
    (slotId: MobileButtonSlotId) => (e: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragSlotRef.current;
      if (!customizing || !drag || drag.slotId !== slotId || drag.pointerId !== e.pointerId) return;
      e.preventDefault();
      const dx = Math.round(e.clientX - drag.startX);
      const dy = Math.round(e.clientY - drag.startY);
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      updateLayout({
        ...layout,
        slots: {
          ...layout.slots,
          [slotId]: {
            ...layout.slots[slotId],
            offsetX: Math.max(-220, Math.min(220, drag.baseOx + dx)),
            offsetY: Math.max(-220, Math.min(220, drag.baseOy + dy)),
          },
        },
      });
    };

  const handleCustomizePointerUp =
    (slotId: MobileButtonSlotId) => (e: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragSlotRef.current;
      if (drag && drag.slotId === slotId && drag.pointerId === e.pointerId) {
        dragSlotRef.current = null;
      }
    };

  const dashAvailable = p1.dashReady || (p1.dash2Active && p1.dash2Ready);
  const padSizePx = padRadius * 2;
  const knobSizePx = Math.round(padSizePx * 0.48);
  const unlockedTier = p1.unlockedSkillTier || 1;
  const hasSkills = !isOnlineCampaign || p1.weapon !== 'none';

  const renderSlotButton = (slotId: MobileButtonSlotId) => {
    const slotCfg = layout.slots[slotId];
    const action = slotCfg.action;
    if (!customizing && !slotCfg.visible) return null;

    const totalScale = Math.max(0.65, Math.min(1.5, layout.buttonScale * slotCfg.scale * (compact ? 0.92 : 1)));
    const isSelectedForEdit = customizing && selectedSlot === slotId;
    const baseOpacity = customizing
      ? slotCfg.visible
        ? 0.96
        : 0.38
      : layout.buttonOpacity;

    const wrapperStyle: React.CSSProperties = {
      transform: `translate3d(${slotCfg.offsetX}px, ${slotCfg.offsetY}px, 0) scale(${totalScale})`,
      opacity: baseOpacity,
      touchAction: 'none',
    };

    const customHandlers = customizing
      ? {
          onPointerDown: handleCustomizePointerDown(slotId),
          onPointerMove: handleCustomizePointerMove(slotId),
          onPointerUp: handleCustomizePointerUp(slotId),
          onPointerCancel: handleCustomizePointerUp(slotId),
        }
      : null;

    const editRingClass = isSelectedForEdit
      ? 'ring-2 ring-cyan-300 ring-offset-2 ring-offset-black/70'
      : customizing
      ? 'ring-1 ring-white/40 border-dashed'
      : '';

    if (action === 'interact') {
      const hasChest = p1.nearbyChestId != null && Boolean(onOpenChest);
      const hasShop = Boolean(p1.nearMerchant && onOpenShop);
      const canUnarmedLoot = isOnlineCampaign && p1.weapon === 'none';
      if (!customizing && !hasChest && !hasShop && !canUnarmedLoot) return null;

      return (
        <button
          key={slotId}
          type="button"
          onPointerDown={(e) => {
            if (customizing) {
              customHandlers?.onPointerDown(e);
              return;
            }
            e.preventDefault();
            soundEngine.unlock();
            if (hasChest && p1.nearbyChestId != null) onOpenChest?.(p1.nearbyChestId);
            else if (hasShop) onOpenShop?.();
            else if (canUnarmedLoot) {
              onAbilityChange(true);
              window.setTimeout(() => onAbilityChange(false), 55);
            }
          }}
          onPointerMove={customHandlers?.onPointerMove}
          onPointerUp={customHandlers?.onPointerUp}
          onPointerCancel={customHandlers?.onPointerCancel}
          style={wrapperStyle}
          className={`relative min-h-[46px] min-w-[46px] px-3 rounded-xl border-2 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1.5 touch-none cursor-pointer transition-transform ${
            hasChest || hasShop
              ? 'bg-amber-950/65 border-amber-400 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
              : 'bg-black/45 border-amber-500/60 text-amber-200'
          } ${editRingClass}`}
          title={hasChest ? 'Open Chest' : hasShop ? 'Talk to Merchant' : 'Interact / Loot'}
        >
          {hasShop ? (
            <Store className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <PackageOpen className="w-4 h-4 text-amber-300 shrink-0" />
          )}
          <span className="[text-shadow:0_1px_3px_rgba(0,0,0,0.95)] whitespace-nowrap">
            {hasChest ? 'OPEN CHEST' : hasShop ? 'SHOP' : 'INTERACT'}
          </span>
        </button>
      );
    }

    if (action === 'bag') {
      if (!customizing && (!isOnlineCampaign || !onOpenInventory)) return null;
      const bagCap = MAX_INVENTORY_SLOTS;
      return (
        <button
          key={slotId}
          type="button"
          onPointerDown={(e) => {
            if (customizing) {
              customHandlers?.onPointerDown(e);
              return;
            }
            e.preventDefault();
            soundEngine.unlock();
            onOpenInventory?.();
          }}
          onPointerMove={customHandlers?.onPointerMove}
          onPointerUp={customHandlers?.onPointerUp}
          onPointerCancel={customHandlers?.onPointerCancel}
          style={wrapperStyle}
          className={`relative min-h-[46px] min-w-[46px] px-2.5 rounded-xl bg-black/45 border border-stone-400/55 text-stone-100 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1.5 touch-none cursor-pointer [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] ${editRingClass}`}
        >
          <Briefcase className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="tabular-nums">
            {(p1.lootBag?.length || 0) + (p1.scrollBag?.length || 0)}/{bagCap}
          </span>
        </button>
      );
    }

    if (action === 'potion') {
      if (!customizing && !onUsePotion) return null;
      const disabled = !customizing && (p1.potions <= 0 || p1.potionCooldown > 0 || p1.hp >= p1.maxHp);
      return (
        <button
          key={slotId}
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            if (customizing) {
              customHandlers?.onPointerDown(e);
              return;
            }
            e.preventDefault();
            soundEngine.unlock();
            onUsePotion?.();
          }}
          onPointerMove={customHandlers?.onPointerMove}
          onPointerUp={customHandlers?.onPointerUp}
          onPointerCancel={customHandlers?.onPointerCancel}
          style={wrapperStyle}
          className={`relative min-h-[46px] min-w-[46px] px-2.5 rounded-xl bg-rose-950/40 disabled:bg-black/25 border border-rose-400/70 disabled:border-stone-600/45 text-rose-100 disabled:text-stone-400 font-mono-num text-[10px] font-bold flex items-center justify-center gap-1 touch-none cursor-pointer [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] ${editRingClass}`}
        >
          <FlaskConical className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {p1.potionCooldown > 0 ? `${p1.potionCooldown}s` : `x${p1.potions}`}
          </span>
        </button>
      );
    }

    if (action === 'dash') {
      const dashExact = p1.dashCooldownExact ?? p1.dashCooldown ?? 0;
      const dashMax = Math.max(1, p1.dashMaxCooldown || 8.8);
      const dashDeg = !dashAvailable && dashExact > 0 ? Math.round(Math.min(1, dashExact / dashMax) * 360) : 0;
      const dashFlashing = Boolean(flashActive['dash']);
      return (
        <div key={slotId} style={wrapperStyle} className="flex flex-col items-center gap-0.5 origin-center">
          <button
            type="button"
            onPointerDown={customizing ? customHandlers?.onPointerDown : handleDashDown}
            onPointerMove={customizing ? customHandlers?.onPointerMove : undefined}
            onPointerUp={customizing ? customHandlers?.onPointerUp : handleDashUp}
            onPointerCancel={customizing ? customHandlers?.onPointerCancel : handleDashUp}
            aria-label="Dash"
            className={`relative min-w-[56px] min-h-[56px] w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 overflow-hidden transition-transform touch-none cursor-pointer ${
              dashPressed && !customizing ? 'scale-95' : 'scale-100'
            } ${dashAvailable || customizing ? '' : 'opacity-80'} ${editRingClass}`}
            style={{
              touchAction: 'none',
              background: dashAvailable
                ? 'radial-gradient(circle at 35% 30%, rgba(16, 185, 129, 0.36), rgba(8, 14, 12, 0.28) 85%)'
                : 'rgba(8, 10, 16, 0.28)',
              borderColor: dashFlashing
                ? '#ffffff'
                : dashAvailable
                ? 'rgba(52, 211, 153, 0.9)'
                : 'rgba(120, 113, 108, 0.5)',
              boxShadow: dashFlashing
                ? '0 0 22px rgba(110, 231, 183, 0.9)'
                : dashAvailable
                ? '0 0 14px rgba(52, 211, 153, 0.28)'
                : undefined,
            }}
          >
            {dashDeg > 0 && !customizing && (
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(from 0deg, rgba(3, 4, 9, 0.62) ${dashDeg}deg, transparent ${dashDeg}deg)`,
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
              {dashAvailable || customizing
                ? p1.dash2Active && p1.dash2Ready
                  ? 'DASH x2'
                  : 'DASH'
                : `${Math.ceil(dashExact)}s`}
            </span>
          </button>
        </div>
      );
    }

    // Skill 1..4
    const slotNum = (action === 'skill1' ? 1 : action === 'skill2' ? 2 : action === 'skill3' ? 3 : 4) as 1 | 2 | 3 | 4;
    if (!customizing && slotNum > 1 && !hasSkills) return null;

    const sDef = skillsList[slotNum - 1];
    const learnedArr = p1.weapon !== 'none' ? p1.learnedSkills?.[p1.weapon] || [1] : [];
    const unlocked = isOnlineCampaign
      ? p1.weapon !== 'none' && (slotNum === 1 || learnedArr.includes(slotNum))
      : unlockedTier >= slotNum;
    const cdExact = p1.skillCooldownsExact?.[slotNum - 1] ?? p1.skillCooldowns?.[slotNum - 1] ?? 0;
    const maxCd = Math.max(1, p1.skillMaxCooldowns?.[slotNum - 1] || sDef?.cooldown || 12);
    const sweepDeg = unlocked && cdExact > 0 ? Math.round(Math.min(1, cdExact / maxCd) * 360) : 0;
    const ready = unlocked && cdExact <= 0;
    const isFlashing = Boolean(flashActive[`s${slotNum}`]);
    const isPrimary = slotNum === 1;

    return (
      <div key={slotId} style={wrapperStyle} className="flex flex-col items-center gap-0.5 origin-center">
        <button
          type="button"
          onPointerDown={customizing ? customHandlers?.onPointerDown : handleAimSkillDown(slotNum)}
          onPointerMove={customizing ? customHandlers?.onPointerMove : handleAimSkillMove(slotNum)}
          onPointerUp={customizing ? customHandlers?.onPointerUp : handleAimSkillUp(slotNum, false)}
          onPointerCancel={customizing ? customHandlers?.onPointerCancel : handleAimSkillUp(slotNum, true)}
          aria-label={sDef ? sDef.name : `Skill ${slotNum}`}
          className={`relative rounded-full border-2 flex flex-col items-center justify-center overflow-hidden transition-transform touch-none cursor-pointer ${
            isPrimary ? 'min-w-[54px] min-h-[54px] w-[54px] h-[54px]' : 'min-w-[46px] min-h-[46px] w-[48px] h-[48px]'
          } ${pressedSlots[slotNum] && !customizing ? 'scale-95' : 'scale-100'} ${
            !customizing && !unlocked ? 'opacity-45' : ready || customizing ? '' : 'opacity-80'
          } ${editRingClass}`}
          style={{
            touchAction: 'none',
            background:
              ready || customizing
                ? `radial-gradient(circle at 35% 30%, ${skillColor}3b, rgba(8, 10, 16, 0.28) 85%)`
                : 'rgba(8, 10, 16, 0.22)',
            borderColor: isFlashing ? '#ffffff' : ready ? `${skillColor}dd` : 'rgba(120, 113, 108, 0.45)',
            boxShadow: isFlashing
              ? `0 0 20px ${skillColor}`
              : isPrimary && ready
              ? `0 0 14px ${skillColor}33`
              : undefined,
          }}
        >
          {unlocked && sweepDeg > 0 && !customizing && !(slotNum === 1 && isOnlineCampaign && p1.weapon === 'none') && (
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(from 0deg, rgba(3, 4, 9, 0.62) ${sweepDeg}deg, transparent ${sweepDeg}deg)`,
              }}
            />
          )}
          {isFlashing && (
            <span
              key={`mob-sk-flash-${slotNum}-${flashGen[`s${slotNum}`] || 0}`}
              className="pointer-events-none absolute inset-0 rounded-full bg-white/80 animate-skill-ready-flash"
            />
          )}
          {isPrimary ? (
            <>
              <Sparkles
                className="w-4 h-4 relative z-10 drop-shadow"
                style={{ color: p1.abilityReady || customizing ? skillColor : '#a1a1aa' }}
              />
              <span
                className="relative z-10 font-mono-num text-[9px] font-bold leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ color: p1.abilityReady || customizing ? '#fafaf9' : '#fde68a' }}
              >
                {customizing
                  ? 'S1'
                  : isOnlineCampaign && p1.weapon === 'none'
                  ? 'LOOT'
                  : p1.abilityReady
                  ? sDef?.keyLabel || 'E'
                  : `${Math.ceil(cdExact)}s`}
              </span>
            </>
          ) : !unlocked && !customizing ? (
            <>
              <Lock className="w-3.5 h-3.5 text-stone-400 relative z-10 drop-shadow" />
              <span className="relative z-10 font-mono-num text-[8px] text-stone-300 leading-none mt-0.5">
                S{slotNum}
              </span>
            </>
          ) : (
            <>
              <span
                className="relative z-10 font-mono-num text-[10px] font-bold leading-none tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
                style={{ color: ready || customizing ? '#fafaf9' : '#fde68a' }}
              >
                {ready || customizing ? sDef?.keyLabel || `S${slotNum}` : `${Math.ceil(cdExact)}s`}
              </span>
              <span className="relative z-10 font-mono-num text-[8px] text-stone-200 leading-none mt-0.5 truncate max-w-[40px] [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                {sDef ? sDef.shortName.slice(0, 5) : `S${slotNum}`}
              </span>
            </>
          )}
        </button>
        {isPrimary && !compact && !customizing && (
          <span className="font-mono-num text-[9px] text-stone-300 truncate max-w-[68px] [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
            {skillCaption}
          </span>
        )}
      </div>
    );
  };

  const selectedCfg = layout.slots[selectedSlot];

  return (
    <>
      {customizing && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[1px] pointer-events-auto touch-none select-none">
          {/* Top-centered or side Customizer Bar */}
          <div
            className={`fixed top-14 z-50 w-[min(92vw,330px)] rounded-xl bg-[#0c0e16]/95 border border-cyan-500/60 p-3 space-y-2.5 shadow-2xl ${
              layout.leftHanded ? 'right-3' : 'left-3'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className="font-souls text-xs font-bold text-white truncate">
                  CUSTOMIZE TOUCH HUD
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setCustomizing(false);
                }}
                className="min-h-[34px] px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-mono-num text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>

            <div className="text-[10px] font-mono-num text-cyan-200 flex items-center gap-1.5">
              <Move className="w-3 h-3 shrink-0" />
              <span>Drag any button to move it, or tap one to remap.</span>
            </div>

            {/* Selected Slot Editor */}
            <div className="rounded-lg bg-black/55 border border-white/10 p-2 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                <span className="text-amber-300 font-bold">
                  SLOT: {selectedSlot.replace('btn_', '').toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateLayout({
                      ...layout,
                      slots: {
                        ...layout.slots,
                        [selectedSlot]: {
                          ...selectedCfg,
                          visible: !selectedCfg.visible,
                        },
                      },
                    })
                  }
                  className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                    selectedCfg.visible
                      ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                      : 'bg-stone-900 border-stone-600 text-stone-400'
                  }`}
                >
                  {selectedCfg.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{selectedCfg.visible ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1">
                {ACTION_OPTIONS.map((act) => {
                  const active = selectedCfg.action === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        updateLayout({
                          ...layout,
                          slots: {
                            ...layout.slots,
                            [selectedSlot]: {
                              ...selectedCfg,
                              action: act.id,
                            },
                          },
                        });
                      }}
                      className={`py-1.5 px-1 rounded border font-mono-num text-[9px] font-bold cursor-pointer truncate ${
                        active
                          ? 'bg-cyan-600 border-cyan-300 text-white'
                          : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {act.short}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[10px] font-mono-num text-stone-300">
                <span className="shrink-0">Slot Size</span>
                <input
                  type="range"
                  min={70}
                  max={140}
                  step={5}
                  value={Math.round(selectedCfg.scale * 100)}
                  onChange={(e) =>
                    updateLayout({
                      ...layout,
                      slots: {
                        ...layout.slots,
                        [selectedSlot]: {
                          ...selectedCfg,
                          scale: Number(e.target.value) / 100,
                        },
                      },
                    })
                  }
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums text-cyan-300 font-bold">
                  {Math.round(selectedCfg.scale * 100)}%
                </span>
              </div>
            </div>

            {/* Global Controls Tweaks */}
            <div className="space-y-1.5 text-[10px] font-mono-num text-stone-300">
              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0">Button Size</span>
                <input
                  type="range"
                  min={75}
                  max={135}
                  step={5}
                  value={Math.round(layout.buttonScale * 100)}
                  onChange={(e) =>
                    updateLayout({ ...layout, buttonScale: Number(e.target.value) / 100 })
                  }
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums">{Math.round(layout.buttonScale * 100)}%</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0">Opacity</span>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={Math.round(layout.buttonOpacity * 100)}
                  onChange={(e) =>
                    updateLayout({ ...layout, buttonOpacity: Number(e.target.value) / 100 })
                  }
                  className="flex-1 accent-purple-400 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums">{Math.round(layout.buttonOpacity * 100)}%</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0">Joystick</span>
                <input
                  type="range"
                  min={92}
                  max={156}
                  step={4}
                  value={Math.round(layout.joystickSize)}
                  onChange={(e) => updateLayout({ ...layout, joystickSize: Number(e.target.value) })}
                  className="flex-1 accent-emerald-400 cursor-pointer"
                />
                <span className="w-9 text-right tabular-nums">{Math.round(layout.joystickSize)}px</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[10px] font-mono-num">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  updateLayout({ ...layout, leftHanded: !layout.leftHanded });
                }}
                className={`min-h-[36px] px-2 py-1 rounded border font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  layout.leftHanded
                    ? 'bg-cyan-950/75 border-cyan-400 text-cyan-200'
                    : 'bg-black/60 border-white/15 text-stone-300'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
                <span>{layout.leftHanded ? 'Left Hand' : 'Right Hand'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  updateLayout({ ...layout, dragToAim: !layout.dragToAim });
                }}
                className={`min-h-[36px] px-2 py-1 rounded border font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  layout.dragToAim
                    ? 'bg-amber-950/75 border-amber-400 text-amber-200'
                    : 'bg-black/60 border-white/15 text-stone-300'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span>{layout.dragToAim ? 'Drag Aim' : 'Quick Tap'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  updateLayout(DEFAULT_MOBILE_LAYOUT);
                }}
                className="min-h-[36px] px-2 py-1 rounded border border-rose-500/50 bg-rose-950/40 text-rose-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analog Joystick Capture Zone (Left normally, Right when Left-Handed Flip active) */}
      <div
        onPointerDown={handleStickZoneDown}
        onPointerMove={handleStickZoneMove}
        onPointerUp={handleStickZoneUp}
        onPointerCancel={handleStickZoneUp}
        role="application"
        aria-label="Dynamic Movement Analog Zone"
        className={`fixed top-[70px] bottom-0 w-[48vw] z-20 touch-none select-none ${
          customizing ? 'pointer-events-none' : 'pointer-events-auto'
        } ${layout.leftHanded ? 'right-0' : 'left-0'}`}
        style={{ touchAction: 'none' }}
      >
        {stickOrigin && !customizing ? (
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
              className="pointer-events-none rounded-full border-2 flex items-center justify-center"
              style={{
                width: knobSizePx,
                height: knobSizePx,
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
          <div
            className={`pointer-events-none fixed bottom-3 flex flex-col items-center gap-0.5 ${
              customizing ? 'opacity-80' : 'opacity-30'
            } ${layout.leftHanded ? 'right-3' : 'left-3'}`}
          >
            <div
              className="rounded-full border border-dashed border-stone-300/70 bg-black/15 flex items-center justify-center"
              style={{ width: Math.round(padSizePx * 0.62), height: Math.round(padSizePx * 0.62) }}
            >
              <div
                className="w-7 h-7 rounded-full border border-stone-300/60 flex items-center justify-center"
                style={{ borderColor: `${playerColor}88` }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-white/75" />
              </div>
            </div>
            <span className="font-mono-num text-[8px] text-stone-200 tracking-wider [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
              MOVE ({layout.leftHanded ? 'RIGHT' : 'LEFT'})
            </span>
          </div>
        )}
      </div>

      {/* Drag-to-Aim Floating Wheel + Cancel Target */}
      {activeAim?.dragged && !customizing && (
        <div className="pointer-events-none fixed inset-0 z-30">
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

      {/* Bottom Center Skip Intro on Mobile */}
      {showSkipIntro && onSkipIntro && !customizing && (
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            onSkipIntro();
          }}
          className="pointer-events-auto fixed bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 min-h-[44px] rounded-md bg-black/85 border border-amber-500/80 text-amber-200 font-mono-num text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <FastForward className="w-4 h-4 text-amber-400" />
          <span>Skip Intro</span>
        </button>
      )}

      {/* Action Dock (Right normally, Left when Left-Handed) */}
      <div
        className={`pointer-events-auto fixed bottom-2.5 sm:bottom-3.5 ${
          customizing ? 'z-40' : 'z-25'
        } flex flex-col gap-2 select-none touch-none ${
          layout.leftHanded ? 'left-2.5 sm:left-4 items-start' : 'right-2.5 sm:right-4 items-end'
        }`}
        style={{ touchAction: 'none' }}
      >
        {/* Top utility row: Interact/Chest/Shop + Bag + Flask + Mount */}
        <div className={`flex items-center gap-2 ${layout.leftHanded ? 'flex-row-reverse' : ''}`}>
          {renderSlotButton(ALL_SLOT_IDS[0])}
          {renderSlotButton(ALL_SLOT_IDS[1])}
          {renderSlotButton(ALL_SLOT_IDS[2])}
          {renderSlotButton(ALL_SLOT_IDS[3])}
        </div>

        {/* Middle Skills Row (S2, S3, S4) */}
        <div className={`flex items-center gap-2 ${layout.leftHanded ? 'flex-row-reverse' : ''}`}>
          {renderSlotButton(ALL_SLOT_IDS[4])}
          {renderSlotButton(ALL_SLOT_IDS[5])}
          {renderSlotButton(ALL_SLOT_IDS[6])}
        </div>

        {/* Bottom Primary Thumb Row: Basic Attack + Skill 1 + Dash */}
        <div className={`flex items-end gap-2.5 ${layout.leftHanded ? 'flex-row-reverse' : ''}`}>
          {renderSlotButton(ALL_SLOT_IDS[7])}
          {renderSlotButton(ALL_SLOT_IDS[8])}
          {renderSlotButton(ALL_SLOT_IDS[9])}
        </div>
      </div>
    </>
  );
});
