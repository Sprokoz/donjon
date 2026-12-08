import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  AdminModal,
  BoonDraftModal,
  CheatsModal,
  ChestLootModal,
  ControlsModal,
  CreditsModal,
  EndScreenModal,
  FinalBossVoteModal,
  InventoryModal,
  OnlineDisconnectModal,
  OptimizeLoadingModal,
  PauseModal,
  ShopNpcModal,
  StageTransitionModal,
  SuggestionsModal,
  UpdatesModal,
} from './components/Modals';
import { SoulShopModal } from './components/SoulShopModal';
import { COSMETICS_CATALOG, SKILL_EFFECTS_CATALOG } from './game/cosmetics';
import { PublicRoomInfo, RoomDirectoryClient } from './game/roomDirectory';
import { HeroSetup, TitleMenu } from './components/TitleFlow';
import { LandingSplash, SprokozIntro } from './components/IntroSequence';
import { TutorialModal } from './components/TutorialModal';
import { AccountModal } from './components/AccountModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  adminSpawnInvader,
  adminUnlockAllSkillsAndLoot,
  advanceTutorialStep,
  applyBoon,
  applyOnlineCheckpointToRuntime,
  buildLocalPvpStanding,
  buildPlayerMatchRecords,
  castFinalVote,
  cheatClearOrExpose,
  cheatHealParty,
  cheatWarpBoss,
  claimChestEntry,
  clearOnlineCheckpoint,
  computeRank,
  craftRecallRelic,
  createInitialGameRuntime,
  disconnectOnlinePlayerSlot,
  dropBagLoot,
  dropBagScroll,
  dropEquippedWeapon,
  dropRecallRelic,
  extractHudSnapshot,
  GameRuntime,
  getBoonChoices,
  initiateRecallVote,
  kickOnlinePlayerSlot,
  loadLeaderboard,
  loadOnlineCheckpoint,
  OnlineCampaignCheckpoint,
  openChestById,
  purchaseShopItemById,
  restoreOnlinePlayerSlot,
  saveLeaderboardEntry,
  saveOnlineCheckpoint,
  setRuntimeCheats,
  setTutorialStep,
  skipBossIntro,
  stepGame,
  switchPracticeBoss,
  switchPracticeWeapon,
  switchTutorialClass,
  switchTutorialWeapon,
  TouchInputState,
  transitionToStage,
  triggerPracticeAttack,
  useBagScroll,
  usePlayerPotion,
} from './game/engine';
import {
  advanceGuestDisplayRuntime,
  applySyncedSnapshotToGuest,
  buildFloorMapSnapshot,
  CoopMode,
  generateRoomCode,
  getInitialRoomCodeFromUrl,
  GuestFloorMapCache,
  OnlineConnectionStatus,
  OnlineMessage,
  OnlineRole,
  OnlineSession,
  releaseGuestNetState,
  sanitizeRoomCode,
  serializeRuntimeForSync,
  SyncedRuntimeSnapshot,
} from './game/onlineSync';
import { clearRendererCaches, getEffectiveCamera, renderGame } from './game/renderer';
import { SfxSyncEvent, soundEngine } from './game/soundEngine';
import { computeRunSoulsAward, loadSoulsProfile, saveSoulsProfile, SoulsProfile } from './game/cosmetics';
import type { User } from 'firebase/auth';
import {
  formatInGameAuthError,
  isFirebaseConfigured,
  loadOrMergeCloudAccount,
  loginInGameAccount,
  registerInGameAccount,
  resolveInGameAuthCredentials,
  saveCloudAccountProfile,
  setLastSyncedUid,
  signOutAccount,
  subscribeToAuth,
} from './firebase';
import {
  AppScreen,
  BoonDef,
  BossChannelKind,
  BossVariantId,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CheatsConfig,
  COLOR_OPTIONS,
  ColorOption,
  ControlsConfig,
  CosmeticId,
  DEFAULT_CHEATS,
  DEFAULT_CONTROLS,
  DEFAULT_HUD_SETTINGS,
  DifficultyKey,
  GameMode,
  HeroClassId,
  HudSettings,
  HudSnapshot,
  LeaderboardEntry,
  LobbyPlayerInfo,
  MobileSkillAimState,
  normalizeMobileLayout,
  PlayerId,
  LootItem,
  PvpPlayerStanding,
  RunSummary,
  SkillEffectId,
  StageKey,
  WeaponClassId,
  WeaponId,
} from './game/types';

const CONTROLS_STORAGE_KEY = 'dungeon_bouncer_controls_v3';
const PLAYER_NAME_STORAGE_KEY = 'dungeon_bouncer_player_name_v1';
const P2_NAME_STORAGE_KEY = 'dungeon_bouncer_p2_name_v1';
const NET_OPT_STORAGE_KEY = 'dungeon_bouncer_net_opt_v1';
const HUD_SETTINGS_STORAGE_KEY = 'dungeon_bouncer_hud_settings_v1';
const MOBILE_MODE_STORAGE_KEY = 'dungeon_bouncer_mobile_mode_v1';
const AUDIO_SETTINGS_STORAGE_KEY = 'dungeon_bouncer_audio_v1';
const REJOIN_ROOM_STORAGE_KEY = 'dungeon_bouncer_active_room_v1';

interface RejoinRoomHint {
  code: string;
  mode: GameMode;
  difficulty: DifficultyKey;
  ts?: number;
}

function loadRejoinRoomHint(): { code: string; mode: GameMode; difficulty: DifficultyKey } | null {
  try {
    const raw = localStorage.getItem(REJOIN_ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RejoinRoomHint>;
    if (!parsed.code || typeof parsed.code !== 'string') return null;
    if (typeof parsed.ts === 'number' && Date.now() - parsed.ts > 2 * 60 * 60 * 1000) {
      localStorage.removeItem(REJOIN_ROOM_STORAGE_KEY);
      return null;
    }
    return {
      code: sanitizeRoomCode(parsed.code),
      mode: parsed.mode || 'campaign',
      difficulty: parsed.difficulty || 'medium',
    };
  } catch {
    return null;
  }
}

function saveRejoinRoomHint(code: string, mode: GameMode, difficulty: DifficultyKey) {
  try {
    const clean = sanitizeRoomCode(code);
    if (clean.length < 4) return;
    localStorage.setItem(
      REJOIN_ROOM_STORAGE_KEY,
      JSON.stringify({ code: clean, mode, difficulty, ts: Date.now() })
    );
  } catch {
    // ignore
  }
}

function clearRejoinRoomHint() {
  try {
    localStorage.removeItem(REJOIN_ROOM_STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface SavedAudioSettings {
  musicVol: number;
  sfxVol: number;
  isMuted: boolean;
}

function loadSavedAudioSettings(): SavedAudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!raw) return { musicVol: 0.65, sfxVol: 0.8, isMuted: false };
    const parsed = JSON.parse(raw) || {};
    return {
      musicVol: typeof parsed.musicVol === 'number' ? Math.max(0, Math.min(1, parsed.musicVol)) : 0.65,
      sfxVol: typeof parsed.sfxVol === 'number' ? Math.max(0, Math.min(1, parsed.sfxVol)) : 0.8,
      isMuted: Boolean(parsed.isMuted),
    };
  } catch {
    return { musicVol: 0.65, sfxVol: 0.8, isMuted: false };
  }
}

function saveAudioSettings(next: SavedAudioSettings) {
  try {
    localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function loadSavedMobileMode(): boolean {
  try {
    const raw = localStorage.getItem(MOBILE_MODE_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // ignore
  }
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(pointer: coarse)').matches);
}

function loadSavedName(key: string, fallback: string): string {
  try {
    const raw = localStorage.getItem(key);
    return raw && raw.trim() ? raw.trim().slice(0, 14) : fallback;
  } catch {
    return fallback;
  }
}

function loadSavedHudSettings(): HudSettings {
  try {
    const raw = localStorage.getItem(HUD_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_HUD_SETTINGS;
    const parsed = JSON.parse(raw) || {};
    return {
      ...DEFAULT_HUD_SETTINGS,
      ...parsed,
      mobileLayout: normalizeMobileLayout(parsed.mobileLayout),
    };
  } catch {
    return DEFAULT_HUD_SETTINGS;
  }
}

function loadSavedControls(): ControlsConfig {
  try {
    const raw = localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTROLS;
    const parsed = JSON.parse(raw);
    return {
      p1: { ...DEFAULT_CONTROLS.p1, ...(parsed.p1 || {}) },
      p2: { ...DEFAULT_CONTROLS.p2, ...(parsed.p2 || {}) },
    };
  } catch {
    return DEFAULT_CONTROLS;
  }
}

function readLocalGuestInput(
  keys: Record<string, boolean>,
  controls: ControlsConfig,
  touch: TouchInputState
): TouchInputState {
  let x = touch.x || 0;
  let y = touch.y || 0;
  const p1 = controls.p1;
  const p2 = controls.p2;
  if (keys[p1.left] || keys[p2.left]) x -= 1;
  if (keys[p1.right] || keys[p2.right]) x += 1;
  if (keys[p1.up] || keys[p2.up]) y -= 1;
  if (keys[p1.down] || keys[p2.down]) y += 1;
  const isP1Bound = (k: string) =>
    Object.values(p1).includes(k);
  const dash = Boolean(touch.dash || keys[p1.dash] || keys[p2.dash]);
  const ability = Boolean(touch.ability || keys[p1.ability] || keys[p2.ability]);
  const skill2 = Boolean(touch.skill2 || keys[p1.skill2] || keys[p2.skill2] || (!isP1Bound('2') && keys['2']));
  const skill3 = Boolean(touch.skill3 || keys[p1.skill3] || keys[p2.skill3] || (!isP1Bound('3') && keys['3']));
  const skill4 = Boolean(touch.skill4 || keys[p1.skill4] || keys[p2.skill4] || (!isP1Bound('4') && keys['4']));
  const usePotion = Boolean(touch.usePotion || keys[p1.potion] || keys[p2.potion] || (!isP1Bound('h') && keys['h']));
  return {
    x: Math.max(-1, Math.min(1, x)),
    y: Math.max(-1, Math.min(1, y)),
    dash,
    ability,
    skill2,
    skill3,
    skill4,
    usePotion,
  };
}

function computeMouseAimAngle(
  canvas: HTMLCanvasElement | null,
  rt: GameRuntime | null | undefined,
  playerId: PlayerId,
  mousePos: { x: number; y: number } | null,
  hudSettings?: HudSettings
): number | undefined {
  if (!canvas || !rt || !mousePos) return undefined;
  const p = rt.players.find((pl) => pl.id === playerId && pl.state === 'alive');
  if (!p) return undefined;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return undefined;
  const cam = getEffectiveCamera(rt, playerId, hudSettings);
  const zoom = cam.zoom > 0 ? cam.zoom : 1;
  const canvasX = ((mousePos.x - rect.left) / rect.width) * canvas.width;
  const canvasY = ((mousePos.y - rect.top) / rect.height) * canvas.height;
  const worldX = cam.x + (canvasX - canvas.width / 2) / zoom;
  const worldY = cam.y + (canvasY - canvas.height / 2) / zoom;
  return Math.atan2(worldY - (p.y + p.size / 2), worldX - (p.x + p.size / 2));
}

export default function App() {
  const initialRoomFromUrl = useRef<string | null>(getInitialRoomCodeFromUrl());
  const hasInternet = useOnlineStatus();

  const [screen, setScreen] = useState<AppScreen>(() =>
    initialRoomFromUrl.current ? 'HERO_SETUP' : 'INTRO'
  );
  const [difficulty, setDifficulty] = useState<DifficultyKey>('medium');
  const [mode, setMode] = useState<GameMode>('campaign');
  const [coopMode, setCoopMode] = useState<CoopMode>(() =>
    initialRoomFromUrl.current ? 'online' : 'solo'
  );
  const [onlineLobbyRole, setOnlineLobbyRole] = useState<'host' | 'guest'>(() =>
    initialRoomFromUrl.current ? 'guest' : 'host'
  );
  const [roomCode, setRoomCode] = useState<string>('');
  const [joinInput, setJoinInput] = useState<string>(initialRoomFromUrl.current || '');
  const [onlineStatus, setOnlineStatus] = useState<OnlineConnectionStatus>('idle');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [pausedBy, setPausedBy] = useState<PlayerId | undefined>(undefined);
  const [disconnectModal, setDisconnectModal] = useState<{ isHost: boolean } | null>(null);
  const [optimizeConnection, setOptimizeConnection] = useState<boolean>(() => {
    try {
      return localStorage.getItem(NET_OPT_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [savedCheckpoint, setSavedCheckpoint] = useState<OnlineCampaignCheckpoint | null>(() =>
    loadOnlineCheckpoint()
  );
  const [rejoinRoomHint, setRejoinRoomHint] = useState<{
    code: string;
    mode: GameMode;
    difficulty: DifficultyKey;
  } | null>(() => loadRejoinRoomHint());

  const [localPlayerId, setLocalPlayerId] = useState<PlayerId>(1);
  const [localReady, setLocalReady] = useState<boolean>(false);
  const [localPlayerName, setLocalPlayerName] = useState<string>(() =>
    loadSavedName(PLAYER_NAME_STORAGE_KEY, 'Player')
  );
  const [p2LocalName, setP2LocalName] = useState<string>(() =>
    loadSavedName(P2_NAME_STORAGE_KEY, 'Partner')
  );
  const [connectedGuestIds, setConnectedGuestIds] = useState<PlayerId[]>([]);
  const [guestConfigs, setGuestConfigs] = useState<
    Record<
      number,
      {
        colorHex: string;
        heroClass: HeroClassId;
        weaponId?: WeaponClassId;
        ready: boolean;
        playerName?: string;
        cosmeticId?: CosmeticId | null;
        skillEffectId?: SkillEffectId | null;
      }
    >
  >({});
  const [guestLobbyRoster, setGuestLobbyRoster] = useState<LobbyPlayerInfo[]>([]);
  const [pingByPlayer, setPingByPlayer] = useState<Record<number, number | null>>({ 1: 0 });

  const [playerColors, setPlayerColors] = useState<Record<number, ColorOption>>({
    1: COLOR_OPTIONS[0],
    2: COLOR_OPTIONS[1],
    3: COLOR_OPTIONS[2],
    4: COLOR_OPTIONS[3],
    5: COLOR_OPTIONS[4],
  });
  const [playerClasses, setPlayerClasses] = useState<Record<number, HeroClassId>>({
    1: 'ronin',
    2: 'phantom',
    3: 'vanguard',
    4: 'volt',
    5: 'ronin',
  });
  const [playerWeapons, setPlayerWeapons] = useState<Record<number, WeaponClassId>>({
    1: 'warrior_greatsword',
    2: 'assassin_blades',
    3: 'tank_shield',
    4: 'holy_staff',
    5: 'ranger_bow',
  });
  const [localModalPid, setLocalModalPid] = useState<PlayerId>(1);

  const [controls, setControls] = useState<ControlsConfig>(loadSavedControls);
  const [hudSettings, setHudSettings] = useState<HudSettings>(loadSavedHudSettings);
  const [soulsProfile, setSoulsProfile] = useState<SoulsProfile>(loadSoulsProfile);
  const [accountUser, setAccountUser] = useState<{ uid: string; displayName: string } | null>(null);
  const [accountSyncStatus, setAccountSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountNeedsProviderEnable, setAccountNeedsProviderEnable] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const pendingAuthNameRef = useRef<string | null>(null);
  const [cloudStats, setCloudStats] = useState<{
    bestScore: number;
    highestFloor: number;
    totalRuns: number;
  } | null>(null);
  const [showSoulShopModal, setShowSoulShopModal] = useState(false);
  const [partyResetSignal, setPartyResetSignal] = useState(0);
  const [optimizingState, setOptimizingState] = useState<{
    active: boolean;
    step: string;
    progress: number;
  } | null>(null);
  const [cheats, setCheats] = useState<CheatsConfig>(DEFAULT_CHEATS);
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showCheatsModal, setShowCheatsModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [activeChestId, setActiveChestId] = useState<number | null>(null);
  const [extractedLootSold, setExtractedLootSold] = useState(false);
  const [showUpdatesModal, setShowUpdatesModal] = useState(false);
  const [showSuggestionsModal, setShowSuggestionsModal] = useState(false);
  const [showCreditsModal, setShowCreditsModal] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomInfo[]>([]);
  const [isPublicRoom, setIsPublicRoom] = useState(true);
  const roomDirectoryRef = useRef<RoomDirectoryClient | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => loadSavedAudioSettings().isMuted);
  const [musicVol, setMusicVol] = useState<number>(() => loadSavedAudioSettings().musicVol);
  const [sfxVol, setSfxVol] = useState<number>(() => loadSavedAudioSettings().sfxVol);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(loadLeaderboard);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [boonDraftState, setBoonDraftState] = useState<{
    clearedStage: StageKey;
    nextStage: StageKey;
    choices: BoonDef[];
  } | null>(null);
  const [transitionTarget, setTransitionTarget] = useState<StageKey | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null);
  const [menuAudioBlocked, setMenuAudioBlocked] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(loadSavedMobileMode);
  const [mobileCustomizerOpen, setMobileCustomizerOpen] = useState(false);

  const handleToggleTouchControls = useCallback(() => {
    setShowTouchControls((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MOBILE_MODE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const numPlayers: number =
    coopMode === 'solo'
      ? 1
      : coopMode === 'local'
      ? 2
      : onlineLobbyRole === 'host'
      ? 1 + connectedGuestIds.length
      : Math.max(1, guestLobbyRoster.filter((r) => r.connected).length);
  const activeOnlineRole: OnlineRole = coopMode === 'online' ? onlineLobbyRole : 'none';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const canvasForCtxRef = useRef<HTMLCanvasElement | null>(null);
  const runtimeRef = useRef<GameRuntime | null>(null);
  const guestDisplayRtRef = useRef<GameRuntime | null>(null);
  const guestFloorCacheRef = useRef<GuestFloorMapCache | null>(null);
  const hostSentFloorRevRef = useRef<number>(-1);
  const latestGuestSnapRef = useRef<SyncedRuntimeSnapshot | null>(null);
  const guestSnapSeqRef = useRef<number>(0);
  const guestAppliedSeqRef = useRef<number>(0);
  const remoteInputsRef = useRef<Record<number, TouchInputState>>({});
  const remoteActionLatchRef = useRef<
    Record<number, { dash?: boolean; ability?: boolean; skill2?: boolean; skill3?: boolean; skill4?: boolean; usePotion?: boolean }>
  >({});
  const pendingSfxRef = useRef<SfxSyncEvent[]>([]);

  const keysRef = useRef<Record<string, boolean>>({});
  const touchInputRef = useRef<TouchInputState>({
    x: 0,
    y: 0,
    dash: false,
    ability: false,
    skill2: false,
    skill3: false,
    skill4: false,
  });
  const mobileSkillAimRef = useRef<MobileSkillAimState | null>(null);
  const mobileCastPulseRef = useRef<{ slot: 1 | 2 | 3 | 4; aimAngle?: number } | null>(null);
  const controlsRef = useRef<ControlsConfig>(controls);
  const screenRef = useRef<AppScreen>(screen);
  const coopModeRef = useRef<CoopMode>(coopMode);
  const activeOnlineRoleRef = useRef<OnlineRole>(activeOnlineRole);
  const difficultyRef = useRef<DifficultyKey>(difficulty);
  const modeRef = useRef<GameMode>(mode);
  const playerClassesRef = useRef(playerClasses);
  const playerWeaponsRef = useRef(playerWeapons);
  const playerColorsRef = useRef(playerColors);
  const localModalPidRef = useRef<PlayerId>(localModalPid);
  const localPlayerIdRef = useRef<PlayerId>(localPlayerId);
  const localReadyRef = useRef<boolean>(localReady);
  const localPlayerNameRef = useRef<string>(localPlayerName);
  const guestConfigsRef = useRef(guestConfigs);
  const pingByPlayerRef = useRef(pingByPlayer);
  const showInventoryModalRef = useRef(showInventoryModal);
  const showShopModalRef = useRef(showShopModal);
  const activeChestIdRef = useRef<number | null>(activeChestId);
  const prevNearbyChestOpenedRef = useRef<Record<number, boolean>>({});
  const hudRef = useRef<HudSnapshot | null>(hud);
  const optimizeConnectionRef = useRef<boolean>(optimizeConnection);
  const roomCodeRef = useRef<string>(roomCode);
  const lastRoomCodeRef = useRef<string>('');
  const lastSavedCheckpointSigRef = useRef<string>('');
  const disconnectModalRef = useRef<{ isHost: boolean } | null>(disconnectModal);
  const boonDraftStateRef = useRef(boonDraftState);
  const transitionTargetRef = useRef(transitionTarget);
  const pausedByRef = useRef(pausedBy);
  const hudSettingsRef = useRef<HudSettings>(hudSettings);
  const mouseClientRef = useRef<{ x: number; y: number } | null>(null);
  const soulsProfileRef = useRef<SoulsProfile>(soulsProfile);
  const runRewardedRef = useRef<boolean>(false);
  const accountUserRef = useRef<{ uid: string; displayName: string } | null>(null);
  const cloudSyncReadyRef = useRef<boolean>(false);
  const cloudStatsRef = useRef<{ bestScore: number; highestFloor: number }>({
    bestScore: 0,
    highestFloor: 0,
  });
  const countedChestIdsRef = useRef<Set<number>>(new Set());
  const pvpStandingsRef = useRef<Record<number, PvpPlayerStanding>>({});
  const pvpEndBroadcastedRef = useRef<boolean>(false);
  const lastPvpSyncSentRef = useRef<number>(0);

  useEffect(() => {
    hudSettingsRef.current = hudSettings;
  }, [hudSettings]);

  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const updatePos = (e: MouseEvent) => {
      mouseClientRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', updatePos, { passive: true });
    window.addEventListener('mousedown', updatePos, { passive: true });
    return () => {
      window.removeEventListener('mousemove', updatePos);
      window.removeEventListener('mousedown', updatePos);
    };
  }, [screen]);

  useEffect(() => {
    soulsProfileRef.current = soulsProfile;
  }, [soulsProfile]);

  const syncCloudAccountNow = useCallback(async (overrideSouls?: SoulsProfile) => {
    const user = accountUserRef.current;
    if (!user || !cloudSyncReadyRef.current || !isFirebaseConfigured) return;
    const sp = overrideSouls ?? soulsProfileRef.current;
    setAccountSyncStatus('syncing');
    try {
      const savedCloud = await saveCloudAccountProfile(user.uid, {
        uid: user.uid,
        displayName: localPlayerNameRef.current.trim() || user.displayName || 'Slayer',
        souls: sp.souls,
        unlockedCosmetics: sp.unlockedCosmetics,
        equippedCosmetic: sp.equippedCosmetic,
        unlockedSkillEffects: sp.unlockedSkillEffects,
        equippedSkillEffect: sp.equippedSkillEffect,
        totalRuns: sp.totalRuns,
        totalChestsOpened: sp.totalChestsOpened,
        bestScore: cloudStatsRef.current.bestScore,
        highestFloor: cloudStatsRef.current.highestFloor,
        preferredHeroClass: playerClassesRef.current[1] || 'ronin',
        preferredWeaponId: playerWeaponsRef.current[1] || 'warrior_greatsword',
      });
      setCloudStats({
        bestScore: savedCloud.bestScore,
        highestFloor: savedCloud.highestFloor,
        totalRuns: savedCloud.totalRuns,
      });
      setAccountError(null);
      setAccountSyncStatus('synced');
    } catch {
      setAccountSyncStatus('error');
      setAccountError('Could not save progress to cloud.');
    }
  }, []);

  const handleUpdateSoulsProfile = useCallback(
    (next: SoulsProfile) => {
      const saved = saveSoulsProfile(next);
      soulsProfileRef.current = saved;
      setSoulsProfile(saved);
      if (accountUserRef.current && cloudSyncReadyRef.current) {
        setCloudStats((prev) =>
          prev
            ? {
                ...prev,
                totalRuns: saved.totalRuns,
                bestScore: cloudStatsRef.current.bestScore,
                highestFloor: cloudStatsRef.current.highestFloor,
              }
            : prev
        );
        void syncCloudAccountNow(saved);
      }
    },
    [syncCloudAccountNow]
  );

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = subscribeToAuth(async (firebaseUser: User | null) => {
      if (cancelled) return;
      if (!firebaseUser) {
        cloudSyncReadyRef.current = false;
        accountUserRef.current = null;
        setAccountUser(null);
        setCloudStats(null);
        setAccountSyncStatus('idle');
        return;
      }

      setAccountSyncStatus('syncing');
      setAccountError(null);
      try {
        const localBest = leaderboard.reduce((m, entry) => Math.max(m, entry.score || 0), 0);
        const preferredName = pendingAuthNameRef.current || localPlayerNameRef.current;
        pendingAuthNameRef.current = null;
        const cloud = await loadOrMergeCloudAccount(firebaseUser, {
          soulsProfile: soulsProfileRef.current,
          displayName: preferredName,
          preferredHeroClass: playerClassesRef.current[1] || 'ronin',
          preferredWeaponId: playerWeaponsRef.current[1] || 'warrior_greatsword',
          bestScore: Math.max(localBest, cloudStatsRef.current.bestScore),
          highestFloor: cloudStatsRef.current.highestFloor,
        });
        if (cancelled) return;

        const nextSouls: SoulsProfile = {
          souls: cloud.souls,
          unlockedCosmetics: cloud.unlockedCosmetics,
          equippedCosmetic: cloud.equippedCosmetic,
          unlockedSkillEffects: cloud.unlockedSkillEffects,
          equippedSkillEffect: cloud.equippedSkillEffect,
          totalRuns: cloud.totalRuns,
          totalChestsOpened: cloud.totalChestsOpened,
        };
        const savedLocal = saveSoulsProfile(nextSouls);
        soulsProfileRef.current = savedLocal;
        setSoulsProfile(savedLocal);

        cloudStatsRef.current = {
          bestScore: cloud.bestScore,
          highestFloor: cloud.highestFloor,
        };
        setCloudStats({
          bestScore: cloud.bestScore,
          highestFloor: cloud.highestFloor,
          totalRuns: cloud.totalRuns,
        });

        const curName = localPlayerNameRef.current.trim();
        if (!curName || curName === 'Player' || curName === 'Player 1') {
          const nextName = cloud.displayName.slice(0, 14);
          setLocalPlayerName(nextName);
          localPlayerNameRef.current = nextName;
          try {
            localStorage.setItem(PLAYER_NAME_STORAGE_KEY, nextName);
          } catch {
            // ignore storage errors
          }
        }
        setPlayerClasses((prev) => ({ ...prev, 1: cloud.preferredHeroClass }));
        setPlayerWeapons((prev) => ({ ...prev, 1: cloud.preferredWeaponId }));

        const userSummary = { uid: cloud.uid, displayName: cloud.displayName };
        accountUserRef.current = userSummary;
        setAccountUser(userSummary);
        cloudSyncReadyRef.current = true;
        setAccountSyncStatus('synced');
        setAccountNeedsProviderEnable(false);
        setShowAccountModal(false);
      } catch {
        if (cancelled) return;
        pendingAuthNameRef.current = null;
        cloudSyncReadyRef.current = false;
        setAccountSyncStatus('error');
        setAccountError('Could not load cloud save. Try logging in again.');
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
    // Subscribe once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!accountUser || !cloudSyncReadyRef.current) return;
    const timer = window.setTimeout(() => {
      void syncCloudAccountNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [accountUser, localPlayerName, playerClasses, playerWeapons, syncCloudAccountNow]);

  const handleLoginInGame = useCallback(async (identifier: string, password: string): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAccountSyncStatus('idle');
      setAccountError('Wi-Fi or internet connection required to log in.');
      setAccountNeedsProviderEnable(false);
      return false;
    }
    setAccountError(null);
    setAccountNeedsProviderEnable(false);
    setAccountSyncStatus('syncing');
    try {
      const { displayName } = resolveInGameAuthCredentials(identifier);
      pendingAuthNameRef.current = displayName;
      await loginInGameAccount(identifier, password);
      return true;
    } catch (err: unknown) {
      pendingAuthNameRef.current = null;
      const formatted = formatInGameAuthError(err);
      setAccountSyncStatus('error');
      setAccountError(formatted.message);
      setAccountNeedsProviderEnable(formatted.needsProviderEnable);
      return false;
    }
  }, []);

  const handleRegisterInGame = useCallback(async (identifier: string, password: string): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAccountSyncStatus('idle');
      setAccountError('Wi-Fi or internet connection required to create an account.');
      setAccountNeedsProviderEnable(false);
      return false;
    }
    setAccountError(null);
    setAccountNeedsProviderEnable(false);
    setAccountSyncStatus('syncing');
    try {
      const { displayName } = resolveInGameAuthCredentials(identifier);
      pendingAuthNameRef.current = displayName;
      await registerInGameAccount(identifier, password);
      return true;
    } catch (err: unknown) {
      pendingAuthNameRef.current = null;
      const formatted = formatInGameAuthError(err);
      setAccountSyncStatus('error');
      setAccountError(formatted.message);
      setAccountNeedsProviderEnable(formatted.needsProviderEnable);
      return false;
    }
  }, []);

  const handleSignOutAccount = useCallback(async () => {
    setAccountError(null);
    cloudSyncReadyRef.current = false;
    accountUserRef.current = null;
    setLastSyncedUid(null);
    try {
      await signOutAccount();
    } catch {
      // continue local reset even if remote signout had transient error
    }
    const blankProfile: SoulsProfile = {
      souls: 0,
      unlockedCosmetics: [],
      equippedCosmetic: null,
      unlockedSkillEffects: [],
      equippedSkillEffect: null,
      totalRuns: 0,
      totalChestsOpened: 0,
    };
    const saved = saveSoulsProfile(blankProfile);
    soulsProfileRef.current = saved;
    setSoulsProfile(saved);
    cloudStatsRef.current = { bestScore: 0, highestFloor: 0 };
    setCloudStats(null);
    setAccountUser(null);
    setAccountSyncStatus('idle');
  }, []);

  useEffect(() => {
    localPlayerNameRef.current = localPlayerName;
  }, [localPlayerName]);

  useEffect(() => {
    showInventoryModalRef.current = showInventoryModal;
  }, [showInventoryModal]);

  useEffect(() => {
    showShopModalRef.current = showShopModal;
  }, [showShopModal]);

  useEffect(() => {
    activeChestIdRef.current = activeChestId;
  }, [activeChestId]);

  useEffect(() => {
    hudRef.current = hud;
  }, [hud]);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      setShowInventoryModal(false);
      setShowShopModal(false);
      setActiveChestId(null);
      activeChestIdRef.current = null;
      setMobileCustomizerOpen(false);
    }
  }, [screen]);

  const onlineSessionRef = useRef<OnlineSession | null>(null);
  const stageTransitionTimerRef = useRef<number | null>(null);
  const fullscreenNoteTimerRef = useRef<number | null>(null);
  const optimizeTimersRef = useRef<number[]>([]);
  const runHostOptimizeRef = useRef<(initiatorId?: PlayerId) => void>(() => {});
  const hostMessageHandlerRef = useRef<(msg: OnlineMessage, fromPlayerId: PlayerId) => void>(() => {});
  const guestMessageHandlerRef = useRef<(msg: OnlineMessage, fromPlayerId: PlayerId) => void>(() => {});

  useEffect(() => {
    controlsRef.current = controls;
  }, [controls]);

  useEffect(() => {
    coopModeRef.current = coopMode;
  }, [coopMode]);

  useEffect(() => {
    activeOnlineRoleRef.current = activeOnlineRole;
  }, [activeOnlineRole]);

  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    playerClassesRef.current = playerClasses;
  }, [playerClasses]);

  useEffect(() => {
    playerWeaponsRef.current = playerWeapons;
  }, [playerWeapons]);

  useEffect(() => {
    playerColorsRef.current = playerColors;
  }, [playerColors]);

  useEffect(() => {
    localModalPidRef.current = localModalPid;
  }, [localModalPid]);

  useEffect(() => {
    localPlayerIdRef.current = localPlayerId;
  }, [localPlayerId]);

  useEffect(() => {
    localReadyRef.current = localReady;
  }, [localReady]);

  useEffect(() => {
    guestConfigsRef.current = guestConfigs;
  }, [guestConfigs]);

  useEffect(() => {
    pingByPlayerRef.current = pingByPlayer;
  }, [pingByPlayer]);

  useEffect(() => {
    optimizeConnectionRef.current = optimizeConnection;
  }, [optimizeConnection]);

  useEffect(() => {
    roomCodeRef.current = roomCode;
    if (roomCode) lastRoomCodeRef.current = roomCode;
  }, [roomCode]);

  useEffect(() => {
    disconnectModalRef.current = disconnectModal;
  }, [disconnectModal]);

  useEffect(() => {
    boonDraftStateRef.current = boonDraftState;
  }, [boonDraftState]);

  useEffect(() => {
    transitionTargetRef.current = transitionTarget;
  }, [transitionTarget]);

  useEffect(() => {
    pausedByRef.current = pausedBy;
  }, [pausedBy]);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      if (fullscreenNoteTimerRef.current) window.clearTimeout(fullscreenNoteTimerRef.current);
    };
  }, []);

  const showFullscreenNotice = useCallback((msg: string) => {
    setFullscreenNote(msg);
    if (fullscreenNoteTimerRef.current) window.clearTimeout(fullscreenNoteTimerRef.current);
    fullscreenNoteTimerRef.current = window.setTimeout(() => {
      setFullscreenNote(null);
    }, 4500);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    setFullscreenNote(null);
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (rootEl.requestFullscreen) await rootEl.requestFullscreen();
        else if (rootEl.webkitRequestFullscreen) await rootEl.webkitRequestFullscreen();
        else showFullscreenNotice('Fullscreen not supported here — try Add to Home Screen on iOS.');
      }
    } catch {
      showFullscreenNotice('Fullscreen blocked by browser or embedded frame.');
    }
  }, [showFullscreenNotice]);

  useEffect(() => {
    return soundEngine.onMenuAutoplayChange(setMenuAudioBlocked);
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    if (
      screen === 'INTRO' ||
      screen === 'LANDING' ||
      screen === 'TITLE_MENU' ||
      screen === 'HERO_SETUP'
    ) {
      soundEngine.playMenuMusic();
    } else {
      soundEngine.stopMenuMusic(true);
    }
  }, [screen]);

  useEffect(() => {
    if (
      screen !== 'INTRO' &&
      screen !== 'LANDING' &&
      screen !== 'TITLE_MENU' &&
      screen !== 'HERO_SETUP'
    ) {
      return;
    }
    const handleFirstInteraction = () => {
      soundEngine.unlock();
    };
    window.addEventListener('click', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
    return () => {
      window.removeEventListener('click', handleFirstInteraction, { capture: true });
      window.removeEventListener('touchend', handleFirstInteraction, { capture: true });
      window.removeEventListener('pointerdown', handleFirstInteraction, { capture: true });
      window.removeEventListener('keydown', handleFirstInteraction, { capture: true });
    };
  }, [screen]);

  const handleSavePlayerName = useCallback((val: string) => {
    const trimmed = val.slice(0, 14);
    setLocalPlayerName(trimmed);
    localPlayerNameRef.current = trimmed;
    try {
      localStorage.setItem(PLAYER_NAME_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSaveP2LocalName = useCallback((val: string) => {
    const trimmed = val.slice(0, 14);
    setP2LocalName(trimmed);
    try {
      localStorage.setItem(P2_NAME_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSaveControls = useCallback((next: ControlsConfig) => {
    setControls(next);
    try {
      localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleResetControls = useCallback(() => {
    handleSaveControls({
      p1: { ...DEFAULT_CONTROLS.p1 },
      p2: { ...DEFAULT_CONTROLS.p2 },
    });
  }, [handleSaveControls]);

  const handleChangeHudSettings = useCallback((next: HudSettings) => {
    const normalized: HudSettings = {
      ...next,
      mobileLayout: normalizeMobileLayout(next.mobileLayout),
    };
    setHudSettings(normalized);
    try {
      localStorage.setItem(HUD_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleResetPartyPos = useCallback(() => {
    setPartyResetSignal((n) => n + 1);
  }, []);

  useEffect(() => {
    soundEngine.setMusicVolume(musicVol);
    soundEngine.setSfxVolume(sfxVol);
    soundEngine.setMuted(isMuted);
    // Sync initial audio settings once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearOptimizeTimers = useCallback(() => {
    optimizeTimersRef.current.forEach((id) => window.clearTimeout(id));
    optimizeTimersRef.current = [];
  }, []);

  const destroyOnlineSession = useCallback((preserveMidRun = false) => {
    clearOptimizeTimers();
    setOptimizingState(null);
    if (onlineSessionRef.current) {
      onlineSessionRef.current.destroy();
      onlineSessionRef.current = null;
    }
    if (!preserveMidRun && roomCodeRef.current) {
      roomDirectoryRef.current?.unpublishRoom(roomCodeRef.current);
    }
    soundEngine.setSfxBroadcastHook(null);
    pendingSfxRef.current = [];
    remoteInputsRef.current = {};
    if (!preserveMidRun) {
      latestGuestSnapRef.current = null;
      guestSnapSeqRef.current = 0;
      guestAppliedSeqRef.current = 0;
      releaseGuestNetState(guestDisplayRtRef.current);
      guestDisplayRtRef.current = null;
      guestFloorCacheRef.current = null;
      hostSentFloorRevRef.current = -1;
      remoteActionLatchRef.current = {};
      setConnectedGuestIds([]);
      setGuestConfigs({});
      setGuestLobbyRoster([]);
      setLocalReady(false);
      setLocalPlayerId(1);
      setPingByPlayer({ 1: 0 });
      setOnlineStatus('idle');
      setOnlineError(null);
      setPausedBy(undefined);
      setDisconnectModal(null);
    }
  }, [clearOptimizeTimers]);

  const handleOptimizeConnection = useCallback(() => {
    const next = !optimizeConnectionRef.current;
    optimizeConnectionRef.current = next;
    setOptimizeConnection(next);
    try {
      localStorage.setItem(NET_OPT_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }

    const session = onlineSessionRef.current;
    if (session) {
      session.setLowBandwidth(next);
      session.reopenStream();
      if (session.getRole() === 'host' && runtimeRef.current && session.isConnected()) {
        const rt = runtimeRef.current;
        if (rt.isOnlineCampaign) {
          const fm = buildFloorMapSnapshot(rt);
          if (fm) {
            hostSentFloorRevRef.current = rt.floorMapRev;
            session.send({ type: 'floor_sync', rev: rt.floorMapRev, stage: rt.stage, floorMap: fm });
          }
        }
        const sfx = pendingSfxRef.current.splice(0);
        session.send({ type: 'sync', snap: serializeRuntimeForSync(rt, next), sfx });
      }
    }
    showFullscreenNotice(
      next
        ? 'Optimize Connection ON: Low-ping packet compression & stream refresh applied.'
        : 'Optimize Connection OFF: Standard full-VFX sync restored.'
    );
  }, [showFullscreenNotice]);

  useEffect(() => {
    return () => {
      clearOptimizeTimers();
      if (stageTransitionTimerRef.current) window.clearTimeout(stageTransitionTimerRef.current);
      if (onlineSessionRef.current) onlineSessionRef.current.destroy();
      soundEngine.setSfxBroadcastHook(null);
    };
  }, [clearOptimizeTimers]);

  const broadcastScreenMessage = useCallback(
    (msg: Extract<OnlineMessage, { type: 'screen' }>) => {
      if (activeOnlineRoleRef.current === 'host' && onlineSessionRef.current?.isConnected()) {
        onlineSessionRef.current.send(msg);
      }
    },
    []
  );

  const runHostOptimizeSequence = useCallback(
    (initiatorId: PlayerId = 1) => {
      clearOptimizeTimers();
      optimizeConnectionRef.current = true;
      setOptimizeConnection(true);
      try {
        localStorage.setItem(NET_OPT_STORAGE_KEY, '1');
      } catch {
        // ignore
      }

      setShowControlsModal(false);
      setPausedBy(initiatorId);
      setScreen('PAUSED');
      const session = onlineSessionRef.current;
      if (session?.isConnected()) {
        session.send({ type: 'screen', screen: 'PAUSED', pausedBy: initiatorId });
      }

      const pushProgress = (active: boolean, step: string, progress: number) => {
        setOptimizingState(active ? { active: true, step, progress } : null);
        if (session?.isConnected()) {
          session.send({ type: 'optimize_progress', active, step, progress, initiatorId });
        }
      };

      pendingSfxRef.current = [];
      remoteInputsRef.current = {};
      if (session) {
        session.setLowBandwidth(true);
      }
      pushProgress(true, 'Pausing match & flushing WebRTC buffers...', 22);

      const t1 = window.setTimeout(() => {
        if (onlineSessionRef.current) {
          onlineSessionRef.current.reopenStream();
        }
        pushProgress(true, 'Rebuilding peer stream channels...', 54);
      }, 460);

      const t2 = window.setTimeout(() => {
        if (onlineSessionRef.current) {
          onlineSessionRef.current.burstPing();
        }
        pushProgress(true, 'Measuring party latency & calibrating ping...', 80);
      }, 1020);

      const t3 = window.setTimeout(() => {
        const rt = runtimeRef.current;
        const activeSess = onlineSessionRef.current;
        if (rt && activeSess?.isConnected()) {
          rt.pingByPlayer = activeSess.getPingByPlayer();
          if (rt.isOnlineCampaign) {
            const fm = buildFloorMapSnapshot(rt);
            if (fm) {
              hostSentFloorRevRef.current = rt.floorMapRev;
              activeSess.send({ type: 'floor_sync', rev: rt.floorMapRev, stage: rt.stage, floorMap: fm });
            }
          }
          activeSess.send({
            type: 'sync',
            snap: serializeRuntimeForSync(rt, true),
            sfx: [],
          });
        }
        pushProgress(true, 'Clean authoritative snapshot synchronized!', 100);
      }, 1620);

      const t4 = window.setTimeout(() => {
        pushProgress(false, 'Complete', 100);
      }, 2120);

      optimizeTimersRef.current = [t1, t2, t3, t4];
    },
    [clearOptimizeTimers]
  );

  useEffect(() => {
    runHostOptimizeRef.current = runHostOptimizeSequence;
  }, [runHostOptimizeSequence]);

  const handleOptimizeAllConnections = useCallback(() => {
    const role = activeOnlineRoleRef.current;
    if (role === 'guest') {
      clearOptimizeTimers();
      optimizeConnectionRef.current = true;
      setOptimizeConnection(true);
      try {
        localStorage.setItem(NET_OPT_STORAGE_KEY, '1');
      } catch {
        // ignore
      }
      setShowControlsModal(false);
      const sess = onlineSessionRef.current;
      if (sess) {
        sess.setLowBandwidth(true);
        sess.reopenStream();
        sess.send({ type: 'cmd', action: 'optimize_all' });
      }
      setOptimizingState({ active: true, step: 'Requesting party connection optimization...', progress: 18 });
      const fallbackDone = window.setTimeout(() => {
        setOptimizingState(null);
      }, 3600);
      optimizeTimersRef.current = [fallbackDone];
      return;
    }

    if (role === 'host') {
      runHostOptimizeSequence(1);
      return;
    }

    // Offline solo / local: flush transient VFX and refresh runtime
    clearOptimizeTimers();
    setShowControlsModal(false);
    setPausedBy(undefined);
    setScreen('PAUSED');
    setOptimizingState({ active: true, step: 'Flushing FX & frame buffers...', progress: 48 });
    const rt = runtimeRef.current;
    if (rt) {
      rt.dustParticles = [];
      rt.slashArcs = [];
      rt.floatingTexts = [];
    }
    const t1 = window.setTimeout(() => {
      setOptimizingState({ active: true, step: 'Simulation state optimized!', progress: 100 });
    }, 620);
    const t2 = window.setTimeout(() => {
      setOptimizingState(null);
    }, 1050);
    optimizeTimersRef.current = [t1, t2];
  }, [clearOptimizeTimers, runHostOptimizeSequence]);

  const finalizeRun = useCallback(
    (rt: GameRuntime, victory: boolean) => {
      if (rt.isOnlineCampaign && activeOnlineRoleRef.current === 'host') {
        clearOnlineCheckpoint();
        setSavedCheckpoint(null);
        lastSavedCheckpointSigRef.current = '';
      }
      const cheated = rt.cheatsUsed || Object.values(rt.cheats).some(Boolean);
      const bossesDefeated = Math.max(0, rt.bossesDefeatedCount || 0);
      const award = computeRunSoulsAward({
        difficulty: rt.difficulty,
        mode: rt.mode,
        bossesDefeated,
        score: Math.round(rt.score),
        kills: rt.kills,
        grazes: rt.grazes,
        maxCombo: rt.maxCombo,
        roomDepth: rt.roomDepth,
        victory,
        cheated,
      });

      const extracted = Boolean(rt.extracted);
      const isExtractedOrVictory = victory || extracted;
      const extractionMult = extracted
        ? Math.max(0.1, Math.min(1, rt.extractionLootMultiplier ?? 1))
        : 1;
      const extractionYieldPct = extracted ? Math.round(extractionMult * 100) : undefined;
      const finalSoulsEarned =
        !cheated && extracted && extractionMult < 1 && award.totalSouls > 0
          ? Math.max(1, Math.round(award.totalSouls * extractionMult))
          : award.totalSouls;

      const extractedLootByPlayer: Record<number, LootItem[]> = {};
      const lostLootByPlayer: Record<number, LootItem[]> = {};
      if (!cheated) {
        for (const pl of rt.players) {
          if (pl.isBot || !pl.lootBag || pl.lootBag.length === 0) continue;
          if (isExtractedOrVictory) {
            extractedLootByPlayer[pl.id] = pl.lootBag.map((it) => ({
              ...it,
              soulValue:
                extracted && extractionMult < 1
                  ? Math.max(1, Math.round(it.soulValue * extractionMult))
                  : it.soulValue,
            }));
          } else {
            lostLootByPlayer[pl.id] = pl.lootBag.map((it) => ({ ...it }));
          }
        }
      }

      const isPvp = rt.mode === 'pvp';
      const playerRecords = buildPlayerMatchRecords(rt);
      let pvpStandings: PvpPlayerStanding[] | undefined;
      let pvpWinnerId: PlayerId | undefined;
      let pvpWinnerName: string | undefined;
      let finalVictory = isExtractedOrVictory;

      if (isPvp) {
        const localSt = buildLocalPvpStanding(rt);
        pvpStandingsRef.current[localSt.playerId] = { ...localSt, finished: true };
        const mergedMap = new Map<number, PvpPlayerStanding>();
        (rt.pvpState?.standings || []).forEach((s) => mergedMap.set(s.playerId, { ...s, finished: true }));
        Object.values(pvpStandingsRef.current).forEach((s) => {
          const prev = mergedMap.get(s.playerId);
          if (!prev || s.points >= prev.points) {
            mergedMap.set(s.playerId, { ...s, finished: true });
          }
        });
        mergedMap.set(localSt.playerId, { ...localSt, finished: true });
        pvpStandings = Array.from(mergedMap.values()).sort((a, b) => b.points - a.points || b.kills - a.kills);
        if (rt.pvpState) {
          rt.pvpState = { ...rt.pvpState, timeRemaining: 0, standings: pvpStandings };
        }
        pvpWinnerId = pvpStandings[0]?.playerId;
        pvpWinnerName = pvpStandings[0]?.name;
        const myPid = activeOnlineRoleRef.current === 'guest' ? localPlayerIdRef.current : 1;
        finalVictory = pvpWinnerId ? pvpWinnerId === myPid : victory;
      }

      const base = {
        victory: finalVictory,
        extracted,
        extractionYieldPct,
        score: Math.round(rt.score),
        elapsedSeconds: rt.elapsedSeconds,
        maxCombo: rt.maxCombo,
        grazes: rt.grazes,
        kills: rt.kills,
        difficulty: rt.difficulty,
        mode: rt.mode,
        numPlayers: isPvp && pvpStandings ? Math.max(1, pvpStandings.length) : rt.numPlayers,
        boons: [...rt.activeBoons],
        cheated,
        bossesDefeated,
        soulsEarned: finalSoulsEarned,
        soulsBreakdown: award.breakdown,
        extractedLootByPlayer: Object.keys(extractedLootByPlayer).length > 0 ? extractedLootByPlayer : undefined,
        lostLootByPlayer: Object.keys(lostLootByPlayer).length > 0 ? lostLootByPlayer : undefined,
        playerRecords,
        pvpWinnerId,
        pvpWinnerName,
        pvpStandings,
      };
      const summary: RunSummary = {
        ...base,
        rank: computeRank(base),
      };

      const finalScore = Math.round(rt.score);
      const reachedFloor = Math.max(1, rt.floorNumber || 1);
      const statsImproved =
        finalScore > cloudStatsRef.current.bestScore ||
        reachedFloor > cloudStatsRef.current.highestFloor;
      cloudStatsRef.current = {
        bestScore: Math.max(cloudStatsRef.current.bestScore, finalScore),
        highestFloor: Math.max(cloudStatsRef.current.highestFloor, reachedFloor),
      };

      if (!runRewardedRef.current) {
        runRewardedRef.current = true;
        if (finalSoulsEarned > 0) {
          const cur = soulsProfileRef.current;
          handleUpdateSoulsProfile({
            ...cur,
            souls: cur.souls + finalSoulsEarned,
            totalRuns: cur.totalRuns + 1,
          });
        } else if (statsImproved && accountUserRef.current && cloudSyncReadyRef.current) {
          void syncCloudAccountNow();
        }
      }

      setExtractedLootSold(false);
      setActiveChestId(null);
      activeChestIdRef.current = null;
      const updatedBoard = saveLeaderboardEntry(summary);
      setLeaderboard(updatedBoard);
      setRunSummary(summary);
      const nextScreen: AppScreen = finalVictory ? 'VICTORY' : 'GAME_OVER';
      setScreen(nextScreen);
      if (isPvp && activeOnlineRoleRef.current === 'host' && onlineSessionRef.current?.isConnected() && pvpStandings) {
        pvpEndBroadcastedRef.current = true;
        onlineSessionRef.current.send(
          {
            type: 'pvp_standings',
            timeRemaining: 0,
            standings: pvpStandings,
            ended: true,
            summary,
          },
          undefined,
          true
        );
      } else if (!isPvp) {
        broadcastScreenMessage({ type: 'screen', screen: nextScreen, summary });
      }
    },
    [broadcastScreenMessage, handleUpdateSoulsProfile, syncCloudAccountNow]
  );

  const launchStageTransition = useCallback(
    (nextStage: StageKey) => {
      if (stageTransitionTimerRef.current) window.clearTimeout(stageTransitionTimerRef.current);
      setTransitionTarget(nextStage);
      setScreen('STAGE_TRANSITION');
      broadcastScreenMessage({
        type: 'screen',
        screen: 'STAGE_TRANSITION',
        transitionTarget: nextStage,
      });

      stageTransitionTimerRef.current = window.setTimeout(() => {
        stageTransitionTimerRef.current = null;
        const rt = runtimeRef.current;
        if (!rt) return;
        transitionToStage(rt, nextStage);
        setTransitionTarget(null);
        setHud(extractHudSnapshot(rt));
        setScreen('PLAYING');
        broadcastScreenMessage({ type: 'screen', screen: 'PLAYING' });
        if (activeOnlineRoleRef.current === 'host' && onlineSessionRef.current?.isConnected()) {
          if (rt.isOnlineCampaign) {
            const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
            if (cp) setSavedCheckpoint(cp);
            const fm = buildFloorMapSnapshot(rt);
            if (fm) {
              hostSentFloorRevRef.current = rt.floorMapRev;
              onlineSessionRef.current.send({
                type: 'floor_sync',
                rev: rt.floorMapRev,
                stage: rt.stage,
                floorMap: fm,
              });
            }
          }
          const sfx = pendingSfxRef.current.splice(0);
          onlineSessionRef.current.send({
            type: 'sync',
            snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
            sfx,
          });
        }
      }, 1850);
    },
    [broadcastScreenMessage]
  );

  const handlePickBoon = useCallback(
    (boon: BoonDef) => {
      const rt = runtimeRef.current;
      if (!rt || !boonDraftState) return;
      applyBoon(rt, boon.id);
      const next = boonDraftState.nextStage;
      setBoonDraftState(null);
      launchStageTransition(next);
    },
    [boonDraftState, launchStageTransition]
  );

  const beginRun = useCallback((resumeFromCheckpoint = false) => {
    if (coopMode === 'online' && typeof navigator !== 'undefined' && !navigator.onLine) {
      setOnlineStatus('error');
      setOnlineError('Wi-Fi or internet connection required for Online Co-op. Play Solo or 2P Local offline.');
      return;
    }
    soundEngine.unlock();
    if (stageTransitionTimerRef.current) {
      window.clearTimeout(stageTransitionTimerRef.current);
      stageTransitionTimerRef.current = null;
    }

    clearRendererCaches();
    const isOnlineHost = coopMode === 'online' && onlineLobbyRole === 'host';
    const isPvpMode = mode === 'pvp';
    const isCampaignMode = mode === 'campaign';
    const isOnlineCampaignCheckpoint = isOnlineHost && isCampaignMode;
    if (isOnlineHost && !isPvpMode) {
      pendingSfxRef.current = [];
      soundEngine.setSfxBroadcastHook((ev) => {
        if (pendingSfxRef.current.length < 32) {
          pendingSfxRef.current.push(ev);
        }
      });
    } else {
      pendingSfxRef.current = [];
      soundEngine.setSfxBroadcastHook(null);
    }

    const guestIds = isOnlineHost ? onlineSessionRef.current?.getConnectedGuestIds() || [] : [];
    const activePlayerIds: PlayerId[] = isPvpMode
      ? [1]
      : isOnlineHost
      ? ([1, ...guestIds] as PlayerId[])
      : coopMode === 'local'
      ? [1, 2]
      : [1];

    const resolvedColors: Record<number, string> = {};
    const resolvedClasses: Record<number, HeroClassId> = {};
    const resolvedWeapons: Record<number, WeaponClassId> = {};
    const resolvedNames: Record<number, string> = {};
    const resolvedCosmetics: Record<number, CosmeticId | null> = {
      1: soulsProfileRef.current.equippedCosmetic,
    };
    const resolvedSkillEffects: Record<number, SkillEffectId | null> = {
      1: soulsProfileRef.current.equippedSkillEffect,
    };
    resolvedNames[1] = localPlayerName.trim() || 'Player 1';
    for (let i = 1; i <= 5; i++) {
      const pid = i as PlayerId;
      resolvedColors[pid] =
        (pid !== 1 && isOnlineHost && guestConfigs[pid]?.colorHex) ||
        playerColors[pid]?.hex ||
        COLOR_OPTIONS[i - 1]?.hex ||
        '#ef4444';
      resolvedClasses[pid] =
        (pid !== 1 && isOnlineHost && guestConfigs[pid]?.heroClass) ||
        playerClasses[pid] ||
        'ronin';
      resolvedWeapons[pid] =
        (pid !== 1 && isOnlineHost && guestConfigs[pid]?.weaponId) ||
        playerWeapons[pid] ||
        'warrior_greatsword';
      if (pid > 1) {
        resolvedNames[pid] = isOnlineHost
          ? guestConfigs[pid]?.playerName?.trim() || `Player ${pid}`
          : pid === 2
          ? p2LocalName.trim() || 'Player 2'
          : `Player ${pid}`;
        if (isOnlineHost) {
          resolvedCosmetics[pid] = guestConfigs[pid]?.cosmeticId ?? null;
          resolvedSkillEffects[pid] = guestConfigs[pid]?.skillEffectId ?? null;
        }
      }
    }

    runRewardedRef.current = false;
    countedChestIdsRef.current.clear();
    setLocalModalPid(1);
    const pvpSeed = isPvpMode ? Math.floor(100000 + Math.random() * 899999) : undefined;
    const pvpDuration = 180;
    const pvpParticipants: PvpPlayerStanding[] | undefined =
      isPvpMode && isOnlineHost && guestIds.length > 0
        ? ([1, ...guestIds] as PlayerId[]).map((pid) => ({
            playerId: pid,
            name: resolvedNames[pid] || `Player ${pid}`,
            color: resolvedColors[pid] || '#ef4444',
            heroClass: resolvedClasses[pid] || 'ronin',
            weapon: 'none' as WeaponId,
            cosmeticId: resolvedCosmetics[pid] ?? null,
            skillEffectId: resolvedSkillEffects[pid] ?? null,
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
            finished: false,
            isBot: false,
          }))
        : undefined;

    pvpStandingsRef.current = {};
    if (pvpParticipants) {
      pvpParticipants.forEach((st) => {
        pvpStandingsRef.current[st.playerId] = { ...st };
      });
    }
    pvpEndBroadcastedRef.current = false;
    lastPvpSyncSentRef.current = 0;

    const cpToUse = resumeFromCheckpoint && isOnlineCampaignCheckpoint ? savedCheckpoint : null;
    const rt = createInitialGameRuntime({
      difficulty: cpToUse ? cpToUse.difficulty : difficulty,
      mode: mode === 'tutorial' ? 'campaign' : mode,
      numPlayers: activePlayerIds.length,
      isOnlineCampaign: isCampaignMode || isPvpMode,
      isLocalCoop: !isPvpMode && coopMode === 'local',
      activePlayerIds,
      localPlayerId: 1,
      playerColors: resolvedColors,
      playerClasses: resolvedClasses,
      playerWeapons: resolvedWeapons,
      playerNames: resolvedNames,
      playerCosmetics: resolvedCosmetics,
      playerSkillEffects: resolvedSkillEffects,
      pvpSeed,
      pvpDuration,
      pvpParticipants,
      cheats: coopMode === 'solo' && !isPvpMode ? cheats : DEFAULT_CHEATS,
    });
    if (cpToUse) {
      applyOnlineCheckpointToRuntime(rt, cpToUse);
    }
    rt.pingByPlayer = isOnlineHost
      ? onlineSessionRef.current?.getPingByPlayer() || { 1: 0 }
      : { 1: 0 };

    runtimeRef.current = rt;
    releaseGuestNetState(guestDisplayRtRef.current);
    guestDisplayRtRef.current = null;
    guestFloorCacheRef.current = null;
    hostSentFloorRevRef.current = -1;
    latestGuestSnapRef.current = null;
    remoteInputsRef.current = {};
    remoteActionLatchRef.current = {};
    keysRef.current = {};
    touchInputRef.current = { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false };
    setBoonDraftState(null);
    setTransitionTarget(null);
    setRunSummary(null);
    setPausedBy(undefined);
    setDisconnectModal(null);
    setActiveChestId(null);
    activeChestIdRef.current = null;
    prevNearbyChestOpenedRef.current = {};
    setExtractedLootSold(false);
    setHud(extractHudSnapshot(rt));
    setScreen('PLAYING');

    if (isOnlineCampaignCheckpoint) {
      const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
      if (cp) setSavedCheckpoint(cp);
      lastSavedCheckpointSigRef.current = `${rt.floorNumber}_${rt.loopLevel}_${rt.bossesDefeatedCount}_${rt.roomDepth}`;
    }

    if (isOnlineHost && onlineSessionRef.current?.isConnected()) {
      onlineSessionRef.current.resetSyncSeq(!isPvpMode);
      if (isPvpMode && pvpParticipants) {
        onlineSessionRef.current.send(
          {
            type: 'pvp_start',
            seed: pvpSeed!,
            durationSeconds: pvpDuration,
            difficulty,
            participants: pvpParticipants,
          },
          undefined,
          true
        );
      } else {
        onlineSessionRef.current.send({ type: 'screen', screen: 'PLAYING' });
        if (rt.isOnlineCampaign) {
          const fm = buildFloorMapSnapshot(rt);
          if (fm) {
            hostSentFloorRevRef.current = rt.floorMapRev;
            onlineSessionRef.current.send({
              type: 'floor_sync',
              rev: rt.floorMapRev,
              stage: rt.stage,
              floorMap: fm,
            });
          }
        }
        const sfx = pendingSfxRef.current.splice(0);
        onlineSessionRef.current.send({
          type: 'sync',
          snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
          sfx,
        });
      }
    }
  }, [coopMode, onlineLobbyRole, difficulty, mode, playerColors, playerClasses, playerWeapons, guestConfigs, cheats, localPlayerName, p2LocalName, savedCheckpoint]);

  const beginTutorial = useCallback(() => {
    soundEngine.unlock();
    soundEngine.setSfxBroadcastHook(null);
    clearRendererCaches();
    releaseGuestNetState(guestDisplayRtRef.current);
    guestDisplayRtRef.current = null;
    latestGuestSnapRef.current = null;
    guestFloorCacheRef.current = null;
    pendingSfxRef.current = [];
    remoteActionLatchRef.current = {};
    setShowTutorialModal(false);
    const rt = createInitialGameRuntime({
      difficulty: 'medium',
      mode: 'tutorial',
      numPlayers: 1,
      playerColors: {
        1: playerColors[1].hex,
        2: playerColors[2].hex,
      },
      playerClasses,
      playerNames: {
        1: localPlayerName.trim() || 'Trainee',
      },
    });
    runtimeRef.current = rt;
    keysRef.current = {};
    touchInputRef.current = { x: 0, y: 0, dash: false, ability: false };
    setBoonDraftState(null);
    setTransitionTarget(null);
    setRunSummary(null);
    setActiveChestId(null);
    activeChestIdRef.current = null;
    prevNearbyChestOpenedRef.current = {};
    setExtractedLootSold(false);
    setHud(extractHudSnapshot(rt));
    setScreen('PLAYING');
  }, [playerColors, playerClasses, localPlayerName]);

  const buildHostRoster = useCallback(
    (
      overrideGuests?: Record<
        number,
        {
          colorHex: string;
          heroClass: HeroClassId;
          weaponId?: WeaponClassId;
          ready: boolean;
          playerName?: string;
          cosmeticId?: CosmeticId | null;
          skillEffectId?: SkillEffectId | null;
        }
      >,
      overridePings?: Record<number, number | null>
    ): LobbyPlayerInfo[] => {
      const session = onlineSessionRef.current;
      const guestIds = session ? session.getConnectedGuestIds() : [];
      const gCfg = overrideGuests ?? guestConfigsRef.current;
      const pings = overridePings ?? pingByPlayerRef.current;

      const roster: LobbyPlayerInfo[] = [
        {
          id: 1,
          connected: true,
          isHost: true,
          playerName: localPlayerNameRef.current.trim() || 'Player 1',
          colorHex: playerColorsRef.current[1]?.hex || COLOR_OPTIONS[0].hex,
          heroClass: playerClassesRef.current[1] || 'ronin',
          weaponId: playerWeaponsRef.current[1] || 'warrior_greatsword',
          cosmeticId: soulsProfileRef.current.equippedCosmetic,
          skillEffectId: soulsProfileRef.current.equippedSkillEffect,
          ready: localReadyRef.current,
          pingMs: 0,
        },
      ];
      for (const gid of guestIds) {
        const cfg = gCfg[gid];
        roster.push({
          id: gid,
          connected: true,
          isHost: false,
          playerName: cfg?.playerName?.trim() || `Player ${gid}`,
          colorHex: cfg?.colorHex || COLOR_OPTIONS[gid - 1]?.hex || '#22d3ee',
          heroClass: cfg?.heroClass || 'phantom',
          weaponId: cfg?.weaponId || playerWeaponsRef.current[gid] || 'assassin_blades',
          cosmeticId: cfg?.cosmeticId ?? null,
          skillEffectId: cfg?.skillEffectId ?? null,
          ready: Boolean(cfg?.ready),
          pingMs: pings[gid] ?? null,
        });
      }
      return roster;
    },
    []
  );

  const broadcastHostLobbyState = useCallback(
    (
      overrideGuests?: Record<
        number,
        {
          colorHex: string;
          heroClass: HeroClassId;
          weaponId?: WeaponClassId;
          ready: boolean;
          playerName?: string;
          cosmeticId?: CosmeticId | null;
          skillEffectId?: SkillEffectId | null;
        }
      >,
      overridePings?: Record<number, number | null>
    ) => {
      const session = onlineSessionRef.current;
      if (!session || session.getRole() !== 'host') return;
      const maxPlayers =
        modeRef.current === 'campaign' ||
        modeRef.current === 'teamwork_practice' ||
        modeRef.current === 'boss_rush' ||
        modeRef.current === 'pvp'
          ? 5
          : 2;
      session.setMaxPlayers(maxPlayers);
      const roster = buildHostRoster(overrideGuests, overridePings);
      if (session.isConnected()) {
        session.send({
          type: 'lobby_state',
          roster,
          difficulty: difficultyRef.current,
          mode: modeRef.current,
          maxPlayers,
        });
      }
    },
    [buildHostRoster]
  );

  const sendGuestConfig = useCallback(() => {
    const session = onlineSessionRef.current;
    if (!session || session.getRole() !== 'guest' || !session.isConnected()) return;
    const pid = localPlayerIdRef.current;
    const colHex = playerColorsRef.current[pid]?.hex || COLOR_OPTIONS[Math.max(0, pid - 1)]?.hex || '#22d3ee';
    const cls = playerClassesRef.current[pid] || 'phantom';
    const wpn = playerWeaponsRef.current[pid] || 'warrior_greatsword';
    session.send({
      type: 'guest_config',
      colorHex: colHex,
      heroClass: cls,
      weaponId: wpn,
      ready: localReadyRef.current,
      playerName: localPlayerNameRef.current.trim() || `Player ${pid}`,
      cosmeticId: soulsProfileRef.current.equippedCosmetic,
      skillEffectId: soulsProfileRef.current.equippedSkillEffect,
    });
  }, []);

  useEffect(() => {
    hostMessageHandlerRef.current = (msg: OnlineMessage, fromPlayerId: PlayerId) => {
      if (msg.type === 'guest_config') {
        const matchedColor = COLOR_OPTIONS.find((c) => c.hex === msg.colorHex) || COLOR_OPTIONS[fromPlayerId - 1] || COLOR_OPTIONS[1];
        const nextWeapon = msg.weaponId || guestConfigsRef.current[fromPlayerId]?.weaponId || playerWeaponsRef.current[fromPlayerId] || 'warrior_greatsword';
        const nextGuests = {
          ...guestConfigsRef.current,
          [fromPlayerId]: {
            colorHex: matchedColor.hex,
            heroClass: msg.heroClass,
            weaponId: nextWeapon,
            ready: msg.ready,
            playerName: msg.playerName?.trim() || guestConfigsRef.current[fromPlayerId]?.playerName || `Player ${fromPlayerId}`,
            cosmeticId: msg.cosmeticId !== undefined ? msg.cosmeticId : guestConfigsRef.current[fromPlayerId]?.cosmeticId ?? null,
            skillEffectId: msg.skillEffectId !== undefined ? msg.skillEffectId : guestConfigsRef.current[fromPlayerId]?.skillEffectId ?? null,
          },
        };
        guestConfigsRef.current = nextGuests;
        setGuestConfigs(nextGuests);
        setPlayerClasses((prev) => ({ ...prev, [fromPlayerId]: msg.heroClass }));
        if (msg.weaponId) setPlayerWeapons((prev) => ({ ...prev, [fromPlayerId]: msg.weaponId! }));
        setPlayerColors((prev) => ({ ...prev, [fromPlayerId]: matchedColor }));
        if (screenRef.current === 'HERO_SETUP') {
          broadcastHostLobbyState(nextGuests);
        } else if (runtimeRef.current) {
          const rt = runtimeRef.current;
          const pSlot = rt.players.find((p) => p.id === fromPlayerId);
          if (pSlot) {
            if (nextGuests[fromPlayerId]?.playerName) pSlot.name = nextGuests[fromPlayerId].playerName!;
            pSlot.color = matchedColor.hex;
            rt.playerColors[fromPlayerId] = matchedColor.hex;
            rt.playerNames[fromPlayerId] = pSlot.name;
            if (nextGuests[fromPlayerId]?.cosmeticId !== undefined) {
              pSlot.cosmeticId = nextGuests[fromPlayerId].cosmeticId ?? null;
              rt.playerCosmetics[fromPlayerId] = pSlot.cosmeticId;
            }
            if (nextGuests[fromPlayerId]?.skillEffectId !== undefined) {
              pSlot.skillEffectId = nextGuests[fromPlayerId].skillEffectId ?? null;
              rt.playerSkillEffects[fromPlayerId] = pSlot.skillEffectId;
            }
          }
        }
      } else if (msg.type === 'loadout') {
        const matchedColor =
          COLOR_OPTIONS.find((c) => c.hex === msg.payload.colorHex) || playerColorsRef.current[fromPlayerId] || COLOR_OPTIONS[1];
        const nextWeapon = msg.payload.weaponId || guestConfigsRef.current[fromPlayerId]?.weaponId || playerWeaponsRef.current[fromPlayerId] || 'warrior_greatsword';
        const nextGuests = {
          ...guestConfigsRef.current,
          [fromPlayerId]: {
            colorHex: matchedColor.hex,
            heroClass: msg.payload.heroClass,
            weaponId: nextWeapon,
            ready: Boolean(msg.payload.ready),
            playerName: msg.payload.playerName?.trim() || guestConfigsRef.current[fromPlayerId]?.playerName || `Player ${fromPlayerId}`,
            cosmeticId: msg.payload.cosmeticId !== undefined ? msg.payload.cosmeticId : guestConfigsRef.current[fromPlayerId]?.cosmeticId ?? null,
            skillEffectId: msg.payload.skillEffectId !== undefined ? msg.payload.skillEffectId : guestConfigsRef.current[fromPlayerId]?.skillEffectId ?? null,
          },
        };
        guestConfigsRef.current = nextGuests;
        setGuestConfigs(nextGuests);
        setPlayerClasses((prev) => ({ ...prev, [fromPlayerId]: msg.payload.heroClass }));
        if (msg.payload.weaponId) setPlayerWeapons((prev) => ({ ...prev, [fromPlayerId]: msg.payload.weaponId! }));
        setPlayerColors((prev) => ({ ...prev, [fromPlayerId]: matchedColor }));
        broadcastHostLobbyState(nextGuests);
      } else if (msg.type === 'input') {
        const prev = remoteInputsRef.current[fromPlayerId];
        const latch = remoteActionLatchRef.current[fromPlayerId] || {};
        if (msg.input.dash && !prev?.dash) latch.dash = true;
        if (msg.input.ability && !prev?.ability) latch.ability = true;
        if (msg.input.skill2 && !prev?.skill2) latch.skill2 = true;
        if (msg.input.skill3 && !prev?.skill3) latch.skill3 = true;
        if (msg.input.skill4 && !prev?.skill4) latch.skill4 = true;
        if (msg.input.usePotion && !prev?.usePotion) latch.usePotion = true;
        remoteActionLatchRef.current[fromPlayerId] = latch;
        remoteInputsRef.current[fromPlayerId] = msg.input;
      } else if (msg.type === 'cast_vote') {
        const rt = runtimeRef.current;
        if (rt) {
          castFinalVote(rt, fromPlayerId, msg.choice);
          setHud(extractHudSnapshot(rt));
          if (onlineSessionRef.current?.isConnected()) {
            const sfx = pendingSfxRef.current.splice(0);
            onlineSessionRef.current.send({
              type: 'sync',
              snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
              sfx,
            });
          }
        }
      } else if (msg.type === 'cmd') {
        if (msg.action === 'skip_intro') {
          const rt = runtimeRef.current;
          if (rt && rt.isBossLevel && rt.boss.state === 'comic_intro') {
            skipBossIntro(rt);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'use_potion') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            usePlayerPotion(rt, gp);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'drop_weapon') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            dropEquippedWeapon(rt, gp);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'use_scroll') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            useBagScroll(rt, gp, msg.scrollId);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'drop_scroll') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            dropBagScroll(rt, gp, msg.scrollId, msg.dropAll);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'buy_shop_item') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            purchaseShopItemById(rt, gp, msg.itemId);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'open_chest') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp && openChestById(rt, gp, msg.chestId)) {
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'claim_chest_entry') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp) {
            claimChestEntry(rt, gp, msg.chestId, msg.entryId, msg.swapDropLootUid);
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'drop_loot') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp && dropBagLoot(rt, gp, msg.lootUid, msg.dropAll)) {
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'drop_recall_relic') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp && dropRecallRelic(rt, gp)) {
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'start_recall_vote') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp && initiateRecallVote(rt, gp)) {
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'craft_recall_relic') {
          const rt = runtimeRef.current;
          const gp = rt?.players.find((pl) => pl.id === fromPlayerId);
          if (rt && gp && craftRecallRelic(rt, gp)) {
            setHud(extractHudSnapshot(rt));
            if (onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }
        } else if (msg.action === 'switch_practice_weapon') {
          const rt = runtimeRef.current;
          if (rt && msg.weaponId !== 'none') {
            switchPracticeWeapon(rt, fromPlayerId, msg.weaponId);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'trigger_practice_attack') {
          const rt = runtimeRef.current;
          if (rt && fromPlayerId === 1) {
            triggerPracticeAttack(rt, msg.kind);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'switch_practice_boss') {
          const rt = runtimeRef.current;
          if (rt && fromPlayerId === 1) {
            switchPracticeBoss(rt, msg.stage, msg.variantId);
            setHud(extractHudSnapshot(rt));
          }
        } else if (msg.action === 'pause') {
          if (screenRef.current === 'PLAYING') {
            setPausedBy(fromPlayerId);
            setScreen('PAUSED');
            onlineSessionRef.current?.send({ type: 'screen', screen: 'PAUSED', pausedBy: fromPlayerId });
          }
        } else if (msg.action === 'resume') {
          if (screenRef.current === 'PAUSED') {
            setPausedBy(undefined);
            setScreen('PLAYING');
            onlineSessionRef.current?.send({ type: 'screen', screen: 'PLAYING' });
          }
        } else if (msg.action === 'resync_me') {
          const rt = runtimeRef.current;
          const session = onlineSessionRef.current;
          if (rt && session) {
            if (rt.mode === 'pvp') {
              session.send(
                {
                  type: 'pvp_start',
                  seed: rt.pvpSeed || 123456,
                  durationSeconds: Math.max(10, Math.ceil(rt.pvpTimeRemaining || 180)),
                  difficulty: rt.difficulty,
                  participants: rt.pvpState?.standings || Object.values(pvpStandingsRef.current),
                },
                fromPlayerId,
                true
              );
              return;
            }
            session.forceCtrlSync(fromPlayerId);
            session.send(
              {
                type: 'screen',
                screen: screenRef.current,
                pausedBy: pausedByRef.current,
                boonDraft: boonDraftStateRef.current
                  ? {
                      clearedStage: boonDraftStateRef.current.clearedStage,
                      nextStage: boonDraftStateRef.current.nextStage,
                      choices: boonDraftStateRef.current.choices,
                    }
                  : undefined,
                transitionTarget: transitionTargetRef.current,
              },
              fromPlayerId,
              true
            );
            if (rt.isOnlineCampaign) {
              const fm = buildFloorMapSnapshot(rt);
              if (fm) {
                session.send(
                  { type: 'floor_sync', rev: rt.floorMapRev, stage: rt.stage, floorMap: fm },
                  fromPlayerId,
                  true
                );
              }
            }
            session.send(
              { type: 'sync', snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current), sfx: [] },
              fromPlayerId,
              true
            );
          }
        } else if (msg.action === 'optimize_all') {
          runHostOptimizeRef.current(fromPlayerId);
        } else if (msg.action === 'leave') {
          if (screenRef.current !== 'HERO_SETUP' && screenRef.current !== 'TITLE_MENU') {
            const rt = runtimeRef.current;
            if (rt) {
              disconnectOnlinePlayerSlot(rt, fromPlayerId);
              setHud(extractHudSnapshot(rt));
              if (rt.isOnlineCampaign) {
                const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
                if (cp) setSavedCheckpoint(cp);
              }
            }
            const remaining = onlineSessionRef.current?.getConnectedGuestIds().filter((id) => id !== fromPlayerId) || [];
            if (remaining.length === 0) {
              setDisconnectModal({ isHost: true });
            }
          }
        }
      } else if (msg.type === 'pvp_update') {
        pvpStandingsRef.current[msg.standing.playerId] = msg.standing;
        const rt = runtimeRef.current;
        if (rt && rt.mode === 'pvp' && rt.pvpState) {
          const hostSt = buildLocalPvpStanding(rt);
          pvpStandingsRef.current[hostSt.playerId] = hostSt;
          const sorted = Object.values(pvpStandingsRef.current).sort(
            (a, b) => b.points - a.points || b.kills - a.kills
          );
          rt.pvpState = {
            ...rt.pvpState,
            standings: sorted,
          };
        }
      }
    };

    guestMessageHandlerRef.current = (msg: OnlineMessage) => {
      if (msg.type === 'lobby_state') {
        setGuestLobbyRoster(msg.roster);
        setDifficulty(msg.difficulty);
        setMode(msg.mode);
        const curCode = lastRoomCodeRef.current || roomCodeRef.current;
        if (curCode) {
          saveRejoinRoomHint(curCode, msg.mode, msg.difficulty);
          setRejoinRoomHint({ code: curCode, mode: msg.mode, difficulty: msg.difficulty });
        }
        const pingMap: Record<number, number | null> = {};
        const colMap: Record<number, ColorOption> = { ...playerColorsRef.current };
        const clsMap: Record<number, HeroClassId> = { ...playerClassesRef.current };
        const wpnMap: Record<number, WeaponClassId> = { ...playerWeaponsRef.current };
        msg.roster.forEach((entry) => {
          pingMap[entry.id] = entry.pingMs;
          const foundCol = COLOR_OPTIONS.find((c) => c.hex === entry.colorHex);
          if (foundCol) colMap[entry.id] = foundCol;
          clsMap[entry.id] = entry.heroClass;
          if (entry.weaponId) wpnMap[entry.id] = entry.weaponId;
        });
        setPingByPlayer(pingMap);
        setPlayerColors(colMap);
        setPlayerClasses(clsMap);
        setPlayerWeapons(wpnMap);
      } else if (msg.type === 'loadout') {
        const matchedColor =
          COLOR_OPTIONS.find((c) => c.hex === msg.payload.colorHex) || playerColorsRef.current[1];
        setPlayerClasses((prev) => ({ ...prev, 1: msg.payload.heroClass }));
        if (msg.payload.weaponId) setPlayerWeapons((prev) => ({ ...prev, 1: msg.payload.weaponId! }));
        setPlayerColors((prev) => ({ ...prev, 1: matchedColor }));
        if (msg.payload.difficulty) setDifficulty(msg.payload.difficulty);
        if (msg.payload.mode) setMode(msg.payload.mode);
      } else if (msg.type === 'floor_sync') {
        guestFloorCacheRef.current = {
          rev: msg.rev,
          stage: msg.stage,
          floorMap: msg.floorMap,
        };
      } else if (msg.type === 'sync') {
        latestGuestSnapRef.current = msg.snap;
        guestSnapSeqRef.current += 1;
        if (disconnectModalRef.current) {
          setDisconnectModal(null);
        }
        if (msg.snap.floorMap) {
          guestFloorCacheRef.current = {
            rev: msg.snap.floorMapRev,
            stage: msg.snap.stage,
            floorMap: msg.snap.floorMap,
          };
        }
        if (msg.snap.pingByPlayer) {
          const prevP = pingByPlayerRef.current;
          const nextP = msg.snap.pingByPlayer;
          const keysNext = Object.keys(nextP);
          const pingChanged =
            keysNext.length !== Object.keys(prevP).length ||
            keysNext.some((k) => prevP[Number(k)] !== nextP[Number(k)]);
          if (pingChanged) {
            pingByPlayerRef.current = nextP;
            setPingByPlayer(nextP);
          }
        }
        if (msg.sfx && msg.sfx.length > 0) {
          msg.sfx.forEach((ev) => soundEngine.replaySfxEvent(ev));
        }
      } else if (msg.type === 'sfx') {
        msg.events.forEach((ev) => soundEngine.replaySfxEvent(ev));
      } else if (msg.type === 'screen') {
        if (disconnectModalRef.current) {
          setDisconnectModal(null);
        }
        if (msg.screen === 'PLAYING') {
          runRewardedRef.current = false;
          countedChestIdsRef.current.clear();
          setExtractedLootSold(false);
          setBoonDraftState(null);
          setTransitionTarget(null);
          setRunSummary(null);
          setPausedBy(undefined);
          if (screenRef.current === 'HERO_SETUP') {
            guestDisplayRtRef.current = null;
            guestAppliedSeqRef.current = 0;
            setActiveChestId(null);
            activeChestIdRef.current = null;
            prevNearbyChestOpenedRef.current = {};
            onlineSessionRef.current?.resetSyncSeq(true);
          } else {
            onlineSessionRef.current?.setSyncMonitorActive(true);
          }
          setScreen('PLAYING');
        } else if (msg.screen === 'PAUSED') {
          onlineSessionRef.current?.setSyncMonitorActive(false);
          setPausedBy(msg.pausedBy);
          setScreen('PAUSED');
        } else if (msg.screen === 'BOON_DRAFT' && msg.boonDraft) {
          onlineSessionRef.current?.setSyncMonitorActive(false);
          setBoonDraftState(msg.boonDraft);
          setScreen('BOON_DRAFT');
        } else if (msg.screen === 'STAGE_TRANSITION') {
          onlineSessionRef.current?.setSyncMonitorActive(false);
          setBoonDraftState(null);
          setTransitionTarget(msg.transitionTarget || null);
          setScreen('STAGE_TRANSITION');
        } else if ((msg.screen === 'GAME_OVER' || msg.screen === 'VICTORY') && msg.summary) {
          onlineSessionRef.current?.setSyncMonitorActive(false);
          setExtractedLootSold(false);
          setActiveChestId(null);
          activeChestIdRef.current = null;
          const gScore = Math.round(msg.summary.score || 0);
          const gFloor = Math.max(1, guestDisplayRtRef.current?.floorNumber || 1);
          const gStatsImproved =
            gScore > cloudStatsRef.current.bestScore ||
            gFloor > cloudStatsRef.current.highestFloor;
          cloudStatsRef.current = {
            bestScore: Math.max(cloudStatsRef.current.bestScore, gScore),
            highestFloor: Math.max(cloudStatsRef.current.highestFloor, gFloor),
          };
          if (!runRewardedRef.current) {
            runRewardedRef.current = true;
            const earned = Math.max(0, Math.round(msg.summary.soulsEarned || 0));
            if (earned > 0) {
              const cur = soulsProfileRef.current;
              handleUpdateSoulsProfile({
                ...cur,
                souls: cur.souls + earned,
                totalRuns: cur.totalRuns + 1,
              });
            } else if (gStatsImproved && accountUserRef.current && cloudSyncReadyRef.current) {
              void syncCloudAccountNow();
            }
          }
          setRunSummary(msg.summary);
          setScreen(msg.screen);
        }
      } else if (msg.type === 'pvp_start') {
        clearRendererCaches();
        releaseGuestNetState(guestDisplayRtRef.current);
        guestDisplayRtRef.current = null;
        latestGuestSnapRef.current = null;
        guestFloorCacheRef.current = null;
        guestSnapSeqRef.current = 0;
        guestAppliedSeqRef.current = 0;
        onlineSessionRef.current?.resetSyncSeq();
        runRewardedRef.current = false;
        countedChestIdsRef.current.clear();
        pvpEndBroadcastedRef.current = false;
        lastPvpSyncSentRef.current = 0;
        setMode('pvp');
        modeRef.current = 'pvp';
        setDifficulty(msg.difficulty);
        difficultyRef.current = msg.difficulty;

        const myPid = localPlayerIdRef.current;
        const myPt = msg.participants.find((pt) => pt.playerId === myPid);
        const pNames: Record<number, string> = {};
        const pCols: Record<number, string> = {};
        const pCls: Record<number, HeroClassId> = {};
        const pWpns: Record<number, WeaponClassId> = {};
        const pCos: Record<number, CosmeticId | null> = {};
        const pFx: Record<number, SkillEffectId | null> = {};
        msg.participants.forEach((pt) => {
          pNames[pt.playerId] = pt.name;
          pCols[pt.playerId] = pt.color;
          pCls[pt.playerId] = pt.heroClass;
          pCos[pt.playerId] = pt.cosmeticId ?? null;
          pFx[pt.playerId] = pt.skillEffectId ?? null;
        });
        pNames[myPid] = localPlayerNameRef.current.trim() || myPt?.name || `Player ${myPid}`;
        pCols[myPid] = playerColorsRef.current[myPid]?.hex || myPt?.color || '#22d3ee';
        pCls[myPid] = playerClassesRef.current[myPid] || myPt?.heroClass || 'phantom';
        pWpns[myPid] = playerWeaponsRef.current[myPid] || 'warrior_greatsword';
        pCos[myPid] = soulsProfileRef.current.equippedCosmetic;
        pFx[myPid] = soulsProfileRef.current.equippedSkillEffect;

        const map: Record<number, PvpPlayerStanding> = {};
        msg.participants.forEach((pt) => {
          map[pt.playerId] = { ...pt };
        });
        pvpStandingsRef.current = map;

        const rt = createInitialGameRuntime({
          difficulty: msg.difficulty,
          mode: 'pvp',
          numPlayers: 1,
          isOnlineCampaign: true,
          isLocalCoop: false,
          activePlayerIds: [myPid],
          localPlayerId: myPid,
          playerColors: pCols,
          playerClasses: pCls,
          playerWeapons: pWpns,
          playerNames: pNames,
          playerCosmetics: pCos,
          playerSkillEffects: pFx,
          pvpSeed: msg.seed,
          pvpDuration: msg.durationSeconds,
          pvpParticipants: msg.participants,
          cheats: DEFAULT_CHEATS,
        });
        rt.pingByPlayer = pingByPlayerRef.current;
        runtimeRef.current = rt;
        keysRef.current = {};
        touchInputRef.current = { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false };
        setBoonDraftState(null);
        setTransitionTarget(null);
        setRunSummary(null);
        setPausedBy(undefined);
        setDisconnectModal(null);
        setActiveChestId(null);
        activeChestIdRef.current = null;
        prevNearbyChestOpenedRef.current = {};
        setExtractedLootSold(false);
        setHud(extractHudSnapshot(rt));
        setScreen('PLAYING');
      } else if (msg.type === 'pvp_standings') {
        const rt = runtimeRef.current;
        if (rt && rt.mode === 'pvp') {
          rt.pvpTimeRemaining = msg.timeRemaining;
          const myStanding = buildLocalPvpStanding(rt);
          const merged = msg.standings.map((s) =>
            s.playerId === myStanding.playerId && !msg.ended ? { ...s, ...myStanding } : s
          );
          merged.sort((a, b) => b.points - a.points || b.kills - a.kills);
          if (rt.pvpState) {
            rt.pvpState = {
              ...rt.pvpState,
              timeRemaining: Math.ceil(msg.timeRemaining),
              localPoints: myStanding.points,
              standings: merged,
            };
          }
          if (msg.ended && msg.summary && !pvpEndBroadcastedRef.current) {
            pvpEndBroadcastedRef.current = true;
            rt.pvpMatchEnded = true;
            soundEngine.stopMusic();
            const myPid = localPlayerIdRef.current;
            const won = msg.summary.pvpWinnerId ? msg.summary.pvpWinnerId === myPid : false;
            if (won) soundEngine.playVictory();
            else soundEngine.playLose();
            const localRecs = buildPlayerMatchRecords(rt);
            const guestSummary: RunSummary = {
              ...msg.summary,
              victory: won,
              score: myStanding.points,
              kills: myStanding.kills,
              playerRecords:
                msg.summary.playerRecords && msg.summary.playerRecords.length > 0
                  ? [...localRecs, ...msg.summary.playerRecords.filter((r) => r.playerId !== myPid)]
                  : localRecs,
            };
            if (!runRewardedRef.current) {
              runRewardedRef.current = true;
              const earned = Math.max(
                0,
                Math.round(
                  computeRunSoulsAward({
                    difficulty: rt.difficulty,
                    mode: 'pvp',
                    bossesDefeated: rt.bossesDefeatedCount,
                    score: myStanding.points,
                    kills: rt.kills,
                    grazes: rt.grazes,
                    maxCombo: rt.maxCombo,
                    roomDepth: rt.roomDepth,
                    victory: won,
                    cheated: false,
                  }).totalSouls
                )
              );
              guestSummary.soulsEarned = earned;
              if (earned > 0) {
                const cur = soulsProfileRef.current;
                handleUpdateSoulsProfile({
                  ...cur,
                  souls: cur.souls + earned,
                  totalRuns: cur.totalRuns + 1,
                });
              }
            }
            setExtractedLootSold(false);
            setActiveChestId(null);
            activeChestIdRef.current = null;
            setRunSummary(guestSummary);
            setScreen(won ? 'VICTORY' : 'GAME_OVER');
          }
        }
      } else if (msg.type === 'optimize_progress') {
        clearOptimizeTimers();
        if (msg.active) {
          if (msg.progress <= 45) {
            optimizeConnectionRef.current = true;
            setOptimizeConnection(true);
            try {
              localStorage.setItem(NET_OPT_STORAGE_KEY, '1');
            } catch {
              // ignore
            }
            onlineSessionRef.current?.setLowBandwidth(true);
            onlineSessionRef.current?.reopenStream();
          }
          setOptimizingState({ active: true, step: msg.step, progress: msg.progress });
        } else {
          setOptimizingState(null);
        }
      }
    };
  });

  const createHostRoom = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      destroyOnlineSession();
      setOnlineStatus('error');
      setOnlineError('Wi-Fi or internet connection required for Online Co-op. Play Solo or 2P Local offline.');
      return;
    }
    destroyOnlineSession();
    const code = generateRoomCode();
    setRoomCode(code);
    roomCodeRef.current = code;
    lastRoomCodeRef.current = code;
    setOnlineError(null);
    setLocalPlayerId(1);
    setLocalReady(false);

    const maxP =
      modeRef.current === 'campaign' ||
      modeRef.current === 'teamwork_practice' ||
      modeRef.current === 'boss_rush' ||
      modeRef.current === 'pvp'
        ? 5
        : 2;
    const session = new OnlineSession(
      'host',
      code,
      {
        onStatusChange: (status, err) => {
          setOnlineStatus(status);
          setOnlineError(err || null);
        },
        onGuestJoin: (playerId) => {
          const curSession = onlineSessionRef.current;
          setConnectedGuestIds(curSession ? curSession.getConnectedGuestIds() : [playerId]);
          const existingCfg = guestConfigsRef.current[playerId];
          const defaultCol = existingCfg?.colorHex || COLOR_OPTIONS[playerId - 1]?.hex || '#22d3ee';
          const defaultCls =
            existingCfg?.heroClass ||
            ((['ronin', 'phantom', 'vanguard', 'volt', 'ronin'][playerId - 1] || 'phantom') as HeroClassId);
          const defaultWpn =
            existingCfg?.weaponId ||
            ((['warrior_greatsword', 'assassin_blades', 'tank_shield', 'holy_staff', 'ranger_bow'][playerId - 1] || 'assassin_blades') as WeaponClassId);
          const nextGuests = {
            ...guestConfigsRef.current,
            [playerId]: {
              colorHex: defaultCol,
              heroClass: defaultCls,
              weaponId: defaultWpn,
              ready: existingCfg?.ready ?? false,
              playerName: existingCfg?.playerName,
              cosmeticId: existingCfg?.cosmeticId ?? null,
              skillEffectId: existingCfg?.skillEffectId ?? null,
            },
          };
          guestConfigsRef.current = nextGuests;
          setGuestConfigs(nextGuests);

          if (screenRef.current !== 'HERO_SETUP' && screenRef.current !== 'TITLE_MENU' && runtimeRef.current) {
            const rt = runtimeRef.current;
            restoreOnlinePlayerSlot(rt, playerId, {
              playerName: existingCfg?.playerName || rt.playerNames[playerId],
              colorHex: defaultCol,
              heroClass: defaultCls,
              cosmeticId: existingCfg?.cosmeticId ?? null,
              skillEffectId: existingCfg?.skillEffectId ?? null,
            });
            soundEngine.setSfxBroadcastHook((ev) => {
              pendingSfxRef.current.push(ev);
            });
            setDisconnectModal(null);
            setHud(extractHudSnapshot(rt));
            if (curSession) {
              if (rt.mode === 'pvp') {
                curSession.send(
                  {
                    type: 'pvp_start',
                    seed: rt.pvpSeed || 123456,
                    durationSeconds: Math.max(10, Math.ceil(rt.pvpTimeRemaining || 180)),
                    difficulty: rt.difficulty,
                    participants: rt.pvpState?.standings || Object.values(pvpStandingsRef.current),
                  },
                  playerId,
                  true
                );
                return;
              }
              curSession.send(
                {
                  type: 'screen',
                  screen: screenRef.current,
                  pausedBy: pausedByRef.current,
                  boonDraft: boonDraftStateRef.current
                    ? {
                        clearedStage: boonDraftStateRef.current.clearedStage,
                        nextStage: boonDraftStateRef.current.nextStage,
                        choices: boonDraftStateRef.current.choices,
                      }
                    : undefined,
                  transitionTarget: transitionTargetRef.current,
                },
                playerId
              );
              if (rt.isOnlineCampaign) {
                const fm = buildFloorMapSnapshot(rt);
                if (fm) {
                  curSession.send(
                    { type: 'floor_sync', rev: rt.floorMapRev, stage: rt.stage, floorMap: fm },
                    playerId
                  );
                }
              }
              curSession.send(
                { type: 'sync', snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current), sfx: [] },
                playerId
              );
            }
          } else {
            broadcastHostLobbyState(nextGuests);
          }
        },
        onPingUpdate: (pings) => {
          pingByPlayerRef.current = pings;
          setPingByPlayer(pings);
          if (runtimeRef.current) {
            runtimeRef.current.pingByPlayer = pings;
          }
          if (screenRef.current === 'HERO_SETUP') {
            broadcastHostLobbyState(undefined, pings);
          }
        },
        onMessage: (msg, fromId) => hostMessageHandlerRef.current(msg, fromId),
        onPartnerDisconnect: (disconnectedPlayerId) => {
          const curSession = onlineSessionRef.current;
          const remaining = curSession ? curSession.getConnectedGuestIds() : [];
          setConnectedGuestIds(remaining);

          if (disconnectedPlayerId !== undefined) {
            delete remoteInputsRef.current[disconnectedPlayerId];
            delete remoteActionLatchRef.current[disconnectedPlayerId];
            if (screenRef.current === 'HERO_SETUP' || screenRef.current === 'TITLE_MENU') {
              const nextGuests = { ...guestConfigsRef.current };
              delete nextGuests[disconnectedPlayerId];
              guestConfigsRef.current = nextGuests;
              setGuestConfigs(nextGuests);
            }
          }

          if (screenRef.current !== 'TITLE_MENU' && screenRef.current !== 'HERO_SETUP') {
            const rt = runtimeRef.current;
            if (rt && disconnectedPlayerId !== undefined) {
              disconnectOnlinePlayerSlot(rt, disconnectedPlayerId);
              setHud(extractHudSnapshot(rt));
              if (rt.isOnlineCampaign) {
                const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
                if (cp) setSavedCheckpoint(cp);
              }
            }
            if (remaining.length === 0) {
              setDisconnectModal({ isHost: true });
              soundEngine.setSfxBroadcastHook(null);
            }
          } else {
            if (remaining.length === 0) {
              setOnlineStatus('waiting');
              setOnlineError('Player disconnected. Waiting for players to join...');
            }
            broadcastHostLobbyState();
          }
        },
      },
      maxP
    );
    session.setLowBandwidth(optimizeConnectionRef.current);
    onlineSessionRef.current = session;
  }, [destroyOnlineSession, broadcastHostLobbyState]);

  const joinGuestRoom = useCallback(
    (
      explicitCode?: string,
      preserveMidRun = false,
      overrideMeta?: { mode: GameMode; difficulty: DifficultyKey }
    ) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setOnlineStatus('error');
        setOnlineError('Wi-Fi or internet connection required for Online Co-op. Play Solo or 2P Local offline.');
        return;
      }
      const code = sanitizeRoomCode(explicitCode ?? (joinInput || lastRoomCodeRef.current));
      if (code.length < 4) return;
      destroyOnlineSession(preserveMidRun);
      lastRoomCodeRef.current = code;
      setJoinInput(code);
      setOnlineError(null);
      const hintMode = overrideMeta?.mode ?? modeRef.current;
      const hintDiff = overrideMeta?.difficulty ?? difficultyRef.current;
      saveRejoinRoomHint(code, hintMode, hintDiff);
      setRejoinRoomHint({ code, mode: hintMode, difficulty: hintDiff });
      if (!preserveMidRun) setLocalReady(false);

      const session = new OnlineSession(
        'guest',
        code,
        {
          onStatusChange: (status, err) => {
            setOnlineStatus(status);
            setOnlineError(err || null);
            if (status === 'connected') {
              sendGuestConfig();
              if (preserveMidRun || (screenRef.current !== 'TITLE_MENU' && screenRef.current !== 'HERO_SETUP')) {
                window.setTimeout(() => {
                  session.send({ type: 'cmd', action: 'resync_me' }, undefined, true);
                }, 80);
              }
            }
          },
          onAssignedSlot: (assignedId) => {
            localPlayerIdRef.current = assignedId;
            setLocalPlayerId(assignedId);
            setPlayerColors((prev) => ({
              ...prev,
              [assignedId]: prev[assignedId] || COLOR_OPTIONS[assignedId - 1] || COLOR_OPTIONS[1],
            }));
            window.setTimeout(() => {
              sendGuestConfig();
              if (preserveMidRun || (screenRef.current !== 'TITLE_MENU' && screenRef.current !== 'HERO_SETUP')) {
                session.send({ type: 'cmd', action: 'resync_me' }, undefined, true);
              }
            }, 40);
          },
          onMessage: (msg, fromId) => guestMessageHandlerRef.current(msg, fromId),
          onKicked: (reason) => {
            clearRejoinRoomHint();
            setRejoinRoomHint(null);
            setDisconnectModal(null);
            setOnlineStatus('error');
            setOnlineError(reason);
            soundEngine.stopMusic();
            runtimeRef.current = null;
            guestDisplayRtRef.current = null;
            latestGuestSnapRef.current = null;
            setHud(null);
            setScreen('HERO_SETUP');
          },
          onPartnerDisconnect: () => {
            if (
              screenRef.current !== 'TITLE_MENU' &&
              screenRef.current !== 'HERO_SETUP'
            ) {
              setDisconnectModal({ isHost: false });
            } else {
              setOnlineStatus('error');
              setOnlineError('Host closed the room.');
            }
          },
        },
        5,
        localPlayerNameRef.current
      );
      session.setLowBandwidth(optimizeConnectionRef.current);
      onlineSessionRef.current = session;
    },
    [joinInput, destroyOnlineSession, sendGuestConfig]
  );

  const handleGuestReconnect = useCallback(() => {
    const code = sanitizeRoomCode(lastRoomCodeRef.current || joinInput || roomCodeRef.current);
    if (code.length < 4) {
      setOnlineError('Room code missing. Return to Menu to rejoin.');
      return;
    }
    joinGuestRoom(code, true);
  }, [joinGuestRoom, joinInput]);

  const handleWaitForReconnect = useCallback(() => {
    setDisconnectModal(null);
    setPausedBy(1);
    setScreen('PAUSED');
  }, []);

  // Auto-open Host room when entering HERO_SETUP in ONLINE Host mode (requires Wi-Fi/internet)
  useEffect(() => {
    if (screen !== 'HERO_SETUP' || coopMode !== 'online') return;
    if (!hasInternet) {
      if (onlineSessionRef.current) {
        destroyOnlineSession();
      }
      setOnlineStatus('error');
      setOnlineError('Wi-Fi or internet connection required for Online Co-op. Play Solo or 2P Local offline.');
      return;
    }
    if (onlineLobbyRole === 'host') {
      if (!onlineSessionRef.current || onlineSessionRef.current.getRole() !== 'host') {
        createHostRoom();
      }
    } else if (onlineSessionRef.current && onlineSessionRef.current.getRole() !== 'guest') {
      destroyOnlineSession();
    }
  }, [screen, coopMode, onlineLobbyRole, hasInternet, createHostRoom, destroyOnlineSession]);

  // Auto-join if ?room=CODE was passed in URL
  const autoJoinedUrlRef = useRef(false);
  useEffect(() => {
    if (autoJoinedUrlRef.current || !hasInternet) return;
    const urlCode = initialRoomFromUrl.current;
    if (urlCode) {
      autoJoinedUrlRef.current = true;
      joinGuestRoom(urlCode);
    }
  }, [joinGuestRoom, hasInternet]);

  // Sync lobby tweaks & readiness cleanly while in HERO_SETUP
  useEffect(() => {
    if (screen !== 'HERO_SETUP' || coopMode !== 'online' || !hasInternet) return;
    if (onlineLobbyRole === 'host') {
      broadcastHostLobbyState();
    } else if (onlineStatus === 'connected') {
      sendGuestConfig();
    }
  }, [
    screen,
    coopMode,
    onlineLobbyRole,
    onlineStatus,
    hasInternet,
    playerClasses,
    playerWeapons,
    playerColors,
    localReady,
    localPlayerName,
    difficulty,
    mode,
    soulsProfile.equippedCosmetic,
    soulsProfile.equippedSkillEffect,
    broadcastHostLobbyState,
    sendGuestConfig,
  ]);

  // Live Active Rooms directory lifecycle (runs on Title Menu, Hero Setup, and while hosting online room)
  const directoryActive =
    hasInternet &&
    (screen === 'TITLE_MENU' ||
      screen === 'HERO_SETUP' ||
      (coopMode === 'online' && onlineLobbyRole === 'host' && Boolean(roomCode)));

  useEffect(() => {
    if (!directoryActive) {
      if (roomDirectoryRef.current) {
        roomDirectoryRef.current.destroy();
        roomDirectoryRef.current = null;
      }
      setPublicRooms([]);
      return;
    }
    if (!roomDirectoryRef.current) {
      roomDirectoryRef.current = new RoomDirectoryClient((rooms) => {
        setPublicRooms(rooms);
      });
    }
  }, [directoryActive]);

  useEffect(() => {
    return () => {
      roomDirectoryRef.current?.destroy();
      roomDirectoryRef.current = null;
    };
  }, []);

  useEffect(() => {
    const dir = roomDirectoryRef.current;
    if (!dir) return;
    const isHostActive =
      coopMode === 'online' &&
      onlineLobbyRole === 'host' &&
      Boolean(roomCode) &&
      isPublicRoom &&
      onlineStatus !== 'error' &&
      screen !== 'LANDING' &&
      screen !== 'INTRO' &&
      screen !== 'TITLE_MENU';
    if (isHostActive) {
      const maxPlayers =
        mode === 'campaign' || mode === 'teamwork_practice' || mode === 'boss_rush' || mode === 'pvp' ? 5 : 2;
      dir.publishRoom({
        code: roomCode,
        hostName: localPlayerName || 'Host',
        mode,
        difficulty,
        playersCount: 1 + connectedGuestIds.length,
        maxPlayers,
        inGame: screen !== 'HERO_SETUP',
      });
    } else if (roomCode) {
      dir.unpublishRoom(roomCode);
    }
  }, [
    directoryActive,
    screen,
    coopMode,
    onlineLobbyRole,
    roomCode,
    isPublicRoom,
    onlineStatus,
    localPlayerName,
    mode,
    difficulty,
    connectedGuestIds.length,
  ]);

  const handleSelectCoopMode = useCallback(
    (next: CoopMode) => {
      if (next !== 'solo') {
        setCheats({ ...DEFAULT_CHEATS });
        setShowCheatsModal(false);
      }
      if (next !== 'online') {
        destroyOnlineSession();
        clearRejoinRoomHint();
        setRejoinRoomHint(null);
      }
      setCoopMode(next);
    },
    [destroyOnlineSession]
  );

  const handleJoinListedRoom = useCallback(
    (room: PublicRoomInfo) => {
      setCheats({ ...DEFAULT_CHEATS });
      setShowCheatsModal(false);
      setMode(room.mode);
      modeRef.current = room.mode;
      setDifficulty(room.difficulty);
      difficultyRef.current = room.difficulty;
      setCoopMode('online');
      coopModeRef.current = 'online';
      setOnlineLobbyRole('guest');
      setJoinInput(room.code);
      setScreen('HERO_SETUP');
      joinGuestRoom(room.code, false, { mode: room.mode, difficulty: room.difficulty });
    },
    [joinGuestRoom]
  );

  const handleSelectOnlineRole = useCallback(
    (role: 'host' | 'guest') => {
      if (role === onlineLobbyRole) return;
      destroyOnlineSession();
      clearRejoinRoomHint();
      setRejoinRoomHint(null);
      setOnlineLobbyRole(role);
    },
    [onlineLobbyRole, destroyOnlineSession]
  );

  // Global key listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
        }
      }
      if (k === 'escape') {
        if (activeChestIdRef.current !== null) {
          setActiveChestId(null);
          activeChestIdRef.current = null;
          return;
        }
        if (showInventoryModalRef.current) {
          setShowInventoryModal(false);
          return;
        }
        if (showShopModalRef.current) {
          setShowShopModal(false);
          return;
        }
        if (showCheatsModal) {
          setShowCheatsModal(false);
          return;
        }
        if (showControlsModal) {
          setShowControlsModal(false);
          return;
        }
        if (screenRef.current === 'PLAYING') {
          if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
            onlineSessionRef.current?.send({ type: 'cmd', action: 'pause' });
          } else {
            setPausedBy(activeOnlineRoleRef.current === 'host' && runtimeRef.current?.mode !== 'pvp' ? 1 : undefined);
            setScreen('PAUSED');
            if (runtimeRef.current?.mode !== 'pvp') {
              broadcastScreenMessage({ type: 'screen', screen: 'PAUSED', pausedBy: 1 });
            }
          }
          return;
        }
        if (screenRef.current === 'PAUSED') {
          if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
            onlineSessionRef.current?.send({ type: 'cmd', action: 'resume' });
          } else {
            setPausedBy(undefined);
            setScreen('PLAYING');
            if (runtimeRef.current?.mode !== 'pvp') {
              broadcastScreenMessage({ type: 'screen', screen: 'PLAYING' });
            }
          }
          return;
        }
      }
      const p1BagKey = controlsRef.current.p1.bag || 'i';
      const p2BagKey = controlsRef.current.p2.bag || 'o';
      const isBoundAnywhere =
        Object.values(controlsRef.current.p1).includes(k) ||
        (coopModeRef.current === 'local' && Object.values(controlsRef.current.p2).includes(k));
      const isP1Bag = k === p1BagKey || (k === 'b' && !isBoundAnywhere);
      const isLocalP2Bag = coopModeRef.current === 'local' && k === p2BagKey;
      if ((isP1Bag || isLocalP2Bag) && screenRef.current === 'PLAYING') {
        const curHud = hudRef.current;
        if (curHud?.isOnlineCampaign && !showControlsModal && !showCheatsModal) {
          e.preventDefault();
          soundEngine.playUiClick();
          setShowShopModal(false);
          setActiveChestId(null);
          activeChestIdRef.current = null;
          const targetBagPid: PlayerId = isLocalP2Bag
            ? 2
            : activeOnlineRoleRef.current === 'guest'
            ? localPlayerIdRef.current
            : 1;
          setShowInventoryModal((prev) => {
            if (prev && coopModeRef.current === 'local' && localModalPidRef.current !== targetBagPid) {
              setLocalModalPid(targetBagPid);
              return true;
            }
            if (!prev) setLocalModalPid(targetBagPid);
            return !prev;
          });
          keysRef.current = {};
          return;
        }
      }
      if (
        (k === (controlsRef.current.p1.ability || 'e') ||
          (coopModeRef.current === 'local' && k === (controlsRef.current.p2.ability || '/'))) &&
        screenRef.current === 'PLAYING'
      ) {
        const curHud = hudRef.current;
        const p2AbilityKey = controlsRef.current.p2.ability || '/';
        const isLocalP2ShopKey = coopModeRef.current === 'local' && k === p2AbilityKey;
        const myPid: PlayerId =
          activeOnlineRoleRef.current === 'guest'
            ? localPlayerIdRef.current
            : isLocalP2ShopKey
            ? 2
            : 1;
        const me = curHud?.players?.find((pl) => pl.id === myPid);
        if (
          curHud?.isOnlineCampaign &&
          !curHud.isTutorial &&
          me?.nearMerchant &&
          curHud?.shopCatalog &&
          curHud.shopCatalog.length > 0 &&
          !showInventoryModalRef.current &&
          !showControlsModal &&
          !showCheatsModal
        ) {
          e.preventDefault();
          soundEngine.playUiClick();
          setLocalModalPid(myPid);
          setActiveChestId(null);
          activeChestIdRef.current = null;
          setShowShopModal((prev) => !prev);
          keysRef.current = {};
          return;
        }
        if (
          curHud?.isOnlineCampaign &&
          me?.nearbyChestId != null &&
          !showInventoryModalRef.current &&
          !showShopModalRef.current &&
          !showControlsModal &&
          !showCheatsModal
        ) {
          const simRt =
            activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp'
              ? guestDisplayRtRef.current
              : runtimeRef.current;
          const simPlayer = simRt?.players.find((pl) => pl.id === myPid);
          let preferWeaponPickup = false;
          if (simRt && simPlayer) {
            const pcx = simPlayer.x + simPlayer.size / 2;
            const pcy = simPlayer.y + simPlayer.size / 2;
            let bestWpnDist = Infinity;
            for (const wd of simRt.weaponDrops || []) {
              if (wd.swapLockTimer > 0) continue;
              const d = Math.hypot(wd.x - pcx, wd.y - pcy);
              if (d <= 48 && d < bestWpnDist) {
                bestWpnDist = d;
              }
            }
            const targetChest = simRt.chests?.find((c) => c.id === me.nearbyChestId);
            const chestDist = targetChest ? Math.hypot(targetChest.x - pcx, targetChest.y - pcy) : 999;
            if (
              bestWpnDist < Infinity &&
              (simPlayer.weapon === 'none' ||
                bestWpnDist <= 36 ||
                bestWpnDist <= chestDist + 8 ||
                Boolean(targetChest?.opened))
            ) {
              preferWeaponPickup = true;
            }
          }
          if (!preferWeaponPickup) {
            e.preventDefault();
            soundEngine.playUiClick();
            setLocalModalPid(myPid);
            localModalPidRef.current = myPid;
            const cid = me.nearbyChestId;
            if (activeChestIdRef.current === cid) {
              setActiveChestId(null);
              activeChestIdRef.current = null;
            } else {
              setActiveChestId(cid);
              activeChestIdRef.current = cid;
              if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
                onlineSessionRef.current?.send({ type: 'cmd', action: 'open_chest', chestId: cid });
              } else {
                const rt = runtimeRef.current;
                const pTarget = rt?.players.find((pl) => pl.id === myPid) || rt?.players.find((pl) => pl.state !== 'spectator') || rt?.players[0];
                if (rt && pTarget && openChestById(rt, pTarget, cid)) {
                  setHud(extractHudSnapshot(rt));
                  if (activeOnlineRoleRef.current === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
                    const sfx = pendingSfxRef.current.splice(0);
                    onlineSessionRef.current.send({
                      type: 'sync',
                      snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                      sfx,
                    });
                  }
                }
              }
            }
            keysRef.current = {};
            return;
          }
        }
      }
      if (k === 'tab' && screenRef.current === 'PLAYING') {
        if (activeOnlineRoleRef.current === 'guest') {
          const curHudRt = guestDisplayRtRef.current;
          if (curHudRt && curHudRt.isBossLevel && curHudRt.boss.state === 'comic_intro') {
            e.preventDefault();
            onlineSessionRef.current?.send({ type: 'cmd', action: 'skip_intro' });
            return;
          }
        } else {
          const rt = runtimeRef.current;
          if (rt && rt.isBossLevel && rt.boss.state === 'comic_intro') {
            e.preventDefault();
            skipBossIntro(rt);
            setHud(extractHudSnapshot(rt));
            return;
          }
        }
      }
      keysRef.current[k] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
      touchInputRef.current = { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false };
      if (activeOnlineRoleRef.current === 'guest' && onlineSessionRef.current?.isConnected()) {
        onlineSessionRef.current.send({
          type: 'input',
          input: { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false },
        });
      }
    };

    const onBeforeUnload = () => {
      if (activeOnlineRoleRef.current === 'guest' && onlineSessionRef.current?.isConnected()) {
        onlineSessionRef.current.send({ type: 'cmd', action: 'leave' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onBeforeUnload);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onBeforeUnload);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [showControlsModal, showCheatsModal, broadcastScreenMessage]);

  // Keep arena canvas backing resolution matched 1:1 with the edge-to-edge viewport
  const hasHudMounted = Boolean(hud);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasHudMounted) return;
    const syncCanvasResolution = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      const baseShort = 620;
      const cw = w >= h ? Math.max(baseShort, Math.round(baseShort * (w / h))) : baseShort;
      const ch = w >= h ? baseShort : Math.max(baseShort, Math.round(baseShort * (h / w)));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
    };
    syncCanvasResolution();
    const ro = new ResizeObserver(syncCanvasResolution);
    ro.observe(canvas);
    window.addEventListener('resize', syncCanvasResolution);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncCanvasResolution);
    };
  }, [hasHudMounted]);

  // 60FPS Game & Network Sync Loop
  useEffect(() => {
    if (screen !== 'PLAYING' && screen !== 'PAUSED' && screen !== 'BOON_DRAFT' && screen !== 'STAGE_TRANSITION') {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;
    let netSyncAccum = 0;
    let lastSentGuestInput: TouchInputState = {
      x: 0,
      y: 0,
      dash: false,
      ability: false,
      skill2: false,
      skill3: false,
      skill4: false,
    };
    let guestInputHeartbeatAccum = 0;

    const loop = (now: number) => {
      const rawSec = (now - lastTs) / 1000;
      const dt = Math.max(0, Math.min(Number.isFinite(rawSec) ? rawSec : 0.016, 0.05));
      lastTs = now;
      try {
      const canvas = canvasRef.current;
      let ctx: CanvasRenderingContext2D | null = null;
      if (canvas) {
        if (canvasForCtxRef.current !== canvas || !canvasCtxRef.current) {
          canvasForCtxRef.current = canvas;
          canvasCtxRef.current = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
        }
        ctx = canvasCtxRef.current;
      }
      const role = activeOnlineRoleRef.current;

      if (role === 'guest' && runtimeRef.current?.mode !== 'pvp') {
        // Guest thin-client: stream inputs immediately & run 60/120fps client prediction + interpolation
        const uiModalOpen =
          showControlsModal ||
          showCheatsModal ||
          showInventoryModalRef.current ||
          showShopModalRef.current ||
          activeChestIdRef.current !== null;
        const castPulse = screenRef.current === 'PLAYING' && !uiModalOpen ? mobileCastPulseRef.current : null;
        const activeDragAim =
          screenRef.current === 'PLAYING' && !uiModalOpen && mobileSkillAimRef.current && !mobileSkillAimRef.current.canceling
            ? mobileSkillAimRef.current.angle
            : undefined;
        const guestAimAngle =
          screenRef.current === 'PLAYING' && !uiModalOpen
            ? castPulse?.aimAngle ??
              activeDragAim ??
              (hudSettingsRef.current.mouseAiming
                ? computeMouseAimAngle(
                    canvas,
                    guestDisplayRtRef.current,
                    localPlayerIdRef.current,
                    mouseClientRef.current,
                    hudSettingsRef.current
                  )
                : undefined)
            : undefined;
        const baseGuestInput = readLocalGuestInput(keysRef.current, controlsRef.current, touchInputRef.current);
        const curInput: TouchInputState =
          screenRef.current !== 'PLAYING' || uiModalOpen
            ? { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false, usePotion: false }
            : {
                ...baseGuestInput,
                ability: baseGuestInput.ability || castPulse?.slot === 1,
                skill2: Boolean(baseGuestInput.skill2) || castPulse?.slot === 2,
                skill3: Boolean(baseGuestInput.skill3) || castPulse?.slot === 3,
                skill4: Boolean(baseGuestInput.skill4) || castPulse?.slot === 4,
                aimAngle: guestAimAngle,
              };
        if (castPulse) mobileCastPulseRef.current = null;

        if (screenRef.current === 'PLAYING') {
          const actionRising =
            (curInput.dash && !lastSentGuestInput.dash) ||
            (curInput.ability && !lastSentGuestInput.ability) ||
            (Boolean(curInput.skill2) && !Boolean(lastSentGuestInput.skill2)) ||
            (Boolean(curInput.skill3) && !Boolean(lastSentGuestInput.skill3)) ||
            (Boolean(curInput.skill4) && !Boolean(lastSentGuestInput.skill4)) ||
            (Boolean(curInput.usePotion) && !Boolean(lastSentGuestInput.usePotion));
          const aimChanged =
            (curInput.aimAngle !== undefined) !== (lastSentGuestInput.aimAngle !== undefined) ||
            (curInput.aimAngle !== undefined &&
              lastSentGuestInput.aimAngle !== undefined &&
              Math.abs(curInput.aimAngle - lastSentGuestInput.aimAngle) > 0.05);
          const changed =
            actionRising ||
            aimChanged ||
            Math.abs(curInput.x - lastSentGuestInput.x) > 0.02 ||
            Math.abs(curInput.y - lastSentGuestInput.y) > 0.02 ||
            curInput.dash !== lastSentGuestInput.dash ||
            curInput.ability !== lastSentGuestInput.ability ||
            Boolean(curInput.skill2) !== Boolean(lastSentGuestInput.skill2) ||
            Boolean(curInput.skill3) !== Boolean(lastSentGuestInput.skill3) ||
            Boolean(curInput.skill4) !== Boolean(lastSentGuestInput.skill4) ||
            Boolean(curInput.usePotion) !== Boolean(lastSentGuestInput.usePotion);
          guestInputHeartbeatAccum += dt;
          if (changed || guestInputHeartbeatAccum >= 0.12) {
            guestInputHeartbeatAccum = 0;
            lastSentGuestInput = curInput;
            onlineSessionRef.current?.send({ type: 'input', input: curInput }, undefined, actionRising);
          }
        }

        const latestSnap = latestGuestSnapRef.current;
        if (latestSnap) {
          const hasNewSnap = guestAppliedSeqRef.current !== guestSnapSeqRef.current || !guestDisplayRtRef.current;
          let displayRt = guestDisplayRtRef.current;
          if (hasNewSnap) {
            guestAppliedSeqRef.current = guestSnapSeqRef.current;
            const myPing = pingByPlayerRef.current[localPlayerIdRef.current] ?? null;
            displayRt = applySyncedSnapshotToGuest(
              displayRt,
              latestSnap,
              dt,
              guestFloorCacheRef.current,
              myPing,
              localPlayerIdRef.current,
              curInput
            );
            guestDisplayRtRef.current = displayRt;
          } else if (displayRt) {
            advanceGuestDisplayRuntime(displayRt, dt, localPlayerIdRef.current, curInput);
          }

          if (displayRt) {
            if (ctx) {
              const localGuestP = displayRt.players.find((pl) => pl.id === localPlayerIdRef.current);
              if (localGuestP) localGuestP.aimAngle = guestAimAngle;
              renderGame(ctx, displayRt, localPlayerIdRef.current, hudSettingsRef.current, mobileSkillAimRef.current);
            }
            hudSyncAccum += dt;
            const guestHudInterval =
              displayRt.bossProjectiles.length > 55 || displayRt.enemies.length > 14 ? 0.22 : 0.13;
            if (hudSyncAccum >= guestHudInterval) {
              hudSyncAccum = 0;
              setHud(extractHudSnapshot(displayRt));
            }
          }
        }
      } else {
        // Solo, Local 2P, or Online Host authoritative simulation
        const rt = runtimeRef.current;
        if (rt && canvas) {
          if (screenRef.current === 'PLAYING' && !showControlsModal && !showCheatsModal && !disconnectModalRef.current) {
            const hostModalOpen =
              showInventoryModalRef.current ||
              showShopModalRef.current ||
              activeChestIdRef.current !== null;
            let hostRemoteInputs: Record<number, TouchInputState> | undefined;
            if (role === 'host') {
              const latches = remoteActionLatchRef.current;
              const merged: Record<number, TouchInputState> = {};
              for (const k of Object.keys(remoteInputsRef.current)) {
                const pid = Number(k);
                const inp = remoteInputsRef.current[pid];
                const l = latches[pid];
                if (inp) {
                  merged[pid] = l
                    ? {
                        ...inp,
                        dash: inp.dash || Boolean(l.dash),
                        ability: inp.ability || Boolean(l.ability),
                        skill2: inp.skill2 || Boolean(l.skill2),
                        skill3: inp.skill3 || Boolean(l.skill3),
                        skill4: inp.skill4 || Boolean(l.skill4),
                        usePotion: inp.usePotion || Boolean(l.usePotion),
                      }
                    : inp;
                }
                if (l) delete latches[pid];
              }
              hostRemoteInputs = merged;
            }
            const castPulse = !hostModalOpen ? mobileCastPulseRef.current : null;
            const activeDragAim =
              !hostModalOpen && mobileSkillAimRef.current && !mobileSkillAimRef.current.canceling
                ? mobileSkillAimRef.current.angle
                : undefined;
            const simPid: PlayerId = role === 'guest' ? localPlayerIdRef.current : 1;
            const localAimAngle =
              !hostModalOpen
                ? castPulse?.aimAngle ??
                  activeDragAim ??
                  (hudSettingsRef.current.mouseAiming
                    ? computeMouseAimAngle(canvas, rt, simPid, mouseClientRef.current, hudSettingsRef.current)
                    : undefined)
                : undefined;
            stepGame(
              rt,
              dt,
              hostModalOpen ? {} : keysRef.current,
              controlsRef.current,
              hostModalOpen
                ? { x: 0, y: 0, dash: false, ability: false }
                : {
                    ...touchInputRef.current,
                    ability: touchInputRef.current.ability || castPulse?.slot === 1,
                    skill2: Boolean(touchInputRef.current.skill2) || castPulse?.slot === 2,
                    skill3: Boolean(touchInputRef.current.skill3) || castPulse?.slot === 3,
                    skill4: Boolean(touchInputRef.current.skill4) || castPulse?.slot === 4,
                    aimAngle: localAimAngle,
                  },
              hostRemoteInputs
            );
            if (castPulse) mobileCastPulseRef.current = null;
            if (rt.isBossLevel && rt.boss.state === 'comic_intro' && hudSettingsRef.current.autoSkipBossIntro) {
              skipBossIntro(rt);
            }

            if (rt.mode === 'pvp' && (role === 'host' || role === 'guest')) {
              const myStanding = buildLocalPvpStanding(rt);
              pvpStandingsRef.current[myStanding.playerId] = myStanding;
              if (role === 'host' && rt.pvpState) {
                const sorted = Object.values(pvpStandingsRef.current).sort(
                  (a, b) => b.points - a.points || b.kills - a.kills
                );
                rt.pvpState = {
                  ...rt.pvpState,
                  timeRemaining: Math.ceil(rt.pvpTimeRemaining || 0),
                  localPoints: myStanding.points,
                  standings: sorted,
                };
              }
              if (now - lastPvpSyncSentRef.current >= 320 && onlineSessionRef.current?.isConnected()) {
                lastPvpSyncSentRef.current = now;
                if (role === 'guest') {
                  onlineSessionRef.current.send({ type: 'pvp_update', standing: myStanding });
                } else if (role === 'host' && rt.pvpState) {
                  onlineSessionRef.current.send({
                    type: 'pvp_standings',
                    timeRemaining: Math.max(0, rt.pvpTimeRemaining || 0),
                    standings: rt.pvpState.standings,
                  });
                }
              }
              if (role === 'host' && (rt.pvpTimeRemaining ?? 180) <= 0 && !rt.pvpMatchEnded) {
                rt.pvpMatchEnded = true;
                rt.pendingEvent = { type: 'VICTORY' };
              }
            }

            if (rt.isOnlineCampaign && rt.mode !== 'pvp' && role === 'host') {
              const sig = `${rt.floorNumber}_${rt.loopLevel}_${rt.bossesDefeatedCount}_${rt.roomDepth}`;
              if (sig !== lastSavedCheckpointSigRef.current) {
                lastSavedCheckpointSigRef.current = sig;
                const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
                if (cp) setSavedCheckpoint(cp);
              }
            }

            if (rt.pendingEvent) {
              const ev = rt.pendingEvent;
              rt.pendingEvent = null;
              setHud(extractHudSnapshot(rt));

              if (role === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
                const sfx = pendingSfxRef.current.splice(0);
                onlineSessionRef.current.send({
                  type: 'sync',
                  snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                  sfx,
                });
              }

              if (ev.type === 'GAME_OVER') {
                finalizeRun(rt, false);
              } else if (ev.type === 'VICTORY') {
                finalizeRun(rt, true);
              } else if (ev.type === 'STAGE_CLEARED') {
                soundEngine.stopMusic();
                if (ev.offerBoons) {
                  const draft = {
                    clearedStage: ev.clearedStage,
                    nextStage: ev.nextStage,
                    choices: getBoonChoices(rt),
                  };
                  setBoonDraftState(draft);
                  setScreen('BOON_DRAFT');
                  broadcastScreenMessage({
                    type: 'screen',
                    screen: 'BOON_DRAFT',
                    boonDraft: draft,
                  });
                } else {
                  launchStageTransition(ev.nextStage);
                }
              }
            } else {
              hudSyncAccum += dt;
              const hostHudInterval =
                rt.bossProjectiles.length > 55 || rt.enemies.length > 14 ? 0.22 : 0.12;
              if (hudSyncAccum >= hostHudInterval) {
                hudSyncAccum = 0;
                setHud(extractHudSnapshot(rt));
              }

              if (role === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
                if (rt.isOnlineCampaign && rt.floorMapRev !== hostSentFloorRevRef.current) {
                  const fm = buildFloorMapSnapshot(rt);
                  if (fm) {
                    hostSentFloorRevRef.current = rt.floorMapRev;
                    onlineSessionRef.current.send({
                      type: 'floor_sync',
                      rev: rt.floorMapRev,
                      stage: rt.stage,
                      floorMap: fm,
                    });
                  }
                }
                const entityLoad = rt.bossProjectiles.length + rt.enemies.length + rt.playerProjectiles.length;
                const pingValues = Object.values(pingByPlayerRef.current).filter(
                  (v): v is number => typeof v === 'number' && Number.isFinite(v)
                );
                const maxGuestPingMs = pingValues.length > 0 ? Math.max(...pingValues) : 0;
                const syncInterval =
                  optimizeConnectionRef.current || maxGuestPingMs > 140
                    ? entityLoad > 30
                      ? 0.064
                      : 0.052
                    : maxGuestPingMs > 90
                    ? entityLoad > 35
                      ? 0.052
                      : 0.042
                    : entityLoad > 40
                    ? 0.042
                    : 0.033;
                netSyncAccum += dt;
                if (netSyncAccum >= syncInterval) {
                  netSyncAccum = 0;
                  const sfx = pendingSfxRef.current.slice(0);
                  const sent = onlineSessionRef.current.send({
                    type: 'sync',
                    snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current, maxGuestPingMs),
                    sfx,
                  });
                  if (sent) {
                    pendingSfxRef.current.splice(0, sfx.length);
                  } else if (pendingSfxRef.current.length > 24) {
                    pendingSfxRef.current.splice(0, pendingSfxRef.current.length - 12);
                  }
                }
              }
            }
          } else if (role === 'host' && rt.mode !== 'pvp' && pendingSfxRef.current.length > 0 && onlineSessionRef.current?.isConnected()) {
            const events = pendingSfxRef.current.splice(0);
            onlineSessionRef.current.send({ type: 'sfx', events });
          }

          if (ctx) {
            const simPid: PlayerId = role === 'guest' ? localPlayerIdRef.current : 1;
            const viewerId = coopModeRef.current === 'local' ? undefined : simPid;
            renderGame(ctx, rt, viewerId, hudSettingsRef.current, mobileSkillAimRef.current);
          }
        }
      }
      } catch (err) {
        console.error('[GameLoop Error]', err);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [screen, showControlsModal, showCheatsModal, finalizeRun, launchStageTransition, broadcastScreenMessage]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      saveAudioSettings({ musicVol, sfxVol, isMuted: next });
      return next;
    });
  }, [musicVol, sfxVol]);

  const handleMusicChange = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      setMusicVol(clamped);
      soundEngine.setMusicVolume(clamped);
      saveAudioSettings({ musicVol: clamped, sfxVol, isMuted });
    },
    [sfxVol, isMuted]
  );

  const handleSfxChange = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      setSfxVol(clamped);
      soundEngine.setSfxVolume(clamped);
      saveAudioSettings({ musicVol, sfxVol: clamped, isMuted });
    },
    [musicVol, isMuted]
  );

  const handleReturnToMenu = useCallback(() => {
    if (stageTransitionTimerRef.current) {
      window.clearTimeout(stageTransitionTimerRef.current);
      stageTransitionTimerRef.current = null;
    }
    const rt = runtimeRef.current;
    if (rt && rt.isOnlineCampaign && activeOnlineRoleRef.current === 'host') {
      const cp = saveOnlineCheckpoint(rt, roomCodeRef.current);
      if (cp) setSavedCheckpoint(cp);
    }
    if (activeOnlineRoleRef.current !== 'none' && onlineSessionRef.current?.isConnected()) {
      onlineSessionRef.current.send({ type: 'cmd', action: 'leave' });
    }
    clearRejoinRoomHint();
    setRejoinRoomHint(null);
    destroyOnlineSession();
    clearRendererCaches();
    soundEngine.stopMusic();
    runtimeRef.current = null;
    setHud(null);
    setRunSummary(null);
    setBoonDraftState(null);
    setTransitionTarget(null);
    setActiveChestId(null);
    activeChestIdRef.current = null;
    setExtractedLootSold(false);
    setScreen('TITLE_MENU');
  }, [destroyOnlineSession]);

  const handleContinueSolo = useCallback(() => {
    const rt = runtimeRef.current;
    clearRejoinRoomHint();
    setRejoinRoomHint(null);
    destroyOnlineSession();
    setCoopMode('solo');
    if (rt) {
      rt.numPlayers = 1;
      rt.players.forEach((pl) => {
        if (pl.id > 1) {
          pl.state = 'spectator';
          pl.hasKnife = false;
        }
      });
      rt.knives = rt.knives.filter((k) => k.owner === 1);
      setHud(extractHudSnapshot(rt));
      setScreen('PLAYING');
    } else {
      setScreen('TITLE_MENU');
    }
  }, [destroyOnlineSession]);

  const handleKickPlayer = useCallback(
    (playerId: PlayerId) => {
      if (activeOnlineRoleRef.current !== 'host' || playerId === 1) return;
      const session = onlineSessionRef.current;
      if (!session) return;
      session.kickGuest(playerId, 'You were removed from the party by the Host.');
      delete remoteInputsRef.current[playerId];
      const nextGuests = { ...guestConfigsRef.current };
      delete nextGuests[playerId];
      guestConfigsRef.current = nextGuests;
      setGuestConfigs(nextGuests);
      const remaining = session.getConnectedGuestIds();
      setConnectedGuestIds(remaining);

      const rt = runtimeRef.current;
      if (rt) {
        kickOnlinePlayerSlot(rt, playerId);
        setHud(extractHudSnapshot(rt));
        if (session.isConnected()) {
          session.send({
            type: 'sync',
            snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
            sfx: [],
          });
        }
      } else {
        broadcastHostLobbyState(nextGuests);
      }
    },
    [broadcastHostLobbyState]
  );

  const handleUsePotion = useCallback(() => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'use_potion' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local' && showInventoryModalRef.current
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget) {
      usePlayerPotion(rt, pTarget);
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleDropWeapon = useCallback(() => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'drop_weapon' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget) {
      dropEquippedWeapon(rt, pTarget);
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleUseScroll = useCallback((scrollId: number) => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'use_scroll', scrollId });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && useBagScroll(rt, pTarget, scrollId)) {
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleDropScroll = useCallback((scrollId: number, dropAll = false) => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'drop_scroll', scrollId, dropAll });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && dropBagScroll(rt, pTarget, scrollId, dropAll)) {
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleBuyShopItem = useCallback((itemId: number) => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'buy_shop_item', itemId });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && purchaseShopItemById(rt, pTarget, itemId)) {
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleOpenInventory = useCallback(() => {
    keysRef.current = {};
    const targetPid: PlayerId = activeOnlineRoleRef.current === 'guest' ? localPlayerIdRef.current : 1;
    setLocalModalPid(targetPid);
    localModalPidRef.current = targetPid;
    setShowShopModal(false);
    setActiveChestId(null);
    activeChestIdRef.current = null;
    setShowInventoryModal(true);
  }, []);

  const handleOpenShop = useCallback(() => {
    keysRef.current = {};
    const curHud = hudRef.current;
    if (coopModeRef.current === 'local' && curHud?.players) {
      const nearPl = curHud.players.find((pl) => pl.nearMerchant);
      if (nearPl) {
        setLocalModalPid(nearPl.id);
        localModalPidRef.current = nearPl.id;
      }
    } else {
      const targetPid: PlayerId = activeOnlineRoleRef.current === 'guest' ? localPlayerIdRef.current : 1;
      setLocalModalPid(targetPid);
      localModalPidRef.current = targetPid;
    }
    setShowInventoryModal(false);
    setActiveChestId(null);
    activeChestIdRef.current = null;
    setShowShopModal(true);
  }, []);

  const handleOpenChest = useCallback((chestId: number) => {
    keysRef.current = {};
    setShowInventoryModal(false);
    setShowShopModal(false);
    setActiveChestId(chestId);
    activeChestIdRef.current = chestId;
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'open_chest', chestId });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && openChestById(rt, pTarget, chestId)) {
      setHud(extractHudSnapshot(rt));
      if (activeOnlineRoleRef.current === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
        const sfx = pendingSfxRef.current.splice(0);
        onlineSessionRef.current.send({
          type: 'sync',
          snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
          sfx,
        });
      }
    }
  }, []);

  const handleOpenControlsModal = useCallback(() => {
    setShowControlsModal(true);
  }, []);

  const handlePauseToggle = useCallback(() => {
    touchInputRef.current = { x: 0, y: 0, dash: false, ability: false, skill2: false, skill3: false, skill4: false };
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({
        type: 'cmd',
        action: screenRef.current === 'PAUSED' ? 'resume' : 'pause',
      });
    } else {
      const nextScreen: AppScreen = screenRef.current === 'PAUSED' ? 'PLAYING' : 'PAUSED';
      const nextPausedBy =
        nextScreen === 'PAUSED' && activeOnlineRoleRef.current === 'host' && runtimeRef.current?.mode !== 'pvp'
          ? 1
          : undefined;
      setPausedBy(nextPausedBy);
      setScreen(nextScreen);
      if (runtimeRef.current?.mode !== 'pvp') {
        broadcastScreenMessage({
          type: 'screen',
          screen: nextScreen,
          pausedBy: nextPausedBy,
        });
      }
    }
  }, [broadcastScreenMessage]);

  const handleSwitchTutorialClass = useCallback((cls: HeroClassId) => {
    const rt = runtimeRef.current;
    if (!rt) return;
    switchTutorialClass(rt, cls);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleSwitchTutorialWeapon = useCallback((weapon: WeaponId) => {
    const rt = runtimeRef.current;
    if (!rt) return;
    switchTutorialWeapon(rt, weapon);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleSwitchPracticeWeapon = useCallback((weapon: WeaponClassId) => {
    if (activeOnlineRoleRef.current === 'guest') {
      onlineSessionRef.current?.send({
        type: 'cmd',
        action: 'switch_practice_weapon',
        weaponId: weapon,
      });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    switchPracticeWeapon(rt, 1, weapon);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleTriggerPracticeAttack = useCallback((attackKind?: BossChannelKind) => {
    if (activeOnlineRoleRef.current === 'guest') return;
    const rt = runtimeRef.current;
    if (!rt) return;
    triggerPracticeAttack(rt, attackKind);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleSwitchPracticeBoss = useCallback(
    (bossStage: 'mechaBoss' | 'voidBoss' | 'oniBoss' | 'eclipseBoss', variantId?: BossVariantId) => {
      if (activeOnlineRoleRef.current === 'guest') return;
      const rt = runtimeRef.current;
      if (!rt) return;
      switchPracticeBoss(rt, bossStage, variantId);
      setHud(extractHudSnapshot(rt));
    },
    []
  );

  const handleNextTutorialStep = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    advanceTutorialStep(rt);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleSelectTutorialStep = useCallback((step: number) => {
    const rt = runtimeRef.current;
    if (!rt) return;
    setTutorialStep(rt, step);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleSkipIntro = useCallback(() => {
    if (activeOnlineRoleRef.current === 'guest') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'skip_intro' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    skipBossIntro(rt);
    setHud(extractHudSnapshot(rt));
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    touchInputRef.current.x = x;
    touchInputRef.current.y = y;
  }, []);

  const handleTouchDash = useCallback((pressed: boolean) => {
    touchInputRef.current.dash = pressed;
  }, []);

  const handleTouchAbility = useCallback((pressed: boolean) => {
    touchInputRef.current.ability = pressed;
  }, []);

  const handleTouchSkillSlot = useCallback((slot: 2 | 3 | 4, pressed: boolean) => {
    if (slot === 2) touchInputRef.current.skill2 = pressed;
    else if (slot === 3) touchInputRef.current.skill3 = pressed;
    else if (slot === 4) touchInputRef.current.skill4 = pressed;
  }, []);

  const handleTouchSkillAimChange = useCallback((aim: MobileSkillAimState | null) => {
    mobileSkillAimRef.current = aim;
  }, []);

  const handleTouchAimedSkillRelease = useCallback((slot: 1 | 2 | 3 | 4, aimAngle?: number) => {
    mobileCastPulseRef.current = { slot, aimAngle };
  }, []);

  const hudColorMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (let i = 1; i <= 5; i++) {
      map[i] = playerColors[i]?.hex || COLOR_OPTIONS[i - 1]?.hex || '#ef4444';
    }
    return map;
  }, [playerColors]);

  const handleClaimChestEntry = useCallback((entryId: number, swapDropLootUid?: number) => {
    const cid = activeChestIdRef.current;
    if (cid === null) return;
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({
        type: 'cmd',
        action: 'claim_chest_entry',
        chestId: cid,
        entryId,
        swapDropLootUid,
      });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget) {
      claimChestEntry(rt, pTarget, cid, entryId, swapDropLootUid);
      setHud(extractHudSnapshot(rt));
      if (activeOnlineRoleRef.current === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
        const sfx = pendingSfxRef.current.splice(0);
        onlineSessionRef.current.send({
          type: 'sync',
          snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
          sfx,
        });
      }
    }
  }, []);

  const handleDropLoot = useCallback((lootUid: number, dropAll = false) => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'drop_loot', lootUid, dropAll });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && dropBagLoot(rt, pTarget, lootUid, dropAll)) {
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleDropRecallRelic = useCallback(() => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'drop_recall_relic' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && dropRecallRelic(rt, pTarget)) {
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleCraftRecallRelic = useCallback(() => {
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'craft_recall_relic' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && craftRecallRelic(rt, pTarget)) {
      setHud(extractHudSnapshot(rt));
      if (activeOnlineRoleRef.current === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
        const sfx = pendingSfxRef.current.splice(0);
        onlineSessionRef.current.send({
          type: 'sync',
          snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
          sfx,
        });
      }
    }
  }, []);

  const handleStartRecallVote = useCallback(() => {
    setShowInventoryModal(false);
    if (activeOnlineRoleRef.current === 'guest' && runtimeRef.current?.mode !== 'pvp') {
      onlineSessionRef.current?.send({ type: 'cmd', action: 'start_recall_vote' });
      return;
    }
    const rt = runtimeRef.current;
    if (!rt) return;
    const targetPid: PlayerId =
      activeOnlineRoleRef.current === 'guest'
        ? localPlayerIdRef.current
        : coopModeRef.current === 'local'
        ? localModalPidRef.current
        : 1;
    const pTarget =
      rt.players.find((pl) => pl.id === targetPid) ||
      rt.players.find((pl) => pl.state !== 'spectator') ||
      rt.players[0];
    if (pTarget && initiateRecallVote(rt, pTarget)) {
      setHud(extractHudSnapshot(rt));
      if (activeOnlineRoleRef.current === 'host' && rt.mode !== 'pvp' && onlineSessionRef.current?.isConnected()) {
        const sfx = pendingSfxRef.current.splice(0);
        onlineSessionRef.current.send({
          type: 'sync',
          snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
          sfx,
        });
      }
    }
  }, []);

  const handleSellExtractedLoot = useCallback(() => {
    if (extractedLootSold || !runSummary?.extractedLootByPlayer || runSummary.cheated) return;
    const myPid: PlayerId = activeOnlineRoleRef.current === 'guest' ? localPlayerIdRef.current : 1;
    const myLoot = runSummary.extractedLootByPlayer[myPid] || [];
    const allLoot = Object.values(runSummary.extractedLootByPlayer).flat();
    const sellable = myLoot.length > 0 ? myLoot : allLoot;
    const total = sellable.reduce((acc, it) => acc + it.soulValue * (it.quantity || 1), 0);
    setExtractedLootSold(true);
    if (total > 0) {
      soundEngine.playPowerup();
      const cur = soulsProfileRef.current;
      handleUpdateSoulsProfile({
        ...cur,
        souls: cur.souls + total,
      });
    }
  }, [extractedLootSold, runSummary, handleUpdateSoulsProfile]);

  const handleRejoinRoomHint = useCallback(() => {
    if (!rejoinRoomHint) return;
    setCoopMode('online');
    setOnlineLobbyRole('guest');
    setMode(rejoinRoomHint.mode);
    setDifficulty(rejoinRoomHint.difficulty);
    setJoinInput(rejoinRoomHint.code);
    setScreen('HERO_SETUP');
    joinGuestRoom(rejoinRoomHint.code, true);
  }, [rejoinRoomHint, joinGuestRoom]);

  const handleDismissRejoinRoomHint = useCallback(() => {
    clearRejoinRoomHint();
    setRejoinRoomHint(null);
  }, []);

  // Auto-open Albion-style chest loot inventory once when walking over and cracking a chest; close if chest leaves room
  useEffect(() => {
    if (screen !== 'PLAYING' || !hud?.isOnlineCampaign) return;
    if (hud.floorMap?.floorNumber && hud.floorMap.floorNumber > cloudStatsRef.current.highestFloor) {
      cloudStatsRef.current.highestFloor = hud.floorMap.floorNumber;
    }
    const chests = hud.chests || [];
    if (activeChestId !== null && !chests.some((c) => c.id === activeChestId)) {
      setActiveChestId(null);
      activeChestIdRef.current = null;
    }
    const prevMap = prevNearbyChestOpenedRef.current;
    const myPid: PlayerId = activeOnlineRoleRef.current === 'guest' ? localPlayerIdRef.current : 1;
    const me = hud.players?.find((pl) => pl.id === myPid);
    let newlyOpenedCount = 0;
    for (const c of chests) {
      if (c.opened && !countedChestIdsRef.current.has(c.id)) {
        countedChestIdsRef.current.add(c.id);
        newlyOpenedCount++;
      }
      const wasOpened = prevMap[c.id];
      if (wasOpened === false && c.opened && me?.nearbyChestId === c.id) {
        if (
          activeChestIdRef.current === null &&
          !showInventoryModalRef.current &&
          !showShopModalRef.current &&
          !showControlsModal &&
          !showCheatsModal
        ) {
          handleOpenChest(c.id);
        }
      }
      prevMap[c.id] = c.opened;
    }
    if (newlyOpenedCount > 0 && !hud.isTutorial) {
      const cur = soulsProfileRef.current;
      handleUpdateSoulsProfile({
        ...cur,
        totalChestsOpened: cur.totalChestsOpened + newlyOpenedCount,
      });
    }
  }, [screen, hud, activeChestId, showControlsModal, showCheatsModal, handleOpenChest, handleUpdateSoulsProfile]);

  const handleUpdateCheats = useCallback((next: CheatsConfig) => {
    const rt = runtimeRef.current;
    const isSoloOffline =
      coopModeRef.current === 'solo' &&
      activeOnlineRoleRef.current === 'none' &&
      (!rt || (!rt.isLocalCoop && rt.players.filter((p) => !p.isBot).length <= 1));
    const safeNext = isSoloOffline ? next : { ...DEFAULT_CHEATS };
    setCheats(safeNext);
    if (rt) {
      setRuntimeCheats(rt, safeNext);
      setHud(extractHudSnapshot(rt));
    }
  }, []);

  const handleAdminUnlockAllAccountItems = useCallback(() => {
    const cur = soulsProfileRef.current;
    handleUpdateSoulsProfile({
      ...cur,
      souls: cur.souls + 100000,
      unlockedCosmetics: COSMETICS_CATALOG.map((c) => c.id),
      unlockedSkillEffects: SKILL_EFFECTS_CATALOG.map((e) => e.id),
      equippedSkillEffect: cur.equippedSkillEffect || 'zodiac_scorpio',
    });
  }, [handleUpdateSoulsProfile]);

  const handleAdminGrantSouls = useCallback(
    (amount: number) => {
      const cur = soulsProfileRef.current;
      handleUpdateSoulsProfile({
        ...cur,
        souls: cur.souls + amount,
      });
    },
    [handleUpdateSoulsProfile]
  );

  const handleAdminEquipSecretZodiac = useCallback(
    (effectId: SkillEffectId = 'zodiac_scorpio') => {
      const cur = soulsProfileRef.current;
      const nextFx = cur.unlockedSkillEffects.includes(effectId)
        ? cur.unlockedSkillEffects
        : [...cur.unlockedSkillEffects, effectId];
      handleUpdateSoulsProfile({
        ...cur,
        unlockedSkillEffects: nextFx,
        equippedSkillEffect: effectId,
      });
      const rt = runtimeRef.current;
      if (rt) {
        rt.playerSkillEffects[1] = effectId;
        if (rt.players[0]) rt.players[0].skillEffectId = effectId;
        setHud(extractHudSnapshot(rt));
      }
    },
    [handleUpdateSoulsProfile]
  );

  const anyCheatActive = Object.values(cheats).some(Boolean);

  const fullscreenToast = fullscreenNote && screen !== 'PAUSED' ? (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2 rounded-md bg-stone-950/95 border border-amber-500/70 text-amber-200 font-mono-num text-xs text-center shadow-xl">
      {fullscreenNote}
    </div>
  ) : null;

  if (screen === 'INTRO') {
    return (
      <>
        <SprokozIntro
          isMuted={isMuted}
          menuAudioBlocked={menuAudioBlocked}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onComplete={() => setScreen('LANDING')}
        />
        {fullscreenToast}
      </>
    );
  }

  if (screen === 'LANDING') {
    return (
      <>
        <LandingSplash
          isMuted={isMuted}
          menuAudioBlocked={menuAudioBlocked}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onStart={() => setScreen('TITLE_MENU')}
          onReplayIntro={() => setScreen('INTRO')}
        />
        {fullscreenToast}
        {showControlsModal && (
          <ControlsModal
            controls={controls}
            numPlayers={numPlayers}
            hudSettings={hudSettings}
            onChangeHudSettings={handleChangeHudSettings}
            onResetPartyPos={handleResetPartyPos}
            showTouchControls={showTouchControls}
            onToggleTouchControls={handleToggleTouchControls}
            optimizeConnection={optimizeConnection}
            onOptimizeConnection={handleOptimizeConnection}
            musicVol={musicVol}
            sfxVol={sfxVol}
            isMuted={isMuted}
            onMusicChange={handleMusicChange}
            onSfxChange={handleSfxChange}
            onToggleMute={handleToggleMute}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onResetControls={handleResetControls}
            onChange={handleSaveControls}
            onClose={() => setShowControlsModal(false)}
          />
        )}
        {showUpdatesModal && <UpdatesModal onClose={() => setShowUpdatesModal(false)} />}
        {showSuggestionsModal && <SuggestionsModal onClose={() => setShowSuggestionsModal(false)} />}
        {showCreditsModal && <CreditsModal onClose={() => setShowCreditsModal(false)} />}
      </>
    );
  }

  if (screen === 'TITLE_MENU') {
    return (
      <>
        <TitleMenu
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          mode={mode}
          onSelectMode={setMode}
          onContinue={() => setScreen('HERO_SETUP')}
          onOpenTutorial={() => setShowTutorialModal(true)}
          onOpenCheats={() => setShowCheatsModal(true)}
          onOpenSettings={() => setShowControlsModal(true)}
          onOpenUpdates={() => setShowUpdatesModal(true)}
          onOpenSuggestions={() => setShowSuggestionsModal(true)}
          onOpenCredits={() => setShowCreditsModal(true)}
          onOpenSoulShop={() => setShowSoulShopModal(true)}
          onOpenAdmin={() => setShowAdminModal(true)}
          soulsProfile={soulsProfile}
          onBackToSplash={() => setScreen('LANDING')}
          anyCheatActive={anyCheatActive}
          isMuted={isMuted}
          menuAudioBlocked={menuAudioBlocked}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          mobileMode={showTouchControls}
          onToggleMobileMode={handleToggleTouchControls}
          rejoinRoomHint={rejoinRoomHint}
          onRejoinRoomHint={handleRejoinRoomHint}
          onDismissRejoinRoomHint={handleDismissRejoinRoomHint}
          accountUser={accountUser}
          accountSyncStatus={accountSyncStatus}
          accountError={accountError}
          cloudStats={cloudStats}
          onOpenAccountModal={() => {
            setAccountError(null);
            setAccountNeedsProviderEnable(false);
            setShowAccountModal(true);
          }}
          onSignOutAccount={handleSignOutAccount}
          hasWifi={hasInternet}
          leaderboard={leaderboard}
          publicRooms={publicRooms.filter((r) => r.code !== roomCode)}
          onJoinListedRoom={handleJoinListedRoom}
          onRefreshRooms={() => roomDirectoryRef.current?.refresh()}
        />
        <OfflineIndicator />
        {fullscreenToast}
        <AccountModal
          isOpen={showAccountModal}
          hasWifi={hasInternet}
          isBusy={accountSyncStatus === 'syncing'}
          error={accountError}
          needsProviderEnable={accountNeedsProviderEnable}
          onLogin={handleLoginInGame}
          onRegister={handleRegisterInGame}
          onClose={() => {
            setAccountError(null);
            setAccountNeedsProviderEnable(false);
            setShowAccountModal(false);
          }}
        />
        <SoulShopModal
          isOpen={showSoulShopModal}
          onClose={() => setShowSoulShopModal(false)}
          profile={soulsProfile}
          onUpdateProfile={handleUpdateSoulsProfile}
          sfxMuted={isMuted}
        />
        {showControlsModal && (
          <ControlsModal
            controls={controls}
            numPlayers={numPlayers}
            hudSettings={hudSettings}
            onChangeHudSettings={handleChangeHudSettings}
            onResetPartyPos={handleResetPartyPos}
            showTouchControls={showTouchControls}
            onToggleTouchControls={handleToggleTouchControls}
            optimizeConnection={optimizeConnection}
            onOptimizeConnection={handleOptimizeConnection}
            musicVol={musicVol}
            sfxVol={sfxVol}
            isMuted={isMuted}
            onMusicChange={handleMusicChange}
            onSfxChange={handleSfxChange}
            onToggleMute={handleToggleMute}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onResetControls={handleResetControls}
            onChange={handleSaveControls}
            onClose={() => setShowControlsModal(false)}
          />
        )}
        {showTutorialModal && (
          <TutorialModal
            onClose={() => setShowTutorialModal(false)}
            onLaunchArena={beginTutorial}
          />
        )}
        {showCheatsModal && (
          <CheatsModal
            cheats={cheats}
            cheatsUsed={anyCheatActive}
            inRun={false}
            soloOnlyBlocked={coopMode !== 'solo'}
            onChange={handleUpdateCheats}
            onClose={() => setShowCheatsModal(false)}
          />
        )}
        {showAdminModal && (
          <AdminModal
            isUnlocked={adminUnlocked}
            onUnlockSuccess={() => setAdminUnlocked(true)}
            cheats={cheats}
            inRun={false}
            canUseCheats={coopMode === 'solo'}
            soulsProfile={soulsProfile}
            onUpdateCheats={handleUpdateCheats}
            onUnlockAllAccountItems={handleAdminUnlockAllAccountItems}
            onGrantSouls={handleAdminGrantSouls}
            onEquipSecretZodiac={handleAdminEquipSecretZodiac}
            onClose={() => setShowAdminModal(false)}
          />
        )}
        {showUpdatesModal && <UpdatesModal onClose={() => setShowUpdatesModal(false)} />}
        {showSuggestionsModal && <SuggestionsModal onClose={() => setShowSuggestionsModal(false)} />}
        {showCreditsModal && <CreditsModal onClose={() => setShowCreditsModal(false)} />}
      </>
    );
  }

  if (screen === 'HERO_SETUP') {
    const hostRoster: LobbyPlayerInfo[] =
      coopMode === 'online'
        ? onlineLobbyRole === 'host'
          ? buildHostRoster()
          : guestLobbyRoster
        : [];

    const heroSetupCosmetics: Record<number, CosmeticId | null> = {};
    const heroSetupEffects: Record<number, SkillEffectId | null> = {};
    const mySetupPid: PlayerId = coopMode === 'online' && onlineLobbyRole === 'guest' ? localPlayerId : 1;
    heroSetupCosmetics[mySetupPid] = soulsProfile.equippedCosmetic;
    heroSetupEffects[mySetupPid] = soulsProfile.equippedSkillEffect;
    hostRoster.forEach((r) => {
      if (r.id !== mySetupPid) {
        if (r.cosmeticId !== undefined) heroSetupCosmetics[r.id] = r.cosmeticId;
        if (r.skillEffectId !== undefined) heroSetupEffects[r.id] = r.skillEffectId;
      }
    });

    return (
      <>
        <HeroSetup
          coopMode={coopMode}
          onSelectCoopMode={handleSelectCoopMode}
          onlineRole={onlineLobbyRole}
          onSelectOnlineRole={handleSelectOnlineRole}
          roomCode={roomCode}
          joinInput={joinInput}
          onChangeJoinInput={setJoinInput}
          onlineStatus={onlineStatus}
          onlineError={onlineError}
          lobbyRoster={hostRoster}
          localPlayerId={onlineLobbyRole === 'host' ? 1 : localPlayerId}
          localReady={localReady}
          onToggleReady={() => setLocalReady((r) => !r)}
          pingByPlayer={pingByPlayer}
          onHostCreateRoom={createHostRoom}
          onGuestJoinRoom={() => joinGuestRoom()}
          onJoinListedRoom={handleJoinListedRoom}
          publicRooms={publicRooms.filter((r) => r.code !== roomCode)}
          onRefreshRooms={() => roomDirectoryRef.current?.refresh()}
          isPublicRoom={isPublicRoom}
          onTogglePublicRoom={() => setIsPublicRoom((v) => !v)}
          onDisconnectOnline={() => {
            destroyOnlineSession();
            clearRejoinRoomHint();
            setRejoinRoomHint(null);
          }}
          onKickPlayer={handleKickPlayer}
          difficulty={difficulty}
          mode={mode}
          playerColors={playerColors}
          onSelectColor={(pid, col) => setPlayerColors((prev) => ({ ...prev, [pid]: col }))}
          playerClasses={playerClasses}
          onSelectClass={(pid, cls) => setPlayerClasses((prev) => ({ ...prev, [pid]: cls }))}
          playerWeapons={playerWeapons}
          onSelectWeapon={(pid, wpn) => setPlayerWeapons((prev) => ({ ...prev, [pid]: wpn }))}
          playerCosmetics={heroSetupCosmetics}
          playerSkillEffects={heroSetupEffects}
          localPlayerName={localPlayerName}
          onChangeLocalPlayerName={handleSavePlayerName}
          p2LocalName={p2LocalName}
          onChangeP2LocalName={handleSaveP2LocalName}
          isMuted={isMuted}
          menuAudioBlocked={menuAudioBlocked}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          optimizeConnection={optimizeConnection}
          onToggleOptimizeConnection={handleOptimizeConnection}
          soulsProfile={soulsProfile}
          onOpenSoulShop={() => setShowSoulShopModal(true)}
          savedCheckpoint={savedCheckpoint}
          onResumeCheckpoint={() => beginRun(true)}
          onDiscardCheckpoint={() => {
            clearOnlineCheckpoint();
            setSavedCheckpoint(null);
          }}
          rejoinRoomHint={rejoinRoomHint}
          onRejoinRoomHint={handleRejoinRoomHint}
          hasWifi={hasInternet}
          anyCheatActive={anyCheatActive}
          onDisableCheats={() => handleUpdateCheats({ ...DEFAULT_CHEATS })}
          onBack={() => {
            destroyOnlineSession();
            clearRejoinRoomHint();
            setRejoinRoomHint(null);
            setScreen('TITLE_MENU');
          }}
          onStart={() => beginRun(false)}
        />
        <OfflineIndicator />
        <SoulShopModal
          isOpen={showSoulShopModal}
          onClose={() => setShowSoulShopModal(false)}
          profile={soulsProfile}
          onUpdateProfile={handleUpdateSoulsProfile}
          sfxMuted={isMuted}
        />
        {fullscreenToast}
      </>
    );
  }

  const localPlayerNum: PlayerId = activeOnlineRole === 'guest' ? localPlayerId : 1;
  const pausedByName = pausedBy
    ? hud?.players?.find((p) => p.id === pausedBy)?.name || `Player ${pausedBy}`
    : undefined;

  return (
    <>
      {hud && (
        <GameHud
          hud={hud}
          difficulty={difficulty}
          numPlayers={hud.isTutorial ? 1 : hud.players?.length || numPlayers}
          localPlayerNum={localPlayerNum}
          isOnline={activeOnlineRole !== 'none'}
          isOnlineHost={activeOnlineRole === 'host'}
          onKickPlayer={handleKickPlayer}
          playerColors={hudColorMap}
          pingByPlayer={pingByPlayer}
          isMuted={isMuted}
          isFullscreen={isFullscreen}
          showTouchControls={showTouchControls}
          mobileCustomizerOpen={mobileCustomizerOpen}
          onSetMobileCustomizerOpen={setMobileCustomizerOpen}
          hudSettings={hudSettings}
          onChangeHudSettings={handleChangeHudSettings}
          resetPartyPosSignal={partyResetSignal}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleTouchControls={handleToggleTouchControls}
          onToggleMute={handleToggleMute}
          onPause={handlePauseToggle}
          onOpenControls={handleOpenControlsModal}
          controls={controls}
          onSwitchTutorialClass={handleSwitchTutorialClass}
          onSwitchTutorialWeapon={handleSwitchTutorialWeapon}
          onSwitchPracticeWeapon={handleSwitchPracticeWeapon}
          onTriggerPracticeAttack={handleTriggerPracticeAttack}
          onSwitchPracticeBoss={handleSwitchPracticeBoss}
          onUsePotion={handleUsePotion}
          onOpenInventory={handleOpenInventory}
          onOpenShop={handleOpenShop}
          onOpenChest={handleOpenChest}
          onNextTutorialStep={handleNextTutorialStep}
          onSelectTutorialStep={handleSelectTutorialStep}
          onExitTutorial={handleReturnToMenu}
          onSkipIntro={handleSkipIntro}
          onTouchMove={handleTouchMove}
          onTouchDash={handleTouchDash}
          onTouchAbility={handleTouchAbility}
          onTouchSkillSlot={handleTouchSkillSlot}
          onTouchSkillAimChange={handleTouchSkillAimChange}
          onTouchAimedSkillRelease={handleTouchAimedSkillRelease}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            data-arena-canvas="true"
            className="w-full h-full block"
          />
        </GameHud>
      )}

      {screen === 'PAUSED' && !showControlsModal && !showCheatsModal && !showAdminModal && !optimizingState?.active && (
        <PauseModal
          musicVol={musicVol}
          sfxVol={sfxVol}
          isFullscreen={isFullscreen}
          fullscreenNote={fullscreenNote}
          showTouchControls={showTouchControls}
          onlineRole={activeOnlineRole}
          roomCode={activeOnlineRole === 'host' ? roomCode : lastRoomCodeRef.current || joinInput}
          optimizeConnection={optimizeConnection}
          onOptimizeConnection={handleOptimizeConnection}
          onOptimizeAllConnections={handleOptimizeAllConnections}
          pausedBy={pausedBy}
          pausedByName={pausedByName}
          onMusicChange={handleMusicChange}
          onSfxChange={handleSfxChange}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleTouchControls={handleToggleTouchControls}
          onResume={() => {
            if (activeOnlineRole === 'guest' && runtimeRef.current?.mode !== 'pvp') {
              onlineSessionRef.current?.send({ type: 'cmd', action: 'resume' });
            } else {
              setPausedBy(undefined);
              setScreen('PLAYING');
              if (runtimeRef.current?.mode !== 'pvp') {
                broadcastScreenMessage({ type: 'screen', screen: 'PLAYING' });
              }
            }
          }}
          onControls={() => setShowControlsModal(true)}
          onCheats={() => setShowCheatsModal(true)}
          canUseCheats={coopMode === 'solo' && activeOnlineRole === 'none'}
          onAdmin={activeOnlineRole !== 'guest' ? () => setShowAdminModal(true) : undefined}
          cheatsActive={Boolean(hud?.cheatsUsed || anyCheatActive)}
          onRestart={hud?.isTutorial ? beginTutorial : () => beginRun(false)}
          onMenu={handleReturnToMenu}
        />
      )}

      {showControlsModal && (
        <ControlsModal
          controls={controls}
          numPlayers={activeOnlineRole !== 'none' ? 1 : numPlayers}
          hudSettings={hudSettings}
          onChangeHudSettings={handleChangeHudSettings}
          onResetPartyPos={handleResetPartyPos}
          showTouchControls={showTouchControls}
          onToggleTouchControls={handleToggleTouchControls}
          onOpenMobileCustomizer={() => {
            setShowControlsModal(false);
            if (!showTouchControls) handleToggleTouchControls();
            setScreen('PLAYING');
            setMobileCustomizerOpen(true);
          }}
          optimizeConnection={optimizeConnection}
          onOptimizeConnection={handleOptimizeConnection}
          onOptimizeAllConnections={handleOptimizeAllConnections}
          musicVol={musicVol}
          sfxVol={sfxVol}
          isMuted={isMuted}
          onMusicChange={handleMusicChange}
          onSfxChange={handleSfxChange}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onResetControls={handleResetControls}
          onChange={handleSaveControls}
          onClose={() => setShowControlsModal(false)}
        />
      )}

      {showCheatsModal && activeOnlineRole === 'none' && coopMode === 'solo' && (
        <CheatsModal
          cheats={cheats}
          cheatsUsed={Boolean(hud?.cheatsUsed || anyCheatActive)}
          inRun={Boolean(runtimeRef.current)}
          soloOnlyBlocked={coopMode !== 'solo' || activeOnlineRole !== 'none'}
          onChange={handleUpdateCheats}
          onHealParty={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatHealParty(rt);
            setHud(extractHudSnapshot(rt));
          }}
          onClearExpose={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatClearOrExpose(rt);
            setHud(extractHudSnapshot(rt));
          }}
          onWarpStage={(stage) => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatWarpBoss(rt, stage);
            setHud(extractHudSnapshot(rt));
            setShowCheatsModal(false);
            setScreen('PLAYING');
          }}
          onClose={() => setShowCheatsModal(false)}
        />
      )}

      {showAdminModal && activeOnlineRole !== 'guest' && (
        <AdminModal
          isUnlocked={adminUnlocked}
          onUnlockSuccess={() => setAdminUnlocked(true)}
          cheats={cheats}
          inRun={Boolean(runtimeRef.current)}
          canUseCheats={coopMode === 'solo' && activeOnlineRole === 'none'}
          soulsProfile={soulsProfile}
          onUpdateCheats={handleUpdateCheats}
          onUnlockAllAccountItems={handleAdminUnlockAllAccountItems}
          onGrantSouls={handleAdminGrantSouls}
          onEquipSecretZodiac={handleAdminEquipSecretZodiac}
          onMaxInRunSkills={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            adminUnlockAllSkillsAndLoot(rt);
            setHud(extractHudSnapshot(rt));
          }}
          onSpawnInvader={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            adminSpawnInvader(rt);
            setHud(extractHudSnapshot(rt));
            setShowAdminModal(false);
            setScreen('PLAYING');
          }}
          onHealParty={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatHealParty(rt);
            setHud(extractHudSnapshot(rt));
          }}
          onClearExpose={() => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatClearOrExpose(rt);
            setHud(extractHudSnapshot(rt));
          }}
          onWarpStage={(stage) => {
            const rt = runtimeRef.current;
            if (!rt) return;
            cheatWarpBoss(rt, stage);
            setHud(extractHudSnapshot(rt));
            setShowAdminModal(false);
            setScreen('PLAYING');
          }}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {screen === 'BOON_DRAFT' && boonDraftState && (
        <BoonDraftModal
          clearedStage={boonDraftState.clearedStage}
          choices={boonDraftState.choices}
          isWaitingForHost={activeOnlineRole === 'guest'}
          onPick={handlePickBoon}
        />
      )}

      {screen === 'STAGE_TRANSITION' && transitionTarget && (
        <StageTransitionModal nextStage={transitionTarget} />
      )}

      {(screen === 'GAME_OVER' || screen === 'VICTORY') && runSummary && (
        <EndScreenModal
          summary={runSummary}
          onlineRole={activeOnlineRole}
          localPlayerId={localPlayerNum}
          extractedLootSold={extractedLootSold}
          onSellExtractedLoot={handleSellExtractedLoot}
          onPlayAgain={() => {
            handleSellExtractedLoot();
            beginRun(false);
          }}
          onMainMenu={() => {
            handleSellExtractedLoot();
            handleReturnToMenu();
          }}
        />
      )}

      {screen === 'PLAYING' && hud?.finalVote?.active && (
        <FinalBossVoteModal
          finalVote={hud.finalVote}
          players={hud.players}
          localPlayerId={localPlayerNum}
          playerColors={hudColorMap}
          onVote={(choice) => {
            if (activeOnlineRole === 'guest') {
              onlineSessionRef.current?.send({ type: 'cast_vote', choice });
              return;
            }
            const rt = runtimeRef.current;
            if (!rt) return;
            castFinalVote(rt, 1, choice);
            setHud(extractHudSnapshot(rt));
            if (activeOnlineRole === 'host' && onlineSessionRef.current?.isConnected()) {
              const sfx = pendingSfxRef.current.splice(0);
              onlineSessionRef.current.send({
                type: 'sync',
                snap: serializeRuntimeForSync(rt, optimizeConnectionRef.current),
                sfx,
              });
            }
          }}
        />
      )}

      {(() => {
        const activeModalPid: PlayerId = coopMode === 'local' ? localModalPid : localPlayerNum;
        const localHudPlayer =
          hud?.players?.find((pl) => pl.id === activeModalPid) || hud?.p1;
        if (screen !== 'PLAYING' || !hud?.isOnlineCampaign || !localHudPlayer) return null;
        const nearMerchantPlayers =
          coopMode === 'local' ? hud.players.filter((pl) => pl.nearMerchant) : undefined;
        return (
          <>
            {showInventoryModal && (
              <InventoryModal
                player={localHudPlayer}
                partyPlayers={coopMode === 'local' ? hud.players : undefined}
                onSelectPlayer={coopMode === 'local' ? setLocalModalPid : undefined}
                isOnlineCampaign={hud.isOnlineCampaign}
                inActiveFight={Boolean(hud.inActiveFight)}
                onDropWeapon={handleDropWeapon}
                onUseScroll={handleUseScroll}
                onDropScroll={handleDropScroll}
                onDropLoot={handleDropLoot}
                onDropRecallRelic={handleDropRecallRelic}
                onCraftRecallRelic={handleCraftRecallRelic}
                onStartRecallVote={handleStartRecallVote}
                onUsePotion={handleUsePotion}
                onClose={() => setShowInventoryModal(false)}
              />
            )}
            {showShopModal && hud.shopCatalog && localHudPlayer.nearMerchant && (
              <ShopNpcModal
                npcName={hud.shopNpcName || 'Gilded Broker Vex'}
                player={localHudPlayer}
                partyPlayers={nearMerchantPlayers}
                onSelectPlayer={coopMode === 'local' ? setLocalModalPid : undefined}
                items={hud.shopCatalog}
                onBuyItem={handleBuyShopItem}
                onClose={() => setShowShopModal(false)}
              />
            )}
            {activeChestId !== null && (() => {
              const activeChest = hud.chests?.find((c) => c.id === activeChestId);
              if (!activeChest) return null;
              return (
                <ChestLootModal
                  chest={activeChest}
                  localPlayer={localHudPlayer}
                  partyPlayers={hud.players}
                  playerColors={hudColorMap}
                  difficulty={difficulty}
                  isOnlineCampaign={hud.isOnlineCampaign}
                  inActiveFight={Boolean(hud.inActiveFight)}
                  onSelectPlayer={coopMode === 'local' ? setLocalModalPid : undefined}
                  onClaimEntry={handleClaimChestEntry}
                  onDropWeapon={handleDropWeapon}
                  onUseScroll={handleUseScroll}
                  onDropScroll={handleDropScroll}
                  onDropLoot={handleDropLoot}
                  onDropRecallRelic={handleDropRecallRelic}
                  onCraftRecallRelic={handleCraftRecallRelic}
                  onStartRecallVote={() => {
                    setActiveChestId(null);
                    activeChestIdRef.current = null;
                    handleStartRecallVote();
                  }}
                  onUsePotion={handleUsePotion}
                  onClose={() => {
                    setActiveChestId(null);
                    activeChestIdRef.current = null;
                  }}
                />
              );
            })()}
          </>
        );
      })()}

      {disconnectModal && (
        <OnlineDisconnectModal
          isHost={disconnectModal.isHost}
          roomCode={disconnectModal.isHost ? roomCode : lastRoomCodeRef.current || joinInput}
          floorNumber={hud?.floorMap?.floorNumber}
          isReconnecting={!disconnectModal.isHost && onlineStatus === 'connecting'}
          reconnectError={onlineError}
          onWaitForReconnect={disconnectModal.isHost ? handleWaitForReconnect : undefined}
          onReconnect={!disconnectModal.isHost ? handleGuestReconnect : undefined}
          onContinueSolo={disconnectModal.isHost ? handleContinueSolo : undefined}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {optimizingState?.active && (
        <OptimizeLoadingModal
          step={optimizingState.step}
          progress={optimizingState.progress}
          players={hud?.players}
          pingByPlayer={pingByPlayer}
        />
      )}

      {fullscreenToast}
    </>
  );
}

