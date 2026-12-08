import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Home, Play, Sparkles, Trophy, Volume2, VolumeX, Skull, Flame, AlertTriangle, Shield, Swords, Zap, Clock, HeartPulse, X, Maximize2, Minimize2, Gamepad2, CheckCircle2, Briefcase, Coins, FlaskConical, ScrollText, Store, Trash2, Wifi, RefreshCw, SlidersHorizontal, Keyboard, Map as MapIcon, Users, Eye, Lightbulb, Lock, Smartphone, Crosshair, Film, Pause, Gem, PackageOpen, KeyRound, Unlock } from 'lucide-react';
import { BoonDef, CheatsConfig, ChestDrop, ChestLootEntry, ChestRarity, computeRecallYieldMultiplier, ControlsConfig, DEFAULT_CHEATS, DEFAULT_HUD_SETTINGS, DIFFICULTY_SETTINGS, DifficultyKey, FinalVoteState, GAME_VERSION, getDifficultyLootMultiplier, getScrollUpgradeSummary, HERO_CLASSES, HudSettings, LOOT_RARITY_META, LootItem, MAX_INVENTORY_SLOTS, normalizeRelicQualities, PlayerControls, PlayerHudState, PlayerId, RECALL_SHARDS_REQUIRED, RunSummary, ShopItem, SkillEffectId, SkillScrollItem, StageKey, WEAPONS_CATALOG, WeaponClassId } from '../game/types';
import { COSMETICS_CATALOG, SKILL_EFFECTS_CATALOG, SoulsProfile } from '../game/cosmetics';
import { formatDuration } from './PixelHeart';
import { soundEngine } from '../game/soundEngine';

function formatKeyName(key: string): string {
  if (!key) return '---';
  if (key === ' ') return 'SPACE';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'enter') return 'ENTER';
  if (key === 'shift') return 'SHIFT';
  if (key === 'control') return 'CTRL';
  if (key === 'alt') return 'ALT';
  if (key === 'tab') return 'TAB';
  return key.toUpperCase();
}

interface ControlsModalProps {
  controls: ControlsConfig;
  numPlayers: number;
  hudSettings?: HudSettings;
  onChangeHudSettings?: (next: HudSettings) => void;
  onResetPartyPos?: () => void;
  showTouchControls?: boolean;
  onToggleTouchControls?: () => void;
  onOpenMobileCustomizer?: () => void;
  optimizeConnection?: boolean;
  onOptimizeConnection?: () => void;
  onOptimizeAllConnections?: () => void;
  musicVol?: number;
  sfxVol?: number;
  isMuted?: boolean;
  onMusicChange?: (v: number) => void;
  onSfxChange?: (v: number) => void;
  onToggleMute?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onResetControls?: () => void;
  onChange: (next: ControlsConfig) => void;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({
  controls,
  numPlayers,
  hudSettings = DEFAULT_HUD_SETTINGS,
  onChangeHudSettings,
  onResetPartyPos,
  showTouchControls = false,
  onToggleTouchControls,
  onOpenMobileCustomizer,
  optimizeConnection = false,
  onOptimizeConnection,
  onOptimizeAllConnections,
  musicVol = 0.65,
  sfxVol = 0.8,
  isMuted = false,
  onMusicChange,
  onSfxChange,
  onToggleMute,
  isFullscreen = false,
  onToggleFullscreen,
  onResetControls,
  onChange,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'audio' | 'controls' | 'hud' | 'network'>('audio');
  const [listening, setListening] = useState<{ player: 1 | 2; action: keyof PlayerControls } | null>(null);

  useEffect(() => {
    if (!listening) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        setListening(null);
        return;
      }
      const next: ControlsConfig = {
        p1: { ...controls.p1 },
        p2: { ...controls.p2 },
      };
      if (listening.player === 1) next.p1[listening.action] = key;
      else next.p2[listening.action] = key;
      onChange(next);
      setListening(null);
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [listening, controls, onChange]);

  const actions: { key: keyof PlayerControls; label: string }[] = [
    { key: 'up', label: 'Move Up' },
    { key: 'down', label: 'Move Down' },
    { key: 'left', label: 'Move Left' },
    { key: 'right', label: 'Move Right' },
    { key: 'dash', label: 'Dash' },
    { key: 'ability', label: 'Skill 1 / Interact' },
    { key: 'skill2', label: 'Skill 2' },
    { key: 'skill3', label: 'Skill 3' },
    { key: 'skill4', label: 'Skill 4 (Ult)' },
    { key: 'potion', label: 'Crimson Flask' },
    { key: 'bag', label: 'Bag / Inventory' },
  ];

  const updateHud = (patch: Partial<HudSettings>) => {
    if (!onChangeHudSettings) return;
    onChangeHudSettings({ ...hudSettings, ...patch });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#0c0d14] border border-white/15 rounded-xl p-5 sm:p-6 space-y-5 max-h-[90dvh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-amber-300" />
            <h2 className="font-souls text-base font-bold text-stone-100 tracking-wide">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 4-Tab Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-lg bg-white/[0.03] border border-white/10">
          {(
            [
              { id: 'audio', label: 'Audio & VFX', icon: <Volume2 className="w-3.5 h-3.5" /> },
              { id: 'controls', label: 'Controls', icon: <Keyboard className="w-3.5 h-3.5" /> },
              { id: 'hud', label: 'Camera & HUD', icon: <Eye className="w-3.5 h-3.5" /> },
              { id: 'network', label: 'Online', icon: <Wifi className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setActiveTab(tab.id);
              }}
              className={`py-2 px-2.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-white/12 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'audio' && (
          <div className="space-y-4">
            {/* Audio */}
            <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <span className="font-semibold text-stone-200">Sound Levels</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playBoonSelect();
                    }}
                    className="px-2.5 py-1 rounded-md border border-white/10 hover:border-white/25 text-stone-300 text-[11px] cursor-pointer"
                  >
                    Test SFX
                  </button>
                  {onToggleMute && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        onToggleMute();
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                        isMuted
                          ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                          : 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/35'
                      }`}
                    >
                      {isMuted ? 'Muted' : 'Sound On'}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-stone-300 shrink-0">Music</span>
                <div className="flex items-center gap-2.5 flex-1 max-w-[260px]">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(musicVol * 100)}
                    onChange={(e) => onMusicChange?.(Number(e.target.value) / 100)}
                    className="flex-1 accent-amber-400 cursor-pointer"
                  />
                  <span className="w-10 text-right font-mono-num text-stone-200 tabular-nums">
                    {isMuted ? '0%' : `${Math.round(musicVol * 100)}%`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-stone-300 shrink-0">Effects (SFX)</span>
                <div className="flex items-center gap-2.5 flex-1 max-w-[260px]">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(sfxVol * 100)}
                    onChange={(e) => onSfxChange?.(Number(e.target.value) / 100)}
                    className="flex-1 accent-cyan-400 cursor-pointer"
                  />
                  <span className="w-10 text-right font-mono-num text-stone-200 tabular-nums">
                    {isMuted ? '0%' : `${Math.round(sfxVol * 100)}%`}
                  </span>
                </div>
              </div>
            </div>

            {/* Effects & Display */}
            {onChangeHudSettings && (
              <>
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-stone-200">Effects Density</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'full', label: 'Full' },
                        { id: 'medium', label: 'Balanced' },
                        { id: 'low', label: 'Low' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          updateHud({ particleDensity: opt.id });
                        }}
                        className={`py-2 px-2 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                          (hudSettings.particleDensity || 'full') === opt.id
                            ? 'bg-white/12 border-white/30 text-white'
                            : 'bg-transparent border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {onToggleFullscreen && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onToggleFullscreen();
                      }}
                      className="px-3.5 py-2.5 rounded-lg border border-white/10 bg-white/[0.025] hover:border-white/25 flex items-center justify-between gap-2 cursor-pointer transition-colors text-stone-200"
                    >
                      <span className="flex items-center gap-2">
                        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                        <span>Fullscreen</span>
                      </span>
                      <span className={`font-mono-num text-[11px] font-semibold ${isFullscreen ? 'text-emerald-300' : 'text-stone-500'}`}>
                        {isFullscreen ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  )}

                  {(
                    [
                      { key: 'disableScreenShake', label: 'Disable Screen Shake' },
                      { key: 'disableHitFlashes', label: 'Disable Hit Flashes' },
                      { key: 'hideFloatingText', label: 'Hide Damage Numbers' },
                      { key: 'autoSkipBossIntro', label: 'Skip Boss Intros' },
                    ] as const
                  ).map((tog) => {
                    const active = Boolean(hudSettings[tog.key]);
                    return (
                      <button
                        key={tog.key}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          updateHud({ [tog.key]: !active });
                        }}
                        className="px-3.5 py-2.5 rounded-lg border border-white/10 bg-white/[0.025] hover:border-white/25 flex items-center justify-between gap-2 cursor-pointer transition-colors text-stone-200"
                      >
                        <span className="truncate">{tog.label}</span>
                        <span className={`font-mono-num text-[11px] font-semibold ${active ? 'text-emerald-300' : 'text-stone-500'}`}>
                          {active ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'controls' && (
          <div className="space-y-4">
            <div className="space-y-2">
              {onToggleTouchControls && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onToggleTouchControls();
                  }}
                  className="w-full px-4 py-3 rounded-lg border border-white/10 bg-white/[0.03] hover:border-white/25 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                >
                  <div>
                    <div className="text-xs font-semibold text-stone-100 flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Mobile Controls</span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Floating joystick &amp; drag-to-aim skill buttons.
                    </p>
                  </div>
                  <span className={`font-mono-num text-xs font-semibold ${showTouchControls ? 'text-emerald-300' : 'text-stone-500'}`}>
                    {showTouchControls ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {onOpenMobileCustomizer && showTouchControls && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onClose();
                    onOpenMobileCustomizer();
                  }}
                  className="w-full px-4 py-3 rounded-lg border border-cyan-500/45 bg-cyan-950/35 hover:bg-cyan-900/45 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                >
                  <div>
                    <div className="text-xs font-semibold text-cyan-200 flex items-center gap-2">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Customize / Remap Touch Buttons</span>
                    </div>
                    <p className="text-[11px] text-cyan-300/75 mt-0.5">
                      Drag buttons on screen, swap skill slots, scale sizes, flip left-handed.
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-cyan-200">OPEN →</span>
                </button>
              )}

              {onChangeHudSettings && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    updateHud({ mouseAiming: !Boolean(hudSettings.mouseAiming) });
                  }}
                  className="w-full px-4 py-3 rounded-lg border border-white/10 bg-white/[0.03] hover:border-white/25 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                >
                  <div>
                    <div className="text-xs font-semibold text-stone-100 flex items-center gap-2">
                      <Crosshair className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Mouse Aiming</span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Aim throwable skills toward the cursor instead of facing direction.
                    </p>
                  </div>
                  <span className={`font-mono-num text-xs font-semibold ${hudSettings.mouseAiming ? 'text-cyan-300' : 'text-stone-500'}`}>
                    {hudSettings.mouseAiming ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([1, 2] as const).map((pid) => {
                const pCtrl = pid === 1 ? controls.p1 : controls.p2;
                return (
                  <div key={pid} className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                      <h3 className="text-xs font-semibold text-stone-200">
                        Player {pid} Keybinds
                      </h3>
                      {pid === 2 && (
                        <span className="text-[10px] font-mono-num text-cyan-300/90">
                          {numPlayers === 2 ? '2P Active' : '2P Local'}
                        </span>
                      )}
                    </div>
                    {actions.map((act) => {
                      const isL = listening?.player === pid && listening?.action === act.key;
                      return (
                        <div key={act.key} className="flex items-center justify-between gap-2 text-xs py-0.5">
                          <span className="text-stone-300 truncate">{act.label}</span>
                          <button
                            type="button"
                            onClick={() => setListening({ player: pid, action: act.key })}
                            className={`min-w-[74px] py-1 px-2 rounded-md border font-mono-num text-xs cursor-pointer shrink-0 ${
                              isL
                                ? 'bg-amber-500/25 border-amber-400 text-amber-200 animate-pulse'
                                : 'bg-black/40 border-white/15 text-stone-200 hover:border-white/35'
                            }`}
                          >
                            {isL ? 'Press...' : formatKeyName(pCtrl[act.key])}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400 px-1">
              <span>Skip Boss Intro: TAB · Pause: ESC (ESC cancels rebind)</span>
              {onResetControls && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onResetControls();
                  }}
                  className="text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Keys</span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'hud' && (
          <div className="space-y-4">
            {!onChangeHudSettings ? (
              <p className="text-xs text-stone-400">HUD settings save automatically.</p>
            ) : (
              <>
                {/* Camera Follow */}
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-stone-200">Camera Follow</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'team', label: 'Team Follow', sub: 'Frame party & boss' },
                        { id: 'self', label: 'Focus On You', sub: 'Follow only your hero' },
                      ] as const
                    ).map((opt) => {
                      const active = (hudSettings.cameraMode || 'team') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            updateHud({ cameraMode: opt.id });
                          }}
                          className={`min-h-[42px] px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-white/10 border-white/30 text-white'
                              : 'bg-transparent border-white/10 text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[11px] text-stone-400">{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scale & Opacity */}
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-stone-300 shrink-0">HUD Size</span>
                    <div className="flex items-center gap-2.5 flex-1 max-w-[240px]">
                      <input
                        type="range"
                        min={75}
                        max={120}
                        step={5}
                        value={Math.round(hudSettings.scale * 100)}
                        onChange={(e) => updateHud({ scale: Number(e.target.value) / 100 })}
                        className="flex-1 accent-cyan-400 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono-num text-stone-200 tabular-nums">
                        {Math.round(hudSettings.scale * 100)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-stone-300 shrink-0">HUD Opacity</span>
                    <div className="flex items-center gap-2.5 flex-1 max-w-[240px]">
                      <input
                        type="range"
                        min={35}
                        max={100}
                        step={5}
                        value={Math.round(hudSettings.opacity * 100)}
                        onChange={(e) => updateHud({ opacity: Number(e.target.value) / 100 })}
                        className="flex-1 accent-purple-400 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono-num text-stone-200 tabular-nums">
                        {Math.round(hudSettings.opacity * 100)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-stone-300 shrink-0">Map Opacity</span>
                    <div className="flex items-center gap-2.5 flex-1 max-w-[240px]">
                      <input
                        type="range"
                        min={25}
                        max={100}
                        step={5}
                        value={Math.round(hudSettings.mapOpacity * 100)}
                        onChange={(e) => updateHud({ mapOpacity: Number(e.target.value) / 100 })}
                        className="flex-1 accent-amber-400 cursor-pointer"
                      />
                      <span className="w-10 text-right font-mono-num text-stone-200 tabular-nums">
                        {Math.round(hudSettings.mapOpacity * 100)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Map Position */}
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-stone-200">Map Corner</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'top-left', label: 'Top Left' },
                        { id: 'top-right', label: 'Top Right' },
                        { id: 'bottom-right', label: 'Bottom Right' },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => updateHud({ mapPosition: pos.id })}
                        className={`py-1.5 px-2 rounded-md border text-xs font-medium cursor-pointer ${
                          hudSettings.mapPosition === pos.id
                            ? 'bg-white/12 border-white/30 text-white'
                            : 'bg-transparent border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visibility Toggles */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      { key: 'showMap', label: 'Floor Map' },
                      { key: 'showPartyHealth', label: 'Party Health' },
                      { key: 'showPing', label: 'Ping Meter' },
                      { key: 'showGoldCounter', label: 'Gold Counter' },
                      { key: 'showBossBar', label: 'Boss Health Bar' },
                      { key: 'showExtraUi', label: 'Run Metrics' },
                      { key: 'compactSkills', label: 'Compact Skills' },
                    ] as const
                  ).map((tog) => {
                    const active = Boolean(hudSettings[tog.key]);
                    return (
                      <button
                        key={tog.key}
                        type="button"
                        onClick={() => updateHud({ [tog.key]: !active })}
                        className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.025] hover:border-white/25 flex items-center justify-between gap-2 cursor-pointer transition-colors text-stone-200"
                      >
                        <span className="truncate">{tog.label}</span>
                        <span className={`font-mono-num text-[11px] font-semibold ${active ? 'text-emerald-300' : 'text-stone-500'}`}>
                          {active ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-end gap-4 text-xs pt-1">
                  {onResetPartyPos && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onResetPartyPos();
                      }}
                      className="text-stone-400 hover:text-stone-200 cursor-pointer"
                    >
                      Reset Party Position
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onChangeHudSettings(DEFAULT_HUD_SETTINGS);
                      onResetPartyPos?.();
                    }}
                    className="text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    Reset HUD Defaults
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'network' && (
          <div className="space-y-3">
            {onOptimizeAllConnections && (
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-2.5">
                <div className="text-xs font-semibold text-stone-100">Reset Party Connections</div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Pauses briefly to clear packet queues and resync every player.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onClose();
                    onOptimizeAllConnections();
                  }}
                  className="w-full py-2.5 px-3 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resync Party Now</span>
                </button>
              </div>
            )}

            {onOptimizeConnection && (
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-100">Low-Bandwidth Sync</span>
                  <span className={`font-mono-num text-xs font-semibold ${optimizeConnection ? 'text-emerald-300' : 'text-stone-500'}`}>
                    {optimizeConnection ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Reduces cosmetic data in network packets to keep ping steady.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOptimizeConnection();
                  }}
                  className="w-full py-2 px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-stone-200 text-xs font-medium cursor-pointer"
                >
                  {optimizeConnection ? 'Switch to Standard Sync' : 'Enable Low-Bandwidth Sync'}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-lg bg-stone-100 hover:bg-white text-stone-950 text-xs font-semibold cursor-pointer transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface PauseModalProps {
  musicVol: number;
  sfxVol: number;
  isFullscreen: boolean;
  fullscreenNote?: string | null;
  showTouchControls: boolean;
  onlineRole?: 'none' | 'host' | 'guest';
  roomCode?: string;
  optimizeConnection?: boolean;
  onOptimizeConnection?: () => void;
  onOptimizeAllConnections?: () => void;
  pausedBy?: PlayerId;
  pausedByName?: string;
  onMusicChange: (v: number) => void;
  onSfxChange: (v: number) => void;
  onToggleFullscreen: () => void;
  onToggleTouchControls: () => void;
  onResume: () => void;
  onControls: () => void;
  onCheats: () => void;
  canUseCheats?: boolean;
  onAdmin?: () => void;
  cheatsActive?: boolean;
  onRestart: () => void;
  onMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  musicVol,
  sfxVol,
  isFullscreen,
  fullscreenNote,
  showTouchControls,
  onlineRole = 'none',
  roomCode,
  optimizeConnection = false,
  onOptimizeConnection,
  onOptimizeAllConnections,
  pausedBy,
  pausedByName,
  onMusicChange,
  onSfxChange,
  onToggleFullscreen,
  onToggleTouchControls,
  onResume,
  onControls,
  onCheats,
  canUseCheats = true,
  onAdmin,
  cheatsActive,
  onRestart,
  onMenu,
}) => {
  const isOnline = onlineRole !== 'none';

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#09090e] border border-slate-700 rounded-lg p-6 space-y-5 max-h-[92dvh] overflow-y-auto">
        <div className="text-center space-y-1">
          <h2 className="font-arcade text-base text-white">PAUSED · SETTINGS</h2>
          {isOnline && roomCode && (
            <p className="font-mono-num text-[11px] text-emerald-300 font-bold tracking-wider">
              ROOM CODE: <span className="select-all text-white">{roomCode}</span>
            </p>
          )}
          {isOnline && pausedBy && (
            <p className="font-mono-num text-[11px] text-amber-300">
              Paused by {pausedByName || `Player ${pausedBy}`}
            </p>
          )}
        </div>

        <div className="space-y-3 bg-black/70 border border-slate-800 rounded-md p-3.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Volume2 className="w-3.5 h-3.5" /> Music
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={musicVol}
              onChange={(e) => onMusicChange(parseFloat(e.target.value))}
              className="w-36 accent-red-500"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Volume2 className="w-3.5 h-3.5" /> SFX
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={sfxVol}
              onChange={(e) => onSfxChange(parseFloat(e.target.value))}
              className="w-36 accent-cyan-400"
            />
          </div>

          <div className="pt-2.5 border-t border-slate-800/80 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={`min-h-[42px] px-2.5 py-2 rounded border font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                isFullscreen
                  ? 'bg-cyan-950/50 border-cyan-500/70 text-cyan-200 hover:bg-cyan-900/50'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 shrink-0" /> : <Maximize2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`min-h-[42px] px-2.5 py-2 rounded border font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                showTouchControls
                  ? 'bg-amber-950/50 border-amber-500/70 text-amber-200 hover:bg-amber-900/50'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              <span>{showTouchControls ? 'Mobile: ON' : 'Mobile: OFF'}</span>
            </button>
          </div>
          {fullscreenNote && (
            <p className="text-[11px] text-amber-300/90 text-center leading-snug">{fullscreenNote}</p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" /> Resume
          </button>
          <button
            type="button"
            onClick={onControls}
            className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>HUD &amp; Controls Settings</span>
          </button>
          {isOnline && onOptimizeAllConnections ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onOptimizeAllConnections();
              }}
              className="w-full py-2.5 rounded-md border border-emerald-400 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_0_18px_rgba(16,185,129,0.28)]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Optimize All Connections (Fix Lag/Ping)</span>
            </button>
          ) : (
            onOptimizeConnection && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOptimizeConnection();
                }}
                className={`w-full py-2.5 rounded-md border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  optimizeConnection
                    ? 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-600/70 text-emerald-200'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>{optimizeConnection ? 'Optimize Connection: ON (Re-Sync)' : 'Optimize Connection (Bad Ping)'}</span>
              </button>
            )
          )}
          {!isOnline && canUseCheats && (
            <button
              type="button"
              onClick={onCheats}
              className={`w-full py-2.5 rounded-md border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                cheatsActive
                  ? 'bg-red-950/60 hover:bg-red-900/60 border-red-600/80 text-amber-300'
                  : 'bg-slate-900 hover:bg-slate-800 border-amber-700/60 text-amber-300'
              }`}
            >
              <Skull className="w-3.5 h-3.5 text-red-400" />
              <span>{cheatsActive ? 'Cheats (SHAME ON YOU)' : 'Cheats & Forbidden Tome'}</span>
            </button>
          )}
          {onlineRole !== 'guest' && onAdmin && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onAdmin();
              }}
              className="w-full py-2.5 rounded-md bg-amber-950/45 hover:bg-amber-900/60 border border-amber-500/60 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span>Admin Console</span>
            </button>
          )}
          {onlineRole !== 'guest' && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restart Run
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="w-full py-2.5 rounded-md bg-black hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" /> {isOnline ? 'Leave Online Match' : 'Main Menu'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const OptimizeLoadingModal: React.FC<{
  step: string;
  progress: number;
  players?: PlayerHudState[];
  pingByPlayer?: Record<number, number | null>;
}> = ({ step, progress, players = [], pingByPlayer = {} }) => {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <div className="fixed inset-0 z-55 bg-black/88 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#09080f] border-2 border-emerald-500/75 rounded-lg p-6 space-y-5 shadow-[0_0_50px_rgba(16,185,129,0.25)]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-md bg-emerald-950/75 border border-emerald-400/70 flex items-center justify-center shrink-0">
            <RefreshCw className={`w-5 h-5 text-emerald-300 ${pct < 100 ? 'animate-spin' : ''}`} />
          </div>
          <div className="min-w-0">
            <h2 className="font-arcade text-xs sm:text-sm text-emerald-200 tracking-wide">
              OPTIMIZING CONNECTIONS
            </h2>
            <p className="font-mono-num text-[11px] text-slate-400 mt-0.5 truncate">
              {step}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="w-full h-3 rounded-sm bg-black border border-emerald-800/80 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-cyan-300 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono-num text-[11px]">
            <span className="text-emerald-300 font-bold">{pct < 100 ? 'CALIBRATING PARTY LINKS...' : 'COMPLETE'}</span>
            <span className="text-white font-bold">{pct}%</span>
          </div>
        </div>

        {players.length > 0 && (
          <div className="bg-black/75 border border-slate-800 rounded p-3 space-y-1.5">
            <div className="font-mono-num text-[10px] text-slate-400 uppercase tracking-wider">
              Live Party Ping
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {players.map((pl) => {
                const ms = pl.id === 1 ? 0 : pingByPlayer[pl.id] ?? null;
                return (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-stone-950/85 border border-stone-800 font-mono-num text-[10px]"
                  >
                    <span className="text-stone-200 font-semibold truncate">{pl.name || `P${pl.id}`}</span>
                    <span
                      className={`font-bold ${
                        ms === null
                          ? 'text-stone-400'
                          : ms <= 70
                          ? 'text-emerald-300'
                          : ms <= 140
                          ? 'text-amber-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {ms === null ? '--ms' : `${ms}ms`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface CheatsModalProps {
  cheats: CheatsConfig;
  cheatsUsed: boolean;
  inRun: boolean;
  soloOnlyBlocked?: boolean;
  onChange: (next: CheatsConfig) => void;
  onHealParty?: () => void;
  onClearExpose?: () => void;
  onWarpStage?: (stage: StageKey) => void;
  onClose: () => void;
}

const CHEAT_OPTIONS: {
  key: keyof CheatsConfig;
  label: string;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}[] = [
  {
    key: 'godMode',
    label: 'Undying Vessel (God Mode)',
    desc: 'Immune to all enemy blades, orbs, beams & hazards.',
    icon: <Shield className="w-4 h-4 text-sky-400" />,
    accent: '#38bdf8',
  },
  {
    key: 'oneHitKill',
    label: 'Mortal Blade (One-Hit Boss Kill)',
    desc: 'Strike bosses in any phase and fell them in a single blow.',
    icon: <Swords className="w-4 h-4 text-red-400" />,
    accent: '#f87171',
  },
  {
    key: 'zeroCooldowns',
    label: 'Endless Stamina (Zero Cooldowns)',
    desc: 'Instant Dash & Hero Skill recharge with zero wait.',
    icon: <Zap className="w-4 h-4 text-amber-400" />,
    accent: '#fbbf24',
  },
  {
    key: 'alwaysArmed',
    label: 'Bound Blade (Always Armed)',
    desc: 'Your Blade never disarms after slicing foes or bosses.',
    icon: <Flame className="w-4 h-4 text-orange-400" />,
    accent: '#fb923c',
  },
  {
    key: 'permanentOverdrive',
    label: 'Abyssal Overdrive',
    desc: 'Permanent +35% speed surge & golden afterimage aura.',
    icon: <Sparkles className="w-4 h-4 text-yellow-300" />,
    accent: '#fde047',
  },
  {
    key: 'chronoSlowBullets',
    label: 'Chrono-Stasis (Slow Bullets)',
    desc: 'Slows all hostile projectiles to 25% velocity.',
    icon: <Clock className="w-4 h-4 text-cyan-300" />,
    accent: '#22d3ee',
  },
  {
    key: 'vitalityRegen',
    label: 'Crimson Regeneration',
    desc: 'Continuously restores +25 HP per second during combat.',
    icon: <HeartPulse className="w-4 h-4 text-emerald-400" />,
    accent: '#34d399',
  },
  {
    key: 'allRelics',
    label: 'All Soul Relics Unlocked',
    desc: 'Bestows all 6 permanent Boss Soul Relics & Aegis Shield.',
    icon: <Trophy className="w-4 h-4 text-purple-400" />,
    accent: '#c084fc',
  },
];

export const CheatsModal: React.FC<CheatsModalProps> = ({
  cheats,
  cheatsUsed,
  inRun,
  soloOnlyBlocked = false,
  onChange,
  onHealParty,
  onClearExpose,
  onWarpStage,
  onClose,
}) => {
  const anyOn = Object.values(cheats).some(Boolean);
  const showShame = anyOn || cheatsUsed;

  const toggle = (key: keyof CheatsConfig) => {
    if (soloOnlyBlocked) return;
    soundEngine.playUiClick();
    onChange({ ...cheats, [key]: !cheats[key] });
  };

  const setAll = (val: boolean) => {
    if (soloOnlyBlocked && val) return;
    soundEngine.playUiClick();
    const next = { ...DEFAULT_CHEATS };
    (Object.keys(next) as (keyof CheatsConfig)[]).forEach((k) => {
      next[k] = val;
    });
    onChange(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] bg-[#09080c] border border-stone-700 rounded-lg p-5 sm:p-6 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Skull className="w-5 h-5 text-red-500" />
            <div>
              <h2 className="font-souls text-lg font-bold text-stone-100 tracking-wider">
                FORBIDDEN TOME · CHEATS
              </h2>
              <p className="text-[11px] text-stone-400">
                Offline Singleplayer Only · Turning on cheats forfeits ALL Souls and ALL Dungeon Loot.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-400 hover:text-white cursor-pointer"
            aria-label="Close Cheats"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Offline Singleplayer + Zero Rewards Warning */}
        <div
          className={`rounded-md border px-3.5 py-2.5 text-xs font-mono-num space-y-1 ${
            soloOnlyBlocked
              ? 'border-red-500/80 bg-red-950/60 text-red-200'
              : 'border-amber-600/50 bg-amber-950/35 text-amber-200'
          }`}
        >
          <div className="font-bold uppercase tracking-wide flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {soloOnlyBlocked
                ? 'Cheats Locked — Offline 1P Singleplayer Only'
                : 'Offline 1P Singleplayer Only · 0 Souls & 0 Loot'}
            </span>
          </div>
          <p className="text-[11px] opacity-90">
            {soloOnlyBlocked
              ? 'Cheats cannot be used in Online Co-op or 2P Local mode. Switch to 1 PLAYER (Offline) to enable cheats.'
              : 'While any cheat is enabled, you cannot play 2P Local or Online Co-op, and you earn 0 Souls and 0 Dungeon Loot (chests & drops contain no loot).'}
          </p>
        </div>

        {/* Prominent SHAME ON YOU Banner whenever cheats are activated */}
        {showShame && (
          <div className="rounded-md border-2 border-red-600/80 bg-gradient-to-r from-red-950/80 via-[#1a080c] to-amber-950/60 px-4 py-3 text-center space-y-1 shadow-[0_0_24px_rgba(220,38,38,0.25)]">
            <div className="flex items-center justify-center gap-2 text-red-400 font-souls text-xl sm:text-2xl font-extrabold tracking-[0.2em]">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>SHAME ON YOU</span>
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            </div>
            <p className="text-xs text-amber-200/85 font-mono-num">
              0 Souls &amp; 0 Loot · The First Flame strips all spoils from dishonored runs.
            </p>
          </div>
        )}

        {/* Quick Toggle All */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono-num text-stone-400">
            Active Mods: <strong className="text-amber-300">{Object.values(cheats).filter(Boolean).length}/8</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={soloOnlyBlocked}
              onClick={() => setAll(true)}
              className="px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900/70 disabled:opacity-40 disabled:cursor-not-allowed border border-red-700/70 text-red-200 font-semibold cursor-pointer"
            >
              Unleash All
            </button>
            <button
              type="button"
              onClick={() => setAll(false)}
              className="px-2.5 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 font-semibold cursor-pointer"
            >
              Disable All
            </button>
          </div>
        </div>

        {/* 8 Toggleable Cheats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CHEAT_OPTIONS.map((opt) => {
            const on = cheats[opt.key];
            return (
              <button
                key={opt.key}
                type="button"
                disabled={soloOnlyBlocked}
                onClick={() => toggle(opt.key)}
                className={`text-left p-3 rounded-md border transition-all flex items-start justify-between gap-3 ${
                  soloOnlyBlocked
                    ? 'opacity-45 cursor-not-allowed bg-black/50 border-stone-800'
                    : on
                    ? 'cursor-pointer bg-stone-900/95 border-amber-500/80 shadow-[0_0_16px_rgba(245,158,11,0.14)]'
                    : 'cursor-pointer bg-black/70 border-stone-800 hover:border-stone-600'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 shrink-0">{opt.icon}</div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-100">{opt.label}</div>
                    <div className="text-[11px] text-stone-400 leading-snug mt-0.5">{opt.desc}</div>
                  </div>
                </div>
                <span
                  className={`font-mono-num text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                    on ? 'bg-amber-500 text-black' : 'bg-stone-800 text-stone-400'
                  }`}
                >
                  {on ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant In-Run Forbidden Actions */}
        {inRun && !soloOnlyBlocked && (
          <div className="border-t border-stone-800 pt-3.5 space-y-2.5">
            <div className="font-mono-num text-[10px] tracking-wider text-stone-400 uppercase">
              Instant Arena Commands
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onHealParty?.();
                }}
                className="py-2 px-3 rounded bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-700/70 text-emerald-200 text-xs font-semibold cursor-pointer"
              >
                Full Heal, Shield &amp; +10 Estus Kits
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onClearExpose?.();
                }}
                className="py-2 px-3 rounded bg-amber-950/60 hover:bg-amber-900/70 border border-amber-700/70 text-amber-200 text-xs font-semibold cursor-pointer"
              >
                Wipe Bullets / Expose Boss Now
              </button>
            </div>
            {onWarpStage && (
              <div className="space-y-1.5">
                <div className="font-mono-num text-[10px] text-stone-500 uppercase">Warp to Boss Fog Gate</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { stage: 'mechaBoss', label: 'Iron Destroyer' },
                      { stage: 'voidBoss', label: 'Void Phantom' },
                      { stage: 'oniBoss', label: 'Yamata-Oni' },
                      { stage: 'eclipseBoss', label: 'Solaris & Lunaris' },
                    ] as { stage: StageKey; label: string }[]
                  ).map((w) => (
                    <button
                      key={w.stage}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onWarpStage(w.stage);
                      }}
                      className="py-1.5 px-2 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 hover:border-amber-500 text-stone-200 text-[11px] font-semibold cursor-pointer truncate"
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-md bg-red-700 hover:bg-red-600 text-white text-xs font-semibold cursor-pointer"
        >
          {showShame ? 'Accept Shame & Continue' : 'Close Forbidden Tome'}
        </button>
      </div>
    </div>
  );
};

interface AdminModalProps {
  isUnlocked: boolean;
  onUnlockSuccess: () => void;
  cheats: CheatsConfig;
  inRun: boolean;
  canUseCheats?: boolean;
  soulsProfile: SoulsProfile;
  onUpdateCheats: (next: CheatsConfig) => void;
  onUnlockAllAccountItems: () => void;
  onGrantSouls: (amount: number) => void;
  onEquipSecretZodiac: (effectId?: SkillEffectId) => void;
  onMaxInRunSkills?: () => void;
  onSpawnInvader?: () => void;
  onHealParty?: () => void;
  onClearExpose?: () => void;
  onWarpStage?: (stage: StageKey) => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isUnlocked,
  onUnlockSuccess,
  cheats,
  inRun,
  canUseCheats = true,
  soulsProfile,
  onUpdateCheats,
  onUnlockAllAccountItems,
  onGrantSouls,
  onEquipSecretZodiac,
  onMaxInRunSkills,
  onSpawnInvader,
  onHealParty,
  onClearExpose,
  onWarpStage,
  onClose,
}) => {
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === 'blink123') {
      soundEngine.playBoonSelect();
      setErrorMsg(null);
      onUnlockSuccess();
    } else {
      soundEngine.playArmorClang();
      setErrorMsg('Incorrect Admin password.');
    }
  };

  const setAllCheats = (val: boolean) => {
    soundEngine.playUiClick();
    const next = { ...DEFAULT_CHEATS };
    (Object.keys(next) as (keyof CheatsConfig)[]).forEach((k) => {
      next[k] = val;
    });
    onUpdateCheats(next);
    setStatusNotice(val ? 'All combat cheats enabled.' : 'All combat cheats disabled.');
  };

  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-55 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
        <form
          onSubmit={handlePasswordSubmit}
          className="w-full max-w-sm bg-[#09080f] border-2 border-amber-500/70 rounded-xl p-6 space-y-4 shadow-[0_0_40px_rgba(245,158,11,0.2)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-stone-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-300">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-souls text-base font-bold text-stone-100 tracking-wider">
                  ADMIN AUTHENTICATION
                </h2>
                <p className="text-[11px] text-stone-400">
                  Enter developer passcode to unlock everything.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-400 hover:text-white cursor-pointer"
              aria-label="Close Admin"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-mono-num uppercase tracking-wider text-amber-300">
              Admin Password
            </label>
            <input
              type="password"
              autoFocus
              value={passwordInput}
              onChange={(e) => {
                setPasswordInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Enter passcode..."
              className="w-full px-3 py-2.5 rounded-lg bg-black border border-stone-700 focus:border-amber-400 outline-none text-sm text-white font-mono-num"
            />
            {errorMsg && (
              <p className="text-xs text-rose-400 font-semibold">{errorMsg}</p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock Admin</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-55 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] bg-[#09080f] border-2 border-amber-500/70 rounded-xl p-5 sm:p-6 flex flex-col gap-4 overflow-y-auto shadow-[0_0_45px_rgba(245,158,11,0.18)]">
        <div className="flex items-center justify-between gap-3 border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-400/60 text-amber-300">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-souls text-lg font-bold text-amber-200 tracking-wider">
                ADMIN DEVELOPER CONSOLE
              </h2>
              <p className="text-[11px] text-stone-400">
                Full access to all Secrets, Cosmetics, VFX, Cheats &amp; Boss Encounters.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-400 hover:text-white cursor-pointer"
            aria-label="Close Admin"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {statusNotice && (
          <div className="px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Section 1: Account & Secret Armory */}
        <div className="space-y-2.5 bg-black/60 border border-stone-800 rounded-lg p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-num text-[11px] tracking-wider uppercase text-amber-300 font-bold">
              Account &amp; Secret Vault ({soulsProfile.unlockedCosmetics.length}/{COSMETICS_CATALOG.length} Gear · {soulsProfile.unlockedSkillEffects.length}/{SKILL_EFFECTS_CATALOG.length} VFX)
            </span>
            <span className="font-mono-num text-xs text-amber-200 font-bold tabular-nums">
              {soulsProfile.souls.toLocaleString()} Souls
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playBoonSelect();
                onUnlockAllAccountItems();
                setStatusNotice('Unlocked ALL Cosmetics, ALL Skill Effects (12 Secret Zodiacs + Galaxy), +100,000 Souls!');
              }}
              className="py-2.5 px-3 rounded-lg bg-gradient-to-r from-amber-600/80 to-rose-600/80 hover:from-amber-500 hover:to-rose-500 border border-amber-300/70 text-white text-xs font-bold cursor-pointer"
            >
              Unlock All Gear + 13 Secrets
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playBoonSelect();
                onEquipSecretZodiac('galaxy_nebula');
                setStatusNotice('Unlocked & Equipped SECRET: Cosmic Galaxy VFX!');
              }}
              className="py-2.5 px-3 rounded-lg bg-indigo-950/75 hover:bg-indigo-900/75 border border-sky-400/70 text-sky-200 text-xs font-bold cursor-pointer"
            >
              Equip Cosmic Galaxy VFX
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onGrantSouls(100000);
                setStatusNotice('Granted +100,000 Souls to your Armory!');
              }}
              className="py-2.5 px-3 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/70 text-cyan-200 text-xs font-bold cursor-pointer"
            >
              +100,000 Souls
            </button>
          </div>
          <div className="pt-1 space-y-1.5">
            <div className="font-mono-num text-[10px] text-fuchsia-300/90 uppercase">
              Quick Equip Any of the 12 Secret Zodiacs
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
              {SKILL_EFFECTS_CATALOG.filter((fx) => fx.rarity === 'secret' && fx.id !== 'galaxy_nebula').map((fx) => {
                const isEquipped = soulsProfile.equippedSkillEffect === fx.id;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playBoonSelect();
                      onEquipSecretZodiac(fx.id);
                      setStatusNotice(`Equipped SECRET: ${fx.name}!`);
                    }}
                    className={`py-1 px-1.5 rounded border text-[10px] font-semibold truncate cursor-pointer ${
                      isEquipped
                        ? 'bg-fuchsia-700/80 border-fuchsia-300 text-white'
                        : 'bg-fuchsia-950/50 hover:bg-fuchsia-900/70 border-fuchsia-500/40 text-fuchsia-200'
                    }`}
                  >
                    {fx.name.replace('Zodiac: ', '')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 2: In-Run Sandbox & Invader Trigger */}
        <div className="space-y-2.5 bg-black/60 border border-stone-800 rounded-lg p-3.5">
          <div className="font-mono-num text-[11px] tracking-wider uppercase text-rose-300 font-bold">
            Live Run &amp; Boss Controls {inRun ? '(Active Match)' : '(Start a Run to Trigger)'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!inRun || !onMaxInRunSkills}
              onClick={() => {
                onMaxInRunSkills?.();
                setStatusNotice('All Weapons Skills Lv.5 unlocked, Full Heal, Shield & +5,000g granted!');
              }}
              className="py-2.5 px-3 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-40 disabled:cursor-not-allowed border border-amber-500/60 text-amber-200 text-xs font-bold cursor-pointer"
            >
              Max All Weapon Skills Lv.5 + 5,000g
            </button>
            <button
              type="button"
              disabled={!inRun || !onSpawnInvader}
              onClick={() => {
                onSpawnInvader?.();
                onClose();
              }}
              className="py-2.5 px-3 rounded-lg bg-rose-950/75 hover:bg-rose-900/80 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/70 text-rose-200 text-xs font-bold cursor-pointer"
            >
              Spawn Invader Boss (Dread Warden)
            </button>
            <button
              type="button"
              disabled={!inRun || !onHealParty}
              onClick={() => {
                soundEngine.playUiClick();
                onHealParty?.();
                setStatusNotice('Party healed, Shielded & +10 Estus Kits!');
              }}
              className="py-2 px-3 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-600/60 text-emerald-200 text-xs font-semibold cursor-pointer"
            >
              Full Heal &amp; +10 Estus Kits
            </button>
            <button
              type="button"
              disabled={!inRun || !onClearExpose}
              onClick={() => {
                soundEngine.playUiClick();
                onClearExpose?.();
                setStatusNotice('Bullets cleared & active Boss exposed (2x DMG)!');
              }}
              className="py-2 px-3 rounded-lg bg-sky-950/60 hover:bg-sky-900/70 disabled:opacity-40 disabled:cursor-not-allowed border border-sky-600/60 text-sky-200 text-xs font-semibold cursor-pointer"
            >
              Wipe Bullets / Expose Boss Now
            </button>
          </div>

          {inRun && onWarpStage && (
            <div className="pt-1 space-y-1.5">
              <div className="font-mono-num text-[10px] text-stone-400 uppercase">Warp Directly to Boss</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    { stage: 'mechaBoss', label: 'Iron Destroyer' },
                    { stage: 'voidBoss', label: 'Void Phantom' },
                    { stage: 'oniBoss', label: 'Yamata-Oni' },
                    { stage: 'eclipseBoss', label: 'Eclipse' },
                    { stage: 'invaderBoss', label: 'Invader Krax' },
                  ] as { stage: StageKey; label: string }[]
                ).map((w) => (
                  <button
                    key={w.stage}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onWarpStage(w.stage);
                      onClose();
                    }}
                    className={`py-1.5 px-2 rounded border text-[11px] font-semibold cursor-pointer truncate ${
                      w.stage === 'invaderBoss'
                        ? 'bg-rose-950/70 hover:bg-rose-900 border-rose-500/70 text-rose-200'
                        : 'bg-stone-900 hover:bg-stone-800 border-stone-700 hover:border-amber-500 text-stone-200'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Cheats Toggles (Offline 1P Solo Only) */}
        <div className="space-y-2.5 bg-black/60 border border-stone-800 rounded-lg p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-num text-[11px] tracking-wider uppercase text-stone-300 font-bold">
              Admin Cheats Override ({Object.values(cheats).filter(Boolean).length}/8)
              {!canUseCheats && ' · Offline 1P Only'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canUseCheats}
                onClick={() => setAllCheats(true)}
                className="px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900 disabled:opacity-40 disabled:cursor-not-allowed border border-red-600/70 text-red-200 text-[11px] font-bold cursor-pointer"
              >
                Enable All
              </button>
              <button
                type="button"
                onClick={() => setAllCheats(false)}
                className="px-2.5 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-[11px] font-semibold cursor-pointer"
              >
                Disable All
              </button>
            </div>
          </div>
          {!canUseCheats && (
            <div className="text-[11px] text-rose-300 font-mono-num">
              Cheats are disabled during Online Co-op &amp; 2P Local runs. Switch to Offline 1P Solo to use cheats (0 Souls &amp; 0 Loot).
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {CHEAT_OPTIONS.map((opt) => {
              const on = cheats[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={!canUseCheats}
                  onClick={() => {
                    if (!canUseCheats) return;
                    soundEngine.playUiClick();
                    onUpdateCheats({ ...cheats, [opt.key]: !on });
                  }}
                  className={`px-2.5 py-2 rounded border text-left text-[11px] font-semibold flex items-center justify-between gap-1.5 ${
                    !canUseCheats
                      ? 'opacity-45 cursor-not-allowed bg-stone-900/40 border-stone-800 text-stone-500'
                      : on
                      ? 'cursor-pointer bg-amber-950/60 border-amber-400/75 text-amber-200'
                      : 'cursor-pointer bg-stone-900/70 border-stone-800 text-stone-400 hover:border-stone-600'
                  }`}
                >
                  <span className="truncate">{opt.label.split(' (')[0]}</span>
                  <span className={on ? 'text-amber-300' : 'text-stone-500'}>{on ? 'ON' : 'OFF'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-lg bg-stone-100 hover:bg-white text-stone-950 text-xs font-bold cursor-pointer"
        >
          Close Admin Console
        </button>
      </div>
    </div>
  );
};

interface BoonDraftModalProps {
  clearedStage: StageKey;
  choices: BoonDef[];
  isWaitingForHost?: boolean;
  onPick: (boon: BoonDef) => void;
}

export const BoonDraftModal: React.FC<BoonDraftModalProps> = ({
  clearedStage,
  choices,
  isWaitingForHost = false,
  onPick,
}) => {
  const title =
    clearedStage === 'mechaBoss'
      ? 'HEIR OF IRON DESTROYED'
      : clearedStage === 'voidBoss'
      ? 'SOVEREIGN OF THE ABYSS FELLED'
      : 'DEMON SHOGUN FELLED';

  return (
    <div className="fixed inset-0 z-40 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono-num text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>{title}</span>
          </div>
          <h2 className="font-souls text-2xl sm:text-3xl font-bold text-stone-100">
            {isWaitingForHost ? 'HOST IS CHOOSING A RELIC...' : 'CHOOSE A BOSS SOUL RELIC'}
          </h2>
          <p className="text-xs text-stone-400">
            Kindle your frame before traversing the next fog gate (+30 HP restored).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {choices.map((boon) => (
            <button
              key={boon.id}
              type="button"
              disabled={isWaitingForHost}
              onClick={() => {
                if (isWaitingForHost) return;
                soundEngine.playUiClick();
                onPick(boon);
              }}
              className={`text-left p-5 rounded bg-[#0b0a0e] border border-stone-700 transition-all flex flex-col gap-3 ${
                isWaitingForHost
                  ? 'opacity-80 cursor-default'
                  : 'hover:border-amber-400 cursor-pointer hover:-translate-y-1'
              }`}
              style={{ boxShadow: `0 0 24px ${boon.accent}22` }}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl" style={{ color: boon.accent }}>
                  {boon.icon}
                </span>
                <span className="font-mono-num text-[10px] tracking-wider text-stone-400">
                  {boon.subtitle}
                </span>
              </div>
              <h3 className="font-souls text-sm font-bold text-white leading-relaxed">{boon.name}</h3>
              <p className="text-xs text-stone-300 leading-relaxed flex-1">{boon.description}</p>
              <div className="pt-2 border-t border-stone-800 text-xs font-semibold" style={{ color: boon.accent }}>
                {isWaitingForHost ? 'Host Selecting...' : 'Absorb Relic →'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface StageTransitionModalProps {
  nextStage: StageKey;
}

export const StageTransitionModal: React.FC<StageTransitionModalProps> = ({ nextStage }) => {
  const isVoid = nextStage === 'voidDungeon' || nextStage === 'voidBoss';
  const isEclipse = nextStage === 'eclipseBoss';
  const title = isEclipse
    ? 'THE ECLIPSE SANCTUM'
    : isVoid
    ? 'THE ABYSSAL VOID'
    : 'THE ONI SANCTUM';
  const sub = isEclipse
    ? 'Solaris & Lunaris, the Twin Sovereigns, descend at the zenith of ash.'
    : isVoid
    ? 'You traverse the fog. Void Phantom stirs in the dark.'
    : 'War drums echo beyond the ash. Yamata-Oni awaits.';

  return (
    <div className="fixed inset-0 z-40 bg-black/95 flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div
        className={`w-full max-w-xl py-4 border-y bg-gradient-to-r from-transparent via-black to-transparent font-souls text-xl sm:text-3xl font-bold ${
          isEclipse
            ? 'text-amber-300 border-sky-500/60'
            : isVoid
            ? 'text-purple-300 border-purple-700/60'
            : 'text-amber-400 border-amber-700/60'
        }`}
      >
        {title}
      </div>
      <p className="text-sm text-stone-400 max-w-md">{sub}</p>
      <div className="font-mono-num text-xs text-stone-500 animate-pulse pt-1">TRAVERSING THE FOG...</div>
    </div>
  );
};

interface EndScreenModalProps {
  summary: RunSummary;
  onlineRole?: 'none' | 'host' | 'guest';
  localPlayerId?: PlayerId;
  extractedLootSold?: boolean;
  onSellExtractedLoot?: () => void;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const EndScreenModal: React.FC<EndScreenModalProps> = ({
  summary,
  onlineRole = 'none',
  localPlayerId = 1,
  extractedLootSold = false,
  onSellExtractedLoot,
  onPlayAgain,
  onMainMenu,
}) => {
  const isVictory = summary.victory || Boolean(summary.extracted);
  const myExtractedLoot = summary.extractedLootByPlayer?.[localPlayerId] || [];
  const allExtractedLoot = summary.extractedLootByPlayer
    ? Object.values(summary.extractedLootByPlayer).flat()
    : [];
  const sellableLoot = myExtractedLoot.length > 0 ? myExtractedLoot : allExtractedLoot;
  const sellableTotal = sellableLoot.reduce((acc, it) => acc + it.soulValue * (it.quantity || 1), 0);
  const sellableCount = sellableLoot.reduce((acc, it) => acc + (it.quantity || 1), 0);
  const myLostLoot = summary.lostLootByPlayer?.[localPlayerId] || [];
  const allLostLoot = summary.lostLootByPlayer
    ? Object.values(summary.lostLootByPlayer).flat()
    : [];
  const lostLoot = myLostLoot.length > 0 ? myLostLoot : allLostLoot;
  const lostCount = lostLoot.reduce((acc, it) => acc + (it.quantity || 1), 0);

  const isPvp = summary.mode === 'pvp';
  const pvpSorted = isPvp && summary.pvpStandings ? [...summary.pvpStandings].sort((a, b) => b.points - a.points) : [];
  const pvpWinnerName = summary.pvpWinnerName || pvpSorted[0]?.name || 'Champion';
  const pvpWon = isPvp ? (summary.pvpWinnerId ? summary.pvpWinnerId === localPlayerId : summary.victory) : isVictory;

  return (
    <div className="fixed inset-0 z-40 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#0b0a0e] border border-stone-700 rounded-lg p-4 sm:p-6 space-y-4 text-center">
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Trophy className={`w-6 h-6 ${pvpWon ? 'text-amber-400' : 'text-red-500'}`} />
          </div>
          <div
            className={`py-2 border-y bg-gradient-to-r from-transparent to-transparent ${
              pvpWon
                ? 'via-amber-950/50 border-amber-600/60'
                : 'via-red-950/70 border-red-800/70'
            }`}
          >
            <h2
              className={`font-souls text-2xl sm:text-3xl font-extrabold tracking-widest ${
                pvpWon ? 'text-amber-300' : 'text-red-500'
              }`}
            >
              {isPvp
                ? pvpWon
                  ? 'PVP CHAMPION!'
                  : 'PVP MATCH COMPLETE'
                : summary.extracted
                ? 'RECALLED SAFELY'
                : summary.victory
                ? 'VICTORY ACHIEVED'
                : 'YOU DIED'}
            </h2>
          </div>
          <p className="text-xs text-stone-400">
            {isPvp
              ? `${pvpWinnerName} claimed 1st Place in the Separate-Dungeon Point Race!`
              : summary.extracted
              ? summary.extractionYieldPct !== undefined && summary.extractionYieldPct < 100
                ? `Your party extracted with an Unstable Recall Relic (${summary.extractionYieldPct}% yield).`
                : 'Your party channeled the Recall Relic and extracted with carried dungeon loot.'
              : summary.victory
              ? 'All four lords of ash—including the Twin Sovereigns—have fallen before your blade.'
              : 'Your party fell in the dark. Any carried dungeon loot was dropped on the floor.'}
          </p>
          {summary.extracted && summary.extractionYieldPct !== undefined && summary.extractionYieldPct < 100 && !summary.cheated && (
            <div className="mt-2 py-1.5 px-3 rounded border border-amber-500/70 bg-amber-950/55 text-amber-200 font-mono-num text-[11px] font-bold">
              INCOMPLETE RELIC EXTRACTION · {summary.extractionYieldPct}% LOOT &amp; SOULS YIELD APPLIED
            </div>
          )}
          {summary.cheated && (
            <div className="mt-2 py-1.5 px-3 rounded border border-red-600/80 bg-red-950/60 text-red-300 font-souls text-xs font-bold tracking-widest">
              SHAME ON YOU · FORBIDDEN ARTS INVOKED
            </div>
          )}
        </div>

        {/* Rank & Score */}
        <div className="bg-black/80 border border-stone-800 rounded p-4 flex items-center justify-around">
          <div>
            <div className="text-[11px] text-stone-400 uppercase">Rank</div>
            <div
              className={`font-souls text-3xl font-bold mt-1 ${
                summary.rank === 'S'
                  ? 'text-amber-400'
                  : summary.rank === 'A'
                  ? 'text-red-400'
                  : 'text-stone-200'
              }`}
            >
              {summary.rank}
            </div>
          </div>
          <div className="h-12 w-px bg-stone-800" />
          <div>
            <div className="text-[11px] text-stone-400 uppercase">Run Score</div>
            <div className="font-mono-num text-2xl font-bold text-white mt-1 tabular-nums">
              {summary.score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Persistent Souls Reward */}
        {summary.soulsEarned !== undefined && (
          <div className="bg-amber-950/25 border border-amber-500/40 rounded p-3 text-left space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-200 uppercase tracking-wide">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Souls Banked
                {summary.extracted && summary.extractionYieldPct !== undefined && summary.extractionYieldPct < 100 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-900/80 border border-amber-500/60 text-[9px] font-mono-num text-amber-200">
                    {summary.extractionYieldPct}% RELIC
                  </span>
                )}
              </span>
              <span className="font-mono-num text-lg font-extrabold text-amber-300 tabular-nums">
                +{(summary.soulsEarned || 0).toLocaleString()} SOULS
              </span>
            </div>
            {summary.soulsBreakdown ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] font-mono-num text-stone-300">
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Run Base</span>
                  <span>+{summary.soulsBreakdown.base}</span>
                </div>
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Bosses ({summary.bossesDefeated ?? 0})</span>
                  <span className="text-amber-300">+{summary.soulsBreakdown.bosses}</span>
                </div>
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Combat</span>
                  <span>+{summary.soulsBreakdown.combat}</span>
                </div>
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Technique</span>
                  <span className="text-cyan-300">+{summary.soulsBreakdown.technique}</span>
                </div>
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Victory</span>
                  <span className="text-emerald-300">+{summary.soulsBreakdown.victory}</span>
                </div>
                <div className="bg-black/50 rounded px-2 py-1 flex justify-between">
                  <span className="text-stone-400">Diff Mult</span>
                  <span className="text-purple-300">{summary.soulsBreakdown.multiplier}x</span>
                </div>
              </div>
            ) : summary.cheated ? (
              <div className="text-[11px] text-rose-300 font-semibold">
                0 Souls &amp; 0 Dungeon Loot — Cheats disable all Souls and forfeit all Loot.
              </div>
            ) : summary.soulsEarned === 0 ? (
              <div className="text-[11px] text-stone-400">
                No Souls awarded in Practice or Tutorial runs.
              </div>
            ) : null}
          </div>
        )}

        {/* Extracted Dungeon Loot (Sellable for Souls) or Lost Loot on Wipeout */}
        {isVictory && !summary.cheated && sellableLoot.length > 0 && (
          <div className="bg-emerald-950/20 border border-emerald-500/45 rounded p-3 text-left space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200 uppercase tracking-wide">
                <Gem className="w-4 h-4 text-emerald-400" />
                Extracted Loot ({sellableCount})
                {summary.extracted && summary.extractionYieldPct !== undefined && summary.extractionYieldPct < 100 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/60 text-[9px] font-mono-num text-amber-200">
                    {summary.extractionYieldPct}% VALUE
                  </span>
                )}
              </span>
              <span className="font-mono-num text-sm font-extrabold text-amber-300 tabular-nums">
                Value: +{sellableTotal} Souls
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pr-0.5">
              {sellableLoot.map((item) => {
                const meta = LOOT_RARITY_META[item.rarity];
                const qty = Math.max(1, item.quantity || 1);
                return (
                  <div
                    key={item.uid}
                    className="rounded border px-2 py-1.5 bg-black/70 flex items-center justify-between gap-1.5 font-mono-num text-[10px]"
                    style={{ borderColor: `${meta.color}66` }}
                  >
                    <span className="truncate text-stone-100">
                      <span style={{ color: meta.color }}>{item.icon}</span> {item.name}
                      {qty > 1 ? ` x${qty}` : ''}
                    </span>
                    <span className="text-amber-300 font-bold shrink-0 tabular-nums">
                      +{item.soulValue * qty}
                    </span>
                  </div>
                );
              })}
            </div>
            {onSellExtractedLoot && (
              <button
                type="button"
                disabled={extractedLootSold}
                onClick={() => {
                  soundEngine.playUiClick();
                  onSellExtractedLoot();
                }}
                className={`w-full py-2 rounded border font-mono-num text-xs font-bold transition-colors ${
                  extractedLootSold
                    ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300 cursor-default'
                    : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white cursor-pointer'
                }`}
              >
                {extractedLootSold
                  ? `SOLD EXTRACTED LOOT (+${sellableTotal} SOULS BANKED)`
                  : `SELL EXTRACTED LOOT (+${sellableTotal} SOULS)`}
              </button>
            )}
          </div>
        )}

        {!isVictory && !summary.cheated && lostLoot.length > 0 && (
          <div className="bg-red-950/25 border border-red-700/50 rounded p-3 text-left space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono-num text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-red-300 uppercase">
                <Skull className="w-4 h-4 text-red-400" />
                Loot Lost on Wipeout ({lostCount})
              </span>
              <span className="text-red-400 font-bold">0 SOULS</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {lostLoot.map((item) => {
                const meta = LOOT_RARITY_META[item.rarity];
                const qty = Math.max(1, item.quantity || 1);
                return (
                  <span
                    key={item.uid}
                    className="px-2 py-0.5 rounded border bg-black/60 font-mono-num text-[10px] text-stone-400 line-through"
                    style={{ borderColor: `${meta.color}44` }}
                  >
                    {item.icon} {item.name}
                    {qty > 1 ? ` x${qty}` : ''}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* PvP Separate-Dungeon Point Standings Podium */}
        {isPvp && pvpSorted.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-500/45 rounded p-3 text-left space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 uppercase tracking-wide">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>PvP Dungeon Standings</span>
              </span>
              <span className="font-mono-num text-[10px] text-stone-400">
                {pvpSorted.length} Contenders
              </span>
            </div>
            <div className="space-y-1.5">
              {pvpSorted.map((st, idx) => {
                const isMe = st.playerId === localPlayerId;
                return (
                  <div
                    key={st.playerId}
                    className={`rounded border px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono-num text-xs ${
                      idx === 0
                        ? 'bg-amber-950/45 border-amber-400/75'
                        : isMe
                        ? 'bg-cyan-950/35 border-cyan-500/60'
                        : 'bg-black/65 border-stone-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-arcade text-xs w-6 shrink-0 ${
                          idx === 0 ? 'text-amber-300' : idx === 1 ? 'text-stone-200' : 'text-stone-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                        style={{ backgroundColor: st.color }}
                      />
                      <span className="font-bold text-white truncate">
                        {st.name}
                        {isMe ? ' (YOU)' : ''}
                        {st.isBot ? ' [AI]' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-stone-300 tabular-nums shrink-0">
                      <span className="text-cyan-300">Floor {st.floorNumber}</span>
                      <span>{st.kills} Kills</span>
                      {st.bossesSlain > 0 && <span className="text-rose-300">{st.bossesSlain} Boss</span>}
                      <span>{st.chestsOpened} Chests</span>
                      <span className="text-sm font-extrabold text-amber-300">
                        {st.points.toLocaleString()} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Match Combat Record & Bragging Rights */}
        {summary.playerRecords && summary.playerRecords.length > 0 && (
          <div className="bg-black/75 border border-stone-800 rounded p-3 text-left space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-200 uppercase tracking-wide">
                <Swords className="w-4 h-4 text-cyan-400" />
                <span>Ending Match Record</span>
              </span>
              <span className="font-mono-num text-[10px] text-stone-400">
                Combat Breakdown
              </span>
            </div>
            <div className="space-y-2">
              {summary.playerRecords.map((rec) => {
                const isMe = rec.playerId === localPlayerId;
                const wDef = rec.weapon && rec.weapon !== 'none' ? WEAPONS_CATALOG.find((w) => w.id === rec.weapon) : null;
                const hDef = HERO_CLASSES.find((c) => c.id === rec.heroClass);
                return (
                  <div
                    key={rec.playerId}
                    className={`rounded border p-2.5 space-y-2 ${
                      isMe ? 'bg-stone-950/90 border-cyan-500/45' : 'bg-black/65 border-stone-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                          style={{ backgroundColor: rec.color }}
                        />
                        <span className="font-mono-num text-xs font-extrabold text-white truncate">
                          {rec.name}
                          {isMe ? ' (YOU)' : ''}
                        </span>
                        <span
                          className="font-mono-num text-[10px] font-semibold"
                          style={{ color: wDef?.accent || hDef?.accent || '#cbd5e1' }}
                        >
                          · {wDef?.shortTag || hDef?.name || 'HERO'}
                        </span>
                      </div>
                      {rec.awards && rec.awards.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {rec.awards.map((aw) => (
                            <span
                              key={aw}
                              className="px-1.5 py-0.5 rounded bg-amber-950/65 border border-amber-400/60 font-mono-num text-[9px] font-bold text-amber-200"
                            >
                              {aw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono-num text-[10px] tabular-nums">
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Damage</span>
                        <span className="text-rose-300 font-bold">{rec.damageDealt.toLocaleString()}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Boss DMG</span>
                        <span className="text-amber-300 font-bold">{rec.bossDamageDealt.toLocaleString()}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Healing</span>
                        <span className="text-emerald-300 font-bold">{rec.healingDone.toLocaleString()}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Kills</span>
                        <span className="text-white font-bold">
                          {rec.kills}{rec.bossesSlain > 0 ? ` (${rec.bossesSlain}B)` : ''}
                        </span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Chests</span>
                        <span className="text-yellow-300 font-bold">{rec.chestsOpened}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Grazes</span>
                        <span className="text-cyan-300 font-bold">{rec.grazes}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Taken</span>
                        <span className="text-stone-200 font-bold">{rec.damageTaken}</span>
                      </div>
                      <div className="bg-black/60 rounded px-2 py-1 flex justify-between">
                        <span className="text-stone-400">Deaths</span>
                        <span className={rec.deaths > 0 ? 'text-red-400 font-bold' : 'text-emerald-300 font-bold'}>
                          {rec.deaths}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Breakdown */}
        <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
          <div className="bg-black/70 border border-stone-800 rounded p-2.5">
            <div className="text-stone-500 text-[10px]">TIME</div>
            <div className="text-white font-semibold mt-0.5 tabular-nums">{formatDuration(summary.elapsedSeconds)}</div>
          </div>
          <div className="bg-black/70 border border-stone-800 rounded p-2.5">
            <div className="text-stone-500 text-[10px]">MAX COMBO</div>
            <div className="text-amber-300 font-semibold mt-0.5 tabular-nums">{summary.maxCombo}x</div>
          </div>
          <div className="bg-black/70 border border-stone-800 rounded p-2.5">
            <div className="text-stone-500 text-[10px]">CLEAN DODGES</div>
            <div className="text-cyan-300 font-semibold mt-0.5 tabular-nums">{summary.grazes}</div>
          </div>
        </div>

        {onlineRole === 'guest' && (
          <div className="font-mono-num text-xs text-cyan-300 animate-pulse">
            Waiting for Host to Restart or Leave...
          </div>
        )}

        <div className="flex gap-3 pt-1">
          {onlineRole !== 'guest' && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex-1 py-3 rounded bg-red-700 hover:bg-red-600 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Rise Again
            </button>
          )}
          <button
            type="button"
            onClick={onMainMenu}
            className="flex-1 py-3 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" /> {onlineRole !== 'none' ? 'Leave Online Match' : 'Main Menu'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface OnlineDisconnectModalProps {
  isHost: boolean;
  roomCode?: string;
  floorNumber?: number;
  isReconnecting?: boolean;
  reconnectError?: string | null;
  onWaitForReconnect?: () => void;
  onReconnect?: () => void;
  onContinueSolo?: () => void;
  onReturnToMenu: () => void;
}

export const OnlineDisconnectModal: React.FC<OnlineDisconnectModalProps> = ({
  isHost,
  roomCode,
  floorNumber,
  isReconnecting = false,
  reconnectError,
  onWaitForReconnect,
  onReconnect,
  onContinueSolo,
  onReturnToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#09090e] border border-red-700/70 rounded-lg p-6 space-y-4 text-center">
        <div className="flex justify-center">
          <AlertTriangle className="w-8 h-8 text-amber-400" />
        </div>
        <h2 className="font-arcade text-sm text-white">
          {isHost ? 'PLAYERS DISCONNECTED' : 'CONNECTION INTERRUPTED'}
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          {isHost
            ? 'Teammates dropped out. Keep this room open to wait for them to reconnect with their gear, continue solo, or save your floor checkpoint.'
            : 'Connection to the Host dropped. Reconnect to rejoin your exact slot, weapons, scrolls & floor progress.'}
        </p>
        {(roomCode || floorNumber) && (
          <div className="bg-black/75 border border-slate-800 rounded px-3 py-2 font-mono-num text-[11px] flex items-center justify-center gap-3 text-slate-300">
            {roomCode && (
              <span>
                ROOM <strong className="text-emerald-300 select-all">{roomCode}</strong>
              </span>
            )}
            {floorNumber !== undefined && floorNumber > 0 && (
              <span>
                FLOOR <strong className="text-amber-300">{floorNumber}</strong>
              </span>
            )}
          </div>
        )}
        {reconnectError && (
          <p className="font-mono-num text-[11px] text-rose-400">{reconnectError}</p>
        )}
        <div className="flex flex-col gap-2.5 pt-1">
          {!isHost && onReconnect && (
            <button
              type="button"
              disabled={isReconnecting}
              onClick={onReconnect}
              className="w-full py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-950/60 disabled:text-emerald-300 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReconnecting ? 'animate-spin' : ''}`} />
              <span>{isReconnecting ? 'Reconnecting to Host...' : 'Reconnect to Match'}</span>
            </button>
          )}
          {isHost && onWaitForReconnect && (
            <button
              type="button"
              onClick={onWaitForReconnect}
              className="w-full py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Wait for Reconnect (Pause Room)</span>
            </button>
          )}
          {isHost && onContinueSolo && (
            <button
              type="button"
              onClick={onContinueSolo}
              className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
            >
              Continue Solo
            </button>
          )}
          <button
            type="button"
            onClick={onReturnToMenu}
            className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {isHost ? 'Save Floor & Return to Menu' : 'Return to Main Menu'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface FinalBossVoteModalProps {
  finalVote: FinalVoteState;
  players: PlayerHudState[];
  localPlayerId: PlayerId;
  playerColors: Record<number, string>;
  onVote: (choice: 'end' | 'deeper') => void;
}

export const FinalBossVoteModal: React.FC<FinalBossVoteModalProps> = ({
  finalVote,
  players,
  localPlayerId,
  playerColors,
  onVote,
}) => {
  const activePlayers = players.filter((p) => p.state !== 'spectator');
  const myVote = finalVote.votes[localPlayerId];
  const endVotes = Object.values(finalVote.votes).filter((v) => v === 'end').length;
  const deeperVotes = Object.values(finalVote.votes).filter((v) => v === 'deeper').length;
  const nextLoop = finalVote.loopLevel + 1;
  const isRecall = finalVote.voteKind === 'recall';

  return (
    <div className="fixed inset-0 z-40 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`w-full max-w-2xl bg-[#09090e] rounded-lg p-5 sm:p-6 space-y-5 border ${
          isRecall
            ? 'border-cyan-500/70 shadow-[0_0_50px_rgba(34,211,238,0.2)]'
            : 'border-amber-500/70 shadow-[0_0_50px_rgba(245,158,11,0.2)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-3">
          <div>
            <div
              className={`font-mono-num text-[10px] font-bold tracking-widest uppercase ${
                isRecall ? 'text-cyan-400' : 'text-amber-400'
              }`}
            >
              {isRecall
                ? `RECALL RELIC EXTRACTION · ${finalVote.initiatorName || 'PARTY MEMBER'}`
                : 'ECLIPSE CONQUERED · PARTY VOTE'}
            </div>
            <h2 className="font-souls text-xl sm:text-2xl font-bold text-white mt-0.5">
              {isRecall
                ? 'EXTRACT WITH YOUR LOOT OR STAY IN THE DUNGEON?'
                : 'END THE RUN OR DESCEND DEEPER?'}
            </h2>
          </div>
          <div className="px-3 py-1.5 rounded bg-stone-900 border border-amber-500/60 font-mono-num text-xs font-bold text-amber-300 flex items-center gap-1.5 shrink-0">
            <Clock className="w-3.5 h-3.5" />
            <span>{Math.max(0, Math.ceil(finalVote.timer))}s</span>
          </div>
        </div>

        {isRecall && finalVote.recallYieldPct !== undefined && finalVote.recallYieldPct < 100 && (
          <div className="rounded border border-amber-500/75 bg-amber-950/45 px-3 py-2 font-mono-num text-[11px] text-amber-200 leading-snug">
            <span className="font-extrabold text-amber-300">UNSTABLE RECALL RELIC ({finalVote.recallYieldPct}% YIELD):</span>{' '}
            Extracting now forfeits {100 - finalVote.recallYieldPct}% of your Run Souls and Bag Loot value!
          </div>
        )}

        {/* Two Vote Choices */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onVote('end');
            }}
            className={`text-left p-4 rounded-md border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
              myVote === 'end'
                ? isRecall
                  ? 'bg-cyan-950/45 border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.25)]'
                  : 'bg-amber-950/45 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                : 'bg-black/75 border-stone-700 hover:border-amber-500/70'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-arcade text-xs ${
                    isRecall ? 'text-cyan-300' : 'text-amber-300'
                  }`}
                >
                  {isRecall ? <Gem className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
                  {isRecall ? 'RECALL & EXTRACT' : 'CLAIM VICTORY'}
                </span>
                <span className="font-mono-num text-xs font-bold text-amber-200">{endVotes} VOTE(S)</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                {isRecall
                  ? 'Channel the Recall Relic to exit safely right now. All carried Loot Bag treasures extract safely and can be sold for Souls!'
                  : 'Seal the Eclipse Sanctum, extract carried Loot Bag treasures, and record your Victory now.'}
              </p>
            </div>
            <div
              className={`font-mono-num text-[11px] font-bold flex items-center gap-1 ${
                isRecall ? 'text-cyan-300' : 'text-amber-400'
              }`}
            >
              {myVote === 'end' && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>
                {myVote === 'end'
                  ? isRecall
                    ? 'YOUR VOTE: EXTRACT'
                    : 'YOUR VOTE: END RUN'
                  : isRecall
                  ? 'VOTE TO RECALL →'
                  : 'VOTE TO END RUN →'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onVote('deeper');
            }}
            className={`text-left p-4 rounded-md border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
              myVote === 'deeper'
                ? 'bg-rose-950/50 border-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.28)]'
                : 'bg-black/75 border-stone-700 hover:border-rose-500/70'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-arcade text-xs text-rose-300">
                  <Flame className="w-4 h-4" />
                  {isRecall ? 'KEEP FIGHTING' : `GO DEEPER (LOOP ${nextLoop})`}
                </span>
                <span className="font-mono-num text-xs font-bold text-rose-200">{deeperVotes} VOTE(S)</span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                {isRecall
                  ? 'Cancel the extraction and continue delving for higher-rarity chests and bosses. Careful—wipeout drops carried loot!'
                  : `Keep your Equipped Weapon, Flasks, coins, Scroll Bag, Learned Skills & HP buffs. Loop ${nextLoop} unleashes Multi-Wave Chambers and Elite Mobs!`}
              </p>
            </div>
            <div className="font-mono-num text-[11px] font-bold text-rose-400 flex items-center gap-1">
              {myVote === 'deeper' && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>
                {myVote === 'deeper'
                  ? isRecall
                    ? 'YOUR VOTE: STAY'
                    : `YOUR VOTE: LOOP ${nextLoop}`
                  : isRecall
                  ? 'VOTE TO STAY →'
                  : 'VOTE TO DESCEND →'}
              </span>
            </div>
          </button>
        </div>

        {/* Live Party Ballots */}
        <div className="bg-black/70 border border-stone-800 rounded p-3 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono-num text-stone-400 uppercase tracking-wider">
            <span>PARTY BALLOTS ({Object.keys(finalVote.votes).length}/{activePlayers.length})</span>
            <span>{isRecall ? 'Majority wins · Ties stay' : 'Majority wins · Ties go Deeper'}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {activePlayers.map((pl) => {
              const v = finalVote.votes[pl.id];
              const col = playerColors[pl.id] || pl.color;
              return (
                <div
                  key={pl.id}
                  className="px-2.5 py-2 rounded border border-stone-800 bg-stone-950/80 flex flex-col gap-1"
                >
                  <div className="font-arcade text-[10px] truncate" style={{ color: col }}>
                    {pl.name || `P${pl.id}`}{pl.id === localPlayerId ? ' (YOU)' : ''}
                  </div>
                  <div
                    className={`font-mono-num text-[10px] font-bold ${
                      v === 'deeper'
                        ? 'text-rose-300'
                        : v === 'end'
                        ? isRecall
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                        : 'text-stone-500 animate-pulse'
                    }`}
                  >
                    {v === 'deeper'
                      ? isRecall
                        ? 'STAY'
                        : 'GO DEEPER'
                      : v === 'end'
                      ? isRecall
                        ? 'EXTRACT'
                        : 'END RUN'
                      : 'VOTING...'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface InventoryModalProps {
  player: PlayerHudState;
  partyPlayers?: PlayerHudState[];
  onSelectPlayer?: (pid: PlayerId) => void;
  isOnlineCampaign: boolean;
  inActiveFight?: boolean;
  onDropWeapon?: () => void;
  onUseScroll?: (scrollId: number) => void;
  onDropScroll?: (scrollId: number, dropAll?: boolean) => void;
  onDropLoot?: (lootUid: number, dropAll?: boolean) => void;
  onDropRecallRelic?: () => void;
  onCraftRecallRelic?: () => void;
  onStartRecallVote?: () => void;
  onUsePotion?: () => void;
  onClose: () => void;
}

type UnifiedBagEntry =
  | { kind: 'scroll'; scroll: SkillScrollItem }
  | { kind: 'loot'; loot: LootItem };

const RARITY_SHORT_TAG: Record<LootItem['rarity'], string> = {
  common: 'C',
  uncommon: 'U',
  rare: 'R',
  epic: 'E',
  legendary: 'L',
  mythical: 'M',
};

const AlbionInventoryPanel: React.FC<
  InventoryModalProps & { showClose?: boolean; className?: string }
> = ({
  player,
  partyPlayers,
  onSelectPlayer,
  isOnlineCampaign,
  inActiveFight = false,
  onDropWeapon,
  onUseScroll,
  onDropScroll,
  onDropLoot,
  onDropRecallRelic,
  onCraftRecallRelic,
  onStartRecallVote,
  onUsePotion,
  onClose,
  showClose = true,
  className = '',
}) => {
  const [selectedGear, setSelectedGear] = useState<'weapon' | 'potion' | 'relic' | 'class'>('weapon');
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'scroll'; scrollId: number }
    | { kind: 'relic' }
    | null
  >(null);

  const wDef =
    player.weapon !== 'none'
      ? WEAPONS_CATALOG.find((w) => w.id === player.weapon)
      : undefined;
  const clsDef = HERO_CLASSES.find((c) => c.id === player.heroClass);
  const learnedForEquipped = wDef ? player.learnedSkills?.[wDef.id] || [1] : [];
  const scrollBag = player.scrollBag || [];
  const lootBag = player.lootBag || [];
  const recallRelics = player.recallRelics || 0;
  const recallRelicQualities = normalizeRelicQualities(recallRelics, player.recallRelicQualities);
  const recallShards = player.recallShards || 0;
  const craftableShards = Math.min(RECALL_SHARDS_REQUIRED, Math.floor(recallShards));
  const craftYieldPct = craftableShards > 0 ? Math.round(computeRecallYieldMultiplier(craftableShards) * 100) : 0;
  const isCraftIncomplete = craftableShards > 0 && craftableShards < RECALL_SHARDS_REQUIRED;
  const bestRelicYieldPct =
    recallRelicQualities.length > 0
      ? Math.round(computeRecallYieldMultiplier(Math.max(...recallRelicQualities)) * 100)
      : 100;
  const isHost = player.id === 1;
  const usedSlots = scrollBag.length + lootBag.length;
  const capacityPct = Math.min(100, Math.round((usedSlots / MAX_INVENTORY_SLOTS) * 100));
  const totalLootSouls = lootBag.reduce((acc, it) => acc + it.soulValue * (it.quantity || 1), 0);
  const canUsePotion =
    player.potions > 0 && player.potionCooldown <= 0 && player.hp < player.maxHp && player.state === 'alive';

  // Unified 40-slot bag: Skill Scrolls + Dungeon Loot in the same 40 slots
  const bagEntries: UnifiedBagEntry[] = [
    ...scrollBag.map((scroll): UnifiedBagEntry => ({ kind: 'scroll', scroll })),
    ...lootBag.map((loot): UnifiedBagEntry => ({ kind: 'loot', loot })),
  ];

  const selectedBagItem = bagEntries.find((entry) =>
    entry.kind === 'scroll'
      ? `scroll-${entry.scroll.id}` === selectedSlotKey
      : `loot-${entry.loot.uid}` === selectedSlotKey
  );

  return (
    <div
      className={`bg-gradient-to-b from-[#dfc8a2] via-[#d3b689] to-[#bfa072] border-2 border-[#46311f] rounded-lg shadow-[inset_0_0_0_2px_rgba(255,244,218,0.4),0_20px_50px_rgba(0,0,0,0.88)] text-[#25170c] flex flex-col overflow-hidden ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Parchment Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-b from-[#cbb084]/90 to-[#b9996b]/85 border-b-2 border-[#6e5034] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-full border-2 border-[#4b3421] bg-[#2a1f17] flex items-center justify-center shrink-0 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]"
            style={{ boxShadow: `inset 0 0 8px ${player.color}55` }}
          >
            <Briefcase className="w-4 h-4" style={{ color: player.color || '#f59e0b' }} />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="font-mono-num text-[10px] font-bold text-[#523923] truncate">
              {player.name || `Player ${player.id}`}&apos;s
            </div>
            <h2 className="font-souls text-base sm:text-lg font-extrabold text-[#231409] tracking-wide truncate">
              Inventory
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {partyPlayers && partyPlayers.length > 1 && onSelectPlayer && (
            <div className="flex items-center gap-1">
              {partyPlayers.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlotKey(null);
                    onSelectPlayer(pl.id);
                  }}
                  className={`px-2 py-0.5 rounded border font-mono-num text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    pl.id === player.id
                      ? 'bg-[#462f1c] border-[#f5d08a] text-[#fff2d6]'
                      : 'bg-[#2a2018]/80 border-[#6d5135] text-[#dec8a6] hover:text-white'
                  }`}
                >
                  {pl.name || `P${pl.id}`}
                </button>
              ))}
            </div>
          )}
          {showClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-[#2a1f17] hover:bg-[#3f2e22] border border-[#6e5236] text-[#ebd7b7] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Inventory"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Inner Content */}
      <div className="p-3 space-y-2.5 overflow-y-auto">
        {/* Albion Paperdoll Equipment Frame */}
        <div className="relative rounded-md bg-gradient-to-b from-[#bda074] to-[#a9895b] border border-[#725437] p-2.5 shadow-[inset_0_2px_10px_rgba(44,28,14,0.28)]">
          <div className="grid grid-cols-3 gap-2 relative z-10">
            {/* Slot 1: Bag / Storage */}
            <button
              type="button"
              onClick={() => setSelectedGear('class')}
              className={`rounded border-2 bg-gradient-to-b from-[#2b2119] to-[#1a130e] p-1.5 flex items-center gap-2 text-left cursor-pointer transition-all ${
                selectedGear === 'class' ? 'ring-2 ring-amber-300 border-amber-400' : 'border-[#5a432d] hover:border-[#9e7850]'
              }`}
              title={`Storage Bag · ${usedSlots}/${MAX_INVENTORY_SLOTS} Unified Slots`}
            >
              <div className="w-8 h-8 rounded bg-[#140f0b] border border-[#4c3826] flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num text-[9px] font-bold text-[#c7b08e] uppercase">Bag</div>
                <div className="font-mono-num text-[11px] font-extrabold text-[#f8ead0] tabular-nums truncate">
                  {usedSlots}/{MAX_INVENTORY_SLOTS}
                </div>
              </div>
            </button>

            {/* Slot 2: Class & Cosmetic */}
            <button
              type="button"
              onClick={() => setSelectedGear('class')}
              className={`rounded border-2 bg-gradient-to-b from-[#2b2119] to-[#1a130e] p-1.5 flex items-center gap-2 text-left cursor-pointer transition-all ${
                selectedGear === 'class' ? 'ring-2 ring-amber-300 border-amber-400' : 'border-[#5a432d] hover:border-[#9e7850]'
              }`}
              title={`${clsDef?.name || 'Adventurer'} · Cosmetics always visible`}
            >
              <div className="w-8 h-8 rounded bg-[#140f0b] border border-[#4c3826] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" style={{ color: player.color || '#38bdf8' }} />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num text-[9px] font-bold text-[#c7b08e] uppercase">Class</div>
                <div className="font-mono-num text-[10px] font-bold text-[#f8ead0] truncate">
                  {clsDef?.name || 'Hero'}
                </div>
              </div>
            </button>

            {/* Slot 3: Recall Relic & Shards */}
            <button
              type="button"
              onClick={() => {
                setSelectedGear('relic');
                if (recallShards > 0 || recallRelics > 0) {
                  setConfirmAction({ kind: 'relic' });
                }
              }}
              className={`rounded border-2 bg-gradient-to-b from-[#2b2119] to-[#1a130e] p-1.5 flex items-center gap-2 text-left cursor-pointer transition-all ${
                selectedGear === 'relic'
                  ? 'ring-2 ring-cyan-300 border-cyan-400'
                  : recallRelics > 0
                  ? bestRelicYieldPct < 100
                    ? 'border-amber-500/80 hover:border-amber-300'
                    : 'border-cyan-500/70 hover:border-cyan-300'
                  : recallShards >= 1 && isHost
                  ? isCraftIncomplete
                    ? 'border-amber-500/75 hover:border-amber-300'
                    : 'border-cyan-400/80 hover:border-cyan-300'
                  : 'border-[#5a432d] hover:border-[#9e7850]'
              }`}
              title={`Recall Relic (Host Only) · Relics: ${recallRelics} · Shards: ${recallShards}/${RECALL_SHARDS_REQUIRED}${craftableShards > 0 ? ` · Forge at ${craftYieldPct}% Yield` : ''}`}
            >
              <div className="w-8 h-8 rounded bg-[#140f0b] border border-[#4c3826] flex items-center justify-center shrink-0 text-sm text-cyan-300">
                ◈
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num text-[9px] font-bold text-cyan-200/80 uppercase">Relic</div>
                <div className="font-mono-num text-[10px] font-extrabold text-cyan-300 tabular-nums truncate">
                  x{recallRelics} <span className="text-amber-300">({recallShards}/{RECALL_SHARDS_REQUIRED})</span>
                </div>
              </div>
            </button>

            {/* Slot 4: Equipped Weapon */}
            <button
              type="button"
              onClick={() => setSelectedGear('weapon')}
              className={`col-span-2 rounded border-2 bg-gradient-to-b from-[#2b2119] to-[#1a130e] p-1.5 flex items-center gap-2 text-left cursor-pointer transition-all ${
                selectedGear === 'weapon' ? 'ring-2 ring-amber-300' : 'hover:brightness-110'
              }`}
              style={{ borderColor: wDef ? wDef.accent : '#5a432d' }}
              title={wDef ? `${wDef.name} (${wDef.roleLabel})` : 'Unarmed — Equip weapon from chest or floor'}
            >
              <div
                className="w-8 h-8 rounded bg-[#140f0b] border flex items-center justify-center shrink-0"
                style={{ borderColor: wDef ? `${wDef.accent}99` : '#4c3826' }}
              >
                <Swords className="w-4 h-4" style={{ color: wDef?.accent || '#a8a29e' }} />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-num text-[9px] font-bold text-[#c7b08e] uppercase">Main Hand</span>
                  {wDef && (
                    <span className="font-mono-num text-[9px] font-bold text-amber-300 tabular-nums">
                      {learnedForEquipped.length}/4 Skills
                    </span>
                  )}
                </div>
                <div
                  className="font-mono-num text-[11px] font-extrabold truncate"
                  style={{ color: wDef ? wDef.accent : '#a8a29e' }}
                >
                  {wDef ? wDef.name : 'Unarmed'}
                </div>
              </div>
            </button>

            {/* Slot 5: Crimson Flask Belt */}
            <button
              type="button"
              onClick={() => setSelectedGear('potion')}
              className={`rounded border-2 bg-gradient-to-b from-[#2b2119] to-[#1a130e] p-1.5 flex items-center gap-2 text-left cursor-pointer transition-all ${
                selectedGear === 'potion'
                  ? 'ring-2 ring-rose-300 border-rose-400'
                  : player.potions > 0
                  ? 'border-rose-500/70 hover:border-rose-300'
                  : 'border-[#5a432d] hover:border-[#9e7850]'
              }`}
              title={`Crimson Flasks [C] · HP ${player.hp}/${player.maxHp}`}
            >
              <div className="w-8 h-8 rounded bg-[#140f0b] border border-[#4c3826] flex items-center justify-center shrink-0">
                <FlaskConical className="w-4 h-4 text-rose-400" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num text-[9px] font-bold text-rose-200/80 uppercase">Flask</div>
                <div className="font-mono-num text-[11px] font-extrabold text-rose-300 tabular-nums">
                  {player.potionCooldown > 0 ? `${player.potionCooldown}s` : `x${player.potions}/2`}
                </div>
              </div>
            </button>
          </div>

          {/* Selected Equipment Quick Action Strip */}
          <div className="mt-2 rounded bg-[#231a13]/95 border border-[#5a422b] px-2.5 py-2 text-[#f3e3c6]">
            {selectedGear === 'weapon' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 font-mono-num text-[10px]">
                    <span className="font-bold" style={{ color: wDef?.accent || '#d6d3d1' }}>
                      {wDef ? `${wDef.name} (${wDef.roleLabel})` : 'No Weapon Equipped'}
                    </span>
                  </div>
                  {wDef && onDropWeapon && (
                    <button
                      type="button"
                      disabled={player.state !== 'alive'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onDropWeapon();
                      }}
                      className="px-2 py-0.5 rounded bg-rose-900/85 hover:bg-rose-800 disabled:opacity-40 border border-rose-400/80 text-rose-100 font-mono-num text-[9px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3 h-3" />
                      DROP
                    </button>
                  )}
                </div>
                {wDef ? (
                  <div className="grid grid-cols-4 gap-1">
                    {wDef.skills.map((sk, idx) => {
                      const slotNum = idx + 1;
                      const unlocked = slotNum === 1 || learnedForEquipped.includes(slotNum);
                      const lv = player.skillLevels?.[wDef.id]?.[slotNum - 1] ?? (unlocked ? 1 : 0);
                      return (
                        <div
                          key={sk.slot}
                          className={`px-1 py-0.5 rounded border text-center font-mono-num text-[9px] truncate ${
                            unlocked
                              ? 'bg-[#17110c] border-[#6d5237] text-[#f5e7ce]'
                              : 'bg-[#120d09]/70 border-[#3d2e20] text-[#7c6650]'
                          }`}
                          style={{ borderColor: unlocked ? `${wDef.accent}88` : undefined }}
                          title={`${sk.keyLabel}: ${sk.name} (Lv.${lv}) — ${sk.desc}`}
                        >
                          [{sk.keyLabel}] {unlocked ? `Lv${lv}` : 'LOCK'}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="font-mono-num text-[10px] text-[#baa280]">
                    Claim a weapon from a chest or walk over a dropped weapon.
                  </div>
                )}
              </div>
            )}

            {selectedGear === 'potion' && (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 font-mono-num text-[10px]">
                  <div className="font-bold text-rose-300">
                    Crimson Flask ({player.potions}/2) · HP {player.hp}/{player.maxHp}
                  </div>
                  <div className="text-[#c5ad8b] text-[9px]">Restores +45 HP instantly (90s CD)</div>
                </div>
                {onUsePotion && (
                  <button
                    type="button"
                    disabled={!canUsePotion}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onUsePotion();
                    }}
                    className="px-2.5 py-1 rounded border bg-rose-700 hover:bg-rose-600 disabled:bg-[#19130f] disabled:border-[#4b3827] disabled:text-[#7a644e] border-rose-400 text-white font-mono-num text-[10px] font-bold shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {player.potionCooldown > 0
                      ? `CD ${player.potionCooldown}s`
                      : player.hp >= player.maxHp
                      ? 'HP FULL'
                      : 'DRINK +45'}
                  </button>
                )}
              </div>
            )}

            {selectedGear === 'relic' && (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 font-mono-num text-[10px]">
                  <div className="font-bold text-cyan-300">
                    Recall Relics (◈ {recallRelics}
                    {recallRelics > 0 ? ` · Best ${bestRelicYieldPct}%` : ''}) · Shards (✧ {recallShards}/{RECALL_SHARDS_REQUIRED})
                  </div>
                  <div className={`text-[9px] ${isCraftIncomplete && isHost ? 'text-amber-300 font-semibold' : 'text-[#c5ad8b]'}`}>
                    {!isHost
                      ? 'Host Only: Only Host can forge or trigger Recall.'
                      : inActiveFight
                      ? 'Blocked during active fight — clear room first.'
                      : isCraftIncomplete
                      ? `Incomplete Forge (${craftableShards}/10): Yields only ${craftYieldPct}% Loot & Souls!`
                      : `Craft 10 Shards for 100% Loot & Souls, or fewer Shards at reduced yield.`}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isHost && onCraftRecallRelic && recallShards >= 1 && (
                    <button
                      type="button"
                      disabled={player.state !== 'alive'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        setConfirmAction({ kind: 'relic' });
                      }}
                      className={`px-2 py-1 rounded border disabled:bg-[#19130f] disabled:text-[#7a644e] text-white font-mono-num text-[9px] font-bold cursor-pointer whitespace-nowrap ${
                        isCraftIncomplete
                          ? 'bg-amber-700 hover:bg-amber-600 border-amber-400'
                          : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400'
                      }`}
                    >
                      {isCraftIncomplete ? `CRAFT ${craftYieldPct}%` : 'CRAFT 100%'}
                    </button>
                  )}
                  {onStartRecallVote && (
                    <button
                      type="button"
                      disabled={!isHost || recallRelics <= 0 || player.state !== 'alive' || inActiveFight}
                      onClick={() => {
                        soundEngine.playUiClick();
                        setConfirmAction({ kind: 'relic' });
                      }}
                      className="px-2 py-1 rounded border bg-cyan-700 hover:bg-cyan-600 disabled:bg-[#19130f] disabled:border-[#4b3827] disabled:text-[#7a644e] border-cyan-400 text-white font-mono-num text-[9px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {!isHost ? 'HOST ONLY' : inActiveFight ? 'IN FIGHT' : 'EXTRACT'}
                    </button>
                  )}
                  {isHost && onDropRecallRelic && recallRelics > 0 && (
                    <button
                      type="button"
                      disabled={player.state !== 'alive'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onDropRecallRelic();
                      }}
                      className="px-2 py-1 rounded border bg-[#33271d] hover:bg-rose-900/80 border-[#6a4e34] text-[#e7d4b5] font-mono-num text-[9px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      DROP
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedGear === 'class' && (
              <div className="flex items-center justify-between gap-2 font-mono-num text-[10px]">
                <div>
                  <span className="font-bold text-amber-300">{clsDef?.name || 'Adventurer'}</span>
                  <span className="text-[#c5ad8b]"> · HP {player.hp}/{player.maxHp} · {player.combo}x Combo</span>
                </div>
                <span className="text-emerald-300 font-bold tabular-nums shrink-0">{usedSlots}/{MAX_INVENTORY_SLOTS} Used</span>
              </div>
            )}
          </div>
        </div>

        {/* Currency & Bag Weight Bar (Albion Style) */}
        <div className="rounded bg-[#b89769]/75 border border-[#725437] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 font-mono-num text-[11px] font-bold">
            {isOnlineCampaign && (
              <span className="inline-flex items-center gap-1 text-[#33200e] tabular-nums" title="Dungeon Gold">
                <Coins className="w-3.5 h-3.5 text-amber-700" />
                {player.coins.toLocaleString()}g
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#2c3b14] tabular-nums" title="Estimated Extraction Value">
              <Gem className="w-3.5 h-3.5 text-emerald-800" />
              +{totalLootSouls.toLocaleString()} Souls
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-num text-[10px] font-bold text-[#3b2817] tabular-nums">
              {usedSlots}/{MAX_INVENTORY_SLOTS}
            </span>
            <div className="w-20 h-2.5 rounded-sm bg-[#2b2016] border border-[#5a422b] overflow-hidden">
              <div
                className={`h-full transition-all ${
                  capacityPct >= 95 ? 'bg-rose-500' : capacityPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
            <span className="font-mono-num text-[10px] font-extrabold text-[#2a1c10] tabular-nums">
              {capacityPct}%
            </span>
          </div>
        </div>

        {/* Unified 40-Slot Backpack Grid (Loot + Skill Scrolls Together) */}
        <div className="rounded-md bg-[#ab8a5d]/80 border border-[#725437] p-2">
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
            {Array.from({ length: MAX_INVENTORY_SLOTS }, (_, slotIdx) => {
              const entry = bagEntries[slotIdx];
              if (!entry) {
                return (
                  <div
                    key={`empty-${slotIdx}`}
                    className="aspect-square rounded bg-[#947449]/60 border border-[#725534]/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.28)]"
                  />
                );
              }

              if (entry.kind === 'scroll') {
                const sc = entry.scroll;
                const key = `scroll-${sc.id}`;
                const isSelected = selectedSlotKey === key;
                const twDef = WEAPONS_CATALOG.find((w) => w.id === sc.targetWeapon);
                const sk = twDef?.skills[sc.skillSlot - 1];
                const qty = Math.max(1, sc.quantity || 1);
                const accent = twDef?.accent || '#c084fc';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setSelectedSlotKey(key);
                      setConfirmAction({ kind: 'scroll', scrollId: sc.id });
                    }}
                    className={`aspect-square rounded border-2 bg-gradient-to-b from-[#2f241d] to-[#19120d] relative flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.04] ${
                      isSelected ? 'ring-2 ring-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.6)]' : ''
                    }`}
                    style={{ borderColor: accent }}
                    title={`${twDef?.name || ''} [${sk?.keyLabel || sc.skillSlot}] ${sk?.name || 'Skill Scroll'} (x${qty})`}
                  >
                    <span
                      className="absolute top-0.5 left-0.5 px-1 rounded-[2px] bg-black/85 font-mono-num text-[8px] font-bold leading-tight"
                      style={{ color: accent }}
                    >
                      {sk?.keyLabel || sc.skillSlot}
                    </span>
                    <span className="text-base sm:text-[17px] leading-none select-none">📜</span>
                    <span className="absolute bottom-0.5 left-0.5 px-0.5 rounded-[2px] bg-black/75 font-mono-num text-[7px] font-bold text-stone-300 leading-tight">
                      {twDef?.shortTag?.slice(0, 3) || 'SKL'}
                    </span>
                    <span className="absolute bottom-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#120c08] border border-[#725437] font-mono-num text-[8px] font-extrabold text-[#f7e7cb] tabular-nums flex items-center justify-center leading-none">
                      {qty}
                    </span>
                  </button>
                );
              }

              const it = entry.loot;
              const key = `loot-${it.uid}`;
              const isSelected = selectedSlotKey === key;
              const meta = LOOT_RARITY_META[it.rarity];
              const qty = Math.max(1, it.quantity || 1);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedSlotKey(isSelected ? null : key)}
                  className={`aspect-square rounded border-2 bg-gradient-to-b from-[#2f241d] to-[#19120d] relative flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.04] ${
                    isSelected ? 'ring-2 ring-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.6)]' : ''
                  }`}
                  style={{ borderColor: meta.color }}
                  title={`${it.name} (${meta.label}) · +${it.soulValue} Souls each (x${qty})`}
                >
                  <span
                    className="absolute top-0.5 left-0.5 px-1 rounded-[2px] bg-black/85 font-mono-num text-[8px] font-bold leading-tight"
                    style={{ color: meta.color }}
                  >
                    {RARITY_SHORT_TAG[it.rarity]}
                  </span>
                  <span className="text-base sm:text-[17px] leading-none select-none" style={{ color: meta.color }}>
                    {it.icon}
                  </span>
                  <span className="absolute bottom-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#120c08] border border-[#725437] font-mono-num text-[8px] font-extrabold text-[#f7e7cb] tabular-nums flex items-center justify-center leading-none">
                    {qty}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Inventory Slot Inspector / Action Bar */}
        <div className="rounded-md bg-[#241b14] border border-[#5d432b] px-3 py-2 text-[#f6e8cf] min-h-[54px] flex items-center justify-between gap-2">
          {selectedBagItem?.kind === 'loot' ? (() => {
            const it = selectedBagItem.loot;
            const meta = LOOT_RARITY_META[it.rarity];
            const qty = Math.max(1, it.quantity || 1);
            return (
              <>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap font-mono-num text-xs">
                    <span style={{ color: meta.color }}>{it.icon}</span>
                    <span className="font-bold text-[#fff3dd] truncate">{it.name}</span>
                    <span
                      className="px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-bold uppercase"
                      style={{ color: meta.color }}
                    >
                      {meta.label}
                    </span>
                    <span className="text-amber-300 font-bold tabular-nums text-[10px]">
                      +{it.soulValue * qty}S{qty > 1 ? ` (${it.soulValue}S × ${qty})` : ''}
                    </span>
                  </div>
                  <div className="font-mono-num text-[10px] text-[#cbb491] truncate">{it.desc}</div>
                </div>
                {onDropLoot && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={player.state !== 'alive'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        if (qty <= 1) setSelectedSlotKey(null);
                        onDropLoot(it.uid, false);
                      }}
                      className="px-2.5 py-1.5 rounded border bg-rose-950/80 hover:bg-rose-800 border-rose-500/80 text-rose-100 font-mono-num text-[10px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      DROP 1
                    </button>
                    {qty > 1 && (
                      <button
                        type="button"
                        disabled={player.state !== 'alive'}
                        onClick={() => {
                          soundEngine.playUiClick();
                          setSelectedSlotKey(null);
                          onDropLoot(it.uid, true);
                        }}
                        className="px-2.5 py-1.5 rounded border bg-[#3d281e] hover:bg-rose-900 border-rose-400/70 text-rose-200 font-mono-num text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        DROP x{qty}
                      </button>
                    )}
                  </div>
                )}
              </>
            );
          })() : selectedBagItem?.kind === 'scroll' ? (() => {
            const sc = selectedBagItem.scroll;
            const twDef = WEAPONS_CATALOG.find((w) => w.id === sc.targetWeapon);
            const sk = twDef?.skills[sc.skillSlot - 1];
            const alreadyLearned = (player.learnedSkills?.[sc.targetWeapon] || [1]).includes(sc.skillSlot);
            const curLv = player.skillLevels?.[sc.targetWeapon]?.[sc.skillSlot - 1] ?? (alreadyLearned ? 1 : 0);
            const isMaxLv = curLv >= 5;
            const qty = Math.max(1, sc.quantity || 1);
            const upgSummary = alreadyLearned
              ? getScrollUpgradeSummary(sc.targetWeapon, sc.skillSlot, Math.min(5, curLv + 1))
              : sk?.desc || 'Learn Skill Permanently for this Weapon';
            return (
              <>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap font-mono-num text-xs">
                    <span className="font-bold" style={{ color: twDef?.accent || '#c084fc' }}>
                      {twDef?.shortTag} [{sk?.keyLabel || sc.skillSlot}]
                    </span>
                    <span className="font-bold text-[#fff3dd] truncate">
                      {sk?.name || `Skill ${sc.skillSlot}`} {qty > 1 ? `×${qty}` : ''}
                    </span>
                  </div>
                  <div className="font-mono-num text-[10px] text-[#cbb491] truncate">
                    {isMaxLv
                      ? 'Already Max Level (Lv.5) — Drop to share with party'
                      : alreadyLearned
                      ? `Lv.${curLv} -> Lv.${curLv + 1}: ${upgSummary}`
                      : `Learn: ${upgSummary}`}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {onUseScroll && (
                    <button
                      type="button"
                      disabled={isMaxLv || player.state !== 'alive'}
                      onClick={() => setConfirmAction({ kind: 'scroll', scrollId: sc.id })}
                      className={`px-2.5 py-1.5 rounded border font-mono-num text-[10px] font-bold whitespace-nowrap ${
                        isMaxLv
                          ? 'bg-[#19130e] border-[#443324] text-[#7a644e] cursor-not-allowed'
                          : alreadyLearned
                          ? 'bg-amber-700 hover:bg-amber-600 border-amber-400 text-white cursor-pointer'
                          : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white cursor-pointer'
                      }`}
                    >
                      {isMaxLv ? 'MAX' : alreadyLearned ? `UPG Lv${curLv + 1}` : 'LEARN'}
                    </button>
                  )}
                  {onDropScroll && (
                    <>
                      <button
                        type="button"
                        disabled={player.state !== 'alive'}
                        onClick={() => {
                          if (qty <= 1) setSelectedSlotKey(null);
                          onDropScroll(sc.id, false);
                        }}
                        className="px-2 py-1.5 rounded border bg-rose-950/80 hover:bg-rose-800 border-rose-500/80 text-rose-100 font-mono-num text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        DROP 1
                      </button>
                      {qty > 1 && (
                        <button
                          type="button"
                          disabled={player.state !== 'alive'}
                          onClick={() => {
                            setSelectedSlotKey(null);
                            onDropScroll(sc.id, true);
                          }}
                          className="px-2 py-1.5 rounded border bg-[#3d281e] hover:bg-rose-900 border-rose-400/70 text-rose-200 font-mono-num text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          DROP x{qty}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            );
          })() : (
            <div className="font-mono-num text-[10px] text-[#cbb491] w-full text-center">
              Click any scroll or relic slot to open its confirmation window. Matching items stack automatically ({usedSlots}/{MAX_INVENTORY_SLOTS} slots).
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Pop-up Window for Interactive Inventory Items (Scrolls & Recall Relic/Shards) */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-55 bg-black/76 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmAction(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-lg border-2 border-[#c9a56d] bg-gradient-to-b from-[#2b2017] to-[#19120d] text-[#f7ebd4] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.92)] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {confirmAction.kind === 'scroll' ? (() => {
              const sc = scrollBag.find((s) => s.id === confirmAction.scrollId);
              if (!sc) {
                return (
                  <div className="space-y-3">
                    <div className="font-mono-num text-xs text-stone-300">Scroll no longer in bag.</div>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="w-full py-2 rounded border border-[#6e5236] bg-[#2f2318] text-xs font-bold cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                );
              }
              const twDef = WEAPONS_CATALOG.find((w) => w.id === sc.targetWeapon);
              const sk = twDef?.skills[sc.skillSlot - 1];
              const alreadyLearned = (player.learnedSkills?.[sc.targetWeapon] || [1]).includes(sc.skillSlot);
              const curLv = player.skillLevels?.[sc.targetWeapon]?.[sc.skillSlot - 1] ?? (alreadyLearned ? 1 : 0);
              const isMaxLv = curLv >= 5;
              const qty = Math.max(1, sc.quantity || 1);
              const nextLv = Math.min(5, curLv + 1);
              const upgSummary = getScrollUpgradeSummary(sc.targetWeapon, sc.skillSlot, nextLv);
              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded border-2 bg-[#120d09] flex items-center justify-center text-xl shrink-0"
                        style={{ borderColor: twDef?.accent || '#c084fc' }}
                      >
                        📜
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono-num text-[10px] font-bold uppercase" style={{ color: twDef?.accent || '#c084fc' }}>
                          {twDef?.name} · Skill [{sk?.keyLabel || sc.skillSlot}] {qty > 1 ? `(x${qty})` : ''}
                        </div>
                        <div className="text-sm font-extrabold text-[#fff4dd] truncate">
                          {sk?.name || `Skill ${sc.skillSlot}`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="w-6 h-6 rounded bg-[#2a1e15] border border-[#5d432b] text-[#dfc7a1] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="rounded border border-[#5a422b] bg-[#140e0a] p-2.5 space-y-1 font-mono-num text-[11px]">
                    {isMaxLv ? (
                      <div className="text-amber-300 font-bold">
                        Already Max Level (Lv.5)! Drop it to share with your party.
                      </div>
                    ) : alreadyLearned ? (
                      <>
                        <div className="text-amber-300 font-bold">
                          Upgrade Skill: Lv.{curLv} → Lv.{nextLv}
                        </div>
                        <div className="text-emerald-300 text-[10px]">{upgSummary}</div>
                      </>
                    ) : (
                      <>
                        <div className="text-emerald-300 font-bold">
                          Unlock [{sk?.keyLabel || sc.skillSlot}] {sk?.name}
                        </div>
                        <div className="text-[#d6be9a] text-[10px]">{sk?.desc || 'Permanently unlocks this weapon skill.'}</div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {onUseScroll && !isMaxLv && (
                      <button
                        type="button"
                        disabled={player.state !== 'alive'}
                        onClick={() => {
                          soundEngine.playUiClick();
                          onUseScroll(sc.id);
                          setConfirmAction(null);
                          if (qty <= 1) setSelectedSlotKey(null);
                        }}
                        className={`w-full py-2 rounded border font-mono-num text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-40 ${
                          alreadyLearned
                            ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white'
                        }`}
                      >
                        {alreadyLearned ? `Use Scroll (Upgrade to Lv.${nextLv})` : 'Use Scroll (Learn Skill)'}
                      </button>
                    )}
                    <div className="flex items-center gap-2">
                      {onDropScroll && (
                        <button
                          type="button"
                          disabled={player.state !== 'alive'}
                          onClick={() => {
                            soundEngine.playUiClick();
                            onDropScroll(sc.id, false);
                            setConfirmAction(null);
                            if (qty <= 1) setSelectedSlotKey(null);
                          }}
                          className="flex-1 py-1.5 rounded border bg-rose-950/85 hover:bg-rose-800 border-rose-500/80 text-rose-100 font-mono-num text-[11px] font-bold cursor-pointer disabled:opacity-40"
                        >
                          Drop 1
                        </button>
                      )}
                      {onDropScroll && qty > 1 && (
                        <button
                          type="button"
                          disabled={player.state !== 'alive'}
                          onClick={() => {
                            soundEngine.playUiClick();
                            onDropScroll(sc.id, true);
                            setConfirmAction(null);
                            setSelectedSlotKey(null);
                          }}
                          className="flex-1 py-1.5 rounded border bg-rose-950/85 hover:bg-rose-800 border-rose-500/80 text-rose-100 font-mono-num text-[11px] font-bold cursor-pointer disabled:opacity-40"
                        >
                          Drop All ({qty})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="flex-1 py-1.5 rounded border border-[#6e5236] bg-[#2a1f16] hover:bg-[#3a2b1e] text-[#ebd7b7] font-mono-num text-[11px] font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </>
              );
            })() : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded border-2 border-cyan-400 bg-[#120d09] flex items-center justify-center text-xl text-cyan-300 shrink-0">
                      ◈
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono-num text-[10px] font-bold uppercase text-cyan-300">
                        Party Extraction · Host Only
                      </div>
                      <div className="text-sm font-extrabold text-[#fff4dd]">
                        Recall Relic &amp; Shards
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="w-6 h-6 rounded bg-[#2a1e15] border border-[#5d432b] text-[#dfc7a1] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded border border-[#5a422b] bg-[#140e0a] p-2.5 space-y-1.5 font-mono-num text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-300 font-bold">◈ Recall Relics: {recallRelics}</span>
                    <span className="text-amber-300 font-bold">✧ Shards: {recallShards}/{RECALL_SHARDS_REQUIRED}</span>
                  </div>
                  {recallRelicQualities.length > 0 && (
                    <div className="text-[10px] text-cyan-200">
                      Held Yield:{' '}
                      <span className="font-bold text-amber-200">
                        {recallRelicQualities
                          .map((q) => `${Math.round(computeRecallYieldMultiplier(q) * 100)}%`)
                          .join(', ')}
                      </span>
                    </div>
                  )}
                  <div className="text-[10px] text-[#cbb491] leading-snug">
                    10/10 Shards forges a full 100% Recall Relic. You may also forge early with 1–9 Shards, but your party keeps fewer Souls &amp; Bag Loot (e.g. 5 Shards = 50%, 4 Shards = 40%).
                  </div>
                  {isHost && isCraftIncomplete && (
                    <div className="rounded border border-amber-500/70 bg-amber-950/50 px-2 py-1.5 text-[10px] text-amber-200 leading-snug">
                      <span className="font-bold text-amber-300">
                        Incomplete Forge Warning ({craftableShards}/{RECALL_SHARDS_REQUIRED} Shards):
                      </span>{' '}
                      Extracting with this relic only awards{' '}
                      <span className="font-extrabold text-rose-300">{craftYieldPct}% Loot &amp; Souls</span>!
                    </div>
                  )}
                  {!isHost && (
                    <div className="text-[10px] font-bold text-rose-300">
                      Host Only: Only the room Host can craft or use Recall Relics.
                    </div>
                  )}
                  {isHost && inActiveFight && (
                    <div className="text-[10px] font-bold text-rose-300">
                      Blocked in Fight: Clear the current room or boss before recalling!
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {isHost && onCraftRecallRelic && (
                    <button
                      type="button"
                      disabled={recallShards < 1 || player.state !== 'alive'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onCraftRecallRelic();
                        setConfirmAction(null);
                      }}
                      className={`w-full py-2 rounded border disabled:bg-[#19130f] disabled:border-[#4b3827] disabled:text-[#7a644e] text-white font-mono-num text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed ${
                        isCraftIncomplete
                          ? 'bg-amber-600 hover:bg-amber-500 border-amber-300'
                          : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300'
                      }`}
                    >
                      {recallShards < 1
                        ? `Need Shards (${recallShards}/${RECALL_SHARDS_REQUIRED})`
                        : isCraftIncomplete
                        ? `Forge Unstable Relic (${craftableShards}/${RECALL_SHARDS_REQUIRED} · ${craftYieldPct}% Yield)`
                        : `Craft Recall Relic (${craftableShards}/${RECALL_SHARDS_REQUIRED} Shards)`}
                    </button>
                  )}
                  {onStartRecallVote && (
                    <button
                      type="button"
                      disabled={!isHost || recallRelics <= 0 || player.state !== 'alive' || inActiveFight}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onStartRecallVote();
                        setConfirmAction(null);
                      }}
                      className="w-full py-2 rounded border bg-cyan-600 hover:bg-cyan-500 disabled:bg-[#19130f] disabled:border-[#4b3827] disabled:text-[#7a644e] border-cyan-300 text-white font-mono-num text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed"
                    >
                      {!isHost
                        ? 'Host Only'
                        : inActiveFight
                        ? 'Cannot Recall in Combat'
                        : bestRelicYieldPct < 100
                        ? `Activate Recall (${bestRelicYieldPct}% Loot & Souls)`
                        : 'Activate Recall (Extract Party)'}
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                    {isHost && onDropRecallRelic && recallRelics > 0 && (
                      <button
                        type="button"
                        disabled={player.state !== 'alive'}
                        onClick={() => {
                          soundEngine.playUiClick();
                          onDropRecallRelic();
                          setConfirmAction(null);
                        }}
                        className="flex-1 py-1.5 rounded border bg-rose-950/85 hover:bg-rose-800 border-rose-500/80 text-rose-100 font-mono-num text-[11px] font-bold cursor-pointer"
                      >
                        Drop Relic
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="flex-1 py-1.5 rounded border border-[#6e5236] bg-[#2a1f16] hover:bg-[#3a2b1e] text-[#ebd7b7] font-mono-num text-[11px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const InventoryModal: React.FC<InventoryModalProps> = (props) => {
  return (
    <div
      className="fixed inset-0 z-45 bg-black/68 backdrop-blur-[2px] flex items-center justify-end p-2 sm:p-4"
      onClick={props.onClose}
    >
      <AlbionInventoryPanel
        {...props}
        className="w-full max-w-[450px] max-h-[94dvh]"
      />
    </div>
  );
};

const CHEST_RARITY_STYLE: Record<ChestRarity, { label: string; border: string; badge: string; accent: string }> = {
  small: { label: 'Small Chest', border: '#94a3b8', badge: 'bg-slate-900/85 text-slate-200 border-slate-500/70', accent: '#e2e8f0' },
  epic: { label: 'Epic Chest', border: '#a855f7', badge: 'bg-purple-950/85 text-purple-200 border-purple-400/75', accent: '#d8b4fe' },
  legendary: { label: 'Legendary Chest', border: '#fbbf24', badge: 'bg-amber-950/85 text-amber-200 border-amber-400/75', accent: '#fde047' },
  mythical: { label: 'Mythical Chest', border: '#f43f5e', badge: 'bg-rose-950/85 text-rose-200 border-rose-400/80', accent: '#fda4af' },
};

interface ChestLootModalProps {
  chest: ChestDrop;
  localPlayer: PlayerHudState;
  partyPlayers: PlayerHudState[];
  playerColors: Record<number, string>;
  difficulty?: DifficultyKey;
  isOnlineCampaign?: boolean;
  inActiveFight?: boolean;
  onSelectPlayer?: (pid: PlayerId) => void;
  onClaimEntry: (entryId: number, swapDropLootUid?: number) => void;
  onDropWeapon?: () => void;
  onUseScroll?: (scrollId: number) => void;
  onDropScroll?: (scrollId: number, dropAll?: boolean) => void;
  onDropLoot?: (lootUid: number, dropAll?: boolean) => void;
  onDropRecallRelic?: () => void;
  onCraftRecallRelic?: () => void;
  onStartRecallVote?: () => void;
  onUsePotion?: () => void;
  onClose: () => void;
}

export const ChestLootModal: React.FC<ChestLootModalProps> = ({
  chest,
  localPlayer,
  partyPlayers,
  playerColors,
  difficulty = 'medium',
  isOnlineCampaign = true,
  inActiveFight = false,
  onSelectPlayer,
  onClaimEntry,
  onDropWeapon,
  onUseScroll,
  onDropScroll,
  onDropLoot,
  onDropRecallRelic,
  onCraftRecallRelic,
  onStartRecallVote,
  onUsePotion,
  onClose,
}) => {
  const [swapEntryId, setSwapEntryId] = useState<number | null>(null);
  const [inspectedEntryId, setInspectedEntryId] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<'chest' | 'inventory'>('chest');

  const rarity: ChestRarity = chest.rarity || 'small';
  const rStyle = CHEST_RARITY_STYLE[rarity];
  const diffDef = DIFFICULTY_SETTINGS[difficulty] || DIFFICULTY_SETTINGS.medium;
  const diffLootMult = getDifficultyLootMultiplier(difficulty);
  const entries = chest.entries || [];
  const myEntries = entries.filter((e) => e.ownerId === localPlayer.id);
  const partyEntries = entries.filter((e) => e.ownerId !== localPlayer.id);
  const lootBag = localPlayer.lootBag || [];
  const scrollBag = localPlayer.scrollBag || [];
  const usedSlots = lootBag.length + scrollBag.length;

  const canClaimFit = (entry: ChestLootEntry): boolean => {
    if (entry.kind === 'loot' && entry.lootItem) {
      if (lootBag.some((x) => x.templateId === entry.lootItem!.templateId && x.soulValue === entry.lootItem!.soulValue)) {
        return true;
      }
      return usedSlots < MAX_INVENTORY_SLOTS;
    }
    return true;
  };

  const swapCandidates = [...lootBag].sort(
    (a, b) => a.soulValue * (a.quantity || 1) - b.soulValue * (b.quantity || 1)
  );
  const pendingSwapEntry =
    swapEntryId !== null ? myEntries.find((e) => e.id === swapEntryId && !e.claimed) : undefined;

  const describeEntry = (entry: ChestLootEntry, isMine: boolean) => {
    const owner = partyPlayers.find((p) => p.id === entry.ownerId);
    const ownerColor = playerColors[entry.ownerId] || owner?.color || '#cbd5e1';

    let title = 'Mystery Item';
    let subtitle = '';
    let borderColor = '#725437';
    let iconText = '◆';
    let accentColor = '#e2e8f0';
    let cornerTag = '';
    let bottomTag = '';

    if (entry.kind === 'loot' && entry.lootItem) {
      const meta = LOOT_RARITY_META[entry.lootItem.rarity];
      const qty = Math.max(1, entry.lootItem.quantity || 1);
      title = entry.lootItem.name;
      subtitle = `${meta.label} · +${entry.lootItem.soulValue * qty} Souls`;
      borderColor = meta.color;
      accentColor = meta.color;
      iconText = entry.lootItem.icon;
      cornerTag = RARITY_SHORT_TAG[entry.lootItem.rarity];
      bottomTag = `${entry.lootItem.soulValue}S`;
    } else if (entry.kind === 'weapon' && entry.weaponId) {
      const wDef = WEAPONS_CATALOG.find((w) => w.id === entry.weaponId);
      title = wDef?.name || entry.weaponId;
      subtitle = `${wDef?.roleLabel || 'Weapon'} · Equip Immediately`;
      borderColor = wDef?.accent || '#38bdf8';
      accentColor = borderColor;
      iconText = '⚔';
      cornerTag = 'WPN';
      bottomTag = wDef?.shortTag?.slice(0, 3) || 'EQ';
    } else if (entry.kind === 'skill_scroll' && entry.targetWeapon && entry.skillSlot) {
      const wDef = WEAPONS_CATALOG.find((w) => w.id === entry.targetWeapon);
      const sk = wDef?.skills[entry.skillSlot - 1];
      const already = (localPlayer.learnedSkills?.[entry.targetWeapon] || [1]).includes(entry.skillSlot);
      const curLv =
        localPlayer.skillLevels?.[entry.targetWeapon]?.[entry.skillSlot - 1] ?? (already ? 1 : 0);
      title = `${wDef?.shortTag || ''} [${sk?.keyLabel || entry.skillSlot}] ${sk?.name || 'Scroll'}`;
      subtitle =
        isMine && already
          ? curLv >= 5
            ? 'Max Lv.5 · Store in 40-Slot Bag'
            : `Lv.${curLv} -> Lv.${curLv + 1}: ${getScrollUpgradeSummary(entry.targetWeapon, entry.skillSlot, curLv + 1)}`
          : `Learn [${sk?.keyLabel || entry.skillSlot}] ${sk?.name || 'Skill'}`;
      borderColor = wDef?.accent || '#c084fc';
      accentColor = borderColor;
      iconText = '📜';
      cornerTag = sk?.keyLabel || `${entry.skillSlot}`;
      bottomTag = '1';
    } else if (entry.kind === 'recall_shard') {
      const count = Math.max(1, entry.shardCount || 1);
      title = count > 1 ? `Relic Shards ×${count}` : 'Relic Shard';
      subtitle = `Host Craft Material (${localPlayer.recallShards || 0}/${RECALL_SHARDS_REQUIRED})`;
      borderColor = '#f59e0b';
      accentColor = '#fde047';
      iconText = '✧';
      cornerTag = 'SHD';
      bottomTag = `${count}`;
    } else if (entry.kind === 'recall_relic') {
      title = 'Recall Relic';
      subtitle = 'Host Only · Triggers Party Extraction';
      borderColor = '#22d3ee';
      accentColor = '#22d3ee';
      iconText = '◈';
      cornerTag = 'EXT';
      bottomTag = '1';
    } else if (entry.kind === 'potion') {
      title = 'Crimson Flask';
      subtitle = 'Restores +45 HP on use';
      borderColor = '#fb7185';
      accentColor = '#fb7185';
      iconText = '⚗';
      cornerTag = 'HP';
      bottomTag = '1';
    }

    return { title, subtitle, borderColor, iconText, accentColor, cornerTag, bottomTag, owner, ownerColor };
  };

  const inspectedEntry =
    (inspectedEntryId !== null ? entries.find((e) => e.id === inspectedEntryId) : undefined) ||
    myEntries.find((e) => !e.claimed) ||
    myEntries[0] ||
    partyEntries[0];

  return (
    <div
      className="fixed inset-0 z-45 bg-black/74 backdrop-blur-[2px] flex flex-col items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      {/* Mobile-only Switcher between Center Chest & Right-Side Inventory */}
      <div
        className="md:hidden mb-2 flex items-center gap-1.5 bg-[#241b14]/95 border border-[#6e5236] rounded-md p-1"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setMobileTab('chest')}
          className={`px-3 py-1 rounded font-mono-num text-[11px] font-bold cursor-pointer whitespace-nowrap ${
            mobileTab === 'chest'
              ? 'bg-[#c9a876] text-[#221409]'
              : 'text-[#e0cba8]'
          }`}
        >
          Chest Loot ({myEntries.filter((e) => !e.claimed).length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('inventory')}
          className={`px-3 py-1 rounded font-mono-num text-[11px] font-bold cursor-pointer whitespace-nowrap ${
            mobileTab === 'inventory'
              ? 'bg-[#c9a876] text-[#221409]'
              : 'text-[#e0cba8]'
          }`}
        >
          Inventory ({usedSlots}/{MAX_INVENTORY_SLOTS})
        </button>
      </div>

      {/* Albion Side-by-Side Layout: Center Chest Panel + Right-Side Player Inventory */}
      <div
        className="w-full max-w-[900px] max-h-[92dvh] flex flex-col md:flex-row items-center md:items-start justify-center gap-3 sm:gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Center Chest Loot Frame */}
        <div
          className={`${
            mobileTab === 'chest' ? 'flex' : 'hidden md:flex'
          } w-full max-w-[385px] md:w-[375px] max-h-[88dvh] md:max-h-[92dvh] bg-gradient-to-b from-[#dfc8a2] via-[#d3b689] to-[#bfa072] border-2 rounded-lg shadow-[inset_0_0_0_2px_rgba(255,244,218,0.4),0_20px_50px_rgba(0,0,0,0.88)] text-[#25170c] flex-col overflow-hidden`}
          style={{ borderColor: rStyle.border }}
        >
          {/* Chest Header */}
          <div className="px-3.5 py-2.5 bg-gradient-to-b from-[#cbb084]/90 to-[#b9996b]/85 border-b-2 border-[#6e5034] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-full border-2 bg-[#241a13] flex items-center justify-center shrink-0 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]"
                style={{ borderColor: rStyle.border }}
              >
                <PackageOpen className="w-5 h-5" style={{ color: rStyle.accent }} />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num text-[10px] font-bold text-[#523923]">Loot of</div>
                <h2 className="font-souls text-base sm:text-lg font-extrabold text-[#231409] tracking-wide truncate">
                  {rStyle.label}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-[#2a1f17] hover:bg-[#3f2e22] border border-[#6e5236] text-[#ebd7b7] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Chest"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Difficulty Value Bonus Subheader (matches Albion "+Bonus" subtitle) */}
          <div className="px-3.5 py-1.5 bg-[#c5a678]/70 border-b border-[#81613f] flex items-center justify-between gap-2 font-mono-num text-[10px] font-bold text-[#3b2613]">
            <span>
              {diffDef.label} Value: {diffLootMult}x Souls
            </span>
            <span className="tabular-nums">
              Bag: {usedSlots}/{MAX_INVENTORY_SLOTS}
            </span>
          </div>

          <div className="p-3 space-y-2.5 overflow-y-auto">
            {/* Swap & Drop Picker when Bag is 40/40 and unstackable */}
            {pendingSwapEntry && pendingSwapEntry.lootItem && (
              <div className="rounded-md border-2 border-amber-500 bg-[#2a1d14] p-2.5 space-y-2 text-[#f6e8cf]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-bold text-amber-300">
                    BAG FULL ({usedSlots}/{MAX_INVENTORY_SLOTS}) — Pick stack to drop for {pendingSwapEntry.lootItem.name}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSwapEntryId(null)}
                    className="text-[10px] font-mono-num text-stone-300 hover:text-white underline cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
                  {swapCandidates.map((bagItem) => {
                    const meta = LOOT_RARITY_META[bagItem.rarity];
                    const qty = Math.max(1, bagItem.quantity || 1);
                    return (
                      <button
                        key={bagItem.uid}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onClaimEntry(pendingSwapEntry.id, bagItem.uid);
                          setSwapEntryId(null);
                        }}
                        className="p-1.5 rounded border bg-[#17110c] hover:bg-rose-950/75 text-left cursor-pointer space-y-0.5"
                        style={{ borderColor: `${meta.color}88` }}
                      >
                        <div className="flex items-center justify-between text-[9px] font-mono-num font-bold">
                          <span style={{ color: meta.color }}>{RARITY_SHORT_TAG[bagItem.rarity]}</span>
                          <span className="text-amber-300 tabular-nums">+{bagItem.soulValue * qty}S</span>
                        </div>
                        <div className="font-mono-num text-[9px] font-bold text-stone-100 truncate">
                          {bagItem.icon} {bagItem.name}{qty > 1 ? ` x${qty}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Your Chest Slots (4-column Albion Square Tiles) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono-num text-[10px] font-bold text-[#3a2513]">
                <span className="uppercase tracking-wider">
                  Your Share ({myEntries.filter((e) => !e.claimed).length} Left)
                </span>
                {myEntries.some((e) => !e.claimed && (e.kind !== 'weapon' || localPlayer.weapon === 'none')) && (() => {
                  const willTakeWeapon = localPlayer.weapon === 'none' && myEntries.some((e) => !e.claimed && e.kind === 'weapon');
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        let simUsed = usedSlots;
                        let simArmed = localPlayer.weapon !== 'none';
                        const seenLootKeys = new Set(
                          lootBag.map((x) => `${x.templateId}:${x.soulValue}`)
                        );
                        const seenScrollKeys = new Set(
                          scrollBag.map((s) => `${s.targetWeapon}:${s.skillSlot}`)
                        );
                        for (const e of myEntries) {
                          if (e.claimed) continue;
                          if (e.kind === 'weapon') {
                            if (simArmed) continue;
                            simArmed = true;
                          } else if (e.kind === 'loot' && e.lootItem) {
                            const lKey = `${e.lootItem.templateId}:${e.lootItem.soulValue}`;
                            if (!seenLootKeys.has(lKey)) {
                              if (simUsed >= MAX_INVENTORY_SLOTS) continue;
                              seenLootKeys.add(lKey);
                              simUsed += 1;
                            }
                          } else if (e.kind === 'skill_scroll' && e.targetWeapon && e.skillSlot) {
                            const sKey = `${e.targetWeapon}:${e.skillSlot}`;
                            if (!seenScrollKeys.has(sKey) && simUsed < MAX_INVENTORY_SLOTS) {
                              seenScrollKeys.add(sKey);
                              simUsed += 1;
                            }
                          }
                          onClaimEntry(e.id);
                        }
                      }}
                      className="px-2.5 py-1 rounded border bg-emerald-800 hover:bg-emerald-700 border-emerald-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      title={
                        willTakeWeapon
                          ? 'Collect all items and equip available weapon'
                          : 'Collect Coins, Potions, Shards, Scrolls & Loot without swapping your equipped Weapon'
                      }
                    >
                      {willTakeWeapon ? 'TAKE ALL (+WPN)' : 'TAKE ALL (NO WPN SWAP)'}
                    </button>
                  );
                })()}
              </div>

              {myEntries.length === 0 ? (
                <div className="rounded bg-[#ab8b5f]/70 border border-[#725437] p-3 text-center font-mono-num text-[11px] text-[#3f2916]">
                  No items assigned to you in this chest.
                </div>
              ) : (
                <div className="rounded-md bg-[#ab8a5d]/85 border border-[#725437] p-2">
                  <div className="grid grid-cols-4 gap-2">
                    {myEntries.map((entry) => {
                      const info = describeEntry(entry, true);
                      const fits = canClaimFit(entry);
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          disabled={entry.claimed}
                          onMouseEnter={() => setInspectedEntryId(entry.id)}
                          onClick={() => {
                            setInspectedEntryId(entry.id);
                            if (entry.claimed) return;
                            soundEngine.playUiClick();
                            if (!fits) {
                              setSwapEntryId(entry.id);
                            } else {
                              onClaimEntry(entry.id);
                            }
                          }}
                          className={`aspect-square rounded border-2 relative flex items-center justify-center transition-transform ${
                            entry.claimed
                              ? 'bg-[#2a2119]/45 border-[#5a4531]/60 opacity-40 cursor-default'
                              : 'bg-gradient-to-b from-[#30241c] to-[#1a130e] hover:scale-[1.05] cursor-pointer shadow-[inset_0_0_10px_rgba(0,0,0,0.65)]'
                          }`}
                          style={{ borderColor: entry.claimed ? undefined : info.borderColor }}
                          title={
                            entry.claimed
                              ? `${info.title} (Claimed)`
                              : `${info.title} · ${info.subtitle} — Click to ${fits ? 'Take' : 'Swap & Take'}`
                          }
                        >
                          {info.cornerTag && (
                            <span
                              className="absolute top-0.5 left-0.5 px-1 rounded-[2px] bg-black/85 font-mono-num text-[8px] font-bold leading-tight"
                              style={{ color: info.accentColor }}
                            >
                              {info.cornerTag}
                            </span>
                          )}
                          <span className="text-xl leading-none select-none" style={{ color: info.accentColor }}>
                            {info.iconText}
                          </span>
                          {entry.kind === 'weapon' && !entry.claimed && (
                            <span className="absolute bottom-0.5 left-0.5 px-1 rounded-[2px] bg-amber-950/90 border border-amber-400/70 font-mono-num text-[7px] font-extrabold text-amber-200 leading-tight">
                              SWAP
                            </span>
                          )}
                          {info.bottomTag && !entry.claimed && (
                            <span className="absolute bottom-0.5 right-0.5 px-1 h-[15px] rounded-full bg-[#120c08] border border-[#725437] font-mono-num text-[8px] font-extrabold text-[#f7e7cb] tabular-nums flex items-center justify-center leading-none">
                              {info.bottomTag}
                            </span>
                          )}
                          {entry.claimed && (
                            <span className="absolute bottom-0.5 inset-x-0.5 text-center font-mono-num text-[8px] font-bold text-stone-300 bg-black/80 rounded-[2px]">
                              TAKEN
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Inspected Tooltip Bar (Visible for Hover & Mobile Tap) */}
            {inspectedEntry && (() => {
              const info = describeEntry(inspectedEntry, inspectedEntry.ownerId === localPlayer.id);
              const isMine = inspectedEntry.ownerId === localPlayer.id;
              return (
                <div className="rounded bg-[#231a13] border border-[#5d432b] px-2.5 py-2 text-[#f6e8cf] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono-num text-[11px] font-bold truncate" style={{ color: info.accentColor }}>
                      {info.iconText} {info.title}
                    </div>
                    <div className="font-mono-num text-[9px] text-[#cbb491] truncate">
                      {info.subtitle}
                      {!isMine && info.owner ? ` · Owned by ${info.owner.name}` : ''}
                    </div>
                  </div>
                  {isMine && !inspectedEntry.claimed && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        if (!canClaimFit(inspectedEntry)) {
                          setSwapEntryId(inspectedEntry.id);
                        } else {
                          onClaimEntry(inspectedEntry.id);
                        }
                      }}
                      className="px-2.5 py-1 rounded border bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white font-mono-num text-[10px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {canClaimFit(inspectedEntry) ? 'TAKE' : 'SWAP'}
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Party Members' Loot (View-Only Tiles, Albion Style) */}
            {partyEntries.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-[#7c5d3c]">
                <div className="font-mono-num text-[10px] font-bold text-[#4a321d] uppercase tracking-wider flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Party Loot (View Only)
                </div>
                <div className="rounded-md bg-[#ab8a5d]/65 border border-[#725437] p-2">
                  <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
                    {partyEntries.map((entry) => {
                      const info = describeEntry(entry, false);
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onMouseEnter={() => setInspectedEntryId(entry.id)}
                          onClick={() => setInspectedEntryId(entry.id)}
                          className={`aspect-square rounded border-2 relative flex items-center justify-center cursor-pointer ${
                            entry.claimed
                              ? 'bg-[#2a2119]/40 border-[#5a4531]/50 opacity-40'
                              : 'bg-[#231b15]/85 opacity-85 hover:opacity-100'
                          }`}
                          style={{ borderColor: entry.claimed ? undefined : `${info.borderColor}99` }}
                          title={`${info.owner?.name || `P${entry.ownerId}`}'s ${info.title} (${info.subtitle})`}
                        >
                          <span
                            className="absolute top-0.5 left-0.5 max-w-[85%] truncate px-1 rounded-[2px] bg-black/85 font-mono-num text-[7px] font-bold leading-tight"
                            style={{ color: info.ownerColor }}
                          >
                            {info.owner?.name?.slice(0, 5) || `P${entry.ownerId}`}
                          </span>
                          <span className="text-base leading-none select-none" style={{ color: info.accentColor }}>
                            {info.iconText}
                          </span>
                          <Lock className="w-2.5 h-2.5 text-stone-300/80 absolute bottom-0.5 right-0.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right-Side Player Inventory Panel (Docked beside Center Chest) */}
        <AlbionInventoryPanel
          player={localPlayer}
          partyPlayers={partyPlayers}
          onSelectPlayer={onSelectPlayer}
          isOnlineCampaign={isOnlineCampaign}
          inActiveFight={inActiveFight}
          onDropWeapon={onDropWeapon}
          onUseScroll={onUseScroll}
          onDropScroll={onDropScroll}
          onDropLoot={onDropLoot}
          onDropRecallRelic={onDropRecallRelic}
          onCraftRecallRelic={onCraftRecallRelic}
          onStartRecallVote={onStartRecallVote}
          onUsePotion={onUsePotion}
          onClose={onClose}
          showClose={false}
          className={`${
            mobileTab === 'inventory' ? 'flex' : 'hidden md:flex'
          } w-full max-w-[440px] md:w-[445px] max-h-[88dvh] md:max-h-[92dvh]`}
        />
      </div>
    </div>
  );
};

interface ShopNpcModalProps {
  npcName: string;
  player: PlayerHudState;
  partyPlayers?: PlayerHudState[];
  onSelectPlayer?: (pid: PlayerId) => void;
  items: ShopItem[];
  onBuyItem: (itemId: number) => void;
  onClose: () => void;
}

export const ShopNpcModal: React.FC<ShopNpcModalProps> = ({
  npcName,
  player,
  partyPlayers,
  onSelectPlayer,
  items,
  onBuyItem,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-45 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0c0a12] border-2 border-amber-500/75 rounded-lg p-5 space-y-4 shadow-[0_0_50px_rgba(245,158,11,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-md bg-amber-500/15 border border-amber-500/50 text-amber-300 shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-souls text-base sm:text-lg font-bold text-amber-300 tracking-wider">
                {npcName.toUpperCase()}
              </h2>
              <p className="font-mono-num text-[11px] text-stone-400">
                “Gold opens every gate, traveler. Pick your wares carefully.”
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {partyPlayers && partyPlayers.length > 1 && onSelectPlayer && (
              <div className="flex items-center gap-1">
                {partyPlayers.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onSelectPlayer(pl.id)}
                    className={`px-2 py-1 rounded border font-mono-num text-[10px] font-bold cursor-pointer ${
                      pl.id === player.id
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'bg-stone-900 border-stone-700 text-stone-300 hover:text-white'
                    }`}
                  >
                    {pl.name || `P${pl.id}`}
                  </button>
                ))}
              </div>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-950/60 border border-amber-500/70 font-mono-num text-xs font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {player.coins}g
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer"
              aria-label="Close Merchant Shop"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Shop Item Catalog List */}
        <div className="space-y-2">
          {items.map((item) => {
            const soldOut = Boolean(item.globalSold);
            const alreadyBought = item.purchasedBy.includes(player.id);
            const canAfford = player.coins >= item.cost;
            const scrollTarget = item.targetWeapon as WeaponClassId | undefined;
            const scrollSlot = item.skillSlot || 2;
            const alreadyLearnedScroll =
              item.kind === 'skill_scroll' &&
              Boolean(scrollTarget && (player.learnedSkills?.[scrollTarget] || [1]).includes(scrollSlot));
            const bagFullForScroll =
              item.kind === 'skill_scroll' && (player.scrollBag?.length || 0) >= 8;
            const blockedScroll = alreadyLearnedScroll && bagFullForScroll;
            const disabled = soldOut || alreadyBought || !canAfford || blockedScroll || player.state !== 'alive';

            const icon =
              item.kind === 'potion'
                ? '♥'
                : item.kind === 'potion_pack'
                ? '⚗'
                : item.kind === 'max_hp'
                ? '✚'
                : item.kind === 'shield'
                ? '⛨'
                : item.kind === 'skill_scroll'
                ? '✦'
                : '⚔';

            let buttonLabel = `BUY ${item.cost}g`;
            if (soldOut) buttonLabel = 'SOLD OUT';
            else if (alreadyBought) buttonLabel = 'PURCHASED';
            else if (blockedScroll) buttonLabel = 'KNOWN + FULL';
            else if (!canAfford) buttonLabel = `NEED ${item.cost}g`;

            return (
              <div
                key={item.id}
                className={`rounded-md border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                  soldOut || alreadyBought
                    ? 'bg-stone-950/60 border-stone-800/70 opacity-55'
                    : 'bg-black/75 border-stone-800 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded border flex items-center justify-center font-bold text-base shrink-0 bg-stone-950"
                    style={{ color: item.accent, borderColor: `${item.accent}88` }}
                  >
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-stone-100 truncate">
                        {item.label}
                      </span>
                      {alreadyLearnedScroll && !alreadyBought && (
                        <span className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-500/60 text-purple-200 shrink-0">
                          {bagFullForScroll ? 'KNOWN' : 'GOES TO BAG'}
                        </span>
                      )}
                    </div>
                    <div className="font-mono-num text-[11px] text-stone-400 truncate">
                      {item.subLabel}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onBuyItem(item.id);
                  }}
                  className={`min-w-[104px] px-3 py-2 rounded border font-mono-num text-[11px] font-bold shrink-0 transition-colors ${
                    !disabled
                      ? 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-white cursor-pointer'
                      : 'bg-stone-900 border-stone-800 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {buttonLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface VersionUpdateEntry {
  version: string;
  title: string;
  tag?: 'LATEST' | 'MAJOR';
  changes: string[];
  simpleChanges: string[];
}

const VERSION_UPDATES_LOG: VersionUpdateEntry[] = [
  {
    version: 'beta test 0.2.3',
    title: 'Player Accounts & Cloud Save, +25% Weapon Damage Buff & Faster Assassin [R] Ticks',
    tag: 'LATEST',
    changes: [
      'Added Player Accounts & Cloud Save powered by Google Sign-In: sign in from the main menu to save your Souls, unlocked Cosmetics, Skill VFX themes, equipped items, preferred hero/weapon loadout, and lifetime stats (best score, highest floor, total runs, chests opened) across devices.',
      'Buffed all equipped weapon attack and skill damage by +25% across every weapon class (Holy Staff healing stays balanced at its baseline values).',
      'Increased Assassin [R] (Phantom Blink) slash trail damage tick speed by over 2x (every 0.17s on dungeon enemies and every 0.22s against bosses).',
    ],
    simpleChanges: [
      'You can now log in with your Google account on the main menu to save and sync your Souls, unlocked items, and stats across devices.',
      'All weapons deal +25% more damage on attacks and skills.',
      'Assassin [R] slash trail ticks much faster for steadier damage against enemies and bosses.',
    ],
  },
  {
    version: 'beta test 0.2.2',
    title: 'Assassin Balance, x1.8 Slayer/Nightmare Boss HP, Cursor Weapon Aim & Expanded Soul Armory',
    changes: [
      'Multiplied all Slayer & Nightmare Boss HP by 1.80x across every boss and scaled dungeon enemy HP dynamically by Floor depth and party size.',
      'Rebalanced Assassin damage: nerfed non-Kunai skills, dashes, and Void Decoys while keeping Fan of Knives (Kunai) at full 1.75x Crit burst.',
      'Buffed basic Blade Orb strikes (`hasKnife`) to cleanly 1-tap regular dungeon enemies on contact.',
      'Reworked Tank & Vanguard [Q] into a mobile delayed Gravity Vortex that follows the Tank for 0.82s before detonating; nerfed Holy Staff [R] to single-target only; revamped Assassin [F] into 10x Dash Rush (10s, 60s CD).',
      'Added Mouse Aim Projectiles in Settings -> Controls: rotates your equipped weapon & visor directly toward the cursor (projectile/throwable skills aim toward cursor; no distracting crosshair).',
      'Rebalanced Soul Armory rarities so MIL-SPEC commons are clean starter trims/tints while higher tiers shine, and expanded the catalog to 30 Cosmetics and 19 Skill Effects with live animated previews and names-only scrolling Credits.',
    ],
    simpleChanges: [
      'Slayer & Nightmare bosses now have 1.80x HP, and Assassin damage was nerfed everywhere except Kunai.',
      'Basic Blade Orbs now 1-tap normal enemies, Assassin [F] gives 10x dashes in 10s, Tank [Q] follows you, and Holy Staff [R] is single-target.',
      'Added cursor-tracking weapon aiming in Settings, cleaned up Soul Shop rarity tiers + added many more Cosmetics & Skill Effects, and added Movie-Style Credits.',
    ],
  },
  {
    version: 'beta test 0.2.1',
    title: 'Souls Progression, CS-Style Crate Unboxing, Oni Softlock Fix & VFX Comfort Toggles',
    changes: [
      'Added persistent Souls progression earned every run based on bosses defeated, score, kills, clean dodges, combo, and difficulty (Slayer + Boss 1 averages ~700 Souls; every run rewards progress).',
      'Launched the Soul Armory & Case Shop with CS-style horizontal crate unboxing: Character Cosmetics Crate (1,000 Souls, 12 sleek non-chunky accessories) and Skill Effects Crate (10,000 Souls, 10 elemental & prismatic combat VFX themes), plus duplicate Souls cashback and a persistent Wardrobe.',
      'Synced equipped Cosmetics and Skill VFX themes across Online Co-op lobbies and live matches.',
      'Fixed the Yamata-Oni Seal softlock bug where players sealed at the moment the Oni boss died remained permanently frozen and unable to finish or continue.',
      'Fixed heavy multi-hit effect freezes and canvas crashes via hitstop cooldown gating, frame time clamping, FX array caps, and finite positive radius guards.',
      'Added No Screen Shake and No Hit Flashes toggles in Settings -> HUD Layout for visual comfort.',
    ],
    simpleChanges: [
      'You now earn permanent Souls after every run (Slayer + 1st boss averages ~700 Souls) even if your party wipes.',
      'Added a CS-style Crate Opening Shop & Wardrobe: unbox sleek hero accessories (1,000 Souls) and skill color effects (10,000 Souls) that show up in solo & online co-op.',
      'Fixed the bug where getting stunned/sealed right as the Oni boss dies froze your character permanently.',
      'Fixed lag/freeze crashes when lots of skill effects trigger at once.',
      'Added Settings switches to turn off screen shake and hit/white flashes.',
    ],
  },
  {
    version: 'beta test 0.2.0',
    title: 'Boss Intro Darkness Fix & Split Build Bundles for GitHub Sync',
    changes: [
      'Fixed the boss darkness bug where letting the boss cinematic intro finish without clicking Skip left a permanent 55% black fade overlay over the entire boss fight.',
      'Softened Void and Oni intro edge vignettes so boss entrance animations remain vivid and clearly visible.',
      'Split oversized single-file build bundles into smaller hashed chunks (< 500 KB each) with cache-busting asset URLs for smoother GitHub Pages updates.',
    ],
    simpleChanges: [
      'Fixed the game staying super dark whenever you watch the full boss intro instead of skipping it.',
      'Split large build files into smaller cache-busted chunks so GitHub updates cleanly.',
    ],
  },
  {
    version: 'beta test 0.1.9',
    title: 'Color-Coded Boss Sanctum Doors & Boxless Transparent Boss Health Bar',
    changes: [
      'Enlarged Boss Sanctum hallway door text and added color-coded role tags for every suggested weapon (Tank cyan, Holy Staff gold, Bow emerald, Assassin violet, Greatsword crimson) with edge-safe clamping.',
      'Removed the opaque dark outer box around the Boss Health Bar on both desktop and mobile and made the bar track, chips, and warning strip ultra-transparent for clear arena visibility.',
    ],
    simpleChanges: [
      'Made Boss Sanctum door text bigger with color-coded role tags (Tank, Holy Staff, Bow, Assassin, Greatsword).',
      'Removed the dark box around the Boss Health bar and made it transparent so you can see behind it.',
    ],
  },
  {
    version: 'beta test 0.1.8',
    title: 'Freeze Crash Fix, Mecha Boss MP3 & Normal Dungeon MP3 Soundtracks',
    changes: [
      'Fixed the mid-combat Blade Orb cleave crash/freeze bug where killing multiple dungeon monsters in one splash corrupted array indices and stalled the frame loop; also hardened frame timing, reverse enemy loops, canvas arc radii, and loop error recovery.',
      'Replaced Mecha Boss music with the uploaded Industrial Mecha Warlord MP3 track (plays seamlessly across Phase 1 & Phase 2).',
      'Replaced Normal Dungeon music (Iron Citadel, Void Bastion, and Oni Sanctum rooms) with the uploaded Dark Dungeon Crawl MP3 soundtrack.',
    ],
    simpleChanges: [
      'Fixed the game-freezing bug when Blade Orb splash kills multiple monsters at once.',
      'Added the new Mecha Warlord MP3 music for the Mecha Boss fight.',
      'Added the new Dark Dungeon Crawl MP3 music for normal dungeon rooms.',
    ],
  },
  {
    version: 'beta test 0.1.7',
    title: 'Blade Orb Buff & Cleave, Full Boss Attack Rotation, Anti-Cheese Interrupts & Transparent Mobile HUD',
    changes: [
      'Buffed Basic Attack Blade Orbs: doubled base orb damage (2 DMG + +2 Empowered), added a 58px AoE cleave splash on dungeon mob hits, enlarged orbs (26px), raised lucky nearby drop rate (48%), shortened pickup cooldown (0.30s), and added smooth close-range magnetism.',
      'Fixed the single-attack boss loop bug where bosses repeated only one unique channel forever—now every Boss Variant cleanly rotates all 4–5 signature patterns in its pool.',
      'Added 4 new class-counter mechanics (Sky Battery Pylons for Bow, Shadow Counter Dome for Assassin/Skills, Blood Curse Bleed for Holy Staff, and Obsidian Phalanx 75% Armor for Greatsword) so every weapon role has 2+ unique attacks.',
      'Removed basic-attack boss cheese: picking up basic Blade Orbs can no longer interrupt EMPs, Shadow Counters, Rift Shatters, Weakpoint Cores, Miasmas, Blood Curses, or Heavy Carapaces—weapon skills and role counters are now required.',
      'Rebuilt Mobile UI transparency & boss framing: stripped dark opaque boxes from the Mobile HUD, Joystick, and Skill Circles, compacted the top bar into 1 translucent row, slimmed the Boss HP strip without its tall footer on mobile, and shifted camera framing up during boss fights so the HP bar never covers the boss.',
    ],
    simpleChanges: [
      'Basic Blade Orbs hit harder (2 DMG), splash nearby dungeon monsters, drop closer, and magnet-pull right to you.',
      'Fixed a bug where bosses only repeated 1 special attack—every boss now cycles through 4–5 unique attacks.',
      'Added 4 brand-new boss attacks (Sky Pylons, Shadow Counter Parry, Blood Curse, and Obsidian Phalanx) so every class has 2+ unique attacks.',
      'Basic blade pickups can no longer cheat boss interrupts—you need real weapon skills & recommended roles!',
      'Mobile UI and touch buttons are now transparent, and the Boss HP bar is super slim at the top so it never covers the boss.',
    ],
  },
  {
    version: 'beta test 0.1.6',
    title: '16 Boss Variants, Full-Party Counters, Tempest Longbow Buff & Easier Difficulty Scaling',
    changes: [
      'Expanded to 16 attack-aligned Boss Variants (4 per boss: Mecha, Void, Oni, Eclipse) scaled for up to 5-player parties—each boss now strictly executes teamwork patterns tailored to its Suggested Weapons.',
      'Added two dedicated weapon counter mechanics: Cursed Miasma (Holy Staff purifies in 1 Holy skill cast) and Iron Carapace (50% non-Greatsword armor shattered 3x faster by Greatsword slashes/skills).',
      'Previewed the Boss Variant & Suggested Roles right on the Boss Sanctum hallway gate and revealed Floor Map—take the Stairs Down sub-floor to reroll a different boss variant that matches your squad!',
      'Enabled all Boss Variants & teamwork mechanics on Easy and Medium difficulties with friendlier damage, slower telegraphs, and lower break thresholds.',
      'Buffed Tempest Longbow (4-arrow Storm Volley, Dash Snap-Arrow, stronger Frost Snare Trap, 4-DMG Piercing Railshot, multi-target Arrow Rain, and fixed burst volley boss hits) and boosted Dungeon Mob HP.',
    ],
    simpleChanges: [
      'Each boss now has 4 variants (16 total) whose attacks match the weapons shown on their door.',
      'Holy Staff cleanses new Plague Miasma in 1 cast, and Greatsword breaks Iron Carapace armor 3x faster.',
      'You can now see which Boss Variant awaits on the Boss Door and Map, and use Stairs Down to reroll it.',
      'Boss variants and teamwork attacks now work on Easy and Medium too (tuned easier!).',
      'Tempest Bow is way stronger across every skill, and dungeon monsters now have more HP.',
    ],
  },
  {
    version: 'beta test 0.1.5',
    title: 'Full Mobile Mode, Dynamic Left-Side Joystick, Ping Tuning & Boss Variant Overhaul',
    changes: [
      'Added a persistent "Mobile Mode" toggle right on the Splash screen after the intro (plus Title Menu & Settings), hiding desktop footer clutter and sizing touch medallions >= 44px for effortless mobile play.',
      'Rebuilt the movement stick into a non-fixed floating analog joystick anywhere on the left half of the screen so players can dodge smoothly without chasing a locked pad.',
      'Added ping-adaptive sync throttling and automatic boss bullet/particle payload compression when guest latency rises above 110ms.',
      'Revamped all 4 Boss encounters into distinct variants with Class/Weapon Recommendations shown on boss intros and below the Boss HP bar (e.g., Mecha MK-I Bastion recommends Tank+Holy for lava island barrages; Mecha MK-II Overclock has no lava and features a 3x Bow Core Weakpoint + unavoidable EMP interrupted instantly by Assassin skills). Off-meta loadouts remain playable but hit noticeably harder.',
      'Removed "stand on pads to weaken boss" mechanics (Reactor Overload Pylons & Twin Beacons).',
    ],
    simpleChanges: [
      'Added a Mobile Mode button right below Start after the intro.',
      'You can now touch anywhere on the left half of the screen to move/dodge with a floating joystick.',
      'Improved online ping handling during heavy boss fights.',
      'Removed "stand on pads to weaken the boss" attacks and gave bosses variant styles with Recommended Weapons (still playable without them, just harder!).',
    ],
  },
  {
    version: 'beta test 0.1.4',
    title: 'Boxless Clean HUD, Cooldown Flash Effects, Live Room Browser & Dev Suggestions',
    changes: [
      'Removed the outer container boxes around the bottom Skill Bar, Party Health overlay, and Floor Map so circular skills, names, HP bars, pings, and map nodes float transparently over the battlefield.',
      'Added radiant ring + flash burst animations on Dash, Skills 1–4, and Crimson Flask circles the moment each cooldown finishes.',
      'Added a live Active Rooms browser in the Online Co-op Join lobby so players can click "Join" directly on any open host room.',
      'Added a password-locked Suggestions vault ("blink123") next to New Updates with curated gameplay ideas and an Albion Online mechanics example toggle.',
    ],
    simpleChanges: [
      'Removed the boxes behind your skill circles, Party Health, and Floor Map so you can see the game clearly.',
      'Added a bright flash burst on skills right when their cooldown finishes.',
      'Added a clickable Active Rooms list in the lobby so you can join friends with one click.',
      'Added a Suggestions button (password: blink123) with game ideas and an Albion Online example button.',
    ],
  },
  {
    version: 'beta test 0.1.3',
    title: 'Albion Circular Skill Bar, Boss Connection Fix, Lag Cut & Exploit Patch',
    changes: [
      'Fixed weapon drop/pickup exploit: skill cooldowns now persist per weapon and continue ticking while unequipped, tank passive shields keep their break timer, and HP scales proportionally across max-HP weapons.',
      'Fixed mid-boss-fight online disconnections by hardening ping keepalives, auto-healing dropped unreliable WebRTC data streams, preventing sync packets from choking control channels, and removing premature 5s host timeouts.',
      'Reduced non-host lag and input delay with reliable rising-edge action delivery (Dash/Skills/Flask), instant local guest Dash prediction, latency-compensated reconciliation, smooth boss interpolation, and smaller boss snapshot payloads.',
      'Redesigned the bottom combat bar into an Albion Online-inspired circular skill bar with bronze framing, rounded skill medallions, clockwise conic-gradient cooldown sweeps, and bottom hotkey caps.',
      'Added a "Simple Terms" button in this Patch Notes window so players can read every update in short plain-English bullets.',
    ],
    simpleChanges: [
      'Dropping and picking up weapons no longer resets skill cooldowns, shields, or gives free healing.',
      'Fixed random disconnects during online boss fights.',
      'Online non-host players now feel way smoother with faster dashes and less lag delay.',
      'Skill bar is now Albion-style circles with spinning cooldown sweeps.',
      'Added this Simple Terms button to read updates faster.',
    ],
  },
  {
    version: 'beta test 0.1.2',
    title: 'Fullscreen Battlefield, Walk-Through Hallways, HUD Customizer & Connection Reset',
    changes: [
      'Converted the game battlefield into a true edge-to-edge full-screen arena with responsive 1:1 rendering and floating translucent HUD overlays.',
      'Replaced flat doorway pads with walkable stone dungeon hallways featuring open archways, flickering torches, directional floor runes, and far mist/stair thresholds.',
      'Added a tabbed Settings & HUD Customizer (HUD Scale, Panel Opacity, Floor Map Corner Position & Opacity, Individual Toggle Switches, and Reset Party Position).',
      'Added an "Optimize All Connections" pause action that triggers a party-wide loading recalibration: flushes WebRTC queues, rebuilds unreliable peer streams, re-probes ping, and sends a fresh keyframe.',
      'Prevented sync traffic from blocking reliable ping/control channels and widened guest local movement deadzones to cut lag spikes and rubberbanding.',
    ],
    simpleChanges: [
      'Made the game battlefield full-screen.',
      'Turned dungeon doors into real stone hallways you walk through.',
      'Added HUD settings so you can resize, fade, hide, or move UI panels.',
      'Added a pause "Optimize All Connections" button with a loading fix for lag.',
    ],
  },
  {
    version: 'beta test 0.1.1',
    title: 'Chest Loot Animations, Connection Hardening & HUD Overhaul',
    changes: [
      'Fixed disconnected online teammates standing idle or duplicating on reconnect — dead WebRTC peers vanish cleanly and reconnect into their exact slot.',
      'Stopped periodic healing kits and power-up relics from spawning inside cleared dungeon rooms, shops, vaults, or defeated boss sanctums.',
      'Added multi-stage Chest Opening animations (shake, golden rays, hinged lid pop), parabolic pop-out drops, and animated Gold flying straight into your Gold counter UI.',
      'Added Host Kick buttons in both the Online Party Roster and the in-game Party Health panel.',
      'Enlarged the playable arena viewport and added a Hide/Show Extra UI toggle, independent Floor Map Show/Hide + Opacity slider, and a freely draggable collapsible Party Health window.',
      'Added this New Updates changelog viewer on the Landing & Main Menu screens.',
    ],
    simpleChanges: [
      'Disconnected players no longer stand around or duplicate when rejoining.',
      'Stopped heals and power-ups from spawning in already-cleared rooms.',
      'Chests now animate when opened and dropped gold flies into your gold counter.',
      'Host can kick players, hide extra UI, fade the map, and drag/collapse Party Health.',
      'Added the New Updates patch notes button.',
    ],
  },
  {
    version: 'beta test 0.1.0',
    title: 'Floor Checkpoints, Reconnect Recovery & Host Sync Stability',
    changes: [
      'Added automatic floor checkpoint saving so online hosts and guests can resume cleared floor progress after disconnects.',
      'Hid teammates’ idle blade markers cleanly to avoid pickup confusion and enabled attacking stunned enemies.',
      'Added an Optimize Connection toggle inside Settings & Lobby to reduce packet load on high-ping networks.',
    ],
    simpleChanges: [
      'Online rooms auto-save floor progress so you can reconnect without losing your run.',
      'Hid other players’ idle blades and let you hit stunned enemies.',
      'Added an Optimize Connection toggle in Settings.',
    ],
  },
  {
    version: 'beta test 0.0.9',
    title: 'Online Latency Optimization & Shop Economy Rebalance',
    changes: [
      'Split WebRTC control and unreliable stream channels with throttled delta broadcasts to cut guest lag during heavy boss bullet patterns.',
      'Rebalanced dungeon gold drops and adjusted Merchant Broker Vex item pricing.',
    ],
    simpleChanges: [
      'Reduced online co-op lag during busy fights.',
      'Reduced gold drops and made shop items cost more.',
    ],
  },
  {
    version: 'beta test 0.0.8',
    title: 'Boss Rhythm Tuning & Breathing Room',
    changes: [
      'Smoothed boss attack cadences and added clearer recovery windows between heavy teamwork mechanics.',
    ],
    simpleChanges: [
      'Slowed down boss attack speed so your team has time to breathe.',
    ],
  },
  {
    version: 'beta test 0.0.7',
    title: '3 Signature Teamwork Mechanics Per Boss',
    changes: [
      'Expanded every boss encounter (Mecha, Void, Oni, and Eclipse) with 3 distinct teamwork attacks forcing tank shielding, sanctuary positioning, and co-op coordination.',
      'Activated teamwork drills reliably inside Teamwork Practice Mode.',
    ],
    simpleChanges: [
      'Gave every boss at least 3 attacks that require teammates to work together.',
      'Fixed bosses not using teamwork attacks in Practice Mode.',
    ],
  },
  {
    version: 'beta test 0.0.6',
    title: 'Class Headgear, Potion Cap, Stairs Down & Practice Mode',
    changes: [
      'Added class-identifying headgear/helmets for equipped weapons and removed gray scrollbar clutter in favor of dark purple styling.',
      'Added Stairs to descend deeper for extra loot/scrolls before challenging a boss, buffed boss HP, and capped Crimson Flasks to 2 charges (90s cooldown).',
      'Added Boss Teamwork Practice Mode with dummy AI allies.',
    ],
    simpleChanges: [
      'Added themed helmets/hats to show which weapon you have.',
      'Added Stairs Down for extra loot, buffed boss HP, and capped potions to 2 (90s CD).',
      'Added Teamwork Practice Mode with bot teammates and purple/black scrollbars.',
    ],
  },
  {
    version: 'beta test 0.0.5',
    title: 'Single-Weapon Slot, Inventory Bag [I], Broker NPC & Dungeon Gates',
    changes: [
      'Replaced 3-weapon hoarding with single active weapon + Minecraft-style Inventory Bag [I] for storing/dropping weapon-specific skill scrolls.',
      'Rebuilt the Shop around Gilded Broker Vex NPC interaction and added multi-room Dungeon Gates + Arena Safe-Zone Teamwork attacks.',
    ],
    simpleChanges: [
      'Limited players to 1 weapon at a time and added an Inventory Bag [I] for skill scrolls.',
      'Added Merchant Vex NPC in shop rooms and multi-room dungeon gates.',
    ],
  },
  {
    version: 'beta test 0.0.4',
    title: 'Up to 5-Player Online Co-op Campaign & Dungeon Exploration',
    changes: [
      'Launched 1–5P Online Co-op Campaign with procedural connected floor rooms, Treasure Vaults, Weapon Drops, and post-Eclipse Endless Loop voting.',
    ],
    simpleChanges: [
      'Added 1 to 5 player Online Co-op Dungeon Campaign with treasure rooms and endless loops.',
    ],
  },
  {
    version: 'beta test 0.0.3',
    title: 'Relics, Style Rank, Clean Dodge & Hall of Champions',
    changes: [
      'Added Overdrive/Aegis/Magnet/Nova relics, Style Rank meter (D to SSS), Clean Dodge blade empowerment, and Local Leaderboard tracking.',
    ],
    simpleChanges: [
      'Added power-up relics, Style Rank score meter, dodge bonuses, and Leaderboard.',
    ],
  },
  {
    version: 'beta test 0.0.2',
    title: '4 Hero Classes, Boss Rush, Training Grounds & Remappable Controls',
    changes: [
      'Introduced Blade Ronin, Shadow Phantom, Iron Vanguard, and Volt Arcanist heroes, Boss Rush mode, Training Drills, and Cheat Vault.',
    ],
    simpleChanges: [
      'Added 4 Hero Classes, Boss Rush, Training mode, and custom keybinds.',
    ],
  },
  {
    version: 'beta test 0.0.1',
    title: 'Initial Dungeon Bouncer Foundation',
    changes: [
      'Core arena movement, pickup-blade strike combat, dash i-frames, multi-phase bosses, and co-op revive mechanics.',
    ],
    simpleChanges: [
      'First playable release with dodging, blade attacks, bosses, and teammate revives.',
    ],
  },
];

export const UpdatesModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [simpleTerms, setSimpleTerms] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88dvh] bg-[#07070c] border border-purple-500/60 rounded-lg p-5 sm:p-6 shadow-[0_0_45px_rgba(168,85,247,0.2)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-arcade text-sm sm:text-base text-purple-200 tracking-wide">
                PATCH NOTES &amp; VERSION HISTORY
              </h2>
              <p className="font-mono-num text-[11px] text-stone-400">
                Every update from beta test 0.0.1 through {GAME_VERSION}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setSimpleTerms((s) => !s);
              }}
              className={`px-3 py-1.5 rounded border font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                simpleTerms
                  ? 'bg-emerald-900/70 border-emerald-400 text-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.3)]'
                  : 'bg-purple-950/70 hover:bg-purple-900/70 border-purple-500/70 text-purple-200'
              }`}
              title="Switch between detailed notes and short plain-language summaries"
            >
              {simpleTerms ? 'Simple Terms: ON' : 'Simple Terms'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer shrink-0"
              aria-label="Close Updates"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {VERSION_UPDATES_LOG.map((entry) => {
            const isLatest = entry.tag === 'LATEST';
            const lines = simpleTerms ? entry.simpleChanges : entry.changes;
            return (
              <div
                key={entry.version}
                className={`rounded-md border p-3.5 space-y-2 ${
                  isLatest
                    ? 'bg-purple-950/25 border-purple-500/70'
                    : 'bg-black/70 border-stone-800/90'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      {entry.version}
                    </span>
                    {isLatest && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-600/80 border border-purple-300/60 font-mono-num text-[9px] font-bold text-white">
                        NEW
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-stone-300">
                    {entry.title}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-stone-300 pl-3.5 list-disc marker:text-purple-400">
                  {lines.map((line, i) => (
                    <li key={i} className="leading-relaxed">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-stone-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="px-5 py-2 rounded bg-purple-700 hover:bg-purple-600 border border-purple-400/70 text-white text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

interface SuggestionEntry {
  title: string;
  category: string;
  summary: string;
  ideas: string[];
}

const GENERAL_SUGGESTIONS: SuggestionEntry[] = [
  {
    title: 'Cursed Shrines & Risk-Reward Dungeon Altars',
    category: 'Dungeon Variety',
    summary: 'Optional interactive shrines inside combat rooms that let the party gamble for bigger rewards.',
    ideas: [
      'Greed Altar: Summon 1 extra Elite mob wave for a guaranteed Chest + +60% Gold.',
      'Blood Pact: Lose 25% max HP for this floor in exchange for +35% skill damage and faster cooldowns.',
      'Sanctuary Bell: Restores party flasks once per floor if found down a side hallway.',
    ],
  },
  {
    title: 'Signature Boss Drops & Unique Weapon Charms',
    category: 'Progression & Loot',
    summary: 'Make every major boss drop a signature rare passive charm or weapon upgrade core.',
    ideas: [
      'Mecha Reactor Core: Adds lightning chain sparks to your basic blade strikes.',
      'Void Lens: Leaves a brief shadow decoy after every Dodge Dash.',
      'Oni Warhorn: Increases parry/stun damage against bosses by +30%.',
    ],
  },
  {
    title: 'Cross-Weapon Elemental & Co-op Skill Combos',
    category: 'Teamwork Combat',
    summary: 'Reward squads that time different weapon skills together inside the same window.',
    ideas: [
      'Shatter Combo: Hitting enemies frozen inside Frost Trap with Fire/Cataclysm triggers a bonus AOE burst.',
      'Consecrated Iron: Shield Slamming inside Holy Sanctuary releases a healing shockwave.',
      'Marked Execution: Shadow Mark + Sniper Shot deals crit multiplier damage and refunds 3s cooldown.',
    ],
  },
  {
    title: 'Arena Quick-Ping Wheel & Tactical Floor Callouts',
    category: 'Co-op Quality of Life',
    summary: 'Fast non-voice communication markers visible on the floor for 3 seconds.',
    ideas: [
      'Press [G] or middle-click to drop "Group Up / Safe Zone", "Focus Here", or "Need Heal" floor pings.',
      'Automatically highlight players holding aggro or targeted by a tether mechanic.',
    ],
  },
  {
    title: 'Corrupted Endless Loop Chaos Modifiers',
    category: 'Replayability',
    summary: 'After defeating Eclipse Sovereign, let teams pick 1 floor modifier before starting Loop 2+.',
    ideas: [
      'Hyper Cooldowns (All skill CDs -35%, enemies deal +25% speed).',
      'Double Vaults (Every floor spawns 2 Treasure Vaults + Mimic ambushes).',
      'Glass Cannon Arena (Everyone gains +60% damage dealt and taken).',
    ],
  },
];

const ALBION_EXAMPLE_SUGGESTIONS: SuggestionEntry[] = [
  {
    title: '1. Helmet / Chest Armor / Boot Skill Swapping (Build Crafting)',
    category: 'Albion Online Core Example',
    summary: 'In Albion Online, your build comes from mixing Weapon (Q/W/E) + Helmet (D) + Chest (R) + Boots (F).',
    ideas: [
      'Let Dungeon Bouncer players pick 1 Chest Armor perk (e.g., Cleric Invulnerability Shield, Mercenary Lifesteal, or Plate Aura) and 1 Boot Sprint style (Cooldown Sprint vs. Blink Boots).',
      'Even with the same Sword or Bow, teammates could customize Tank, Bruiser, or Support variations before entering the dungeon.',
    ],
  },
  {
    title: '2. Visible Spell Cast Bars + True Skill Interrupts',
    category: 'Albion Online Combat Depth',
    summary: 'Albion bosses and elites show a visible orange cast bar before big nukes so tanks and assassins can interrupt them.',
    ideas: [
      'Add a bright cast bar under bosses during lethal charge attacks, letting Shield Slam or Kunai Silence cancel the cast and stun the boss for 1.5s.',
      'Creates huge clutch teamwork moments instead of only dodging bullets.',
    ],
  },
  {
    title: '3. Avalonian / Crystal Shrine Group Buffs',
    category: 'Albion Online Group Dungeons',
    summary: 'Group dungeons in Albion spawn rare interactive shrines granting floor-wide buff auras.',
    ideas: [
      'Spawn glowing Shrine pedestals after tough rooms: Cooldown Haste (+25% faster skill recovery), Energy Fountain, or Silver/Gold Magnet Aura.',
    ],
  },
  {
    title: '4. Tiered Enchanted Weapons (.1 / .2 / .3 Glowing Tiers)',
    category: 'Albion Online Loot Thrill',
    summary: 'Finding a weapon in Albion is exciting because chests can roll .1 Green, .2 Blue, or .3 Purple enchanted tiers.',
    ideas: [
      'Add .1 Uncommon, .2 Rare, and .3 Exceptional glows to Weapon Drops from Vaults & Boss Chests, giving bonus attack damage and -10% to -20% skill cooldowns.',
    ],
  },
  {
    title: '5. Destiny Board / Weapon Mastery XP Between Runs',
    category: 'Albion Online Progression',
    summary: 'Albion’s Destiny Board rewards sticking with your favorite weapon line by permanently leveling its Specialization.',
    ideas: [
      'Track local Fame earned per Weapon Class (Sword, Bow, Staff, Shield, Blades) so leveling Sword Mastery unlocks subtle permanent perks or cosmetic aura trails.',
    ],
  },
  {
    title: '6. Corrupted Dungeon Invasion / Survival Contracts',
    category: 'Albion Online High-Stakes Mode',
    summary: 'Optional Crystal Altar at the start of a floor that raises enemy difficulty in exchange for guaranteed top-tier loot.',
    ideas: [
      'Activate the "Infamy Shrine" on Floor 1 to spawn roaming Mini-Boss hunters and unlock bonus Score Rank (SSS+) rewards.',
    ],
  },
];

const SUGGESTIONS_UNLOCK_STORAGE_KEY = 'dungeon_bouncer_suggestions_unlocked_v1';

export const SuggestionsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SUGGESTIONS_UNLOCK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [albionMode, setAlbionMode] = useState(false);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    if (passwordInput.trim() === 'blink123') {
      soundEngine.playBoonSelect();
      setUnlocked(true);
      setPwError(null);
      try {
        sessionStorage.setItem(SUGGESTIONS_UNLOCK_STORAGE_KEY, '1');
      } catch {
        // ignore
      }
    } else {
      soundEngine.playUiClick();
      setPwError('Incorrect password. Access denied.');
    }
  };

  if (!unlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlockSubmit}
          className="w-full max-w-md bg-[#08070e] border border-amber-500/60 rounded-lg p-6 space-y-4 shadow-[0_0_45px_rgba(245,158,11,0.2)]"
        >
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="font-arcade text-xs sm:text-sm text-amber-200 tracking-wide">
                  SUGGESTIONS VAULT
                </h2>
                <p className="font-mono-num text-[11px] text-stone-400">
                  Password required to view developer ideas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer"
              aria-label="Close Suggestions"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <label className="block font-mono-num text-xs text-stone-300 font-semibold">
              Access Password
            </label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => {
                setPasswordInput(e.target.value);
                if (pwError) setPwError(null);
              }}
              placeholder="Enter password..."
              autoFocus
              className="w-full px-3.5 py-2.5 rounded bg-black border border-stone-700 focus:border-amber-400 outline-none font-mono-num text-sm text-white"
            />
            {pwError && (
              <p className="font-mono-num text-xs text-rose-400 font-semibold">{pwError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="px-4 py-2 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded bg-amber-600 hover:bg-amber-500 border border-amber-400/80 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Unlock Suggestions</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  const activeList = albionMode ? ALBION_EXAMPLE_SUGGESTIONS : GENERAL_SUGGESTIONS;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88dvh] bg-[#08070d] border border-amber-500/60 rounded-lg p-5 sm:p-6 shadow-[0_0_45px_rgba(245,158,11,0.2)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Lightbulb className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-arcade text-sm sm:text-base text-amber-200 tracking-wide">
                {albionMode ? 'ALBION ONLINE EXAMPLE IDEAS' : 'GAMEPLAY SUGGESTIONS'}
              </h2>
              <p className="font-mono-num text-[11px] text-stone-400">
                {albionMode
                  ? 'Systems inspired by Albion Online to deepen Dungeon Bouncer'
                  : 'Curated ideas to make Dungeon Bouncer combat, loot, and co-op more fun'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setAlbionMode((m) => !m);
              }}
              className={`px-3 py-1.5 rounded border font-mono-num text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                albionMode
                  ? 'bg-amber-600 border-amber-300 text-white shadow-[0_0_14px_rgba(245,158,11,0.45)]'
                  : 'bg-amber-950/70 hover:bg-amber-900/70 border-amber-500/70 text-amber-200'
              }`}
              title="Switch between general Dungeon Bouncer ideas and Albion Online examples"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{albionMode ? 'Albion Online: ON' : 'Albion Online Example'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 cursor-pointer shrink-0"
              aria-label="Close Suggestions"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {activeList.map((item) => (
            <div
              key={item.title}
              className={`rounded-md border p-3.5 space-y-2 ${
                albionMode
                  ? 'bg-amber-950/20 border-amber-500/55'
                  : 'bg-black/70 border-stone-800/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-extrabold text-amber-300">
                  {item.title}
                </span>
                <span className="font-mono-num text-[10px] font-semibold text-stone-400">
                  {item.category}
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">{item.summary}</p>
              <ul className="space-y-1 text-xs text-stone-300 pl-3.5 list-disc marker:text-amber-400">
                {item.ideas.map((line, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <span className="font-mono-num text-[10px] text-stone-500">
            Click &quot;Albion Online Example&quot; above to compare systems
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="px-5 py-2 rounded bg-amber-600 hover:bg-amber-500 border border-amber-400/70 text-white text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

interface CreditEntry {
  name: string;
  accent?: string;
}

const SPECIAL_CREDITS: CreditEntry[] = [
  { name: 'Creator', accent: 'text-amber-300' },
  { name: 'TeachMeNot', accent: 'text-sky-300' },
  { name: 'Jawnnn', accent: 'text-emerald-300' },
  { name: 'Kuro', accent: 'text-fuchsia-300' },
  { name: 'Floresence', accent: 'text-amber-200' },
  { name: 'Ed', accent: 'text-rose-300' },
];

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);
  const [paused, setPaused] = useState(false);
  const [fast, setFast] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion) return;
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const resetToBottom = () => {
      offsetRef.current = viewport.clientHeight + 24;
      content.style.transform = `translate3d(0, ${offsetRef.current}px, 0)`;
    };
    resetToBottom();
  }, [prefersReducedMotion, replaySeed]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = fast ? 92 : 46;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      if (!paused) {
        offsetRef.current -= speedPxPerSec * dt;
        const totalH = content.scrollHeight || 680;
        if (offsetRef.current < -totalH - 36) {
          offsetRef.current = viewport.clientHeight + 24;
        }
        content.style.transform = `translate3d(0, ${offsetRef.current}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, fast, prefersReducedMotion, replaySeed]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#05060b] border border-amber-500/40 rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0a0c14] border-b border-slate-800/90">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-amber-400" />
            <h2 className="font-arcade text-xs sm:text-sm text-amber-200 tracking-wider">CREDITS</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {!prefersReducedMotion && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPaused((v) => !v);
                  }}
                  className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span>{paused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setFast((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    fast
                      ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {fast ? '2x Speed' : '1x Speed'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPaused(false);
                    setReplaySeed((n) => n + 1);
                  }}
                  className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              aria-label="Close Credits"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cinema Roll Viewport */}
        <div
          ref={viewportRef}
          className={`relative h-[62dvh] max-h-[500px] bg-gradient-to-b from-[#030408] via-[#070912] to-[#030408] select-none ${
            prefersReducedMotion ? 'overflow-y-auto py-8 px-6' : 'overflow-hidden px-6'
          }`}
        >
          {/* Top & Bottom Cinema Fade Vignettes */}
          {!prefersReducedMotion && (
            <>
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-14 bg-gradient-to-b from-[#030408] to-transparent z-10" />
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-[#030408] to-transparent z-10" />
            </>
          )}

          <div
            ref={contentRef}
            className="text-center space-y-10 will-change-transform pb-10"
          >
            <div className="space-y-2 pt-2">
              <div className="font-arcade text-xl sm:text-2xl text-white tracking-wider">
                DUNGEON BOUNCER
              </div>
              <div className="font-mono-num text-[11px] text-slate-400 uppercase tracking-widest">
                {GAME_VERSION}
              </div>
            </div>

            <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-500/60 to-transparent mx-auto" />

            <div className="space-y-5 py-2">
              <div className="font-mono-num text-[11px] tracking-[0.28em] text-cyan-300/90 uppercase">
                Special Thanks To...
              </div>
              <div className="space-y-5">
                {SPECIAL_CREDITS.map((person) => (
                  <div
                    key={person.name}
                    className={`text-xl sm:text-2xl font-extrabold tracking-wide ${person.accent || 'text-white'}`}
                  >
                    {person.name}
                  </div>
                ))}
              </div>
            </div>

            <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent mx-auto" />

            <div className="space-y-2 pt-4 pb-6">
              <div className="text-sm font-bold text-slate-200 tracking-wide">
                Thank You For Playing &amp; Defending The Realm!
              </div>
              <div className="font-mono-num text-[11px] text-slate-500">
                See you in the deepest floors of the dungeon.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};



