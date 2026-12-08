import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Trophy, Users, User, Flame, Shield, ArrowLeft, BookOpen, Skull, Maximize2, Minimize2, Volume2, VolumeX, Globe, Copy, Check, Link2, RefreshCw, Wifi, WifiOff, CheckCircle2, Clock, Compass, PackageOpen, Sliders, RotateCcw, Trash2, Sparkles, UserX, Lightbulb, Eye, EyeOff, Smartphone, Film, LogIn, LogOut, Cloud, KeyRound, ChevronDown, MoreHorizontal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import {
  COLOR_OPTIONS,
  ColorOption,
  CosmeticId,
  DIFFICULTY_SETTINGS,
  DifficultyKey,
  GAME_VERSION,
  GameMode,
  HERO_CLASSES,
  HeroClassId,
  LeaderboardEntry,
  LobbyPlayerInfo,
  PlayerId,
  SkillEffectId,
  WeaponClassId,
  WeaponId,
  WEAPONS_CATALOG,
} from '../game/types';
import { OnlineCampaignCheckpoint } from '../game/engine';
import { renderLobbyHeroPreview } from '../game/renderer';
import { formatDuration } from './PixelHeart';
import { soundEngine } from '../game/soundEngine';
import {
  CoopMode,
  getInviteLink,
  OnlineConnectionStatus,
  sanitizeRoomCode,
} from '../game/onlineSync';
import { PublicRoomInfo } from '../game/roomDirectory';
import {
  COSMETICS_CATALOG,
  getCosmeticDef,
  getSkillEffectDef,
  SKILL_EFFECTS_CATALOG,
  SoulsProfile,
} from '../game/cosmetics';

const LobbyHeroCanvas: React.FC<{
  heroClass: HeroClassId;
  weaponId: WeaponId;
  colorHex: string;
  cosmeticId: CosmeticId | null;
  skillEffectId: SkillEffectId | null;
  ready?: boolean;
  width?: number;
  height?: number;
  className?: string;
}> = React.memo(({ heroClass, weaponId, colorHex, cosmeticId, skillEffectId, ready = false, width = 136, height = 116, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const optsRef = useRef({ heroClass, weaponId, colorHex, cosmeticId, skillEffectId, ready });
  optsRef.current = { heroClass, weaponId, colorHex, cosmeticId, skillEffectId, ready };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let rafId = 0;
    let lastDraw = 0;
    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (now - lastDraw < 32) return;
      lastDraw = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderLobbyHeroPreview(ctx, width, height, {
        ...optsRef.current,
        now,
      });
    };
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className={`rounded-md border border-slate-800/80 bg-[#070a12] block shrink-0 ${className}`}
    />
  );
});

interface TitleMenuProps {
  difficulty: DifficultyKey;
  onSelectDifficulty: (d: DifficultyKey) => void;
  mode: GameMode;
  onSelectMode: (m: GameMode) => void;
  onContinue: () => void;
  onOpenTutorial: () => void;
  onOpenCheats: () => void;
  onOpenSettings?: () => void;
  onOpenUpdates?: () => void;
  onOpenSuggestions?: () => void;
  onOpenCredits?: () => void;
  onOpenSoulShop?: () => void;
  onOpenAdmin?: () => void;
  soulsProfile?: SoulsProfile;
  onBackToSplash?: () => void;
  anyCheatActive: boolean;
  isMuted: boolean;
  menuAudioBlocked: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  mobileMode?: boolean;
  onToggleMobileMode?: () => void;
  rejoinRoomHint?: { code: string; mode: GameMode; difficulty: DifficultyKey } | null;
  onRejoinRoomHint?: () => void;
  onDismissRejoinRoomHint?: () => void;
  accountUser?: { uid: string; displayName: string } | null;
  accountSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  accountError?: string | null;
  cloudStats?: { bestScore: number; highestFloor: number; totalRuns: number } | null;
  onOpenAccountModal?: () => void;
  onSignOutAccount?: () => void;
  hasWifi?: boolean;
  leaderboard: LeaderboardEntry[];
  publicRooms?: PublicRoomInfo[];
  onJoinListedRoom?: (room: PublicRoomInfo) => void;
  onRefreshRooms?: () => void;
}

const MODE_BADGE_META: Record<GameMode, { label: string; colorClass: string }> = {
  campaign: {
    label: 'Campaign',
    colorClass: 'border-amber-500/45 bg-amber-950/45 text-amber-200',
  },
  boss_rush: {
    label: 'Boss Rush',
    colorClass: 'border-rose-500/45 bg-rose-950/45 text-rose-200',
  },
  teamwork_practice: {
    label: 'Practice',
    colorClass: 'border-sky-500/45 bg-sky-950/45 text-sky-200',
  },
  pvp: {
    label: 'PvP Race',
    colorClass: 'border-fuchsia-500/45 bg-fuchsia-950/45 text-fuchsia-200',
  },
  tutorial: {
    label: 'Tutorial',
    colorClass: 'border-slate-500/45 bg-slate-900 text-slate-300',
  },
};

const CrossModeLobbyList: React.FC<{
  rooms: PublicRoomInfo[];
  hasWifi: boolean;
  isConnecting?: boolean;
  compact?: boolean;
  onRefresh?: () => void;
  onJoinRoom?: (room: PublicRoomInfo) => void;
}> = ({ rooms, hasWifi, isConnecting = false, compact = false, onRefresh, onJoinRoom }) => {
  const [modeFilter, setModeFilter] = useState<'all' | 'campaign' | 'boss_rush' | 'teamwork_practice' | 'pvp'>('all');

  const filteredRooms = useMemo(() => {
    if (modeFilter === 'all') return rooms;
    return rooms.filter((r) => r.mode === modeFilter);
  }, [rooms, modeFilter]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-mono-num text-[11px] font-bold text-cyan-200 tracking-wider uppercase">
            Live Online Lobbies · All Modes ({rooms.length})
          </span>
        </div>
        {onRefresh && (
          <button
            type="button"
            disabled={!hasWifi}
            onClick={() => {
              soundEngine.playUiClick();
              onRefresh();
            }}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono-num text-[10px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Mode Filter Tabs */}
      <div className="grid grid-cols-5 gap-1 p-0.5 bg-black/60 border border-slate-800 rounded">
        {(
          [
            { id: 'all', label: `All (${rooms.length})` },
            { id: 'campaign', label: 'Campaign' },
            { id: 'boss_rush', label: 'Boss Rush' },
            { id: 'teamwork_practice', label: 'Practice' },
            { id: 'pvp', label: 'PvP' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setModeFilter(tab.id);
            }}
            className={`py-1 px-1 rounded text-[10px] font-mono-num font-semibold cursor-pointer transition-colors truncate ${
              modeFilter === tab.id
                ? 'bg-cyan-600/80 text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!hasWifi ? (
        <div className="rounded border border-dashed border-amber-700/50 bg-amber-950/20 px-3 py-2.5 text-center font-mono-num text-[11px] text-amber-300">
          Connect to Wi-Fi / internet to view and join live Online Lobbies.
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 bg-slate-950/50 px-3 py-3 text-center font-mono-num text-[11px] text-slate-500">
          {rooms.length === 0
            ? 'No active public lobbies right now. Host a room in Campaign, Boss Rush, or Practice to appear here.'
            : 'No open lobbies in this mode filter right now.'}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-2 max-h-[220px] overflow-y-auto pr-0.5`}
        >
          {filteredRooms.map((rm) => {
            const isFull = rm.playersCount >= rm.maxPlayers;
            const diffCfg = DIFFICULTY_SETTINGS[rm.difficulty];
            const diffLabel = diffCfg?.label || rm.difficulty;
            const modeMeta = MODE_BADGE_META[rm.mode] || MODE_BADGE_META.campaign;
            return (
              <div
                key={rm.code}
                className="rounded border border-slate-800 bg-slate-950/80 hover:border-cyan-500/60 px-3 py-2 flex items-center justify-between gap-2.5 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono-num text-xs font-extrabold text-white truncate">
                      Hosted by {rm.hostName || 'Host'}
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-cyan-300 tracking-wider shrink-0">
                      #{rm.code}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded border font-semibold ${modeMeta.colorClass}`}>
                      {modeMeta.label}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded border border-slate-700 bg-black/50 font-semibold"
                      style={{ color: diffCfg?.color || '#e2e8f0' }}
                    >
                      {diffLabel}
                    </span>
                    <span className="text-slate-300 tabular-nums">
                      {rm.playersCount}/{rm.maxPlayers}P
                    </span>
                    <span className={rm.inGame ? 'text-amber-300' : 'text-emerald-300'}>
                      · {rm.inGame ? 'In Dungeon' : 'Open Lobby'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isFull || isConnecting || !hasWifi}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onJoinRoom?.(rm);
                  }}
                  className={`px-3 py-1.5 rounded border font-mono-num text-[11px] font-bold shrink-0 transition-colors ${
                    isFull || !hasWifi
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-cyan-600 hover:bg-cyan-500 border-cyan-400/80 text-white cursor-pointer'
                  }`}
                >
                  {isFull ? 'FULL' : 'Join'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TitleMenu: React.FC<TitleMenuProps> = ({
  difficulty,
  onSelectDifficulty,
  mode,
  onSelectMode,
  onContinue,
  onOpenTutorial,
  onOpenCheats,
  onOpenSettings,
  onOpenUpdates,
  onOpenSuggestions,
  onOpenCredits,
  onOpenSoulShop,
  onOpenAdmin,
  soulsProfile,
  onBackToSplash,
  anyCheatActive,
  isMuted,
  menuAudioBlocked,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  mobileMode = false,
  onToggleMobileMode,
  rejoinRoomHint,
  onRejoinRoomHint,
  onDismissRejoinRoomHint,
  accountUser,
  accountSyncStatus = 'idle',
  accountError,
  cloudStats,
  onOpenAccountModal,
  onSignOutAccount,
  hasWifi = true,
  leaderboard,
  publicRooms = [],
  onJoinListedRoom,
  onRefreshRooms,
}) => {
  const embers = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        top: `${(i * 53) % 100}%`,
        size: i % 4 === 0 ? 3 : 2,
        dur: `${1.8 + (i % 5) * 0.6}s`,
        del: `${(i % 7) * 0.4}s`,
        crimson: i % 3 === 0,
      })),
    []
  );

  const [rightTab, setRightTab] = useState<'lobbies' | 'armory' | 'ranks'>('lobbies');
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  const diffs: DifficultyKey[] = ['easy', 'medium', 'hard', 'cataclysm'];

  return (
    <div className="relative h-dvh w-full bg-[#07080d] flex flex-col items-center p-3 sm:p-6 overflow-y-auto overflow-x-hidden">
      {/* Subtle atmospheric embers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {embers.map((s) => (
          <div
            key={s.id}
            className={`absolute ${s.crimson ? 'bg-red-500/35' : 'bg-slate-400/30'}`}
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              animation: `starTwinkle ${s.dur} ${s.del} infinite`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-5xl my-auto flex flex-col gap-4 sm:gap-5">
        {/* Organized Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {onBackToSplash && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onBackToSplash();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Return to Title Screen"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Title</span>
              </button>
            )}
            <h1 className="font-souls text-lg sm:text-2xl font-bold text-stone-100 tracking-widest truncate">
              DUNGEON BOUNCER
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Account & Souls Quick-Access */}
            {onOpenSoulShop && soulsProfile && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenSoulShop();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/40 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Open Soul Armory & Crates"
              >
                <PackageOpen className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-mono-num tabular-nums">{soulsProfile.souls.toLocaleString()} S</span>
              </button>
            )}

            {(onOpenAccountModal || accountUser) && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  if (!accountUser && onOpenAccountModal && hasWifi) {
                    onOpenAccountModal();
                  } else {
                    setRightTab('armory');
                  }
                }}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  accountUser
                    ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/20'
                    : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                }`}
                title={accountUser ? `Signed in as ${accountUser.displayName}` : 'Sign in or Register Account'}
              >
                {accountUser ? <Cloud className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                <span className="max-w-[90px] truncate hidden sm:inline">
                  {accountUser ? accountUser.displayName : 'Log In'}
                </span>
              </button>
            )}

            <PWAInstallButton compact />

            {onToggleMobileMode && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onToggleMobileMode();
                }}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  mobileMode
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                }`}
                title="Toggle Mobile Touch Controls"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{mobileMode ? 'Mobile ON' : 'Mobile'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (menuAudioBlocked && !isMuted) {
                  soundEngine.unlock();
                  soundEngine.playMenuMusic();
                } else {
                  soundEngine.unlock();
                  onToggleMute();
                }
                soundEngine.playUiClick();
              }}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isMuted
                  ? 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                  : menuAudioBlocked
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-200 hover:border-white/25'
              }`}
              aria-label={
                isMuted ? 'Unmute Menu Music' : menuAudioBlocked ? 'Tap to Play Menu Music' : 'Mute Menu Music'
              }
              title={isMuted ? 'Unmute Music' : menuAudioBlocked ? 'Tap to Play Music' : 'Mute Music'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenSettings();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Settings & Controls"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Settings</span>
              </button>
            )}

            {onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenAdmin();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Admin Developer Console (Password Protected)"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                <span>Admin</span>
              </button>
            )}

            {/* Clean More / Utilities Dropdown */}
            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  setMoreOpen((o) => !o);
                }}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  anyCheatActive
                    ? 'bg-red-500/15 border-red-400/50 text-red-200'
                    : moreOpen
                    ? 'bg-white/12 border-white/30 text-white'
                    : 'bg-white/[0.04] border-white/10 text-slate-200 hover:border-white/25'
                }`}
                title="Updates, Credits, Suggestions, Cheats & Admin"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
                <span>More</span>
                <ChevronDown className="w-3 h-3 opacity-75" />
              </button>

              {moreOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0e111b] border border-white/15 shadow-2xl p-1.5 z-40 flex flex-col gap-1">
                  {onOpenUpdates && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setMoreOpen(false);
                        onOpenUpdates();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-left text-xs font-medium text-slate-200 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span>Updates &amp; Patch Notes</span>
                    </button>
                  )}
                  {onOpenSuggestions && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setMoreOpen(false);
                        onOpenSuggestions();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-left text-xs font-medium text-slate-200 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>Suggestions &amp; Feedback</span>
                    </button>
                  )}
                  {onOpenCredits && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setMoreOpen(false);
                        onOpenCredits();
                      }}
                      className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-left text-xs font-medium text-slate-200 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>Credits</span>
                    </button>
                  )}
                  <div className="my-0.5 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setMoreOpen(false);
                      onOpenCheats();
                    }}
                    className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-left text-xs font-medium text-slate-200 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      <span>Solo Cheats</span>
                    </span>
                    {anyCheatActive && (
                      <span className="font-mono-num text-[10px] font-bold text-red-300">ON</span>
                    )}
                  </button>
                  {onOpenAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setMoreOpen(false);
                        onOpenAdmin();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-left text-xs font-semibold text-amber-200 flex items-center gap-2.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Admin Console</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onToggleFullscreen();
              }}
              className="min-h-[38px] px-2 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {rejoinRoomHint && onRejoinRoomHint && (
          <div className="bg-cyan-950/30 border border-cyan-500/60 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-num text-xs font-bold text-cyan-200">
                Active Match Detected · Room {rejoinRoomHint.code}
              </div>
              <div className="text-[11px] text-slate-300">
                Disconnected or refreshed? Rejoin to reclaim your previous character, weapon, and loot.
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onRejoinRoomHint();
                }}
                className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Rejoin Room {rejoinRoomHint.code}
              </button>
              {onDismissRejoinRoomHint && (
                <button
                  type="button"
                  onClick={onDismissRejoinRoomHint}
                  className="px-2.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-slate-300 cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Clean 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Primary Play Setup (Mode, Difficulty, Play + Tutorial CTAs) */}
          <div className="lg:col-span-7 bg-[#0d0f17] border border-white/10 rounded-xl p-5 flex flex-col gap-5">
            {/* Mode */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                  1 · Choose Mode
                </span>
                <span className="text-xs text-slate-400 truncate">
                  {mode === 'campaign'
                    ? 'Dungeon · 4 Bosses (1–5P)'
                    : mode === 'pvp'
                    ? 'Separate Dungeons · 3m Point Race (1–5P)'
                    : mode === 'teamwork_practice'
                    ? 'Boss Drills & AI Dummies'
                    : 'All 4 Skills · 4 Bosses'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-black/50 border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectMode('campaign');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'campaign'
                      ? 'bg-white/12 text-white border border-white/15'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span>Campaign</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectMode('boss_rush');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'boss_rush'
                      ? 'bg-white/12 text-white border border-white/15'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>Boss Rush</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectMode('teamwork_practice');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'teamwork_practice'
                      ? 'bg-white/12 text-white border border-white/15'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Practice</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    onSelectMode('pvp');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'pvp'
                      ? 'bg-fuchsia-500/20 text-fuchsia-100 border border-fuchsia-400/50'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0 text-fuchsia-300" />
                  <span>PvP Race</span>
                </button>
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase block">
                2 · Difficulty
              </span>
              <div className="flex flex-col gap-2">
                {diffs.map((dKey) => {
                  const cfg = DIFFICULTY_SETTINGS[dKey];
                  const active = difficulty === dKey;
                  return (
                    <button
                      key={dKey}
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        soundEngine.playUiClick();
                        onSelectDifficulty(dKey);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-white/[0.08] border-white/40'
                          : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-arcade text-xs" style={{ color: cfg.color }}>
                            {cfg.label}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-400 tabular-nums">
                            {cfg.baseMaxHp} HP · {cfg.damageMultiplier}x DMG
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate">{cfg.summary}</p>
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-300 tabular-nums shrink-0">
                        {cfg.scoreMultiplier}x Score
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Play + Prominent Beginner Tutorial CTA */}
            <div className="mt-auto pt-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onContinue();
                }}
                className="sm:col-span-7 py-3.5 px-5 rounded-lg bg-stone-100 hover:bg-amber-200 text-stone-950 font-arcade text-xs tracking-widest transition-colors cursor-pointer text-center"
              >
                PLAY · SELECT HERO
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenTutorial();
                }}
                className="sm:col-span-5 py-3.5 px-4 rounded-lg bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/45 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                <span>How to Play</span>
              </button>
            </div>
          </div>

          {/* Right: Clean Tabbed Hub (Online Lobbies | Account & Armory | Hall of Champions) */}
          <div className="lg:col-span-5 bg-[#0d0f17] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4">
            {/* Segmented Tab Bar */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-black/55 border border-white/10 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setRightTab('lobbies');
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors truncate ${
                  rightTab === 'lobbies'
                    ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Lobbies ({publicRooms.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setRightTab('armory');
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors truncate ${
                  rightTab === 'armory'
                    ? 'bg-amber-500/20 text-amber-100 border border-amber-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <PackageOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Armory</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setRightTab('ranks');
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors truncate ${
                  rightTab === 'ranks'
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Ranks</span>
              </button>
            </div>

            {rightTab === 'lobbies' && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <CrossModeLobbyList
                  rooms={publicRooms}
                  hasWifi={hasWifi}
                  compact
                  onRefresh={onRefreshRooms}
                  onJoinRoom={onJoinListedRoom}
                />
                <div className="rounded-lg border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-slate-400 leading-relaxed">
                  Click <strong className="text-slate-200">Play · Select Hero</strong> to host your own Solo, Local Co-op, or Online room in any mode.
                </div>
              </div>
            )}

            {rightTab === 'armory' && (
              <div className="flex-1 flex flex-col gap-3.5">
                {(onOpenAccountModal || onSignOutAccount) && (
                  <div className="bg-black/45 border border-white/10 rounded-xl p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            accountUser ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/[0.06] text-slate-300'
                          }`}
                        >
                          {accountUser ? <Cloud className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-souls text-sm font-semibold text-stone-100 tracking-wide truncate">
                              {accountUser ? accountUser.displayName : 'Player Account'}
                            </span>
                            {accountUser && (
                              <span
                                className={`text-[10px] font-mono-num shrink-0 ${
                                  accountSyncStatus === 'syncing'
                                    ? 'text-amber-300'
                                    : accountSyncStatus === 'error'
                                    ? 'text-rose-400'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {accountSyncStatus === 'syncing'
                                  ? 'Syncing...'
                                  : accountSyncStatus === 'error'
                                  ? 'Sync Issue'
                                  : 'Saved'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {accountUser && cloudStats
                              ? `Best ${cloudStats.bestScore.toLocaleString()} · Floor ${cloudStats.highestFloor} · ${cloudStats.totalRuns} Runs`
                              : accountUser
                              ? hasWifi
                                ? 'Progress synced to cloud'
                                : 'Offline · local saves active'
                              : hasWifi
                              ? 'Create account or log in to save progress'
                              : 'Wi-Fi needed to log in · local saves work offline'}
                          </div>
                        </div>
                      </div>
                      {accountUser ? (
                        onSignOutAccount && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.unlock();
                              soundEngine.playUiClick();
                              onSignOutAccount();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Log Out</span>
                          </button>
                        )
                      ) : (
                        onOpenAccountModal && (
                          <button
                            type="button"
                            disabled={!hasWifi || accountSyncStatus === 'syncing'}
                            onClick={() => {
                              soundEngine.unlock();
                              soundEngine.playUiClick();
                              onOpenAccountModal();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed text-stone-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          >
                            {!hasWifi ? <WifiOff className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                            <span>
                              {!hasWifi
                                ? 'Offline'
                                : accountSyncStatus === 'syncing'
                                ? 'Syncing...'
                                : 'Log In'}
                            </span>
                          </button>
                        )
                      )}
                    </div>
                    {accountError && (
                      <p className="text-[11px] text-rose-400 leading-snug">{accountError}</p>
                    )}
                  </div>
                )}

                {onOpenSoulShop && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onOpenSoulShop();
                    }}
                    className="w-full text-left bg-black/45 hover:bg-white/[0.06] border border-amber-500/30 hover:border-amber-400/60 rounded-xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-lg bg-sky-500/15 text-sky-300 shrink-0">
                        <PackageOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-souls text-sm font-semibold text-stone-100 tracking-wide">
                          Soul Armory &amp; Crates
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {soulsProfile
                            ? `${soulsProfile.unlockedCosmetics.length}/${COSMETICS_CATALOG.length} Cosmetics · ${soulsProfile.unlockedSkillEffects.length}/${SKILL_EFFECTS_CATALOG.length} Skill VFX`
                            : 'Unlock cosmetics & skill effects'}
                        </div>
                      </div>
                    </div>
                    {soulsProfile && (
                      <span className="font-mono-num text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                        {soulsProfile.souls.toLocaleString()} S
                      </span>
                    )}
                  </button>
                )}

                <div className="mt-auto rounded-xl border border-white/10 bg-black/40 p-3.5 space-y-1.5 text-xs text-slate-400 leading-relaxed">
                  <div className="font-semibold text-slate-200">How Souls &amp; Loot Work</div>
                  <p>
                    Open dungeon Chests with <strong className="text-amber-300">[E]</strong> to collect Coins &amp; Loot into your Bag <strong className="text-amber-300">[I]</strong>. Survive to Win or Extract to convert Loot into <strong className="text-cyan-300">Souls</strong>!
                  </p>
                </div>
              </div>
            )}

            {rightTab === 'ranks' && (
              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      Hall of Champions
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-500">Best Runs</span>
                </div>
                {leaderboard.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500 text-center py-8">
                    No completed runs yet. Finish a Campaign or Boss Rush to set your record!
                  </div>
                ) : (
                  <div className="space-y-1.5 overflow-y-auto max-h-[300px] pr-0.5">
                    {leaderboard.slice(0, 8).map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-black/45 border border-white/[0.06]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-num text-slate-500 w-5">#{idx + 1}</span>
                          <span
                            className={`font-arcade text-[10px] w-4 text-center ${
                              entry.rank === 'S'
                                ? 'text-amber-400'
                                : entry.rank === 'A'
                                ? 'text-red-400'
                                : 'text-slate-300'
                            }`}
                          >
                            {entry.rank}
                          </span>
                          <span className="text-slate-300 truncate">
                            {DIFFICULTY_SETTINGS[entry.difficulty]?.label ?? entry.difficulty} · {entry.numPlayers}P
                          </span>
                          {entry.cheated && (
                            <span className="font-mono-num text-[9px] text-red-400 font-bold">
                              SHAME
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono-num tabular-nums shrink-0">
                          <span className="text-slate-500">{formatDuration(entry.elapsedSeconds)}</span>
                          <span className="text-white font-semibold">{entry.score.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quiet Footer */}
        <footer className="flex items-center justify-between gap-3 pt-2 border-t border-white/10 font-mono-num text-[11px] text-slate-500">
          <span>Made by Sprokoz</span>
          <span className="text-slate-400 tracking-wider uppercase">{GAME_VERSION}</span>
        </footer>
      </div>
    </div>
  );
};

function pingBadgeClass(ms: number | null): string {
  if (ms === null) return 'text-slate-400 border-slate-700 bg-slate-900/70';
  if (ms <= 70) return 'text-emerald-300 border-emerald-600/60 bg-emerald-950/50';
  if (ms <= 140) return 'text-amber-300 border-amber-600/60 bg-amber-950/50';
  return 'text-rose-300 border-rose-600/60 bg-rose-950/50';
}

function formatPingLabel(ms: number | null, isHostSlot = false): string {
  if (isHostSlot && (ms === null || ms <= 1)) return 'HOST · 0 ms';
  if (ms === null) return '-- ms';
  return `${ms} ms`;
}

interface HeroSetupProps {
  coopMode: CoopMode;
  onSelectCoopMode: (m: CoopMode) => void;
  onlineRole: 'host' | 'guest';
  onSelectOnlineRole: (r: 'host' | 'guest') => void;
  roomCode: string;
  joinInput: string;
  onChangeJoinInput: (val: string) => void;
  onlineStatus: OnlineConnectionStatus;
  onlineError: string | null;
  lobbyRoster: LobbyPlayerInfo[];
  localPlayerId: PlayerId;
  localReady: boolean;
  onToggleReady: () => void;
  pingByPlayer: Record<number, number | null>;
  onHostCreateRoom: () => void;
  onGuestJoinRoom: () => void;
  onJoinListedRoom?: (room: PublicRoomInfo) => void;
  publicRooms?: PublicRoomInfo[];
  onRefreshRooms?: () => void;
  isPublicRoom?: boolean;
  onTogglePublicRoom?: () => void;
  onDisconnectOnline: () => void;
  onKickPlayer?: (playerId: PlayerId) => void;
  difficulty: DifficultyKey;
  mode: GameMode;
  playerColors: Record<number, ColorOption>;
  onSelectColor: (playerNum: PlayerId, col: ColorOption) => void;
  playerClasses: Record<number, HeroClassId>;
  onSelectClass: (playerNum: PlayerId, cls: HeroClassId) => void;
  playerWeapons: Record<number, WeaponClassId>;
  onSelectWeapon: (playerNum: PlayerId, weapon: WeaponClassId) => void;
  playerCosmetics?: Record<number, CosmeticId | null>;
  playerSkillEffects?: Record<number, SkillEffectId | null>;
  localPlayerName: string;
  onChangeLocalPlayerName: (val: string) => void;
  p2LocalName?: string;
  onChangeP2LocalName?: (val: string) => void;
  isMuted: boolean;
  menuAudioBlocked: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  optimizeConnection?: boolean;
  onToggleOptimizeConnection?: () => void;
  soulsProfile?: SoulsProfile;
  onOpenSoulShop?: () => void;
  savedCheckpoint?: OnlineCampaignCheckpoint | null;
  onResumeCheckpoint?: () => void;
  onDiscardCheckpoint?: () => void;
  rejoinRoomHint?: { code: string; mode: GameMode; difficulty: DifficultyKey } | null;
  onRejoinRoomHint?: () => void;
  hasWifi?: boolean;
  anyCheatActive?: boolean;
  onDisableCheats?: () => void;
  onBack: () => void;
  onStart: () => void;
}

export const HeroSetup: React.FC<HeroSetupProps> = ({
  coopMode,
  onSelectCoopMode,
  onlineRole,
  onSelectOnlineRole,
  roomCode,
  joinInput,
  onChangeJoinInput,
  onlineStatus,
  onlineError,
  lobbyRoster,
  localPlayerId,
  localReady,
  onToggleReady,
  pingByPlayer,
  onHostCreateRoom,
  onGuestJoinRoom,
  onJoinListedRoom,
  publicRooms = [],
  onRefreshRooms,
  isPublicRoom = true,
  onTogglePublicRoom,
  onDisconnectOnline,
  onKickPlayer,
  difficulty,
  mode,
  playerColors,
  onSelectColor,
  playerClasses,
  onSelectClass,
  playerWeapons,
  onSelectWeapon,
  playerCosmetics,
  playerSkillEffects,
  localPlayerName,
  onChangeLocalPlayerName,
  p2LocalName = 'Partner',
  onChangeP2LocalName,
  isMuted,
  menuAudioBlocked,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  optimizeConnection = false,
  onToggleOptimizeConnection,
  soulsProfile,
  onOpenSoulShop,
  savedCheckpoint,
  onResumeCheckpoint,
  onDiscardCheckpoint,
  rejoinRoomHint,
  onRejoinRoomHint,
  hasWifi = true,
  anyCheatActive = false,
  onDisableCheats,
  onBack,
  onStart,
}) => {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const numPlayers: 1 | 2 = coopMode === 'solo' ? 1 : 2;
  const isOnline = coopMode === 'online';
  const isCampaignMode = mode === 'campaign';
  const isPvpMode = mode === 'pvp';
  const isOnlineCampaign = isOnline && isCampaignMode;
  const isPracticeMode = mode === 'teamwork_practice';
  const isBossRushMode = mode === 'boss_rush';
  const isMultiOnline =
    isOnline && (isCampaignMode || isPracticeMode || isBossRushMode || isPvpMode);
  const usesWeaponLoadout = isCampaignMode || isPracticeMode || isPvpMode;
  const isOnlineConnected = onlineStatus === 'connected';
  const maxOnlineSlots = isMultiOnline ? 5 : 2;

  const connectedRoster = lobbyRoster.filter((r) => r.connected);
  const connectedCount = connectedRoster.length;
  const allConnectedReady = connectedCount > 0 && connectedRoster.every((r) => r.ready);
  const notReadyPlayers = connectedRoster.filter((r) => !r.ready);

  const canHostDeploy = !isOnline
    ? true
    : !hasWifi
    ? false
    : isMultiOnline
    ? allConnectedReady
    : connectedCount >= 2 && allConnectedReady;

  const localPingMs =
    onlineRole === 'host'
      ? 0
      : pingByPlayer[localPlayerId] ??
        lobbyRoster.find((r) => r.id === localPlayerId)?.pingMs ??
        null;

  const localEditablePid: PlayerId | null = !isOnline ? null : localPlayerId;

  const copyText = (value: string, kind: 'code' | 'link') => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedType(kind);
    window.setTimeout(() => setCopiedType((cur) => (cur === kind ? null : cur)), 2000);
  };

  return (
    <div className="relative h-dvh w-full bg-[#040407] flex flex-col items-center p-4 sm:p-6 overflow-y-auto overflow-x-hidden">
      <div className="arcade-scanlines pointer-events-none fixed inset-0" />

      <div className="relative z-10 w-full max-w-5xl my-auto bg-[#09090e]/95 border border-slate-800 rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="min-h-[36px] flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h2 className="font-arcade text-xs sm:text-base text-white tracking-wider text-center truncate">
            {isPvpMode
              ? isOnline
                ? 'ONLINE PVP RACE LOBBY'
                : 'SOLO PVP DUNGEON RACE'
              : isOnlineCampaign
              ? 'ONLINE CAMPAIGN LOBBY'
              : isCampaignMode
              ? 'DUNGEON CAMPAIGN LOADOUT'
              : isPracticeMode
              ? 'BOSS TEAMWORK PRACTICE'
              : 'BOSS RUSH · FULL KIT LOADOUT'}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenSoulShop && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenSoulShop();
                }}
                className="min-h-[36px] px-2.5 py-1 rounded border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors bg-sky-950/60 border-sky-500/60 text-sky-200 hover:bg-sky-900/60"
                title="Open Soul Armory & Wardrobe"
              >
                <PackageOpen className="w-3.5 h-3.5 text-sky-300" />
                <span className="hidden sm:inline">Wardrobe</span>
                {soulsProfile && (
                  <span className="font-mono-num text-[10px] text-amber-300 tabular-nums">
                    ({soulsProfile.souls.toLocaleString()})
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (menuAudioBlocked && !isMuted) {
                  soundEngine.unlock();
                  soundEngine.playMenuMusic();
                } else {
                  soundEngine.unlock();
                  onToggleMute();
                }
                soundEngine.playUiClick();
              }}
              className={`min-h-[36px] px-2 py-1 rounded border text-xs font-semibold flex items-center gap-1 justify-center cursor-pointer transition-colors ${
                isMuted
                  ? 'bg-red-950/40 border-red-700/70 text-red-300'
                  : menuAudioBlocked
                  ? 'bg-amber-950/60 border-amber-500/80 text-amber-200 animate-pulse'
                  : 'bg-black/80 border-slate-700 text-amber-300 hover:border-slate-500'
              }`}
              aria-label={
                isMuted ? 'Unmute Menu Music' : menuAudioBlocked ? 'Tap to Play Menu Music' : 'Mute Menu Music'
              }
              title={isMuted ? 'Unmute Music' : menuAudioBlocked ? 'Tap to Play Music' : 'Mute Music'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {!isMuted && menuAudioBlocked && <span className="hidden sm:inline">Play</span>}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onToggleFullscreen();
              }}
              className="min-h-[36px] px-2 py-1 text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        {anyCheatActive && (
          <div className="rounded-md bg-red-950/55 border border-red-500/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="font-mono-num text-red-200">
              <strong className="text-red-300 uppercase">Cheats Active:</strong> Offline 1P Singleplayer only · <strong>0 Souls &amp; 0 Loot</strong> this run.
            </div>
            {onDisableCheats && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onDisableCheats();
                }}
                className="px-3 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-600 text-stone-100 font-mono-num text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                Turn Off Cheats
              </button>
            )}
          </div>
        )}

        {/* 1P / 2P Local / Online Co-op Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectCoopMode('solo');
            }}
            className={`p-3.5 rounded-md border text-left transition-all cursor-pointer flex items-center gap-3 ${
              coopMode === 'solo'
                ? 'bg-red-950/25 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.16)]'
                : 'bg-black/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="p-2.5 rounded bg-red-500/15 text-red-400 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-arcade text-xs text-white">{isPvpMode ? 'SOLO VS AI' : '1 PLAYER'}</div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {anyCheatActive
                  ? 'Offline Solo · Cheats ON'
                  : isPvpMode
                  ? 'Race 2 Shadow Rivals'
                  : 'Solo Arena'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={anyCheatActive || isPvpMode}
            onClick={() => {
              if (anyCheatActive || isPvpMode) return;
              soundEngine.playUiClick();
              onSelectCoopMode('local');
            }}
            className={`p-3.5 rounded-md border text-left transition-all flex items-center gap-3 ${
              anyCheatActive || isPvpMode
                ? 'opacity-45 cursor-not-allowed bg-black/40 border-slate-800'
                : coopMode === 'local'
                ? 'cursor-pointer bg-cyan-950/25 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
                : 'cursor-pointer bg-black/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="p-2.5 rounded bg-cyan-500/15 text-cyan-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-arcade text-xs text-white">2P LOCAL</div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {anyCheatActive
                  ? 'Disable Cheats First'
                  : isPvpMode
                  ? 'Separate Screens Online'
                  : 'Same Keyboard Co-op'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={anyCheatActive}
            onClick={() => {
              if (anyCheatActive) return;
              soundEngine.playUiClick();
              onSelectCoopMode('online');
            }}
            className={`p-3.5 rounded-md border text-left transition-all flex items-center gap-3 ${
              anyCheatActive
                ? 'opacity-45 cursor-not-allowed bg-black/40 border-slate-800'
                : coopMode === 'online'
                ? 'cursor-pointer bg-emerald-950/25 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.16)]'
                : 'cursor-pointer bg-black/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="p-2.5 rounded bg-emerald-500/15 text-emerald-300 shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="font-arcade text-xs text-white">
                  {isPvpMode ? 'ONLINE PVP' : 'ONLINE CO-OP'}
                </div>
                {!hasWifi && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono-num text-amber-300">
                    <WifiOff className="w-3 h-3" />
                    <span>Wi-Fi Needed</span>
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {anyCheatActive
                  ? 'Disable Cheats First'
                  : !hasWifi
                  ? 'Connect to Wi-Fi to play Online'
                  : mode === 'campaign'
                  ? '1–5P Dungeon Campaign'
                  : mode === 'pvp'
                  ? '2–5P Separate-Dungeon Race'
                  : mode === 'boss_rush'
                  ? '1–5P Boss Rush'
                  : '1–5P Teamwork Practice'}
              </div>
            </div>
          </button>
        </div>

        {/* Online Room Bar + Party Roster */}
        {isOnline && (
          <div className={`bg-black/80 border rounded-md p-4 space-y-3.5 ${hasWifi ? 'border-emerald-700/50' : 'border-amber-600/60'}`}>
            {!hasWifi && (
              <div className="rounded-md bg-amber-950/60 border border-amber-500/60 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-200">
                <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="font-semibold text-amber-100">Wi-Fi / Internet Connection Required:</span>{' '}
                  Connect to Wi-Fi or mobile data to host or join Online Co-op rooms. Solo and 2P Local modes work offline!
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 p-1 bg-slate-950 border border-slate-800 rounded-md">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSelectOnlineRole('host');
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    onlineRole === 'host'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Host Room
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSelectOnlineRole('guest');
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    onlineRole === 'guest'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Join Room
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num">
                {/* Live Ping / ms Meter */}
                {(onlineRole === 'host' || isOnlineConnected) && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-bold ${pingBadgeClass(
                      localPingMs
                    )}`}
                    title="Live WebRTC Round-Trip Latency"
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>{formatPingLabel(localPingMs, onlineRole === 'host')}</span>
                  </span>
                )}

                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnlineConnected
                      ? 'bg-emerald-400'
                      : onlineStatus === 'error'
                      ? 'bg-red-500'
                      : onlineStatus === 'idle'
                      ? 'bg-slate-600'
                      : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <span
                  className={
                    isOnlineConnected
                      ? 'text-emerald-300 font-semibold'
                      : onlineStatus === 'error'
                      ? 'text-red-400'
                      : 'text-slate-300'
                  }
                >
                  {onlineRole === 'host'
                    ? isMultiOnline
                      ? `Party ${connectedCount}/${maxOnlineSlots} · ${DIFFICULTY_SETTINGS[difficulty].label}`
                      : isOnlineConnected
                      ? '2/2 Joined · Ready Check'
                      : onlineStatus === 'creating'
                      ? 'Opening room...'
                      : onlineStatus === 'waiting'
                      ? 'Waiting for partner (1/2)...'
                      : onlineStatus === 'error'
                      ? 'Room error'
                      : 'Preparing room...'
                    : isOnlineConnected
                    ? `Joined as P${localPlayerId} · ${DIFFICULTY_SETTINGS[difficulty].label} · ${
                        mode === 'boss_rush'
                          ? 'Boss Rush'
                          : mode === 'teamwork_practice'
                          ? 'Teamwork Practice'
                          : 'Campaign'
                      }`
                    : onlineStatus === 'connecting'
                    ? 'Joining room...'
                    : onlineStatus === 'error'
                    ? 'Connection failed'
                    : 'Enter Host Room Code'}
                </span>
              </div>
            </div>

            {onlineRole === 'host' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 font-mono-num uppercase">Room Code</span>
                  <span className="font-arcade text-base sm:text-lg tracking-[0.22em] px-3 py-1.5 rounded bg-slate-950 border border-emerald-500/60 text-emerald-300 select-all">
                    {roomCode || '-----'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      copyText(roomCode, 'code');
                    }}
                    disabled={!roomCode}
                    className="px-3 py-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'code' ? 'Copied Code' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      copyText(getInviteLink(roomCode), 'link');
                    }}
                    disabled={!roomCode}
                    className="px-3 py-2 rounded bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-600/60 text-xs text-emerald-200 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    {copiedType === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'link' ? 'Link Copied' : 'Copy Invite Link'}</span>
                  </button>
                  {onToggleOptimizeConnection && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onToggleOptimizeConnection();
                      }}
                      className={`px-3 py-2 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        optimizeConnection
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-emerald-300'
                      }`}
                      title="Optimize connection for bad ping"
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      <span>{optimizeConnection ? 'Low-Ping: ON' : 'Optimize Ping'}</span>
                    </button>
                  )}
                  {onTogglePublicRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onTogglePublicRoom();
                      }}
                      className={`px-3 py-2 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        isPublicRoom
                          ? 'bg-emerald-950/70 border-emerald-500/75 text-emerald-200 hover:bg-emerald-900/65'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                      title="List or hide your room in the Lobby Active Rooms browser"
                    >
                      {isPublicRoom ? <Eye className="w-3.5 h-3.5 text-emerald-300" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{isPublicRoom ? 'Room Listed' : 'Room Private'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!hasWifi}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onHostCreateRoom();
                    }}
                    className="px-2.5 py-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title="New Room Code"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                {!isOnlineConnected && rejoinRoomHint && onRejoinRoomHint && (
                  <div className="rounded border border-cyan-500/60 bg-cyan-950/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] text-cyan-200">
                      Previous Match: <strong>{rejoinRoomHint.code}</strong> — reclaim your slot &amp; loot
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onRejoinRoomHint();
                      }}
                      className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-mono-num text-[11px] font-bold cursor-pointer"
                    >
                      Rejoin {rejoinRoomHint.code}
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => onChangeJoinInput(sanitizeRoomCode(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && joinInput.length >= 4 && !isOnlineConnected) {
                        soundEngine.playUiClick();
                        onGuestJoinRoom();
                      }
                    }}
                    placeholder="ROOM CODE"
                    maxLength={8}
                    disabled={isOnlineConnected}
                    className="w-40 px-3 py-2 rounded bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none font-arcade text-sm tracking-[0.2em] text-cyan-200 uppercase text-center disabled:opacity-70"
                  />
                  {!isOnlineConnected ? (
                    <button
                      type="button"
                      disabled={!hasWifi || joinInput.length < 4 || onlineStatus === 'connecting'}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onGuestJoinRoom();
                      }}
                      className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {!hasWifi
                        ? 'Wi-Fi Required'
                        : onlineStatus === 'connecting'
                        ? 'Connecting...'
                        : 'Connect'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onDisconnectOnline();
                      }}
                      className="px-4 py-2 rounded bg-slate-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-600/70 text-slate-300 hover:text-red-200 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      Leave Room
                    </button>
                  )}
                  {onToggleOptimizeConnection && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onToggleOptimizeConnection();
                      }}
                      className={`px-3 py-2 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        optimizeConnection
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-emerald-300'
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      <span>{optimizeConnection ? 'Low-Ping: ON' : 'Optimize Ping'}</span>
                    </button>
                  )}
                </div>

                {/* Live Cross-Mode Active Rooms List */}
                {!isOnlineConnected && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <CrossModeLobbyList
                      rooms={publicRooms}
                      hasWifi={hasWifi}
                      isConnecting={onlineStatus === 'connecting'}
                      onRefresh={onRefreshRooms}
                      onJoinRoom={(rm) => {
                        onChangeJoinInput(rm.code);
                        onJoinListedRoom?.(rm);
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Live Animated Party Showcase Stage (Heroes + Cosmetics + Active Skill Effects) */}
            {(onlineRole === 'host' || isOnlineConnected) && (
              <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
                  <span>
                    {isPvpMode ? 'PVP CONTENDERS' : 'PARTY SHOWCASE'} ({connectedCount}/{maxOnlineSlots} JOINED ·{' '}
                    {isPvpMode
                      ? 'SEPARATE DUNGEONS · 3M RACE'
                      : isMultiOnline
                      ? isPracticeMode
                        ? 'TEAMWORK DRILLS'
                        : `${Math.round((1 + Math.max(0, connectedCount - 1) * 0.5) * 10) / 10}x MOBS`
                      : '2P CO-OP'}
                    )
                  </span>
                  <span>
                    {allConnectedReady
                      ? 'ALL PLAYERS READY'
                      : `${notReadyPlayers.length} WAITING ON READY`}
                  </span>
                </div>

                <div
                  className={`grid gap-2.5 ${
                    maxOnlineSlots >= 7
                      ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
                      : maxOnlineSlots >= 5
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {Array.from({ length: maxOnlineSlots }, (_, idx) => {
                    const slotId = (idx + 1) as PlayerId;
                    const info = lobbyRoster.find((r) => r.id === slotId && r.connected);
                    if (!info) {
                      return (
                        <div
                          key={slotId}
                          className="p-2.5 rounded-lg border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center gap-1 min-h-[170px] text-center"
                        >
                          <div className="font-mono-num text-[10px] text-slate-600 font-bold">
                            SLOT P{slotId} · OPEN
                          </div>
                          <div className="font-mono-num text-[10px] text-slate-600">
                            Waiting for join...
                          </div>
                        </div>
                      );
                    }
                    const isYou = info.id === localPlayerId;
                    const slotPing = info.isHost ? 0 : pingByPlayer[info.id] ?? info.pingMs ?? null;
                    const liveColorHex =
                      isYou
                        ? (playerColors[localPlayerId]?.hex || info.colorHex)
                        : info.colorHex;
                    const liveWeaponId: WeaponId = usesWeaponLoadout
                      ? isCampaignMode || isPvpMode
                        ? 'warrior_greatsword'
                        : info.weaponId || 'tank_shield'
                      : isYou
                      ? playerWeapons[localPlayerId] || info.weaponId || 'warrior_greatsword'
                      : info.weaponId || 'warrior_greatsword';
                    const liveCosmetic =
                      isYou
                        ? (playerCosmetics?.[localPlayerId] ?? soulsProfile?.equippedCosmetic ?? info.cosmeticId ?? null)
                        : info.cosmeticId ?? null;
                    const liveEffect =
                      isYou
                        ? (playerSkillEffects?.[localPlayerId] ?? soulsProfile?.equippedSkillEffect ?? info.skillEffectId ?? null)
                        : info.skillEffectId ?? null;
                    const cosDef = liveCosmetic ? getCosmeticDef(liveCosmetic) : null;
                    const fxDef = liveEffect ? getSkillEffectDef(liveEffect) : null;

                    return (
                      <div
                        key={slotId}
                        className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors ${
                          info.ready
                            ? 'bg-emerald-950/20 border-emerald-500/65 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                            : 'bg-slate-950/85 border-slate-700/80'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between gap-1 text-[10px] font-mono-num">
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/60"
                              style={{ backgroundColor: liveColorHex }}
                            />
                            <span className="font-arcade text-[9px] text-white truncate">
                              {info.playerName?.trim() || `P${info.id}`}
                              {info.isHost ? ' ★' : ''}
                              {isYou ? ' (YOU)' : ''}
                            </span>
                          </div>
                          <span
                            className={`px-1 py-0.5 rounded border text-[9px] font-bold shrink-0 tabular-nums ${pingBadgeClass(
                              slotPing
                            )}`}
                          >
                            {slotPing === null ? '--ms' : `${slotPing}ms`}
                          </span>
                        </div>

                        <LobbyHeroCanvas
                          heroClass={info.heroClass || playerClasses[info.id] || 'ronin'}
                          weaponId={liveWeaponId}
                          colorHex={liveColorHex}
                          cosmeticId={liveCosmetic}
                          skillEffectId={liveEffect}
                          ready={info.ready}
                          width={136}
                          height={98}
                        />

                        <div className="w-full space-y-0.5 text-center font-mono-num text-[9px]">
                          <div className="text-slate-300 truncate">
                            {cosDef ? cosDef.name : 'No Cosmetic'}
                          </div>
                          <div
                            className="truncate font-semibold"
                            style={{ color: fxDef?.primary || '#64748b' }}
                          >
                            {fxDef ? fxDef.name : 'Default VFX'}
                          </div>
                        </div>

                        <div className="w-full flex items-center justify-between gap-1 pt-0.5">
                          {isYou && onOpenSoulShop ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                onOpenSoulShop();
                              }}
                              className="px-1.5 py-0.5 rounded bg-sky-950/75 hover:bg-sky-900 border border-sky-500/60 text-sky-200 font-mono-num text-[9px] font-bold cursor-pointer"
                            >
                              Style
                            </button>
                          ) : onlineRole === 'host' && !info.isHost && onKickPlayer ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                onKickPlayer(info.id);
                              }}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-950/70 hover:bg-red-900/90 border border-red-600/60 text-red-200 font-mono-num text-[9px] font-bold cursor-pointer transition-colors"
                              title={`Kick ${info.playerName || `P${info.id}`}`}
                            >
                              <UserX className="w-2.5 h-2.5" />
                              <span>KICK</span>
                            </button>
                          ) : (
                            <span className="font-mono-num text-[9px] text-slate-500">P{info.id}</span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-num text-[9px] font-bold shrink-0 ${
                              info.ready
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {info.ready ? (
                              <>
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>READY</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-2.5 h-2.5" />
                                <span>WAIT</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {onlineError && (
              <p className="text-xs text-red-400 font-mono-num">{onlineError}</p>
            )}

            {onlineRole === 'host' && mode === 'campaign' && savedCheckpoint && onResumeCheckpoint && (
              <div className="mt-2 p-3 rounded-md bg-amber-950/25 border border-amber-500/60 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-arcade text-[10px] text-amber-300">
                    SAVED FLOOR CHECKPOINT · FLOOR {savedCheckpoint.floorNumber}
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-300">
                    Loop {savedCheckpoint.loopLevel} · {savedCheckpoint.bossesDefeatedCount}/4 Bosses Cleared · {savedCheckpoint.players.length} Saved Slots
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canHostDeploy}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playBoonSelect();
                      onResumeCheckpoint();
                    }}
                    className="px-3.5 py-2 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Resume Floor {savedCheckpoint.floorNumber}</span>
                  </button>
                  {onDiscardCheckpoint && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onDiscardCheckpoint();
                      }}
                      className="p-2 rounded bg-slate-900 hover:bg-red-950/60 border border-slate-700 hover:border-red-600/70 text-slate-400 hover:text-red-300 cursor-pointer"
                      title="Discard Saved Checkpoint"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Offline Hero Preview Stage (Shows Live Character + Cosmetics + Active Skill Effects) */}
        {!isOnline && (
          <div className="rounded-lg border border-slate-800 bg-black/70 p-3 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {([1, ...(numPlayers === 2 ? [2] : [])] as PlayerId[]).map((pid) => {
              const colHex = (playerColors[pid] || COLOR_OPTIONS[Math.max(0, pid - 1)] || COLOR_OPTIONS[0]).hex;
              const cosId = pid === 1 ? (playerCosmetics?.[1] ?? soulsProfile?.equippedCosmetic ?? null) : null;
              const fxId = pid === 1 ? (playerSkillEffects?.[1] ?? soulsProfile?.equippedSkillEffect ?? null) : null;
              const cosDef = cosId ? getCosmeticDef(cosId) : null;
              const fxDef = fxId ? getSkillEffectDef(fxId) : null;
              const wpnId: WeaponId = usesWeaponLoadout
                ? isPracticeMode
                  ? 'tank_shield'
                  : 'warrior_greatsword'
                : playerWeapons[pid] || 'warrior_greatsword';
              return (
                <div
                  key={pid}
                  className="flex items-center gap-3 rounded-lg border border-slate-800/90 bg-slate-950/80 p-2.5 pr-4 flex-1 min-w-[240px]"
                >
                  <LobbyHeroCanvas
                    heroClass={playerClasses[pid] || 'ronin'}
                    weaponId={wpnId}
                    colorHex={colHex}
                    cosmeticId={cosId}
                    skillEffectId={fxId}
                    ready={true}
                    width={116}
                    height={92}
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="font-arcade text-xs truncate" style={{ color: colHex }}>
                      {pid === 1 ? localPlayerName.trim() || 'PLAYER 1' : p2LocalName.trim() || 'PLAYER 2'}
                    </div>
                    <div className="font-mono-num text-[10px] text-slate-300 truncate">
                      Cosmetic: <span className="text-sky-300">{cosDef ? cosDef.name : 'Standard'}</span>
                    </div>
                    <div className="font-mono-num text-[10px] text-slate-300 truncate">
                      Skill VFX:{' '}
                      <span style={{ color: fxDef?.primary || '#94a3b8' }}>
                        {fxDef ? fxDef.name : 'Default Slash'}
                      </span>
                    </div>
                    {pid === 1 && onOpenSoulShop && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onOpenSoulShop();
                        }}
                        className="mt-1 px-2.5 py-1 rounded bg-sky-950/75 hover:bg-sky-900 border border-sky-500/60 text-sky-200 font-mono-num text-[10px] font-bold cursor-pointer"
                      >
                        Change Style / Effects
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* CAMPAIGN ONLINE, PVP RACE, OR TEAMWORK PRACTICE: Color + Name + Ready Check + Mode Overview */}
        {usesWeaponLoadout ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Your Color Swatch & Ready Toggle */}
            <div className="lg:col-span-6 p-4 sm:p-5 rounded-md bg-black/75 border border-slate-800 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="font-arcade text-xs shrink-0"
                      style={{ color: (playerColors[localPlayerId] || COLOR_OPTIONS[0]).hex }}
                    >
                      {localPlayerName.trim() || `PLAYER ${localPlayerId}`} (YOU)
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="font-mono-num text-xs text-stone-200 font-semibold truncate">
                      P{localPlayerId} ADVENTURER
                    </span>
                  </div>
                  <span className="font-mono-num text-[10px] text-amber-300/90 shrink-0">
                    COLOR &amp; NAME
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono-num text-slate-300 uppercase tracking-wider">
                    Display Name (Shown Above Hero &amp; HUD)
                  </label>
                  <input
                    type="text"
                    value={localPlayerName}
                    onChange={(e) => onChangeLocalPlayerName(e.target.value.slice(0, 14))}
                    placeholder={`Player ${localPlayerId}`}
                    maxLength={14}
                    className="w-full px-3 py-2 rounded bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none font-mono-num text-xs text-white"
                  />
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {isPvpMode ? (
                    <>
                      Every contender enters their own <strong className="text-fuchsia-300">seeded fair dungeon</strong> for a 3-minute point race! Earn points from <strong className="text-amber-300">kills (+100/+250), chests (+180), &amp; bosses (+1500)</strong>. Highest score wins!
                    </>
                  ) : isPracticeMode ? (
                    <>
                      Practice Boss Teamwork attacks in <strong className="text-cyan-300">1P Solo (with AI Dummies)</strong> or <strong className="text-emerald-300">1–5P Online Co-op</strong>. Swap weapons &amp; trigger mechanics anytime!
                    </>
                  ) : (
                    <>
                      Classes are locked out before entering the dungeon. Pick your armor color below — carry <strong className="text-stone-200">1 Weapon</strong> at a time, manage your <strong className="text-purple-300">Scroll Bag [I]</strong>, and sip <strong className="text-rose-300">Crimson Flasks [C] (Max 2 · 90s CD)</strong>.
                    </>
                  )}
                </p>

                {/* Color Swatches */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300">
                    <span>ARMOR COAT</span>
                    <span style={{ color: (playerColors[localPlayerId] || COLOR_OPTIONS[0]).hex }}>
                      {(playerColors[localPlayerId] || COLOR_OPTIONS[0]).name}
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-2">
                    {COLOR_OPTIONS.map((col) => {
                      const activeCol = playerColors[localPlayerId] || COLOR_OPTIONS[0];
                      const isSel = activeCol.hex === col.hex;
                      const lockedGuest = isOnline && onlineRole === 'guest' && !isOnlineConnected;
                      return (
                        <button
                          key={col.hex}
                          type="button"
                          disabled={lockedGuest}
                          title={col.name}
                          onClick={() => {
                            if (lockedGuest) return;
                            soundEngine.playUiClick();
                            onSelectColor(localPlayerId, col);
                          }}
                          className={`h-8 rounded border-2 transition-transform ${
                            lockedGuest ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                          } ${
                            isSel ? 'border-white scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: col.hex,
                            boxShadow: isSel ? `0 0 12px ${col.hex}` : undefined,
                          }}
                          aria-label={`Player ${localPlayerId} ${col.name}`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Local 2P Campaign: Partner 2 Name & Armor Coat */}
                {!isOnline && numPlayers === 2 && isCampaignMode && (
                  <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-arcade text-[11px]"
                        style={{ color: (playerColors[2] || COLOR_OPTIONS[1]).hex }}
                      >
                        {p2LocalName.trim() || 'PLAYER 2'} (LOCAL P2)
                      </span>
                      <span className="font-mono-num text-[10px] text-cyan-300">
                        Arrows · Enter Dash · / . ; &apos; Skills · P Flask · O Bag
                      </span>
                    </div>
                    <input
                      type="text"
                      value={p2LocalName}
                      onChange={(e) => onChangeP2LocalName?.(e.target.value.slice(0, 14))}
                      placeholder="Player 2"
                      maxLength={14}
                      className="w-full px-3 py-1.5 rounded bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none font-mono-num text-xs text-white"
                    />
                    <div className="grid grid-cols-8 gap-1.5">
                      {COLOR_OPTIONS.map((col) => {
                        const activeCol = playerColors[2] || COLOR_OPTIONS[1];
                        const isSel = activeCol.hex === col.hex;
                        return (
                          <button
                            key={col.hex}
                            type="button"
                            title={col.name}
                            onClick={() => {
                              soundEngine.playUiClick();
                              onSelectColor(2, col);
                            }}
                            className={`h-7 rounded border-2 transition-transform cursor-pointer ${
                              isSel ? 'border-white scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                            style={{
                              backgroundColor: col.hex,
                              boxShadow: isSel ? `0 0 10px ${col.hex}` : undefined,
                            }}
                            aria-label={`Player 2 ${col.name}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Player Ready Button (Online Only) */}
              {isOnline ? (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <button
                    type="button"
                    disabled={onlineRole === 'guest' && !isOnlineConnected}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onToggleReady();
                    }}
                    className={`w-full py-3.5 px-4 rounded-md border font-arcade text-xs tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                      localReady
                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                        : 'bg-amber-600/90 hover:bg-amber-500 border-amber-400 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{localReady ? 'READY! (CLICK TO UNREADY)' : 'CLICK TO MARK READY'}</span>
                  </button>
                  <p className="text-center font-mono-num text-[11px] text-slate-400">
                    {allConnectedReady
                      ? 'Everyone is Ready! Host may now deploy.'
                      : 'Host can launch once all joined players mark Ready.'}
                  </p>
                </div>
              ) : isPvpMode ? (
                <div className="pt-2 border-t border-slate-800/80 font-mono-num text-[11px] text-fuchsia-300 text-center">
                  Solo PvP Race · You vs 2 AI Shadow Rivals across identical seeded dungeons!
                </div>
              ) : isCampaignMode ? (
                <div className="pt-2 border-t border-slate-800/80 font-mono-num text-[11px] text-amber-300 text-center">
                  {numPlayers === 2
                    ? '2P Local Dungeon Expedition · Shared Floor Grid, Chests, Merchant Vex & Stairs Down!'
                    : 'Solo Dungeon Expedition · Loot Weapons, Learn Scrolls [I], Descend Stairs & Defeat 4 Bosses!'}
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-800/80 font-mono-num text-[11px] text-cyan-300 text-center">
                  2 AI Practice Allies (Dummy Ranger &amp; Dummy Cleric) will automatically join you!
                </div>
              )}
            </div>

            {/* Right: Campaign, PvP Race, or Teamwork Practice Rules */}
            {isPvpMode ? (
              <div className="lg:col-span-6 p-4 sm:p-5 rounded-md bg-black/75 border border-fuchsia-700/60 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2 text-fuchsia-300 font-souls text-sm font-bold tracking-wider">
                    <Trophy className="w-4 h-4 text-fuchsia-400" />
                    <span>PVP SEPARATE-DUNGEON RACE</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-amber-300">
                    3:00 TIMED · SEEDED FAIRNESS
                  </span>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-white">Identical Seeded Dungeons</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Every contender explores the exact same floor layout, chest spawns, and boss order in parallel solo dungeons!
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-amber-200">Scoring Breakdown</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Slay Enemies <strong className="text-white">(+100)</strong> · Elites <strong className="text-cyan-300">(+250)</strong> · Open Chests <strong className="text-yellow-300">(+180)</strong> · Boss Hits <strong className="text-rose-300">(+35)</strong> · Slay Boss <strong className="text-amber-300">(+1,500)</strong>.
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-emerald-200">Fast Respawn · Zero Elimination</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      If knocked down in your dungeon, you auto-respawn after 2.2s so the point race stays fast until the 3:00 buzzer!
                    </div>
                  </div>
                </div>
              </div>
            ) : isPracticeMode ? (
              <div className="lg:col-span-6 p-4 sm:p-5 rounded-md bg-black/75 border border-cyan-800/70 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2 text-cyan-300 font-souls text-sm font-bold tracking-wider">
                    <Shield className="w-4 h-4 text-cyan-400" />
                    <span>BOSS TEAMWORK PRACTICE DRILLS</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-emerald-300">
                    {isOnline ? '1–5P CO-OP' : '1P + AI DUMMIES'}
                  </span>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-white">All 5 Weapons &amp; 4 Skills Unlocked</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Switch instantly between <strong className="text-sky-300">Tank Aegis</strong>, <strong className="text-amber-300">Cleric Staff</strong>, <strong className="text-fuchsia-300">Twin Blades</strong>, <strong className="text-rose-300">Warblade</strong> &amp; <strong className="text-emerald-300">Longbow</strong> anytime using the Practice Panel.
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-amber-200">
                      Trigger Abyssal Meltdown, Apocalypse Cone &amp; Hunter Mark
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Practice standing on the cramped <strong className="text-emerald-300">Safe Island</strong> with Tank&apos;s <strong className="text-sky-300">[E] 4s Front Shield</strong> to purify barrages while AI Dummies or friends shelter behind you!
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-cyan-200">Zero Penalty · Instant Respawn</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Downed players &amp; dummies auto-revive after 3s, and you can swap between all 4 Nightmare Bosses on demand.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-6 p-4 sm:p-5 rounded-md bg-black/75 border border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2 text-amber-300 font-souls text-sm font-bold tracking-wider">
                    <Compass className="w-4 h-4 text-amber-400" />
                    <span>SOUL KNIGHT EXPEDITION RULES</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-emerald-300">1–5P SCALED</span>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300">
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-white">Persistent Floor Grid &amp; Stairs Down</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Explore 10 connected rooms (1 Shop, 0–1 Vault, Combat Chambers &amp; Boss). Take <strong className="text-purple-300">STAIRS DOWN</strong> anytime to descend to deeper sub-floors for more rare Weapons &amp; Scrolls before the Boss!
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                      <PackageOpen className="w-3.5 h-3.5 text-amber-400" />
                      <span>1 Weapon + Bag [I] · Max 2 Flasks (90s CD)</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Press <strong className="text-white">[I]</strong> to drop your Weapon or learn rare <strong className="text-purple-300">[Q/R/F] Scrolls</strong>. Scrolls &amp; Weapons are rare — talk to <strong className="text-amber-300">Merchant Vex [E]</strong> in Shops!
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                    {WEAPONS_CATALOG.map((w) => (
                      <div
                        key={w.id}
                        className="p-1.5 rounded bg-black/80 border border-slate-800 text-center"
                        title={`${w.name} (${w.roleLabel}): ${w.skillDesc}`}
                      >
                        <div className="font-mono-num text-[10px] font-bold" style={{ color: w.accent }}>
                          {w.shortTag}
                        </div>
                        <div className="text-[9px] text-slate-300 truncate mt-0.5">
                          {w.roleLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded bg-slate-950/90 border border-slate-800/90">
                    <div className="font-semibold text-cyan-200">True Boss Teamwork &amp; Loop 2+ Escalation</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Gather on the <strong className="text-emerald-300">Safe Island</strong> behind <strong className="text-sky-300">Tank [E] Front Shield</strong> during Abyssal Meltdown barrages &amp; Hunter Marks. Going Deeper spawns Multi-HP Waves!
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* BOSS RUSH: Choose Weapon Class & Armor Coat (All 4 Skills Unlocked) */
          <div className={`grid gap-5 ${!isOnline && numPlayers === 2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            {(isOnline ? [localPlayerId] : ([1, ...(numPlayers === 2 ? [2] : [])] as PlayerId[])).map((pid) => {
              const selectedColor = playerColors[pid] || COLOR_OPTIONS[Math.max(0, pid - 1)] || COLOR_OPTIONS[0];
              const selectedWeaponId = playerWeapons[pid] || 'warrior_greatsword';
              const selectedWeapon = WEAPONS_CATALOG.find((w) => w.id === selectedWeaponId) || WEAPONS_CATALOG[0];
              const lockedForLocalUser = isOnline && localEditablePid !== pid;
              const roleBadge = !isOnline
                ? pid === 1
                  ? 'WASD · Space Dash · E Q R F Skills · C Flask · I Bag'
                  : "Arrows · Enter Dash · / . ; ' Skills · P Flask · O Bag"
                : 'YOUR LOADOUT · ALL 4 SKILLS UNLOCKED';

              return (
                <div
                  key={pid}
                  className="p-4 rounded-md bg-black/75 border border-slate-800 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-arcade text-xs shrink-0" style={{ color: selectedColor.hex }}>
                        {pid === 1 && !isOnline
                          ? localPlayerName.trim() || 'PLAYER 1'
                          : pid === 2 && !isOnline
                          ? p2LocalName.trim() || 'PLAYER 2'
                          : localPlayerName.trim() || `PLAYER ${pid}`}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="font-mono-num text-xs font-semibold truncate" style={{ color: selectedWeapon.accent }}>
                        {selectedWeapon.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono-num text-emerald-300 truncate shrink-0">
                      {roleBadge}
                    </span>
                  </div>

                  {/* Display Name Input */}
                  {!lockedForLocalUser && (
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] font-mono-num text-slate-400 uppercase shrink-0">NAME</span>
                      <input
                        type="text"
                        value={pid === 2 && !isOnline ? p2LocalName : localPlayerName}
                        onChange={(e) => {
                          const clean = e.target.value.slice(0, 14);
                          if (pid === 2 && !isOnline) {
                            onChangeP2LocalName?.(clean);
                          } else {
                            onChangeLocalPlayerName(clean);
                          }
                        }}
                        placeholder={`Player ${pid}`}
                        maxLength={14}
                        className="flex-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none font-mono-num text-xs text-white"
                      />
                    </div>
                  )}

                  {/* 5 Weapon Class Selector */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400 uppercase">
                      <span>CHOOSE WEAPON CLASS</span>
                      <span className="text-amber-300 font-bold">ALL 4 SKILLS [E/Q/R/F] UNLOCKED · 2 FLASKS</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {WEAPONS_CATALOG.map((wpn) => {
                        const active = wpn.id === selectedWeaponId;
                        return (
                          <button
                            key={wpn.id}
                            type="button"
                            disabled={lockedForLocalUser}
                            onClick={() => {
                              if (lockedForLocalUser) return;
                              soundEngine.playUiClick();
                              onSelectWeapon(pid, wpn.id);
                            }}
                            className={`p-2.5 rounded border text-left transition-all ${
                              lockedForLocalUser ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              active
                                ? 'bg-slate-900 border-white shadow-sm'
                                : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                            }`}
                            style={{ borderColor: active ? wpn.accent : undefined }}
                          >
                            <div className="font-arcade text-[10px] truncate" style={{ color: wpn.accent }}>
                              {wpn.shortTag}
                            </div>
                            <div className="text-[10px] text-slate-300 mt-1 truncate">{wpn.roleLabel}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full 4-Skill + Passive Breakdown */}
                  <div className="bg-slate-950/90 border border-slate-800/90 rounded p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono-num font-bold" style={{ color: selectedWeapon.accent }}>
                        {selectedWeapon.name} · {selectedWeapon.roleLabel}
                      </span>
                      <span className="font-mono-num text-[11px] text-emerald-300">
                        {selectedWeapon.passiveDesc}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedWeapon.skills.map((sk) => (
                        <div
                          key={sk.slot}
                          className="p-2 rounded bg-black/70 border border-slate-800/80 space-y-0.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-mono-num text-[10px] font-bold">
                            <span style={{ color: selectedWeapon.accent }}>
                              [{sk.keyLabel}] {sk.name}
                            </span>
                            <span className="text-amber-300">{sk.cooldown}s CD</span>
                          </div>
                          <p className="text-slate-300 leading-snug text-[10px]">{sk.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-400 shrink-0 font-mono-num">ARMOR COAT</span>
                    <div className="grid grid-cols-8 gap-1.5 flex-1">
                      {COLOR_OPTIONS.map((col) => {
                        const isSel = selectedColor.hex === col.hex;
                        return (
                          <button
                            key={col.hex}
                            type="button"
                            disabled={lockedForLocalUser}
                            title={col.name}
                            onClick={() => {
                              if (lockedForLocalUser) return;
                              soundEngine.playUiClick();
                              onSelectColor(pid, col);
                            }}
                            className={`h-7 rounded border-2 transition-transform ${
                              lockedForLocalUser ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              isSel ? 'border-white scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                            style={{
                              backgroundColor: col.hex,
                              boxShadow: isSel ? `0 0 10px ${col.hex}` : undefined,
                            }}
                            aria-label={`Player ${pid} ${col.name}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Ready Button for Local Online Player */}
                  {isOnline && localEditablePid === pid && (
                    <button
                      type="button"
                      disabled={onlineRole === 'guest' && !isOnlineConnected}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onToggleReady();
                      }}
                      className={`w-full py-2.5 px-3 rounded border font-arcade text-[11px] tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                        localReady
                          ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                          : 'bg-amber-600/90 hover:bg-amber-500 border-amber-400 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{localReady ? 'READY! (CLICK TO UNREADY)' : 'MARK READY'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {isOnline && onlineRole === 'guest' ? (
          <div className="w-full py-4 px-4 rounded-md bg-slate-900/90 border border-cyan-700/50 text-center font-arcade text-xs text-cyan-200 tracking-wider">
            {!isOnlineConnected
              ? 'ENTER A ROOM CODE TO JOIN AN ONLINE MATCH'
              : !localReady
              ? 'CLICK READY SO THE HOST CAN DEPLOY'
              : allConnectedReady
              ? 'ALL READY · WAITING FOR HOST TO DEPLOY'
              : `READY! WAITING ON ${notReadyPlayers.length} PLAYER(S)...`}
          </div>
        ) : (
          <button
            type="button"
            disabled={!canHostDeploy}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playBoonSelect();
              onStart();
            }}
            className="w-full py-3.5 px-3 rounded-lg bg-stone-100 hover:bg-amber-200 disabled:bg-slate-800 disabled:text-slate-500 text-stone-950 font-arcade text-xs sm:text-sm tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed text-center leading-snug"
          >
            {isOnline && !hasWifi
              ? 'CONNECT TO WI-FI FOR ONLINE CO-OP'
              : isOnline && !isMultiOnline && connectedCount < 2
              ? 'WAITING FOR PARTNER TO JOIN...'
              : isOnline && !allConnectedReady
              ? !localReady
                ? 'MARK YOURSELF READY TO DEPLOY'
                : `WAITING ON ${notReadyPlayers.length} PLAYER(S) TO READY...`
              : isPvpMode
              ? isOnline
                ? `START ${connectedCount}P PVP RACE`
                : 'START SOLO PVP RACE'
              : isPracticeMode
              ? isOnline
                ? `LAUNCH ${connectedCount}P TEAMWORK PRACTICE`
                : 'LAUNCH TEAMWORK PRACTICE'
              : isCampaignMode
              ? isOnline
                ? `DEPLOY ${connectedCount}P EXPEDITION`
                : 'DEPLOY INTO DUNGEON'
              : isOnline
              ? `LAUNCH ${connectedCount}P BOSS RUSH`
              : 'LAUNCH BOSS RUSH'}
          </button>
        )}
      </div>
    </div>
  );
};
